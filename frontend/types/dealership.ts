export type StaffRole = 'owner' | 'sales_manager' | 'inventory_manager' | 'accountant' | 'staff';

export type VehicleStatus =
  | 'draft'
  | 'in_prep'
  | 'available'
  | 'reserved'
  | 'sold'
  | 'delivered'
  | 'archived';

export interface StatusHistoryEntry {
  fromStatus: string | null;
  toStatus: string;
  changedBy: string;
  changedAt: string;
  note?: string | null;
}

export interface CustomerRecord {
  id: number;
  documentId: string;
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  notes?: string;
  source?: string;
  enquiries?: Array<Partial<Enquiry>>;
  testDrives?: Array<Partial<TestDrive>>;
  reservations?: Array<Partial<Reservation>>;
  sales?: Array<Partial<Sale>>;
  createdAt?: string;
}

export interface CmsPage {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  body?: string;
  seoTitle?: string;
  seoDescription?: string;
  isPublished: boolean;
}

export interface CmsRedirect {
  id: number;
  documentId: string;
  sourcePath: string;
  destinationPath: string;
  permanent: boolean;
  isActive: boolean;
}

export interface StaffUser {
  id: number;
  username: string;
  email: string;
  fullName?: string;
  phone?: string;
  department?: string;
  staffRole: StaffRole;
  isActiveStaff?: boolean;
  blocked?: boolean;
  createdAt?: string;
}

export interface VehicleProfitSummary {
  acquisitionCost: number;
  totalExpenses: number;
  totalCostBasis: number;
  revenueBasis: number;
  grossProfit: number;
  profitMarginPercent: number;
  daysInStock: number | null;
}

export interface VehicleVideo {
  title: string;
  url: string;
  thumbnailUrl?: string;
}

export interface Vehicle {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  stockNumber: string;
  vin: string;
  make: string;
  model: string;
  trim?: string;
  year: number;
  price: number;
  originalPrice?: number | null;
  mileage: number;
  fuelType: 'petrol' | 'diesel' | 'hybrid' | 'plug_in_hybrid' | 'electric' | 'other';
  transmission: 'automatic' | 'manual' | 'cvt' | 'dct';
  drivetrain?: 'fwd' | 'rwd' | 'awd' | 'four_wd';
  bodyType: 'sedan' | 'suv' | 'hatchback' | 'coupe' | 'convertible' | 'wagon' | 'pickup' | 'van';
  exteriorColor?: string;
  interiorColor?: string;
  engine?: string;
  horsepower?: number;
  doors?: number;
  seats?: number;
  condition: 'new' | 'certified_pre_owned' | 'used';
  status: VehicleStatus;
  statusHistory?: StatusHistoryEntry[];
  isFeatured: boolean;
  ownershipType: 'company_owned' | 'partner_consignment';
  location?: string;
  shortDescription?: string;
  description?: string;
  features?: string[];
  inspectionSummary?: {
    overallScore?: string;
    certifiedDate?: string;
    highlights?: string[];
  };
  primaryImageUrl?: string;
  galleryUrls?: string[];
  exteriorImages?: string[];
  interiorImages?: string[];
  videos?: VehicleVideo[];
  reservationDepositAmount: number;
  isAvailableForReservation?: boolean;
  // Admin-only fields
  acquisitionCost?: number;
  acquisitionDate?: string;
  acquisitionSource?: string;
  acquisitionNotes?: string;
  reconditioningBudget?: number;
  totalExpenses?: number;
  profitSummary?: VehicleProfitSummary;
  expenses?: VehicleExpense[];
  sale?: Sale | null;
  createdAt?: string;
}

export interface VehicleExpense {
  id: number;
  documentId: string;
  title: string;
  category:
    | 'reconditioning'
    | 'mechanical'
    | 'bodywork'
    | 'detailing'
    | 'inspection'
    | 'registration'
    | 'transport'
    | 'marketing'
    | 'other';
  amount: number;
  expenseDate: string;
  vendorName?: string;
  invoiceNumber?: string;
  status: 'pending' | 'approved' | 'paid' | 'cancelled';
  notes?: string;
  vehicle?: Partial<Vehicle>;
  recordedBy?: Partial<StaffUser>;
}

export interface Enquiry {
  id: number;
  documentId: string;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredContact: 'phone' | 'email' | 'whatsapp';
  enquiryType: 'vehicle_enquiry' | 'finance' | 'trade_in' | 'general';
  message: string;
  tradeInDetails?: Record<string, any> | null;
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'closed';
  internalNotes?: string;
  source?: string;
  vehicle?: Partial<Vehicle> | null;
  assignedTo?: Partial<StaffUser> | null;
  createdAt: string;
}

export interface TestDrive {
  id: number;
  documentId: string;
  bookingCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredDate: string;
  preferredTimeSlot: string;
  driverLicenseVerified: boolean;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  internalNotes?: string;
  vehicle?: Partial<Vehicle> | null;
  assignedTo?: Partial<StaffUser> | null;
  createdAt: string;
}

