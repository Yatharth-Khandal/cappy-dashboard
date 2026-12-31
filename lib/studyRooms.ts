import 'server-only';

import { randomInt } from 'node:crypto';
import type { StudyRoomParticipant } from '@prisma/client';
import { getDb } from '@/lib/db';

export const STUDY_ROOM_PRESENCE_WINDOW_MS = 2 * 60 * 1000;
export const STUDY_ROOM_STATUSES = ['studying', 'break', 'idle'] as const;

export interface SafeRoomParticipant {
  displayName: string;
  subject: string | null;
  objective: string | null;
  status: string;
  remainingSeconds: number;
  lastPingAt: Date;
  freshnessSeconds: number;
  isSelf: boolean;
}

export interface SafeStudyRoom {
  id: string;
  name: string;
  code: string;
  isPrivate: boolean;
  subject: string | null;
  maxMembers: number;
  createdAt: Date;
  isOwner: boolean;
  isMember: boolean;
  participantCount: number;
  participants: SafeRoomParticipant[];
}

type ParticipantForView = Pick<StudyRoomParticipant, 'studentId' | 'displayName' | 'subject' | 'objective' | 'status' | 'remainingSeconds' | 'lastPingAt'>;

export function makeRoomCode(): string {
  return `FOCUS-${randomInt(1000, 10000)}`;
}

export function safeDisplayName(value: string | null | undefined, fallbackName?: string): string {
  const candidate = (value ?? fallbackName ?? '').trim().replace(/\s+/g, ' ');
  if (/^[\p{L}\p{N}_ -]{2,24}$/u.test(candidate) && !candidate.includes('@')) return candidate;
  const firstName = (fallbackName ?? '').trim().split(/\s+/)[0]?.replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 20);
  return firstName && firstName.length >= 2 ? firstName : `Student-${randomInt(1000, 10000)}`;
}

export function safeParticipant(participant: ParticipantForView, studentId: string, now = Date.now()): SafeRoomParticipant {
  return {
    displayName: participant.displayName,
    subject: participant.subject,
    objective: participant.objective,
    status: participant.status,
    remainingSeconds: participant.remainingSeconds,
    lastPingAt: participant.lastPingAt,
    freshnessSeconds: Math.max(0, Math.floor((now - participant.lastPingAt.getTime()) / 1000)),
    isSelf: participant.studentId === studentId,
  };
}

export function formatRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export async function getActiveRoomView(roomId: string, studentId: string): Promise<SafeStudyRoom | null> {
  const now = Date.now();
  const room = await getDb().studyRoom.findUnique({
    where: { id: roomId },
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
        where: { lastPingAt: { gte: new Date(now - STUDY_ROOM_PRESENCE_WINDOW_MS) } },
        orderBy: { joinedAt: 'asc' },
        select: { studentId: true, displayName: true, subject: true, objective: true, status: true, remainingSeconds: true, lastPingAt: true },
      },
    },
  });
  if (!room) return null;
  return {
    id: room.id,
    name: room.name,
    code: room.code,
    isPrivate: room.isPrivate,
    subject: room.subject,
    maxMembers: room.maxMembers,
    createdAt: room.createdAt,
    isOwner: room.ownerId === studentId,
    isMember: room.participants.some((participant) => participant.studentId === studentId),
    participantCount: room.participants.length,
    participants: room.participants.map((participant) => safeParticipant(participant, studentId, now)),
  };
}
