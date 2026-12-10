import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import { 
  Trophy, 
  Star, 
  Users, 
  MessageCircle, 
  Heart, 
  Zap, 
  Send, 
  Sparkles, 
  TrendingUp, 
  Award,
  ShieldCheck,
  Flame,
  Layout,
  Timer
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import { useTr } from '../../i18n/tr';

const CommunityDashboard = (props) => {
  const tr = useTr();
  const { t, i18n } = useTranslation();
  const context = useOutletContext() || {};
  const { 
    progress, 
    user, 
    dailyVerse, 
    itemVariants, 
    onVisualize, 
    reciteLocked, 
    refreshData 
  } = { 
    progress: context?.progress || {}, 
    user: context?.user || {}, 
    ...context, 
    ...props 
  };
  const { showSuccess, showError } = useToast();
  const isArabic = i18n.language === 'ar';

  const [activeTab, setActiveTab] = useState('overview'); // ['overview', 'leaderboard', 'reflections']
  const [stats, setStats] = useState({ totalKhatmas: 0, recentActivities: [] });
  const [leaderboard, setLeaderboard] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [newReflection, setNewReflection] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);

  // Constants for Global Goal
  const GLOBAL_KHATMA_GOAL = 1000;

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, reflectionsRes] = await Promise.all([
        api.get('/community/stats'),
        api.get('/community')
      ]);

      if (statsRes.data.success) setStats(statsRes.data);
      if (reflectionsRes.data.success) setReflections(reflectionsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch community data:', err);
      showError(t('dashboard.fetch_error'));
    } finally {
      setIsLoading(false);
    }
  }, [showError, t]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handlePostReflection = async (e) => {
    e.preventDefault();
    if (!newReflection.trim() || newReflection.length > 200) return;

    setIsPosting(true);
    try {
      const response = await api.post('/community/reflect', { content: newReflection });
      if (response.data.success) {
        setNewReflection('');
        showSuccess(isArabic ? 'تم نشر تأملك بنجاح!' : 'Reflection shared with the Ummah!');
        await fetchData();
      }
    } catch (err) {
      showError(err.response?.data?.message || err.message);
    } finally {
      setIsPosting(false);
    }
  };

  const handleCheer = async (activityId) => {
    try {
      const res = await api.post(`/community/cheer/${activityId}`);
      if (res.data.success) {
        showSuccess(isArabic ? 'تقبل الله صالح الأعمال!' : 'Sent encouragement!');
        setStats(prev => ({
          ...prev,
          recentActivities: prev.recentActivities.map(a => 
            a._id === activityId ? { ...a, cheersCount: res.data.cheersCount, cheeredBy: [...a.cheeredBy, user?._id] } : a
          )
        }));
      }
    } catch (err) {
      showError(err.response?.data?.message || tr('Already cheered', 'شجّعت هذا بالفعل'));
    }
  };

  const renderOverview = () => {
    const khatmaProgress = Math.min(100, (stats.totalKhatmas / GLOBAL_KHATMA_GOAL) * 100);

    return (
      <div className="space-y-4 animate-fade-in">
        {/* Global Goal Card */}
        <section className="glass-card relative overflow-hidden p-4">
          
          <div className="relative z-10 space-y-8 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.3em] text-emerald-500 mb-2 block">
                  {isArabic ? 'تحدي الأمة الرمضاني' : 'Ummah Ramadan Challenge'}
                </span>
                <h3 className="text-lg font-bold text-foreground sm:text-xl">
                  {isArabic ? 'هدف الـ 1,000 ختمة' : 'The 1,000 Khatma Goal'}
                </h3>
              </div>
              <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto sm:mx-0 border border-emerald-500/20 shadow-xl shadow-emerald-500/5">
                <TrendingUp className="h-8 w-8 text-emerald-500" />
              </div>
            </div>

            <div className="space-y-4">
               <div className="flex items-center justify-between font-bold text-xs uppercase tracking-widest text-[color:var(--theme-text-muted)]">
                  <span>{stats.totalKhatmas} {isArabic ? 'ختمة' : 'Khatmas'}</span>
                  <span>{GLOBAL_KHATMA_GOAL} {isArabic ? 'الهدف' : 'Target'}</span>
               </div>
               <div className="h-2.5 w-full overflow-hidden rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)]">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${khatmaProgress}%` }}
                    className="h-full rounded-full bg-[color:var(--theme-accent)]"
                  />
               </div>
               <p className="text-center text-xs font-bold text-[color:var(--theme-text-muted)] italic">
                  {isArabic 
                    ? '"وتعاونوا على البر والتقوى..." - فلنصل للهدف معاً!' 
                    : '"Help one another in acts of piety and righteousness..." — Let’s reach it together!'}
               </p>
            </div>
          </div>
        </section>

        {/* Activity Feed / Encouragement Wall */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/20">
                <Zap className="h-5 w-5 text-amber-500" />
             </div>
             <h3 className="text-xl font-bold text-foreground tracking-tight">{isArabic ? 'لوحة المباركات' : 'Encouragement Wall'}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
             {stats.recentActivities?.map((activity, idx) => (
               <motion.div 
                 key={activity._id || idx}
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="glass-card hover:bg-white/[0.04] p-5 rounded-2xl border border-[color:var(--theme-border)] transition-all group"
               >
                 <div className="flex flex-col gap-4">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center font-bold text-emerald-500 text-xs">
                         {activity.anonymizedName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                         <p className="text-xs font-bold text-white truncate">{activity.anonymizedName}</p>
                         <p className="text-[10px] font-bold text-[color:var(--theme-text-muted)] uppercase tracking-widest">{activity.milestoneValue}</p>
                      </div>
                   </div>
                   
                   <div className="surface-inset p-3 px-4 rounded-2xl flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest leading-none">
                         {isArabic ? 'أتم الجهد!' : 'Completed!'}
                      </span>
                      <button
                        onClick={() => handleCheer(activity._id)}
                        disabled={activity.cheeredBy?.includes(user?._id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${
                          activity.cheeredBy?.includes(user?._id)
                            ? 'bg-amber-500 text-white' 
                            : 'bg-white/5 text-[color:var(--theme-text-muted)] hover:text-white hover:bg-white/10'
                        }`}
                      >
                         <span className="text-[10px] font-bold">{activity.cheersCount || 0}</span>
                         <Heart className={`h-3 w-3 ${activity.cheeredBy?.includes(user?._id) ? 'fill-white' : ''}`} />
                         {!activity.cheeredBy?.includes(user?._id) && <span className="text-[9px] font-bold uppercase tracking-tighter ms-1">{tr('Mubarak!', 'مبارك!')}</span>}
                      </button>
                   </div>
                 </div>
               </motion.div>
             ))}
             {stats.recentActivities?.length === 0 && (
                <div className="col-span-full py-12 text-center opacity-30">
                   <Users className="h-10 w-10 mx-auto mb-3" />
                   <p className="text-xs font-bold uppercase tracking-widest">{tr('Waiting for the first winner...', 'بانتظار أول فائز...')}</p>
                </div>
             )}
          </div>
        </div>
      </div>
    );
  };

  const renderLeaderboard = () => (
    <div className="space-y-4 animate-fade-in">
       <div className="glass-card rounded-2xl p-8 sm:p-10">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/20 shadow-xl shadow-amber-500/5">
                <Award className="h-8 w-8 text-amber-500" />
             </div>
             <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-500 mb-1 block">{tr('The Vanguard', 'الطليعة')}</span>
                <h3 className="text-xl font-bold text-white tracking-tight">{isArabic ? 'أبرز الصابتون' : 'Top Sabitoon'}</h3>
             </div>
          </div>

          <div className="space-y-4">
             {leaderboard.map((entry, idx) => (
               <div 
                 key={idx}
                 className={`flex items-center justify-between p-5 rounded-2xl border transition-all ${
                   idx === 0 ? 'bg-amber-500/10 border-amber-500/30 shadow-lg shadow-amber-500/5' : 'bg-white/5 border-[color:var(--theme-border)]'
                 }`}
               >
                 <div className="flex items-center gap-5">
                    <span className={`w-8 text-center font-bold text-lg ${idx < 3 ? 'text-amber-500' : 'text-slate-600'}`}>
                       #{idx + 1}
                    </span>
                    <div className="w-10 h-10 bg-white/5 rounded-2xl flex items-center justify-center text-xs font-bold text-white">
                       {entry.name.charAt(0)}
                    </div>
                    <div>
                       <p className="text-base font-bold text-white">{entry.name}</p>
                       <div className="flex gap-4 mt-1">
                          <span className="flex items-center gap-1.5 text-[9px] font-bold text-emerald-500 uppercase tracking-widest">
                             <Flame className="h-3 w-3" />
                             {entry.streak} {isArabic ? 'يوم' : 'Days'}
                          </span>
                          <span className="flex items-center gap-1.5 text-[9px] font-bold text-sky-500 uppercase tracking-widest">
                             <Zap className="h-3 w-3" />
                             {entry.doneToday} {isArabic ? 'آيات' : 'Ayahs Today'}
                          </span>
                       </div>
                    </div>
                 </div>
                 <div className="hidden sm:block text-right">
                    <p className="text-[9px] font-bold text-[color:var(--theme-text-muted)] uppercase tracking-widest mb-1">Rank</p>
                    <p className="text-xs font-bold text-white">{idx === 0 ? tr('Gold', 'ذهبي') : idx === 1 ? tr('Silver', 'فضي') : idx === 2 ? tr('Bronze', 'برونزي') : tr('Warrior', 'محارب')}</p>
                 </div>
               </div>
             ))}
             {leaderboard.length === 0 && (
                <div className="text-center py-12 opacity-30">
                   <p className="text-sm font-bold">{tr('Synchronizing the Vanguard...', 'جارٍ مزامنة الطليعة...')}</p>
                </div>
             )}
          </div>
       </div>
    </div>
  );

  const renderReflections = () => {
    const canPost = progress?.doneToday >= progress?.dailyTarget;

    return (
      <div className="space-y-12 animate-fade-in max-w-2xl mx-auto">
        <div className={`glass-card rounded-2xl p-6 sm:p-10 shadow-xl transition-all duration-500 ${
          canPost ? 'bg-white/5 border-[color:var(--theme-border)]' : 'bg-amber-500/5 opacity-90'
        }`}>
          {!canPost ? (
            <div className="text-center space-y-4 py-4">
               <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <Sparkles className="h-10 w-10 text-amber-500" />
               </div>
               <p className="text-amber-200 font-bold text-lg uppercase tracking-tight">
                 {isArabic ? 'أكمل وردك أولاً لتشارك!' : 'Daily Goal Required'}
               </p>
               <p className="text-[10px] font-bold text-[color:var(--theme-text-muted)] uppercase tracking-[0.2em] leading-relaxed">
                  {isArabic 
                    ? 'أتمم وردك اليومي لتتمكن من مشاركة تأملاتك الروحانية مع المجتمع.'
                    : 'Complete your daily Hifz target to unlock spiritual sharing.'}
               </p>
            </div>
          ) : (
            <form onSubmit={handlePostReflection} className="space-y-4">
              <textarea
                value={newReflection}
                onChange={(e) => setNewReflection(e.target.value)}
                placeholder={isArabic ? 'بماذا يتحدث قلبك اليوم؟' : 'What is your heart reflecting on today?'}
                maxLength={200}
                className="w-full h-40 bg-[color:var(--theme-surface-muted)] shadow-inner rounded-2xl p-6 text-foreground border-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none font-bold text-xl leading-relaxed text-center"
              />
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[color:var(--theme-text-muted)] uppercase tracking-widest">
                  {newReflection.length} / 200
                </span>
                <Button 
                  type="submit" 
                  disabled={isPosting || !newReflection.trim()} 
                  isLoading={isPosting}
                  className="h-14 px-10 rounded-2xl bg-white text-zinc-950 font-bold uppercase tracking-widest  active:scale-95 transition-all hover:bg-slate-100"
                >
                  <Send className="h-4 w-4 me-3" />
                  {isArabic ? 'شارك' : 'Share'}
                </Button>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-4">
            {reflections.map((reflection, index) => (
              <motion.div
                key={reflection._id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="group glass-card hover:bg-emerald-500/5 p-6 rounded-2xl border border-[color:var(--theme-border)] transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3">
                       <div className="w-8 h-8 bg-emerald-500/10 rounded-full flex items-center justify-center text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
                          {reflection.userName.charAt(0).toUpperCase()}
                       </div>
                       <span className="text-sm font-bold text-white">{reflection.userName}</span>
                        <span className="text-[10px] text-[color:var(--theme-text-muted)]">• {new Date(reflection.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-slate-200 leading-relaxed font-bold italic">
                      "{reflection.content}"
                    </p>
                  </div>
                  <button className="shrink-0 flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white/5 text-[color:var(--theme-text-muted)] hover:text-rose-400 transition-colors">
                    <Heart className="h-5 w-5" />
                    <span className="text-[10px] font-bold">{reflection.duaCount}</span>
                  </button>
                </div>
              </motion.div>
            ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header: one line of identity, no billboard */}
      <section className="glass-card p-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-[color:var(--theme-text-muted)]">
            <Users className="h-3.5 w-3.5" />
            {isArabic ? 'المجتمع' : 'Community'}
          </span>
          <h1 className="mt-1 text-lg font-bold text-foreground sm:text-xl">
            {isArabic ? 'ساحة الثابتين' : 'The Believers Hub'}
          </h1>
          <p className="mt-1 text-sm text-[color:var(--theme-text-muted)]">
            {isArabic
              ? 'تنافسوا في الخيرات، وشاركونا تأملاتكم، وشجعوا إخوتكم في رحلة القرآن.'
              : 'Compete in good deeds, share your reflections, and encourage your sisters and brothers.'}
          </p>
        </div>
      </section>

      {/* Primary Tabs */}
      <div className="flex items-center justify-center gap-2 sm:gap-4">
         {[
           { id: 'overview', icon: Layout, label: isArabic ? 'نظرة عامة' : 'Overview' },
           { id: 'reflections', icon: MessageCircle, label: isArabic ? 'تأملات' : 'Reflections' }
         ].map(tab => (
           <button
             key={tab.id}
             onClick={() => setActiveTab(tab.id)}
             className={`flex items-center gap-2 px-6 py-4 rounded-2xl text-xs font-bold uppercase tracking-widest transition-all ${
               activeTab === tab.id 
                 ? 'bg-[color:var(--theme-accent-fill)] text-white shadow-lg shadow-emerald-500/20' 
                 : 'bg-white/5 text-[color:var(--theme-text-muted)] hover:bg-white/10'
             }`}
           >
             <tab.icon className="h-4 w-4" />
             <span className="hidden sm:inline">{tab.label}</span>
           </button>
         ))}
      </div>

      <main>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
             <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent" />
             <p className="text-[color:var(--theme-text-muted)] font-bold animate-pulse uppercase text-xs tracking-widest">{tr('Gathering the Ummah...', 'جارٍ جمع الأمة...')}</p>
          </div>
        ) : (
          <div className="space-y-12">
             {activeTab === 'overview' && renderOverview()}
             {activeTab === 'reflections' && renderReflections()}
          </div>
        )}
      </main>
    </div>
  );
};

export default CommunityDashboard;