export interface Reservation {
  id: number;
  documentId: string;
  reservationCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  depositAmount: number;
  currency: string;
  status: 'pending_payment' | 'active' | 'expired' | 'converted_to_sale' | 'cancelled' | 'refunded';
  expiresAt?: string;
  notes?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  vehicle?: Partial<Vehicle> | null;
  payments?: Payment[];
  createdAt?: string;
}

export interface Payment {
  id: number;
  documentId: string;
  paymentReference: string;
  paymentType: 'reservation_deposit' | 'down_payment' | 'balance_payment' | 'full_payment' | 'refund';
  paymentMethod: 'stripe' | 'bank_transfer' | 'card_terminal' | 'cash' | 'finance_disbursement';
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  paidAt?: string;
  customerName?: string;
  customerEmail?: string;
  notes?: string;
  vehicle?: Partial<Vehicle> | null;
  reservation?: Partial<Reservation> | null;
  sale?: Partial<Sale> | null;
  recordedBy?: Partial<StaffUser> | null;
  createdAt?: string;
}

export interface Sale {
  id: number;
  documentId: string;
  saleNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: string;
  salePrice: number;
  discountAmount: number;
  tradeInAllowance: number;
  feesAndTaxes: number;
  depositApplied: number;
  netAmountDue: number;
  totalPaid?: number;
  remainingBalance?: number;
  saleDate: string;
  paymentStatus: 'pending' | 'partial' | 'paid' | 'cancelled';
  status: 'pending' | 'completed' | 'cancelled';
  paymentMethod: 'cash' | 'bank_transfer' | 'finance' | 'mixed';
  notes?: string;
  acquisitionCostSnapshot: number;
  totalExpensesSnapshot: number;
  grossProfit: number;
  profitMarginPercent: number;
  vehicle?: Partial<Vehicle> | null;
  reservation?: Partial<Reservation> | null;
  salesperson?: Partial<StaffUser> | null;
  payments?: Payment[];
}

export interface SiteSetting {
  dealershipName: string;
  tagline?: string;
  phone?: string;
  whatsappNumber?: string;
  smsNumber?: string;
  supportHours?: string;
  googleMapsUrl?: string;
  email?: string;
  address?: string;
  businessHours?: Array<{ day: string; hours: string }>;
  navigationLinks?: Array<{ label: string; href: string }>;
  socialLinks?: Record<string, string>;
  defaultDepositAmount?: number;
  currency?: string;
  seoTitle?: string;
  seoDescription?: string;
  ga4MeasurementId?: string;
  gtmContainerId?: string;
  gscVerificationCode?: string;
}

export interface HomePageContent {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroPrimaryCtaLabel?: string;
  heroSecondaryCtaLabel?: string;
  heroImageUrl?: string;
  trustPillars?: Array<{ title: string; description: string; icon?: string }>;
  aboutSectionTitle?: string;
  aboutSectionBody?: string;
  financingHeadline?: string;
  financingBody?: string;
  testimonials?: Array<{
    name: string;
    role: string;
    vehicle: string;
    quote: string;
    rating: number;
  }>;
  faqs?: Array<{ question: string; answer: string }>;
}

export interface CmsArticle {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  category: 'buying_guide' | 'maintenance' | 'financing' | 'news';
  excerpt?: string;
  content?: string;
  coverImageUrl?: string;
  isPublished: boolean;
  publishedDate?: string;
}

export interface ReportsOverview {
  kpis: {
    totalVehicles: number;
    availableVehicles: number;
    reservedVehicles: number;
    soldVehicles: number;
    inPrepVehicles: number;
    inventoryRetailValue: number;
    inventoryCostBasis: number;
    totalSalesCount: number;
    totalRevenue: number;
    totalCostOfGoodsSold: number;
    totalGrossProfit: number;
    averageProfitMarginPercent: number;
    averageDaysInStock: number;
    totalExpenses: number;
    succeededPaymentsTotal: number;
    totalSalesCollected?: number;
    totalOutstandingReceivables?: number;
    paymentsByMethod?: Record<string, number>;
    newEnquiriesCount: number;
    totalEnquiriesCount: number;
    pendingTestDrivesCount: number;
    totalTestDrivesCount: number;
    activeReservationsCount: number;
    conversionRatePercent: number;
  };
  inventoryByStatus: Array<{ status: string; count: number; retailValue: number }>;
  monthlySales: Array<{
    month: string;
    salesCount: number;
    revenue: number;
    costBasis: number;
    grossProfit: number;
  }>;
  expensesByCategory: Array<{ category: string; count: number; totalAmount: number }>;
  vehicleProfitability: Array<{
    documentId: string;
    stockNumber: string;
    title: string;
    status: string;
    askingPrice: number;
    salePrice: number | null;
    acquisitionCost: number;
    totalExpenses: number;
    totalCostBasis: number;
    grossProfit: number;
    profitMarginPercent: number;
    daysInStock: number | null;
    isRealized: boolean;
  }>;
}
