import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getActiveRoomView, STUDY_ROOM_STATUSES } from '@/lib/studyRooms';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

const paramsSchema = z.object({ id: z.string().min(1).max(128) });
const pingSchema = z.object({
  subject: z.string().trim().max(80).nullable().optional(),
  objective: z.string().trim().max(160).nullable().optional(),
  status: z.enum(STUDY_ROOM_STATUSES),
  remainingSeconds: z.number().int().min(0).max(86400),
  durationMinutes: z.number().int().min(1).max(480),
});

export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const parsedParams = paramsSchema.safeParse(params);
    if (!parsedParams.success) return Response.json({ error: 'Invalid room id' }, { status: 400 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }
    const parsed = pingSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid presence update' }, { status: 400 });

    const db = getDb();
    const key = { roomId_studentId: { roomId: parsedParams.data.id, studentId } };
    const participant = await db.studyRoomParticipant.findUnique({ where: key, select: { id: true, subject: true, objective: true } });
    if (!participant) return Response.json({ error: 'You are not a member of this room' }, { status: 404 });
    await db.studyRoomParticipant.update({
      where: key,
      data: {
        subject: parsed.data.subject !== undefined ? parsed.data.subject : participant.subject,
        objective: parsed.data.objective !== undefined ? parsed.data.objective : participant.objective,
        status: parsed.data.status,
        remainingSeconds: parsed.data.remainingSeconds,
        durationMinutes: parsed.data.durationMinutes,
        lastPingAt: new Date(),
      },
    });
    const room = await getActiveRoomView(parsedParams.data.id, studentId);
    if (!room) return Response.json({ error: 'Study room not found' }, { status: 404 });
    return Response.json({ room });
  } catch {
    return Response.json({ error: 'Failed to update room presence' }, { status: 500 });
  }
}
