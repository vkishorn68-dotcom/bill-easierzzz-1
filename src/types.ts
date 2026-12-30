export type Language = 'en' | 'ta';
export type BillLangPref = 'en' | 'ta' | 'both';
export type HourRounding = 'exact' | '15m' | '30m';

export type ScreenId =
  | 'landing'
  | 'auth'
  | 'home'
  | 'records'
  | 'new-bill'
  | 'photo-scan'
  | 'bills'
  | 'directory'
  | 'settings'
  | 'admin'
  | 'documents'
  | 'bill-format';

export type RecordStatus = 'Needs review' | 'Confirmed' | 'Billed';
export type RecordSource = 'photo' | 'manual';
export type BillStatus = 'Draft' | 'Part paid' | 'Paid' | 'Cancelled';
export type FieldStatus = 'Clear' | 'Please check' | 'Not readable' | 'Not written';
export type RateUnit = 'Per hour' | 'Per day' | 'Per trip' | 'Fixed';

export interface BusinessProfile {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  languagePref: BillLangPref;
  hourRounding: HourRounding;
  whatsappLinked: boolean;
  whatsappNumber: string;
  logoText: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
}

export interface Project {
  id: string;
  name: string;
  customerId: string;
  customerName: string;
}

export interface Vehicle {
  id: string;
  name: string;
  rate: number;
  unit: RateUnit;
}

export interface Operator {
  id: string;
  name: string;
  vehicleLabel: string;
}

export interface WorkRecord {
  id: string;
  customer: string;
  project: string;
  vehicle: string;
  operator: string;
  date: string; // DD-MM-YYYY
  timeRange: string;
  startTime: string;
  endTime: string;
  breakHours: number;
  netHours: number;
  rate: number;
  amount: number;
  status: RecordStatus;
  source: RecordSource;
  note?: string;
}

export type BillCategory =
  | 'work'
  | 'supermarket'
  | 'grocery'
  | 'vegetables'
  | 'medical'
  | 'custom';

export interface BillLineItem {
  id: string;
  date: string;
  timeRange: string;
  breakHours: number;
  netHours: number;
  rate: number;
  source: RecordSource;
  description?: string;
  unitsLabel?: string;
  metaCode?: string;
}

export interface PaymentEntry {
  id: string;
  date: string;
  amount: number;
  method: string;
  note?: string;
}

export interface CustomBillField {
  id: string;
  label: string;
  value: string;
}

export type BillHeaderTheme = 'black' | 'navy' | 'slate' | 'forest';

export interface BillTemplate {
  category: BillCategory;
  title: string;
  numberPrefix: string;
  headerTheme: BillHeaderTheme;
  showLogo: boolean;
  address: string;
  gstin: string;
  showDate: boolean;
  showTimeRange: boolean;
  showBreak: boolean;
  showProject: boolean;
  showVehicleOperator: boolean;
  showAdvance: boolean;
  itemLabel: string;
  qtyLabel: string;
  showUnit: boolean;
  unitLabel: string;
  showMetaCode: boolean;
  metaCodeLabel: string;
  rateLabel: string;
  enableExtraExpenses: boolean;
  extraExpensesLabel: string;
  enableDiscount: boolean;
  enableTax: boolean;
  defaultTaxPercent: number;
  paymentDetails: string;
  termsText: string;
  showSignature: boolean;
  signatureLabel: string;
  customFields: CustomBillField[];
}

export interface SiteProofPhoto {
  id: string;
  imageUrl: string;
  storagePath?: string;
  capturedAt: string;
  latitude?: number;
  longitude?: number;
  altitude?: number | null;
  accuracy?: number;
  placeName?: string;
  note?: string;
}

export interface Bill {
  id: string;
  number: string;
  date: string;
  category?: BillCategory;
  customer: string;
  project: string;
  vehicle: string;
  operator: string;
  rateLabel: string;
  status: BillStatus;
  items: BillLineItem[];
  total: number;
  advance: number;
  payments: PaymentEntry[];
  summaryNote?: string;
  extraExpenses?: number;
  extraExpensesLabel?: string;
  discount?: number;
  taxPercent?: number;
  notes?: string;
  customFields?: CustomBillField[];
  siteProofs?: SiteProofPhoto[];
}

export interface ScannedFieldRow {
  id: string;
  date: string;
  startTime: string;
  startStatus: FieldStatus;
  endTime: string;
  endStatus: FieldStatus;
  endWrittenNote: string;
  endChecked: boolean;
  breakHours: number;
  breakStatus: FieldStatus;
  location: string;
  locationStatus: FieldStatus;
  netHours: number;
  ratePerHour: number;
  notebookTotal: number;
  amountChoice: 'app' | 'book';
  rawText?: string;
}

export interface AdminBusinessRow {
  id: string;
  name: string;
  photosUsed: number;
  photoLimit: number;
  estimatedCost: number;
}

export interface FailedJob {
  id: string;
  jobCode: string;
  error: string;
  timestamp: string;
  status: 'failed' | 'retrying' | 'resolved';
}

export interface PhotoQueueItem {
  id: string;
  label: string;
  state: 'ready' | 'reading' | 'failed';
  detail: string;
  imageUrl?: string;
}

export interface AppState {
  lang: Language;
  business: BusinessProfile;
  customers: Customer[];
  projects: Project[];
  vehicles: Vehicle[];
  operators: Operator[];
  records: WorkRecord[];
  bills: Bill[];
  adminBusinesses: AdminBusinessRow[];
  failedJobs: FailedJob[];
  photoQueue: PhotoQueueItem[];
  pendingScanRows: ScannedFieldRow[];
  pendingScanMeta: {
    customer: string;
    project: string;
    vehicle: string;
    operator: string;
    imageUrl: string;
  };
  onboarded: boolean;
  billTemplate: BillTemplate;
}
