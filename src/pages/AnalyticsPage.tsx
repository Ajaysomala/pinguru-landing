import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  MessageSquare,
  CheckCircle2,
  Zap,
  AlertCircle,
  Sparkles,
  Plus,
} from 'lucide-react';
import { getAnalytics } from '../lib/api';
import type { AnalyticsData } from '../lib/types';
import { DMVolumeChart } from '../components/analytics/DMVolumeChart';
import { AnimatedCounter } from '../components/dashboard/AnimatedCounter';
import { useToast } from '../context/ToastContext';
import '../styles/analytics.css';

export const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [days, setDays] = useState<7 | 30>(7);
  const [metrics, setMetrics] = useState<AnalyticsData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSeq = React.useRef(0);
  const fetchAnalytics = useCallback(async () => {
    const seq = ++fetchSeq.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAnalytics(days);
      if (seq !== fetchSeq.current) return; // stale range response
      setMetrics(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      if (seq !== fetchSeq.current) return;
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics');
    } finally {
      if (seq === fetchSeq.current) setIsLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const totalDms = metrics.reduce((sum, d) => sum + (d.dms_sent || 0), 0);
  const totalSuccess = metrics.reduce((sum, d) => sum + (d.success_count || 0), 0);
  const overallSuccessRate = totalDms > 0 ? (totalSuccess / totalDms) * 100 : null;

  // Simple, honest insights derived from the same daily data.
  const bestDay = metrics.reduce<AnalyticsData | null>(
    (best, d) => (best === null || (d.dms_sent || 0) > (best.dms_sent || 0) ? d : best),
    null
  );
  const activeDays = metrics.filter((d) => (d.dms_sent || 0) > 0).length;
  const avgPerDay = metrics.length > 0 ? totalDms / metrics.length : 0;

  const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const handleExportCSV = () => {
    if (metrics.length === 0) {
      showToast('No analytics data available to export.');
      return;
    }
    const headers = ['Date,Automated DMs Sent,Successful Deliveries\n'];
    const rows = metrics.map((d) => `${d.date},${d.dms_sent},${d.success_count}\n`);
    const blob = new Blob([...headers, ...rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pinguru_analytics_${days}d_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Analytics CSV exported successfully.');
  };

  return (
    <div className="pgc-an pgc-page">
      {/* Page header */}
      <div className="pgc-an-head glass">
        <div>
          <h1 className="page-title">Your results</h1>
          <p className="page-subtitle">
            How many automatic DMs PinGuru sent for you, and how many reached
            people's inbox.
          </p>
        </div>

        <div className="pgc-an-controls">
          <div className="pgc-range" role="group" aria-label="Date range">
            <button
              type="button"
              aria-pressed={days === 7}
              onClick={() => setDays(7)}
            >
              Last 7 days
            </button>
            <button
              type="button"
              aria-pressed={days === 30}
              onClick={() => setDays(30)}
            >
              Last 30 days
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="ghost-btn pgc-export-btn"
          >
            <Download size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div aria-busy="true" aria-label="Loading your results" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="pgc-an-kpis">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton pgc-skel-kpi" />
            ))}
          </div>
          <div className="skeleton pgc-skel-chart" />
        </div>
      ) : error ? (
        <div className="pgc-error-card glass" role="alert">
          <AlertCircle size={40} className="pgc-error-icon" aria-hidden="true" />
          <h2>We could not load your results</h2>
          <p>{error}</p>
          <button type="button" onClick={fetchAnalytics} className="neon-btn">
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Metric cards, in plain language */}
          <section className="pgc-an-kpis" aria-label={`Results for the last ${days} days`}>
            <article className="stat-card glass glass-hover pgc-kpi">
              <div className="pgc-kpi-head">
                <span className="pgc-kpi-label">DMs sent</span>
                <span className="pgc-icon-tile pgc-tile-violet" aria-hidden="true">
                  <MessageSquare size={19} />
                </span>
              </div>
              <div className="pgc-kpi-value">
                <AnimatedCounter value={totalDms} />
              </div>
              <p className="pgc-kpi-note">
                Automatic DMs PinGuru sent for you in the last {days} days.
              </p>
            </article>

            <article className="stat-card glass glass-hover pgc-kpi">
              <div className="pgc-kpi-head">
                <span className="pgc-kpi-label">Delivered</span>
                <span className="pgc-icon-tile pgc-tile-cyan" aria-hidden="true">
                  <CheckCircle2 size={19} />
                </span>
              </div>
              <div className="pgc-kpi-value">
                <AnimatedCounter value={totalSuccess} />
              </div>
              <p className="pgc-kpi-note">
                DMs that successfully reached people's Instagram inbox.
              </p>
            </article>

            <article className="stat-card glass glass-hover pgc-kpi">
              <div className="pgc-kpi-head">
                <span className="pgc-kpi-label">Delivery rate</span>
                <span className="pgc-icon-tile pgc-tile-pink" aria-hidden="true">
                  <Zap size={19} />
                </span>
              </div>
              <div className="pgc-kpi-value">
                {overallSuccessRate !== null ? (
                  <AnimatedCounter value={overallSuccessRate} decimals={1} suffix="%" />
                ) : (
                  '—'
                )}
              </div>
              <p className="pgc-kpi-note">
                {overallSuccessRate !== null
                  ? 'Out of every 100 DMs sent, this many reached the inbox.'
                  : 'No DMs sent yet in this period, so there is no rate to show.'}
              </p>
            </article>
          </section>

          {/* Chart / empty state */}
          {totalDms === 0 ? (
            <section className="pgc-panel glass pgc-an-empty empty-state" aria-label="No results yet">
              <div className="pgc-an-empty-icon" aria-hidden="true">
                <Sparkles size={28} />
              </div>
              <h2>No DMs sent in the last {days} days</h2>
              <p>
                Create your first flow to see results here. A flow is simple:
                pick a keyword people comment — like LINK — and PinGuru sends
                them your DM automatically.
              </p>
              <button type="button" onClick={() => navigate('/rules')} className="neon-btn">
                <Plus size={17} aria-hidden="true" />
                Create your first flow
              </button>
            </section>
          ) : (
            <section className="pgc-panel glass" aria-label="Daily DM chart">
              <DMVolumeChart
                isLocked={false}
                loading={false}
                data={metrics}
                days={days}
              />
              <div className="pgc-an-insights">
                <div className="pgc-insight">
                  <div className="pgc-insight-label">Average a day</div>
                  <div className="pgc-insight-value">
                    <AnimatedCounter value={avgPerDay} decimals={1} /> DMs
                  </div>
                  <div className="pgc-insight-note">
                    Across the last {days} days, including quiet days.
                  </div>
                </div>
                <div className="pgc-insight">
                  <div className="pgc-insight-label">Your best day</div>
                  <div className="pgc-insight-value">
                    {bestDay ? `${(bestDay.dms_sent || 0).toLocaleString('en-IN')} DMs` : '—'}
                  </div>
                  <div className="pgc-insight-note">
                    {bestDay
                      ? `On ${formatDate(bestDay.date)} — what did you post that day?`
                      : 'No activity in this period yet.'}
                  </div>
                </div>
                <div className="pgc-insight">
                  <div className="pgc-insight-label">Active days</div>
                  <div className="pgc-insight-value">
                    {activeDays} of {metrics.length}
                  </div>
                  <div className="pgc-insight-note">
                    Days when at least one person triggered your keyword.
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Daily values table — same numbers as the chart, for everyone */}
          {metrics.length > 0 && (
            <details className="pgc-table-details glass">
              <summary>Daily values (table)</summary>
              <div className="pgc-table-wrap">
                <table className="pgc-table">
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">DMs sent</th>
                      <th scope="col">Delivered</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.map((d) => (
                      <tr key={d.date}>
                        <td>{formatDate(d.date)}</td>
                        <td>{d.dms_sent}</td>
                        <td>{d.success_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
};

export default AnalyticsPage;
