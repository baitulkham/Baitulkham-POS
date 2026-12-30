import type {
  AccessPermission,
  AccessRole,
  AccessUser,
  Account,
  AccountInput,
  AppState,
  Customer,
  CustomerInput,
  Expense,
  InventoryBatch,
  LoginUser,
  Product,
  ProductInput,
  PurchaseLine,
  Recipe,
  RecipeInput,
  Sale,
  SaleHold,
  SaleLine,
  SessionUser,
  DayCloseSummary,
  OwnerReport,
  OnboardingRow,
  ShopSettings,
  ShopTxn,
  StockMove,
  UserInput,
  Vendor,
  VendorInput,
} from './types';

const TOKEN_KEY = 'misk-erp-token';
const LANG_KEY = 'misk-erp-lang';

function localizeApiError(message: string) {
  const easy = localStorage.getItem(LANG_KEY) !== 'en';
  const map: Record<string, [string, string]> = {
    'Shop day is closed': ['Shop day is closed', 'دکان کا دن بند ہے'],
    'Shop day is already closed': ['Shop day is already closed', 'دن پہلے ہی بند ہے'],
    'Shop day is not closed': ['Shop day is not closed', 'دن بند نہیں ہے'],
    'Only admin can reopen the shop day': [
      'Only admin can reopen the shop day',
      'دن دوبارہ کھولنے کی اجازت صرف ایڈمن کو ہے',
    ],
    'Salesman discount cannot exceed Rs. 100': [
      'Salesman discount cannot exceed Rs. 100',
      'سیلزمین رعایت زیادہ سے زیادہ Rs. 100',
    ],
    'Item discount cannot exceed the line total': [
      'Item discount cannot exceed the line total',
      'آئٹم رعایت لائن سے زیادہ نہیں ہو سکتی',
    ],
    'Bill discount cannot exceed the bill': [
      'Bill discount cannot exceed the bill',
      'بل رعایت بل سے زیادہ نہیں ہو سکتی',
    ],
    'Paid amount cannot exceed the bill': [
      'Paid amount cannot exceed the bill',
      'ادا رقم بل سے زیادہ نہیں ہو سکتی',
    ],
    'from and to must be YYYY-MM-DD': [
      'Choose a valid date range',
      'درست تاریخ چنیں',
    ],
    'from must be on or before to': [
      'Start date must be on or before the end date',
      'شروع کی تاریخ آخر سے پہلے یا برابر ہونی چاہیے',
    ],
    'Hold needs at least one item': [
      'Add an item before holding the bill',
      'بل روکنے سے پہلے آئٹم شامل کریں',
    ],
    'Held sale not found': ['Held bill was not found', 'روکا ہوا بل نہیں ملا'],
    'Customer credit limit exceeded': ['Credit limit exceeded', 'ادھار حد سے زیادہ'],
    'Barcode already used': ['This barcode is already used', 'یہ بارکوڈ پہلے سے استعمال ہے'],
    'Product has size rows': ['Remove the size rows first', 'پہلے سائز ہٹائیں'],
    'Fragrance not found': ['Fragrance was not found', 'خوشبو نہیں ملی'],
    'Product cannot be its own fragrance': [
      'A product cannot be its own fragrance',
      'آئٹم اپنی خوشبو نہیں بن سکتا',
    ],
    'Size cannot sit under another size': [
      'A size cannot sit under another size',
      'سائز کے نیچے دوسرا سائز نہیں',
    ],
    'A fragrance with sizes cannot be a size': [
      'A fragrance with sizes cannot be a size',
      'سائز والی خوشبو خود سائز نہیں بن سکتی',
    ],
    'dueDate must be YYYY-MM-DD': ['Choose a valid due date', 'درست آخری تاریخ چنیں'],
    'Walk-in sale must be paid in full': [
      'Walk-in sale must be paid in full',
      'واک اِن سیل پوری ادا ہونی چاہیے',
    ],
    'English name is required': ['English name is required', 'انگریزی نام لکھیں'],
    'Urdu name is required': ['Urdu name is required', 'اردو نام لکھیں'],
    'SKU is required': ['SKU is required', 'SKU لکھیں'],
    'Quantity is required': ['Quantity is required', 'مقدار لکھیں'],
    'Cost price is required': ['Cost price is required', 'لاگت لکھیں'],
    'Sale price is required': ['Sale price is required', 'فروخت قیمت لکھیں'],
    'Type is required': ['Type is required', 'قسم چنیں'],
    'Segment is required': ['Segment is required', 'سیگمنٹ چنیں'],
    'Unit is required': ['Unit is required', 'یونٹ لکھیں'],
    'SKU already used': ['SKU already used', 'یہ SKU پہلے سے ہے'],
    'This product is already saved': ['This product is already saved', 'یہ پروڈکٹ پہلے محفوظ ہے'],
    'Onboarding row not found': ['Onboarding row was not found', 'آن بورڈنگ لائن نہیں ملی'],
  };
  const pair = map[message];
  if (!pair) return message;
  return easy ? pair[1] : pair[0];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code = 'APP_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function loadToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string | null) {
  if (!token) localStorage.removeItem(TOKEN_KEY);
  else localStorage.setItem(TOKEN_KEY, token);
}

