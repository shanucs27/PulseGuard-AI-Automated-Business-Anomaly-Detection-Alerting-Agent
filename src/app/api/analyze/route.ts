import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeTimeSeries,
  DataPoint,
  DetectionMethod,
} from '@/lib/anomaly-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      data,
      metricName = 'metric',
      method = 'zscore',
      threshold = 2.0,
    } = body as {
      data: DataPoint[];
      metricName?: string;
      method?: DetectionMethod;
      threshold?: number;
    };

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json(
        { error: 'Please provide a non-empty array of data points.' },
        { status: 400 }
      );
    }

    const summary = analyzeTimeSeries(data, metricName, method, Number(threshold));
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Analysis failed' },
      { status: 500 }
    );
  }
}
