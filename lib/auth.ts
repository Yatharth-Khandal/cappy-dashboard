import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from '@/lib/db';

const SESSION_COOKIE = 'student_session';
const SESSION_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;
const SALT_BYTES = 16;
const HASH_BYTES = 64;

function scrypt(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, HASH_BYTES, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await scrypt(password, salt);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, saltHex, hashHex, ...extra] = stored.split('$');
  if (
    algorithm !== 'scrypt' ||
    saltHex === undefined ||
    hashHex === undefined ||
    extra.length !== 0 ||
    !/^[a-f\d]{32}$/i.test(saltHex) ||
    !/^[a-f\d]{128}$/i.test(hashHex)
  ) {
    return false;
  }

  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'));
  return timingSafeEqual(actual, expected);
}

export async function createSession(studentId: string): Promise<string> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  await getDb().session.create({ data: { token, studentId, expiresAt } });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return token;
}

export async function getCurrentStudentId(): Promise<string | null> {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const session = await getDb().session.findUnique({
      where: { token },
      select: { studentId: true, expiresAt: true },
    });
    if (!session || session.expiresAt.getTime() <= Date.now()) return null;
    return session.studentId;
  } catch {
    return null;
  }
}

export function parseStudentClassLevel(className: string | null | undefined): number {
  if (!className) return 10;
  const trimmed = className.trim().toUpperCase();
  if (trimmed === '9' || trimmed === 'IX') return 9;
  if (trimmed === '10' || trimmed === 'X') return 10;
  if (trimmed === '11' || trimmed === 'XI') return 11;
  if (trimmed === '12' || trimmed === 'XII') return 12;
  const match = trimmed.match(/\b(9|10|11|12)\b/);
  return match ? Number(match[1]) : 10;
}

export function gradeMismatchMessage(studentClassLevel: number): string {
  return `Your account is registered for Class ${studentClassLevel}, so I can only generate Class ${studentClassLevel} material. You can update your class in Profile if needed.`;
}

export async function getCurrentStudentGrade(
  studentId: string,
): Promise<{ classLevel: number; className: string; board: string } | null> {
  const student = await getDb().student.findUnique({
    where: { id: studentId },
    select: { className: true, board: true },
  });
  if (!student) return null;
  const classLevel = parseStudentClassLevel(student.className);
  return { classLevel, className: String(classLevel), board: student.board };
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  try {
    if (token) await getDb().session.deleteMany({ where: { token } });
  } finally {
    cookieStore.delete(SESSION_COOKIE);
  }
}

export function toSafeStudentSummary(student: {
  id: string;
  name: string;
  email: string | null;
  className: string;
  board: string;
  subjectsJson: string | null;
  strongestSubjectsJson: string | null;
  weakestSubjectsJson: string | null;
  dailyStudyHours: number | null;
  academicTarget: string | null;
  ambition: string | null;
  createdAt: Date;
}) {
  const parseSubjects = (value: string | null): string[] => {
    if (!value) return [];
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : [];
    } catch {
      return [];
    }
  };

  return {
    id: student.id,
    name: student.name,
    email: student.email,
    className: student.className,
    board: student.board,
    subjects: parseSubjects(student.subjectsJson),
    strongestSubjects: parseSubjects(student.strongestSubjectsJson),
    weakestSubjects: parseSubjects(student.weakestSubjectsJson),
    dailyStudyHours: student.dailyStudyHours,
    academicTarget: student.academicTarget,
    ambition: student.ambition,
    createdAt: student.createdAt,
  };
}
