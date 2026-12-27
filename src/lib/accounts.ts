import type { Account } from './types';

export function preferredAccountId(accounts: Account[], preferFunded = false): string {
  const active = accounts.filter((account) => account.active !== false);
  const fallback = active.find((account) => account.isDefault) ?? active[0];
  if (!preferFunded) return fallback?.id ?? '';
  if (fallback && fallback.balance > 0) return fallback.id;
  const funded = [...active].sort((a, b) => b.balance - a.balance)[0];
  if (funded && funded.balance > 0) return funded.id;
  return fallback?.id ?? '';
}
