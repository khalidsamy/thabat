import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { useTr } from '../i18n/tr';

const ProgressChart = ({ refreshTrigger }) => {
  const tr = useTr();
  const { t } = useTranslation();
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetch = async (attempt = 0) => {
      try {
        setIsLoading(true);
        setError(null);
        const res = await api.get('/progress/chart');
        if (cancelled) return;
        if (res.data.success) {
          setData(
            (res.data.chart || []).map(item => ({
              ...item,
              displayDate: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            }))
          );
        }
      } catch {
        if (cancelled) return;
        // The free backend sleeps, so a first request can fail while it wakes.
        // One quiet retry covers that; after that the user gets a retry action
        // instead of a dead error line.
        if (attempt === 0) {
          setTimeout(() => { if (!cancelled) fetch(1); }, 1500);
          return;
        }
        setError(tr('Unable to load chart data.', 'تعذّر تحميل بيانات الرسم.'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetch();
    return () => { cancelled = true; };
  }, [refreshTrigger, reloadKey]);

  if (isLoading) {
    return (
      <div className="glass-card flex h-40 items-center justify-center p-4">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[color:var(--theme-border-strong)] border-t-[color:var(--theme-accent)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card flex flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm text-[color:var(--theme-text-muted)]">{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="h-9 rounded-lg border border-[color:var(--theme-border)] px-3 text-sm font-semibold text-foreground"
        >
          {tr('Try again', 'أعد المحاولة')}
        </button>
      </div>
    );
  }

  return (
    <div className="glass-card p-4">
      <h3 className="mb-3 text-base font-semibold text-foreground">
        {t('chart.title')}
      </h3>

      {/* Fixed pixel height — ResponsiveContainer cannot measure a percentage
          height from a flex parent that has no explicit size set. */}
      <div className="h-[220px] w-full sm:h-[280px]">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorPages" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--theme-chart-grid)" />
              <XAxis
                dataKey="displayDate"
                axisLine={false} tickLine={false}
                tick={{ fontSize: 12, fill: 'var(--theme-text-muted)' }} dy={10}
              />
              <YAxis
                axisLine={false} tickLine={false}
                tick={{ fontSize: 12, fill: 'var(--theme-text-muted)' }} allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '16px', border: '1px solid var(--theme-border)',
                  backgroundColor: 'var(--theme-chart-tooltip)', color: 'var(--theme-text)',
                  boxShadow: 'var(--theme-shadow-soft)',
                }}
                cursor={{ stroke: 'var(--theme-border-strong)', strokeWidth: 1, strokeDasharray: '3 3' }}
              />
              <Area
                type="monotone" dataKey="pages" name={t('dashboard.pages')}
                stroke="#10b981" strokeWidth={3}
                fillOpacity={1} fill="url(#colorPages)"
                activeDot={{ r: 6, strokeWidth: 0, fill: '#10b981' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-8">
            <p className="text-sm font-medium text-[color:var(--theme-text-muted)]">{t('chart.no_data')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressChart;
