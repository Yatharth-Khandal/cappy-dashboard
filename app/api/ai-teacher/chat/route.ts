import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateTeachingTurn, getRegainConversation, getStudentAcademicSnapshot, parseRegainLearningState } from '@/lib/regain';
import { REGAIN_ACTIONS, REGAIN_MODES, type RegainMode } from '@/lib/regain-types';

export const dynamic = 'force-dynamic';

const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  mode: z.enum(REGAIN_MODES).optional(),
  subject: z.string().trim().min(1).max(80).optional(),
  chapter: z.string().trim().max(200).optional(),
  action: z.enum(REGAIN_ACTIONS).optional(),
});

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const conversation = await getRegainConversation(studentId);
    return Response.json({ messages: conversation.messages, activeSession: conversation.session, latestSession: conversation.latestSession });
  } catch {
    return Response.json({ error: 'Failed to load REGAIN conversation' }, { status: 500 });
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

    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const db = getDb();
    const latestActive = await db.learningSession.findFirst({
      where: { studentId, status: 'active' },
      orderBy: { updatedAt: 'desc' },
    });
    const activeMode = latestActive && REGAIN_MODES.includes(latestActive.mode as RegainMode)
      ? latestActive.mode as RegainMode
      : undefined;
    const mode: RegainMode = parsed.data.mode ?? activeMode ?? 'step_by_step';
    const subject = parsed.data.subject ?? latestActive?.subject ?? 'Math';
    const chapter = parsed.data.chapter?.trim() || (parsed.data.chapter === undefined ? latestActive?.chapter ?? null : null);
    let learningSession = await db.learningSession.findFirst({
      where: { studentId, subject, chapter, mode, status: 'active' },
      orderBy: { updatedAt: 'desc' },
    });
    if (!learningSession) {
      learningSession = await db.learningSession.create({
        data: {
          studentId,
          subject,
          chapter,
          topic: chapter ?? subject,
          mode,
          currentStep: 0,
          mastery: 35,
          status: 'active',
          stateJson: null,
        },
      });
    }

    const action = parsed.data.action ?? 'normal';
    await db.chatMessage.create({
      data: {
        studentId,
        role: 'user',
        content: parsed.data.message,
        metaJson: JSON.stringify({ mode, subject, chapter, step: learningSession.currentStep, action, sessionId: learningSession.id }),
      },
    });

    const recentMessages = await db.chatMessage.findMany({ where: { studentId }, orderBy: { createdAt: 'desc' }, take: 80 });
    const history = [...recentMessages].reverse()
      .filter((message) => {
        if (!message.metaJson) return false;
        try {
          return (JSON.parse(message.metaJson) as { sessionId?: string }).sessionId === learningSession?.id;
        } catch {
          return false;
        }
      })
      .map((message) => ({ role: message.role === 'assistant' ? 'assistant' as const : 'user' as const, content: message.content }));
    const snapshot = await getStudentAcademicSnapshot(studentId);
    const turn = await generateTeachingTurn({
      snapshot,
      mode,
      subject,
      chapter,
      message: parsed.data.message,
      action,
      currentStep: learningSession.currentStep,
      mastery: learningSession.mastery,
      state: parseRegainLearningState(learningSession.stateJson),
      history,
    });
    const mastery = Math.min(100, Math.max(0, learningSession.mastery + turn.masteryDelta));
    learningSession = await db.learningSession.update({
      where: { id: learningSession.id },
      data: {
        currentStep: turn.nextStep,
        mastery,
        status: turn.status,
        stateJson: JSON.stringify(turn.state),
      },
    });
    const assistantMeta = {
      mode,
      subject,
      chapter,
      step: turn.nextStep,
      checkQuestion: turn.checkQuestion,
      expectedConcepts: turn.expectedConcepts,
      masteryDelta: turn.masteryDelta,
      sourceType: turn.sourceType,
      sourceRef: turn.sourceRef,
      evaluation: turn.evaluation,
      action,
      sessionId: learningSession.id,
    };
    await db.chatMessage.create({
      data: { studentId, role: 'assistant', content: turn.reply, metaJson: JSON.stringify(assistantMeta) },
    });

    return Response.json({
      reply: turn.reply,
      mode,
      mastery,
      currentStep: turn.nextStep,
      evaluation: turn.evaluation,
      masteryDelta: turn.masteryDelta,
      checkQuestion: turn.checkQuestion,
      sourceType: turn.sourceType,
      sourceRef: turn.sourceRef,
      sourceMode: turn.sourceMode,
      snapshotSummary: {
        studentName: snapshot.studentName,
        className: snapshot.className,
        academicTarget: snapshot.academicTarget,
        ambition: snapshot.ambition,
        dailyStudyHours: snapshot.dailyStudyHours,
        strongestSubjects: snapshot.strongestSubjects,
        weakestSubjects: snapshot.weakestSubjects,
        daysToNextExam: snapshot.daysToNextExam,
        nextExamLabel: snapshot.nextExamLabel,
        nextExamSubject: snapshot.nextExamSubject,
        recentAccuracy: snapshot.recentAccuracy,
      },
    });
  } catch {
    return Response.json({ error: 'REGAIN could not process this turn' }, { status: 500 });
  }
}
