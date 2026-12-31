import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

const paramsSchema = z.object({ id: z.string().min(1).max(128) });

export async function DELETE(_request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const parsed = paramsSchema.safeParse(params);
    if (!parsed.success) return Response.json({ error: 'Invalid room id' }, { status: 400 });

    const deleted = await getDb().studyRoom.deleteMany({ where: { id: parsed.data.id, ownerId: studentId } });
    if (deleted.count === 0) return Response.json({ error: 'Study room not found' }, { status: 404 });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: 'Failed to delete study room' }, { status: 500 });
  }
}
