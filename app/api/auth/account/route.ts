import { getCurrentStudentId, clearSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function DELETE(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    await getDb().student.delete({ where: { id: studentId } });
    await clearSession();
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: 'Failed to delete account' }, { status: 500 });
  }
}
