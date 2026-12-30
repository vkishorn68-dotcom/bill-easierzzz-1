import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  Bill,
  BillLangPref,
  BillLineItem,
  BillStatus,
  BusinessProfile,
  Customer,
  HourRounding,
  Operator,
  PaymentEntry,
  Project,
  RateUnit,
  RecordSource,
  RecordStatus,
  Vehicle,
  WorkRecord,
} from './types';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

function requireClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings → Secrets.'
    );
  }
  return supabase;
}

// ---------------------------------------------------------------------------
// Auth helpers (Supabase Google OAuth + real 6-digit Email OTP)
// ---------------------------------------------------------------------------
export async function signInWithGoogleSupabase(): Promise<void> {
  const client = requireClient();
  const redirectTo = window.location.origin;
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
}

export async function sendEmailOtpSupabase(email: string): Promise<void> {
  const client = requireClient();
  const cleanEmail = email.trim().toLowerCase();
  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: true,
    },
  });
  if (error) throw error;
}

export async function verifyEmailOtpSupabase(email: string, token: string): Promise<User> {
  const client = requireClient();
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await client.auth.verifyOtp({
    email: cleanEmail,
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
  if (!data.user) {
    throw new Error('Verification succeeded but no user account was returned.');
  }
  return data.user;
}

function clearSupabaseAuthStorage(): void {
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (key && (key.includes('auth-token') || key.includes('supabase.auth'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => store.removeItem(key));
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function signOutSupabase(): Promise<void> {
  deniedTables.clear();
  if (supabase) {
    try {
      await Promise.race([
        supabase.auth.signOut({ scope: 'global' }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1800)),
      ]);
    } catch {
      // Ignore network/server sign-out errors and proceed with local sign-out
    }
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore local sign-out errors
    }
  }
  clearSupabaseAuthStorage();
}

// ---------------------------------------------------------------------------
// Workspace DB sync helpers (Supabase PostgreSQL with RLS)
// ---------------------------------------------------------------------------
export interface SupabaseWorkspaceData {
  profile: Partial<BusinessProfile> & { onboarded?: boolean };
  customers?: Customer[];
  projects?: Project[];
  vehicles?: Vehicle[];
  operators?: Operator[];
  records?: WorkRecord[];
  bills?: Bill[];
  permissionDeniedTables: string[];
}

const deniedTables = new Set<string>();

function isPermissionDeniedError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === '42501' ||
    String(error.message || '').toLowerCase().includes('permission denied')
  );
}

function handleSupabaseTableError(
  table: string,
  action: 'read' | 'save',
  error: { code?: string; message?: string } | null | undefined
): void {
  if (!error) return;
  if (isPermissionDeniedError(error)) {
    if (!deniedTables.has(table)) {
      deniedTables.add(table);
      console.warn(
        `Supabase "${table}" ${action} skipped (permission denied). Run supabase/fix_permissions.sql in Supabase Dashboard -> SQL Editor to grant table access.`
      );
    }
    return;
  }
  console.error(`Supabase ${table} ${action} failed:`, error.message);
}

export async function loadWorkspaceFromSupabase(user: User): Promise<SupabaseWorkspaceData> {
  const client = requireClient();
  const userId = user.id;

  const [profileRes, custRes, projRes, vehRes, opRes, recRes, billRes] = await Promise.all([
    client.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    client.from('customers').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('projects').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('vehicles').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('operators').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('work_records').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('bills').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  const permissionDeniedTables: string[] = [];
  const checkRead = (table: string, error: { code?: string; message?: string } | null) => {
    if (!error) {
      deniedTables.delete(table);
      return;
    }
    if (isPermissionDeniedError(error)) permissionDeniedTables.push(table);
    handleSupabaseTableError(table, 'read', error);
  };

  checkRead('profiles', profileRes.error);
  checkRead('customers', custRes.error);
  checkRead('projects', projRes.error);
  checkRead('vehicles', vehRes.error);
  checkRead('operators', opRes.error);
  checkRead('work_records', recRes.error);
  checkRead('bills', billRes.error);

  if (!profileRes.error && !profileRes.data) {
    const { error } = await client.from('profiles').upsert({
      user_id: userId,
      email: user.email || '',
      business_name: '',
      logo_text: 'B',
      onboarded: false,
    });
    if (error) handleSupabaseTableError('profiles', 'save', error);
  }

  const p = profileRes.data;
  const profile: Partial<BusinessProfile> & { onboarded?: boolean } = profileRes.error
    ? { email: user.email || '' }
    : {
        name: p?.business_name ?? '',
        tagline: p?.tagline ?? '',
        phone: p?.phone ?? '',
        email: p?.email || user.email || '',
        languagePref: (p?.language_pref as BillLangPref) || 'en',
        hourRounding: (p?.hour_rounding as HourRounding) || 'exact',
        whatsappNumber: p?.whatsapp_number ?? '',
        whatsappLinked: Boolean(p?.whatsapp_linked),
        logoText: p?.logo_text || 'B',
        onboarded: Boolean(p?.onboarded),
      };

  const customers: Customer[] | undefined = custRes.error
    ? undefined
    : (custRes.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name || ''),
        phone: String(row.phone || ''),
      }));

  const projects: Project[] | undefined = projRes.error
    ? undefined
    : (projRes.data ?? []).map((row) => ({
        id: String(row.id),
        customerId: String(row.customer_id || ''),
        customerName: String(row.customer_name || ''),
        name: String(row.name || ''),
      }));

  const vehicles: Vehicle[] | undefined = vehRes.error
    ? undefined
    : (vehRes.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name || ''),
        rate: Number(row.rate) || 0,
        unit: (row.unit as RateUnit) || 'Per hour',
      }));

  const operators: Operator[] | undefined = opRes.error
    ? undefined
    : (opRes.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name || ''),
        vehicleLabel: String(row.vehicle_label || ''),
      }));

  const records: WorkRecord[] | undefined = recRes.error
    ? undefined
    : (recRes.data ?? []).map((row) => ({
        id: String(row.id),
        customer: String(row.customer || ''),
        project: String(row.project || ''),
        vehicle: String(row.vehicle || ''),
        operator: String(row.operator || ''),
        date: String(row.work_date || ''),
        timeRange: String(row.time_range || ''),
        startTime: String(row.start_time || ''),
        endTime: String(row.end_time || ''),
        breakHours: Number(row.break_hours) || 0,
        netHours: Number(row.net_hours) || 0,
        rate: Number(row.rate) || 0,
        amount: Number(row.amount) || 0,
        status: (row.status as RecordStatus) || 'Confirmed',
        source: (row.source as RecordSource) || 'manual',
        note: typeof row.note === 'string' ? row.note : undefined,
      }));

  const bills: Bill[] | undefined = billRes.error
    ? undefined
    : (billRes.data ?? []).map((row) => ({
        id: String(row.id),
        number: String(row.bill_number || ''),
        date: String(row.bill_date || ''),
        customer: String(row.customer || ''),
        project: String(row.project || ''),
        vehicle: String(row.vehicle || ''),
        operator: String(row.operator || ''),
        rateLabel: String(row.rate_label || ''),
        status: (row.status as BillStatus) || 'Draft',
        total: Number(row.total) || 0,
        advance: Number(row.advance) || 0,
        summaryNote: typeof row.summary_note === 'string' ? row.summary_note : undefined,
        items: Array.isArray(row.items) ? (row.items as BillLineItem[]) : [],
        payments: Array.isArray(row.payments) ? (row.payments as PaymentEntry[]) : [],
      }));

  return { profile, customers, projects, vehicles, operators, records, bills, permissionDeniedTables };
}

