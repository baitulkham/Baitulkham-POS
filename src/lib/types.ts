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
  | 'customers'
  | 'expenses'
  | 'users'
  | 'products'
  | 'reports';

export interface ShopUser {
  id: string;
  name: string;
  phone: string;
  pin: string;
  role: Role;
  active: boolean;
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
}

export interface Vendor {
  id: string;
  name: string;
  phone: string;
  city: string;
  /** >0 = hum unko dete hain (payable) */
  balance: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  /** >0 = woh humko dete hain (receivable) */
  balance: number;
}

export interface SaleLine {
  productId: string;
  qty: number;
  unitPrice: number;
}

export interface Sale {
  id: string;
  date: string;
  customerId: string | null;
  customerName: string;
  lines: SaleLine[];
  total: number;
  paid: number;
  note: string;
  soldByUserId: string | null;
}

export interface PurchaseLine {
  productId: string;
  qty: number;
  unitPrice: number;
}

export interface Purchase {
  id: string;
  date: string;
  vendorId: string;
  lines: PurchaseLine[];
  total: number;
  paid: number;
  note: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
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
}

export interface StockMove {
  id: string;
  date: string;
  productId: string;
  direction: 'IN' | 'OUT';
  qty: number;
  reason: 'SALE' | 'PURCHASE' | 'PRODUCTION' | 'ADJUSTMENT';
  refId: string;
}

export interface AppState {
  products: Product[];
  vendors: Vendor[];
  customers: Customer[];
  sales: Sale[];
  purchases: Purchase[];
  expenses: Expense[];
  recipes: Recipe[];
  productionRuns: ProductionRun[];
  stockMoves: StockMove[];
  users: ShopUser[];
}

export type ProductInput = Omit<Product, 'id'>;
export type VendorInput = Omit<Vendor, 'id' | 'balance'> & { balance?: number };
export type CustomerInput = Omit<Customer, 'id' | 'balance'> & { balance?: number };
export type RecipeInput = Omit<Recipe, 'id'>;
export type UserInput = Omit<ShopUser, 'id'>;
