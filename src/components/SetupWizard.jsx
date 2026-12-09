import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion'; 
import { Check, ChevronRight, Target, BookOpen, Flame, Compass, Sparkles, Trophy, ListRestart, ArrowDown01, ArrowUp10 } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useTranslation } from 'react-i18next';
import { useTr } from '../i18n/tr';
import Button from './Button';

/**
 * Multi-step onboarding wizard for new Quran students.
 * Captures hifz status, preferred direction (Mashriq vs Maghrib logic), and intensity.
 * Persists profile completion to trigger the main dashboard experience.
 */
const SetupWizard = ({ user, onComplete }) => {
  // --- STATE ---
  const [step, setStep] = useState(1);
  // Set by the register screen so a brand-new account is greeted by name.
  const [welcomeName] = useState(() => {
    try {
      const name = sessionStorage.getItem('thabat_welcome');
      if (name) sessionStorage.removeItem('thabat_welcome');
      return name || '';
    } catch {
      return '';
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showSuccess, showError } = useToast();
  const { i18n } = useTranslation();
  const tr = useTr();
  const isAr = i18n.language === 'ar';
  
  const [formData, setFormData] = useState({
    hifzStatus: { juzCount: null, surahs: [] },
    hifzDirection: 'START_FROM_BEGINNING', // Standard forward path
    currentGoal: null,
    dailyCapacity: { pages: 1, lines: 0 },
    revisionIntensity: 'HIZB'
  });

  const totalSteps = 5;

  // --- NAVIGATION ---
  const handleNext = () => {
    if (step < totalSteps && isStepValid()) setStep(s => s + 1);
    else if (step === totalSteps && isStepValid()) handleSubmit();
  };

  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
  };

  // --- LOGIC ---
  const setJuzCount = (val) => {
    setFormData(d => ({ 
      ...d, 
      hifzStatus: { 
        ...(d.hifzStatus || { surahs: [] }), 
        juzCount: val 
      } 
    }));
  };

  const setHifzDirection = (dir) => {
    setFormData(d => ({ ...d, hifzDirection: dir }));
  };

  const setCurrentGoal = (id) => {
    setFormData(d => ({ ...d, currentGoal: id }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.patch('/user/profile', {
        ...formData,
        setupCompleted: true
      });
      if (res.data.success) {
        showSuccess(tr('Your Quran journey is ready. Bismillah.', 'رحلتك في حفظ القرآن جاهزة! بسم الله.'));
        if (typeof onComplete === 'function') onComplete(res.data.user);
      }
    } catch (err) {
      showError(err.message || tr('Could not finish the setup.', 'فشل في إكمال الإعداد.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStepValid = () => {
    switch(step) {
      case 1: return formData.hifzStatus?.juzCount !== null;
      case 2: return formData.hifzDirection !== null;
      case 3: return formData.currentGoal !== null;
      case 4: return formData.dailyCapacity?.pages > 0 && formData.revisionIntensity;
      default: return true;
    }
  };

  // --- RENDER HELPERS ---
  const renderProgress = () => (
    <div className="flex gap-2 mb-10" dir="rtl">
      {[...Array(totalSteps)].map((_, i) => (
        <div 
          key={i} 
          className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
            i + 1 <= step ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]' : 'bg-white/10'
          }`} 
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 pb-28">
      <motion.div 
        layout
        className="glass-card w-full max-w-xl rounded-[2.5rem] p-6 sm:p-12 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-64 h-64 bg-emerald-500/5 blur-[100px] rounded-full -ml-32 -mt-32" />
        
        {welcomeName && (
          <div className="relative mb-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-5 text-center">
            <p className="text-lg font-black text-foreground">
              {isAr ? `أهلاً بك يا ${welcomeName} 👋` : `Welcome, ${welcomeName} 👋`}
            </p>
            <p className="mt-1 text-xs font-bold text-[var(--theme-text-muted)]">
              {tr('Let us finish your profile in four short steps, then we begin together.', 'لنكمل ملفك في أربع خطوات قصيرة، ثم نبدأ معًا.')}
            </p>
          </div>
        )}

        {renderProgress()}

        <AnimatePresence mode="wait">
          {/* Step 1: Hifz Assessment */}
          {step === 1 && (
            <motion.div 
              key="step1" 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              <div className="space-y-3">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                  <Compass className="h-8 w-8 text-emerald-500" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-foreground leading-tight">{tr('How much have you memorized so far?', 'ما هو مقدار حفظك الحالي؟')}</h2>
                <p className="text-sm text-[var(--theme-text-muted)] font-medium">{tr('Tell us how far you have come in memorizing the Quran so we can build your plan.', 'أخبرنا بمدى إنجازك في حفظ القرآن الكريم حتى نتمكن من بناء خطتك.')}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'مبتدئ', labelEn: 'Beginner', desc: '0-2 جزء', descEn: '0-2 juz', val: 0 },
                  { label: 'متوسط', labelEn: 'Intermediate', desc: '5+ أجزاء', descEn: '5+ juz', val: 5 },
                  { label: 'متقدم', labelEn: 'Advanced', desc: '15+ جزءاً', descEn: '15+ juz', val: 15 },
                  { label: 'خاتم (حافظ)', labelEn: 'Hafiz', desc: 'القرآن كاملاً (30 جزء)', descEn: 'The whole Quran (30 juz)', val: 30 }
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setJuzCount(opt.val)}
                    className={`text-start p-6 rounded-3xl border-2 transition-all active:scale-[0.98] ${
                      formData?.hifzStatus?.juzCount === opt.val 
                        ? 'border-emerald-500 bg-emerald-500/10 shadow-xl shadow-emerald-500/10' 
                        : 'border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-white/10'
                    }`}
                  >
                    <p className="font-black text-foreground">{isAr ? opt.label : opt.labelEn}</p>
                    <p dir={isAr ? 'rtl' : 'ltr'} className="text-xs text-slate-500 mt-1 font-bold">{isAr ? opt.desc : opt.descEn}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 2: Hifz Path Selection */}
          {step === 2 && (
            <motion.div 
              key="step2" 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              <div className="space-y-3">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                  <ListRestart className="h-8 w-8 text-emerald-500" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-foreground leading-tight">{tr('Which way do you memorize?', 'ما هو مسار حفظك المفضل؟')}</h2>
                <p className="text-sm text-[var(--theme-text-muted)] font-medium">{tr('Choose the direction you follow for your new memorization.', 'حدد الاتجاه الذي تتبعه في حفظك الجديد.')}</p>
              </div>

              <div className="space-y-4">
                {[
                  { id: 'START_FROM_BEGINNING', label: 'من البداية (الفاتحة/البقرة)', labelEn: 'From the beginning (Al-Fatiha / Al-Baqara)', desc: 'الحفظ بالترتيب التقليدي للمصحف.', descEn: 'Memorizing in the traditional order of the mushaf.', Icon: ArrowDown01 },
                  { id: 'START_FROM_END', label: 'من النهاية (جزء عم)', labelEn: 'From the end (Juz Amma)', desc: 'الحفظ من قصار السور صعوداً.', descEn: 'Memorizing the short surahs first, working upwards.', Icon: ArrowUp10 }
                ].map(({ id, label, labelEn, desc, descEn, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setHifzDirection(id)}
                    className={`w-full flex items-center gap-6 p-6 rounded-3xl border-2 transition-all text-start ${
                      formData?.hifzDirection === id 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-white/10'
                    }`}
                  >
                    <div className="w-12 h-12 bg-[var(--theme-surface-muted)] rounded-2xl flex items-center justify-center">
                      <Icon className={`h-6 w-6 ${formData?.hifzDirection === id ? 'text-emerald-500' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <p className="font-black text-foreground">{isAr ? label : labelEn}</p>
                      <p className="text-sm text-slate-500 font-medium">{isAr ? desc : descEn}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 3: Performance Focus */}
          {step === 3 && (
            <motion.div 
              key="step3" 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              <div className="space-y-3">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                  <Target className="h-8 w-8 text-emerald-500" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-foreground leading-tight">{tr('What is your main goal?', 'ما هو هدفك الأساسي؟')}</h2>
                <p className="text-sm text-[var(--theme-text-muted)] font-medium">{tr('Pick the main focus of your schedule at this stage.', 'اختر التركيز الرئيسي لجدولك في هذه المرحلة.')}</p>
              </div>

              <div className="space-y-4">
                {[
                  { id: 'MEMORIZING_NEW', label: 'حفظ جديد', labelEn: 'New memorization', desc: 'التركيز على إضافة سور وآيات جديدة لذاكرتك.', descEn: 'Focus on adding new surahs and verses to your memory.', Icon: Flame },
                  { id: 'REVIEWING_OLD', label: 'تثبيت المراجعة', labelEn: 'Firm up revision', desc: 'التركيز المكثف على تقوية المحفوظ السابق.', descEn: 'Concentrate on strengthening what you memorized before.', Icon: BookOpen }
                ].map(({ id, label, labelEn, desc, descEn, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setCurrentGoal(id)}
                    className={`w-full flex items-center gap-6 p-6 rounded-3xl border-2 transition-all text-start ${
                      formData?.currentGoal === id 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-white/10'
                    }`}
                  >
                    <div className="w-12 h-12 bg-[var(--theme-surface-muted)] rounded-2xl flex items-center justify-center">
                      <Icon className={`h-6 w-6 ${formData?.currentGoal === id ? 'text-emerald-500' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <p className="font-black text-foreground">{isAr ? label : labelEn}</p>
                      <p className="text-sm text-slate-500 font-medium">{isAr ? desc : descEn}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 4: Revision Intensity */}
          {step === 4 && (
            <motion.div 
              key="step4" 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              <div className="space-y-3">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                  <Flame className="h-8 w-8 text-emerald-500" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-foreground leading-tight">{tr('Set your daily pace', 'حدد وتيرة إنجازك')}</h2>
                <p className="text-sm text-[var(--theme-text-muted)] font-medium">{tr('How much can you commit to each day of review?', 'ما هو مقدار الورد الذي يمكنك الالتزام به يومياً في (المراجعة)؟')}</p>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-4 px-1">{tr('Revision intensity (daily portion)', 'شدة المراجعة (الورد اليومي)')}</p>
                  <select 
                    value={formData?.revisionIntensity || 'HIZB'}
                    onChange={(e) => setFormData(d => ({ ...d, revisionIntensity: e.target.value }))}
                    className="w-full bg-[var(--theme-surface-muted)] border-2 border-[var(--theme-border)] rounded-2xl p-5 text-foreground font-bold outline-none focus:border-emerald-500 transition-all cursor-pointer appearance-none"
                  >
                    <option value="HIZB" className="bg-slate-900">{tr('1 hizb a day (balanced)', '1 حزب / يوم (متوازن)')}</option>
                    <option value="1_JUZ" className="bg-slate-900">{tr('1 juz a day (strong)', '1 جزء / يوم (قوي)')}</option>
                    <option value="2_JUZ" className="bg-slate-900">{tr('2 juz a day (intensive)', '2 جزء / يوم (مكثف)')}</option>
                    <option value="RUB_EL_HIZB" className="bg-slate-900">{tr('1 quarter a day (light)', '1 ربع / يوم (خفيف)')}</option>
                    <option value="NONE" className="bg-slate-900">{tr('No revision plan (not recommended)', 'لا يوجد خطة مراجعة (غير مستحسن)')}</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 5: Final Confirmation */}
          {step === 5 && (
            <motion.div 
              key="step5" 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8 text-center"
            >
              <div className="space-y-3">
                <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
                  <Trophy className="h-10 w-10 text-emerald-500" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-foreground">{tr('Consistency is the secret of success', 'الاستمرارية سر النجاح')}</h2>
                <p className="text-sm text-[var(--theme-text-muted)] leading-relaxed font-medium">
                  {tr('"The deeds most beloved to Allah are those done consistently, even if they are small."', '"أحب الأعمال إلى الله أدومها وإن قل."')}
                </p>
              </div>

              <div className="surface-inset p-8 rounded-[2rem] text-start border border-[var(--theme-border)] bg-white/[0.02]">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500/80 mb-6">{tr('Summary of your starting plan', 'ملخص خطتك الأولية')}</p>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Check className="h-5 w-5 text-emerald-500" />
                    <span className="text-foreground font-bold">{isAr ? `المحفوظ الحالي: ${formData?.hifzStatus?.juzCount || 0} جزء.` : `Current memorization: ${formData?.hifzStatus?.juzCount || 0} juz.`}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <Check className="h-5 w-5 text-emerald-500" />
                    <span className="text-foreground font-bold">{isAr ? `المسار: ${formData?.hifzDirection === 'START_FROM_BEGINNING' ? 'من البداية' : 'من جزء عم'}.` : `Path: ${formData?.hifzDirection === 'START_FROM_BEGINNING' ? 'From the beginning' : 'From Juz Amma'}.`}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <Check className="h-5 w-5 text-emerald-500" />
                    <span className="text-foreground font-bold">{isAr ? `التركيز: ${formData?.currentGoal === 'MEMORIZING_NEW' ? 'حفظ جديد' : 'تثبيت المراجعة'}.` : `Focus: ${formData?.currentGoal === 'MEMORIZING_NEW' ? 'New memorization' : 'Firm up revision'}.`}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Navigation */}
        <div className="mt-12 flex gap-4">
          <button
            onClick={handleNext}
            disabled={isSubmitting || !isStepValid()}
            className={`flex-[2] py-5 rounded-2xl bg-emerald-500 text-foreground font-black uppercase tracking-[0.2em] shadow-xl shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-3 ${isSubmitting || !isStepValid() ? 'opacity-40 grayscale-[0.5] pointer-events-none' : 'hover:bg-emerald-600'}`}
          >
            {isSubmitting ? (
              <span className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                {step === totalSteps ? tr('Start the journey', 'إبداء الرحلة') : tr('Confirm', 'تأكيد')}
                <ChevronRight className={`h-5 w-5 ${step === totalSteps ? 'hidden' : ''} -scale-x-100`} />
              </>
            )}
          </button>
          
          {step > 1 && (
            <button
              onClick={handleBack}
              className="flex-1 py-5 rounded-2xl bg-[var(--theme-surface-muted)] text-[var(--theme-text-muted)] font-black uppercase tracking-[0.2em] hover:bg-white/10 transition-all"
            >
              {tr('Back', 'رجوع')}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default SetupWizard;
