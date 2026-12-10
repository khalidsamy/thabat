import React, { useContext, useState } from 'react';
import { LogOut, Globe, UserCircle2, BookMarked, Brain, GitMerge, Headphones, Settings, Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import HeartMessage from './HeartMessage';

// Phone: one compact bar (logo, heart, theme, language). Navigation lives in the
// docked tab bar. Desktop: the full bar with the primary destinations inline.
const Navbar = () => {
  const { t, i18n } = useTranslation();
  const { user, logout } = useContext(AuthContext);
  const [isHeartOpen, setIsHeartOpen] = useState(false);
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const navigate = useNavigate();

  // Signing out clears the token and the cached user, then lands on the login
  // screen so the next person can sign in with a different account.
  const confirmSignOut = () => {
    setIsSignOutOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const menuItems = [
    { path: '/dashboard/errors', icon: BookMarked, label: t('nav.errors'), color: 'text-red-500' },
    { path: '/dashboard/review-session', icon: Brain, label: t('nav.review_sessions'), color: 'text-emerald-500' },
    { path: '/dashboard/listen', icon: Headphones, label: i18n.language === 'ar' ? 'الاستماع' : 'Listening', color: 'text-sky-500' },
    { path: '/dashboard/mutashabihat', icon: GitMerge, label: t('nav.mutashabihat'), color: 'text-teal-500' },
    { path: '/dashboard/profile', icon: UserCircle2, label: t('nav.profile'), color: 'text-blue-500' },
    { path: '/dashboard/settings', icon: Settings, label: t('nav.settings'), color: 'text-slate-500' },
  ];

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'en' ? 'ar' : 'en');
  };

  if (!user) return null;

  return (
    <nav className="sticky top-0 z-50 border-b border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)]">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="flex h-14 items-center justify-between gap-2 lg:h-16">
          <Link to="/dashboard" className="flex min-w-0 items-center gap-2">
            <img src="/ThabatLogo.png" alt="Thabat" className="h-8 w-auto object-contain" />
            <span className="hidden truncate text-base font-bold tracking-tight text-foreground sm:block">
              {t('navbar.app_name')}
            </span>
          </Link>

          <div className="mx-6 hidden items-center gap-1 lg:flex">
            {menuItems.slice(0, 3).map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[color:var(--theme-surface-muted)] text-foreground'
                      : 'text-[color:var(--theme-text-muted)] hover:text-foreground'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon className={`h-4 w-4 ${isActive ? item.color : 'text-[color:var(--theme-text-muted)]'}`} />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsHeartOpen(true)}
              aria-label={t('dashboard.heart_message') || 'رسالة قلب'}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-amber-600 hover:bg-[color:var(--theme-surface-muted)]"
            >
              <Heart className="h-5 w-5" />
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={i18n.language === 'en' ? 'التبديل إلى العربية' : 'Switch to English'}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
            >
              <Globe className="h-5 w-5" />
            </button>

            <Link
              to="/dashboard/profile"
              className="ms-1 hidden items-center gap-2 rounded-xl border border-[color:var(--theme-border)] px-2 py-1.5 hover:border-[color:var(--theme-border-strong)] md:flex"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[color:var(--theme-surface-muted)] text-xs font-bold uppercase text-foreground">
                {user?.name?.charAt(0) || 'U'}
              </span>
              <span className="max-w-[9rem] truncate text-sm font-semibold text-foreground">{user?.name}</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsSignOutOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[color:var(--theme-text-muted)] hover:bg-rose-500/10 hover:text-rose-600"
              aria-label={t('navbar.logout') || 'تسجيل الخروج'}
              title={t('navbar.logout') || 'تسجيل الخروج'}
            >
              <LogOut className="h-5 w-5 rtl:rotate-180" />
            </button>

          </div>
        </div>
      </div>

      <HeartMessage isOpen={isHeartOpen} onClose={() => setIsHeartOpen(false)} />

      {isSignOutOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-6"
          role="dialog"
          aria-modal="true"
          aria-label={t('navbar.logout') || 'تسجيل الخروج'}
          onClick={() => setIsSignOutOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] p-5 text-center shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-sm font-bold text-foreground">
              {i18n.language === 'ar' ? 'تسجيل الخروج من الحساب؟' : 'Sign out of this account?'}
            </p>
            <p className="mt-1 text-xs leading-[1.8] text-[color:var(--theme-text-muted)]">
              {i18n.language === 'ar' ? 'هترجع لشاشة الدخول وتقدر تدخل بحساب تاني.' : 'You will go back to the login screen and can sign in with another account.'}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={confirmSignOut}
                className="h-11 flex-1 rounded-xl bg-rose-600 text-sm font-bold text-white"
              >
                {i18n.language === 'ar' ? 'خروج' : 'Sign out'}
              </button>
              <button
                type="button"
                onClick={() => setIsSignOutOpen(false)}
                className="h-11 flex-1 rounded-xl border border-[color:var(--theme-border)] text-sm font-bold text-foreground"
              >
                {i18n.language === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