function apiUrl(path: string) {
  const raw = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/$/, '');
  const base = raw.replace(/\/v1$/i, '');
  return `${base}${path}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = loadToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(apiUrl(path), { ...init, headers });
  } catch {
    throw new ApiError(0, 'API is not reachable', 'OFFLINE');
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  if (!res.ok) {
    throw new ApiError(
      res.status,
      localizeApiError(data.error || 'Request failed'),
      data.code || 'APP_ERROR',
    );
  }
  return data as T;
}

export async function fetchLoginUsers(): Promise<LoginUser[]> {
  const data = await request<{ users: LoginUser[] }>('/v1/auth/users');
  return data.users;
}

export async function loginRequest(
  userId: string,
  pin: string,
): Promise<{ token: string; user: SessionUser }> {
  return request('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ userId, pin }),
  });
}

export async function fetchMe(): Promise<SessionUser> {
  const data = await request<{ user: SessionUser }>('/v1/auth/me');
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  await request('/v1/auth/logout', { method: 'POST' });
}

export async function fetchUsers(): Promise<AccessUser[]> {
  const data = await request<{ users: AccessUser[] }>('/v1/users');
  return data.users;
}

export async function createUser(input: UserInput): Promise<AccessUser> {
  const data = await request<{ user: AccessUser }>('/v1/users', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function updateUser(id: string, input: UserInput): Promise<AccessUser> {
  const body: Record<string, unknown> = {
    name: input.name,
    phone: input.phone,
    roleId: input.roleId,
    active: input.active,
  };
  if (input.pin) body.pin = input.pin;
  const data = await request<{ user: AccessUser }>(`/v1/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  return data.user;
}

export async function removeUser(id: string): Promise<void> {
  await request(`/v1/users/${id}`, { method: 'DELETE' });
}

export async function fetchRoles(): Promise<AccessRole[]> {
  const data = await request<{ roles: AccessRole[] }>('/v1/roles');
  return data.roles;
}

export async function fetchPermissions(): Promise<AccessPermission[]> {
  const data = await request<{ permissions: AccessPermission[] }>('/v1/roles/permissions');
  return data.permissions;
}

