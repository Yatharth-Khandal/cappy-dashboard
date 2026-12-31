import { getCurrentStudentId } from '@/lib/auth';
import { getHomepagePayload } from '@/lib/homepage';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    return Response.json(await getHomepagePayload(studentId));
  } catch {
    return Response.json({ error: 'Failed to load homepage' }, { status: 500 });
  }
}
