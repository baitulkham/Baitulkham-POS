import type { Feature, Role } from './types';

const ROLE_FEATURES: Record<Role, Feature[]> = {
  owner: [
    'dashboard',
    'sales',
    'purchases',
    'inventory',
    'production',
    'recipes',
    'vendors',
    'customers',
    'expenses',
    'users',
    'products',
    'reports',
  ],
  manager: [
    'dashboard',
    'sales',
    'purchases',
    'inventory',
    'production',
    'recipes',
    'vendors',
    'customers',
    'expenses',
    'products',
    'reports',
  ],
  salesman: ['dashboard', 'sales', 'customers'],
};

export function canAccess(role: Role, feature: Feature) {
  return ROLE_FEATURES[role].includes(feature);
}

export function pathFeature(pathname: string): Feature | null {
  if (pathname === '/' || pathname === '') return 'dashboard';
  if (pathname.startsWith('/sales')) return 'sales';
  if (pathname.startsWith('/purchases')) return 'purchases';
  if (pathname.startsWith('/inventory') || pathname.startsWith('/products')) return 'inventory';
  if (pathname.startsWith('/production')) return 'production';
  if (pathname.startsWith('/recipes')) return 'recipes';
  if (pathname.startsWith('/vendors')) return 'vendors';
  if (pathname.startsWith('/customers')) return 'customers';
  if (pathname.startsWith('/expenses')) return 'expenses';
  if (pathname.startsWith('/users')) return 'users';
  if (pathname.startsWith('/reports')) return 'reports';
  return null;
}

export function roleLabel(role: Role, easy: boolean) {
  if (easy) {
    if (role === 'owner') return 'Owner — مالک';
    if (role === 'manager') return 'Manager — منیجر';
    return 'Salesman — سیلزمین';
  }
  if (role === 'owner') return 'Owner';
  if (role === 'manager') return 'Manager';
  return 'Salesman';
}
