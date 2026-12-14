import { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Loader2 } from 'lucide-react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { QURAN_VERSES } from '../utils/verses';
import { getUserRank } from '../utils/rankManager';
import confetti from 'canvas-confetti';
import MindMapModal from '../components/MindMapModal';

import Home from './dashboard/Home';
import { getDailyQueue, isReciteLocked } from '../utils/RevisionEngine';
import notificationService from '../services/notificationService';
import { useTr } from '../i18n/tr';

const Dashboard = () => {
  const tr = useTr();
  const { t, i18n } = useTranslation();
  const { user: authUser } = useContext(AuthContext);
  const { showSuccess, showError } = useToast();
  const location = useLocation();

  const [progress, setProgress] = useState(null);
  const [user, setUser] = useState(authUser || {});
  const [isLoading, setIsLoading] = useState(true);
  const [dailyVerse, setDailyVerse] = useState(null);
  const [isMindMapOpen, setIsMindMapOpen] = useState(false);
  // The reminder engine asks this whether today's portion is already logged, so
  // a reminder never nags someone who has finished. A ref keeps the getter
  // stable while progress refreshes underneath it.
  const progressRef = useRef(null);
  const [pagesInput, setPagesInput] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isTogglingSunnah, setIsTogglingSunnah] = useState(false);
  const [reciteLocked, setReciteLocked] = useState(false);
  const [revisionQueue, setRevisionQueue] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  // True once the profile request has actually answered. Without it a failed or
  // slow profile fetch makes a finished account look unfinished, and Home shows
  // the onboarding wizard to someone who already completed it.
  const [profileLoaded, setProfileLoaded] = useState(false);
  // The backend sleeps on the free tier, so a first load can sit here for a
  // while. After eight seconds say why, and after twenty-five offer a way out
  // instead of leaving the user watching a spinner.
  const [loadStage, setLoadStage] = useState(0);

  useEffect(() => {
    if (authUser) setUser(authUser);
  }, [authUser]);

  const fetchProgress = useCallback(async () => {
    const res = await api.get('/progress');
    if (res.data.success) setProgress(res.data.progress);
  }, []);

  const loadInitialData = useCallback(async () => {
  setIsLoading(true);
  try {
    // Using individual catch blocks for higher compatibility and specific error tracking
    const [progressResult, userResult] = await Promise.all([
      api.get('/progress')
        .then(res => ({ status: 'fulfilled', value: res }))
        .catch(err => {
          console.error('API Error (Progress):', err);
          return { status: 'rejected', reason: err };
        }),
      api.get('/user/profile')
        .then(res => ({ status: 'fulfilled', value: res }))
        .catch(err => {
          console.error('API Error (User):', err);
          return { status: 'rejected', reason: err };
        })
    ]);
 
    // Progress — fall back to an empty defaults object so the UI never crashes
    if (progressResult.status === 'fulfilled' && progressResult.value.data.success) {
      setProgress(progressResult.value.data.progress);
    } else {
      setProgress({
        currentPage: 1,
        totalMemorized: 0,
        dailyTarget: 1,
        streak: 0,
        longestStreak: 0,
        doneToday: 0,
        sunnahCompletedToday: false,
        masteryPercent: 0,
        history: [],
      });
      if (progressResult.status === 'rejected') {
        console.error('Progress fetch failed:', progressResult.reason?.message);
      }
    }
 
    // User profile — fall back to the cached AuthContext value
    if (userResult.status === 'fulfilled' && userResult.value.data.success) {
      const userData = userResult.value.data.data || userResult.value.data.user;
      if (userData) {
        setUser({ ...authUser, ...userData });
        setProfileLoaded(true);
      }
    } else {
      if (authUser) setUser(authUser);
      if (userResult.status === 'rejected') {
        console.error('Profile fetch failed:', userResult.reason?.message);
      }
    }

    // Revision Gatekeeper Logic
    if (progressResult.status === 'fulfilled' && progressResult.value?.data?.success) {
      const prog = progressResult.value.data.progress;
      
      // Safety check for RevisionEngine functions
      try {
        const locked = typeof isReciteLocked === 'function' ? isReciteLocked(prog) : false;
        setReciteLocked(locked);
        
        if (typeof getDailyQueue === 'function') {
          const queue = await getDailyQueue(prog);
          setRevisionQueue(queue);
        }
      } catch (revErr) {
        console.warn('RevisionEngine calculation failure:', revErr);
      }

      // The reminder engine reads this to stay quiet once the day is done.
      progressRef.current = prog;
    }
 
    if (QURAN_VERSES && Array.isArray(QURAN_VERSES) && QURAN_VERSES.length > 0) {
      const randomVerse = QURAN_VERSES[Math.floor(Math.random() * QURAN_VERSES.length)];
      setDailyVerse(randomVerse);
    }
 
  } catch (err) {
    console.error('loadInitialData unexpected error detail:', {
      message: err?.message,
      stack: err?.stack,
      error: err
    });
    if (authUser) setUser(authUser);
  } finally {
    setIsLoading(false);
  }
// The fetch no longer depends on the language: the reminder engine reads the
// language itself when it fires, and nothing else here is language-specific.
}, [authUser]);

  useEffect(() => { loadInitialData(); }, [loadInitialData]);

  // Reminders run for the whole signed-in shell, not just the home screen, and
  // they stay off until the person turns them on in Settings.
  useEffect(() => {
    notificationService.start({
      isDoneToday: () => {
        const prog = progressRef.current;
        // Not loaded yet is not "not done": an unknown answer makes the engine
        // wait for the next tick instead of nagging someone who already logged.
        if (!prog) return undefined;
        if (prog.revisionCompletedToday) return true;
        const target = Math.max(1, Number(prog.dailyTarget) || 1);
        return Number(prog.doneToday) >= target;
      },
    });
    return () => notificationService.stop();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setLoadStage(0);
      return undefined;
    }
    const wakeHint = setTimeout(() => setLoadStage(1), 8000);
    const escape = setTimeout(() => setLoadStage(2), 25000);
    return () => {
      clearTimeout(wakeHint);
      clearTimeout(escape);
    };
  }, [isLoading]);

  const fireConfetti = useCallback(() => {
    const end = Date.now() + 1500;
    const colors = ['#10B981', '#F59E0B', '#FFFFFF'];
    (function frame() {
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    }());
  }, []);

  const handleUpdateSubmit = useCallback(async (e) => {
    if (e) e.preventDefault();
    const pages = Number(pagesInput);
    if (!pagesInput || isNaN(pages) || pages <= 0) {
      showError(t('dashboard.invalid_input'));
      return;
    }
    setIsUpdating(true);
    try {
      const res = await api.post('/progress/update', { pages });
      if (res.data.success) {
        setPagesInput('');
        showSuccess(t('dashboard.success_update', { count: pages }));
        fireConfetti();
        await fetchProgress();
        setRefreshKey((p) => p + 1);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsUpdating(false);
    }
  }, [pagesInput, showError, showSuccess, t, fireConfetti, fetchProgress]);

  const handleSunnahToggle = useCallback(async () => {
    setIsTogglingSunnah(true);
    try {
      const res = await api.put('/progress/toggle-sunnah');
      if (res.data.success) {
        if (res.data.sunnahCompletedToday) showSuccess('ما شاء الله! تقبل الله منك.');
        await fetchProgress();
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsTogglingSunnah(false);
    }
  }, [showSuccess, showError, fetchProgress]);

  const handleVoiceComplete = useCallback(async (score, surah) => {
    await api.post('/progress/mastery', { score, surah }).catch(() => {});
    if (score > 90) showSuccess(t('voice.perfect_match') || 'Perfect recitation! Recorded.');
  }, [showSuccess, t]);

  const shareProgress = useCallback(async () => {
    const rank = getUserRank(progress?.totalMemorized || 0);
    const text = i18n.language === 'ar'
      ? `الحمد لله! حققت لقب "${t(`ranks.${rank.id}`)}" في تطبيق ثبات. استمراريتي: ${progress?.streak || 0} أيام. 📖✨`
      : `Alhamdulillah! I achieved "${t(`ranks.${rank.id}`)}" in Thabat. Streak: ${progress?.streak || 0} days. 📖✨`;

    if (navigator.share) {
      await navigator.share({ title: 'Thabat', text, url: window.location.origin }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(text).then(
        () => showSuccess(t('dashboard.copy_success')),
        () => showError(tr('Could not copy', 'تعذّر النسخ'))
      );
    }
  }, [progress, i18n.language, t, showSuccess, showError]);

  // Memoized to prevent unnecessary re-renders in child pages during voice recognition.
  // Without this, every Dashboard state change (e.g. isUpdating) would re-render
  // ReciteTab and interrupt the SpeechRecognition stream.
  const sharedProps = useMemo(() => ({
    progress,
    user,
    dailyVerse,
    refreshKey,
    pagesInput,
    setPagesInput,
    handleUpdateSubmit,
    isUpdating,
    handleSunnahToggle,
    isTogglingSunnah,
    handleVoiceComplete,
    refreshData: loadInitialData,
    onVisualize: () => setIsMindMapOpen(true),
    shareProgress,
    reciteLocked,
    revisionQueue,
    profileLoaded,
    itemVariants: {
      hidden: { opacity: 0, y: 20 },
      visible: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -20 },
    },
  }), [
    progress, user, dailyVerse, refreshKey, pagesInput,
    handleUpdateSubmit, isUpdating, handleSunnahToggle, isTogglingSunnah,
    handleVoiceComplete, loadInitialData, shareProgress, reciteLocked, revisionQueue, profileLoaded
  ]);

  const isDashboardRoot = location.pathname === '/dashboard' || location.pathname === '/dashboard/';

  if (isLoading) {
    // The shell paints immediately and the cards fill in. A full-screen spinner
    // here meant the app looked frozen for as long as the first fetch took.
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-[color:var(--theme-surface-muted)]" />
            <div className="space-y-2">
              <div className="h-3 w-32 animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
              <div className="h-2.5 w-24 animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
            </div>
          </div>
          <div className="h-8 w-14 animate-pulse rounded-lg bg-[color:var(--theme-surface-muted)]" />
        </div>

        <div className="glass-card space-y-3 rounded-2xl p-5">
          <div className="h-3 w-24 animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
          <div className="h-7 w-48 animate-pulse rounded-xl bg-[color:var(--theme-surface-muted)]" />
          <div className="h-2.5 w-full animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
          <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
        </div>

        <div className="glass-card min-h-[220px] rounded-2xl p-5">
          <div className="h-3 w-28 animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
          <div className="mt-4 grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded-full bg-[color:var(--theme-surface-muted)]" />
            ))}
          </div>
        </div>

        <p className="text-center text-xs font-bold text-[color:var(--theme-text-muted)]">
          {(typeof t === 'function' ? t('dashboard.syncing') : null) || 'جارٍ مزامنة بياناتك...'}
        </p>
        {loadStage >= 2 && (
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => loadInitialData()}
              className="rounded-xl bg-[color:var(--theme-accent)] px-4 py-2 text-sm font-black text-white"
            >
              {(typeof t === 'function' ? t('dashboard.retry') : null) || 'إعادة المحاولة'}
            </button>
            <a href="/login" className="text-sm font-bold text-[color:var(--theme-text-muted)] underline">
              {(typeof t === 'function' ? t('dashboard.signin_again') : null) || 'تسجيل الدخول من جديد'}
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full" style={{ isolation: 'isolate' }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={sharedProps.itemVariants}
          transition={{ duration: 0.25 }}
          className="w-full h-full"
        >
          {isDashboardRoot ? <Home {...sharedProps} /> : <Outlet context={sharedProps} />}
        </motion.div>
      </AnimatePresence>

      <MindMapModal isOpen={isMindMapOpen} onClose={() => setIsMindMapOpen(false)} pageNumber={progress?.currentPage} />
    </div>
  );
};

export default Dashboard;
