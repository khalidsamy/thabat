import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, CheckCircle2, Layers, RotateCcw } from 'lucide-react';
import { getDueConsolidations } from '../services/consolidations';
import { sessionOwnerKey, sessionsForDay } from '../utils/sessionRecord';
import { buildWird, formatPageRuns } from '../utils/wirdPlan';
import { arDigits } from '../utils/sheikhReport';
import { useTr } from '../i18n/tr';

/**
 * ورد اليوم — the three tiers of a hifz day, drawn from the same ladder the
 * consolidation card uses, so there is one scheduler and not two.
 */
const WirdCard = ({ progress, user }) => {
  const tr = useTr();
  const navigate = useNavigate();
  const [dueItems, setDueItems] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const owner = sessionOwnerKey(user);

  useEffect(() => {
    let alive = true;
    getDueConsolidations()
      .then((due) => {
        if (!alive) return;
        setDueItems(due);
        setSessions(sessionsForDay(owner));
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, [owner]);

  const wird = useMemo(
    () => buildWird({ progress, dueItems, sessions }),
    [progress, dueItems, sessions],
  );

  const labels = {
    sabaq: {
      name: tr('Sabaq', 'سبق'),
      hint: tr('The new lesson', 'الورد الجديد'),
      icon: BookMarked,
    },
    sabqi: {
      name: tr('Sabqi', 'سبقي'),
      hint: tr('What the ladder is asking for today', 'ما يستحقه سلّم التثبيت اليوم'),
      icon: Layers,
    },
    manzil: {
      name: tr('Manzil', 'منزل'),
      hint: tr('The older portion, turning over', 'المحفوظ القديم، بالدوران'),
      icon: RotateCcw,
    },
  };

  const totalPages = wird.tiers.reduce((sum, tier) => sum + tier.pages.length, 0);
  // The badge and the body read the same state: with nothing memorised there is
  // no plan to be part-done, so the card shows the invitation and no counter.
  const hasPlan = loaded && wird.memorised > 0;
  const doneCount = hasPlan ? wird.tiers.filter((tier) => tier.done).length : 0;

  return (
    <section className="rounded-3xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-5">
      <div className="mb-1 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-foreground">{tr("Today's wird", 'ورد اليوم')}</h2>
          <p className="mt-1 text-xs font-medium text-[color:var(--theme-text-muted)]">
            {tr('Sabaq, sabqi and manzil, from the same ladder that keeps your pages.', 'سبق وسبقي ومنزل، من نفس السلّم اللي بيحفظ صفحاتك.')}
          </p>
        </div>
        {hasPlan && (
          <span className="shrink-0 rounded-full border border-[color:var(--theme-border)] px-3 py-1 text-[11px] font-black text-[color:var(--theme-text-muted)]">
            {arDigits(doneCount)} / {arDigits(wird.tiers.length)}
          </span>
        )}
      </div>

      {!loaded && (
        <div className="mt-4 space-y-2" aria-busy="true">
          <div className="h-16 animate-pulse rounded-2xl bg-[color:var(--theme-surface-muted)]" />
          <div className="h-16 animate-pulse rounded-2xl bg-[color:var(--theme-surface-muted)]" />
        </div>
      )}

      {loaded && wird.memorised === 0 && (
        <p className="mt-4 rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] p-4 text-sm leading-relaxed text-[color:var(--theme-text-muted)]">
          {tr('Log the first page you memorise and the wird starts building itself.', 'سجّل أول صفحة تحفظها، والورد يبدأ يبني نفسه.')}
        </p>
      )}

      {loaded && wird.memorised > 0 && (
        <ul className="mt-4 space-y-3">
          {wird.tiers.map((tier) => {
            const meta = labels[tier.key];
            const Icon = meta.icon;
            const range = formatPageRuns(tier.pages);
            const start = tier.pages[0];
            const gated = tier.key === 'sabaq' && tier.gated;
            return (
              <li
                key={tier.key}
                className={`rounded-2xl border p-4 ${
                  tier.done
                    ? 'border-[color:var(--theme-accent-soft)] bg-[color:var(--theme-accent-soft)]'
                    : 'border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      tier.done ? 'text-[color:var(--theme-accent)]' : 'text-[color:var(--theme-text-muted)]'
                    }`}>
                      {tier.done ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                    </span>
                    <div>
                      <p className="text-sm font-black text-foreground">{meta.name}</p>
                      <p className="mt-0.5 text-xs font-medium text-[color:var(--theme-text-muted)]">{meta.hint}</p>
                      {gated ? (
                        <p className="mt-2 text-xs font-bold leading-relaxed text-[color:var(--theme-text-muted)]">
                          {tr('Paused today while the revision catches up. Nothing is lost.',
                              'موقوف النهارده لحد ما تلحق المراجعة. مش بيضيع حاجة.')}
                        </p>
                      ) : range ? (
                        <p className="mt-2 text-xs font-bold text-foreground">
                          {tr('Page', 'صفحة')} {arDigits(range)}
                          {tier.waiting ? ` · ${tr(`${tier.waiting} more due`, `${arDigits(tier.waiting)} أخرى مستحقة`)}` : ''}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs font-medium text-[color:var(--theme-text-muted)]">
                          {tier.key === 'manzil'
                            ? tr('Nothing older is turning over yet.', 'لسه مفيش محفوظ قديم بيدور.')
                            : tr('Nothing due today.', 'مفيش حاجة مستحقة النهارده.')}
                        </p>
                      )}
                    </div>
                  </div>

                  {start && !gated && (
                    <button
                      type="button"
                      onClick={() => navigate(`/dashboard/recite?page=${start}&tier=${tier.key}`)}
                      className="shrink-0 rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] px-3 py-2 text-xs font-bold text-foreground"
                    >
                      {tier.done ? tr('Again', 'تاني') : tr('Recite', 'سمّع')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {loaded && totalPages > 0 && (
        <p className="mt-3 text-[11px] font-medium text-[color:var(--theme-text-soft)]">
          {tr('A tier is done once a passing recitation covers its pages, from whichever screen you started.',
              'الورد بيتحسب خلص لما تسميع ناجح يغطي صفحاته، من أي شاشة بدأت.')}
        </p>
      )}
    </section>
  );
};

export default WirdCard;
