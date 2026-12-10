import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { getDueConsolidations, LADDER_DAYS } from '../services/consolidations';
import { useTr } from '../i18n/tr';

/**
 * The page a person memorised yesterday comes back here: once on day 1, 2, 4,
 * 7 and 14. It sits under the new-page block and never touches the daily
 * target, so the target keeps meaning new pages.
 */
const ConsolidationCard = () => {
  const tr = useTr();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    getDueConsolidations()
      .then((due) => { if (alive) { setItems(due); setLoaded(true); } })
      .catch(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, []);

  if (!loaded || items.length === 0) return null;

  const rungLabel = (rungNumber) => {
    switch (rungNumber) {
      case 1: return tr('First check, a day later', 'أول تثبيت بعد يوم');
      case 2: return tr('Second check, two days later', 'التثبيت الثاني بعد يومين');
      case 3: return tr('Third check, four days later', 'التثبيت الثالث بعد أربعة أيام');
      case 4: return tr('Fourth check, a week later', 'التثبيت الرابع بعد أسبوع');
      default: return tr('Last check, two weeks later', 'آخر تثبيت بعد أسبوعين');
    }
  };

  return (
    <section className="rounded-3xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-foreground">{tr('Consolidate your pages', 'ثبّت وردك')}</h2>
        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[color:var(--theme-surface-muted)] text-[color:var(--theme-accent)]">
          <Layers className="h-4 w-4" />
        </span>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-[color:var(--theme-text-muted)]">
        {tr('One recitation of each page, on days 1, 2, 4, 7 and 14. This sits beside your daily target, not inside it.',
            'تسميع واحد للصفحة في اليوم 1 و2 و4 و7 و14، إلى جانب هدفك اليومي لا بدلًا منه.')}
      </p>

      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black text-foreground">{tr(`Page ${item.page}`, `صفحة ${item.page}`)}</p>
                <p className="mt-1 text-xs font-medium text-[color:var(--theme-text-muted)]">{rungLabel(item.rungNumber)}</p>
              </div>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {LADDER_DAYS.map((day, idx) => (
                  <span key={day} className={`h-2 w-2 rounded-full ${idx < item.rung ? 'bg-[color:var(--theme-accent)]' : 'bg-[color:var(--theme-border)]'}`} />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/dashboard/recite?consolidate=${item.id}&page=${item.page}`)}
              className="mt-3 w-full rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] px-4 py-2.5 text-sm font-bold text-foreground"
            >
              {tr('Start the check', 'ابدأ التثبيت')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ConsolidationCard;
