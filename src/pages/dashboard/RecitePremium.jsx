import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Link2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trophy,
  Sparkles
} from 'lucide-react';
import { useVoiceCorrection } from '../../hooks/useVoiceCorrection';
import { useRecitationCheck } from '../../hooks/useRecitationCheck';
import VoiceChecker from '../../components/VoiceChecker';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { recordConsolidationResult } from '../../services/consolidations';
import { fetchAyah, fetchPage, fetchSurahList, isAbortedRequest } from '../../services/quranApi';
import { saveSession, sessionOwnerKey } from '../../utils/sessionRecord';
import { buildSheikhReport } from '../../utils/sheikhReport';
import SheikhReportSheet from '../../components/SheikhReportSheet';
import { useTr } from '../../i18n/tr';

/**
 * Premium Recitation Experience (Stealth Mode).
 * Manages surah selection, ayah range fetching, and Rabt (Linking) protocol.
 * Integrates real-time AI voice correction with a high-stakes, pure-memory HUD.
 */
const RecitePremium = (props) => {
  const tr = useTr();
  // --- CONTEXT & HOOKS ---
  const context = useOutletContext() || {};
  const { refreshData, isReciteLocked, user } = { ...context, ...props };
  const { i18n } = useTranslation();
  const { showError, showSuccess } = useToast();
  const isArabic = i18n.language === 'ar';

  // --- STATE ---
  const [surahs, setSurahs] = useState([]);
  const [surahSearch, setSurahSearch] = useState('');
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [ayahFrom, setAyahFrom] = useState(1);
  const [ayahTo, setAyahTo] = useState(5);
  const [targetVerses, setTargetVerses] = useState([]);
  const [previousVerses, setPreviousVerses] = useState([]); 
  const [isLinkingReviewOpen, setIsLinkingReviewOpen] = useState(false);
  const [isLoadingVerses, setIsLoadingVerses] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [showSelectorOnMobile, setShowSelectorOnMobile] = useState(true);
  const [reportText, setReportText] = useState('');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const prefillRef = useRef(false);
  // The tier the session was opened from: the wird card passes it, a ladder
  // check is sabqi by definition, and anything else is a new lesson.
  const sessionTier = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tier') || (params.get('consolidate') ? 'sabqi' : 'sabaq');
  }, []);

  const surahRequestRef = useRef(null);
  const versesRequestRef = useRef(null);

  // The server engine is the real check. The browser engine stays as an
  // explicit fallback for when the server cannot be reached, and the screen
  // says so rather than pretending the weaker check is the same thing.
  const [engine, setEngine] = useState('server');
  const browserEngine = useVoiceCorrection(targetVerses);
  const check = useRecitationCheck({ surah: selectedSurah, ayahFrom, ayahTo });

  const useBrowser = engine === 'browser';
  const isListening = useBrowser ? browserEngine.isListening : check.isRecording;
  const transcript = useBrowser ? browserEngine.transcript : '';
  // The server aligns on a normalised (undiacritised) copy of the ayah, so its
  // word tokens are not the text to display. Keep the Uthmani words the page
  // already fetched and borrow only the status from each aligned token.
  const uthmaniWords = useMemo(() => {
    const tokens = targetVerses.flatMap((verse) =>
      (verse.text || '').split(/\s+/).filter(Boolean),
    );
    const aligned = check.result?.words?.length || 0;
    // alquran.cloud prefixes the basmala to the first ayah of every surah.
    // Al-Fatiha is the exception: there the basmala is ayah 1 and the checker
    // counts it. Everywhere else the checker leaves it out, so when its token
    // count is short by the basmala, drop it from the front.
    const excess = tokens.length - aligned;
    if (aligned && excess > 0 && excess <= 4) return tokens.slice(excess);
    return tokens;
  }, [targetVerses, check.result]);
  // Which ayah each displayed word came from, walked exactly the way the
  // display tokens are, so a stumble can be reported as an ayah number.
  const wordAyahs = useMemo(() => {
    const list = [];
    targetVerses.forEach((verse) => {
      (verse.text || '').split(/\s+/).filter(Boolean).forEach(() => list.push(verse.numberInSurah));
    });
    const aligned = check.result?.words?.length || 0;
    const excess = list.length - aligned;
    return aligned && excess > 0 && excess <= 4 ? list.slice(excess) : list;
  }, [targetVerses, check.result]);

  const words = useBrowser
    ? browserEngine.matches
    : (check.result?.words || []).map((word, index) => ({
        ...word,
        text: uthmaniWords[index] || word.text,
      }));
  const masteryScore = useBrowser ? browserEngine.masteryScore : (check.result?.score || 0);
  const verdict = useBrowser ? null : check.result?.verdict || null;

  // Both engines expose the same three controls, so the rest of the screen
  // does not care which one is running.
  const stopAnyEngine = () => (useBrowser ? browserEngine.stopListening() : check.stop());
  const resetAnyEngine = () => (useBrowser ? browserEngine.resetCorrection() : check.reset());

  // --- HANDLERS ---

  /**
   * The session is written down the moment the server answers, not when the
   * save button is pressed: the free backend can sleep, and the screen the
   * person is looking at can re-render under them. The record and the report
   * are theirs as soon as the check has a result.
   */
  const recordedRef = useRef(null);
  const recordSession = useCallback((result) => {
    if (!result || recordedRef.current === result) return;
    recordedRef.current = result;
    const surahData = surahs.find((s) => s.number === selectedSurah);
    const surahName = surahData?.name || surahData?.englishName || '';

    // Only the server engine points at a word precisely enough to name it, so
    // the browser fallback reports the score and nothing it cannot vouch for.
    const stumbles = (status) => (useBrowser ? [] : words
      .map((word, index) => ({ ayah: wordAyahs[index], text: word.text, status: word.status }))
      .filter((word) => word.status === status)
      .map((word) => ({ ayah: word.ayah, text: word.text })));
    const missed = stumbles('wrong');
    const unsure = stumbles('unsure');

    saveSession(sessionOwnerKey(user), {
      tier: sessionTier,
      surah: selectedSurah,
      surahName,
      from: ayahFrom,
      to: ayahTo,
      pages: [...new Set(targetVerses.map((verse) => verse.page).filter(Boolean))],
      score: masteryScore,
      verdict,
      counts: result.counts || null,
      missed,
      unsure,
      engine: useBrowser ? 'browser' : 'server',
      consolidation: new URLSearchParams(window.location.search).get('consolidate') || null,
    });

    setReportText(buildSheikhReport({
      surahName,
      from: ayahFrom,
      to: ayahTo,
      tier: sessionTier,
      missed,
      unsure,
      totalWords: words.length,
    }));
  }, [surahs, selectedSurah, words, wordAyahs, user, sessionTier, ayahFrom, ayahTo, masteryScore, verdict, targetVerses, useBrowser]);

  useEffect(() => {
    if (check.result) recordSession(check.result);
  }, [check.result, recordSession]);

  /**
   * Analytics integration for error logging. 
   * Triggers haptics (via hook) and records mistake location for the Error Ledger.
   */
  const handleError = useCallback((wordText) => {
    const surahData = surahs.find(s => s.number === selectedSurah);
    api.post('/progress/report-error', { 
        surahNumber: selectedSurah, 
        surahName: surahData?.name || surahData?.englishName || '' 
    }).catch(() => {});
  }, [surahs, selectedSurah]);

  // One report per checked ayah that actually contained a mistake.
  useEffect(() => {
    const firstWrong = check.result?.words?.find((w) => w.status === 'wrong');
    if (firstWrong) handleError(firstWrong.text);
  }, [check.result, handleError]);

  // Initial Surah List Fetch
  useEffect(() => {
    const controller = new AbortController();
    surahRequestRef.current = controller;
    const loadSurahs = async () => {
      try {
        const data = await fetchSurahList({ signal: controller.signal });
        setSurahs(data);
      } catch (error) {
        if (!isAbortedRequest(error)) showError(tr('Failed to load surah list.', 'تعذّر تحميل قائمة السور.'));
      }
    };
    loadSurahs();
    return () => controller.abort();
  }, [showError]);

  const filteredSurahs = useMemo(
    () => surahs.filter((surah) =>
      (surah.englishName || '').toLowerCase().includes(surahSearch.toLowerCase()) ||
        (surah.name || '').includes(surahSearch) ||
      surah.number.toString().includes(surahSearch)
    ),
    [surahs, surahSearch]
  );

  /**
   * Orchestrates the fetching of target verses and 'Rabt' (Connecting) verses.
   * If starting from midday, it fetches the preceding 5 ayahs to refresh context.
   */
  const loadVerses = useCallback(async (range) => {
    const surahNumber = Number(range?.surah ?? selectedSurah);
    const from = Number(range?.from ?? ayahFrom);
    const to = Number(range?.to ?? ayahTo);
    if (to < from) return showError(isArabic ? 'نهاية الآيات لا يمكن أن تكون قبل بدايتها' : 'Invalid range.');

    const controller = new AbortController();
    versesRequestRef.current = controller;
    setIsLoadingVerses(true);

    try {
      const fetchedAyahs = await Promise.all(
        Array.from({ length: to - from + 1 }, (_, i) =>
          fetchAyah(surahNumber, from + i, 'quran-uthmani', { signal: controller.signal })
        )
      );

      // Prepend 'Rabt' review if the session starts deep into a surah.
      if (from > 1) {
        const startPrev = Math.max(1, from - 5);
        const prevAyahs = await Promise.all(
          Array.from({ length: from - startPrev }, (_, i) =>
            fetchAyah(surahNumber, startPrev + i, 'quran-uthmani', { signal: controller.signal })
          )
        );
        setPreviousVerses(prevAyahs.map(a => ({ text: a.text, numberInSurah: a.numberInSurah })));
        setIsLinkingReviewOpen(true);
      } else {
        setPreviousVerses([]);
      }

      // The mushaf page comes back with each ayah. It is what the wird and the
      // consolidation ladder count, so it travels with the target text.
      setTargetVerses(fetchedAyahs.map(a => ({ numberInSurah: a.numberInSurah, text: a.text, surah: a.surah, page: a.page })));
      resetAnyEngine();
      setSessionDone(false);
      setShowSelectorOnMobile(false);
    } catch (error) {
      if (!isAbortedRequest(error)) showError(tr('Failed to fetch verses.', 'تعذّر جلب الآيات.'));
    } finally {
      setIsLoadingVerses(false);
    }
  }, [ayahFrom, ayahTo, selectedSurah, showError, isArabic]);

  // A wird or ladder link carries the mushaf page. Turn it into a surah and an
  // ayah range once the surah list has answered, so the check opens on the
  // passage that was asked for instead of an empty form.
  useEffect(() => {
    if (prefillRef.current || surahs.length === 0) return undefined;
    const page = Number(new URLSearchParams(window.location.search).get('page'));
    prefillRef.current = true;
    if (!Number.isInteger(page) || page < 1 || page > 604) return undefined;

    let alive = true;
    (async () => {
      try {
        const data = await fetchPage(page);
        const ayahs = data?.ayahs || [];
        if (!alive || !ayahs.length) return;
        const surahNumber = ayahs[0]?.surah?.number || 1;
        const sameSurah = ayahs.filter((ayah) => (ayah.surah?.number || 1) === surahNumber);
        const from = sameSurah[0]?.numberInSurah || 1;
        const to = sameSurah[sameSurah.length - 1]?.numberInSurah || from;
        setSelectedSurah(surahNumber);
        setAyahFrom(from);
        setAyahTo(to);
        loadVerses({ surah: surahNumber, from, to });
      } catch (error) {
        if (alive && !isAbortedRequest(error)) {
          showError(tr('Failed to fetch verses.', 'تعذّر جلب الآيات.'));
        }
      }
    })();
    return () => { alive = false; };
  }, [surahs, loadVerses, showError, tr]);

  const handleEndSession = useCallback(async () => {
    stopAnyEngine();
    const surahData = surahs.find((s) => s.number === selectedSurah);
    const surahName = surahData?.name || surahData?.englishName || '';
    
    try {
      const consolidateId = new URLSearchParams(window.location.search).get('consolidate');
      await Promise.all([
        api.post('/progress/mastery', { score: masteryScore, surah: surahName }),
        // A ladder check is not a new page: it must not move the daily target.
        consolidateId
          ? Promise.resolve(null)
          : api.post('/progress/update', { pages: Math.max(1, Math.ceil(targetVerses.length / 2)) }),
        consolidateId ? recordConsolidationResult(consolidateId, masteryScore) : Promise.resolve(null),
      ]);
    } catch {
      showError(tr('Failed to save session.', 'تعذّر حفظ الجلسة.'));
    } finally {
      setSessionDone(true);
      if (refreshData) refreshData();
    }
  }, [masteryScore, selectedSurah, surahs, targetVerses, refreshData, showError]);

  // --- RENDER ---

  if (isReciteLocked) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card w-full max-w-lg rounded-2xl p-10 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 blur-3xl rounded-full -mr-16 -mt-16" />
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/20"><AlertCircle className="h-10 w-10 text-amber-500" /></div>
          <h2 className="text-xl font-bold text-foreground">{isArabic ? 'المراجعة أولاً' : 'Review first!'}</h2>
          <p className="mt-4 text-sm text-slate-400 leading-relaxed">{isArabic ? 'يرجى إتمام ورد المراجعة اليومي أولاً لفتح ميزة التلاوة.' : 'Please complete your daily revision queue before starting new memorization.'}</p>
          <div className="mt-8">
            <button onClick={() => window.location.href = '/dashboard/review'} className="w-full py-4 bg-amber-500 text-white rounded-2xl font-black flex items-center justify-center gap-2 transition-transform active:scale-95">
              {isArabic ? 'الذهاب للمراجعة الآن' : 'Go to Revision'} <ChevronRight className={`h-5 w-5 ${isArabic ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (sessionDone) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 pb-20">
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="glass-card w-full max-w-md rounded-2xl p-8 text-center sm:p-10">
          <div className="mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-full bg-emerald-500/12"><Trophy className="h-9 w-9 text-emerald-400" /></div>
          <h2 className="text-xl font-bold text-foreground">{isArabic ? 'تم بحمد الله' : 'Session Complete'}</h2>
          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="surface-inset rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase text-emerald-500/70">{isArabic ? 'الإتقان' : 'Accuracy'}</p>
              <p className="mt-2 text-4xl font-black text-emerald-400">{masteryScore}%</p>
            </div>
            <div className="surface-inset rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase text-rose-500/70">{isArabic ? 'أخطاء' : 'Errors'}</p>
              <p className="mt-2 text-4xl font-black text-rose-400">{words.filter(w => w.status === 'wrong').length}</p>
            </div>
          </div>
          <button onClick={() => { setSessionDone(false); resetAnyEngine(); setShowSelectorOnMobile(true); }} className="mt-8 w-full bg-[color:var(--theme-accent-fill)] px-6 py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2">
            <RotateCcw className="h-5 w-5" /> {isArabic ? 'جلسة جديدة' : 'New Session'}
          </button>
        </motion.div>
      </div>
    );
  }

  const shouldShowSelector = showSelectorOnMobile || targetVerses.length === 0;

  return (
    <div className="space-y-4 pb-10">
      {/* Mobile Toggle */}
      <div className="lg:hidden">
        <button onClick={() => setShowSelectorOnMobile(c => !c)} className="glass-card flex w-full items-center justify-between rounded-2xl px-4 py-3">
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400"><SlidersHorizontal className="h-5 w-5" /></span>
            <span className="text-left">
              <span className="block text-sm font-black">{isArabic ? 'إعداد الجلسة' : 'Session Setup'}</span>
              <span className="block text-xs text-[color:var(--theme-text-muted)]">{targetVerses.length > 0 ? (isArabic ? `تم تحميل ${targetVerses.length} آية` : `Loaded ${targetVerses.length} ayahs`) : (isArabic ? 'اختر السورة والآيات' : 'Select Surah')}</span>
            </span>
          </span>
          <ChevronDown className={`h-5 w-5 transition-transform ${shouldShowSelector ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        {/* Left Col: Setup Selector */}
        <AnimatePresence>
          {shouldShowSelector && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4 lg:col-span-4">
              <div className="glass-card rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400"><Search className="h-4 w-4" /></span>
                  <h3 className="text-lg font-black">{isArabic ? 'إعداد الجلسة' : 'Session Setup'}</h3>
                </div>
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[color:var(--theme-text-muted)]" />
                    <input type="text" value={surahSearch} onChange={e => setSurahSearch(e.target.value)} placeholder={isArabic ? 'ابحث عن سورة...' : 'Search Surah'} className="surface-input h-11 w-full rounded-xl ps-10 pe-3 text-sm outline-none" />
                  </div>
                  <select dir="ltr" aria-label={tr('Select Surah', 'اختر سورة')} value={selectedSurah} onChange={e => setSelectedSurah(Number(e.target.value))} className="surface-input h-12 w-full rounded-xl px-3 font-bold outline-none">
                    {filteredSurahs.map(s => <option key={s.number} value={s.number} dir={isArabic ? 'rtl' : 'ltr'}>{s.number}. {isArabic ? (s.name || s.englishName) : s.englishName}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label htmlFor="recitepremium-11717" className="text-[10px] font-black uppercase text-[color:var(--theme-text-muted)] px-1">{isArabic ? 'من' : 'From'}</label><input id="recitepremium-11717" type="number" value={ayahFrom} onChange={e => setAyahFrom(Number(e.target.value))} className="surface-input h-11 w-full rounded-xl text-center font-bold" /></div>
                    <div><label htmlFor="recitepremium-11994" className="text-[10px] font-black uppercase text-[color:var(--theme-text-muted)] px-1">{isArabic ? 'إلى' : 'To'}</label><input id="recitepremium-11994" type="number" value={ayahTo} onChange={e => setAyahTo(Number(e.target.value))} className="surface-input h-11 w-full rounded-xl text-center font-bold" /></div>
                  </div>
                  <button onClick={() => loadVerses()} disabled={isLoadingVerses} className="w-full h-12 bg-[color:var(--theme-accent-fill)] text-white rounded-2xl font-black flex items-center justify-center gap-2 active:scale-95 transition-all">
                    {isLoadingVerses ? <RefreshCw className="h-5 w-5 animate-spin" /> : <><Sparkles className="h-4 w-4" /> {isArabic ? 'تحميل الآيات' : 'Load Ayahs'}</>}
                  </button>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6">
                 <p className="text-[10px] font-black uppercase text-emerald-500/70">{isArabic ? 'دقة التلاوة' : 'Accuracy'}</p>
                 <div className="mt-3 flex items-end justify-between"><p className="text-4xl font-black text-emerald-400">{masteryScore}%</p><p className="text-[10px] text-[color:var(--theme-text-muted)] uppercase">{isListening ? tr('Live', 'مباشر') : tr('Ready', 'جاهز')}</p></div>
                 <div className="mt-4 h-1.5 bg-black/20 rounded-full overflow-hidden"><motion.div animate={{ width: `${masteryScore}%` }} className="h-full bg-emerald-500" /></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right Col: Recitation Engine */}
        <div className="lg:col-span-8">
          {targetVerses.length > 0 ? (
            <>
            <VoiceChecker 
               isActive={isListening}
               isProcessing={useBrowser ? false : check.isProcessing}
               phase={isListening ? 'reciting' : words.length ? 'complete' : 'idle'}
               words={words}
               surahName={surahs.find(s => s.number === selectedSurah)?.name || ''}
               ayahNumber={ayahFrom}
               onStart={() => (useBrowser ? browserEngine.startListening(handleError) : check.start())}
               onStop={() => (useBrowser ? browserEngine.stopListening() : check.stop())}
               onReset={() => (useBrowser ? browserEngine.resetCorrection() : check.reset())}
            />

            <p className="mx-auto mt-3 max-w-sm text-center text-[11px] leading-relaxed text-[color:var(--theme-text-soft)]">
              {useBrowser
                ? tr('The check is running in the browser, so the audio goes to the browser\'s own speech service, not to Thabat. It is less accurate than the server.',
                    'التسميع هنا من المتصفح، فالصوت بيروح لخدمة التعرّف بتاعة المتصفح نفسه، مش لثبات. دقته أقل من الخادم.')
                : tr('The recording goes to Thabat\'s server and on to Cloudflare to be turned into text and compared word by word. Thabat does not keep it after the check, and Cloudflare keeps no input after standard inference.',
                    'التسجيل بيروح لخادم ثبات ومنه لـCloudflare عشان يتحوّل لنص ويتقارن كلمة بكلمة. ثبات مش بيحتفظ بيه بعد التحقق، وCloudflare مش بتحتفظ بالمدخلات بعد المعالجة في الاستخدام العادي.')}
            </p>

            {!isListening && words.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[color:var(--theme-text-muted)]">
                    {tr('Recitation accuracy', 'دقة التلاوة')}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-semibold">
                    <span className="text-[color:var(--theme-accent)]">
                      {words.filter(w => w.status === 'correct').length} {tr('correct', 'صحيحة')}
                    </span>
                    <span className="text-[color:var(--theme-text-muted)] opacity-40">·</span>
                    <span className="text-rose-500">
                      {words.filter(w => w.status === 'wrong').length} {tr('wrong', 'خاطئة')}
                    </span>
                    {words.some(w => w.status === 'unsure') && (
                      <>
                        <span className="text-[color:var(--theme-text-muted)] opacity-40">·</span>
                        <span className="text-amber-600">
                          {words.filter(w => w.status === 'unsure').length} {tr('unclear', 'غير واضحة')}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <p className="shrink-0 text-3xl font-bold leading-none text-[color:var(--theme-accent)]">{masteryScore}%</p>
              </motion.div>
            )}

            {!useBrowser && check.error && (
              <div className="mt-4 rounded-2xl border border-amber-400 bg-amber-50 p-4 text-center">
                <p className="text-xs font-bold text-amber-900">{check.error.message}</p>
                <button
                  onClick={() => { check.reset(); setEngine('browser'); }}
                  className="mt-3 rounded-xl bg-amber-600 px-4 py-2 text-[11px] font-black text-white shadow-sm"
                >
                  {tr('Check with this browser instead', 'جرّب التعرّف من المتصفح')}
                </button>
                <p className="mt-2 text-[10px] text-amber-800/80">
                  {tr('Browser recognition is less accurate. Use it only when the server check is down.', 'التعرّف من المتصفح أقل دقة، استخدمه فقط عند تعذّر التحقق من الخادم.')}
                </p>
              </div>
            )}

            {!useBrowser && verdict === 'not_heard' && (
              <p className="mt-4 text-center text-xs font-bold text-slate-400">
                {tr('We could not hear enough of the ayah to judge it. Try again a little closer to the microphone.', 'لم نسمع من الآية ما يكفي للحكم عليها. أعد المحاولة أقرب إلى الميكروفون.')}
              </p>
            )}
            </>
          ) : (
            <div className="surface-dark flex min-h-[500px] flex-col items-center justify-center p-8 rounded-2xl border border-[color:var(--theme-border)] text-center">
              <Mic className="h-16 w-16 text-emerald-500/20 mb-6" />
              <h3 className="text-xl font-black text-foreground">{isArabic ? 'اختر السورة للبدء' : 'Select a Surah to Start'}</h3>
              <p className="text-[color:var(--theme-text-muted)] text-sm mt-2">{isArabic ? 'لا يمكن عرض الآيات قبل الاختيار لضمان التثبيت.' : 'Select a range to begin your stealth recitation journey.'}</p>
            </div>
          )}

          <AnimatePresence>
            {masteryScore > 0 && !isListening && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-center mt-4 sm:mt-8">
                <div className="flex flex-col items-center gap-3">
                  <button onClick={handleEndSession} className="bg-white text-black px-8 py-4 rounded-2xl font-black flex items-center gap-3 shadow-2xl hover:scale-105 active:scale-95 transition-all">
                    <Trophy className="h-5 w-5 text-emerald-500" /> {isArabic ? 'حفظ الجلسة' : 'Save Session'}
                  </button>
                  <button onClick={() => setIsReportOpen(true)} className="rounded-2xl border border-[color:var(--theme-border)] px-6 py-3 text-sm font-black text-foreground">
                    {isArabic ? 'أرسل التقرير للشيخ' : 'Send the report to your sheikh'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* --- MODALS --- */}
      <SheikhReportSheet open={isReportOpen} onClose={() => setIsReportOpen(false)} text={reportText} />
      <AnimatePresence>
        {isLinkingReviewOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="max-w-2xl w-full bg-[#09090b] border border-amber-500/20 rounded-2xl p-10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-[100px] rounded-full -mr-32 -mt-32" />
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-amber-500/20"><Link2 className="h-8 w-8 text-amber-500" /></div>
                <h3 className="text-2xl font-black text-white">{isArabic ? 'بروتوكول الربط' : 'Linking Protocol'}</h3>
                <p className="text-xs text-amber-500/60 uppercase mt-2 tracking-widest">{isArabic ? 'راجع آخر 5 آيات قبل البدء' : 'Refresh context before starting'}</p>
              </div>
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2" dir="rtl">
                {previousVerses.map(v => (
                  <div key={v.numberInSurah} className="p-4 rounded-xl bg-white/[0.03] border border-[color:var(--theme-border)] flex gap-4">
                    <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center text-[10px] font-black">{v.numberInSurah}</span>
                    <p className="font-quran text-xl text-white">{v.text}</p>
                  </div>
                ))}
              </div>
              <button onClick={() => setIsLinkingReviewOpen(false)} className="w-full mt-8 py-5 bg-amber-500 text-white rounded-2xl font-black text-lg shadow-xl shadow-amber-500/20 hover:bg-amber-600 transition-all">
                {isArabic ? 'تمت المراجعة، ابدأ' : 'Review Done, Start'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RecitePremium;
