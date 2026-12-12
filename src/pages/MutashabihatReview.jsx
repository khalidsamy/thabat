import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, Sparkles, Eye, EyeOff, GitMerge, RotateCcw, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useTr } from '../i18n/tr';

// ── Mastery interval table (matches backend exactly) ──────────────────────
const MASTERY_LABELS    = ['Confusing', 'Uncertain', 'Shaky', 'Usually Good', 'Confident', 'Mastered'];

// ── All-done screen ───────────────────────────────────────────────────────
const AllDoneScreen = ({ reviewed }) => {
  const tr = useTr();
  return (
  <div dir="ltr" className="surface-dark bg-[color:var(--theme-background)] flex flex-col items-center justify-center px-4 text-center">
    <div className="max-w-md mx-auto">
      <div className="w-24 h-24 bg-teal-900/50 border-2 border-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-teal-950/50">
        <Sparkles className="h-12 w-12 text-[color:var(--theme-teal-ink)]" />
      </div>
      <h2 className="text-3xl font-extrabold text-foreground mb-2">أحسنت! 🌟</h2>
      <p className="text-[color:var(--theme-teal-ink)] text-lg font-bold mb-2">
        {tr('All Mutashabihat reviewed for today!', 'تمت مراجعة كل المتشابهات اليوم!')}
      </p>
      <p className="text-[color:var(--theme-text-muted)] mb-2">
        {tr('You reviewed', 'راجعت')} <strong className="text-foreground">{reviewed}</strong> {tr('groups, each session brings you closer to certainty.', 'مجموعة، وكل جلسة تقرّبك من اليقين.')}
      </p>
      <p className="text-sm text-[color:var(--theme-teal-ink)]/80 italic mb-8" dir="rtl">
        «وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ»
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          to="/dashboard/mutashabihat"
          className="flex items-center justify-center gap-2 px-6 py-3 bg-[color:var(--theme-surface-muted)] border border-[color:var(--theme-border)] text-foreground rounded-xl font-semibold hover:bg-[color:var(--theme-surface-muted)] transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          {tr('Back to Mutashabihat', 'العودة إلى المتشابهات')}
        </Link>
        <Link
          to="/dashboard"
          className="flex items-center justify-center gap-2 px-6 py-3 bg-[color:var(--theme-teal-fill)] text-white rounded-xl font-semibold hover:bg-teal-600 transition-all shadow-lg shadow-teal-900/20"
        >
          <BookOpen className="h-4 w-4" />
          {tr('Dashboard', 'اللوحة')}
        </Link>
      </div>
    </div>
  </div>
  );
};

// ── Nothing-due screen ────────────────────────────────────────────────────
const NothingDueScreen = () => {
  const tr = useTr();
  return (
  <div dir="ltr" className="surface-dark bg-[color:var(--theme-background)] flex flex-col items-center justify-center px-4 text-center">
    <div className="max-w-md mx-auto">
      <div className="w-24 h-24 bg-teal-900/40 border-2 border-teal-600 rounded-full flex items-center justify-center mx-auto mb-6">
        <GitMerge className="h-10 w-10 text-[color:var(--theme-teal-ink)]" />
      </div>
      <h2 className="text-2xl font-extrabold text-foreground mb-2">{tr('All caught up!', 'لا يوجد متأخرات!')}</h2>
      <p className="text-[color:var(--theme-text-muted)] mb-6">{tr('No Mutashabihat are due for review today. Come back tomorrow or log new groups.', 'لا توجد متشابهات مستحقة للمراجعة اليوم. عُد غدًا أو سجّل مجموعات جديدة.')}</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          to="/dashboard/mutashabihat"
          className="px-6 py-3 bg-[color:var(--theme-teal-fill)] text-white rounded-xl font-semibold shadow-md hover:shadow-lg transition-all shadow-teal-900/20"
        >
          {tr('Go to the Mutashabihat log', 'اذهب إلى سجل المتشابهات')}
        </Link>
        <Link
          to="/dashboard"
          className="px-6 py-3 bg-[color:var(--theme-surface-muted)] border border-[color:var(--theme-border)] text-foreground rounded-xl font-semibold hover:bg-[color:var(--theme-surface-muted)] transition-colors"
        >
          {tr('Dashboard', 'اللوحة')}
        </Link>
      </div>
    </div>
  </div>
  );
};

