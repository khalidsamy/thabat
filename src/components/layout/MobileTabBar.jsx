import { useContext, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Home, Mic, Headphones, TrendingUp, MoreHorizontal, X,
  BookOpen, BookMarked, GitMerge, MessageCircle, UserCircle, Settings,
  LogOut, Sparkles, Globe, Info, Lightbulb,
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useTr } from '../../i18n/tr';

/**
 * The single navigation surface on a phone.
 *
 * Before this bar existed the phone had a hamburger drawer, a floating "+" menu,
 * a floating assistant button and a floating heart, all stacked over the page.
 * Four ways to leave a screen and three of them covered the content.
 *
 * Now: four destinations plus "More", docked at the bottom, always in the same
 * place, and nothing floats over the page.
 */
const PRIMARY = [
  { path: '/dashboard', icon: Home, key: 'nav.home', fallback: 'الرئيسية', exact: true },
  { path: '/dashboard/recite', icon: Mic, key: 'nav.recite', fallback: 'تسميع' },
  { path: '/dashboard/listen', icon: Headphones, key: null, fallback: 'الاستماع', fallbackEn: 'Listen' },
  { path: '/dashboard/progress', icon: TrendingUp, key: 'nav.progress', fallback: 'التقدم' },
];

const SECONDARY = [
  { path: '/suggest', icon: Lightbulb, key: 'nav.suggestions', fallback: 'اقتراح' },
  { path: '/dashboard/review-session', icon: BookOpen, key: 'nav.review_sessions', fallback: 'جلسة المراجعة' },
  { path: '/dashboard/errors', icon: BookMarked, key: 'nav.errors', fallback: 'الأخطاء' },
  { path: '/dashboard/mutashabihat', icon: GitMerge, key: 'nav.mutashabihat', fallback: 'المتشابهات' },
  { path: '/dashboard/community', icon: MessageCircle, key: 'nav.community', fallback: 'المجتمع' },
  { path: '/dashboard/profile', icon: UserCircle, key: 'nav.profile', fallback: 'الملف الشخصي' },
  { path: '/dashboard/settings', icon: Settings, key: 'nav.settings', fallback: 'الإعدادات' },
  { path: '/about', icon: Info, key: null, fallback: 'عن ثبات', fallbackEn: 'About Thabat' },
];

const MobileTabBar = () => {
  const { t, i18n } = useTranslation();
  const tr = useTr();
  const { logout } = useContext(AuthContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const isArabic = i18n.language === 'ar';

  useEffect(() => {
    if (!isMoreOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setIsMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMoreOpen]);

  const label = (item) =>
    item.key ? t(item.key) : (isArabic ? item.fallback : item.fallbackEn || item.fallback);

  const isPrimaryActive = (item) =>
    item.exact ? pathname === item.path : pathname.startsWith(item.path);

  const openAssistant = () => {
    setIsMoreOpen(false);
    window.dispatchEvent(new CustomEvent('thabat:open-assistant'));
  };

  const handleLogout = () => {
    setIsMoreOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      <AnimatePresence>
        {isMoreOpen && (
          <>
            <motion.button
              type="button"
              aria-label={tr('Close menu', 'إغلاق القائمة')}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMoreOpen(false)}
              className="fixed inset-0 z-[calc(var(--z-tabbar)-1)] md:hidden"
              style={{ background: 'var(--theme-backdrop)' }}
            />
            <motion.div
              role="dialog"
              aria-label={tr('More', 'المزيد')}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-x-0 bottom-0 z-[var(--z-tabbar)] rounded-t-2xl border-t border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] pb-[calc(env(safe-area-inset-bottom)+0.5rem)] md:hidden"
            >
              <div className="flex items-center justify-between px-4 pb-2 pt-3">
                <span className="text-sm font-bold text-foreground">{tr('More', 'المزيد')}</span>
                <button
                  type="button"
                  onClick={() => setIsMoreOpen(false)}
                  aria-label={tr('Close', 'إغلاق')}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 px-2 pb-1">
                {SECONDARY.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMoreOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[3rem] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold ${
                        isActive
                          ? 'bg-[color:var(--theme-accent-soft)] text-[color:var(--theme-accent)]'
                          : 'text-foreground hover:bg-[color:var(--theme-surface-muted)]'
                      }`
                    }
                  >
                    <item.icon className="h-[1.15rem] w-[1.15rem] shrink-0" />
                    <span className="truncate">{label(item)}</span>
                  </NavLink>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-2 gap-1 border-t border-[color:var(--theme-border)] px-2 pt-2">
                <button
                  type="button"
                  onClick={openAssistant}
                  className="flex min-h-[3rem] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-[color:var(--theme-surface-muted)]"
                >
                  <Sparkles className="h-[1.15rem] w-[1.15rem] shrink-0 text-[color:var(--theme-accent)]" />
                  <span className="truncate">{tr('Assistant', 'المساعد')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => i18n.changeLanguage(isArabic ? 'en' : 'ar')}
                  className="flex min-h-[3rem] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-[color:var(--theme-surface-muted)]"
                >
                  <Globe className="h-[1.15rem] w-[1.15rem] shrink-0 text-[color:var(--theme-text-muted)]" />
                  <span className="truncate">{isArabic ? 'English' : 'العربية'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="col-span-2 flex min-h-[3rem] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-rose-600 hover:bg-rose-500/10"
                >
                  <LogOut className="h-[1.15rem] w-[1.15rem] shrink-0 rtl:rotate-180" />
                  <span>{t('navbar.logout')}</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <nav
        aria-label={tr('Main navigation', 'التنقل الرئيسي')}
        className="fixed inset-x-0 bottom-0 z-[var(--z-tabbar)] border-t border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-6">
          {PRIMARY.map((item) => {
            const active = isPrimaryActive(item);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.exact}
                aria-current={active ? 'page' : undefined}
                className={`flex h-[var(--tabbar-height)] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${
                  active ? 'text-[color:var(--theme-accent)]' : 'text-[color:var(--theme-text-muted)]'
                }`}
              >
                <item.icon className={`h-[1.35rem] w-[1.35rem] ${active ? '' : 'opacity-90'}`} strokeWidth={active ? 2.4 : 1.9} />
                <span className="truncate px-0.5">{label(item)}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('thabat:assistant-open'))}
            aria-label={tr('Assistant', 'المساعد')}
            className="flex h-[var(--tabbar-height)] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold text-[color:var(--theme-text-muted)]"
          >
            <Sparkles className="h-[1.35rem] w-[1.35rem]" strokeWidth={1.9} />
            <span className="truncate px-0.5">{tr('Assistant', 'المساعد')}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            aria-expanded={isMoreOpen}
            className={`flex h-[var(--tabbar-height)] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${
              isMoreOpen ? 'text-[color:var(--theme-accent)]' : 'text-[color:var(--theme-text-muted)]'
            }`}
          >
            <MoreHorizontal className="h-[1.35rem] w-[1.35rem]" strokeWidth={1.9} />
            <span className="truncate px-0.5">{tr('More', 'المزيد')}</span>
          </button>
        </div>
      </nav>
    </>
  );
};

export default MobileTabBar;
