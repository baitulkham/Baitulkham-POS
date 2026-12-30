export type Segment =
  | 'PERFUME'
  | 'RAW'
  | 'CAPS'
  | 'TASBEEH'
  | 'ACCESSORY';

export type ProductType = 'RAW_MATERIAL' | 'FINISHED' | 'TRADE_ITEM';

export type Lang = 'easy' | 'en';

/** owner = full; manager = shop ops; salesman = today sale only */
export type Role = 'owner' | 'manager' | 'salesman';

export type Feature =
  | 'dashboard'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'production'
  | 'recipes'
  | 'vendors'
  | 'accounts'
  | 'customers'
  | 'expenses'
  | 'users'
  | 'products'
  | 'reports'
  | 'closing'
  | 'settings'
  | 'onboarding'
  | 'roles';

export type OnboardingStatus = 'PENDING' | 'SAVED';

export interface OnboardingRow {
  id: string;
  sortOrder: number;
  sourcePage: number;
  name: string;
  nameUr: string;
  sku: string;
  segment: Segment | '';
  type: ProductType | '';
  unit: string;
  salePrice: number | null;
  costPrice: number | null;
  wholesalePrice: number | null;
  qtyOnHand: number | null;
  lowStockAt: number | null;
  barcode: string;
  sizeLabel: string;
  note: string;
  uncertain: boolean;
  status: OnboardingStatus;
  productId: string | null;
}

export interface ShopUser {
  id: string;
  name: string;
  phone: string;
  pin: string;
  role: Role;
  active: boolean;
}

export interface AuthRole {
  id: string;
  slug: string;
  name: string;
  nameUr: string;
  isAdmin: boolean;
}

export interface SessionUser {
  id: string;
  name: string;
  phone: string;
  active: boolean;
  role: AuthRole;
  permissions: string[];
}

export interface LoginUser {
  id: string;
  name: string;
  role: string;
  roleName: string;
  roleNameUr: string;
}

export interface AccessUser {
  id: string;
  name: string;
  phone: string;
  active: boolean;
  roleId: string;
  role: AuthRole;
}

export interface AccessRole {
  id: string;
  slug: string;
  name: string;
  nameUr: string;
  isSystem: boolean;
  isAdmin: boolean;
  permissionKeys: string[];
  userCount: number;
}

export interface AccessPermission {
  id: string;
  key: string;
  name: string;
  nameUr: string;
  kind: 'MENU' | 'FEATURE';
  groupKey: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  nameUr: string;
  sku: string;
  segment: Segment;
  type: ProductType;
  unit: string;
  salePrice: number;
  costPrice: number;
  qtyOnHand: number;
  lowStockAt: number;
  barcode?: string;
  wholesalePrice?: number;
  sizeLabel?: string;
  parentId?: string | null;
}

export interface Vendor {
  id: string;
  name: string;
  phone: string;
  city: string;
  openingBalance: number;
  /** >0 = hum unko dete hain (payable) */
  balance: number;
  active: boolean;
}

export interface Account {
  id: string;
  name: string;
  nameUr: string;
  type: 'CASH' | 'BANK' | 'WALLET';
  openingBalance: number;
  balance: number;
  isDefault: boolean;
  active: boolean;
}

export interface InventoryBatch {
  id: string;
  productId: string;
  vendorId: string | null;
  purchaseId: string | null;
  source: string;
  qtyReceived: number;
  qtyRemaining: number;
  unitCost: number;
  receivedAt: string;
}

export interface ShopTxn {
  id: string;
  type: string;
  date: string;
  vendorId: string | null;
  customerId: string | null;
  accountId: string | null;
  amount: number;
  paid: number;
  remaining: number;
  vendorOpeningBalance: number | null;
  vendorClosingBalance: number | null;
  customerOpeningBalance: number | null;
  customerClosingBalance: number | null;
  accountOpeningBalance: number | null;
  accountClosingBalance: number | null;
  note: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  openingBalance?: number;
  /** >0 = woh humko dete hain (receivable) */
  balance: number;
  creditLimit?: number;
  dueDate?: string;
}

export interface SaleLine {
  productId: string;
  qty: number;
  unitPrice: number;
  discount?: number;
  returnedQty?: number;
  qtyReturnable?: number;
}

export interface SalePayment {
  accountId: string;
  amount: number;
}

export interface Sale {
  id: string;
  date: string;
  customerId: string | null;
  customerName: string;
  accountId?: string | null;
  lines: SaleLine[];
  total: number;
  paid: number;
  discount?: number;
  wholesale?: boolean;
  invoiceNo?: number;
  payments?: SalePayment[];
  creditLeft?: number;
  returnedTotal?: number;
  returnedCash?: number;
  returnedCredit?: number;
  note: string;
  soldByUserId: string | null;
}

export interface SaleHold {
  id: string;
  heldAt: string;
  customerId: string | null;
  customerName: string;
  discount: number;
  wholesale?: boolean;
  note: string;
  lines: SaleLine[];
  payments: SalePayment[];
  heldByUserId: string | null;
}

