import { z } from 'zod';
import { createSession, hashPassword, toSafeStudentSummary } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(6).max(256),
  className: z.string().trim().min(1).max(100),
  board: z.string().trim().min(1).max(100),
});

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const db = getDb();
    const existingStudent = await db.student.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (existingStudent) return Response.json({ error: 'Email already registered' }, { status: 409 });

    const student = await db.student.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
        className: parsed.data.className,
        board: parsed.data.board,
        subjectsJson: '[]',
        strongestSubjectsJson: '[]',
        weakestSubjectsJson: '[]',
        cappyState: {
          create: {
            level: 1,
            xp: 0,
            streak: 0,
            expression: 'calm',
            environment: 'meadow',
            message: 'Ready when you are.',
          },
        },
        regainMessages: {
          create: { content: 'Welcome to your study space. Let’s set a goal for today.' },
        },
      },
    });

    await createSession(student.id);
    return Response.json({ student: toSafeStudentSummary(student) }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return Response.json({ error: 'Email already registered' }, { status: 409 });
    }
    return Response.json({ error: 'Failed to register' }, { status: 500 });
  }
}
