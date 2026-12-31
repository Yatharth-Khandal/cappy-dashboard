import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { priorityPatchSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsedBody = priorityPatchSchema.safeParse(body);
    if (!parsedBody.success) {
      return Response.json({ error: 'Invalid body' }, { status: 400 });
    }

    const db = getDb();
    const priority = await db.priority.findFirst({ where: { id: params.id, studentId } });
    if (priority === null) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    const updatedPriority = await db.priority.updateMany({
      where: { id: params.id, studentId },
      data: { completed: parsedBody.data.completed },
    });
    if (updatedPriority.count === 0) return Response.json({ error: 'Not found' }, { status: 404 });
    return Response.json({ ...priority, completed: parsedBody.data.completed });
  } catch {
    return Response.json({ error: 'Update failed' }, { status: 500 });
  }
}
