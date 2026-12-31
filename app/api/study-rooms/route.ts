import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { makeRoomCode, safeDisplayName, safeParticipant, STUDY_ROOM_PRESENCE_WINDOW_MS } from '@/lib/studyRooms';

export const dynamic = 'force-dynamic';

const createRoomSchema = z.object({
  name: z.string().trim().min(2).max(60),
  isPrivate: z.boolean(),
  maxMembers: z.number().int().min(2).max(30),
  subject: z.string().trim().max(80).optional(),
  objective: z.string().trim().max(160).optional(),
});

function isUniqueCodeConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const now = Date.now();
    const activeSince = new Date(now - STUDY_ROOM_PRESENCE_WINDOW_MS);
    const rooms = await getDb().studyRoom.findMany({
      where: {
        OR: [
          { isPrivate: false },
          { ownerId: studentId },
          { participants: { some: { studentId } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        code: true,
        isPrivate: true,
        subject: true,
        ownerId: true,
        maxMembers: true,
        createdAt: true,
        participants: {
          where: { lastPingAt: { gte: activeSince } },
          orderBy: { joinedAt: 'asc' },
          select: { studentId: true, displayName: true, subject: true, objective: true, status: true, remainingSeconds: true, lastPingAt: true },
        },
      },
    });

    return Response.json({ rooms: rooms.map((room) => {
      const isOwner = room.ownerId === studentId;
      const isMember = room.participants.some((participant) => participant.studentId === studentId);
      const exposeParticipants = isOwner || isMember;
      return {
        id: room.id,
        name: room.name,
        code: room.code,
        isPrivate: room.isPrivate,
        subject: room.subject,
        maxMembers: room.maxMembers,
        createdAt: room.createdAt,
        isOwner,
        isMember,
        participantCount: room.participants.length,
        participants: exposeParticipants ? room.participants.map((participant) => safeParticipant(participant, studentId, now)) : [],
      };
    }) });
  } catch {
    return Response.json({ error: 'Failed to load study rooms' }, { status: 500 });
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
    const parsed = createRoomSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid study room settings' }, { status: 400 });

    const db = getDb();
    const student = await db.student.findUnique({ where: { id: studentId }, select: { name: true } });
    if (!student) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const displayName = safeDisplayName(undefined, student.name);
    let createdRoom: { id: string; name: string; code: string; isPrivate: boolean; subject: string | null; maxMembers: number; createdAt: Date } | null = null;
    let participant: Awaited<ReturnType<typeof db.studyRoomParticipant.create>> | null = null;

    for (let attempt = 0; attempt < 6 && createdRoom === null; attempt += 1) {
      const code = makeRoomCode();
      try {
        const result = await db.$transaction(async (tx) => {
          const room = await tx.studyRoom.create({
            data: { name: parsed.data.name, code, isPrivate: parsed.data.isPrivate, ownerId: studentId, subject: parsed.data.subject || null, maxMembers: parsed.data.maxMembers },
            select: { id: true, name: true, code: true, isPrivate: true, subject: true, maxMembers: true, createdAt: true },
          });
          const roomParticipant = await tx.studyRoomParticipant.create({
            data: {
              roomId: room.id,
              studentId,
              displayName,
              subject: parsed.data.subject || null,
              objective: parsed.data.objective || null,
              status: 'studying',
              remainingSeconds: 0,
              durationMinutes: 25,
              lastPingAt: new Date(),
            },
          });
          return { room, participant: roomParticipant };
        });
        createdRoom = result.room;
        participant = result.participant;
      } catch (error) {
        if (!isUniqueCodeConflict(error)) throw error;
      }
    }
    if (!createdRoom || !participant) return Response.json({ error: 'Could not create a unique room code. Please try again.' }, { status: 503 });

    return Response.json({
      room: {
        id: createdRoom.id,
        name: createdRoom.name,
        code: createdRoom.code,
        isPrivate: createdRoom.isPrivate,
        subject: createdRoom.subject,
        maxMembers: createdRoom.maxMembers,
        createdAt: createdRoom.createdAt,
        isOwner: true,
        isMember: true,
        participantCount: 1,
        participants: [safeParticipant(participant, studentId)],
      },
    }, { status: 201 });
  } catch {
    return Response.json({ error: 'Failed to create study room' }, { status: 500 });
  }
}
