import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  formatRs,
  isSameDay,
  loadSessionUserId,
  loadState,
  resetState,
  resolveSessionUser,
  saveSessionUserId,
  saveState,
  uid,
} from '../lib/db';
import { canAccess } from '../lib/roles';
import type {
  AppState,
  CustomerInput,
  Expense,
  Feature,
  Lang,
  ProductInput,
  ProductionRun,
  Purchase,
  PurchaseLine,
  RecipeInput,
  Sale,
  SaleLine,
  Segment,
  ShopUser,
  StockMove,
  UserInput,
  VendorInput,
} from '../lib/types';
import { t, type Dict } from '../lib/i18n';

interface StoreCtx {
  state: AppState;
  lang: Lang;
  setLang: (l: Lang) => void;
  dict: Dict;
  currentUser: ShopUser | null;
  login: (userId: string, pin: string) => { ok: true } | { ok: false; error: string };
  logout: () => void;
  can: (feature: Feature) => boolean;
  createSale: (input: {
    customerId: string | null;
    customerName: string;
    lines: SaleLine[];
    paid: number;
    note: string;
  }) => void;
  createPurchase: (input: {
    vendorId: string;
    lines: PurchaseLine[];
    paid: number;
    note: string;
  }) => void;
  createExpense: (input: Omit<Expense, 'id' | 'date'> & { date?: string }) => void;
  runProduction: (
    recipeId: string,
    qtyProduced: number,
  ) => { ok: true } | { ok: false; error: string };
  upsertProduct: (input: ProductInput, id?: string) => void;
  deleteProduct: (id: string) => { ok: true } | { ok: false; error: string };
  upsertVendor: (input: VendorInput, id?: string) => void;
  deleteVendor: (id: string) => { ok: true } | { ok: false; error: string };
  upsertCustomer: (input: CustomerInput, id?: string) => void;
  deleteCustomer: (id: string) => { ok: true } | { ok: false; error: string };
  upsertRecipe: (input: RecipeInput, id?: string) => void;
  deleteRecipe: (id: string) => { ok: true } | { ok: false; error: string };
  upsertUser: (input: UserInput, id?: string) => { ok: true } | { ok: false; error: string };
  deleteUser: (id: string) => { ok: true } | { ok: false; error: string };
  resetDemo: () => void;
  metrics: {
    todaySales: number;
    todaySalesCount: number;
    todayCash: number;
    todayCredit: number;
    todayExpense: number;
    todayGrossHint: number;
    inventoryValue: number;
    vendorPayable: number;
    customerReceivable: number;
    bySegment: { segment: Segment; value: number; qtyItems: number }[];
    lowStock: AppState['products'];
    myTodaySales: number;
    myTodayCount: number;
  };
  formatRs: typeof formatRs;
}

const Ctx = createContext<StoreCtx | null>(null);
const LANG_KEY = 'misk-erp-lang';