// ── Main Review Session ───────────────────────────────────────────────────
const MutashabihatReview = () => {
  const tr = useTr();
  const { showError } = useToast();

  const [queue, setQueue]               = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading]       = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewed, setReviewed]         = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [slideOut, setSlideOut]         = useState(false);
  const slideTimerRef = useRef(null);

  const fetchDue = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/mutashabihat/due');
      if (res.data.success) setQueue(res.data.mutashabihat);
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => { fetchDue(); }, [fetchDue]);
  useEffect(() => () => {
    if (slideTimerRef.current) {
      clearTimeout(slideTimerRef.current);
    }
  }, []);

  const handleReview = async (rating) => {
    const current = queue[currentIndex];
    if (!current || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await api.put(`/mutashabihat/${current._id}/review`, { rating });
      setReviewed((prev) => prev + 1);

      setSlideOut(true);
      if (slideTimerRef.current) {
        clearTimeout(slideTimerRef.current);
      }
      slideTimerRef.current = setTimeout(() => {
        setSlideOut(false);
        setHintRevealed(false);
        if (currentIndex + 1 >= queue.length) {
          setSessionComplete(true);
        } else {
          setCurrentIndex((prev) => prev + 1);
        }
        setIsSubmitting(false);
        slideTimerRef.current = null;
      }, 350);
    } catch (err) {
      showError(err.message);
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div dir="ltr" className="surface-dark bg-[color:var(--theme-background)] flex items-center justify-center">
        <Loader2 className="h-10 w-10 text-[color:var(--theme-teal-ink)] animate-spin" />
      </div>
    );
  }

  if (sessionComplete) return <AllDoneScreen reviewed={reviewed} />;
  if (queue.length === 0) return <NothingDueScreen />;

  const current = queue[currentIndex];
  const level   = current.srs.masteryLevel;

  return (
    <div dir="ltr" className="surface-dark bg-[color:var(--theme-background)] flex flex-col items-center justify-center px-4 py-10 overflow-hidden">
      
      {/* Background Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Progress bar */}
      <div className="w-full max-w-2xl mb-6 relative z-10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-foreground/50">
            Reviewing {currentIndex + 1} of {queue.length}
          </span>
          <span className="text-sm font-bold text-[color:var(--theme-teal-ink)]">
            Mastery: {MASTERY_LABELS[level]}
          </span>
        </div>
        <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-500 rounded-full transition-all duration-500"
            style={{ width: `${((currentIndex + 1) / queue.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Review Card */}
      <div
        className={`w-full max-w-2xl relative z-10 transition-all duration-350 ${
          slideOut ? 'opacity-0 scale-95 -translate-y-3' : 'opacity-100 scale-100 translate-y-0'
        }`}
      >
        <div className="bg-[color:var(--theme-surface-muted)] rounded-2xl shadow-2xl shadow-black/80 overflow-hidden border border-[color:var(--theme-border)] backdrop-blur-md">

          {/* Card header */}
          <div className="bg-teal-700 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <GitMerge className="h-5 w-5 text-teal-200" />
              <div>
                <p className="text-teal-100/70 text-sm font-black uppercase tracking-tighter">{tr('Mutashabih Group', 'مجموعة متشابهة')}</p>
                <p className="text-teal-50 font-extrabold text-lg">
                  {current.verses.length} Similar Verses
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-teal-50 text-[10px] font-black uppercase">Reviews: {current.srs.totalReviews}</p>
              <p className="text-teal-50 text-[10px] font-black uppercase">Level {level}/5</p>
            </div>
          </div>

          {/* Verses display */}
          <div className="px-6 pt-6 pb-4 border-b border-[color:var(--theme-border)]">
            <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mb-4">
              {tr('Can you distinguish these?', 'هل تستطيع التمييز بينها؟')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {current.verses.map((v, i) => (
                <div
                  key={i}
                  className="bg-[color:var(--theme-surface-muted)] rounded-2xl p-4 border border-[color:var(--theme-border)] transition-all hover:border-teal-500/20"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-[color:var(--theme-teal-ink)]">
                      {v.surahName}
                    </span>
                    <span className="text-[10px] font-black uppercase text-[color:var(--theme-text-muted)] bg-[color:var(--theme-surface-muted)] px-2 py-0.5 rounded-full border border-[color:var(--theme-border)]">
                      Ayah {v.ayahNumber}
                    </span>
                  </div>
                  {v.ayahText ? (
                    <p
                      className="text-lg font-quran font-bold text-foreground leading-loose text-right"
                      dir="rtl"
                    >
                      {v.ayahText}
                    </p>
                  ) : (
                    <p className="text-sm text-[color:var(--theme-text-muted)] italic text-center py-2">
                      {tr('Refer to your mushaf.', 'ارجع إلى مصحفك.')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Hint section — hidden until revealed */}
          <div className="px-6 py-4 border-b border-[color:var(--theme-border)]">
            <button
              type="button"
              onClick={() => setHintRevealed((prev) => !prev)}
              className="flex items-center gap-2 text-xs font-black text-[color:var(--theme-amber-ink)] uppercase tracking-widest hover:text-amber-300 transition-colors"
            >
              {hintRevealed ? (
                <><EyeOff className="h-4 w-4" /> {tr('Hide Hint', 'إخفاء التلميح')}</>
              ) : (
                <><Eye className="h-4 w-4" /> {tr('Reveal Hint', 'إظهار العلامة الذهنية')}</>
              )}
            </button>

            {hintRevealed && (
              <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
                {/* Global mnemonic */}
                {current.customMnemonic && (
                  <div className="flex items-start gap-3 bg-amber-950/20 rounded-xl px-4 py-3 border border-amber-800/30">
                    <Sparkles className="h-4 w-4 text-[color:var(--theme-amber-ink)] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black text-amber-500 uppercase mb-1">العلامة الذهنية</p>
                      <p className="text-sm text-amber-100/80">{current.customMnemonic}</p>
                    </div>
                  </div>
                )}

                {/* Per-verse distinction notes */}
                {current.verses.some((v) => v.distinctionNote) && (
                  <div className="space-y-2">
                    {current.verses.map((v, i) =>
                      v.distinctionNote ? (
                        <div
                          key={i}
                          className="bg-[color:var(--theme-surface-muted)] rounded-lg px-3 py-2 border border-[color:var(--theme-border)] text-sm"
                        >
                          <span className="font-bold text-[color:var(--theme-teal-ink)] me-2 text-xs uppercase tracking-tighter">
                            {v.surahName}:{v.ayahNumber} →
                          </span>
                          <span className="text-slate-300 italic">{v.distinctionNote}</span>
                        </div>
                      ) : null
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3-way action buttons */}
          <div className="px-6 py-6 grid grid-cols-3 gap-3">
            <button
              onClick={() => handleReview(-1)}
              disabled={isSubmitting}
              className="flex flex-col items-center justify-center gap-1.5 py-5 px-2 bg-rose-950/20 hover:bg-rose-950/30 border-2 border-rose-900 text-[color:var(--theme-rose-ink)] font-bold rounded-2xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.97] disabled:opacity-50"
            >
              <span className="text-2xl">🔴</span>
              <span className="text-[10px] uppercase font-black text-[color:var(--theme-rose-ink)] text-center leading-tight">
                Confused
              </span>
              <span className="text-[9px] text-[color:var(--theme-rose-ink)] font-bold uppercase" dir="rtl">أخطأت</span>
            </button>

            <button
              onClick={() => handleReview(0)}
              disabled={isSubmitting}
              className="flex flex-col items-center justify-center gap-1.5 py-5 px-2 bg-amber-950/20 hover:bg-amber-950/30 border-2 border-amber-900 text-[color:var(--theme-amber-ink)] font-bold rounded-2xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.97] disabled:opacity-50"
            >
              <span className="text-2xl">🟡</span>
              <span className="text-[10px] uppercase font-black text-[color:var(--theme-amber-ink)] text-center leading-tight">
                Unsure
              </span>
              <span className="text-[9px] text-[color:var(--theme-amber-ink)] font-bold uppercase" dir="rtl">متردد</span>
            </button>

            <button
              onClick={() => handleReview(1)}
              disabled={isSubmitting}
              className="flex flex-col items-center justify-center gap-1.5 py-5 px-2 bg-emerald-950/20 hover:bg-emerald-950/30 border-2 border-emerald-900 text-[color:var(--theme-accent)] font-bold rounded-2xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.97] disabled:opacity-50"
            >
              <span className="text-2xl">🟢</span>
              <span className="text-[10px] uppercase font-black text-[color:var(--theme-accent)] text-center leading-tight">
                Mastered
              </span>
              <span className="text-[9px] text-[color:var(--theme-accent)] font-bold uppercase" dir="rtl">أتقنت</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MutashabihatReview;
