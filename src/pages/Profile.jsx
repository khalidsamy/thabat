import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { User, Lock, Mail, Save, KeyRound, CheckCircle, CalendarCheck, Download, Sparkles as SparklesIcon, Trophy as TrophyIcon, FileText, Trash2, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Input from '../components/Input';
import Button from '../components/Button';
import { BADGES, getUnlockedBadges, getBadgeProgress } from '../utils/AchievementEngine';
import { useTranslation } from 'react-i18next';
import { generateProgressReport } from '../utils/ReportGenerator';
import ExamHistoryModal from '../components/ExamHistoryModal';
import { useTr } from '../i18n/tr';

const Profile = () => {
  const tr = useTr();
  const { user: authUser, updateUser, login, logout } = useContext(AuthContext);
  const context = useOutletContext() || {};
  const { progress, user: contextUser } = context;
  const user = contextUser || authUser;
  
  const { showSuccess, showError } = useToast();
  const { t, i18n } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);
  const [isExamHistoryOpen, setIsExamHistoryOpen] = useState(false);
  const isArabic = i18n.language === 'ar';
  const examsPassed = user?.examStats?.passed || 0;
  const examsFailed = user?.examStats?.failed || 0;
  const examsTotal = examsPassed + examsFailed;
  const examRate = examsTotal > 0 ? Math.round((examsPassed / examsTotal) * 100) : 0;

  const handleExportJourney = async () => {
    setIsExporting(true);
    try {
      await generateProgressReport(user, progress, t, i18n.language === 'ar');
      showSuccess(i18n.language === 'ar' ? 'تم تصدير رحلتك بنجاح!' : 'Journey exported successfully!');
    } catch (e) {
       showError(tr('Export failed', 'تعذّر التصدير'));
    } finally {
       setIsExporting(false);
    }
  };

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [revisionIntensity, setRevisionIntensity] = useState(user?.revisionIntensity || 'HIZB');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get('/user/profile');
      if (res.data.success) {
        setName(res.data.user.name);
        setEmail(res.data.user.email);
        setRevisionIntensity(res.data.user.revisionIntensity || 'HIZB');
      }
    } catch (err) {
      showError(err.message);
    }
  }, [showError]);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const handleProfileSave = useCallback(async (e) => {
    if (e) e.preventDefault();
    if (!name.trim()) {
      showError(tr('Name cannot be empty.', 'لا يمكن أن يكون الاسم فارغًا.'));
      return;
    }
    setIsSavingProfile(true);
    try {
      // Endpoint is now PATCH as per latest backend updates
      const res = await api.patch('/user/profile', { 
        name: name.trim(),
        revisionIntensity
      });
      if (res.data.success) {
        updateUser(res.data.user);
        showSuccess(tr('Profile and Mission plan updated!', 'تم تحديث الملف الشخصي وخطة المهمة!'));
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsSavingProfile(false);
    }
  }, [name, revisionIntensity, showError, showSuccess, updateUser]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passwords;

    if (!currentPassword || !newPassword || !confirmPassword) {
      showError(tr('Please fill in all password fields.', 'املأ جميع حقول كلمة المرور.'));
      return;
    }
    if (newPassword.length < 6) {
      showError(tr('New password must be at least 6 characters.', 'يجب أن تكون كلمة المرور الجديدة 6 أحرف على الأقل.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      showError(tr('New passwords do not match.', 'كلمتا المرور الجديدتان غير متطابقتين.'));
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await api.put('/user/password', { currentPassword, newPassword });
      if (res.data.success) {
        showSuccess(tr('Password changed successfully!', 'تم تغيير كلمة المرور بنجاح!'));
        // Every other device was signed out by the change. This one keeps the
        // session it already had by taking the fresh token in the response.
        if (res.data.token) login(res.data.token, user);
        setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handlePasswordInput = (e) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();

    if (!deletePassword) {
      showError(tr('Enter your password to confirm.', 'اكتب كلمة المرور للتأكيد.'));
      return;
    }

    if (!deleteConfirmed) {
      showError(tr(
        'Tick the box to confirm you understand this cannot be undone.',
        'علّم على المربع لتأكيد إنك فاهم إن الخطوة دي مش بترجع.',
      ));
      return;
    }

    setIsDeleting(true);
    try {
      const res = await api.delete('/user/account', { data: { password: deletePassword } });
      if (res.data.success) {
        showSuccess(tr('Your account has been deleted.', 'تم حذف حسابك.'));
        logout();
        window.location.assign('/login');
      }
    } catch (err) {
      showError(err.response?.data?.message || err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="bg-background pb-4 animate-fade-in">
      <div className="max-w-2xl mx-auto">

        {/* Page Header */}
        <div className="mb-4">
          <h1 className="text-xl font-bold text-foreground tracking-tight mb-2">
            {tr('Account Settings', 'إعدادات الحساب')}
          </h1>
          <p className="text-sm font-bold text-[color:var(--theme-text-muted)] uppercase tracking-widest leading-relaxed">
            {tr('Manage your personal data and Hifz commitment.', 'أدر بياناتك الشخصية والتزامك في الحفظ.')}
          </p>
        </div>

        {/* Basic Info */}
        <div className="bg-[color:var(--theme-surface-raised)] rounded-2xl border border-[color:var(--theme-border)]  mb-4 overflow-hidden transition-all duration-300">
          <div className="flex items-center justify-between px-4 py-4 border-b border-[color:var(--theme-border)] bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/10 rounded-2xl">
                <SparklesIcon className="h-6 w-6 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">{tr('Personal Information', 'المعلومات الشخصية')}</h2>
                <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mt-1">{tr('Manage your identity and export progress', 'أدر هويتك وصدّر تقدمك')}</p>
              </div>
            </div>
            <button
               onClick={handleExportJourney}
               disabled={isExporting}
               className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 hover:bg-emerald-500 hover:text-zinc-950 transition-all text-[10px] font-black uppercase tracking-widest disabled:opacity-50"
            >
               {isExporting ? <div className="h-3 w-3 border-2 border-emerald-400 border-t-transparent animate-spin rounded-full" /> : <Download className="h-3.5 w-3.5" />}
               {isExporting ? tr('Exporting...', 'جارٍ التصدير...') : tr('Export Journey', 'صدّر الرحلة')}
            </button>
          </div>

          <form onSubmit={handleProfileSave} className="px-4 py-5 space-y-4">
            <Input
              label={tr('Full Name', 'الاسم الكامل')}
              id="name"
              name="name"
              type="text"
              required
              placeholder={tr('Your full name', 'اسمك الكامل')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              icon={<User className="h-5 w-5" />}
              className="h-14 font-bold"
            />

            <div className="mb-5">
              <label htmlFor="profile-7028" className="block text-sm font-semibold tracking-wide text-foreground mb-1.5">
                {tr('Email Address', 'البريد الإلكتروني')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-[color:var(--theme-text-muted)]">
                  <Mail className="h-4 w-4" />
                </div>
                <input id="profile-7028"
                  type="email"
                  value={email}
                  disabled
                  className="appearance-none block w-full py-3.5 ps-11 pe-4 border rounded-xl shadow-sm bg-[color:var(--theme-surface-muted)] text-foreground text-sm border-[color:var(--theme-border)] cursor-not-allowed opacity-70"
                />
              </div>
              <p dir="ltr" className="mt-1.5 text-xs text-[color:var(--theme-text-muted)] opacity-70">
                {tr('Email cannot be changed for security reasons.', 'لا يمكن تغيير البريد الإلكتروني لأسباب أمنية.')}
              </p>
            </div>

            <div className="pt-1">
              <Button type="submit" isLoading={isSavingProfile} disabled={isSavingProfile} className="sm:w-auto px-8 bg-white text-zinc-950 font-black hover:bg-slate-100">
                <Save className="h-4 w-4 me-2" />
                {isSavingProfile ? tr('Saving...', 'جارٍ الحفظ...') : tr('Save Changes', 'حفظ التغييرات')}
              </Button>
            </div>
          </form>
        </div>

        {/* Revision Plan Selection - Sheikh Alaa methodology */}
        <div className="bg-[color:var(--theme-surface-raised)] rounded-2xl border border-[color:var(--theme-border)]  mb-4 overflow-hidden transition-all duration-300">
          
          <div className="flex items-center gap-3 px-4 py-4 border-b border-[color:var(--theme-border)] bg-emerald-900/10">
            <div className="p-3 bg-emerald-900/40 rounded-2xl">
              <CalendarCheck className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground uppercase tracking-tight">{tr('Mission Goal', 'هدف المهمة')} ({tr('Daily Wird', 'الورد اليومي')})</h2>
              <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mt-1">{tr('Select your daily revision intensity', 'اختر كثافة مراجعتك اليومية')}</p>
            </div>
          </div>

          <div className="px-4 py-5 transition-all duration-300">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              {[
                { val: 'HIZB', label: 'Balanced', labelAr: 'متوازن (حزب/يوم)', sub: '1/2 Juz Daily', subAr: 'نصف جزء يوميًا', color: 'emerald' },
                { val: '1_JUZ', label: 'Strong', labelAr: 'قوي (جزء/يوم)', sub: '1 Juz Daily', subAr: 'جزء يوميًا', color: 'blue' },
                { val: '2_JUZ', label: 'Intensive', labelAr: 'مكثّف (جزئين/يوم)', sub: '2 Juz Daily', subAr: 'جزءان يوميًا', color: 'amber' },
                { val: 'RUB_EL_HIZB', label: 'Light', labelAr: 'خفيف (ربع/يوم)', sub: '1/4 Hizb Daily', subAr: 'ربع حزب يوميًا', color: 'slate' }
              ].map((plan) => (
                <button
                  key={plan.val}
                  type="button"
                  onClick={() => setRevisionIntensity(plan.val)}
                  className={`relative p-5 rounded-2xl border-2 text-start transition-all duration-300 group ${
                    revisionIntensity === plan.val 
                      ? 'border-emerald-500 bg-[color:var(--theme-accent-soft)] shadow-lg' 
                      : 'border-[color:var(--theme-border)] bg-white/5 hover:border-[color:var(--theme-border)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className={`text-sm font-black ${revisionIntensity === plan.val ? 'text-emerald-400' : 'text-foreground'}`}>
                        {tr(plan.label, plan.labelAr)}
                    </h4>
                    {revisionIntensity === plan.val && (
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                    )}
                  </div>
                  <p className="text-[9px] font-bold text-[color:var(--theme-text-muted)] mt-1 uppercase tracking-widest">{tr(plan.sub, plan.subAr)}</p>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <Button onClick={handleProfileSave} isLoading={isSavingProfile} disabled={isSavingProfile} className="h-16 px-10 bg-white text-zinc-950 rounded-2xl font-black  transition-all active:scale-95 hover:bg-slate-100">
                <Save className="h-5 w-5 me-3" />
                {isSavingProfile ? tr('Saving Plan...', 'جارٍ حفظ الخطة...') : tr('Update Review Plan', 'حدّث خطة المراجعة')}
              </Button>
            </div>
          </div>
        </div>

        {/* Hifz Mastery Achievements */}
        <div className="bg-[color:var(--theme-surface-raised)] rounded-2xl border border-[color:var(--theme-border)]  mb-4 overflow-hidden transition-all duration-300">
          <div className="flex items-center gap-3 px-4 py-4 border-b border-[color:var(--theme-border)] bg-amber-900/10">
            <div className="p-3 bg-amber-900/40 rounded-2xl">
              <TrophyIcon className="h-6 w-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground uppercase tracking-tight">{tr('Hifz Achievements', 'إنجازات الحفظ')}</h2>
              <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mt-1">{tr('Your spiritual milestones and honors', 'محطاتك وأوسمتك الإيمانية')}</p>
            </div>
          </div>

          <div className="px-4 py-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              {BADGES.map((badge) => {
                const isUnlocked = badge.requirement(user, progress);
                const perc = getBadgeProgress(badge.id, user, progress);
                const Icon = badge.icon;
                
                return (
                  <div key={badge.id} className="relative group flex flex-col items-center text-center">
                    {/* Badge Icon */}
                    <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center relative z-10 transition-all duration-700 ${
                      isUnlocked 
                        ? `bg-${badge.color}-500/20 border-2 border-${badge.color}-500 shadow-[0_0_20px_rgba(0,0,0,0.3)]` 
                        : 'bg-white/5 border border-[color:var(--theme-border)] grayscale opacity-40'
                    }`}>
                      <Icon className={`w-8 h-8 sm:w-10 sm:h-10 ${isUnlocked ? `text-${badge.color}-400` : 'text-[color:var(--theme-text-muted)]'}`} />
                      
                      {/* Unlock Glow */}
                      {isUnlocked && (
                        <div className={`absolute inset-0 rounded-full blur-xl opacity-20 bg-${badge.color}-500 animate-pulse`} />
                      )}
                    </div>

                    {/* Progress Ring for Locked Badges */}
                    {!isUnlocked && (
                      <div className="absolute top-0 w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
                         <svg className="w-full h-full -rotate-90">
                            <circle
                               cx="50%" cy="50%" r="48%"
                               stroke="currentColor" strokeWidth="2" fill="transparent"
                               className="text-white/5"
                            />
                            <circle
                               cx="50%" cy="50%" r="48%"
                               stroke="currentColor" strokeWidth="2" fill="transparent"
                               strokeDasharray="300"
                               strokeDashoffset={300 - (3 * perc)}
                               className="text-emerald-500/20"
                            />
                         </svg>
                      </div>
                    )}

                    <div className="mt-4 space-y-1">
                      <h4 className={`text-xs sm:text-sm font-black uppercase tracking-tight ${isUnlocked ? 'text-white' : 'text-slate-600'}`}>
                        {t(badge.nameKey)}
                      </h4>
                      <p className="text-[9px] font-bold text-[color:var(--theme-text-muted)] leading-tight px-1 uppercase tracking-tighter">
                        {t(badge.descKey)}
                      </p>
                    </div>

                    {/* Locked Requirement Tooltip */}
                    {!isUnlocked && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-[color:var(--theme-surface-muted)] border border-[color:var(--theme-border)] p-2 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 w-32 border-b-2 border-b-emerald-500">
                        <p className="text-[9px] font-black text-emerald-500 uppercase mb-1">{tr('Requirement', 'المطلوب')}</p>
                        <p className="text-[10px] text-white font-medium">{tr(`${badge.goal - badge.current(user, progress)} more to go`, `باقي ${badge.goal - badge.current(user, progress)}`)}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="bg-[color:var(--theme-surface-raised)] rounded-2xl border border-[color:var(--theme-border)]  mb-4 overflow-hidden transition-all duration-300">
          
          <div className="flex items-center gap-3 px-4 py-4 border-b border-[color:var(--theme-border)] bg-sky-900/10">
            <div className="p-3 bg-sky-900/40 rounded-2xl">
              <SparklesIcon className="h-6 w-6 text-sky-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground uppercase tracking-tight">{tr('Exam Readiness', 'الجاهزية للاختبار')}</h2>
              <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mt-1">{tr('Random test performance history', 'سجل أداء الاختبارات العشوائية')}</p>
            </div>
          </div>

          <div className="px-4 py-5">
            <div className="grid grid-cols-2 gap-6 mb-8">
               <div className="p-6 bg-white/[0.03] rounded-2xl border border-[color:var(--theme-border)] text-center">
                  <p className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mb-1">{tr('Total Tests', 'إجمالي الاختبارات')}</p>
                  <p className="text-xl font-bold text-white">{examsTotal}</p>
               </div>
               <div className="p-6 bg-white/[0.03] rounded-2xl border border-[color:var(--theme-border)] text-center">
                  <p className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mb-1">{tr('Success Rate', 'نسبة النجاح')}</p>
                  <p className="text-xl font-bold text-emerald-400">
                    {examRate}%
                  </p>
               </div>
            </div>

            {user?.examHistory?.length > 0 ? (
              <div className="space-y-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest">{tr('Recent Attempts', 'المحاولات الأخيرة')}</p>
                  <button
                    type="button"
                    onClick={() => setIsExamHistoryOpen(true)}
                    className="text-[10px] font-black uppercase tracking-widest text-emerald-400 transition hover:text-emerald-300"
                  >
                    {isArabic ? 'كل المحاولات' : 'View all'}
                  </button>
                </div>
                {user.examHistory.slice(-3).reverse().map((exam, i) => (
                   <div key={i} className="flex items-center justify-between p-4 bg-white/[0.02] rounded-xl border border-[color:var(--theme-border)]">
                      <div className="flex items-center gap-3">
                         <div className={`w-2 h-2 rounded-full ${exam.status === 'PASSED' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                         <span className="text-xs font-bold text-white">{exam.surah}</span>
                         <span className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase">Juz {exam.juz}</span>
                      </div>
                      <span className="text-[9px] font-black text-slate-600">
                        {new Date(exam.date).toLocaleDateString()}
                      </span>
                   </div>
                ))}
              </div>
            ) : (
                <div className="text-center py-4">
                   <p className="text-xs font-bold text-[color:var(--theme-text-muted)]">{tr('No exams taken yet. Test your stability on the Progress page!', 'لا توجد اختبارات بعد. اختبر ثباتك من صفحة التقدم!')}</p>
                   <button
                     type="button"
                     onClick={() => setIsExamHistoryOpen(true)}
                     className="mt-4 text-[10px] font-black uppercase tracking-widest text-emerald-400 transition hover:text-emerald-300"
                   >
                     {isArabic ? 'سجل الاختبارات' : 'Exam history'}
                   </button>
                </div>
            )}
          </div>
        </div>

        {/* Security Settings */}
        <div className="bg-[color:var(--theme-surface-raised)] rounded-2xl border border-[color:var(--theme-border)]  overflow-hidden transition-all duration-300">

          <div className="flex items-center gap-3 px-4 py-4 border-b border-[color:var(--theme-border)] bg-amber-900/10">
            <div className="p-3 bg-amber-900/40 rounded-2xl">
              <KeyRound className="h-6 w-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground uppercase tracking-tight">{tr('Security', 'الأمان')}</h2>
              <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mt-1">{tr('Change your account password', 'غيّر كلمة مرور حسابك')}</p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="px-4 py-5 space-y-4">
            <Input
              label={tr('Current Password', 'كلمة المرور الحالية')}
              id="currentPassword"
              name="currentPassword"
              type="password"
              required
              placeholder={tr('Enter your current password', 'أدخل كلمة المرور الحالية')}
              value={passwords.currentPassword}
              onChange={handlePasswordInput}
              icon={<Lock className="h-5 w-5" />}
              className="h-14 font-bold"
            />
            <Input
              label={tr('New Password', 'كلمة المرور الجديدة')}
              id="newPassword"
              name="newPassword"
              type="password"
              required
              placeholder={tr('Min. 6 characters', '6 أحرف على الأقل')}
              value={passwords.newPassword}
              onChange={handlePasswordInput}
              icon={<Lock className="h-5 w-5" />}
              className="h-14 font-bold"
            />
            <Input
              label={tr('Confirm New Password', 'تأكيد كلمة المرور الجديدة')}
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              placeholder={tr('Repeat new password', 'أعد كلمة المرور الجديدة')}
              value={passwords.confirmPassword}
              onChange={handlePasswordInput}
              icon={<CheckCircle className="h-5 w-5" />}
              className="h-14 font-bold"
            />

            <div className="pt-2">
              <Button type="submit" isLoading={isChangingPassword} disabled={isChangingPassword} className="h-16 px-10 bg-white text-zinc-950 rounded-2xl font-black  transition-all active:scale-95 hover:bg-slate-100">
                <KeyRound className="h-5 w-5 me-3" />
                {isChangingPassword ? tr('Changing...', 'جارٍ التغيير...') : tr('Change Password', 'تغيير كلمة المرور')}
              </Button>
            </div>
          </form>
        </div>

        {/* Delete account */}
        <div className="bg-[color:var(--theme-surface-raised)] rounded-2xl border border-[color:var(--theme-rose-ink)] overflow-hidden transition-all duration-300 mt-4">

          <div className="flex items-center gap-3 px-4 py-4 border-b border-[color:var(--theme-border)] bg-rose-900/10">
            <div className="p-3 bg-rose-900/40 rounded-2xl">
              <AlertTriangle className="h-6 w-6 text-[color:var(--theme-rose-ink)]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground uppercase tracking-tight">{tr('Delete account', 'حذف الحساب')}</h2>
              <p className="text-[10px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mt-1">{tr('Removes your account and everything in it', 'بيمسح حسابك وكل حاجة جوّاه')}</p>
            </div>
          </div>

          <form onSubmit={handleDeleteAccount} className="px-4 py-5 space-y-4">
            <p className="text-sm text-[color:var(--theme-text-muted)] leading-relaxed">
              {tr(
                'Your progress, your recitations, your saved mistakes and your conversations with the assistant are deleted with the account. Nothing is kept and nothing can be restored afterwards.',
                'تقدّمك وتسميعك وأخطاؤك المحفوظة ومحادثاتك مع المساعد بيتمسحوا مع الحساب. مفيش حاجة بتتحفظ ومفيش حاجة بترجع بعد كده.',
              )}
            </p>

            <Input
              label={tr('Your password', 'كلمة المرور')}
              id="deletePassword"
              name="deletePassword"
              type="password"
              required
              placeholder={tr('Enter your password', 'اكتب كلمة المرور')}
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              icon={<Lock className="h-5 w-5" />}
              className="h-14 font-bold"
            />

            <label className="flex items-start gap-3 text-sm text-[color:var(--theme-text-muted)]">
              <input
                type="checkbox"
                checked={deleteConfirmed}
                onChange={(e) => setDeleteConfirmed(e.target.checked)}
                className="mt-1 h-4 w-4 accent-rose-600"
              />
              <span>{tr('I understand this cannot be undone.', 'فاهم إن الخطوة دي مش بترجع.')}</span>
            </label>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isDeleting}
                className="h-14 px-8 rounded-2xl font-black border border-[color:var(--theme-rose-ink)] text-[color:var(--theme-rose-ink)] transition-all active:scale-95 disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-3">
                  <Trash2 className="h-5 w-5" />
                  {isDeleting ? tr('Deleting...', 'جارٍ الحذف...') : tr('Delete my account', 'احذف حسابي')}
                </span>
              </button>
            </div>
          </form>
        </div>

      </div>

      <ExamHistoryModal
        isOpen={isExamHistoryOpen}
        onClose={() => setIsExamHistoryOpen(false)}
        examHistory={user?.examHistory || []}
        examStats={user?.examStats || {}}
        isArabic={isArabic}
      />
    </div>
  );
};

export default Profile;
