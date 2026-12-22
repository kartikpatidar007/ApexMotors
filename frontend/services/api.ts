import type {
  CmsArticle,
  CmsPage,
  CmsRedirect,
  CustomerRecord,
  Enquiry,
  HomePageContent,
  Payment,
  ReportsOverview,
  Reservation,
  Sale,
  SiteSetting,
  StaffUser,
  Vehicle,
  VehicleExpense,
  TestDrive,
} from '@/types/dealership';

export const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export function getStrapiBaseUrl(): string {
  // Server-side (SSR, Sitemap, Route Handlers): prefer private/internal backend URL
  if (typeof window === 'undefined') {
    return (
      process.env.STRAPI_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_STRAPI_URL ||
      'http://localhost:1337'
    );
  }

  const host = window.location.hostname;
  const isLocalhost = host === 'localhost' || host === '127.0.0.1';
  const isLan = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host);
  const envPublicUrl = process.env.NEXT_PUBLIC_STRAPI_URL || '';
  const isEnvLocalOrUnset =
    !envPublicUrl ||
    envPublicUrl.includes('localhost') ||
    envPublicUrl.includes('127.0.0.1') ||
    envPublicUrl === '/strapi-proxy';

  if (isEnvLocalOrUnset && !isLocalhost) {
    if (isLan) {
      return `${window.location.protocol}//${host}:1337`;
    }
    // Public preview (Vercel HTTPS -> EC2 HTTP, ngrok, Cloudflare Tunnel): route via Next.js /strapi-proxy
    return '/strapi-proxy';
  }

  return STRAPI_URL;
}

export const TOKEN_COOKIE_NAME = 'apex_staff_token';