function persist(next: AppState) {
  saveState(next);
  return next;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => loadSessionUserId());
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'easy';
  });

  const currentUser = useMemo(
    () => resolveSessionUser(state.users, sessionUserId),
    [state.users, sessionUserId],
  );

  const setLang = (l: Lang) => {
    localStorage.setItem(LANG_KEY, l);
    setLangState(l);
  };

  const dict = t(lang);

  const login: StoreCtx['login'] = useCallback(
    (userId, pin) => {
      const user = state.users.find((u) => u.id === userId);
      if (!user || !user.active) return { ok: false, error: 'User not found' };
      if (user.pin !== pin) return { ok: false, error: 'Wrong PIN' };
      saveSessionUserId(user.id);
      setSessionUserId(user.id);
      return { ok: true };
    },
    [state.users],
  );

  const logout = useCallback(() => {
    saveSessionUserId(null);
    setSessionUserId(null);
  }, []);

  const can = useCallback(
    (feature: Feature) => {
      if (!currentUser) return false;
      return canAccess(currentUser.role, feature);
    },
    [currentUser],
  );

  const createSale: StoreCtx['createSale'] = useCallback(
    (input) => {
      setState((prev) => {
        const total = input.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
        const sale: Sale = {
          id: uid('sale'),
          date: new Date().toISOString(),
          customerId: input.customerId,
          customerName: input.customerName,
          lines: input.lines,
          total,
          paid: input.paid,
          note: input.note,
          soldByUserId: resolveSessionUser(prev.users, loadSessionUserId())?.id ?? null,
        };

        const products = prev.products.map((p) => {
          const line = input.lines.find((l) => l.productId === p.id);
          if (!line) return p;
          return { ...p, qtyOnHand: Math.max(0, p.qtyOnHand - line.qty) };
        });

        const credit = Math.max(0, total - input.paid);
        const customers = prev.customers.map((c) => {
          if (!input.customerId || c.id !== input.customerId) return c;
          return { ...c, balance: c.balance + credit };
        });

        const moves: StockMove[] = input.lines.map((l) => ({
          id: uid('mv'),
          date: sale.date,
          productId: l.productId,
          direction: 'OUT',
          qty: l.qty,
          reason: 'SALE',
          refId: sale.id,
        }));

        return persist({
          ...prev,
          products,
          customers,
          sales: [sale, ...prev.sales],
          stockMoves: [...moves, ...prev.stockMoves],
        });
      });
    },
    [],
  );

  const createPurchase: StoreCtx['createPurchase'] = useCallback((input) => {
    setState((prev) => {
      const total = input.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
      const purchase: Purchase = {
        id: uid('pur'),
        date: new Date().toISOString(),
        vendorId: input.vendorId,
        lines: input.lines,
        total,
        paid: input.paid,
        note: input.note,
      };

      const products = prev.products.map((p) => {
        const line = input.lines.find((l) => l.productId === p.id);
        if (!line) return p;
        const newQty = p.qtyOnHand + line.qty;
        const newCost =
          p.qtyOnHand + line.qty > 0
            ? (p.costPrice * p.qtyOnHand + line.unitPrice * line.qty) / newQty
            : line.unitPrice;
        return { ...p, qtyOnHand: newQty, costPrice: Math.round(newCost) };
      });

      const credit = Math.max(0, total - input.paid);
      const vendors = prev.vendors.map((v) => {
        if (v.id !== input.vendorId) return v;
        return { ...v, balance: v.balance + credit };
      });

      const moves: StockMove[] = input.lines.map((l) => ({
        id: uid('mv'),
        date: purchase.date,
        productId: l.productId,
        direction: 'IN',
        qty: l.qty,
        reason: 'PURCHASE',
        refId: purchase.id,
      }));

      return persist({
        ...prev,
        products,
        vendors,
        purchases: [purchase, ...prev.purchases],
        stockMoves: [...moves, ...prev.stockMoves],
      });
    });
  }, []);

  const createExpense: StoreCtx['createExpense'] = useCallback((input) => {
    setState((prev) => {
      const expense: Expense = {
        id: uid('exp'),
        date: input.date ?? new Date().toISOString(),
        category: input.category,
        amount: input.amount,
        note: input.note,
      };
      return persist({ ...prev, expenses: [expense, ...prev.expenses] });
    });
  }, []);

  const runProduction: StoreCtx['runProduction'] = useCallback((recipeId, qtyProduced) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };

    setState((prev) => {
      const recipe = prev.recipes.find((r) => r.id === recipeId);
      if (!recipe) {
        result = { ok: false, error: 'Recipe not found' };
        return prev;
      }

      for (const ing of recipe.ingredients) {
        const raw = prev.products.find((p) => p.id === ing.productId);
        const need = ing.qtyPerUnit * qtyProduced;
        if (!raw || raw.qtyOnHand < need) {
          result = {
            ok: false,
            error: `${raw?.name ?? ing.productId}: need ${need}, have ${raw?.qtyOnHand ?? 0}`,
          };
          return prev;
        }
      }

      let totalRawCost = 0;
      for (const ing of recipe.ingredients) {
        const raw = prev.products.find((p) => p.id === ing.productId)!;
        totalRawCost += ing.qtyPerUnit * qtyProduced * raw.costPrice;
      }
      const unitCost = Math.round(totalRawCost / qtyProduced);

      const productsFinal = prev.products.map((p) => {
        const ing = recipe.ingredients.find((i) => i.productId === p.id);
        if (ing) {
          return { ...p, qtyOnHand: p.qtyOnHand - ing.qtyPerUnit * qtyProduced };
        }
        if (p.id === recipe.finishedProductId) {
          const newQty = p.qtyOnHand + qtyProduced;
          const blended =
            newQty > 0
              ? Math.round((p.costPrice * p.qtyOnHand + unitCost * qtyProduced) / newQty)
              : unitCost;
          return { ...p, qtyOnHand: newQty, costPrice: blended };
        }
        return p;
      });

      const run: ProductionRun = {
        id: uid('prd'),
        date: new Date().toISOString(),
        recipeId,
        qtyProduced,
        totalRawCost,
      };

      const moves: StockMove[] = [
        ...recipe.ingredients.map((ing) => ({
          id: uid('mv'),
          date: run.date,
          productId: ing.productId,
          direction: 'OUT' as const,
          qty: ing.qtyPerUnit * qtyProduced,
          reason: 'PRODUCTION' as const,
          refId: run.id,
        })),
        {
          id: uid('mv'),
          date: run.date,
          productId: recipe.finishedProductId,
          direction: 'IN',
          qty: qtyProduced,
          reason: 'PRODUCTION',
          refId: run.id,
        },
      ];

      return persist({
        ...prev,
        products: productsFinal,
        productionRuns: [run, ...prev.productionRuns],
        stockMoves: [...moves, ...prev.stockMoves],
      });
    });

    return result;
  }, []);

  const upsertProduct: StoreCtx['upsertProduct'] = useCallback((input, id) => {
    setState((prev) => {
      if (id) {
        return persist({
          ...prev,
          products: prev.products.map((p) => (p.id === id ? { ...p, ...input, id } : p)),
        });
      }
      return persist({
        ...prev,
        products: [{ ...input, id: uid('p') }, ...prev.products],
      });
    });
  }, []);

  const deleteProduct: StoreCtx['deleteProduct'] = useCallback((id) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    setState((prev) => {
      const usedRecipe = prev.recipes.some(
        (r) => r.finishedProductId === id || r.ingredients.some((i) => i.productId === id),
      );
      if (usedRecipe) {
        result = { ok: false, error: 'Product used in a recipe' };
        return prev;
      }
      return persist({ ...prev, products: prev.products.filter((p) => p.id !== id) });
    });
    return result;
  }, []);

  const upsertVendor: StoreCtx['upsertVendor'] = useCallback((input, id) => {
    setState((prev) => {
      if (id) {
        return persist({
          ...prev,
          vendors: prev.vendors.map((v) =>
            v.id === id
              ? {
                  ...v,
                  name: input.name,
                  phone: input.phone,
                  city: input.city,
                  balance: input.balance ?? v.balance,
                }
              : v,
          ),
        });
      }
      return persist({
        ...prev,
        vendors: [
          {
            id: uid('v'),
            name: input.name,
            phone: input.phone,
            city: input.city,
            balance: input.balance ?? 0,
          },
          ...prev.vendors,
        ],
      });
    });
  }, []);

  const deleteVendor: StoreCtx['deleteVendor'] = useCallback((id) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    setState((prev) => {
      if (prev.purchases.some((p) => p.vendorId === id)) {
        result = { ok: false, error: 'Vendor has purchases' };
        return prev;
      }
      return persist({ ...prev, vendors: prev.vendors.filter((v) => v.id !== id) });
    });
    return result;
  }, []);

  const upsertCustomer: StoreCtx['upsertCustomer'] = useCallback((input, id) => {
    setState((prev) => {
      if (id) {
        return persist({
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === id
              ? {
                  ...c,
                  name: input.name,
                  phone: input.phone,
                  balance: input.balance ?? c.balance,
                }
              : c,
          ),
        });
      }
      return persist({
        ...prev,
        customers: [
          {
            id: uid('c'),
            name: input.name,
            phone: input.phone,
            balance: input.balance ?? 0,
          },
          ...prev.customers,
        ],
      });
    });
  }, []);

  const deleteCustomer: StoreCtx['deleteCustomer'] = useCallback((id) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    setState((prev) => {
      if (id === 'c1') {
        result = { ok: false, error: 'Walk-in cannot be deleted' };
        return prev;
      }
      if (prev.sales.some((s) => s.customerId === id)) {
        result = { ok: false, error: 'Customer has sales' };
        return prev;
      }
      return persist({ ...prev, customers: prev.customers.filter((c) => c.id !== id) });
    });
    return result;
  }, []);

  const upsertRecipe: StoreCtx['upsertRecipe'] = useCallback((input, id) => {
    setState((prev) => {
      if (id) {
        return persist({
          ...prev,
          recipes: prev.recipes.map((r) => (r.id === id ? { ...input, id } : r)),
        });
      }
      return persist({
        ...prev,
        recipes: [{ ...input, id: uid('r') }, ...prev.recipes],
      });
    });
  }, []);

  const deleteRecipe: StoreCtx['deleteRecipe'] = useCallback((id) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    setState((prev) => {
      if (prev.productionRuns.some((p) => p.recipeId === id)) {
        result = { ok: false, error: 'Recipe already used in production' };
        return prev;
      }
      return persist({ ...prev, recipes: prev.recipes.filter((r) => r.id !== id) });
    });
    return result;
  }, []);

  const upsertUser: StoreCtx['upsertUser'] = useCallback((input, id) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    setState((prev) => {
      if (id) {
        const target = prev.users.find((u) => u.id === id);
        if (target?.role === 'owner' && input.role !== 'owner') {
          const otherOwners = prev.users.filter((u) => u.role === 'owner' && u.id !== id);
          if (otherOwners.length === 0) {
            result = { ok: false, error: 'At least one owner required' };
            return prev;
          }
        }
        return persist({
          ...prev,
          users: prev.users.map((u) => (u.id === id ? { ...input, id } : u)),
        });
      }
      return persist({
        ...prev,
        users: [{ ...input, id: uid('u') }, ...prev.users],
      });
    });
    return result;
  }, []);

  const deleteUser: StoreCtx['deleteUser'] = useCallback((id) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    setState((prev) => {
      const target = prev.users.find((u) => u.id === id);
      if (!target) {
        result = { ok: false, error: 'Not found' };
        return prev;
      }
      if (target.role === 'owner') {
        const otherOwners = prev.users.filter((u) => u.role === 'owner' && u.id !== id);
        if (otherOwners.length === 0) {
          result = { ok: false, error: 'Cannot delete the only owner' };
          return prev;
        }
      }
      return persist({ ...prev, users: prev.users.filter((u) => u.id !== id) });
    });
    return result;
  }, []);

  const resetDemo = useCallback(() => {
    const next = resetState();
    setState(next);
    const owner = next.users.find((u) => u.role === 'owner');
    if (owner) {
      saveSessionUserId(owner.id);
      setSessionUserId(owner.id);
    }
  }, []);

  const metrics = useMemo(() => {
    const todayList = state.sales.filter((s) => isSameDay(s.date));
    const todaySales = todayList.reduce((a, s) => a + s.total, 0);
    const todayCash = todayList.reduce((a, s) => a + s.paid, 0);
    const todayCredit = todayList.reduce((a, s) => a + Math.max(0, s.total - s.paid), 0);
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

    const inventoryValue = state.products.reduce(
      (a, p) => a + p.qtyOnHand * p.costPrice,
      0,
    );
    const vendorPayable = state.vendors.reduce((a, v) => a + Math.max(0, v.balance), 0);
    const customerReceivable = state.customers.reduce(
      (a, c) => a + Math.max(0, c.balance),
      0,
    );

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
      inventoryValue,
      vendorPayable,
      customerReceivable,
      bySegment,
      lowStock,
      myTodaySales: mySales.reduce((a, s) => a + s.total, 0),
      myTodayCount: mySales.length,
    };
  }, [state, currentUser]);

  const value: StoreCtx = {
    state,
    lang,
    setLang,
    dict,
    currentUser,
    login,
    logout,
    can,
    createSale,
    createPurchase,
    createExpense,
    runProduction,
    upsertProduct,
    deleteProduct,
    upsertVendor,
    deleteVendor,
    upsertCustomer,
    deleteCustomer,
    upsertRecipe,
    deleteRecipe,
    upsertUser,
    deleteUser,
    resetDemo,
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
