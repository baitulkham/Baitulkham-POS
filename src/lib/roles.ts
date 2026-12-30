import type { Feature, SessionUser } from './types';

export function hasPermission(user: SessionUser | null, key: string) {
  if (!user) return false;
  if (user.role.isAdmin || user.permissions.includes('*')) return true;
  return user.permissions.includes(key);
}

export function pathFeature(pathname: string): Feature | null {
  if (pathname === '/' || pathname === '') return 'dashboard';
  if (pathname.startsWith('/sales')) return 'sales';
  if (pathname.startsWith('/purchases')) return 'purchases';
  if (pathname.startsWith('/inventory') || pathname.startsWith('/products')) return 'inventory';
  if (pathname.startsWith('/production')) return 'production';
  if (pathname.startsWith('/recipes')) return 'recipes';
  if (pathname.startsWith('/vendors')) return 'vendors';
  if (pathname.startsWith('/accounts')) return 'accounts';
  if (pathname.startsWith('/customers')) return 'customers';
  if (pathname.startsWith('/expenses')) return 'expenses';
  if (pathname.startsWith('/users')) return 'users';
  if (pathname.startsWith('/reports')) return 'reports';
  if (pathname.startsWith('/closing')) return 'closing';
  if (pathname.startsWith('/settings')) return 'settings';
  if (pathname.startsWith('/onboarding')) return 'onboarding';
  return null;
}

export function roleLabel(
  role: string | { slug?: string; name: string; nameUr?: string },
  easy: boolean,
) {
  if (typeof role !== 'string') {
    if (easy && role.nameUr) return `${role.name} — ${role.nameUr}`;
    return role.name;
  }
  if (easy) {
    if (role === 'admin' || role === 'owner') return 'Admin — ایڈمن';
    if (role === 'manager') return 'Manager — منیجر';
    if (role === 'salesman') return 'Salesman — سیلزمین';
    return role;
  }
  if (role === 'admin' || role === 'owner') return 'Admin';
  if (role === 'manager') return 'Manager';
  if (role === 'salesman') return 'Salesman';
  return role;
}
