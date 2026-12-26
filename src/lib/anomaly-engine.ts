export type DetectionMethod = 'zscore' | 'iqr' | 'moving_avg';

export type Severity = 'critical' | 'warning' | 'normal';

export type Direction = 'spike' | 'drop' | 'normal';

export interface DataPoint {
  date: string;
  value: number;
  [key: string]: string | number;
}

export interface AnalyzedPoint {
  date: string;
  value: number;
  baseline: number;
  upperBound: number;
  lowerBound: number;
  zScore: number;
  deviationPct: number;
  isAnomaly: boolean;
  severity: Severity;
  direction: Direction;
  explanation: string;
}

export interface AnalysisSummary {
  metricName: string;
  method: DetectionMethod;
  threshold: number;
  totalPoints: number;
  anomalyCount: number;
  criticalCount: number;
  warningCount: number;
  healthScore: number;
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  largestDeviation: AnalyzedPoint | null;
  executiveSummary: string;
  actionItems: string[];
  points: AnalyzedPoint[];
}

export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  dateColumn: string;
  metricColumns: string[];
  data: Record<string, string | number>[];
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function stdDev(values: number[], avg: number): number {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length;
  return Math.sqrt(variance);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function analyzeTimeSeries(
  rawPoints: DataPoint[],
  metricName: string,
  method: DetectionMethod = 'zscore',
  threshold = 2.0
): AnalysisSummary {
  const valid = rawPoints
    .map((p) => ({
      date: String(p.date ?? ''),
      value: Number(p.value),
    }))
    .filter((p) => p.date && !Number.isNaN(p.value));

  const values = valid.map((p) => p.value);
  const avg = mean(values);
  const sd = stdDev(values, avg);
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = percentile(sorted, 0.25);
  const q3 = percentile(sorted, 0.75);
  const iqr = q3 - q1;

  const windowSize = Math.min(7, Math.max(3, Math.floor(valid.length / 5)));

  const points: AnalyzedPoint[] = valid.map((pt, idx) => {
    let baseline = avg;
    let upperBound = avg + threshold * (sd || 1);
    let lowerBound = avg - threshold * (sd || 1);

    if (method === 'iqr') {
      const factor = threshold * 0.75; // default ~1.5 when threshold=2.0
      baseline = percentile(sorted, 0.5);
      upperBound = q3 + factor * (iqr || 1);
      lowerBound = q1 - factor * (iqr || 1);
    } else if (method === 'moving_avg') {
      const start = Math.max(0, idx - windowSize);
      const slice = values.slice(start, idx);
      const localAvg = slice.length > 0 ? mean(slice) : avg;
      const localSd = slice.length > 1 ? stdDev(slice, localAvg) : sd;
      baseline = localAvg;
      upperBound = localAvg + threshold * (localSd || sd || 1);
      lowerBound = localAvg - threshold * (localSd || sd || 1);
    }

    const zScore = sd > 0 ? (pt.value - baseline) / sd : 0;
    const deviationPct =
      baseline !== 0 ? ((pt.value - baseline) / Math.abs(baseline)) * 100 : 0;

    const isAbove = pt.value > upperBound;
    const isBelow = pt.value < lowerBound;
    const isAnomaly = isAbove || isBelow;

    const direction: Direction = isAbove
      ? 'spike'
      : isBelow
        ? 'drop'
        : 'normal';

    let severity: Severity = 'normal';
    if (isAnomaly) {
      const absZ = Math.abs(zScore);
      severity = absZ >= threshold + 0.8 || Math.abs(deviationPct) >= 45 ? 'critical' : 'warning';
    }

    const formattedPct = `${deviationPct >= 0 ? '+' : ''}${deviationPct.toFixed(1)}%`;
    const explanation = isAnomaly
      ? `${metricName} experienced a ${severity} ${direction} on ${pt.date}: recorded ${pt.value.toLocaleString()} vs. expected baseline of ${baseline.toFixed(1)} (${formattedPct}).`
      : `${metricName} on ${pt.date} (${pt.value.toLocaleString()}) is within normal operating range.`;

    return {
      date: pt.date,
      value: pt.value,
      baseline: Number(baseline.toFixed(2)),
      upperBound: Number(upperBound.toFixed(2)),
      lowerBound: Number(lowerBound.toFixed(2)),
      zScore: Number(zScore.toFixed(2)),
      deviationPct: Number(deviationPct.toFixed(1)),
      isAnomaly,
      severity,
      direction,
      explanation,
    };
  });

  const anomalies = points.filter((p) => p.isAnomaly);
  const criticalCount = anomalies.filter((p) => p.severity === 'critical').length;
  const warningCount = anomalies.filter((p) => p.severity === 'warning').length;

  const largestDeviation =
    anomalies.length > 0
      ? anomalies.reduce((prev, curr) =>
          Math.abs(curr.deviationPct) > Math.abs(prev.deviationPct) ? curr : prev
        )
      : null;

  const anomalyRatio = valid.length > 0 ? anomalies.length / valid.length : 0;
  const healthScore = Math.max(
    0,
    Math.min(100, Math.round(100 - anomalyRatio * 180 - criticalCount * 6))
  );

  const executiveSummary = buildExecutiveSummary(
    metricName,
    valid.length,
    anomalies,
    criticalCount,
    warningCount,
    avg,
    largestDeviation
  );

  const actionItems = buildActionItems(metricName, anomalies, largestDeviation);

  return {
    metricName,
    method,
    threshold,
    totalPoints: valid.length,
    anomalyCount: anomalies.length,
    criticalCount,
    warningCount,
    healthScore,
    mean: Number(avg.toFixed(2)),
    stdDev: Number(sd.toFixed(2)),
    min: values.length ? Math.min(...values) : 0,
    max: values.length ? Math.max(...values) : 0,
    largestDeviation,
    executiveSummary,
    actionItems,
    points,
  };
}

function buildExecutiveSummary(
  metricName: string,
  totalPoints: number,
  anomalies: AnalyzedPoint[],
  criticalCount: number,
  warningCount: number,
  avg: number,
  largest: AnalyzedPoint | null
): string {
  if (anomalies.length === 0) {
    return `All ${totalPoints} observations for ${metricName} are operating within expected statistical bounds (baseline average: ${avg.toFixed(1)}). No automated stakeholder alerts are required.`;
  }

  const spikes = anomalies.filter((a) => a.direction === 'spike').length;
  const drops = anomalies.filter((a) => a.direction === 'drop').length;
  const pattern =
    spikes > 0 && drops > 0
      ? `${spikes} unexpected spike(s) and ${drops} sharp drop(s)`
      : spikes > 0
        ? `${spikes} unexpected spike(s)`
        : `${drops} sharp drop(s)`;

  const largestText = largest
    ? ` The most significant deviation occurred on ${largest.date}, where ${metricName} hit ${largest.value.toLocaleString()} (${largest.deviationPct >= 0 ? '+' : ''}${largest.deviationPct}% vs. baseline).`
    : '';

  return `The AI Anomaly Agent scanned ${totalPoints} records for ${metricName} and flagged ${anomalies.length} anomalies (${criticalCount} critical, ${warningCount} warning), consisting of ${pattern}.${largestText}`;
}

function buildActionItems(
  metricName: string,
  anomalies: AnalyzedPoint[],
  largest: AnalyzedPoint | null
): string[] {
  if (anomalies.length === 0) {
    return [
      `Continue scheduled monitoring of ${metricName} at the current threshold.`,
      'No immediate investigation or stakeholder escalation needed.',
    ];
  }

  const items: string[] = [];
  if (largest?.direction === 'drop') {
    items.push(
      `Investigate root cause of the ${largest.date} drop in ${metricName} (check tracking pixels, payment gateway, or upstream pipeline outages).`
    );
  } else if (largest?.direction === 'spike') {
    items.push(
      `Verify whether the ${largest.date} spike in ${metricName} was driven by a planned campaign, bot traffic, or duplicate event logging.`
    );
  }

  items.push(
    'Dispatch automated Slack/Email alert to the Revenue & Operations channel with the flagged dates.'
  );
  items.push(
    'Cross-reference flagged dates against deployment logs and marketing calendar.'
  );
  return items;
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'ecommerce-sales',
    name: 'E-Commerce Daily Revenue ($)',
    description: '30-day online store revenue with a flash-sale spike and a checkout outage drop.',
    dateColumn: 'date',
    metricColumns: ['revenue', 'orders', 'traffic'],
    data: [
      { date: '2026-11-01', revenue: 12400, orders: 210, traffic: 5400 },
      { date: '2026-11-02', revenue: 13100, orders: 224, traffic: 5620 },
      { date: '2026-11-03', revenue: 11950, orders: 198, traffic: 5180 },
      { date: '2026-11-04', revenue: 12800, orders: 215, traffic: 5490 },
      { date: '2026-11-05', revenue: 13400, orders: 229, traffic: 5710 },
      { date: '2026-11-06', revenue: 14100, orders: 241, traffic: 6020 },
      { date: '2026-11-07', revenue: 13850, orders: 235, traffic: 5890 },
      { date: '2026-11-08', revenue: 12600, orders: 212, traffic: 5410 },
      { date: '2026-11-09', revenue: 28900, orders: 495, traffic: 11200 },
      { date: '2026-11-10', revenue: 13200, orders: 221, traffic: 5580 },
      { date: '2026-11-11', revenue: 12900, orders: 218, traffic: 5460 },
      { date: '2026-11-12', revenue: 13500, orders: 230, traffic: 5730 },
      { date: '2026-11-13', revenue: 12750, orders: 214, traffic: 5390 },
      { date: '2026-11-14', revenue: 13150, orders: 220, traffic: 5540 },
      { date: '2026-11-15', revenue: 3900, orders: 64, traffic: 5310 },
      { date: '2026-11-16', revenue: 12850, orders: 216, traffic: 5470 },
      { date: '2026-11-17', revenue: 13300, orders: 226, traffic: 5690 },
      { date: '2026-11-18', revenue: 13650, orders: 232, traffic: 5810 },
      { date: '2026-11-19', revenue: 12950, orders: 219, traffic: 5500 },
      { date: '2026-11-20', revenue: 13450, orders: 228, traffic: 5720 },
      { date: '2026-11-21', revenue: 14200, orders: 244, traffic: 6080 },
      { date: '2026-11-22', revenue: 13700, orders: 233, traffic: 5840 },
      { date: '2026-11-23', revenue: 13100, orders: 222, traffic: 5590 },
      { date: '2026-11-24', revenue: 26400, orders: 452, traffic: 10150 },
      { date: '2026-11-25', revenue: 13900, orders: 237, traffic: 5910 },
      { date: '2026-11-26', revenue: 13250, orders: 223, traffic: 5640 },
      { date: '2026-11-27', revenue: 12800, orders: 215, traffic: 5430 },
      { date: '2026-11-28', revenue: 13600, orders: 231, traffic: 5780 },
      { date: '2026-11-29', revenue: 14050, orders: 239, traffic: 5990 },
      { date: '2026-11-30', revenue: 13550, orders: 229, traffic: 5750 },
    ],
  },
  {
    id: 'saas-signups',
    name: 'SaaS Daily Sign-ups & Churn',
    description: 'B2B SaaS user sign-ups showing a ProductHunt launch spike and an auth bug drop.',
    dateColumn: 'date',
    metricColumns: ['signups', 'churned_users'],
    data: [
      { date: '2026-11-01', signups: 142, churned_users: 8 },
      { date: '2026-11-02', signups: 151, churned_users: 7 },
      { date: '2026-11-03', signups: 138, churned_users: 9 },
      { date: '2026-11-04', signups: 147, churned_users: 6 },
      { date: '2026-11-05', signups: 155, churned_users: 8 },
      { date: '2026-11-06', signups: 149, churned_users: 7 },
      { date: '2026-11-07', signups: 144, churned_users: 8 },
      { date: '2026-11-08', signups: 389, churned_users: 9 },
      { date: '2026-11-09', signups: 162, churned_users: 7 },
      { date: '2026-11-10', signups: 154, churned_users: 8 },
      { date: '2026-11-11', signups: 148, churned_users: 6 },
      { date: '2026-11-12', signups: 152, churned_users: 7 },
      { date: '2026-11-13', signups: 146, churned_users: 9 },
      { date: '2026-11-14', signups: 150, churned_users: 8 },
      { date: '2026-11-15', signups: 141, churned_users: 7 },
      { date: '2026-11-16', signups: 34, churned_users: 29 },
      { date: '2026-11-17', signups: 145, churned_users: 8 },
      { date: '2026-11-18', signups: 153, churned_users: 7 },
      { date: '2026-11-19', signups: 158, churned_users: 6 },
      { date: '2026-11-20', signups: 149, churned_users: 8 },
    ],
  },
];
