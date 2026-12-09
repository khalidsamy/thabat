import React from 'react';
import { motion } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import { TrendingUp, BookOpen, Flame, CalendarCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';
import ProgressChart from '../../components/ProgressChart';
import AchievementBadges from '../../components/AchievementBadges';
import HifzProgress from '../../components/HifzProgress';
import { REVISION_PLANS, planLabelOf } from '../../utils/RevisionEngine';
import { AlertCircle, History, ShieldAlert, FileText, Download } from 'lucide-react';
import ExamModal from '../../components/ExamModal';
import { useState } from 'react';
import { generateProgressReport } from '../../utils/ReportGenerator';
import { useToast } from '../../context/ToastContext';
import MasteryHeatmap from '../../components/MasteryHeatmap';
import { generateShareCard } from '../../utils/ShareCard';
import { Share2 } from 'lucide-react';
import { useTr } from '../../i18n/tr';

const Progress = (props) => {
  const tr = useTr();
  const { t, i18n } = useTranslation();
  const [isExamOpen, setIsExamOpen] = useState(false);
  const context = useOutletContext() || {};
  const { progress, user, refreshKey, itemVariants, refreshData } = {
    progress: {}, 
    user: {},
    ...context, 
    ...props 
  };

  const { showSuccess, showError } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const handleShareCard = async () => {
    setIsSharing(true);
    try {
      const result = await generateShareCard({
        user,
        progress,
        isArabic: i18n.language === 'ar',
        locale: i18n.language === 'ar' ? 'ar-EG' : 'en-GB',
      });
      if (result === 'downloaded') {
        showSuccess(i18n.language === 'ar' ? 'تم حفظ البطاقة في جهازك' : 'Your card was saved');
      }
    } catch (e) {
      console.error(e);
      showError(i18n.language === 'ar' ? 'تعذّر إنشاء البطاقة' : 'Could not create the card');
    } finally {
      setIsSharing(false);
    }
  };
  
  const handleDownloadReport = async () => {
    setIsGenerating(true);
    try {
      await generateProgressReport(user, progress, t, i18n.language === 'ar');
      showSuccess(i18n.language === 'ar' ? 'تم استخراج التقرير بنجاح!' : 'Progress report generated!');
    } catch (e) {
      showError(tr('Failed to generate report', 'تعذّر إنشاء التقرير'));
    } finally {
      setIsGenerating(false);
    }
  };
  
  const isArabic = i18n.language === 'ar';
  
  // Dynamic Revision Target mapping - Prioritize User Intensity over Progress Goal
  const activePlanId = user?.revisionIntensity || progress?.revisionGoal;
  const currentPlan = Object.values(REVISION_PLANS).find(p => p.id === activePlanId);
  const revisionTargetLabel = currentPlan 
    ? planLabelOf(currentPlan)
    : (isArabic ? 'بدون خطة' : 'No Active Plan');

  return (
    <div className="space-y-8 pb-32">
      {/* Header with Export Action */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 sm:p-8 rounded-[2rem] border-emerald-500/10 bg-gradient-to-r from-emerald-500/[0.02] to-transparent">
         <div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">{t('dashboard.stats_overview') || (isArabic ? 'نظرة العامة' : 'Stats Overview')}</h1>
            <p className="text-sm font-bold text-slate-400 mt-1">{isArabic ? 'تتبع تقدمك في حفظ ومراجعة القرآن الكريم' : 'Track your Hifz & Revision journey patterns'}</p>
         </div>
         <div className="flex flex-col gap-3 sm:flex-row">
         <button
            type="button"
            onClick={handleShareCard}
            disabled={isSharing}
            className={`flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 ${
              isSharing
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-white/5 text-white border border-white/10 hover:bg-white/10'
            }`}
         >
            {isSharing ? (
               <div className="h-4 w-4 border-2 border-slate-600 border-t-emerald-500 rounded-full animate-spin" />
            ) : (
               <Share2 className="h-4 w-4" />
            )}
            {isSharing ? (isArabic ? 'جاري الإنشاء...' : 'Creating...') : (isArabic ? 'بطاقة التقدم' : 'Share Card')}
         </button>
         <button
            onClick={handleDownloadReport}
            disabled={isGenerating}
            className={`flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 ${
              isGenerating 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-emerald-500 text-zinc-950 shadow-xl shadow-emerald-500/20 hover:bg-emerald-400'
            }`}
         >
            {isGenerating ? (
               <div className="h-4 w-4 border-2 border-slate-600 border-t-emerald-500 rounded-full animate-spin" />
            ) : (
               <Download className="h-4 w-4" />
            )}
            {isGenerating ? (isArabic ? 'جاري الاستخراج...' : 'Generating...') : (isArabic ? 'تحميل التقرير' : 'Download Report')}
         </button>
         </div>
      </motion.div>
      {/* Mastery Heatmap - Priority 1 Visualization */}
      <MasteryHeatmap user={user} progress={progress} itemVariants={itemVariants} />

      {/* Rank and Overall Mastery */}
      <motion.section variants={itemVariants} className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {t('dashboard.overall_mastery')}
          </h2>
          <div className="h-px flex-1 bg-gradient-to-r from-emerald-500/20 to-transparent ms-4"></div>
        </div>
        <div className="grid grid-cols-1 gap-6">
          <HifzProgress current={progress?.totalMemorized || 0} total={progress?.totalMushafPages || 604} label={t('dashboard.overall_mastery')} />
        </div>
      </motion.section>

      {/* Progress Chart */}
      <motion.section variants={itemVariants}>
        <ProgressChart refreshTrigger={refreshKey} />
      </motion.section>

      {/* Achievement Badges */}
      <motion.section variants={itemVariants}>
        <AchievementBadges pages={progress?.totalMemorized || 0} />
      </motion.section>

      {/* Statistics Grid */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {isArabic ? 'إحصائيات الحفظ' : t('dashboard.hifz_stats')}
          </h2>
          <div className="h-px flex-1 bg-gradient-to-r from-emerald-500/20 to-transparent ms-4"></div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <StatCard 
            title={isArabic ? 'الصفحة الحالية' : t('dashboard.current_page')}
            value={progress?.currentPage || 1} 
            icon={<BookOpen className="h-6 w-6" />}
            subtitle={isArabic ? `من أصل ${progress?.totalMushafPages || 604}` : t('dashboard.out_of', { total: progress?.totalMushafPages || 604 })}
          />
          <StatCard 
            title={isArabic ? 'إجمالي المحفوظ' : t('dashboard.total_memorized')}
            value={progress?.totalMemorized || 0} 
            icon={<TrendingUp className="h-6 w-6" />}
            subtitle={isArabic ? 'صفحة تم إتقانها' : t('dashboard.pages_committed')}
          />
          <StatCard 
            title={isArabic ? 'الاستمرارية' : t('dashboard.active_streak')} 
            value={`${progress?.streak || 0} ${isArabic ? 'يوم' : t('dashboard.days')}`} 
            icon={<Flame className="h-6 w-6" />}
            subtitle={isArabic ? 'واصل التقدم!' : t('dashboard.keep_momentum')}
          />
          <StatCard 
            title={isArabic ? 'خطة المراجعة' : 'Revision Plan'}
            value={revisionTargetLabel} 
            icon={<CalendarCheck className="h-6 w-6 text-sky-500" />}
            subtitle={currentPlan ? (isArabic ? `${currentPlan.pages} صفحة يومياً` : `${currentPlan.pages} pages daily`) : (isArabic ? 'فعل الخطة من الإعدادات' : 'Enable in settings')}
            className="border-sky-500/10"
          />
        </div>
      </motion.section>

      {/* Quick Exam Trigger Section */}
      <motion.section variants={itemVariants}>
        <div className="glass-card p-8 rounded-[2rem] border-sky-500/10 bg-gradient-to-br from-sky-500/[0.03] to-transparent flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden relative group">
          <div className="absolute -right-4 -top-4 w-32 h-32 bg-sky-500/5 blur-3xl rounded-full transition-all group-hover:scale-150" />
          <div className="relative space-y-2 text-center sm:text-left">
            <h3 className="text-xl font-black text-white">{isArabic ? 'اختبر ثباتك' : 'Test Your Thabat'}</h3>
            <p className="text-sm text-slate-400 font-bold max-w-sm">
                {isArabic 
                   ? 'سيقوم النظام باقتراح آيات عشوائية من محفوظك لاختبار جودة الربط.' 
                   : 'The system will pick random verses from your memorized range to test your stability.'}
            </p>
          </div>
          <button 
            onClick={() => setIsExamOpen(true)}
            className="relative px-8 py-4 bg-sky-500 text-zinc-950 font-black rounded-2xl shadow-xl shadow-sky-500/20 active:scale-95 transition-all whitespace-nowrap"
          >
            {isArabic ? 'ابدأ الاختبار السريع' : 'Start Quick Test'}
          </button>
        </div>
        
        <ExamModal 
          isOpen={isExamOpen} 
          onClose={() => setIsExamOpen(false)} 
          user={user}
          onResult={refreshData} 
        />
      </motion.section>

      {/* Weak Areas (Mawaqi' al-Khata') - Sheikh Alaa Pedagogy */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-500" />
            {isArabic ? 'مواضع الضعف (تحتاج تثبيت)' : "Weak Areas (Needs Stabilization)"}
          </h2>
          <div className="h-px flex-1 bg-gradient-to-r from-rose-500/20 to-transparent ms-4"></div>
        </div>

        {progress?.weakSurahs?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {progress.weakSurahs.map((ws, idx) => (
              <motion.div 
                key={ws.surahNumber || idx}
                whileHover={{ y: -4 }}
                className="glass-card p-5 border-l-4 border-l-rose-500 flex items-center justify-between hover:bg-rose-500/[0.02] transition-colors"
              >
                  <div className="space-y-1">
                      <h4 className="font-black text-foreground text-lg" dir="rtl">{ws.surahName}</h4>
                      <p className="text-xs font-bold text-[color:var(--theme-text-muted)] flex items-center gap-1">
                        <History className="h-3 w-3" />
                        {isArabic ? 'آخر تعثر:' : 'Last failed:'} {new Date(ws.lastFailed).toLocaleDateString(isArabic ? 'ar-EG' : 'en-US')}
                      </p>
                  </div>
                  <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-500/70 mb-1">{isArabic ? 'عدد الأخطاء' : 'Errors'}</p>
                      <p className="text-3xl font-black text-rose-400">{ws.errorCount}</p>
                  </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="glass-card p-6 sm:p-10 text-center">
              <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">✨</span>
              </div>
              <h4 className="font-bold text-foreground mb-2">{isArabic ? 'محفوظك متقن!' : 'Your Hifz is Solid!'}</h4>
              <p className="text-sm text-[color:var(--theme-text-muted)] max-w-sm mx-auto">
                {isArabic 
                  ? 'لا توجد سور مصنفة كضعيفة حالياً. استمر في المراجعة للحفاظ على هذا المستوى.' 
                  : 'No surahs are currently flagged as weak. Keep up your revision rotation to maintain this mastery.'}
              </p>
          </div>
        )}
      </motion.section>
    </div>
  );
};

export default Progress;
