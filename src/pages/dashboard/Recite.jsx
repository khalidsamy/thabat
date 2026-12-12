import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import { Mic, MicOff, Search, RotateCcw, Trophy, AlertCircle, Link2, ChevronRight, RefreshCw } from 'lucide-react';
import { useSmartRecitation } from '../../hooks/useSmartRecitation';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { fetchAyah, fetchSurahList, isAbortedRequest } from '../../services/quranApi';
import { useTr } from '../../i18n/tr';

const playErrorChime = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      void ctx.close().catch(() => undefined);
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Audio feedback is optional on unsupported browsers.
  }
};

const Waveform = () => (
  <div className="flex items-center justify-center gap-1 h-7">
    {[...Array(5)].map((_, i) => (
      <motion.div
        key={i}
        animate={{ height: [6, 26, 8, 20, 6] }}
        transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.11, ease: 'easeInOut' }}
        className="w-1 rounded-full bg-emerald-400"
      />
    ))}
  </div>
);

// ── Word chip with auto-scroll target ref ────────────────────────────────
const WordChip = ({ word, isNext, activeRef }) => {
  const tr = useTr();
  const colorMap = {
    correct: 'text-emerald-400',
    error:   'text-rose-400',
    pending: isNext ? 'text-zinc-200' : 'text-zinc-600',
  };
  return (
    <motion.span
      ref={isNext ? activeRef : null}
      layout
      animate={isNext ? { opacity: [0.5, 1, 0.5] } : {}}
      transition={isNext ? { duration: 1.8, repeat: Infinity } : {}}
      className={`font-quran text-3xl leading-loose transition-colors duration-300 ${colorMap[word.status]}`}
    >
      {word.text}
    </motion.span>
  );
};

