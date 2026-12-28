import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, GitCompare, Loader2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { fetchAyahText, isAbortedRequest } from '../services/quranApi';
import { useTr, trNow } from '../i18n/tr';

/**
 * تدريب المتشابهات — the drill, not the review.
 *
 * The review mode asks "how well do you know this pair"; this asks a question
 * with an answer: here is a verse, which of these is the other half of your
 * pair? It is multiple choice, so it trains recognition and not recall, and
 * the screen says so rather than pretending otherwise.
 *
 * The rule that matters: a question never invents Quran text. Verses are
 * referenced by surah and ayah, every option is checked against the verified
 * corpus when the question opens, and an option whose text does not match is
 * dropped instead of shown. After the answer the two verses appear together
 * with the words that differ marked, and the location is always pinned, so a
 * correct answer is never scored wrong because the opening is ambiguous.
 */

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u200C-\u200F\uFEFF]/g;
const TATWEEL = /\u0640/g;

const normalizeWord = (word) =>
  String(word || '')
    .replace(DIACRITICS, '')
    .replace(TATWEEL, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[^\u0621-\u064A]/g, '');

const words = (text) => String(text || '').split(/\s+/).filter(Boolean);

const sameText = (a, b) => {
  const left = words(a).map(normalizeWord).filter(Boolean);
  const right = words(b).map(normalizeWord).filter(Boolean);
  return left.length === right.length && left.every((word, index) => word === right[index]);
};

const verseKey = (verse) => `${verse?.surahNumber}:${verse?.ayahNumber}`;

/** Words of `text` that appear nowhere in `other`, by normalised form. */
const differingWords = (text, other) => {
  const pool = new Set(words(other).map(normalizeWord));
  const marked = new Set();
  words(text).forEach((word) => {
    const normal = normalizeWord(word);
    if (normal && !pool.has(normal)) marked.add(normal);
  });
  return marked;
};

const VerseText = ({ text, other }) => {
  const marked = useMemo(() => differingWords(text, other), [text, other]);
  return (
    <p dir="rtl" className="text-lg leading-loose text-foreground" style={{ lineHeight: 2.1 }}>
      {words(text).map((word, index) => {
        const isDifferent = marked.has(normalizeWord(word));
        return (
          <span
            key={`${word}-${index}`}
            className={isDifferent ? 'rounded bg-[color:var(--theme-accent-soft)] px-0.5 font-bold text-[color:var(--theme-accent)]' : ''}
          >
            {word}{' '}
          </span>
        );
      })}
    </p>
  );
};