export function getClientToken(): string | null {
  if (typeof window === 'undefined') return null;
  const local = window.localStorage.getItem(TOKEN_COOKIE_NAME);
  if (local) return local;
  const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_COOKIE_NAME}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setClientToken(token: string | null) {
  if (typeof window === 'undefined') return;
  const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
  if (token) {
    window.localStorage.setItem(TOKEN_COOKIE_NAME, token);
    document.cookie = `${TOKEN_COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=${
      60 * 60 * 24 * 7
    }; SameSite=Lax${secureAttr}`;
  } else {
    window.localStorage.removeItem(TOKEN_COOKIE_NAME);
    document.cookie = `${TOKEN_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secureAttr}`;
  }
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const authToken = token !== undefined ? token : getClientToken();

  const res = await fetch(`${getStrapiBaseUrl()}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers,
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let details: unknown;
    try {
      const json = await res.json();
      details = json;
      message = json?.error?.message || json?.message || message;
    } catch {
      // ignore non-json error
    }
    throw new ApiError(message, res.status, details);
  }

  return res.json() as Promise<T>;
}

// ============================================================================
// PUBLIC API
// ============================================================================

export interface PublicVehiclesResponse {
  data: Vehicle[];
  meta: {
    pagination: { page: number; pageSize: number; pageCount: number; total: number };
    facets: {
      makes: string[];
      bodyTypes: string[];
      fuelTypes: string[];
      transmissions: string[];
    };
  };
}

export async function fetchPublicVehicles(
  params: Record<string, string | number | boolean | undefined> = {}
): Promise<PublicVehiclesResponse> {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'all') {
      searchParams.set(k, String(v));
    }
  });
  const qs = searchParams.toString();
  return apiFetch<PublicVehiclesResponse>(`/api/vehicles/public${qs ? `?${qs}` : ''}`, {
    token: null,
    cache: 'no-store',
  });
}

export async function fetchPublicVehicleBySlug(slug: string): Promise<{ data: Vehicle }> {
  return apiFetch<{ data: Vehicle }>(`/api/vehicles/public/${encodeURIComponent(slug)}`, {
    token: null,
    cache: 'no-store',
  });
}

export async function fetchPublicCms(): Promise<{
  data: {
    siteSetting: SiteSetting | null;
    homePage: HomePageContent | null;
    articles: CmsArticle[];
    pages?: CmsPage[];
    redirects?: CmsRedirect[];
  };
}> {
  return apiFetch(`/api/cms/public`, {
    token: null,
    cache: 'no-store',
  });
}

export async function fetchPublicArticleBySlug(slug: string): Promise<{ data: CmsArticle }> {
  return apiFetch<{ data: CmsArticle }>(`/api/cms-articles/public/${encodeURIComponent(slug)}`, {
    token: null,
    cache: 'no-store',
  });
}

export async function fetchPublicCmsPageBySlug(slug: string): Promise<{ data: CmsPage }> {
  return apiFetch<{ data: CmsPage }>(`/api/cms-pages/public/${encodeURIComponent(slug)}`, {
    token: null,
    cache: 'no-store',
  });
}

export async function submitPublicEnquiry(payload: Record<string, any>) {
  const { turnstileToken, ...rest } = payload;
  return apiFetch<{ data: Enquiry }>(`/api/enquiries/submit`, {
    method: 'POST',
    body: JSON.stringify(rest),
    headers: turnstileToken ? { 'X-Turnstile-Token': String(turnstileToken) } : undefined,
    token: null,
  });
}

export async function bookPublicTestDrive(payload: Record<string, any>) {
  const { turnstileToken, ...rest } = payload;
  return apiFetch<{ data: TestDrive }>(`/api/test-drives/book`, {
    method: 'POST',
    body: JSON.stringify(rest),
    headers: turnstileToken ? { 'X-Turnstile-Token': String(turnstileToken) } : undefined,
    token: null,
  });
}

export async function initiateReservationCheckout(payload: Record<string, any>) {
  const { turnstileToken, ...rest } = payload;
  return apiFetch<{
    data: {
      mode: 'stripe' | 'demo_stripe';
      checkoutUrl: string;
      reservationCode: string;
      depositAmount: number;
      currency: string;
    };
  }>(`/api/reservations/checkout`, {
    method: 'POST',
    body: JSON.stringify(rest),
    headers: turnstileToken ? { 'X-Turnstile-Token': String(turnstileToken) } : undefined,
    token: null,
  });
}

export async function confirmDemoReservation(reservationCode: string) {
  return apiFetch<{ data: Reservation }>(`/api/reservations/confirm-demo`, {
    method: 'POST',
    body: JSON.stringify({ reservationCode }),
    token: null,
  });
}

export async function fetchReservationStatus(code: string) {
  return apiFetch<{
    data: {
      reservationCode: string;
      status: string;
      depositAmount: number;
      currency: string;
      expiresAt?: string;
      customerName: string;
      vehicle?: Partial<Vehicle>;
    };
  }>(`/api/reservations/status/${encodeURIComponent(code)}`, {
    token: null,
    cache: 'no-store',
  });
}

// ============================================================================
// ADMIN AUTH & STAFF API
// ============================================================================

export async function loginStaff(identifier: string, password: string, turnstileToken?: string | null) {
  return apiFetch<{ jwt: string; user: StaffUser }>(`/api/auth/local`, {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
    headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined,
    token: null,
  });
}

export async function fetchCurrentStaffUser(token?: string | null) {
  return apiFetch<StaffUser>(`/api/users/me`, { token, cache: 'no-store' });
}

export async function fetchAdminVehicles(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: Vehicle[]; meta: { pagination: any } }>(
    `/api/vehicles/admin${qs ? `?${qs}` : ''}`
  );
}

export async function fetchAdminVehicle(documentId: string) {
  return apiFetch<{ data: Vehicle }>(`/api/vehicles/admin/${documentId}`);
}

export async function createAdminVehicle(payload: Record<string, any>) {
  return apiFetch<{ data: Vehicle }>(`/api/vehicles/admin`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminVehicle(documentId: string, payload: Record<string, any>) {
  return apiFetch<{ data: Vehicle }>(`/api/vehicles/admin/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminVehicle(documentId: string) {
  return apiFetch<{ data: { documentId: string; deleted: boolean } }>(
    `/api/vehicles/admin/${documentId}`,
    { method: 'DELETE' }
  );
}

export async function fetchExpenses(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: VehicleExpense[]; meta: { total: number; totalAmount: number } }>(
    `/api/vehicle-expenses${qs ? `?${qs}` : ''}`
  );
}

export async function createExpense(payload: Record<string, any>) {
  return apiFetch<{ data: VehicleExpense }>(`/api/vehicle-expenses`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateExpense(documentId: string, payload: Record<string, any>) {
  return apiFetch<{ data: VehicleExpense }>(`/api/vehicle-expenses/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteExpense(documentId: string) {
  return apiFetch<{ data: { deleted: boolean } }>(`/api/vehicle-expenses/${documentId}`, {
    method: 'DELETE',
  });
}

export async function fetchEnquiries(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: Enquiry[]; meta: { total: number } }>(
    `/api/enquiries${qs ? `?${qs}` : ''}`
  );
}

export async function updateEnquiry(documentId: string, payload: Record<string, any>) {
  return apiFetch<{ data: Enquiry }>(`/api/enquiries/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchTestDrives(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: TestDrive[]; meta: { total: number } }>(
    `/api/test-drives${qs ? `?${qs}` : ''}`
  );
}

export async function updateTestDrive(documentId: string, payload: Record<string, any>) {
  return apiFetch<{ data: TestDrive }>(`/api/test-drives/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchReservations(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: Reservation[]; meta: { total: number } }>(
    `/api/reservations${qs ? `?${qs}` : ''}`
  );
}

export async function updateReservation(documentId: string, payload: Record<string, any>) {
  return apiFetch<{ data: Reservation }>(`/api/reservations/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchPayments(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{
    data: Payment[];
    meta: {
      total: number;
      totalSucceeded: number;
      totalRefunded?: number;
      byMethod?: Record<string, number>;
    };
  }>(`/api/payments${qs ? `?${qs}` : ''}`);
}

export async function recordPayment(payload: Record<string, any>) {
  return apiFetch<{ data: Payment }>(`/api/payments`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchSales(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: Sale[]; meta: { total: number } }>(`/api/sales${qs ? `?${qs}` : ''}`);
}

export async function completeSale(payload: Record<string, any>) {
  return apiFetch<{ data: Sale }>(`/api/sales/complete`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelSale(documentId: string) {
  return apiFetch<{ data: Sale }>(`/api/sales/${documentId}/cancel`, {
    method: 'PUT',
  });
}

export async function fetchReportsOverview(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: ReportsOverview }>(`/api/reports/overview${qs ? `?${qs}` : ''}`);
}

export async function updateSiteSetting(payload: Partial<SiteSetting>) {
  return apiFetch<{ data: SiteSetting }>(`/api/site-setting`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateHomePageContent(payload: Partial<HomePageContent>) {
  return apiFetch<{ data: HomePageContent }>(`/api/home-page`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminArticles() {
  return apiFetch<{ data: CmsArticle[] }>(`/api/cms-articles/admin`);
}

export async function createAdminArticle(payload: Partial<CmsArticle>) {
  return apiFetch<{ data: CmsArticle }>(`/api/cms-articles/admin`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminArticle(documentId: string, payload: Partial<CmsArticle>) {
  return apiFetch<{ data: CmsArticle }>(`/api/cms-articles/admin/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminArticle(documentId: string) {
  return apiFetch<{ data: { deleted: boolean } }>(`/api/cms-articles/admin/${documentId}`, {
    method: 'DELETE',
  });
}

export async function fetchStaffUsers() {
  return apiFetch<{ data: StaffUser[] }>(`/api/staff/users`);
}

export async function createStaffUser(payload: Record<string, any>) {
  return apiFetch<{ data: StaffUser }>(`/api/staff/users`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateStaffUser(id: number, payload: Record<string, any>) {
  return apiFetch<{ data: StaffUser }>(`/api/staff/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// ============================================================================
// CUSTOMERS, DYNAMIC CMS PAGES, REDIRECTS & MEDIA UPLOAD
// ============================================================================

export async function fetchCustomers(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ data: CustomerRecord[]; meta: { total: number } }>(
    `/api/customers${qs ? `?${qs}` : ''}`
  );
}

export async function createCustomer(payload: Record<string, any>) {
  return apiFetch<{ data: CustomerRecord }>(`/api/customers`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomer(documentId: string, payload: Record<string, any>) {
  return apiFetch<{ data: CustomerRecord }>(`/api/customers/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminCmsPages() {
  return apiFetch<{ data: CmsPage[] }>(`/api/cms-pages/admin`);
}

export async function createAdminCmsPage(payload: Partial<CmsPage>) {
  return apiFetch<{ data: CmsPage }>(`/api/cms-pages/admin`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCmsPage(documentId: string, payload: Partial<CmsPage>) {
  return apiFetch<{ data: CmsPage }>(`/api/cms-pages/admin/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminCmsPage(documentId: string) {
  return apiFetch<{ data: { deleted: boolean } }>(`/api/cms-pages/admin/${documentId}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminRedirects() {
  return apiFetch<{ data: CmsRedirect[] }>(`/api/cms-redirects/admin`);
}

export async function createAdminRedirect(payload: Partial<CmsRedirect>) {
  return apiFetch<{ data: CmsRedirect }>(`/api/cms-redirects/admin`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminRedirect(documentId: string) {
  return apiFetch<{ data: { deleted: boolean } }>(`/api/cms-redirects/admin/${documentId}`, {
    method: 'DELETE',
  });
}

export async function uploadMediaFile(file: File): Promise<{ url: string; id: number }> {
  const token = getClientToken();
  const formData = new FormData();
  formData.append('files', file);

  const res = await fetch(`${getStrapiBaseUrl()}/api/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) {
    throw new ApiError(`Upload failed (${res.status})`, res.status);
  }
  const uploaded = (await res.json()) as Array<{ id: number; url: string }>;
  const first = uploaded[0];
  const fullUrl = first.url.startsWith('http')
    ? first.url
    : getStrapiBaseUrl() === '/strapi-proxy'
      ? first.url
      : `${getStrapiBaseUrl()}${first.url}`;
  return { id: first.id, url: fullUrl };
}
