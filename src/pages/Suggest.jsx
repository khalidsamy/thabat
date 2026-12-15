import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lightbulb, Send } from 'lucide-react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useTr } from '../i18n/tr';
import LanguageSwitch from '../components/LanguageSwitch';

const MAX = 600;

/**
 * The suggestion box, inside the app.
 *
 * It is a public page on purpose: the same screen serves someone who signed in
 * and someone who has not, and it says which of the two it is doing. Signed in,
 * the suggestion carries the account's name into the owner's inbox; signed out,
 * it arrives with no name at all. The line under the box is the truth for the
 * person reading it, not a general promise.
 *
 * The backend keeps what arrives even when its filter flags a word, so nothing
 * written here is thrown away. That is not the visitor's business, and the answer
 * is the same either way, so this screen does not mention it.
 */
const Suggest = () => {
  const tr = useTr();
  const { user } = useContext(AuthContext);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const left = MAX - body.length;

  const send = async (event) => {
    event.preventDefault();

    const text = body.trim();
    if (text.length < 4) {
      setError(tr('Write at least a sentence.', 'اكتب جملة على الأقل.'));
      return;
    }

    setSending(true);
    setError('');

    try {
      await api.post('/suggestions', { body: text });
      setBody('');
      setSent(true);
    } catch (err) {
      setError(err.message || tr('Could not send it. Try again.', 'حصلت مشكلة وإحنا بنبعت. جرّب تاني.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-2xl px-5 py-10">
        <div className="flex items-start justify-between gap-3">
          <header className="flex items-center gap-3">
            <img src="/ThabatLogo.png" alt="Thabat" className="h-12 w-12 rounded-xl object-contain" />
            <div>
              <h1 className="text-2xl font-black text-foreground">{tr('A suggestion', 'اقتراح')}</h1>
              <p className="text-xs font-bold text-[color:var(--theme-text-muted)]">
                {tr('For the person who builds Thabat', 'لصاحب ثبات')}
              </p>
            </div>
          </header>
          <LanguageSwitch />
        </div>

        <p className="mt-6 text-base leading-relaxed text-[color:var(--theme-text-soft)]">
          {tr(
            'A feature you want, a line that reads wrong, something that gets in your way: write it here and it reaches Khalid directly.',
            'ميزة نفسك فيها، سطر مكتوب غلط، أو حاجة بتعطّلك: اكتبها هنا وبتوصل لخالد على طول.'
          )}
        </p>

        {sent ? (
          <section
            className="mt-6 rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] p-5"
            role="status"
          >
            <p className="text-sm font-bold text-foreground">
              {tr('It arrived. Thank you.', 'وصل اقتراحك. شكرًا.')}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--theme-text-muted)]">
              {user
                ? tr('It reached the inbox with your name on it.', 'وصل الصندوق باسم حسابك.')
                : tr('It reached the inbox with no name on it.', 'وصل الصندوق بدون اسم.')}
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-4 inline-flex h-11 items-center rounded-xl border border-[color:var(--theme-border)] px-4 text-sm font-bold text-foreground hover:bg-[color:var(--theme-surface-muted)]"
            >
              {tr('Write another one', 'اكتب اقتراح تاني')}
            </button>
          </section>
        ) : (
          <form
            onSubmit={send}
            className="mt-6 rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] p-4"
          >
            <label htmlFor="suggestion" className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Lightbulb className="h-4 w-4 text-[color:var(--theme-accent)]" />
              {tr('Your suggestion', 'اقتراحك')}
            </label>

            <textarea
              id="suggestion"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={MAX}
              rows={6}
              placeholder={tr(
                'For example: a daily reminder for the review portion.',
                'مثال: ياريت يبقى فيه تنبيه يومي لورد المراجعة'
              )}
              className="mt-2 w-full resize-y rounded-xl border border-[color:var(--theme-border)] bg-background px-3.5 py-3 text-base leading-8 text-foreground placeholder:text-[color:var(--theme-text-muted)] focus:border-[color:var(--theme-border-strong)]"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold tabular-nums text-[color:var(--theme-text-muted)]">
                {tr(`${left} characters left`, `${left} حرف متبقي`)}
              </span>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[color:var(--theme-accent-fill)] px-5 text-sm font-black text-white transition-colors hover:bg-[color:var(--theme-accent-fill-hover)] disabled:opacity-60"
              >
                <Send className="h-4 w-4 rtl:rotate-180" />
                {sending ? tr('Sending…', 'بيبعت…') : tr('Send it', 'ابعت الاقتراح')}
              </button>
            </div>

            {error ? (
              <p className="mt-3 text-sm font-bold text-rose-600" role="alert">{error}</p>
            ) : null}

            <p className="mt-3 text-xs leading-relaxed text-[color:var(--theme-text-muted)]">
              {user
                ? tr(
                  `This arrives with your account name (${user.name}) on it. Only Khalid reads it.`,
                  `الاقتراح ده هيوصل باسم حسابك (${user.name}). محدش غير خالد بيقراه.`
                )
                : tr(
                  'This arrives with no name on it. Only Khalid reads it. Do not write anything personal in it, like a phone number or an address.',
                  'الاقتراح ده هيوصل بدون اسم. محدش غير خالد بيقراه. متكتبش فيه حاجة شخصية زي رقم تليفون أو عنوان.'
                )}
            </p>
          </form>
        )}

        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[color:var(--theme-accent)]"
        >
          {tr('Back to the app', 'رجوع للتطبيق')}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </div>
    </div>
  );
};

export default Suggest;
