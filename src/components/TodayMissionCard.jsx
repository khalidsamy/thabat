import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, Zap, ArrowRight } from 'lucide-react';
import { toLocalDayKey, dayKeyOfEntry } from '../utils/dateKey';
import { useTr } from '../i18n/tr';

const TodayMissionCard = ({ mission, itemVariants, history = [] }) => {
  const tr = useTr();
  const navigate = useNavigate();
  if (!mission) return null;

  const handleTaskClick = (type) => {
    if (type === 'REVIEW') {
      navigate('/dashboard/review-session');
    } else {
      navigate('/dashboard/recite');
    }
  };

  const tasks = [mission.part1, mission.part2].filter(Boolean);

  // Generate weekly activity dots
  const last7Days = Array(7).fill(false).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dStr = toLocalDayKey(d);
    const dayEntry = history.find((h) => dayKeyOfEntry(h) === dStr);
    return dayEntry ? dayEntry.pages > 0 : false;
  });

  return (
    <motion.div variants={itemVariants} initial="hidden" animate="visible" className="lg:col-span-12">
      <div className="glass-card rounded-2xl p-8 sm:p-10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[color:var(--theme-accent-soft)] blur-[100px] rounded-full -mr-40 -mt-40 transition-transform duration-1000 group-hover:scale-110" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">{tr("Today's Mission", 'مهمة اليوم')}</span>
              <div className="h-px w-12 bg-emerald-500/30"></div>
            </div>
            <h2 className="text-3xl font-black text-foreground tracking-tight">{tr('Your Spiritual Goals', 'أهدافك الإيمانية')}</h2>
          </div>
          
          <div className="flex items-center gap-6">
            {/* Weekly Streak Dots */}
            <div className="flex flex-col items-center gap-2">
              <p className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest leading-none">{tr('Weekly Streak', 'سلسلة الأسبوع')}</p>
              <div className="flex gap-1.5">
                {last7Days.map((active, i) => (
                  <div 
                    key={i} 
                    className={`w-2.5 h-2.5 rounded-full ${
                      active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-[color:var(--theme-border)]'
                    } ${i === 6 ? 'scale-125 border border-[color:var(--theme-border-strong)]' : ''}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 bg-[color:var(--theme-surface-muted)] p-2 rounded-2xl border border-[color:var(--theme-border)]">
              <div className="px-4 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <p className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mb-0.5">{tr('Focus', 'التركيز')}</p>
                <p className="text-sm font-black text-emerald-400 capitalize">{({ new: tr('New hifz', 'حفظ جديد'), review: tr('Review', 'مراجعة'), stability: tr('Stability', 'تثبيت') }[mission.part2?.type.toLowerCase()] || mission.part2?.type)}</p>
              </div>
              <div className="px-4 py-2 hidden sm:block">
                <p className="text-[9px] font-black text-[color:var(--theme-text-muted)] uppercase tracking-widest mb-0.5">{tr('Level', 'المستوى')}</p>
                <p className="text-sm font-black text-foreground">{mission.part1?.tag || tr('Balanced', 'متوازن')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
          {tasks.map((task, idx) => (
            <motion.div
              key={task.id || idx}
              whileHover={{ y: -5 }}
              onClick={() => handleTaskClick(task.type)}
              className={`p-6 rounded-2xl border-2 transition-all cursor-pointer relative overflow-hidden group/task ${
                task.completed 
                  ? 'border-emerald-500/30 bg-[color:var(--theme-accent-soft)]' 
                  : 'border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] hover:border-emerald-500/20'
              }`}
            >
              {task.completed && (
                <div className="absolute top-0 right-0 p-4">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                </div>
              )}

              <div className="flex items-start gap-5">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  task.completed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[color:var(--theme-surface-muted)] text-[color:var(--theme-text-muted)]'
                }`}>
                  {task.type === 'REVIEW' ? <ShieldCheck className="h-7 w-7" /> : <Zap className="h-7 w-7" />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${
                    task.completed ? 'text-emerald-500/80' : 'text-[color:var(--theme-text-muted)]'
                  }`}>
                    {task.tag}
                  </p>
                  <h4 className="mb-1 text-xl font-black leading-snug text-foreground break-words">{task.title}</h4>
                  <p className="text-sm leading-relaxed text-[color:var(--theme-text-muted)] break-words">{task.description}</p>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-[color:var(--theme-border)] flex items-center justify-between">
                <span className={`text-[10px] font-black uppercase tracking-[0.15em] ${
                  task.completed ? 'text-emerald-400' : 'text-[color:var(--theme-text-muted)]'
                }`}>
                  {task.completed ? tr('Completed', 'مكتملة') : tr('Start Task', 'ابدأ المهمة')}
                </span>
                <ArrowRight className={`h-4 w-4 transition-transform ${
                  task.completed ? 'text-emerald-500' : 'text-[color:var(--theme-text-soft)] group-hover/task:translate-x-1 group-hover/task:text-emerald-500'
                }`} />
              </div>
            </motion.div>
          ))}
        </div>

        {!mission.part1 && !mission.part2 && (
          <div className="text-center py-12">
            <p className="text-[color:var(--theme-text-muted)] font-bold">{tr('No tasks generated. Complete the setup wizard.', 'لا توجد مهام بعد. أكمل معالج الإعداد.')}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default TodayMissionCard;
