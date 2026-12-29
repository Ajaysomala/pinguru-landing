import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
	Area,
	AreaChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts';
import { ChevronRight, Lock, MessageSquare } from 'lucide-react';
import type { AnalyticsData } from '../../lib/types';
import '../../styles/analytics.css';

interface DMVolumeChartProps {
	isLocked: boolean;
	loading: boolean;
	data: AnalyticsData[];
	days: 7 | 30;
	/** Omit when the page already renders its own date-range control. */
	onDaysChange?: (days: 7 | 30) => void;
}

/** Axis/grid colours that stay readable in both themes. */
const useChartTheme = () => {
	const read = () =>
		typeof document !== 'undefined' &&
		document.documentElement.getAttribute('data-theme') === 'light';
	const [isLight, setIsLight] = useState<boolean>(read);

	useEffect(() => {
		const observer = new MutationObserver(() => setIsLight(read()));
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme'],
		});
		return () => observer.disconnect();
	}, []);

	return {
		tick: isLight ? '#3E4468' : '#B8BEDD',
		grid: isLight ? 'rgba(80, 90, 180, 0.16)' : 'rgba(255, 255, 255, 0.10)',
	};
};

const formatDate = (value: string) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? value
		: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const CustomTooltip = ({ active, payload, label }: any) => {
	if (!active || !payload?.length) return null;

	return (
		<div className="pgc-chart-tooltip">
			<div className="date">{formatDate(label)}</div>
			<div className="sent">{payload[0]?.value ?? 0} DMs sent</div>
			{payload[1] && <div className="delivered">{payload[1]?.value ?? 0} delivered</div>}
		</div>
	);
};

export const DMVolumeChart: React.FC<DMVolumeChartProps> = ({
	isLocked,
	loading,
	data,
	days,
	onDaysChange,
}) => {
	const theme = useChartTheme();

	return (
		<div className="chart-card">
			<div className="chart-header">
				<div>
					<h3 className="chart-title">DMs sent each day</h3>
					<p className="chart-subtitle">
						How many automatic DMs PinGuru sent for you, and how many reached
						people's inbox, over the last {days} days.
					</p>
				</div>
				{!isLocked && onDaysChange && (
					<div className="chart-toggle" role="group" aria-label="Date range">
						{([7, 30] as const).map((range) => (
							<button
								key={range}
								type="button"
								aria-pressed={days === range}
								className={`chart-toggle-btn ${days === range ? 'active' : ''}`}
								onClick={() => onDaysChange(range)}
							>
								{range === 7 ? '7 days' : '30 days'}
							</button>
						))}
					</div>
				)}
			</div>

			{isLocked ? (
				<div className="gated-overlay">
					<div className="gated-message">
						<div className="gated-icon">
							<Lock size={22} />
						</div>
						<p className="gated-title">Detailed analytics is a paid feature</p>
						<p className="gated-desc">
							Upgrade to Starter or Pro to see your daily DM charts and delivery
							rate.
						</p>
						<Link to="/billing" className="neon-btn">
							See plans <ChevronRight size={15} />
						</Link>
					</div>
				</div>
			) : loading ? (
				<div className="pgc-chart-state" role="status" aria-label="Loading chart">
					<div className="pgc-chart-spinner" aria-hidden="true" />
					<span>Loading your results…</span>
				</div>
			) : data.length === 0 ? (
				<div className="pgc-chart-state">
					<MessageSquare size={30} aria-hidden="true" />
					<strong>No DMs sent in this period yet</strong>
					<span>
						When someone comments your keyword and PinGuru sends a DM, it will
						show up here.
					</span>
					<Link to="/rules" className="neon-btn">
						Create your first flow <ChevronRight size={15} />
					</Link>
				</div>
			) : (
				<>
					<div
						role="img"
						aria-label={`Chart of DMs sent and delivered each day over the last ${days} days. The same numbers are in the daily values table below.`}
					>
						<ResponsiveContainer width="100%" height={280}>
							<AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
								<defs>
									<linearGradient id="pgcSentStroke" x1="0" y1="0" x2="1" y2="0">
										<stop offset="0%" stopColor="#7C3AED" />
										<stop offset="55%" stopColor="#EC4899" />
										<stop offset="100%" stopColor="#06B6D4" />
									</linearGradient>
									<linearGradient id="pgcSentFill" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#EC4899" stopOpacity={0.38} />
										<stop offset="55%" stopColor="#7C3AED" stopOpacity={0.18} />
										<stop offset="100%" stopColor="#06B6D4" stopOpacity={0.02} />
									</linearGradient>
									<linearGradient id="pgcDeliveredFill" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#22D3EE" stopOpacity={0.30} />
										<stop offset="100%" stopColor="#22D3EE" stopOpacity={0.02} />
									</linearGradient>
								</defs>
								<CartesianGrid
									strokeDasharray="3 6"
									stroke={theme.grid}
									vertical={false}
								/>
								<XAxis
									dataKey="date"
									tick={{ fontSize: 12, fill: theme.tick }}
									tickLine={false}
									axisLine={false}
									tickMargin={10}
									minTickGap={28}
									tickFormatter={formatDate}
								/>
								<YAxis
									tick={{ fontSize: 12, fill: theme.tick }}
									tickLine={false}
									axisLine={false}
									tickMargin={8}
									width={44}
									allowDecimals={false}
									label={{
										value: 'DMs per day',
										angle: -90,
										position: 'insideLeft',
										fill: theme.tick,
										fontSize: 12,
									}}
								/>
								<Tooltip
									content={<CustomTooltip />}
									cursor={{ stroke: theme.grid, strokeWidth: 1 }}
								/>
								<Area
									type="monotone"
									dataKey="dms_sent"
									name="DMs sent"
									stroke="url(#pgcSentStroke)"
									strokeWidth={3}
									fill="url(#pgcSentFill)"
									dot={false}
									activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: '#EC4899' }}
								/>
								<Area
									type="monotone"
									dataKey="success_count"
									name="Delivered"
									stroke="#22D3EE"
									strokeWidth={2.5}
									fill="url(#pgcDeliveredFill)"
									dot={false}
									activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: '#22D3EE' }}
								/>
							</AreaChart>
						</ResponsiveContainer>
					</div>
					<div className="pgc-chart-legend" aria-hidden="true">
						<span>
							<span className="pgc-legend-swatch pgc-legend-sent" /> DMs sent
						</span>
						<span>
							<span className="pgc-legend-swatch pgc-legend-delivered" /> Delivered to
							inbox
						</span>
					</div>
				</>
			)}
		</div>
	);
};

export default DMVolumeChart;
