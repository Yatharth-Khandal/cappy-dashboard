import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { STUDY_ROOM_PRESENCE_WINDOW_MS } from '@/lib/studyRooms';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

const paramsSchema = z.object({ id: z.string().min(1).max(128) });

class LeaveError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'LeaveError';
  }
}

export async function POST(_request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const parsed = paramsSchema.safeParse(params);
    if (!parsed.success) return Response.json({ error: 'Invalid room id' }, { status: 400 });

    const roomClosed = await getDb().$transaction(async (tx) => {
      const room = await tx.studyRoom.findUnique({ where: { id: parsed.data.id }, select: { id: true, ownerId: true } });
      if (!room) throw new LeaveError('Study room not found', 404);
      const membership = await tx.studyRoomParticipant.findUnique({ where: { roomId_studentId: { roomId: room.id, studentId } }, select: { id: true } });
      if (!membership && room.ownerId !== studentId) throw new LeaveError('You are not a member of this room', 404);
      if (membership) await tx.studyRoomParticipant.delete({ where: { id: membership.id } });

      if (room.ownerId !== studentId) return false;
      const activeAfter = new Date(Date.now() - STUDY_ROOM_PRESENCE_WINDOW_MS);
      const nextOwner = await tx.studyRoomParticipant.findFirst({
        where: { roomId: room.id, lastPingAt: { gte: activeAfter } },
        orderBy: { joinedAt: 'asc' },
        select: { studentId: true },
      });
      if (nextOwner) {
        await tx.studyRoom.update({ where: { id: room.id }, data: { ownerId: nextOwner.studentId } });
        return false;
      }

      await tx.studyRoomParticipant.deleteMany({ where: { roomId: room.id } });
      await tx.studyRoom.delete({ where: { id: room.id } });
      return true;
    });
    return Response.json({ success: true, roomClosed });
  } catch (error) {
    if (error instanceof LeaveError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: 'Failed to leave study room' }, { status: 500 });
  }
}