const MutashabihatDrill = () => {
  const tr = useTr();
  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [question, setQuestion] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [asked, setAsked] = useState([]);
  const [error, setError] = useState('');

  const buildQuestion = useCallback(async (group, list) => {
    const verses = (group.verses || []).filter((verse) => verse?.ayahText);
    if (verses.length < 2) return null;

    const prompt = verses[0];
    const options = verses.slice(1).map((verse) => ({ ...verse, correct: true }));

    // Distractors are real verses from the person's other groups, never
    // edited or word-swapped text.
    (list || []).forEach((other) => {
      if (String(other._id) === String(group._id)) return;
      (other.verses || []).forEach((verse) => {
        if (options.length >= 3 || !verse?.ayahText) return;
        if (verses.some((v) => verseKey(v) === verseKey(verse))) return;
        if (options.some((option) => verseKey(option) === verseKey(verse))) return;
        options.push({ ...verse, correct: false });
      });
    });
    if (options.length < 2) return null;

    // Every verse is checked against the verified corpus before it is shown,
    // all at once so the question does not wait on four round trips in turn.
    const keys = [{ ...prompt, correct: true }, ...options];
    const checked = await Promise.all(keys.map(async (verse) => {
      try {
        const data = await fetchAyahText(verse.surahNumber, verse.ayahNumber);
        return data?.text && sameText(data.text, verse.ayahText)
          ? { ...verse, ayahText: data.text }
          : null;
      } catch {
        return null;
      }
    }));

    const promptLive = checked[0];
    const optionsLive = checked.slice(1).filter(Boolean);
    if (!promptLive || !optionsLive.some((option) => option.correct) || optionsLive.length < 2) return null;

    return {
      groupId: group._id,
      prompt: promptLive,
      options: optionsLive.sort(() => Math.random() - 0.5),
      verses,
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api.get('/mutashabihat')
      .then(async (res) => {
        if (!alive) return;
        const list = res.data.success ? (res.data.mutashabihat || []) : [];
        setGroups(list);
        setIsLoading(false);
        // The first question is built as the list lands, not from an effect.
        for (const group of list) {
          const built = await buildQuestion(group, list);
          if (!alive) return;
          if (built) {
            setQuestion(built);
            setAsked([String(group._id)]);
            return;
          }
        }
      })
      .catch(() => { if (alive) setError(trNow('Could not load your groups.', 'تعذّر تحميل مجموعاتك.')); })
      .finally(() => { if (alive) setIsLoading(false); });
    return () => { alive = false; };
  }, [buildQuestion]);

  const nextQuestion = useCallback(async () => {
    setChosen(null);
    setError('');
    const remaining = groups.filter((group) => !asked.includes(String(group._id)));
    const candidates = remaining.length ? remaining : groups;
    for (const group of candidates) {
      const built = await buildQuestion(group, groups);
      if (built) {
        setQuestion(built);
        setAsked((prev) => [...prev, String(group._id)]);
        return;
      }
    }
    setQuestion(null);
  }, [asked, buildQuestion, groups]);

  const answer = (option) => {
    if (chosen) return;
    setChosen(option);
  };

  const answered = Boolean(chosen);
  const isRight = chosen?.correct;

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-28">
      <div className="flex items-center justify-between gap-3">
        <Link to="/dashboard/mutashabihat" className="inline-flex items-center gap-2 text-sm font-bold text-[color:var(--theme-text-muted)]">
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          {tr('Mutashabihat', 'المتشابهات')}
        </Link>
        <span className="text-xs font-black text-[color:var(--theme-text-muted)]">
          {question ? tr(`Question ${asked.length}`, `سؤال ${asked.length}`) : ''}
        </span>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-3 rounded-3xl border border-[color:var(--theme-border)] p-10 text-sm font-bold text-[color:var(--theme-text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          {tr('Loading your groups…', 'جارٍ تحميل مجموعاتك…')}
        </div>
      )}

      {!isLoading && !groups.length && (
        <div className="rounded-3xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-6 text-center">
          <GitCompare className="mx-auto h-8 w-8 text-[color:var(--theme-text-muted)]" />
          <h2 className="mt-3 text-lg font-black text-foreground">{tr('No pairs logged yet', 'مفيش متشابهات مسجّلة لسه')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--theme-text-muted)]">
            {tr('Log two verses that confuse you and the drill starts building itself.',
                'سجّل آيتين بتلخبط بينهم، والتدريب يبدأ يبني نفسه.')}
          </p>
          <Link to="/dashboard/mutashabihat" className="mt-4 inline-flex rounded-2xl bg-[color:var(--theme-accent-fill)] px-5 py-3 text-sm font-black text-white">
            {tr('Log a pair', 'سجّل زوج')}
          </Link>
        </div>
      )}

      {error && (
        <p className="rounded-2xl border border-[color:var(--theme-border)] p-4 text-sm font-bold text-[color:var(--theme-text-muted)]">{error}</p>
      )}

      {question && (
        <>
          <section className="rounded-3xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-5">
            <p className="text-[11px] font-black uppercase tracking-widest text-[color:var(--theme-accent)]">
              {tr('Which verse is the other half of your pair?', 'أي آية هي الطرف التاني في الزوج؟')}
            </p>
            <div className="mt-3 rounded-2xl bg-[color:var(--theme-surface-muted)] p-4">
              <p className="mb-2 text-xs font-black text-[color:var(--theme-text-muted)]">
                {question.prompt.surahName} · {tr('Ayah', 'آية')} {question.prompt.ayahNumber}
              </p>
              <VerseText text={question.prompt.ayahText} other={question.prompt.ayahText} />
            </div>
          </section>

          <section className="space-y-2">
            {question.options.map((option) => {
              const picked = chosen && verseKey(chosen) === verseKey(option);
              const reveal = answered && option.correct;
              return (
                <button
                  key={verseKey(option)}
                  type="button"
                  onClick={() => answer(option)}
                  className={`w-full rounded-2xl border p-4 text-start transition-colors ${
                    reveal
                      ? 'border-[color:var(--theme-accent)] bg-[color:var(--theme-accent-soft)]'
                      : picked
                        ? 'border-rose-400 bg-rose-500/10'
                        : 'border-[color:var(--theme-border)] bg-[color:var(--theme-surface)]'
                  }`}
                >
                  <span className="mb-2 flex items-center gap-2 text-[11px] font-black text-[color:var(--theme-text-muted)]">
                    {option.surahName} · {tr('Ayah', 'آية')} {option.ayahNumber}
                    {reveal && <CheckCircle2 className="h-3.5 w-3.5 text-[color:var(--theme-accent)]" />}
                    {picked && !option.correct && <XCircle className="h-3.5 w-3.5 text-rose-400" />}
                  </span>
                  <VerseText text={option.ayahText} other={question.prompt.ayahText} />
                </button>
              );
            })}
          </section>

          {answered && (
            <section className="rounded-3xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-5">
              <p className={`text-sm font-black ${isRight ? 'text-[color:var(--theme-accent)]' : 'text-rose-400'}`}>
                {isRight
                  ? tr('Right. Read them together once more.', 'صح. اقرأهم مع بعض مرة كمان.')
                  : tr('Not that one. Here are the two together.', 'مش هي. دي الاتنين مع بعض.')}
              </p>
              <div className="mt-3 space-y-3">
                {question.verses.slice(0, 2).map((verse, index) => (
                  <div key={verseKey(verse)} className="rounded-2xl bg-[color:var(--theme-surface-muted)] p-3">
                    <p className="mb-1 text-[11px] font-black text-[color:var(--theme-text-muted)]">
                      {verse.surahName} · {tr('Ayah', 'آية')} {verse.ayahNumber}
                    </p>
                    <VerseText
                      text={verse.ayahText}
                      other={question.verses[index === 0 ? 1 : 0]?.ayahText || ''}
                    />
                  </div>
                ))}
              </div>
              {question.verses[0]?.distinctionNote && (
                <p className="mt-3 rounded-xl border border-[color:var(--theme-border)] p-3 text-xs font-bold leading-relaxed text-[color:var(--theme-text-muted)]">
                  {tr('Your own note:', 'ملاحظتك:')} {question.verses[0].distinctionNote}
                </p>
              )}
              <button
                type="button"
                onClick={nextQuestion}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[color:var(--theme-accent-fill)] px-5 py-3 text-sm font-black text-white"
              >
                {tr('Next question', 'السؤال التالي')}
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
            </section>
          )}

          <p className="flex items-start gap-2 rounded-2xl border border-[color:var(--theme-border)] p-3 text-[11px] leading-relaxed text-[color:var(--theme-text-soft)]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {tr('Every verse here is compared with the written text of the mushaf when the question opens, and a verse that does not match is dropped. Multiple choice trains recognition, not recall: the recitation check is where recall is tested.',
                'كل آية هنا بتتقارن بالنص المكتوب في المصحف لما السؤال يفتح، وأي آية مش مطابقة بتتشال. الاختيار من متعدد بيدرّب على التعرّف مش على الاسترجاع، والاسترجاع مكانه التسميع.')}
          </p>
        </>
      )}

      {!isLoading && groups.length > 0 && !question && !error && (
        <div className="rounded-3xl border border-[color:var(--theme-border)] p-6 text-center">
          <p className="text-sm font-bold text-[color:var(--theme-text-muted)]">
            {tr('No question could be built from your groups right now.', 'مفيش سؤال اتبنى من مجموعاتك دلوقتي.')}
          </p>
          <button
            type="button"
            onClick={nextQuestion}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-[color:var(--theme-border)] px-5 py-3 text-sm font-black text-foreground"
          >
            <RefreshCw className="h-4 w-4" />
            {tr('Try again', 'جرّب تاني')}
          </button>
        </div>
      )}
    </div>
  );
};

export default MutashabihatDrill;
