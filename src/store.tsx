import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { BILL_PRESETS, DEFAULT_BILL_TEMPLATE, INITIAL_STATE, isMarketplaceCategory } from './data/seed';
import {
  isSupabaseConfigured,
  loadWorkspaceFromSupabase,
  signInWithGoogleSupabase,
  signOutSupabase,
  supabase,
  upsertBillToSupabase,
  upsertCustomerToSupabase,
  upsertOperatorToSupabase,
  upsertProfileToSupabase,
  upsertProjectToSupabase,
  upsertVehicleToSupabase,
  upsertWorkRecordsToSupabase,
  verifyEmailOtpSupabase,
} from './supabase';
import type {
  AppState,
  Bill,
  BillCategory,
  BillLineItem,
  BillTemplate,
  BusinessProfile,
  CustomBillField,
  Customer,
  Language,
  Operator,
  Project,
  ScannedFieldRow,
  ScreenId,
  SiteProofPhoto,
  Vehicle,
  WorkRecord,
} from './types';
import { calcBillBalance, calcBillPaid, todayDDMMYYYY } from './utils';

const STORAGE_KEY = 'bill_easierzz_state_v2';

interface AppContextValue {
  state: AppState;
  activeScreen: ScreenId;
  activeBillId: string;
  authReady: boolean;
  authUser: User | null;
  authenticatedEmail: string;
  authProvider: 'google' | 'email' | null;
  supabaseConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  verifyEmailOtp: (email: string, code: string) => Promise<{ onboardingCompleted: boolean }>;
  signOutUser: () => Promise<void>;
  saveBusinessProfileToCloud: (patch: Partial<BusinessProfile>) => Promise<void>;
  draftPreset: {
    category?: BillCategory;
    customer: string;
    project: string;
    vehicle: string;
    operator: string;
    items: BillLineItem[];
    advance: number;
    editingBillId?: string;
    extraExpenses?: number;
    extraExpensesLabel?: string;
    discount?: number;
    taxPercent?: number;
    notes?: string;
    customFields?: CustomBillField[];
    siteProofs?: SiteProofPhoto[];
  } | null;
  toast: string | null;
  showToast: (msg: string) => void;
  focusProofPending: boolean;
  clearFocusProof: () => void;
  navigate: (screen: ScreenId, options?: { billId?: string; focusProof?: boolean }) => void;
  toggleLang: () => void;
  setLang: (lang: Language) => void;
  updateBusiness: (patch: Partial<BusinessProfile>) => void;
  completeOnboarding: (
    business: Partial<BusinessProfile>,
    vehicle?: Omit<Vehicle, 'id'>,
    customerName?: string,
    projectName?: string
  ) => void;
  addCustomer: (name: string, phone?: string) => Customer;
  addProject: (name: string, customerName: string) => Project;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Vehicle;
  addOperator: (name: string, vehicleLabel: string) => Operator;
  addPayment: (billId: string, amount: number, method: string, note?: string) => void;
  cancelBill: (billId: string) => void;
  updateBillSiteProofs: (billId: string, siteProofs: SiteProofPhoto[], detectedPlace?: string) => void;
  saveBillFromEditor: (params: {
    editingBillId?: string;
    category?: BillCategory;
    customer: string;
    project: string;
    vehicle: string;
    operator: string;
    items: BillLineItem[];
    advance: number;
    issueNow: boolean;
    extraExpenses?: number;
    extraExpensesLabel?: string;
    discount?: number;
    taxPercent?: number;
    notes?: string;
    customFields?: CustomBillField[];
    siteProofs?: SiteProofPhoto[];
  }) => Bill;
  updateBillTemplate: (patch: Partial<BillTemplate>) => void;
  applyBillPreset: (category: BillCategory, keepBranding?: boolean) => void;
  resetBillTemplate: () => void;
  openNewBillFromPreset: (preset: AppContextValue['draftPreset']) => void;
  openNewBillForCategory: (category: BillCategory) => void;
  openEditBill: (bill: Bill) => void;
  addRecordToBill: (record: WorkRecord) => void;
  updateScanRows: (rows: ScannedFieldRow[]) => void;
  updateScanMeta: (meta: AppState['pendingScanMeta']) => void;
  confirmScannedRows: (rows: ScannedFieldRow[], meta: AppState['pendingScanMeta']) => void;
  confirmScannedMarketBill: (params: {
    category: BillCategory;
    customer: string;
    storeName: string;
    date: string;
    items: BillLineItem[];
    discount: number;
    taxPercent: number;
    paidAmount: number;
  }) => void;
  clearPendingScan: () => void;
  updateAdminLimit: (bizId: string, newLimit: number) => void;
  retryFailedJob: (jobId: string) => void;
  addPhotoQueueItem: (
    label: string,
    state: 'ready' | 'reading' | 'failed',
    detail: string,
    imageUrl?: string
  ) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      business: { ...INITIAL_STATE.business, ...(parsed.business ?? {}) },
      billTemplate: {
        ...DEFAULT_BILL_TEMPLATE,
        ...(parsed.billTemplate ?? {}),
        customFields: Array.isArray(parsed.billTemplate?.customFields)
          ? parsed.billTemplate.customFields
          : [],
      },
      // Always start Photo Scan fresh without stale old images or base64 blobs
      photoQueue: [],
      pendingScanMeta: { ...INITIAL_STATE.pendingScanMeta },
      pendingScanRows: [],
    };
  } catch {
    return INITIAL_STATE;
  }
}

