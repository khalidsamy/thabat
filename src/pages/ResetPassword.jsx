import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import api from '../services/api';
import { useTr } from '../i18n/tr';
import LanguageSwitch from '../components/LanguageSwitch';

/**
 * The page a reset email points at. The link carries an opaque token, so the
 * person types one thing: a new password.
 */
const fieldClass =
  'w-full rounded-xl border border-[color:var(--theme-border)] bg-background/60 px-4 py-3 text-sm font-bold text-foreground focus:outline-none focus:border-emerald-500';

const ResetPassword = () => {
  const tr = useTr();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!token) {
      setError(tr('This link is missing its token. Ask for a new one.', 'الرابط لا يحتوي على الرمز. اطلب رابطًا جديدًا.'));
      return;
    }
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
      await api.post('/auth/reset-password', { token, newPassword: password });
      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        err?.response?.status === 429
          ? tr('Too many tries. Ask for a new link.', 'محاولات كثيرة. اطلب رابطًا جديدًا.')
          : tr('That link is wrong or has expired. Ask for a new one.', 'الرابط غير صحيح أو انتهت صلاحيته. اطلب رابطًا جديدًا.'),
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
            {tr('Choose a new password', 'اختر كلمة سر جديدة')}
          </h1>
          <p className="mt-2 text-xs font-bold text-slate-500 text-center">
            {tr('Six characters or more.', '6 أحرف أو أكثر.')}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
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

        <div className="mt-6 text-center">
          <Link to="/forgot-password" className="text-xs font-black text-emerald-600 uppercase tracking-widest">
            {tr('Need a new link?', 'تحتاج رابطًا جديدًا؟')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