export async function createRole(input: {
  name: string;
  nameUr: string;
  permissionKeys: string[];
}): Promise<AccessRole> {
  const data = await request<{ role: AccessRole }>('/v1/roles', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.role;
}

export async function updateRole(
  id: string,
  input: { name: string; nameUr: string; permissionKeys: string[] },
): Promise<AccessRole> {
  const data = await request<{ role: AccessRole }>(`/v1/roles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.role;
}

export async function removeRole(id: string): Promise<void> {
  await request(`/v1/roles/${id}`, { method: 'DELETE' });
}

export async function fetchBootstrap(): Promise<Partial<AppState> & { user: SessionUser }> {
  return request('/v1/bootstrap');
}

export async function createVendorRequest(input: VendorInput): Promise<Vendor> {
  const data = await request<{ vendor: Vendor }>('/v1/vendors', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.vendor;
}

export async function updateVendorRequest(id: string, input: VendorInput): Promise<Vendor> {
  const data = await request<{ vendor: Vendor }>(`/v1/vendors/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.vendor;
}

export async function deleteVendorRequest(id: string): Promise<void> {
  await request(`/v1/vendors/${id}`, { method: 'DELETE' });
}

export async function payVendorRequest(
  id: string,
  input: { amount: number; accountId?: string; note?: string },
): Promise<void> {
  await request(`/v1/vendors/${id}/payments`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createAccountRequest(input: AccountInput): Promise<Account> {
  const data = await request<{ account: Account }>('/v1/accounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.account;
}

export async function updateAccountRequest(id: string, input: AccountInput): Promise<Account> {
  const data = await request<{ account: Account }>(`/v1/accounts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.account;
}

export async function deleteAccountRequest(id: string): Promise<void> {
  await request(`/v1/accounts/${id}`, { method: 'DELETE' });
}

export async function transferAccountRequest(input: {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  note?: string;
}): Promise<void> {
  await request('/v1/accounts/transfers', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function drawAccountRequest(
  id: string,
  input: { amount: number; note?: string },
): Promise<Account> {
  const data = await request<{ account: Account }>(`/v1/accounts/${id}/drawings`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.account;
}

export async function fetchOnboarding(): Promise<OnboardingRow[]> {
  const data = await request<{ rows: OnboardingRow[] }>('/v1/onboarding');
  return data.rows;
}

export async function createOnboardingRow(input: Partial<OnboardingRow>): Promise<OnboardingRow> {
  const data = await request<{ row: OnboardingRow }>('/v1/onboarding', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.row;
}

export async function saveOnboardingRow(id: string, input: OnboardingRow): Promise<OnboardingRow> {
  const data = await request<{ row: OnboardingRow }>(`/v1/onboarding/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.row;
}

export async function saveOnboardingProduct(id: string, input: OnboardingRow): Promise<OnboardingRow> {
  const data = await request<{ row: OnboardingRow }>(`/v1/onboarding/${id}/save-product`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.row;
}

export async function fetchSettings(): Promise<ShopSettings> {
  const data = await request<{ settings: ShopSettings }>('/v1/settings');
  return data.settings;
}

export async function saveSettingsRequest(input: ShopSettings): Promise<ShopSettings> {
  const data = await request<{ settings: ShopSettings }>('/v1/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.settings;
}

export async function depositAccountRequest(
  id: string,
  input: { amount: number; note?: string },
): Promise<Account> {
  const data = await request<{ account: Account }>(`/v1/accounts/${id}/deposits`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.account;
}

export async function createCustomerRequest(input: CustomerInput): Promise<Customer> {
  const data = await request<{ customer: Customer }>('/v1/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      phone: input.phone,
      openingBalance: input.balance ?? input.openingBalance ?? 0,
      creditLimit: input.creditLimit ?? 0,
      dueDate: input.dueDate ?? '',
    }),
  });
  return data.customer;
}

export async function updateCustomerRequest(id: string, input: CustomerInput): Promise<Customer> {
  const data = await request<{ customer: Customer }>(`/v1/customers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: input.name,
      phone: input.phone,
      creditLimit: input.creditLimit ?? 0,
      dueDate: input.dueDate ?? '',
    }),
  });
  return data.customer;
}

export async function fetchCustomerSales(customerId: string): Promise<Sale[]> {
  const data = await request<{ sales: Sale[] }>(
    `/v1/customers/${encodeURIComponent(customerId)}/sales`,
  );
  return data.sales;
}

export async function deleteCustomerRequest(id: string): Promise<void> {
  await request(`/v1/customers/${id}`, { method: 'DELETE' });
}

export async function payCustomerRequest(
  id: string,
  input: { amount: number; accountId?: string; note?: string },
): Promise<void> {
  await request(`/v1/customers/${id}/payments`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createProductRequest(input: ProductInput): Promise<Product> {
  const data = await request<{ product: Product }>('/v1/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.product;
}

export async function updateProductRequest(id: string, input: ProductInput): Promise<Product> {
  const data = await request<{ product: Product }>(`/v1/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.product;
}

export async function deleteProductRequest(id: string): Promise<void> {
  await request(`/v1/products/${id}`, { method: 'DELETE' });
}

export async function createPurchaseRequest(input: {
  vendorId: string;
  accountId?: string;
  lines: PurchaseLine[];
  paid: number;
  note: string;
}): Promise<void> {
  await request('/v1/purchases', { method: 'POST', body: JSON.stringify(input) });
}

export async function returnPurchaseRequest(
  id: string,
  input: {
    lines: { productId: string; qty: number }[];
    refundCash: boolean;
    accountId?: string;
    note?: string;
  },
): Promise<void> {
  await request(`/v1/purchases/${id}/returns`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createSaleRequest(input: {
  customerId: string | null;
  customerName: string;
  accountId?: string;
  lines: SaleLine[];
  paid: number;
  discount?: number;
  payments?: { accountId: string; amount: number }[];
  wholesale?: boolean;
  note: string;
}): Promise<Sale> {
  const data = await request<{ sale: Sale }>('/v1/sales', { method: 'POST', body: JSON.stringify(input) });
  return data.sale;
}

export async function fetchSaleHolds(): Promise<SaleHold[]> {
  const data = await request<{ holds: SaleHold[] }>('/v1/sales/holds');
  return data.holds;
}

export async function createSaleHoldRequest(input: {
  customerId: string | null;
  customerName: string;
  discount?: number;
  wholesale?: boolean;
  payments?: { accountId: string; amount: number }[];
  lines: SaleLine[];
  note: string;
}): Promise<SaleHold> {
  const data = await request<{ hold: SaleHold }>('/v1/sales/holds', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.hold;
}

export async function deleteSaleHoldRequest(id: string): Promise<void> {
  await request(`/v1/sales/holds/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function returnSaleRequest(
  id: string,
  input: {
    lines: { productId: string; qty: number }[];
    refundCash: boolean;
    accountId?: string;
    note?: string;
  },
): Promise<void> {
  await request(`/v1/sales/${id}/returns`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function exchangeSaleRequest(
  id: string,
  input: {
    returnLines: { productId: string; qty: number }[];
    newLines: SaleLine[];
    paid: number;
    refundCash: boolean;
    accountId?: string;
    note?: string;
  },
): Promise<void> {
  await request(`/v1/sales/${id}/exchange`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function adjustStockRequest(input: {
  productId: string;
  direction: 'IN' | 'OUT';
  qty: number;
  reason: 'DAMAGED' | 'EXPIRED' | 'LOST' | 'COUNT';
  note?: string;
}): Promise<void> {
  await request('/v1/inventory/adjustments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createExpenseRequest(input: {
  category: string;
  amount: number;
  note: string;
  accountId?: string | null;
}): Promise<Expense> {
  const data = await request<{ expense: Expense }>('/v1/expenses', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.expense;
}

export async function runProductionRequest(recipeId: string, qtyProduced: number): Promise<void> {
  await request('/v1/production', {
    method: 'POST',
    body: JSON.stringify({ recipeId, qtyProduced }),
  });
}

export async function createRecipeRequest(input: RecipeInput): Promise<Recipe> {
  const data = await request<{ recipe: Recipe }>('/v1/recipes', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.recipe;
}

export async function updateRecipeRequest(id: string, input: RecipeInput): Promise<Recipe> {
  const data = await request<{ recipe: Recipe }>(`/v1/recipes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.recipe;
}

export async function deleteRecipeRequest(id: string): Promise<void> {
  await request(`/v1/recipes/${id}`, { method: 'DELETE' });
}

export async function fetchVendorTxns(vendorId: string): Promise<ShopTxn[]> {
  const data = await request<{ transactions: ShopTxn[] }>(
    `/v1/transactions?vendorId=${encodeURIComponent(vendorId)}&limit=100`,
  );
  return data.transactions;
}

export async function fetchCustomerTxns(customerId: string): Promise<ShopTxn[]> {
  const data = await request<{ transactions: ShopTxn[] }>(
    `/v1/transactions?customerId=${encodeURIComponent(customerId)}&limit=100`,
  );
  return data.transactions;
}

export async function fetchCustomerLedger(customerId: string): Promise<{
  customer: Customer;
  transactions: ShopTxn[];
}> {
  return request(`/v1/reports/customers/${encodeURIComponent(customerId)}/ledger`);
}

export async function fetchAccountTxns(accountId: string): Promise<ShopTxn[]> {
  const data = await request<{ transactions: ShopTxn[] }>(
    `/v1/transactions?accountId=${encodeURIComponent(accountId)}&limit=200`,
  );
  return data.transactions;
}

export async function fetchAccountLedger(accountId: string): Promise<{
  account: { id: string; name: string; balance: number };
  transactions: ShopTxn[];
}> {
  return request(`/v1/reports/accounts/${encodeURIComponent(accountId)}/ledger`);
}

export async function fetchVendorLedger(vendorId: string): Promise<{
  vendor: Vendor;
  transactions: ShopTxn[];
}> {
  return request(`/v1/reports/vendors/${encodeURIComponent(vendorId)}/ledger`);
}

export async function fetchOwnerReport(from: string, to: string): Promise<OwnerReport> {
  const data = await request<{ report: OwnerReport }>(
    `/v1/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );
  return data.report;
}

export async function fetchProductDetail(id: string): Promise<{
  product: Product;
  stockMoves: StockMove[];
  batches: InventoryBatch[];
}> {
  return request(`/v1/products/${id}`);
}

export function emptyShopState(): AppState {
  return {
    products: [],
    vendors: [],
    accounts: [],
    customers: [],
    sales: [],
    purchases: [],
    expenses: [],
    recipes: [],
    productionRuns: [],
    stockMoves: [],
    batches: [],
    users: [],
    dayClosed: false,
  };
}

export function mergeBootstrap(data: Partial<AppState>): AppState {
  const empty = emptyShopState();
  return {
    ...empty,
    products: data.products ?? [],
    vendors: data.vendors ?? [],
    accounts: data.accounts ?? [],
    customers: data.customers ?? [],
    sales: data.sales ?? [],
    purchases: data.purchases ?? [],
    expenses: data.expenses ?? [],
    recipes: data.recipes ?? [],
    productionRuns: data.productionRuns ?? [],
    stockMoves: data.stockMoves ?? [],
    batches: data.batches ?? [],
    dayClosed: Boolean(data.dayClosed),
    settings: data.settings,
  };
}

export async function fetchClosing(): Promise<DayCloseSummary> {
  const data = await request<{ closing: DayCloseSummary }>('/v1/closing');
  return data.closing;
}

export async function closeShopDayRequest(input: {
  countedCash: number;
  note: string;
}): Promise<DayCloseSummary> {
  const data = await request<{ closing: DayCloseSummary }>('/v1/closing', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.closing;
}

export async function reopenShopDayRequest(): Promise<DayCloseSummary> {
  const data = await request<{ closing: DayCloseSummary }>('/v1/closing/reopen', {
    method: 'POST',
  });
  return data.closing;
}