export interface PurchaseLine {
  productId: string;
  qty: number;
  unitPrice: number;
  returnedQty?: number;
  qtyReturnable?: number;
}

export interface Purchase {
  id: string;
  date: string;
  vendorId: string;
  accountId?: string | null;
  lines: PurchaseLine[];
  total: number;
  paid: number;
  creditLeft?: number;
  note: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
  accountId?: string | null;
  txnId?: string | null;
  accountOpeningBalance?: number | null;
  accountClosingBalance?: number | null;
}

export interface RecipeIngredient {
  productId: string;
  qtyPerUnit: number;
}

export interface Recipe {
  id: string;
  name: string;
  nameUr: string;
  finishedProductId: string;
  ingredients: RecipeIngredient[];
}

export interface ProductionRun {
  id: string;
  date: string;
  recipeId: string;
  qtyProduced: number;
  totalRawCost: number;
  batchId?: string | null;
}

export interface StockMove {
  id: string;
  date: string;
  productId: string;
  direction: 'IN' | 'OUT';
  qty: number;
  reason: 'SALE' | 'PURCHASE' | 'PRODUCTION' | 'ADJUSTMENT' | 'PURCHASE_RETURN' | 'SALE_RETURN';
  refId: string;
}

export interface AppState {
  products: Product[];
  vendors: Vendor[];
  accounts: Account[];
  customers: Customer[];
  sales: Sale[];
  purchases: Purchase[];
  expenses: Expense[];
  recipes: Recipe[];
  productionRuns: ProductionRun[];
  stockMoves: StockMove[];
  batches: InventoryBatch[];
  users: ShopUser[];
  dayClosed?: boolean;
  settings?: ShopSettings;
}

export interface ShopSettings {
  shopName: string;
  shopNameUr: string;
  phone: string;
  address: string;
  logoUrl: string;
  invoiceFooter: string;
  invoiceFooterUr: string;
  nextInvoiceNo: number;
  disabledAccountIds: string[];
  defaultLowStockAt: number;
}

export interface DayCloseSummary {
  day: string;
  closed: boolean;
  openingCash: number;
  cashSales: number;
  collections: number;
  purchases: number;
  expenses: number;
  supplierPays: number;
  drawings: number;
  otherIn: number;
  otherOut: number;
  expectedCash: number;
  countedCash: number;
  difference: number;
  note: string;
  closedAt: string | null;
  cashOnHand: number;
}

export interface ReportNamedTotal {
  id: string;
  name: string;
  nameUr: string;
  total: number;
  qty: number;
  count: number;
}

export interface ReportAging {
  d0to7: number;
  d8to30: number;
  d30plus: number;
}

export interface OwnerReport {
  from: string;
  to: string;
  summary: {
    salesTotal: number;
    salesCount: number;
    salesPaid: number;
    salesCredit: number;
    returnTotal: number;
    cogs: number;
    expenses: number;
    profit: number;
    receivables: number;
    payables: number;
    stockValue: number;
  };
  sales: {
    byDay: { day: string; total: number; count: number }[];
    byMonth: { month: string; total: number; count: number }[];
    byEmployee: ReportNamedTotal[];
    byCustomer: ReportNamedTotal[];
    byCustomerProfit: ReportNamedTotal[];
    byProduct: ReportNamedTotal[];
    byCategory: ReportNamedTotal[];
    byMethod: ReportNamedTotal[];
  };
  expenses: {
    id: string;
    date: string;
    category: string;
    amount: number;
    note: string;
    accountId: string | null;
  }[];
  customers: {
    id: string;
    name: string;
    phone: string;
    balance: number;
    aging: ReportAging;
  }[];
  vendors: {
    id: string;
    name: string;
    phone: string;
    balance: number;
    aging: ReportAging;
  }[];
  stock: {
    current: {
      id: string;
      name: string;
      nameUr: string;
      sku: string;
      segment: Segment;
      type: ProductType;
      unit: string;
      qtyOnHand: number;
      lowStockAt: number;
      costPrice: number;
      value: number;
    }[];
    low: {
      id: string;
      name: string;
      nameUr: string;
      sku: string;
      qtyOnHand: number;
      lowStockAt: number;
      value: number;
    }[];
    movement: {
      id: string;
      date: string;
      productId: string;
      name: string;
      nameUr: string;
      direction: 'IN' | 'OUT';
      qty: number;
      reason: string;
    }[];
    fast: { id: string; name: string; nameUr: string; qty: number; total: number }[];
    slow: { id: string; name: string; nameUr: string; qtyOnHand: number; value: number }[];
  };
}

export type ProductInput = Omit<Product, 'id'>;
export type VendorInput = {
  name: string;
  phone: string;
  city: string;
  openingBalance?: number;
};
export type AccountInput = {
  name: string;
  nameUr: string;
  type: Account['type'];
  openingBalance?: number;
  active?: boolean;
};
export type CustomerInput = Omit<Customer, 'id' | 'balance'> & { balance?: number };
export type RecipeInput = Omit<Recipe, 'id'>;
export type UserInput = {
  name: string;
  phone: string;
  pin: string;
  roleId: string;
  active: boolean;
};
