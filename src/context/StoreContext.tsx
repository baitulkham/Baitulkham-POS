import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  createAccountRequest,
  createCustomerRequest,
  adjustStockRequest,
  createExpenseRequest,
  createProductRequest,
  createPurchaseRequest,
  createRecipeRequest,
  createRole,
  createSaleRequest,
  exchangeSaleRequest,
  createUser,
  createVendorRequest,
  deleteAccountRequest,
  depositAccountRequest,
  drawAccountRequest,
  transferAccountRequest,
  saveSettingsRequest,
  deleteCustomerRequest,
  deleteProductRequest,
  deleteRecipeRequest,
  deleteVendorRequest,
  emptyShopState,
  fetchBootstrap,
  fetchMe,
  fetchPermissions,
  fetchRoles,
  fetchUsers,
  loadToken,
  loginRequest,
  logoutRequest,
  mergeBootstrap,
  payCustomerRequest,
  payVendorRequest,
  removeRole,
  removeUser,
  returnPurchaseRequest,
  returnSaleRequest,
  runProductionRequest,
  saveToken,
  updateAccountRequest,
  updateCustomerRequest,
  updateProductRequest,
  updateRecipeRequest,
  updateRole,
  updateUser,
  updateVendorRequest,
} from '../lib/api';
import { formatRs, isSameDay } from '../lib/db';
import { subscribeShopChanges } from '../lib/realtime';
import { hasPermission } from '../lib/roles';
import type {
  AccessPermission,
  AccessRole,
  AccessUser,
  AccountInput,
  AppState,
  CustomerInput,
  Expense,
  Lang,
  ProductInput,
  PurchaseLine,
  RecipeInput,
  Sale,
  SaleLine,
  Segment,
  SessionUser,
  ShopSettings,
  UserInput,
  VendorInput,
} from '../lib/types';
import { t, type Dict } from '../lib/i18n';