export async function upsertProfileToSupabase(
  userId: string,
  profile: Partial<BusinessProfile> & { onboarded?: boolean }
): Promise<void> {
  if (!supabase || deniedTables.has('profiles')) return;
  const payload: Record<string, unknown> = { user_id: userId };
  if (profile.email !== undefined) payload.email = profile.email;
  if (profile.name !== undefined) payload.business_name = profile.name;
  if (profile.tagline !== undefined) payload.tagline = profile.tagline;
  if (profile.phone !== undefined) payload.phone = profile.phone;
  if (profile.languagePref !== undefined) payload.language_pref = profile.languagePref;
  if (profile.hourRounding !== undefined) payload.hour_rounding = profile.hourRounding;
  if (profile.whatsappNumber !== undefined) payload.whatsapp_number = profile.whatsappNumber;
  if (profile.whatsappLinked !== undefined) payload.whatsapp_linked = profile.whatsappLinked;
  if (profile.logoText !== undefined) payload.logo_text = profile.logoText;
  if (profile.onboarded !== undefined) payload.onboarded = profile.onboarded;

  const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'user_id' });
  handleSupabaseTableError('profiles', 'save', error);
}

export async function upsertCustomerToSupabase(userId: string, item: Customer): Promise<void> {
  if (!supabase || deniedTables.has('customers')) return;
  const { error } = await supabase.from('customers').upsert({
    id: item.id,
    user_id: userId,
    name: item.name,
    phone: item.phone || '',
  });
  handleSupabaseTableError('customers', 'save', error);
}

