import { NextRequest, NextResponse } from 'next/server';
import { AnalysisSummary } from '@/lib/anomaly-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { webhookUrl, summary, recipientEmail } = body as {
      webhookUrl?: string;
      recipientEmail?: string;
      summary: AnalysisSummary;
    };

    if (!summary) {
      return NextResponse.json(
        { error: 'Missing analysis summary.' },
        { status: 400 }
      );
    }

    const flagged = summary.points.filter((p) => p.isAnomaly);
    const alertTitle = `[AI Anomaly Agent] ${summary.anomalyCount} Anomalies Detected in ${summary.metricName}`;
    const alertLines = flagged
      .slice(0, 5)
      .map(
        (a) =>
          `• *${a.date}* (${a.severity.toUpperCase()} ${a.direction}): ${a.value.toLocaleString()} (${a.deviationPct >= 0 ? '+' : ''}${a.deviationPct}% vs baseline)`
      )
      .join('\n');

    const payload = {
      text: `${alertTitle}\n\n${summary.executiveSummary}\n\n*Flagged Events:*\n${alertLines || 'None'}\n\n*Health Score:* ${summary.healthScore}/100`,
      subject: alertTitle,
      recipient: recipientEmail || 'stakeholders@company.com',
      timestamp: new Date().toISOString(),
    };

    let delivered = false;
    let deliveryNote = 'Simulated alert generated (no external webhook URL provided).';

    if (webhookUrl && webhookUrl.startsWith('http')) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      delivered = res.ok;
      deliveryNote = res.ok
        ? `Webhook delivered successfully (HTTP ${res.status}).`
        : `Webhook returned HTTP ${res.status}.`;
    }

    return NextResponse.json({
      ok: true,
      delivered,
      deliveryNote,
      preview: payload,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Alert dispatch failed' },
      { status: 500 }
    );
  }
}
