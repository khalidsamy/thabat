import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, KeyRound, Lock } from 'lucide-react';
import api from '../services/api';
import { useTr } from '../i18n/tr';
import LanguageSwitch from '../components/LanguageSwitch';

/**
 * Ask for a reset message, then finish with the code it carries.
 *
 * The screen repeats what the backend actually did instead of assuming: a
 * message went out, the address has no account, or the backend has no mailbox
 * connected yet. Those need different next steps, so they read differently.
 */
const fieldClass =
  'w-full rounded-xl border border-[color:var(--theme-border)] bg-background/60 px-4 py-3 text-sm font-bold text-foreground focus:outline-none focus:border-emerald-500';

const ForgotPassword = () => {
  const tr = useTr();
  const navigate = useNavigate();
  const [step, setStep] = useState('ask');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ask = async (event) => {
    event.preventDefault();
    setError('');
    if (!email.trim()) {
      setError(tr('Enter the email on your account.', 'اكتب البريد الإلكتروني المسجل في حسابك.'));
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      if (data?.status === 'sent') setStep('code');
      else if (data?.status === 'no_account') setStep('no_account');
      else setStep('cannot');
    } catch (err) {
      setError(err?.response?.data?.message || tr('Could not send the message. Try again.', 'لم نتمكن من إرسال الرسالة. حاول مرة أخرى.'));
    } finally {
      setBusy(false);
    }
  };

  const change = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(tr('Use at least 6 characters.', 'استخدم 6 أحرف على الأقل.'));
      return;
    }
    if (password !== confirm) {
      setError(tr('The two passwords are not the same.', 'كلمتا السر غير متطابقتين.'));
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim(),
        code: code.trim(),
        newPassword: password,
      });
      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        err?.response?.status === 429
          ? tr('Too many tries. Ask for a new code.', 'محاولات كثيرة. اطلب كودًا جديدًا.')
          : tr('That code is wrong or has expired.', 'الكود غير صحيح أو انتهت صلاحيته.'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-8 bg-background">
      <div className="absolute top-4 end-4 z-20">
        <LanguageSwitch />
      </div>

      <div className="relative z-10 w-full max-w-md bg-card/80 border border-[color:var(--theme-border)] rounded-2xl px-5 py-6 shadow-[0_30px_60px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-full bg-emerald-500/15 flex items-center justify-center mb-3">
            <KeyRound className="h-6 w-6 text-emerald-500" />
          </div>
          <h1 className="text-xl font-black text-foreground uppercase tracking-tight">
            {tr('Forgot your password?', 'نسيت كلمة السر؟')}
          </h1>
          {/* The promise only appears where a send can actually happen. When the
              shop cannot send, the screen shows the state alone, so nobody reads
              a promise and its opposite in the same breath. */}
          {step === 'ask' && (
            <p className="mt-2 text-xs font-bold text-slate-500 text-center leading-relaxed">
              {tr(
                'If there is an account with that email, we send a link and a code.',
                'إن كان هناك حساب بهذا البريد، سنرسل رابطًا وكودًا.',
              )}
            </p>
          )}
        </div>

        {step === 'ask' && (
          <form onSubmit={ask} className="space-y-4">
            <div className="relative">
              <Mail className="absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-slate-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={tr('Your email', 'إيميلك')}
                autoComplete="email"
                className={`${fieldClass} ps-10`}
              />
            </div>
            {error && <p className="text-xs font-bold text-red-500">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-emerald-600 text-white font-black text-sm uppercase tracking-widest disabled:opacity-60"
            >
              {busy ? tr('Sending...', 'جارٍ الإرسال...') : tr('Send me a link', 'أرسل لي رابطًا')}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={change} className="space-y-4">
            <p className="text-xs font-bold text-emerald-600 text-center">
              {tr('Check your email. The code works for 10 minutes.', 'افتح بريدك الإلكتروني. الكود صالح لمدة 10 دقائق.')}
            </p>
            <p className="text-[11px] font-bold text-slate-500 text-center leading-relaxed">
              {tr(
                'If it has not arrived in a minute or two, look in your spam folder.',
                'إن لم يصلك خلال دقيقة أو دقيقتين، فتحقق من مجلد البريد غير المرغوب فيه (spam).',
              )}
            </p>
            <div className="relative">
              <KeyRound className="absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-slate-500" />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                maxLength={6}
                placeholder={tr('Code from the email', 'الكود اللي في الإيميل')}
                className={`${fieldClass} ps-10 tracking-[0.4em]`}
              />
            </div>
            <div className="relative">
              <Lock className="absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tr('New password', 'كلمة السر الجديدة')}
                autoComplete="new-password"
                className={`${fieldClass} ps-10`}
              />
            </div>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={tr('Repeat the new password', 'أعد كتابة كلمة السر')}
              autoComplete="new-password"
              className={fieldClass}
            />
            {error && <p className="text-xs font-bold text-red-500">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-emerald-600 text-white font-black text-sm uppercase tracking-widest disabled:opacity-60"
            >
              {busy ? tr('Saving...', 'جارٍ الحفظ...') : tr('Save the new password', 'احفظ كلمة السر')}
            </button>
          </form>
        )}

        {step === 'no_account' && (
          <p className="text-sm font-bold text-slate-500 text-center leading-relaxed">
            {tr(
              'There is no account with that email. Check the spelling, or create one.',
              'لا يوجد حساب بهذا البريد الإلكتروني. تحقق من الكتابة، أو أنشئ حسابًا جديدًا.',
            )}
          </p>
        )}

        {step === 'cannot' && (
          <p className="text-sm font-bold text-slate-500 text-center leading-relaxed">
            {tr(
              'We cannot send email right now. Nothing was changed, and your password still works.',
              'لا نستطيع إرسال البريد الآن. لم يتغير شيء، وكلمة السر الحالية ما زالت تعمل.',
            )}
          </p>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="text-xs font-black text-emerald-600 uppercase tracking-widest">
            {tr('Back to sign in', 'العودة لتسجيل الدخول')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
