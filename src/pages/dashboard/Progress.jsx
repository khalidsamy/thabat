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
import { pagesLabel } from '../../utils/arabicNumber';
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
    <div className="space-y-4">
      {/* Header with Export Action */}
      <motion.div variants={itemVariants} className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
         <div className="min-w-0">
            <h1 className="text-lg font-bold text-foreground sm:text-xl">{t('dashboard.stats_overview') || (isArabic ? 'نظرة عامة على إحصائياتك' : 'Stats Overview')}</h1>
            <p className="mt-0.5 text-sm text-[color:var(--theme-text-muted)]">{isArabic ? 'تتبع تقدمك في الحفظ والمراجعة' : 'Track your Hifz and revision'}</p>
         </div>
         <div className="flex items-center gap-2">
         <button
            type="button"
            onClick={handleShareCard}
            disabled={isSharing}
            className={`flex h-10 items-center justify-center gap-2 rounded-lg border border-[color:var(--theme-border)] px-3 text-sm font-semibold transition-colors ${
              isSharing
                ? 'cursor-not-allowed text-[color:var(--theme-text-muted)]'
                : 'text-foreground hover:bg-[color:var(--theme-surface-muted)]'
            }`}
         >
            {isSharing ? (
               <div className="h-4 w-4 animate-spin rounded-full border-2 border-[color:var(--theme-border-strong)] border-t-[color:var(--theme-accent)]" />
            ) : (
               <Share2 className="h-4 w-4" />
            )}
            {isSharing ? (isArabic ? 'جاري الإنشاء...' : 'Creating...') : (isArabic ? 'بطاقة التقدم' : 'Share Card')}
         </button>
         <button
            onClick={handleDownloadReport}
            disabled={isGenerating}
            className={`flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors ${
              isGenerating
                ? 'cursor-not-allowed bg-[color:var(--theme-surface-muted)] text-[color:var(--theme-text-muted)]'
                : 'bg-[color:var(--theme-accent)] text-[color:var(--theme-background)]'
            }`}
         >
            {isGenerating ? (
               <div className="h-4 w-4 animate-spin rounded-full border-2 border-[color:var(--theme-border-strong)] border-t-[color:var(--theme-accent)]" />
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
      <motion.section variants={itemVariants}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            {t('dashboard.overall_mastery')}
          </h2>
          <div className="ms-3 h-px flex-1 bg-[color:var(--theme-border)]"></div>
        </div>
        <div className="grid grid-cols-1 gap-4">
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
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            {isArabic ? 'إحصائيات الحفظ' : t('dashboard.hifz_stats')}
          </h2>
          <div className="ms-3 h-px flex-1 bg-[color:var(--theme-border)]"></div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
            subtitle={currentPlan ? (isArabic ? `${pagesLabel(currentPlan.pages)} يوميًا` : `${currentPlan.pages} pages daily`) : (isArabic ? 'فعل الخطة من الإعدادات' : 'Enable in settings')}
            className="border-sky-500/10"
          />
        </div>
      </motion.section>

      {/* Quick Exam Trigger Section */}
      <motion.section variants={itemVariants}>
        <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-foreground">{isArabic ? 'اختبر ثباتك' : 'Test your thabat'}</h3>
            <p className="mt-0.5 text-sm text-[color:var(--theme-text-muted)]">
                {isArabic 
                   ? 'سيقوم النظام باقتراح آيات عشوائية من محفوظك لاختبار جودة الربط.' 
                   : 'The system will pick random verses from your memorized range to test your stability.'}
            </p>
          </div>
          <button 
            onClick={() => setIsExamOpen(true)}
            className="h-10 shrink-0 rounded-lg bg-[color:var(--theme-accent)] px-3 text-sm font-semibold text-[color:var(--theme-background)]"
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
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <ShieldAlert className="h-5 w-5 text-rose-500" />
            {isArabic ? 'مواضع الضعف (تحتاج تثبيت)' : "Weak Areas (Needs Stabilization)"}
          </h2>
          <div className="ms-3 h-px flex-1 bg-[color:var(--theme-border)]"></div>
        </div>

        {progress?.weakSurahs?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {progress.weakSurahs.map((ws, idx) => (
              <motion.div 
                key={ws.surahNumber || idx}
                whileHover={{ y: -4 }}
                className="glass-card flex items-center justify-between border-s-2 border-s-rose-500 p-3.5"
              >
                  <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-foreground" dir="rtl">{ws.surahName}</h4>
                      <p className="text-xs font-bold text-[color:var(--theme-text-muted)] flex items-center gap-1">
                        <History className="h-3 w-3" />
                        {isArabic ? 'آخر تعثر:' : 'Last failed:'} {new Date(ws.lastFailed).toLocaleDateString(isArabic ? 'ar-EG' : 'en-US')}
                      </p>
                  </div>
                  <div className="text-right">
                      <p className="mb-0.5 text-2xs text-[color:var(--theme-text-muted)]">{isArabic ? 'عدد الأخطاء' : 'Errors'}</p>
                      <p className="text-lg font-semibold tabular-nums text-rose-600">{ws.errorCount}</p>
                  </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="glass-card p-5 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--theme-accent-soft)]">
                  <ShieldAlert className="h-5 w-5 text-[color:var(--theme-accent)]" />
              </div>
              <h4 className="mb-1 text-sm font-semibold text-foreground">{isArabic ? 'محفوظك متقن!' : 'Your hifz is solid'}</h4>
              <p className="mx-auto max-w-sm text-sm text-[color:var(--theme-text-muted)]">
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
