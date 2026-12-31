import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { goalPatchSchema } from '@/lib/validation';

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

    const parsedBody = goalPatchSchema.safeParse(body);
    if (!parsedBody.success) {
      return Response.json({ error: 'Invalid body' }, { status: 400 });
    }

    const db = getDb();
    const goal = await db.goal.findFirst({ where: { id: params.id, studentId } });
    if (goal === null) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    const current = Math.min(Math.max(0, parsedBody.data.current), Math.max(0, goal.target));
    const updatedGoal = await db.goal.updateMany({
      where: { id: params.id, studentId },
      data: { current },
    });
    if (updatedGoal.count === 0) return Response.json({ error: 'Not found' }, { status: 404 });
    return Response.json({ ...goal, current });
  } catch {
    return Response.json({ error: 'Update failed' }, { status: 500 });
  }
}
