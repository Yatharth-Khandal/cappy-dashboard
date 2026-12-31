import { z } from 'zod';
import { createSession, toSafeStudentSummary, verifyPassword } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(256),
});

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const student = await getDb().student.findUnique({ where: { email: parsed.data.email } });
    if (!student?.passwordHash || !(await verifyPassword(parsed.data.password, student.passwordHash))) {
      return Response.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    await createSession(student.id);
    return Response.json({ student: toSafeStudentSummary(student) });
  } catch {
    return Response.json({ error: 'Failed to log in' }, { status: 500 });
  }
}
