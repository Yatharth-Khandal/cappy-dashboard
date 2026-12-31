import { getCurrentStudentId, toSafeStudentSummary } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const student = await getDb().student.findUnique({ where: { id: studentId } });
    if (!student) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    return Response.json({ student: toSafeStudentSummary(student) });
  } catch {
    return Response.json({ error: 'Failed to load student' }, { status: 500 });
  }
}
