import { NextResponse } from 'next/server';
import { dbHealthCheck } from '@/lib/db';
import { isStorageConfigured } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const dbOk = await dbHealthCheck();
    return NextResponse.json({
      ok: dbOk,
      status: dbOk ? 'healthy' : 'degraded',
      services: {
        postgres: dbOk,
        auth: Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET),
        storage: isStorageConfigured(),
        aiGateway: Boolean(process.env.NEON_AI_GATEWAY_BASE_URL && process.env.NEON_AI_GATEWAY_TOKEN),
        realtime: Boolean(process.env.NEON_REALTIME_URL),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Health check failed:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json(
      { ok: false, status: 'error', timestamp: new Date().toISOString() },
      { status: 503 }
    );
  }
}
