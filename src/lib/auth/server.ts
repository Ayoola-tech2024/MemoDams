import { createNeonAuth } from '@neon/auth/next/server';

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
});

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const { data: session } = await auth.getSession();
    const user = session?.user;
    if (!user?.id) return null;
    return {
      id: user.id,
      email: user.email || '',
      name: user.name || null,
      image: user.image || null,
    };
  } catch {
    return null;
  }
}