function detectAuthProvider(user: User | null): 'google' | 'email' | null {
  if (!user) return null;
  const provider = user.app_metadata?.provider;
  if (provider === 'google') return 'google';
  if (Array.isArray(user.identities) && user.identities.some((i) => i.provider === 'google')) {
    return 'google';
  }
  return 'email';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeScreen, setActiveScreen] = useState<ScreenId>('landing');
  const [activeBillId, setActiveBillId] = useState<string>('');
  const [draftPreset, setDraftPreset] = useState<AppContextValue['draftPreset']>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authUser, setAuthUser] = useState<User | null>(null);

  const hydrateFromSupabase = async (user: User, redirectAfterOAuth = false) => {
    try {
      const remote = await loadWorkspaceFromSupabase(user);
      setState((prev) => ({
        ...prev,
        onboarded: Boolean(remote.profile.onboarded) || prev.onboarded,
        business: {
          ...prev.business,
          ...remote.profile,
          email: remote.profile.email || user.email || prev.business.email,
        },
        customers: remote.customers ?? prev.customers,
        projects: remote.projects ?? prev.projects,
        vehicles: remote.vehicles ?? prev.vehicles,
        operators: remote.operators ?? prev.operators,
        records: remote.records ?? prev.records,
        bills: remote.bills ?? prev.bills,
      }));
      if (remote.permissionDeniedTables.length > 0) {
        setToast('Cloud sync needs SQL permissions in Supabase. Changes are saved locally.');
      }
      if (redirectAfterOAuth) {
        setActiveScreen(remote.profile.onboarded ? 'home' : 'auth');
      }
      return Boolean(remote.profile.onboarded);
    } catch (err) {
      console.error('Could not load workspace from Supabase:', err);
      setState((prev) => ({
        ...prev,
        business: { ...prev.business, email: user.email || prev.business.email },
      }));
      return false;
    }
  };

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    const client = supabase;
    const isOAuthCallback =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=');

    void client.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        void hydrateFromSupabase(user, isOAuthCallback);
      }
    });

    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      setAuthUser(user);
      setAuthReady(true);
      if (event === 'SIGNED_IN' && user) {
        void hydrateFromSupabase(user, isOAuthCallback);
      } else if (event === 'SIGNED_OUT') {
        setAuthUser(null);
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      const toPersist: AppState = {
        ...state,
        photoQueue: [],
        pendingScanMeta: { ...INITIAL_STATE.pendingScanMeta },
        pendingScanRows: [],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.lang = state.lang;
  }, [state.lang]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const [focusProofPending, setFocusProofPending] = useState(false);

  const clearFocusProof = () => setFocusProofPending(false);

  const navigate = (screen: ScreenId, options?: { billId?: string; focusProof?: boolean }) => {
    if (options?.billId) {
      setActiveBillId(options.billId);
    }
    setFocusProofPending(Boolean(options?.focusProof));
    setActiveScreen(screen);
    if (!options?.focusProof) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toggleLang = () => {
    setState((prev) => ({ ...prev, lang: prev.lang === 'en' ? 'ta' : 'en' }));
  };

  const setLang = (lang: Language) => {
    setState((prev) => ({ ...prev, lang }));
  };

  const signInWithGoogle = async () => {
    await signInWithGoogleSupabase();
  };

  const verifyEmailOtp = async (
    email: string,
    code: string
  ): Promise<{ onboardingCompleted: boolean }> => {
    const user = await verifyEmailOtpSupabase(email, code);
    setAuthUser(user);
    const onboardingCompleted = await hydrateFromSupabase(user, false);
    showToast(state.lang === 'ta' ? 'மின்னஞ்சல் சரிபார்க்கப்பட்டது' : 'Email verified');
    return { onboardingCompleted };
  };

  const signOutUser = async () => {
    setAuthUser(null);
    setDraftPreset(null);
    setActiveBillId('');
    setState((prev) => ({
      ...INITIAL_STATE,
      lang: prev.lang,
      billTemplate: prev.billTemplate,
      onboarded: false,
    }));
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    if (window.location.hash.includes('access_token=') || window.location.search.includes('code=')) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    setActiveScreen('landing');
    showToast(state.lang === 'ta' ? 'வெளியேறியது' : 'Signed out');
    try {
      await signOutSupabase();
    } catch {
      // Ignore sign-out errors
    }
  };

  const saveBusinessProfileToCloud = async (patch: Partial<BusinessProfile>) => {
    if (!authUser) return;
    await upsertProfileToSupabase(authUser.id, patch);
  };

  const updateBusiness = (patch: Partial<BusinessProfile>) => {
    setState((prev) => ({
      ...prev,
      business: {
        ...prev.business,
        ...patch,
        logoText: patch.name
          ? patch.name.trim().charAt(0).toUpperCase() || 'B'
          : prev.business.logoText,
      },
    }));
  };

  const addCustomer = (name: string, phone = ''): Customer => {
    const clean = name.trim();
    const existing = state.customers.find((c) => c.name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;
    const item: Customer = { id: `c_${Date.now()}`, name: clean, phone };
    setState((prev) => ({ ...prev, customers: [...prev.customers, item] }));
    if (authUser) void upsertCustomerToSupabase(authUser.id, item);
    return item;
  };

  const addProject = (name: string, customerName: string): Project => {
    const clean = name.trim();
    const existing = state.projects.find((p) => p.name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;
    const cust = state.customers.find((c) => c.name === customerName);
    const item: Project = {
      id: `p_${Date.now()}`,
      name: clean,
      customerId: cust?.id ?? '',
      customerName,
    };
    setState((prev) => ({ ...prev, projects: [...prev.projects, item] }));
    if (authUser) void upsertProjectToSupabase(authUser.id, item);
    return item;
  };

  const addVehicle = (vehicle: Omit<Vehicle, 'id'>): Vehicle => {
    const existing = state.vehicles.find(
      (v) => v.name.toLowerCase() === vehicle.name.trim().toLowerCase()
    );
    if (existing) return existing;
    const item: Vehicle = { ...vehicle, id: `v_${Date.now()}` };
    setState((prev) => ({ ...prev, vehicles: [...prev.vehicles, item] }));
    if (authUser) void upsertVehicleToSupabase(authUser.id, item);
    return item;
  };

  const addOperator = (name: string, vehicleLabel: string): Operator => {
    const item: Operator = {
      id: `o_${Date.now()}`,
      name: name.trim(),
      vehicleLabel: vehicleLabel.trim(),
    };
    setState((prev) => ({ ...prev, operators: [...prev.operators, item] }));
    if (authUser) void upsertOperatorToSupabase(authUser.id, item);
    return item;
  };

  const completeOnboarding = (
    business: Partial<BusinessProfile>,
    vehicle?: Omit<Vehicle, 'id'>,
    customerName?: string,
    projectName?: string
  ) => {
    let createdVehicle: Vehicle | null = null;
    let createdCustomer: Customer | null = null;
    let createdProject: Project | null = null;

    setState((prev) => {
      const nextBusiness: BusinessProfile = {
        ...prev.business,
        ...business,
        logoText: (business.name ?? prev.business.name).trim().charAt(0).toUpperCase() || 'B',
      };
      let nextVehicles = prev.vehicles;
      if (vehicle && vehicle.name.trim()) {
        const exists = prev.vehicles.some(
          (v) => v.name.toLowerCase() === vehicle.name.trim().toLowerCase()
        );
        if (!exists) {
          createdVehicle = { id: `v_${Date.now()}`, ...vehicle };
          nextVehicles = [createdVehicle, ...prev.vehicles];
        }
      }
      let nextCustomers = prev.customers;
      let nextProjects = prev.projects;
      if (customerName && customerName.trim()) {
        let cust = prev.customers.find(
          (c) => c.name.toLowerCase() === customerName.trim().toLowerCase()
        );
        if (!cust) {
          cust = { id: `c_${Date.now()}`, name: customerName.trim(), phone: '' };
          createdCustomer = cust;
          nextCustomers = [cust, ...prev.customers];
        }
        if (projectName && projectName.trim()) {
          const projExists = prev.projects.some(
            (p) => p.name.toLowerCase() === projectName.trim().toLowerCase()
          );
          if (!projExists) {
            createdProject = {
              id: `p_${Date.now()}`,
              name: projectName.trim(),
              customerId: cust.id,
              customerName: cust.name,
            };
            nextProjects = [createdProject, ...prev.projects];
          }
        }
      }
      return {
        ...prev,
        business: nextBusiness,
        vehicles: nextVehicles,
        customers: nextCustomers,
        projects: nextProjects,
        onboarded: true,
      };
    });

    if (authUser) {
      void upsertProfileToSupabase(authUser.id, {
        ...business,
        email: business.email || authUser.email || state.business.email,
        logoText: (business.name ?? state.business.name).trim().charAt(0).toUpperCase() || 'B',
        onboarded: true,
      });
      if (createdVehicle) void upsertVehicleToSupabase(authUser.id, createdVehicle);
      if (createdCustomer) void upsertCustomerToSupabase(authUser.id, createdCustomer);
      if (createdProject) void upsertProjectToSupabase(authUser.id, createdProject);
    }

    showToast(state.lang === 'ta' ? 'அமைப்பு முடிந்தது' : 'Business setup saved');
    navigate('home');
  };

  const addPayment = (billId: string, amount: number, method: string, note?: string) => {
    let updatedBill: Bill | null = null;
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((bill) => {
        if (bill.id !== billId) return bill;
        const nextBill: Bill = {
          ...bill,
          payments: [
            ...bill.payments,
            {
              id: `pay_${Date.now()}`,
              date: todayDDMMYYYY(),
              amount,
              method,
              note,
            },
          ],
        };
        const balance = calcBillBalance(nextBill);
        nextBill.status = balance <= 0 ? 'Paid' : 'Part paid';
        updatedBill = nextBill;
        return nextBill;
      }),
    }));
    if (authUser && updatedBill) {
      void upsertBillToSupabase(authUser.id, updatedBill);
    }
    showToast(state.lang === 'ta' ? 'பணம் பதிவு செய்யப்பட்டது' : 'Payment recorded');
  };

  const cancelBill = (billId: string) => {
    let updatedBill: Bill | null = null;
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => {
        if (b.id !== billId) return b;
        updatedBill = { ...b, status: 'Cancelled' };
        return updatedBill;
      }),
    }));
    if (authUser && updatedBill) {
      void upsertBillToSupabase(authUser.id, updatedBill);
    }
    showToast(state.lang === 'ta' ? 'பில் ரத்து செய்யப்பட்டது' : 'Bill cancelled');
  };

  const updateBillSiteProofs = (
    billId: string,
    siteProofs: SiteProofPhoto[],
    detectedPlace?: string
  ) => {
    const normalized = siteProofs.length > 0 ? siteProofs : undefined;
    const existing = state.bills.find((b) => b.id === billId);
    const nextProject =
      detectedPlace && existing && !existing.project.trim()
        ? detectedPlace
        : existing?.project;
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === billId
          ? {
              ...b,
              siteProofs: normalized,
              ...(detectedPlace && !b.project.trim() ? { project: detectedPlace } : {}),
            }
          : b
      ),
    }));
    if (authUser && existing) {
      void upsertBillToSupabase(authUser.id, {
        ...existing,
        siteProofs: normalized,
        project: nextProject ?? existing.project,
      });
    }
  };

  const saveBillFromEditor: AppContextValue['saveBillFromEditor'] = ({
    editingBillId,
    category,
    customer,
    project,
    vehicle,
    operator,
    items,
    advance,
    issueNow,
    extraExpenses = 0,
    extraExpensesLabel,
    discount = 0,
    taxPercent = 0,
    notes,
    customFields,
    siteProofs,
  }) => {
    const resolvedCategory: BillCategory = category ?? 'work';
    const isMarket = isMarketplaceCategory(resolvedCategory);
    const subtotal = items.reduce((sum, it) => sum + it.netHours * it.rate, 0);
    const afterDiscount = Math.max(0, subtotal + extraExpenses - discount);
    const taxAmount = taxPercent > 0 ? (afterDiscount * taxPercent) / 100 : 0;
    const total = Math.round(afterDiscount + taxAmount);
    const rate = items[0]?.rate ?? 0;
    const matchedVeh = state.vehicles.find((v) => v.name === vehicle);
    const unitShort =
      matchedVeh?.unit === 'Per trip' ? 'trip' : matchedVeh?.unit === 'Per day' ? 'day' : 'hr';
    const prefix = state.billTemplate.numberPrefix || BILL_PRESETS[resolvedCategory].template.numberPrefix;
    const nextNumber = `${prefix}${String(state.bills.length + 1).padStart(3, '0')}`;
    const computedRateLabel = isMarket
      ? `${items.length} ${items.length === 1 ? 'item' : 'items'} • ${BILL_PRESETS[resolvedCategory].shortLabel}`
      : `₹${rate.toLocaleString('en-IN')} / ${unitShort}`;

    const customPayload = {
      category: resolvedCategory,
      extraExpenses: extraExpenses > 0 ? extraExpenses : undefined,
      extraExpensesLabel: extraExpenses > 0 ? extraExpensesLabel : undefined,
      discount: discount > 0 ? discount : undefined,
      taxPercent: taxPercent > 0 ? taxPercent : undefined,
      notes: notes?.trim() ? notes.trim() : undefined,
      customFields:
        customFields && customFields.length > 0 ? customFields : undefined,
      siteProofs: siteProofs && siteProofs.length > 0 ? siteProofs : undefined,
    };

    let savedBill: Bill;
    if (editingBillId) {
      const existing = state.bills.find((b) => b.id === editingBillId);
      const paid = existing ? calcBillPaid({ ...existing, advance }) : advance;
      savedBill = {
        id: editingBillId,
        number:
          existing && existing.status !== 'Draft'
            ? existing.number
            : issueNow
              ? nextNumber
              : existing?.number ?? `DRAFT-${Date.now()}`,
        date: existing?.date ?? todayDDMMYYYY(),
        customer,
        project,
        vehicle,
        operator,
        rateLabel: computedRateLabel,
        status: issueNow ? (total - paid <= 0 ? 'Paid' : 'Part paid') : 'Draft',
        items,
        total,
        advance,
        payments: existing?.payments ?? [],
        ...customPayload,
      };
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((b) => (b.id === editingBillId ? savedBill : b)),
      }));
    } else {
      savedBill = {
        id: `b_${Date.now()}`,
        number: issueNow ? nextNumber : `DRAFT-${state.bills.length + 1}`,
        date: todayDDMMYYYY(),
        customer,
        project,
        vehicle,
        operator,
        rateLabel: computedRateLabel,
        status: issueNow ? (total - advance <= 0 ? 'Paid' : 'Part paid') : 'Draft',
        items,
        total,
        advance,
        payments: [],
        ...customPayload,
      };
      setState((prev) => ({
        ...prev,
        bills: [savedBill, ...prev.bills],
      }));
    }

    if (authUser) {
      void upsertBillToSupabase(authUser.id, savedBill);
    }

    setActiveBillId(savedBill.id);
    setDraftPreset(null);
    showToast(
      issueNow
        ? state.lang === 'ta'
          ? `பில் ${savedBill.number} வெளியிடப்பட்டது`
          : `Bill ${savedBill.number} issued`
        : state.lang === 'ta'
          ? 'வரைவாக சேமிக்கப்பட்டது'
          : 'Saved as draft'
    );
    return savedBill;
  };

  const updateBillTemplate = (patch: Partial<BillTemplate>) => {
    setState((prev) => ({
      ...prev,
      billTemplate: { ...prev.billTemplate, ...patch },
    }));
  };

  const applyBillPreset = (category: BillCategory, keepBranding = true) => {
    const preset = BILL_PRESETS[category].template;
    setState((prev) => ({
      ...prev,
      billTemplate: {
        ...preset,
        address: keepBranding ? prev.billTemplate.address : preset.address,
        gstin: keepBranding ? prev.billTemplate.gstin : preset.gstin,
        paymentDetails: keepBranding ? prev.billTemplate.paymentDetails : preset.paymentDetails,
        showLogo: keepBranding ? prev.billTemplate.showLogo : preset.showLogo,
        signatureLabel: keepBranding
          ? prev.billTemplate.signatureLabel || preset.signatureLabel
          : preset.signatureLabel,
        customFields: preset.customFields.map((f) => ({ ...f })),
      },
    }));
  };

  const resetBillTemplate = () => {
    setState((prev) => ({
      ...prev,
      billTemplate: DEFAULT_BILL_TEMPLATE,
    }));
    showToast(state.lang === 'ta' ? 'பில் வடிவம் மீட்டமைக்கப்பட்டது' : 'Bill format reset to default');
  };

  const openNewBillFromPreset = (preset: AppContextValue['draftPreset']) => {
    setDraftPreset(preset);
    navigate('new-bill');
  };

  const openNewBillForCategory = (category: BillCategory) => {
    setDraftPreset({
      category,
      customer: '',
      project: '',
      vehicle: '',
      operator: '',
      items: [
        {
          id: `row_${Date.now()}`,
          date: todayDDMMYYYY(),
          timeRange: '',
          description: '',
          unitsLabel: BILL_PRESETS[category].sampleUnit,
          breakHours: 0,
          netHours: isMarketplaceCategory(category) ? 1 : 0,
          rate: 0,
          source: 'manual',
        },
      ],
      advance: 0,
    });
    navigate('new-bill');
  };

  const openEditBill = (bill: Bill) => {
    const cat = bill.category ?? 'work';
    setDraftPreset({
      category: cat,
      customer: bill.customer,
      project: bill.project,
      vehicle: bill.vehicle,
      operator: bill.operator,
      items: bill.items,
      advance: bill.advance,
      editingBillId: bill.id,
      extraExpenses: bill.extraExpenses,
      extraExpensesLabel: bill.extraExpensesLabel,
      discount: bill.discount,
      taxPercent: bill.taxPercent,
      notes: bill.notes,
      customFields: bill.customFields,
      siteProofs: bill.siteProofs,
    });
    navigate('new-bill');
  };

  const addRecordToBill = (record: WorkRecord) => {
    setDraftPreset({
      category: 'work',
      customer: record.customer,
      project: record.project,
      vehicle: record.vehicle,
      operator: record.operator,
      items: [
        {
          id: `item_${Date.now()}`,
          date: record.date,
          timeRange: record.timeRange,
          breakHours: record.breakHours,
          netHours: record.netHours,
          rate: record.rate,
          source: record.source,
        },
      ],
      advance: 0,
    });
    navigate('new-bill');
  };

  const updateScanRows = (rows: ScannedFieldRow[]) => {
    setState((prev) => ({ ...prev, pendingScanRows: rows }));
  };

  const updateScanMeta = (meta: AppState['pendingScanMeta']) => {
    setState((prev) => ({ ...prev, pendingScanMeta: meta }));
  };

  const confirmScannedRows = (rows: ScannedFieldRow[], meta: AppState['pendingScanMeta']) => {
    const newRecords: WorkRecord[] = rows.map((row, idx) => {
      const appAmount = Math.round(row.netHours * row.ratePerHour);
      const chosenAmount =
        row.amountChoice === 'book' && row.notebookTotal > 0 ? row.notebookTotal : appAmount;
      return {
        id: `rec_scan_${Date.now()}_${idx}`,
        customer: meta.customer,
        project: row.location || meta.project,
        vehicle: meta.vehicle,
        operator: meta.operator,
        date: row.date,
        timeRange: `${row.startTime} – ${row.endTime}`,
        startTime: row.startTime,
        endTime: row.endTime,
        breakHours: row.breakHours,
        netHours: row.netHours,
        rate: row.ratePerHour,
        amount: chosenAmount,
        status: 'Confirmed',
        source: 'photo',
      };
    });

    const billItems: BillLineItem[] = rows.map((row, idx) => {
      const appAmount = Math.round(row.netHours * row.ratePerHour);
      const effectiveRate =
        row.amountChoice === 'book' && row.notebookTotal > 0 && row.netHours > 0
          ? Math.round(row.notebookTotal / row.netHours)
          : row.ratePerHour;
      return {
        id: `scan_item_${Date.now()}_${idx}`,
        date: row.date,
        timeRange: `${row.startTime} – ${row.endTime}`,
        breakHours: row.breakHours,
        netHours: row.netHours,
        rate: effectiveRate || (appAmount > 0 ? row.ratePerHour : 0),
        source: 'photo',
      };
    });

    if (authUser) {
      void upsertWorkRecordsToSupabase(authUser.id, newRecords);
    }

    setState((prev) => {
      const existingRemaining = prev.records.filter(
        (r) => !(r.status === 'Needs review' && r.date === rows[0]?.date)
      );
      return {
        ...prev,
        records: [...newRecords, ...existingRemaining],
        photoQueue: [],
        pendingScanMeta: { ...INITIAL_STATE.pendingScanMeta },
        pendingScanRows: [],
        adminBusinesses: prev.adminBusinesses.map((ab, i) =>
          i === 0
            ? {
                ...ab,
                photosUsed: Math.min(ab.photoLimit, ab.photosUsed + 1),
                estimatedCost: ab.estimatedCost + 3,
              }
            : ab
        ),
      };
    });

    setDraftPreset({
      category: 'work',
      customer: meta.customer,
      project: meta.project,
      vehicle: meta.vehicle,
      operator: meta.operator,
      items: billItems,
      advance: 0,
    });
    showToast(
      state.lang === 'ta'
        ? 'சரிபார்க்கப்பட்ட வரிகள் பில்லில் சேர்க்கப்பட்டன'
        : 'Verified rows added to bill'
    );
    navigate('new-bill');
  };

  const confirmScannedMarketBill: AppContextValue['confirmScannedMarketBill'] = ({
    category,
    customer,
    storeName,
    items,
    discount,
    taxPercent,
    paidAmount,
  }) => {
    setState((prev) => ({
      ...prev,
      photoQueue: [],
      pendingScanMeta: { ...INITIAL_STATE.pendingScanMeta },
      pendingScanRows: [],
    }));
    setDraftPreset({
      category,
      customer: customer || storeName || '',
      project: storeName || '',
      vehicle: '',
      operator: '',
      items,
      advance: paidAmount || 0,
      discount: discount || 0,
      taxPercent: taxPercent || 0,
    });
    showToast(
      state.lang === 'ta'
        ? 'ஸ்கேன் செய்த பொருட்கள் பில்லில் சேர்க்கப்பட்டன'
        : `Added ${items.length} scanned items to ${BILL_PRESETS[category].shortLabel} bill`
    );
    navigate('new-bill');
  };

  const clearPendingScan = () => {
    setState((prev) => ({
      ...prev,
      photoQueue: [],
      pendingScanMeta: { ...INITIAL_STATE.pendingScanMeta },
      pendingScanRows: [],
    }));
  };

  const updateAdminLimit = (bizId: string, newLimit: number) => {
    setState((prev) => ({
      ...prev,
      adminBusinesses: prev.adminBusinesses.map((b) =>
        b.id === bizId ? { ...b, photoLimit: newLimit } : b
      ),
    }));
    showToast(`Photo limit updated to ${newLimit}`);
  };

  const retryFailedJob = (jobId: string) => {
    setState((prev) => ({
      ...prev,
      failedJobs: prev.failedJobs.map((j) => (j.id === jobId ? { ...j, status: 'retrying' } : j)),
    }));
    window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        failedJobs: prev.failedJobs.map((j) => (j.id === jobId ? { ...j, status: 'resolved' } : j)),
      }));
      showToast('AI job retry completed');
    }, 1000);
  };

  const addPhotoQueueItem = (
    label: string,
    itemState: 'ready' | 'reading' | 'failed',
    detail: string,
    imageUrl?: string
  ) => {
    setState((prev) => ({
      ...prev,
      photoQueue: [
        { id: `pq_${Date.now()}`, label, state: itemState, detail, imageUrl },
        ...prev.photoQueue.slice(0, 4),
      ],
    }));
  };

  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    void signOutSupabase().catch(() => {});
    setAuthUser(null);
    setState(INITIAL_STATE);
    setDraftPreset(null);
    setActiveBillId('');
    setActiveScreen('landing');
    showToast('Account data reset');
  };

  const authenticatedEmail = authUser?.email || '';
  const authProvider = detectAuthProvider(authUser);

  return (
    <AppContext.Provider
      value={{
        state,
        activeScreen,
        activeBillId,
        authReady,
        authUser,
        authenticatedEmail,
        authProvider,
        supabaseConfigured: isSupabaseConfigured,
        signInWithGoogle,
        verifyEmailOtp,
        signOutUser,
        saveBusinessProfileToCloud,
        draftPreset,
        toast,
        showToast,
        focusProofPending,
        clearFocusProof,
        navigate,
        toggleLang,
        setLang,
        updateBusiness,
        completeOnboarding,
        addCustomer,
        addProject,
        addVehicle,
        addOperator,
        addPayment,
        cancelBill,
        updateBillSiteProofs,
        saveBillFromEditor,
        updateBillTemplate,
        applyBillPreset,
        resetBillTemplate,
        openNewBillFromPreset,
        openNewBillForCategory,
        openEditBill,
        addRecordToBill,
        updateScanRows,
        updateScanMeta,
        confirmScannedRows,
        confirmScannedMarketBill,
        clearPendingScan,
        updateAdminLimit,
        retryFailedJob,
        addPhotoQueueItem,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
