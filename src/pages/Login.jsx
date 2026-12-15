import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Lock } from 'lucide-react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Input from '../components/Input';
import Button from '../components/Button';
import LanguageSwitch from '../components/LanguageSwitch';
import GithubMark from '../components/GithubMark';
import { useTr } from '../i18n/tr';
import { useContext } from 'react';

// Rotating Hadith selection
const HADITHS = [
  {
    arabic: '«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»',
    reference: 'صحيح البخاري',
    english: '"The best of you are those who learn the Quran and teach it."',
  },
  {
    arabic: '«اقْرَأُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لِأَصْحَابِهِ»',
    reference: 'صحيح مسلم',
    english: '"Read the Quran, for it will come as an intercessor for its companions on the Day of Resurrection."',
  },
  {
    arabic: '«الَّذِي يَقْرَأُ الْقُرْآنَ وَهُوَ مَاهِرٌ بِهِ مَعَ السَّفَرَةِ الْكِرَامِ الْبَرَرَةِ»',
    reference: 'متفق عليه',
    english: '"One who is skilled in the Quran is with the noble righteous scribes."',
  },
];

const HadithDisplay = () => {
  const tr = useTr();
  const [current, setCurrent] = React.useState(0);
  React.useEffect(() => {
    const interval = setInterval(() => setCurrent((p) => (p + 1) % HADITHS.length), 5000);
    return () => clearInterval(interval);
  }, []);
  const h = HADITHS[current];
  return (
    <div className="text-center mb-6">
      <p className="text-lg font-bold text-emerald-800 dark:text-emerald-100 leading-loose mb-1" dir="rtl">{h.arabic}</p>
      <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold mb-1" dir="rtl">{h.reference}</p>
      <p className="text-xs text-slate-600 dark:text-white/60 italic">{tr(h.english, '')}</p>
      <div className="flex justify-center gap-1.5 mt-3">
        {HADITHS.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? 'w-5 bg-emerald-500' : 'w-1.5 bg-emerald-900/20 dark:bg-white/30'}`}
          />
        ))}
      </div>
    </div>
  );
};

// Islamic geometric pattern
const IslamicPattern = () => (
  <svg className="absolute inset-0 w-full h-full opacity-[0.04] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="islamic-grid" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M40 0 L80 40 L40 80 L0 40 Z" fill="none" stroke="white" strokeWidth="1"/>
        <path d="M40 10 L70 40 L40 70 L10 40 Z" fill="none" stroke="white" strokeWidth="0.5"/>
        <circle cx="40" cy="40" r="8" fill="none" stroke="white" strokeWidth="0.5"/>
        <path d="M0 0 L20 20 M60 20 L80 0 M0 80 L20 60 M60 60 L80 80" stroke="white" strokeWidth="0.5"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#islamic-grid)"/>
  </svg>
);

const Login = () => {
  const { t } = useTranslation();
  const tr = useTr();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const { showSuccess, showError } = useToast();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await api.post('/auth/login', formData);
      if (response.data.success) {
        const { token, user } = response.data;
        login(token, user);
        showSuccess(t('auth.welcome_back', { name: user?.name }));
        window.location.assign('/dashboard');
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-8 overflow-hidden bg-background">

      <IslamicPattern />

      <div className="absolute top-4 end-4 z-20">
        <LanguageSwitch />
      </div>

      {/* Visual background accents */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-amber-500/5 blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md">

        <div className="flex flex-col items-center mb-6">
          <div className="mb-4 animate-bounce-slow">
            <img src="/ThabatLogo.png" alt="Thabat Logo" className="h-16 w-auto object-contain drop-shadow-2xl" />
          </div>
          <h1 className="text-3xl font-black text-foreground tracking-tighter uppercase mb-2">
            Thabat
          </h1>
          <div className="h-1 w-12 bg-emerald-500 rounded-full"></div>
        </div>

        <div className="mb-6 p-4 bg-emerald-900/10 rounded-3xl border border-[color:var(--theme-border)]">
          <HadithDisplay />
        </div>

        <div className="bg-card/80 border border-[color:var(--theme-border)] rounded-2xl shadow-[0_30px_60px_rgba(0,0,0,0.5)] px-4 py-5 transition-all duration-500 hover:shadow-[0_40px_80px_rgba(0,0,0,0.6)]">
          
          <div className="text-center mb-6">
            <h2 className="text-xl font-black text-foreground uppercase tracking-tight">
              {t('auth.login_title')}
            </h2>
            <p className="mt-2 text-xs font-bold text-slate-500 uppercase tracking-widest">{t('auth.login_subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <style>{`
              .elite-input input {
                height: 52px !important;
                border-radius: 14px !important;
                background: var(--theme-surface-input) !important;
                border: 2px solid transparent !important;
                font-weight: 700 !important;
                font-size: 1rem !important;
                color: var(--theme-text) !important;
                transition: all 0.3s ease !important;
              }
              .elite-input input:focus {
                background: var(--theme-surface-input) !important;
                border-color: #10b981 !important;
                box-shadow: 0 10px 30px rgba(16,185,129,0.1) !important;
              }
              .elite-input label {
                font-weight: 800 !important;
                font-size: 11px !important;
                text-transform: uppercase !important;
                letter-spacing: 0.1em !important;
                color: var(--theme-text-muted) !important;
              }
            `}</style>

            <div className="elite-input">
              <Input label={t('auth.email')} id="email" name="email" type="email"
                required autoComplete="email" placeholder={t('auth.email_placeholder')}
                value={formData.email} onChange={handleChange} icon={<Mail className="h-5 w-5" />}
              />
            </div>
            <div className="elite-input">
              <Input label={t('auth.password')} id="password" name="password" type="password"
                required placeholder={t('auth.password_placeholder')}
                value={formData.password} onChange={handleChange} icon={<Lock className="h-5 w-5" />}
              />
            </div>

            <div className="text-end">
              <Link to="/forgot-password"
                className="text-[11px] font-black text-emerald-600 hover:text-emerald-500 uppercase tracking-widest underline underline-offset-4 decoration-2 decoration-emerald-500/40">
                {tr('Forgot your password?', 'نسيت كلمة السر؟')}
              </Link>
            </div>

            <div className="pt-2">
              <Button type="submit" isLoading={isLoading} disabled={isLoading} className="h-12 w-full bg-white text-zinc-950 hover:bg-slate-100 font-black text-base rounded-xl shadow-xl shadow-black/20 active:scale-95 transition-all uppercase tracking-widest">
                {isLoading ? t('auth.saving') : t('auth.sign_in')}
              </Button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm font-bold text-slate-500 uppercase tracking-tight">
              {tr("Don't have an account?", 'ليس لديك حساب؟')}{' '}
              <Link to="/register"
                className="font-black text-emerald-600 hover:text-emerald-500 transition-colors underline underline-offset-4 decoration-2 decoration-emerald-500/40">
                {t('auth.create_account')}
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-zinc-700 font-bold text-[10px] mt-6 tracking-[0.4em] uppercase">
          ثَبِّتْنَا عَلَى حِفْظِ كِتَابِكَ
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-bold text-[color:var(--theme-text-muted)]">
          <Link
            to="/about"
            className="underline decoration-2 underline-offset-4 hover:text-foreground"
          >
            {tr('About Thabat', 'عن ثبات')}
          </Link>
          <span aria-hidden="true" className="text-[color:var(--theme-text-soft)]">·</span>
          <Link
            to="/suggest"
            className="underline decoration-2 underline-offset-4 hover:text-foreground"
          >
            {tr('Have a suggestion?', 'عندك اقتراح؟')}
          </Link>
          <span aria-hidden="true" className="text-[color:var(--theme-text-soft)]">·</span>
          <a
            href="https://github.com/khalidsamy"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <GithubMark className="h-3.5 w-3.5" />
            {tr('Built by Khalid Samy', 'صنعه خالد سامي')}
          </a>
        </div>
      </div>
    </div>
  );
};

export default Login;
