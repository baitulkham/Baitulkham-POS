import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  Factory,
  FileText,
  Lock,
  Settings,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  ShoppingBag,
  Truck,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PwaInstall } from './PwaInstall';
import { RequireAuth } from './RequireAuth';
import { ConfirmDialog, PageSkeleton } from './ui';
import { useStore } from '../context/StoreContext';
import { roleLabel } from '../lib/roles';
import type { Feature } from '../lib/types';

type NavKey =
  | 'dashboard'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'products'
  | 'production'
  | 'recipes'
  | 'vendors'
  | 'accounts'
  | 'customers'
  | 'expenses'
  | 'reports'
  | 'closing'
  | 'settings'
  | 'onboarding'
  | 'users';

const links: {
  to: string;
  icon: typeof LayoutDashboard;
  key: NavKey;
  feature: Feature;
  group: 'navCounter' | 'navStock' | 'navBuying' | 'navMoney' | 'navAdmin';
  mobilePrimary?: boolean;
}[] = [
  { to: '/', icon: LayoutDashboard, key: 'dashboard', feature: 'dashboard', group: 'navCounter', mobilePrimary: true },
  { to: '/sales', icon: ShoppingBag, key: 'sales', feature: 'sales', group: 'navCounter', mobilePrimary: true },
  { to: '/customers', icon: UserRound, key: 'customers', feature: 'customers', group: 'navCounter', mobilePrimary: true },
  { to: '/products', icon: Package, key: 'products', feature: 'products', group: 'navStock', mobilePrimary: true },
  { to: '/inventory', icon: Boxes, key: 'inventory', feature: 'inventory', group: 'navStock' },
  { to: '/recipes', icon: FlaskConical, key: 'recipes', feature: 'recipes', group: 'navStock' },
  { to: '/production', icon: Factory, key: 'production', feature: 'production', group: 'navStock' },
  { to: '/purchases', icon: Truck, key: 'purchases', feature: 'purchases', group: 'navBuying' },
  { to: '/vendors', icon: Receipt, key: 'vendors', feature: 'vendors', group: 'navBuying' },
  { to: '/accounts', icon: Wallet, key: 'accounts', feature: 'accounts', group: 'navMoney' },
  { to: '/expenses', icon: Wallet, key: 'expenses', feature: 'expenses', group: 'navMoney' },
  { to: '/reports', icon: FileText, key: 'reports', feature: 'reports', group: 'navMoney' },
  { to: '/closing', icon: Lock, key: 'closing', feature: 'closing', group: 'navMoney' },
  { to: '/settings', icon: Settings, key: 'settings', feature: 'settings', group: 'navAdmin' },
  { to: '/onboarding', icon: ClipboardList, key: 'onboarding', feature: 'onboarding', group: 'navAdmin' },
  { to: '/users', icon: Users, key: 'users', feature: 'users', group: 'navAdmin' },
];

const groups = ['navCounter', 'navStock', 'navBuying', 'navMoney', 'navAdmin'] as const;

