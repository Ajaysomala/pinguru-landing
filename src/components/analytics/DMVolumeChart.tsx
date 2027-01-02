import React from 'react';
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

/** Clear-system chart colours: blue for sent, blue-mid for delivered. */
const CHART = {
	tick: '#434A6B',
	grid: '#E3E7F4',
	sent: '#1F3FE0',
	sentFill: '#E9EEFF',
	delivered: '#B9C7FF',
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
						<p className="gated-title">Detailed results are a paid feature</p>
						<p className="gated-desc">
							Move to Starter or Pro to see your daily DM charts and delivery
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
						When someone comments your word and PinGuru sends a DM, it will
						show up here.
					</span>
					<Link to="/rules" className="neon-btn">
						Create your first automation <ChevronRight size={15} />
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
										<CartesianGrid
									strokeDasharray="3 6"
									stroke={CHART.grid}
									vertical={false}
								/>
								<XAxis
									dataKey="date"
									tick={{ fontSize: 13, fill: CHART.tick }}
									tickLine={false}
									axisLine={false}
									tickMargin={10}
									minTickGap={28}
									tickFormatter={formatDate}
								/>
								<YAxis
									tick={{ fontSize: 13, fill: CHART.tick }}
									tickLine={false}
									axisLine={false}
									tickMargin={8}
									width={44}
									allowDecimals={false}
									label={{
										value: 'DMs per day',
										angle: -90,
										position: 'insideLeft',
										fill: CHART.tick,
										fontSize: 13,
									}}
								/>
								<Tooltip
									content={<CustomTooltip />}
									cursor={{ stroke: CHART.grid, strokeWidth: 1 }}
								/>
								<Area
									type="monotone"
									dataKey="dms_sent"
									name="DMs sent"
									stroke={CHART.sent}
									strokeWidth={3}
									fill={CHART.sentFill}
									dot={false}
									activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: CHART.sent }}
								/>
								<Area
									type="monotone"
									dataKey="success_count"
									name="Delivered"
									stroke={CHART.delivered}
									strokeWidth={2.5}
									fill={CHART.delivered} fillOpacity={0.45}
									dot={false}
									activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: CHART.delivered }}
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
