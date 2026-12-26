import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const reqSchema = z.object({
  text: z.string().trim().min(10).max(20_000),
});

interface GatewayModel {
  id: string;
  enabled?: boolean;
  unavailable_reason?: string;
  recovery_url?: string;
  expiration_date?: string | null;
  features?: { chat?: boolean };
  endpoints?: string[];
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL;
  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  if (!baseUrl || !token) {
    return NextResponse.json(
      { ok: false, error: 'Neon AI Gateway is not configured on this environment.' },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = reqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Provide at least 10 characters of plain text.' }, { status: 400 });
  }

  // Discover live enabled model from the branch gateway
  const modelsRes = await fetch(`${baseUrl}/v1/models`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!modelsRes.ok) {
    return NextResponse.json(
      { ok: false, error: `AI Gateway models check returned ${modelsRes.status}.` },
      { status: 502 }
    );
  }

  const modelsData = (await modelsRes.json()) as { data?: GatewayModel[] };
  const models = Array.isArray(modelsData.data) ? modelsData.data : [];
  const enabledModel = models.find(
    (m) =>
      m.enabled === true &&
      !m.expiration_date &&
      (m.features?.chat || (m.endpoints || []).includes('/v1/chat/completions'))
  );

  if (!enabledModel) {
    const first = models[0];
    return NextResponse.json(
      {
        ok: false,
        needsCredits: true,
        unavailableReason: first?.unavailable_reason || 'no_enabled_models',
        recoveryUrl: first?.recovery_url || null,
        error:
          'Neon AI Gateway is wired up, but no models are enabled yet because this Neon account needs AI Gateway credits.',
      },
      { status: 402 }
    );
  }

  const chatRes = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: enabledModel.id,
      messages: [
        {
          role: 'system',
          content:
            'Summarize the note in 3 short plain bullet points. Do not use em dashes or filler words. Never repeat secrets if present.',
        },
        { role: 'user', content: parsed.data.text },
      ],
      max_tokens: 220,
    }),
  });

  if (!chatRes.ok) {
    return NextResponse.json(
      { ok: false, error: `AI Gateway inference returned ${chatRes.status}.` },
      { status: 502 }
    );
  }

  const chatData = (await chatRes.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const summary = chatData.choices?.[0]?.message?.content?.trim() || '';

  return NextResponse.json({ ok: true, model: enabledModel.id, summary });
}
