import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { suggestedLeaderboardAlias } from '@/lib/leaderboard';

export const dynamic = 'force-dynamic';

const aliasSchema = z.string().trim().min(2).max(24).refine(
  (alias) => !alias.includes('@') && !/(?:https?:\/\/|www\.|[^\s@]+\.[a-z]{2,})/i.test(alias),
  'Choose a nickname without an email address or website',
);
const profileSchema = z.object({
  optIn: z.boolean(),
  alias: aliasSchema.optional(),
  showStreak: z.boolean().optional(),
  showFocusHours: z.boolean().optional(),
  showGoals: z.boolean().optional(),
  showPractice: z.boolean().optional(),
});

function publicProfile(profile: {
  alias: string;
  optIn: boolean;
  showStreak: boolean;
  showFocusHours: boolean;
  showGoals: boolean;
  showPractice: boolean;
}) {
  return {
    alias: profile.alias,
    optIn: profile.optIn,
    showStreak: profile.showStreak,
    showFocusHours: profile.showFocusHours,
    showGoals: profile.showGoals,
    showPractice: profile.showPractice,
  };
}

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const existing = await getDb().leaderboardProfile.findUnique({ where: { studentId } });
    const alias = existing?.alias ?? suggestedLeaderboardAlias(studentId);
    return Response.json({
      profile: publicProfile(existing ?? {
        alias,
        optIn: false,
        showStreak: true,
        showFocusHours: true,
        showGoals: true,
        showPractice: true,
      }),
      suggestedAlias: alias,
    });
  } catch {
    return Response.json({ error: 'Failed to load leaderboard profile' }, { status: 500 });
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid leaderboard preferences' }, { status: 400 });

    const db = getDb();
    const existing = await db.leaderboardProfile.findUnique({ where: { studentId } });
    const alias = parsed.data.alias ?? existing?.alias ?? suggestedLeaderboardAlias(studentId);
    const data = {
      alias,
      optIn: parsed.data.optIn,
      showStreak: parsed.data.showStreak ?? existing?.showStreak ?? true,
      showFocusHours: parsed.data.showFocusHours ?? existing?.showFocusHours ?? true,
      showGoals: parsed.data.showGoals ?? existing?.showGoals ?? true,
      showPractice: parsed.data.showPractice ?? existing?.showPractice ?? true,
    };
    const profile = await db.leaderboardProfile.upsert({
      where: { studentId },
      update: data,
      create: { studentId, ...data },
      select: { alias: true, optIn: true, showStreak: true, showFocusHours: true, showGoals: true, showPractice: true },
    });
    return Response.json({ profile: publicProfile(profile) });
  } catch {
    return Response.json({ error: 'Failed to save leaderboard profile' }, { status: 500 });
  }
}