const Recite = (props) => {
  const tr = useTr();
  const context = useOutletContext() || {};
  const { refreshData } = { ...context, ...props };
  const { showSuccess, showError } = useToast();

  const [surahs, setSurahs]             = useState([]);
  const [surahSearch, setSurahSearch]   = useState('');
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [ayahFrom, setAyahFrom]         = useState(1);
  const [ayahTo, setAyahTo]             = useState(5);
  const [targetVerses, setTargetVerses] = useState([]);
  const [previousVerses, setPreviousVerses] = useState([]); // Array of 5 verses for Al-Rabt
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const [isLoadingVerses, setIsLoadingVerses] = useState(false);
  const [sessionDone, setSessionDone]   = useState(false);

  // Auto-scroll ref: points to the currently active word DOM node
  const activeWordRef = useRef(null);
  const verseContainerRef = useRef(null);
  const surahRequestRef = useRef(null);
  const versesRequestRef = useRef(null);

  const handleError = useCallback((word) => {
    playErrorChime();
    showError(`خطأ عند: "${word}" — كرر الكلمة ${3} مرات للمتابعة`);
  }, [showError]);

  const {
    phase, words, masteryScore, errorWord,
    correctionReps, correctionRepsRequired,
    linkWord, recognitionError, isActive,
    startSession, stopSession, resetSession,
  } = useSmartRecitation({ targetVerses, previousVerseText: previousVerses[previousVerses.length - 1]?.text, onError: handleError });


  // Auto-scroll the active word into the center of the verse container
  useEffect(() => {
    if (!activeWordRef.current || !verseContainerRef.current) return;
    activeWordRef.current.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
      inline: 'center',
    });
  }, [words]); // runs whenever word statuses change

  useEffect(() => {
    const controller = new AbortController();
    surahRequestRef.current = controller;

    const loadSurahs = async () => {
      try {
        const data = await fetchSurahList({ signal: controller.signal });
        setSurahs(data);
      } catch (error) {
        if (!isAbortedRequest(error)) {
          showError(tr('Failed to load surah list', 'تعذّر تحميل قائمة السور'));
        }
      }
    };

    void loadSurahs();

    return () => {
      controller.abort();
      if (surahRequestRef.current === controller) {
        surahRequestRef.current = null;
      }
    };
  }, [showError]);

  useEffect(() => () => {
    surahRequestRef.current?.abort();
    versesRequestRef.current?.abort();
  }, []);

  const filteredSurahs = useMemo(() =>
    surahs.filter(s =>
      s.englishName.toLowerCase().includes(surahSearch.toLowerCase()) ||
      s.number.toString().includes(surahSearch)
    ), [surahs, surahSearch]);

  const loadVerses = useCallback(async () => {
    if (ayahTo < ayahFrom) {
      showError(tr('Ending ayah must be after the starting ayah.', 'يجب أن تكون آية النهاية بعد آية البداية.'));
      return;
    }

    versesRequestRef.current?.abort();
    const controller = new AbortController();
    versesRequestRef.current = controller;
    setIsLoadingVerses(true);
    try {
      const fetchedAyahs = await Promise.all(
        Array.from({ length: ayahTo - ayahFrom + 1 }, (_, index) =>
          fetchAyah(selectedSurah, ayahFrom + index, 'quran-uthmani', { signal: controller.signal }),
        ),
      );

      const fetched = fetchedAyahs.map((ayah) => ({
        numberInSurah: ayah.numberInSurah,
        text: ayah.text,
        surah: ayah.surah,
      }));

      if (ayahFrom > 1) {
        const startPrev = Math.max(1, ayahFrom - 5);
        const prevAyahs = await Promise.all(
          Array.from({ length: ayahFrom - startPrev }, (_, i) => 
            fetchAyah(selectedSurah, startPrev + i, 'quran-uthmani', { signal: controller.signal })
          )
        );
        setPreviousVerses(prevAyahs.map(a => ({ text: a.text, numberInSurah: a.numberInSurah })));
        setIsReviewOpen(true); // Open Linking Review automatically
      } else {
        setPreviousVerses([]);
      }
      setTargetVerses(fetched);
      resetSession();
      setSessionDone(false);

    } catch (error) {
      if (!isAbortedRequest(error)) {
        showError(tr('Failed to fetch verses', 'تعذّر جلب الآيات'));
      }
    } finally {
      if (versesRequestRef.current === controller) {
        versesRequestRef.current = null;
      }
      setIsLoadingVerses(false);
    }
  }, [ayahFrom, ayahTo, resetSession, selectedSurah, showError]);

  const handleEndSession = async () => {
    stopSession();
    const surahData = surahs.find(s => s.number === selectedSurah);
    const surahName = surahData?.name || surahData?.englishName || '';
    try {
      await Promise.all([
        api.post('/progress/mastery', { score: masteryScore, surah: surahName }),
        api.post('/progress/update', { pages: Math.max(1, Math.ceil(targetVerses.length / 2)) }),
      ]);

      const errorWords = [...new Set(words.filter(w => w.status === 'error').map(w => w.text))];
      await Promise.allSettled(errorWords.map((word) => api.post('/errors', {
          location: { surahNumber: selectedSurah, surahName, ayahNumber: ayahFrom },
          errorType: 'wrong_word',
          note: `"${word}" — ${masteryScore}% دقة`,
          ayahText: targetVerses[0]?.text,
        })));

      showSuccess('تم تسجيل الجلسة بنجاح');
      setSessionDone(true);
      void refreshData?.();
    } catch {
      showError(tr('Failed to save session', 'تعذّر حفظ الجلسة'));
    }
  };

  const nextWordIndex = words.findIndex(w => w.status === 'pending');

  // ── Session summary ─────────────────────────────────────────────────────
  if (sessionDone) {
    const errCount = words.filter(w => w.status === 'error').length;
    return (
      <div className="min-h-screen flex items-center justify-center px-4 pb-32">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-card/50 border border-[color:var(--theme-border)] rounded-3xl p-10 text-center shadow-2xl"
        >
          <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Trophy className="h-10 w-10 text-emerald-400" />
          </div>
          <h2 className="text-4xl font-black text-foreground mb-2">اللهم بارك!</h2>
          <p className="text-zinc-500 mb-8 text-sm">تم تسجيل الجلسة في سجل التقدم</p>
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-[color:var(--theme-surface-muted)] rounded-2xl p-5 border border-[color:var(--theme-border)]">
              <p className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">الإتقان</p>
              <p className="text-4xl font-black text-emerald-400">{masteryScore}%</p>
            </div>
            <div className="bg-[color:var(--theme-surface-muted)] rounded-2xl p-5 border border-[color:var(--theme-border)]">
              <p className="text-[10px] font-black text-rose-500/40 uppercase tracking-widest mb-1">أخطاء</p>
              <p className="text-4xl font-black text-rose-400">{errCount}</p>
            </div>
          </div>
          <button
            onClick={() => { setSessionDone(false); resetSession(); }}
            className="w-full h-13 bg-[color:var(--theme-accent-fill)] hover:bg-[color:var(--theme-accent-fill-hover)] text-white rounded-2xl font-black flex items-center justify-center gap-2 transition-all active:scale-95 py-4"
          >
            <RotateCcw className="h-5 w-5" /> جلسة جديدة
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="pb-40">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">

        {/* ── Selector panel ─────────────────────────────────────────── */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-card/40 border border-[color:var(--theme-border)] rounded-3xl p-6 shadow-xl">
            <h3 className="text-sm font-black text-foreground uppercase tracking-widest mb-5 flex items-center gap-2">
              <Search className="h-4 w-4 text-emerald-400" /> النطاق المستهدف
            </h3>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type="text" placeholder="ابحث عن السورة..." value={surahSearch}
                  onChange={e => setSurahSearch(e.target.value)}
                  className="w-full h-11 bg-[color:var(--theme-surface-muted)] border border-[color:var(--theme-border)] rounded-xl ps-10 pe-3 text-sm text-foreground focus:ring-2 focus:ring-emerald-500/40 outline-none"
                  dir="rtl"
                />
              </div>
              <select
                aria-label={tr('Select Surah', 'اختر سورة')}
                value={selectedSurah} onChange={e => setSelectedSurah(parseInt(e.target.value))}
                className="w-full h-12 bg-[color:var(--theme-surface-muted)] border border-[color:var(--theme-border)] rounded-xl px-3 font-bold text-foreground focus:ring-2 focus:ring-emerald-500/40 outline-none"
              >
                {filteredSurahs.map(s => (
                  <option key={s.number} value={s.number}>{s.number}. {s.englishName}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                {[['من آية', ayahFrom, setAyahFrom], ['إلى آية', ayahTo, setAyahTo]].map(([label, val, setter]) => (
                  <div key={label}>
                    <label htmlFor="recite-11823" className="text-[10px] font-black text-emerald-500/50 uppercase tracking-widest px-1 block mb-1">{label}</label>
                    <input id="recite-11823"
                      type="number" min="1" value={val}
                      onChange={e => setter(parseInt(e.target.value) || 1)}
                      className="w-full h-11 bg-[color:var(--theme-surface-muted)] border border-[color:var(--theme-border)] rounded-xl px-3 font-bold text-foreground focus:ring-2 focus:ring-emerald-500/40 outline-none text-center"
                    />
                  </div>
                ))}
              </div>
              <button
                onClick={loadVerses} disabled={isLoadingVerses}
                className="w-full h-12 bg-[color:var(--theme-accent-fill)] hover:bg-[color:var(--theme-accent-fill-hover)] disabled:opacity-50 text-white rounded-2xl font-black flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                {isLoadingVerses
                  ? <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><span>تحميل الآيات</span><ChevronRight className="h-4 w-4" /></>}
              </button>
            </div>
          </div>

          {/* Mastery score card */}
          <div className="bg-[color:var(--theme-surface-muted)]/80 border border-[color:var(--theme-border)] rounded-3xl p-6">
            <p className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">دقة التلاوة</p>
            <p className="text-5xl font-black text-emerald-400 mb-3">{masteryScore}%</p>
            <div className="h-2 bg-black/30 rounded-full overflow-hidden">
              <motion.div
                animate={{ width: `${masteryScore}%` }}
                transition={{ duration: 0.4 }}
                className="h-full bg-emerald-500 rounded-full"
              />
            </div>
          </div>
        </div>

        {/* ── Recitation engine ──────────────────────────────────────── */}
        <div className="lg:col-span-8">
          <div className="bg-card/40 border border-[color:var(--theme-border)] rounded-3xl p-6 lg:p-10 min-h-[600px] flex flex-col gap-5">

            {/* الربط banner */}
            <AnimatePresence>
              {phase === 'linking' && linkWord && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex items-center gap-3 bg-amber-950/40 border border-amber-500/30 rounded-2xl px-5 py-4"
                >
                  <Link2 className="h-5 w-5 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-[10px] font-black text-amber-400/60 uppercase tracking-widest">الربط — ابدأ بقول</p>
                    <p className="text-2xl font-quran text-amber-200 mt-0.5">{linkWord}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Correction drill banner */}
            <AnimatePresence>
              {phase === 'correction' && errorWord && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="bg-rose-950/40 border border-rose-500/30 rounded-2xl px-5 py-5"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-rose-400/60 uppercase tracking-widest">التصحيح — كرر هذه الكلمة</p>
                      <p className="text-2xl font-quran text-rose-200 mt-0.5">{errorWord.text}</p>
                    </div>
                  </div>
                  {/* 3-rep progress dots */}
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-rose-400/50 uppercase tracking-widest">
                      التكرار {correctionReps}/{correctionRepsRequired}
                    </span>
                    <div className="flex gap-2">
                      {Array.from({ length: correctionRepsRequired }).map((_, i) => (
                        <motion.div
                          key={i}
                          animate={i < correctionReps ? { scale: [1, 1.3, 1] } : {}}
                          className={`w-3 h-3 rounded-full transition-colors ${
                            i < correctionReps ? 'bg-emerald-500' : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <Waveform />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Verse word display — scrollable container */}
            <div
              ref={verseContainerRef}
              className="flex-1 min-h-[280px] max-h-[380px] bg-[color:var(--theme-surface-muted)]/40 border border-[color:var(--theme-border)] rounded-2xl p-6 lg:p-8 overflow-y-auto flex flex-wrap content-center justify-center gap-x-4 gap-y-2 scroll-smooth"
              dir="rtl"
            >
              {targetVerses.length > 0 ? (
                words.map((word, i) => (
                  <WordChip
                    key={i}
                    word={word}
                    isNext={i === nextWordIndex && (phase === 'reciting' || phase === 'idle')}
                    activeRef={activeWordRef}
                  />
                ))
              ) : (
                <p className="text-zinc-600 font-bold text-sm">{tr('Load a verse range to begin', 'حمّل نطاق آيات للبدء')}</p>
              )}
            </div>

            {/* Waveform (reciting phase) */}
            <AnimatePresence>
              {phase === 'reciting' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex justify-center">
                  <Waveform />
                </motion.div>
              )}
            </AnimatePresence>

            {recognitionError && (
              <p className="text-xs text-rose-400 text-center font-bold">{recognitionError}</p>
            )}

            {/* Main mic button — hidden during correction drill */}
            {phase !== 'correction' && (
              <div className="flex flex-col items-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={isActive ? stopSession : startSession}
                  disabled={targetVerses.length === 0}
                  className={`w-28 h-28 rounded-full flex flex-col items-center justify-center text-white shadow-2xl transition-all duration-500 relative ring-[10px] disabled:opacity-40 ${
                    isActive
                      ? 'bg-rose-500 shadow-rose-500/30 ring-rose-500/10'
                      : 'bg-emerald-500 shadow-emerald-500/30 ring-emerald-500/10'
                  }`}
                >
                  <AnimatePresence mode="wait">
                    {isActive
                      ? <motion.div key="stop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center"><MicOff className="h-9 w-9 mb-1" /><span className="text-[9px] font-black uppercase tracking-widest">إيقاف</span></motion.div>
                      : <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center"><Mic className="h-9 w-9 mb-1" /><span className="text-[9px] font-black uppercase tracking-widest">ابدأ</span></motion.div>
                    }
                  </AnimatePresence>
                </motion.button>
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">
                  {phase === 'idle'    && 'اضغط للبدء'}
                  {phase === 'linking' && 'الربط — قل الكلمة الأخيرة من الآية السابقة'}
                  {phase === 'reciting'&& 'استمر بالتلاوة'}
                  {phase === 'complete'&& '✓ اكتملت التلاوة'}
                </p>
              </div>
            )}

            {/* End session CTA */}
            <AnimatePresence>
              {masteryScore > 0 && !isActive && phase !== 'correction' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex justify-center">
                  <button
                    onClick={handleEndSession}
                    className="px-8 py-4 bg-white text-zinc-950 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl hover:bg-slate-100 active:scale-95 transition-all flex items-center gap-3"
                  >
                    <Trophy className="h-5 w-5 text-emerald-500" />
                    إنهاء وتسجيل الجلسة
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Al-Rabt Review Modal (Overlay) */}
            <AnimatePresence>
                {isReviewOpen && previousVerses.length > 0 && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
                            className="max-w-2xl w-full bg-[color:var(--theme-surface-muted)] border border-amber-500/20 rounded-2xl p-8 lg:p-12 shadow-2xl overflow-hidden relative"
                        >
                            {/* Decorative Background */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-[80px] rounded-full -mr-32 -mt-32" />

                            <div className="relative text-center mb-8">
                                <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
                                    <Link2 className="h-8 w-8 text-amber-500" />
                                </div>
                                <h3 className="text-3xl font-black text-foreground">{tr('Quick Review', 'الربط (مراجعة سريعة)')}</h3>
                                <p className="text-sm font-bold text-amber-500/60 uppercase tracking-widest mt-2">
                                    {tr('Link the old with the new, review the previous 5 ayahs', 'اربط القديم بالجديد، راجع الآيات الخمس السابقة')}
                                </p>
                            </div>

                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-4 scrollbar-hide py-4" dir="rtl">
                                {previousVerses.map(v => (
                                    <div key={v.numberInSurah} className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-[color:var(--theme-border)] hover:border-amber-500/20 transition-colors">
                                        <span className="shrink-0 w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center text-xs font-black border border-amber-500/20">
                                            {v.numberInSurah}
                                        </span>
                                        <p className="font-quran text-xl text-foreground leading-relaxed">
                                            {v.text}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-10">
                                <button 
                                    onClick={() => setIsReviewOpen(false)}
                                    className="w-full py-5 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-3"
                                >
                                    <span>أتممت المراجعة، ابدأ الحفظ</span>
                                    <ChevronRight className="h-5 w-5 rotate-180" />
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Reset */}
            {phase !== 'idle' && (

              <div className="flex justify-center">
                <button onClick={resetSession} className="flex items-center gap-2 text-xs text-zinc-600 hover:text-zinc-400 transition-colors font-bold uppercase tracking-widest">
                  <RefreshCw className="h-3 w-3" /> إعادة التحميل
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Recite;
