import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';

const TABLES = [
  'products',
  'vendors',
  'customers',
  'accounts',
  'transactions',
  'transaction_lines',
  'inventory_batches',
  'batch_moves',
  'sales',
  'sale_lines',
  'purchases',
  'purchase_lines',
  'expenses',
  'recipes',
  'recipe_ingredients',
  'production_runs',
  'stock_moves',
] as const;

let client: SupabaseClient | null = null;
let channel: RealtimeChannel | null = null;

function supabase(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function subscribeShopChanges(onChange: () => void): () => void {
  const sb = supabase();
  if (!sb) return () => undefined;

  let timer: number | null = null;
  const ping = () => {
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => onChange(), 120);
  };

  if (channel) {
    void sb.removeChannel(channel);
    channel = null;
  }

  const next = sb.channel('shop-tables');
  for (const table of TABLES) {
    next.on('postgres_changes', { event: '*', schema: 'public', table }, ping);
  }
  next.subscribe();
  channel = next;

  return () => {
    if (timer) window.clearTimeout(timer);
    if (channel) {
      void sb.removeChannel(channel);
      channel = null;
    }
  };
}
