import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { formatRoomCode, getActiveRoomView, safeDisplayName, STUDY_ROOM_PRESENCE_WINDOW_MS } from '@/lib/studyRooms';

export const dynamic = 'force-dynamic';

const joinSchema = z.object({
  code: z.string().trim().min(1).max(24).optional(),
  roomId: z.string().trim().min(1).max(128).optional(),
  displayName: z.string().trim().min(2).max(24).regex(/^[\p{L}\p{N}_ -]+$/u).optional(),
}).refine((value) => value.code !== undefined || value.roomId !== undefined, 'Enter a room code or select a room');

class JoinError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'JoinError';
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Enter a valid room code, room, and display name' }, { status: 400 });

    const db = getDb();
    const student = await db.student.findUnique({ where: { id: studentId }, select: { name: true } });
    if (!student) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const code = parsed.data.code ? formatRoomCode(parsed.data.code) : undefined;
    const roomId = await db.$transaction(async (tx) => {
      const room = parsed.data.roomId
        ? await tx.studyRoom.findUnique({ where: { id: parsed.data.roomId }, select: { id: true, code: true, isPrivate: true, maxMembers: true } })
        : code ? await tx.studyRoom.findUnique({ where: { code }, select: { id: true, code: true, isPrivate: true, maxMembers: true } }) : null;
      if (!room) throw new JoinError('Study room not found', 404);
      if (code !== undefined && code !== room.code) throw new JoinError('Room code does not match', 403);
      if (room.isPrivate && code === undefined) throw new JoinError('Enter the private room code to join', 403);

      const now = new Date();
      const activeAfter = new Date(now.getTime() - STUDY_ROOM_PRESENCE_WINDOW_MS);
      const membership = await tx.studyRoomParticipant.findUnique({ where: { roomId_studentId: { roomId: room.id, studentId } } });
      const activeCount = await tx.studyRoomParticipant.count({ where: { roomId: room.id, lastPingAt: { gte: activeAfter } } });
      const membershipIsActive = membership !== null && membership.lastPingAt >= activeAfter;
      if (!membershipIsActive && activeCount >= room.maxMembers) throw new JoinError('This room is full right now', 409);

      const displayName = safeDisplayName(parsed.data.displayName, student.name);
      await tx.studyRoomParticipant.upsert({
        where: { roomId_studentId: { roomId: room.id, studentId } },
        create: { roomId: room.id, studentId, displayName, status: 'studying', remainingSeconds: 0, durationMinutes: 25, lastPingAt: now },
        update: {
          displayName,
          status: 'studying',
          remainingSeconds: 0,
          durationMinutes: 25,
          lastPingAt: now,
        },
      });
      return room.id;
    });

    const room = await getActiveRoomView(roomId, studentId);
    if (!room) return Response.json({ error: 'Study room not found' }, { status: 404 });
    return Response.json({ room });
  } catch (error) {
    if (error instanceof JoinError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: 'Failed to join study room' }, { status: 500 });
  }
}
