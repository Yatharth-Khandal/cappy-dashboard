import { getCurrentStudentId } from '@/lib/auth';
import { getLeaderboardOverview } from '@/lib/leaderboard';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const overview = await getLeaderboardOverview(studentId);
    return Response.json(overview);
  } catch {
    return Response.json({ error: 'Failed to load leaderboard' }, { status: 500 });
  }
}
