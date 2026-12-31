import { z } from 'zod';
import { getCurrentStudentId, toSafeStudentSummary } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const subjectsSchema = z.array(z.string().trim().min(1).max(80)).max(30);
const profileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  subjects: subjectsSchema.optional(),
  strongestSubjects: subjectsSchema.optional(),
  weakestSubjects: subjectsSchema.optional(),
  dailyStudyHours: z.number().min(1).max(12).multipleOf(0.5).optional(),
  academicTarget: z.string().trim().max(200).nullable().optional(),
  ambition: z.string().trim().max(200).nullable().optional(),
  className: z.enum(['9', '10', '11', '12']).optional(),
  board: z.literal('CBSE').optional(),
}).refine((profile) => Object.keys(profile).length > 0, 'At least one field is required');

export async function PATCH(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = parsed.data;
    const student = await getDb().student.update({
      where: { id: studentId },
      data: {
        ...(profile.name !== undefined ? { name: profile.name } : {}),
        ...(profile.subjects !== undefined ? { subjectsJson: JSON.stringify(profile.subjects) } : {}),
        ...(profile.strongestSubjects !== undefined ? { strongestSubjectsJson: JSON.stringify(profile.strongestSubjects) } : {}),
        ...(profile.weakestSubjects !== undefined ? { weakestSubjectsJson: JSON.stringify(profile.weakestSubjects) } : {}),
        ...(profile.dailyStudyHours !== undefined ? { dailyStudyHours: profile.dailyStudyHours } : {}),
        ...(profile.academicTarget !== undefined ? { academicTarget: profile.academicTarget } : {}),
        ...(profile.ambition !== undefined ? { ambition: profile.ambition } : {}),
        ...(profile.className !== undefined ? { className: profile.className } : {}),
        ...(profile.board !== undefined ? { board: profile.board } : {}),
      },
    });
    return Response.json({ student: toSafeStudentSummary(student) });
  } catch {
    return Response.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