export async function upsertProjectToSupabase(userId: string, item: Project): Promise<void> {
  if (!supabase || deniedTables.has('projects')) return;
  const { error } = await supabase.from('projects').upsert({
    id: item.id,
    user_id: userId,
    customer_id: item.customerId,
    customer_name: item.customerName,
    name: item.name,
  });
  handleSupabaseTableError('projects', 'save', error);
}

export async function upsertVehicleToSupabase(userId: string, item: Vehicle): Promise<void> {
  if (!supabase || deniedTables.has('vehicles')) return;
  const { error } = await supabase.from('vehicles').upsert({
    id: item.id,
    user_id: userId,
    name: item.name,
    rate: item.rate,
    unit: item.unit,
  });
  handleSupabaseTableError('vehicles', 'save', error);
}

export async function upsertOperatorToSupabase(userId: string, item: Operator): Promise<void> {
  if (!supabase || deniedTables.has('operators')) return;
  const { error } = await supabase.from('operators').upsert({
    id: item.id,
    user_id: userId,
    name: item.name,
    vehicle_label: item.vehicleLabel,
  });
  handleSupabaseTableError('operators', 'save', error);
}

export async function upsertWorkRecordsToSupabase(userId: string, items: WorkRecord[]): Promise<void> {
  if (!supabase || items.length === 0 || deniedTables.has('work_records')) return;
  const { error } = await supabase.from('work_records').upsert(
    items.map((r) => ({
      id: r.id,
      user_id: userId,
      customer: r.customer,
      project: r.project,
      vehicle: r.vehicle,
      operator: r.operator,
      work_date: r.date,
      time_range: r.timeRange,
      start_time: r.startTime,
      end_time: r.endTime,
      break_hours: r.breakHours,
      net_hours: r.netHours,
      rate: r.rate,
      amount: r.amount,
      status: r.status,
      source: r.source,
      note: r.note ?? null,
    }))
  );
  handleSupabaseTableError('work_records', 'save', error);
}

export async function upsertBillToSupabase(userId: string, bill: Bill): Promise<void> {
  if (!supabase || deniedTables.has('bills')) return;
  const { error } = await supabase.from('bills').upsert({
    id: bill.id,
    user_id: userId,
    bill_number: bill.number,
    bill_date: bill.date,
    customer: bill.customer,
    project: bill.project,
    vehicle: bill.vehicle,
    operator: bill.operator,
    rate_label: bill.rateLabel,
    status: bill.status,
    total: bill.total,
    advance: bill.advance,
    summary_note: bill.summaryNote ?? null,
    items: bill.items,
    payments: bill.payments,
  });
  handleSupabaseTableError('bills', 'save', error);
}
