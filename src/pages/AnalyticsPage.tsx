import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, 
  Download, 
  TrendingUp, 
  CheckCircle2, 
  Zap, 
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { getAnalytics } from '../lib/api';
import type { AnalyticsData } from '../lib/types';
import { Card3D } from '../components/ui/Card3D';
import { useToast } from '../context/ToastContext';
import '../styles/analytics.css';

export const AnalyticsPage: React.FC = () => {
  const { showToast } = useToast();

  const [days, setDays] = useState<7 | 30>(7);
  const [metrics, setMetrics] = useState<AnalyticsData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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
  const overallSuccessRate = totalDms > 0 ? `${((totalSuccess / totalDms) * 100).toFixed(1)}%` : '—';

  // SVG Chart Dimensions
  const maxDms = Math.max(...metrics.map((d) => d.dms_sent || 0), 10);
  const svgWidth = 600;
  const svgHeight = 180;
  const paddingX = 35;
  const paddingY = 25;

  const points = metrics.map((d, idx) => {
    const x = paddingX + (idx / Math.max(1, metrics.length - 1)) * (svgWidth - paddingX * 2);
    const y = svgHeight - paddingY - ((d.dms_sent || 0) / maxDms) * (svgHeight - paddingY * 2);
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, pt, idx) => {
    return `${acc} ${idx === 0 ? 'M' : 'L'} ${pt.x},${pt.y}`;
  }, '');

  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x},${svgHeight - paddingY} L ${points[0].x},${svgHeight - paddingY} Z`
    : '';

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
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
            </div>
            <span>Analytics & Performance</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-1">
            Real-time delivery statistics and volume trends sourced directly from your Instagram event logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Time range selector */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 p-1 rounded-2xl text-xs backdrop-blur-md">
            <button
              type="button"
              aria-pressed={days === 7}
              onClick={() => setDays(7)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center justify-center ${
                days === 7
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-md'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              aria-pressed={days === 30}
              onClick={() => setDays(30)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center justify-center ${
                days === 30
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-md'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              30 Days
            </button>
          </div>

          {/* Export CSV button */}
          <button
            onClick={handleExportCSV}
            className="min-h-[38px] px-4 py-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-1.5 active:scale-95 shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-100 dark:bg-[#121218]/80 animate-pulse border border-slate-200 dark:border-white/10 backdrop-blur-md" />
            ))}
          </div>
          <div className="h-80 rounded-2xl bg-slate-100 dark:bg-[#121218]/80 animate-pulse border border-slate-200 dark:border-white/10 backdrop-blur-md" />
        </div>
      ) : error ? (
        <div className="p-8 bg-white dark:bg-[#121218]/80 border border-rose-500/30 rounded-2xl text-center space-y-4 max-w-lg mx-auto my-8 shadow-xl backdrop-blur-md">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Error Loading Analytics</h2>
          <p className="text-xs text-slate-600 dark:text-zinc-400">{error}</p>
          <button
            onClick={fetchAnalytics}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold rounded-xl hover:from-indigo-500 hover:to-violet-500 transition-all cursor-pointer shadow-md"
          >
            Retry Loading
          </button>
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <Card3D intensity={3} glowColor="rgba(99, 102, 241, 0.12)">
              <div className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 lg:p-7 shadow-xs dark:shadow-xl hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-all duration-300 space-y-2 backdrop-blur-md">
                <span className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Total DMs in Period</span>
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-sans tracking-tight">
                  {totalDms.toLocaleString()}
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 rounded-full px-2.5 py-0.5 font-semibold">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Last {days} days activity</span>
                </div>
              </div>
            </Card3D>

            <Card3D intensity={3} glowColor="rgba(6, 182, 212, 0.12)">
              <div className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 lg:p-7 shadow-xs dark:shadow-xl hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-all duration-300 space-y-2 backdrop-blur-md">
                <span className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Successful Deliveries</span>
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-sans tracking-tight">
                  {totalSuccess.toLocaleString()}
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 rounded-full px-2.5 py-0.5 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.15)]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
                  <span>Verified by Meta Webhook</span>
                </div>
              </div>
            </Card3D>

            <Card3D intensity={3} glowColor="rgba(168, 85, 247, 0.12)">
              <div className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 lg:p-7 shadow-xs dark:shadow-xl hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-all duration-300 space-y-2 backdrop-blur-md">
                <span className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Delivery Success Rate</span>
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-sans tracking-tight">
                  {overallSuccessRate}
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-violet-600 dark:text-violet-400 bg-violet-500/10 border border-violet-500/30 rounded-full px-2.5 py-0.5 font-semibold">
                  <Zap className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  <span>Policy-compliant</span>
                </div>
              </div>
            </Card3D>
          </div>

          {/* Interactive Volume Trend Chart */}
          <Card3D intensity={3} glowColor="rgba(99, 102, 241, 0.12)">
            <div className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-xs dark:shadow-xl space-y-6 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Automated DM Volume Trend</h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">Daily message dispatch volume over the last {days} days.</p>
                </div>
              </div>

              {totalDms === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <Sparkles className="w-8 h-8 text-slate-400 dark:text-zinc-400 mx-auto" />
                  <p className="text-xs text-slate-600 dark:text-zinc-400">
                    No automated DM activity recorded in the selected period.
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Once followers trigger keywords on your Instagram account, volume metrics will appear here.
                  </p>
                </div>
              ) : (
                <div className="relative w-full overflow-hidden">
                  <svg
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    className="w-full h-48 sm:h-64 overflow-visible"
                    role="img"
                    aria-label={`Automated DM volume over the last ${days} days: ${totalDms} DMs sent, ${totalSuccess} delivered. Daily values are in the table below the chart.`}
                  >
                    <title>Automated DM volume trend</title>
                    <text x={paddingX} y={14} fontSize="11" fill="currentColor" className="text-slate-500 dark:text-zinc-400">{maxDms} DMs</text>
                    <text x={paddingX} y={svgHeight - 4} fontSize="11" fill="currentColor" className="text-slate-500 dark:text-zinc-400">{points[0]?.data.date}</text>
                    <text x={svgWidth - paddingX} y={svgHeight - 4} fontSize="11" textAnchor="end" fill="currentColor" className="text-slate-500 dark:text-zinc-400">{points[points.length - 1]?.data.date}</text>
                    <defs>
                      <linearGradient id="analyticsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366F1" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Gradient area */}
                    {areaD && <path d={areaD} fill="url(#analyticsGradient)" />}

                    {/* Main stroke line */}
                    {pathD && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#818CF8"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Interactive points */}
                    {points.map((pt, i) => (
                      <g key={i}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={hoveredIndex === i ? 7 : 5}
                          tabIndex={0}
                          role="button"
                          aria-label={`${pt.data.date}: ${pt.data.dms_sent} DMs, ${pt.data.success_count} delivered`}
                          className="fill-indigo-500 stroke-white dark:stroke-[#09090B] stroke-2 hover:fill-cyan-400 focus:fill-cyan-400 transition-all cursor-pointer shadow-md outline-none"
                          onMouseEnter={() => setHoveredIndex(i)}
                          onMouseLeave={() => setHoveredIndex(null)}
                          onFocus={() => setHoveredIndex(i)}
                          onBlur={() => setHoveredIndex(null)}
                          onClick={() => setHoveredIndex(i)}
                        />
                      </g>
                    ))}
                  </svg>

                  {/* Tooltip display */}
                  {hoveredIndex !== null && points[hoveredIndex] && (
                    <div
                      className="absolute top-2 left-1/2 -translate-x-1/2 bg-white dark:bg-[#181822]/95 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white rounded-xl px-3.5 py-2 text-xs shadow-2xl pointer-events-none font-mono backdrop-blur-md"
                    >
                      <span className="text-cyan-700 dark:text-cyan-400 font-bold">{points[hoveredIndex].data.date}</span>: {points[hoveredIndex].data.dms_sent} DMs ({points[hoveredIndex].data.success_count} delivered)
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card3D>
              {metrics.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer font-semibold text-slate-700 dark:text-zinc-200 min-h-[44px] flex items-center">Daily values (table)</summary>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead><tr><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">DMs sent</th><th className="py-2">Delivered</th></tr></thead>
                      <tbody>
                        {metrics.map((d) => (
                          <tr key={d.date} className="border-t border-slate-200 dark:border-white/10">
                            <td className="py-2 pr-4">{d.date}</td><td className="py-2 pr-4">{d.dms_sent}</td><td className="py-2">{d.success_count}</td>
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