function shortLabel(label: string) {
  return label.split('—')[0].split('/')[0].trim().slice(0, 10);
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function ProfileMenu({
  name,
  role,
  logoutLabel,
  accountLabel,
  open,
  onToggle,
  onLogout,
}: {
  name: string;
  role: string;
  logoutLabel: string;
  accountLabel: string;
  open: boolean;
  onToggle: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="profile-menu">
      <button
        type="button"
        className="profile-trigger"
        aria-label={accountLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={onToggle}
      >
        <span className="avatar">{initials(name)}</span>
      </button>
      {open ? (
        <div className="profile-dropdown" role="menu">
          <strong>{name}</strong>
          <span>{role}</span>
          <button type="button" className="btn btn-warn" role="menuitem" onClick={onLogout}>
            <LogOut size={16} />
            {logoutLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function Layout() {
  const { dict, lang, setLang, currentUser, authReady, shopReady, can, logout, state } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [search, setSearch] = useState('');

  const visible = links.filter((l) =>
    l.feature === 'users' ? can('users') || can('roles') : can(l.feature),
  );
  const primaryMobile = visible.filter((l) => l.mobilePrimary).slice(0, 4);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false);
      if (event.key === '/' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        document.getElementById('global-search')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('.profile-menu')) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [profileOpen]);

  if (!authReady || (currentUser && !shopReady)) {
    return <PageSkeleton label={dict.loading} />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const signOut = () => {
    setProfileOpen(false);
    setLogoutOpen(true);
  };

  const confirmLogout = () => {
    if (logoutBusy) return;
    setLogoutBusy(true);
    void logout()
      .then(() => navigate('/login'))
      .finally(() => setLogoutBusy(false));
  };

  const role = roleLabel(currentUser.role, lang === 'easy');

  const runSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const product = state.products.find((p) => `${p.name} ${p.nameUr} ${p.sku}`.toLowerCase().includes(q));
    if (product && (can('products') || can('inventory'))) {
      navigate(`/products/${product.id}`);
      return;
    }
    const customer = state.customers.find((c) => `${c.name} ${c.phone}`.toLowerCase().includes(q));
    if (customer && can('customers')) {
      navigate('/customers');
      return;
    }
    if (can('sales')) navigate('/sales');
  };

  const navItems = (
    <>
      {groups.map((group) => {
        const items = visible.filter((l) => l.group === group);
        if (!items.length) return null;
        return (
          <div className="nav-group" key={group}>
            <p className="nav-group-label">{dict[group]}</p>
            {items.map(({ to, icon: Icon, key }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} />
                <span>{dict[key]}</span>
              </NavLink>
            ))}
          </div>
        );
      })}
    </>
  );

  const profile = (
    <ProfileMenu
      name={currentUser.name}
      role={role}
      logoutLabel={dict.logout}
      accountLabel={dict.accountMenu}
      open={profileOpen}
      onToggle={() => setProfileOpen((v) => !v)}
      onLogout={signOut}
    />
  );

  return (
    <div className="app-shell">
      <aside className="sidebar desktop-only">
        <div className="brand-block">
          <BrandLogo compact light />
        </div>
        <nav className="nav-list">{navItems}</nav>
      </aside>

      {menuOpen ? (
        <div className="mobile-drawer-root" role="dialog" aria-modal="true">
          <button
            type="button"
            className="mobile-drawer-backdrop"
            aria-label={dict.close}
            onClick={() => setMenuOpen(false)}
          />
          <aside className="mobile-drawer">
            <div className="mobile-drawer-head">
              <BrandLogo compact light />
              <button
                type="button"
                className="icon-btn"
                aria-label={dict.close}
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <nav className="nav-list">{navItems}</nav>
          </aside>
        </div>
      ) : null}

      <div className="main">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-btn"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} />
          </button>
          <div className="mobile-topbar-brand">
            <BrandLogo compact light />
          </div>
          <div className="mobile-topbar-actions">
            <div className="lang-toggle compact">
              <button
                type="button"
                className={lang === 'easy' ? 'active' : ''}
                onClick={() => setLang('easy')}
              >
                UR
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
            {profile}
          </div>
        </header>

        <form className="stitch-topbar desktop-only-flex" onSubmit={runSearch}>
          <label className="stitch-search">
            <Search size={16} />
            <input
              id="global-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.globalSearch}
            />
            <kbd>/</kbd>
          </label>
          <div className="stitch-pills">
            <div className="lang-toggle">
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === 'easy' ? 'active' : ''}
                onClick={() => setLang('easy')}
              >
                اردو
              </button>
            </div>
            {profile}
          </div>
        </form>

        <RequireAuth>
          {state.dayClosed ? <div className="day-closed-banner">{dict.dayClosedBanner}</div> : null}
          <Outlet />
        </RequireAuth>
        <PwaInstall />
      </div>

      <nav className="mobile-nav">
        {primaryMobile.map(({ to, icon: Icon, key }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <Icon size={18} />
            <span>{shortLabel(dict[key])}</span>
          </NavLink>
        ))}
        <button type="button" className="mobile-nav-more" onClick={() => setMenuOpen(true)}>
          <Menu size={18} />
          <span>{dict.more}</span>
        </button>
      </nav>
      <ConfirmDialog
        open={logoutOpen}
        title={dict.confirmLogoutTitle}
        body={dict.confirmLogoutBody}
        confirmLabel={dict.logout}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={logoutBusy}
        onCancel={() => {
          if (!logoutBusy) setLogoutOpen(false);
        }}
        onConfirm={confirmLogout}
      />
    </div>
  );
}