interface StoreCtx {
  state: AppState;
  lang: Lang;
  setLang: (l: Lang) => void;
  dict: Dict;
  currentUser: SessionUser | null;
  authReady: boolean;
  shopReady: boolean;
  login: (userId: string, pin: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  can: (feature: string) => boolean;
  accessUsers: AccessUser[];
  accessRoles: AccessRole[];
  accessPermissions: AccessPermission[];
  refreshAccess: () => Promise<void>;
  refreshShop: () => Promise<void>;
  createSale: (input: {
    customerId: string | null;
    customerName: string;
    accountId?: string;
    lines: SaleLine[];
    paid: number;
    discount?: number;
    payments?: { accountId: string; amount: number }[];
    wholesale?: boolean;
    note: string;
  }) => Promise<Sale>;
  createPurchase: (input: {
    vendorId: string;
    accountId?: string;
    lines: PurchaseLine[];
    paid: number;
    note: string;
  }) => Promise<void>;
  returnPurchase: (
    id: string,
    input: {
      lines: { productId: string; qty: number }[];
      refundCash: boolean;
      accountId?: string;
      note?: string;
    },
  ) => Promise<void>;
  returnSale: (
    id: string,
    input: {
      lines: { productId: string; qty: number }[];
      refundCash: boolean;
      accountId?: string;
      note?: string;
    },
  ) => Promise<void>;
  exchangeSale: (
    id: string,
    input: {
      returnLines: { productId: string; qty: number }[];
      newLines: SaleLine[];
      paid: number;
      refundCash: boolean;
      accountId?: string;
      note?: string;
    },
  ) => Promise<void>;
  payVendor: (id: string, input: { amount: number; accountId?: string; note?: string }) => Promise<void>;
  payCustomer: (id: string, input: { amount: number; accountId?: string; note?: string }) => Promise<void>;
  createExpense: (input: Omit<Expense, 'id' | 'date'> & { date?: string }) => Promise<void>;
  runProduction: (
    recipeId: string,
    qtyProduced: number,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertProduct: (input: ProductInput, id?: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertVendor: (input: VendorInput, id?: string) => Promise<void>;
  deleteVendor: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertAccount: (input: AccountInput, id?: string) => Promise<void>;
  depositAccount: (id: string, input: { amount: number; note?: string }) => Promise<void>;
  transferAccount: (input: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    note?: string;
  }) => Promise<void>;
  drawAccount: (id: string, input: { amount: number; note?: string }) => Promise<void>;
  saveSettings: (input: ShopSettings) => Promise<void>;
  adjustStock: (input: {
    productId: string;
    direction: 'IN' | 'OUT';
    qty: number;
    reason: 'DAMAGED' | 'EXPIRED' | 'LOST' | 'COUNT';
    note?: string;
  }) => Promise<void>;
  deleteAccount: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertCustomer: (input: CustomerInput, id?: string) => Promise<void>;
  deleteCustomer: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertRecipe: (input: RecipeInput, id?: string) => Promise<void>;
  deleteRecipe: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertUser: (input: UserInput, id?: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteUser: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  upsertRole: (
    input: { name: string; nameUr: string; permissionKeys: string[] },
    id?: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteRole: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  metrics: {
    todaySales: number;
    todaySalesCount: number;
    todayCash: number;
    todayCredit: number;
    todayExpense: number;
    todayGrossHint: number;
    todayProfit: number;
    inventoryValue: number;
    vendorPayable: number;
    customerReceivable: number;
    accountBalance: number;
    bySegment: { segment: Segment; value: number; qtyItems: number }[];
    lowStock: AppState['products'];
    myTodaySales: number;
    myTodayCount: number;
    last7: { day: string; total: number }[];
    topProducts: { id: string; name: string; nameUr: string; qty: number; total: number }[];
    paymentMethods: { id: string; name: string; nameUr: string; total: number }[];
    todayExpenses: { id: string; category: string; amount: number; note: string }[];
  };
  formatRs: typeof formatRs;
}

const Ctx = createContext<StoreCtx | null>(null);
const LANG_KEY = 'misk-erp-lang';

function errMsg(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => emptyShopState());
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [shopReady, setShopReady] = useState(false);
  const [accessUsers, setAccessUsers] = useState<AccessUser[]>([]);
  const [accessRoles, setAccessRoles] = useState<AccessRole[]>([]);
  const [accessPermissions, setAccessPermissions] = useState<AccessPermission[]>([]);
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'easy';
  });

  const setLang = (l: Lang) => {
    localStorage.setItem(LANG_KEY, l);
    setLangState(l);
  };

  useEffect(() => {
    const rtl = lang === 'easy';
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = rtl ? 'ur' : 'en';
  }, [lang]);

  const dict = t(lang);

  const refreshShop = useCallback(async () => {
    if (!loadToken()) return;
    const data = await fetchBootstrap();
    setState(mergeBootstrap(data));
    setShopReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const token = loadToken();
    if (!token) {
      setAuthReady(true);
      setShopReady(true);
      return;
    }
    fetchMe()
      .then(async (user) => {
        if (cancelled) return;
        setCurrentUser(user);
        await refreshShop();
      })
      .catch(() => {
        saveToken(null);
        if (!cancelled) setCurrentUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshShop]);

  useEffect(() => {
    if (!currentUser) return;
    return subscribeShopChanges(() => {
      void refreshShop().catch(() => undefined);
    });
  }, [currentUser, refreshShop]);

  const login: StoreCtx['login'] = useCallback(async (userId, pin) => {
    try {
      const result = await loginRequest(userId, pin);
      saveToken(result.token);
      setShopReady(false);
      setCurrentUser(result.user);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      setShopReady(true);
      return { ok: false, error: errMsg(err, 'Login failed') };
    }
  }, [refreshShop]);

  const logout = useCallback(async () => {
    try {
      if (loadToken()) await logoutRequest();
    } catch {
      // Clear the local session even if the API call fails.
    }
    saveToken(null);
    setCurrentUser(null);
    setShopReady(false);
    setState(emptyShopState());
    setAccessUsers([]);
    setAccessRoles([]);
    setAccessPermissions([]);
  }, []);

  const can = useCallback(
    (feature: string) => hasPermission(currentUser, feature),
    [currentUser],
  );

  const refreshAccess = useCallback(async () => {
    if (!currentUser) return;
    const jobs: Array<Promise<void>> = [];
    if (hasPermission(currentUser, 'users') || hasPermission(currentUser, 'roles')) {
      jobs.push(fetchRoles().then(setAccessRoles));
      jobs.push(fetchPermissions().then(setAccessPermissions));
    }
    if (hasPermission(currentUser, 'users')) {
      jobs.push(fetchUsers().then(setAccessUsers));
    }
    await Promise.all(jobs);
  }, [currentUser]);

  useEffect(() => {
    if (!authReady || !currentUser) return;
    if (!hasPermission(currentUser, 'users') && !hasPermission(currentUser, 'roles')) return;
    void refreshAccess().catch(() => undefined);
  }, [authReady, currentUser, refreshAccess]);

  const createSale: StoreCtx['createSale'] = useCallback(async (input) => {
    const sale = await createSaleRequest(input);
    await refreshShop();
    return sale;
  }, [refreshShop]);

  const createPurchase: StoreCtx['createPurchase'] = useCallback(async (input) => {
    await createPurchaseRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const returnPurchase: StoreCtx['returnPurchase'] = useCallback(async (id, input) => {
    await returnPurchaseRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const returnSale: StoreCtx['returnSale'] = useCallback(async (id, input) => {
    await returnSaleRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const exchangeSale: StoreCtx['exchangeSale'] = useCallback(async (id, input) => {
    await exchangeSaleRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const payVendor: StoreCtx['payVendor'] = useCallback(async (id, input) => {
    await payVendorRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const payCustomer: StoreCtx['payCustomer'] = useCallback(async (id, input) => {
    await payCustomerRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const adjustStock: StoreCtx['adjustStock'] = useCallback(async (input) => {
    await adjustStockRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const createExpense: StoreCtx['createExpense'] = useCallback(async (input) => {
    await createExpenseRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const runProduction: StoreCtx['runProduction'] = useCallback(async (recipeId, qtyProduced) => {
    try {
      await runProductionRequest(recipeId, qtyProduced);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Production failed') };
    }
  }, [refreshShop]);

  const upsertProduct: StoreCtx['upsertProduct'] = useCallback(async (input, id) => {
    if (id) await updateProductRequest(id, input);
    else await createProductRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const deleteProduct: StoreCtx['deleteProduct'] = useCallback(async (id) => {
    try {
      await deleteProductRequest(id);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshShop]);

  const upsertVendor: StoreCtx['upsertVendor'] = useCallback(async (input, id) => {
    if (id) await updateVendorRequest(id, input);
    else await createVendorRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const deleteVendor: StoreCtx['deleteVendor'] = useCallback(async (id) => {
    try {
      await deleteVendorRequest(id);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshShop]);

  const upsertAccount: StoreCtx['upsertAccount'] = useCallback(async (input, id) => {
    if (id) await updateAccountRequest(id, input);
    else await createAccountRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const depositAccount: StoreCtx['depositAccount'] = useCallback(async (id, input) => {
    await depositAccountRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const transferAccount: StoreCtx['transferAccount'] = useCallback(async (input) => {
    await transferAccountRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const drawAccount: StoreCtx['drawAccount'] = useCallback(async (id, input) => {
    await drawAccountRequest(id, input);
    await refreshShop();
  }, [refreshShop]);

  const saveSettings: StoreCtx['saveSettings'] = useCallback(async (input) => {
    await saveSettingsRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const deleteAccount: StoreCtx['deleteAccount'] = useCallback(async (id) => {
    try {
      await deleteAccountRequest(id);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshShop]);

  const upsertCustomer: StoreCtx['upsertCustomer'] = useCallback(async (input, id) => {
    if (id) await updateCustomerRequest(id, input);
    else await createCustomerRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const deleteCustomer: StoreCtx['deleteCustomer'] = useCallback(async (id) => {
    try {
      await deleteCustomerRequest(id);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshShop]);

  const upsertRecipe: StoreCtx['upsertRecipe'] = useCallback(async (input, id) => {
    if (id) await updateRecipeRequest(id, input);
    else await createRecipeRequest(input);
    await refreshShop();
  }, [refreshShop]);

  const deleteRecipe: StoreCtx['deleteRecipe'] = useCallback(async (id) => {
    try {
      await deleteRecipeRequest(id);
      await refreshShop();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshShop]);

  const upsertUser: StoreCtx['upsertUser'] = useCallback(async (input, id) => {
    try {
      if (id) await updateUser(id, input);
      else await createUser(input);
      await refreshAccess();
      if (id && currentUser?.id === id) {
        const me = await fetchMe();
        setCurrentUser(me);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Save failed') };
    }
  }, [currentUser, refreshAccess]);

  const deleteUser: StoreCtx['deleteUser'] = useCallback(async (id) => {
    try {
      await removeUser(id);
      await refreshAccess();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshAccess]);

  const upsertRole: StoreCtx['upsertRole'] = useCallback(async (input, id) => {
    try {
      if (id) await updateRole(id, input);
      else await createRole(input);
      await refreshAccess();
      if (currentUser) {
        const me = await fetchMe();
        setCurrentUser(me);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Save failed') };
    }
  }, [currentUser, refreshAccess]);

  const deleteRole: StoreCtx['deleteRole'] = useCallback(async (id) => {
    try {
      await removeRole(id);
      await refreshAccess();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err, 'Delete failed') };
    }
  }, [refreshAccess]);

  const metrics = useMemo(() => {
    const todayList = state.sales.filter((s) => isSameDay(s.date));
    const todaySales = todayList.reduce((a, s) => a + Math.max(0, s.total - (s.returnedTotal ?? 0)), 0);
    const todayCash = todayList.reduce((a, s) => a + Math.max(0, s.paid - (s.returnedCash ?? 0)), 0);
    const todayCredit = todayList.reduce(
      (a, s) => a + (s.creditLeft ?? Math.max(0, s.total - s.paid)),
      0,
    );
    const todayExpense = state.expenses
      .filter((e) => isSameDay(e.date))
      .reduce((a, e) => a + e.amount, 0);

    let todayCogs = 0;
    for (const sale of todayList) {
      for (const line of sale.lines) {
        const p = state.products.find((x) => x.id === line.productId);
        todayCogs += (p?.costPrice ?? 0) * line.qty;
      }
    }

    const inventoryValue = state.products.reduce((a, p) => a + p.qtyOnHand * p.costPrice, 0);
    const vendorPayable = state.vendors.reduce((a, v) => a + Math.max(0, v.balance), 0);
    const customerReceivable = state.customers.reduce((a, c) => a + Math.max(0, c.balance), 0);
    const accountBalance = state.accounts.reduce((a, acc) => a + acc.balance, 0);
    const todayProfit = todaySales - todayCogs - todayExpense;

    const shopDay = (iso: string) =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Karachi',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(iso));
    const todayDay = shopDay(new Date().toISOString());
    const last7 = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(new Date(`${todayDay}T00:00:00+05:00`).getTime() - (6 - index) * 86_400_000);
      const day = shopDay(date.toISOString());
      const total = state.sales
        .filter((sale) => shopDay(sale.date) === day)
        .reduce((sum, sale) => sum + Math.max(0, sale.total - (sale.returnedTotal ?? 0)), 0);
      return { day, total };
    });
    const productQty = new Map<string, { qty: number; total: number }>();
    const methods = new Map<string, number>();
    for (const sale of todayList) {
      for (const line of sale.lines) {
        const row = productQty.get(line.productId) ?? { qty: 0, total: 0 };
        row.qty += line.qty;
        row.total += Math.round(line.qty * line.unitPrice) - (line.discount ?? 0);
        productQty.set(line.productId, row);
      }
      const payments =
        sale.payments && sale.payments.length > 0
          ? sale.payments
          : sale.accountId && sale.paid > 0
            ? [{ accountId: sale.accountId, amount: sale.paid }]
            : [];
      for (const pay of payments) {
        methods.set(pay.accountId, (methods.get(pay.accountId) ?? 0) + pay.amount);
      }
      const credit = sale.creditLeft ?? Math.max(0, sale.total - sale.paid);
      if (credit > 0) methods.set('udhaar', (methods.get('udhaar') ?? 0) + credit);
    }
    const topProducts = [...productQty.entries()]
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5)
      .map(([id, row]) => {
        const product = state.products.find((item) => item.id === id);
        return {
          id,
          name: product?.name ?? id,
          nameUr: product?.nameUr ?? '',
          qty: row.qty,
          total: row.total,
        };
      });
    const paymentMethods = [...methods.entries()].map(([id, total]) => {
      const account = state.accounts.find((item) => item.id === id);
      return {
        id,
        name: id === 'udhaar' ? 'Udhaar' : (account?.name ?? 'Account'),
        nameUr: id === 'udhaar' ? 'ادھار' : (account?.nameUr ?? ''),
        total,
      };
    });
    const todayExpenses = state.expenses
      .filter((expense) => isSameDay(expense.date))
      .slice(0, 6)
      .map((expense) => ({
        id: expense.id,
        category: expense.category,
        amount: expense.amount,
        note: expense.note,
      }));

    const segments: Segment[] = ['PERFUME', 'RAW', 'CAPS', 'TASBEEH', 'ACCESSORY'];
    const bySegment = segments.map((segment) => {
      const items = state.products.filter((p) => p.segment === segment);
      return {
        segment,
        value: items.reduce((a, p) => a + p.qtyOnHand * p.costPrice, 0),
        qtyItems: items.filter((p) => p.qtyOnHand > 0).length,
      };
    });

    const lowStock = state.products.filter((p) => p.qtyOnHand <= p.lowStockAt);
    const mySales = todayList.filter((s) => s.soldByUserId === currentUser?.id);

    return {
      todaySales,
      todaySalesCount: todayList.length,
      todayCash,
      todayCredit,
      todayExpense,
      todayGrossHint: todaySales - todayCogs,
      todayProfit,
      inventoryValue,
      vendorPayable,
      customerReceivable,
      accountBalance,
      bySegment,
      lowStock,
      myTodaySales: mySales.reduce((a, s) => a + Math.max(0, s.total - (s.returnedTotal ?? 0)), 0),
      myTodayCount: mySales.length,
      last7,
      topProducts,
      paymentMethods,
      todayExpenses,
    };
  }, [state, currentUser]);

  const value: StoreCtx = {
    state,
    lang,
    setLang,
    dict,
    currentUser,
    authReady,
    shopReady,
    login,
    logout,
    can,
    accessUsers,
    accessRoles,
    accessPermissions,
    refreshAccess,
    refreshShop,
    createSale,
    createPurchase,
    returnPurchase,
    returnSale,
    exchangeSale,
    payVendor,
    payCustomer,
    createExpense,
    runProduction,
    upsertProduct,
    deleteProduct,
    upsertVendor,
    deleteVendor,
    upsertAccount,
    depositAccount,
    transferAccount,
    drawAccount,
    saveSettings,
    adjustStock,
    deleteAccount,
    upsertCustomer,
    deleteCustomer,
    upsertRecipe,
    deleteRecipe,
    upsertUser,
    deleteUser,
    upsertRole,
    deleteRole,
    metrics,
    formatRs,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore outside provider');
  return ctx;
}
