import { clearSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(): Promise<Response> {
  try {
    await clearSession();
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: 'Failed to log out' }, { status: 500 });
  }
}
