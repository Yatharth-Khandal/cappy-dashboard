import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getSessionsForStudent } from '@/lib/sessions';

export const dynamic = 'force-dynamic';

const createSessionSchema = z.object({
  subject: z.string().min(1),
  objective: z.string().min(1),
  durationMinutes: z.number().int().min(1).max(480),
  objectiveAchieved: z.boolean(),
});

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const sessions = await getSessionsForStudent(studentId);
    return Response.json(sessions);
  } catch {
    return Response.json({ error: 'Failed to load sessions' }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let requestBody: unknown;
    try {
      requestBody = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsedBody = createSessionSchema.safeParse(requestBody);
    if (!parsedBody.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const session = await getDb().studySession.create({
      data: {
        ...parsedBody.data,
        studentId,
        startedAt: new Date(),
      },
    });
    return Response.json(session, { status: 201 });
  } catch {
    return Response.json({ error: 'Failed to create session' }, { status: 500 });
  }
}
