import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes,
  Factory,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Package,
  Receipt,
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
import { useStore } from '../context/StoreContext';
import { todayLabel } from '../lib/db';
import { roleLabel } from '../lib/roles';
import type { Feature } from '../lib/types';

const links: {
  to: string;
  icon: typeof LayoutDashboard;
  key:
    | 'dashboard'
    | 'sales'
    | 'purchases'
    | 'inventory'
    | 'products'
    | 'production'
    | 'recipes'
    | 'vendors'
    | 'customers'
    | 'expenses'
    | 'reports'
    | 'users';
  feature: Feature;
  mobilePrimary?: boolean;
}[] = [
  { to: '/', icon: LayoutDashboard, key: 'dashboard', feature: 'dashboard', mobilePrimary: true },
  { to: '/sales', icon: ShoppingBag, key: 'sales', feature: 'sales', mobilePrimary: true },
  { to: '/purchases', icon: Truck, key: 'purchases', feature: 'purchases', mobilePrimary: true },
  { to: '/products', icon: Package, key: 'products', feature: 'products', mobilePrimary: true },
  { to: '/inventory', icon: Boxes, key: 'inventory', feature: 'inventory' },
  { to: '/recipes', icon: FlaskConical, key: 'recipes', feature: 'recipes' },
  { to: '/production', icon: Factory, key: 'production', feature: 'production' },
  { to: '/customers', icon: UserRound, key: 'customers', feature: 'customers', mobilePrimary: true },
  { to: '/vendors', icon: Receipt, key: 'vendors', feature: 'vendors' },
  { to: '/reports', icon: FileText, key: 'reports', feature: 'reports' },
  { to: '/expenses', icon: Wallet, key: 'expenses', feature: 'expenses' },
  { to: '/users', icon: Users, key: 'users', feature: 'users' },
];

function shortLabel(label: string) {
  return label.split('—')[0].split('/')[0].trim().slice(0, 9);
}

export function Layout() {
  const { dict, lang, setLang, resetDemo, currentUser, can, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const visible = links.filter((l) => can(l.feature));
  const primaryMobile = visible.filter((l) => l.mobilePrimary).slice(0, 4);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const onReset = () => {
    if (window.confirm(dict.resetConfirm)) resetDemo();
  };

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const navItems = (
    <>
      {visible.map(({ to, icon: Icon, key }) => (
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
    </>
  );

  const footControls = (
    <div className="sidebar-foot">
      <div className="lang-toggle" style={{ width: '100%' }}>
        <button
          type="button"
          className={lang === 'easy' ? 'active' : ''}
          style={{ flex: 1 }}
          onClick={() => setLang('easy')}
        >
          {dict.langEasy}
        </button>
        <button
          type="button"
          className={lang === 'en' ? 'active' : ''}
          style={{ flex: 1 }}
          onClick={() => setLang('en')}
        >
          {dict.langEn}
        </button>
      </div>
      <button
        type="button"
        className="btn btn-warn"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        {dict.switchUser}
      </button>
      {currentUser.role === 'owner' ? (
        <button type="button" className="btn btn-warn" onClick={onReset}>
          {dict.resetDemo}
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar desktop-only">
        <div className="brand-block">
          <BrandLogo compact light />
          <div className="user-pill">
            <strong>{currentUser.name}</strong>
            <span>{roleLabel(currentUser.role, lang === 'easy')}</span>
          </div>
        </div>
        <nav className="nav-list">{navItems}</nav>
        {footControls}
      </aside>

      {menuOpen ? (
        <div className="mobile-drawer-root" role="dialog" aria-modal="true">
          <button
            type="button"
            className="mobile-drawer-backdrop"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="mobile-drawer">
            <div className="mobile-drawer-head">
              <BrandLogo compact light />
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="user-pill">
              <strong>{currentUser.name}</strong>
              <span>{roleLabel(currentUser.role, lang === 'easy')}</span>
            </div>
            <nav className="nav-list">{navItems}</nav>
            {footControls}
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
          <div className="lang-toggle compact">
            <button
              type="button"
              className={lang === 'easy' ? 'active' : ''}
              onClick={() => setLang('easy')}
            >
              Easy
            </button>
            <button
              type="button"
              className={lang === 'en' ? 'active' : ''}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
        </header>

        <div className="topbar desktop-only-flex">
          <div>
            <span className="badge">{dict.demoBadge}</span>
            <p className="page-sub" style={{ marginTop: '0.45rem' }}>
              {todayLabel()} · {dict.signedInAs}: {currentUser.name}
            </p>
          </div>
          <div className="lang-toggle">
            <button
              type="button"
              className={lang === 'easy' ? 'active' : ''}
              onClick={() => setLang('easy')}
            >
              Easy
            </button>
            <button
              type="button"
              className={lang === 'en' ? 'active' : ''}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
        </div>

        <p className="mobile-date">{todayLabel()}</p>

        <RequireAuth>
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
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
