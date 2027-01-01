import { z } from 'zod';
import { getCurrentStudentId, parseStudentClassLevel } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateTeachingTurn, getRegainConversation, getStudentAcademicSnapshot, parseRegainLearningState } from '@/lib/regain';
import { REGAIN_ACTIONS, REGAIN_MODES, type RegainMode, type RegainSource } from '@/lib/regain-types';
import { parseAcademicIntent, checkPromptGradeMismatch } from '@/lib/academic-engine/intentParser';
import { generateAndPersistArtifact, hydrateArtifactsByIds, toCompactArtifactMeta } from '@/lib/academic-engine/generator';
import { loadQuestionCatalog } from '@/lib/academic-engine/sourceSelector';
import type { AcademicArtifactPayload } from '@/lib/academic-engine/types';
import { getActiveChapterMemory, getDueReviews, recordLearningEvaluation } from '@/lib/learning-memory';

export const dynamic = 'force-dynamic';

const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  mode: z.enum(REGAIN_MODES).optional(),
  subject: z.string().trim().min(1).max(80).optional(),
  chapter: z.string().trim().max(200).optional(),
  action: z.enum(REGAIN_ACTIONS).optional(),
});

function buildSnapshotSummary(snapshot: Awaited<ReturnType<typeof getStudentAcademicSnapshot>>) {
  return {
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
  };
}

function summarizeArtifactReply(artifact: AcademicArtifactPayload): string {
  const { summary } = artifact;
  const parts: string[] = [];
  if (summary.actualCount === 0) {
    parts.push(`I checked the database for "${artifact.title}" and found 0 verified matching questions.`);
  } else if (artifact.kind === 'paper') {
    parts.push(
      `Ready: ${artifact.title} (${summary.actualCount} questions, ${artifact.totalMarks} marks${artifact.durationMinutes > 0 ? `, ${artifact.durationMinutes} min` : ''}).`,
    );
  } else {
    parts.push(
      `Ready: ${artifact.title} (${summary.actualCount} questions, ${artifact.totalMarks} total marks).`,
    );
  }

  if (summary.actualCount > 0) {
    parts.push(`Sources: ${summary.retrievedCount} retrieved from the bank, ${summary.generatedCount} generated CBSE-pattern practice.`);
  }
  if (summary.warnings.length > 0) {
    parts.push(summary.warnings.join(' '));
  }
  return parts.join('\n\n');
}

function deriveRegainSource(artifact: AcademicArtifactPayload): RegainSource {
  const keys = Object.keys(artifact.summary.sourceBreakdown);
  if (keys.length === 1 && keys[0] === 'PYQ') return 'Actual PYQ';
  if (keys.length === 1 && keys[0] === 'NCERT') return 'NCERT';
  if (keys.length === 1 && keys[0] === 'EXEMPLAR') return 'Exemplar';
  if (keys.length === 1 && keys[0] === 'SAMPLE') return 'Sample';
  return 'Generated CBSE-pattern';
}

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const [conversation, studentRow] = await Promise.all([
      getRegainConversation(studentId),
      getDb().student.findUnique({ where: { id: studentId }, select: { className: true } }),
    ]);
    const studentClassLevel = parseStudentClassLevel(studentRow?.className);
    const artifactIds = conversation.messages
      .map((message) => message.meta?.artifactId)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);
    const [artifacts, dueReviews] = await Promise.all([
      hydrateArtifactsByIds(studentId, artifactIds, studentClassLevel),
      getDueReviews(studentId, studentClassLevel, 8),
    ]);
    const messages = conversation.messages.map((message) => {
      const artifactId = message.meta?.artifactId;
      const artifact = artifactId ? artifacts.get(artifactId) : undefined;
      if (!artifact || !message.meta) return message;
      return {
        ...message,
        meta: {
          ...message.meta,
          artifact,
        },
      };
    });
    return Response.json({
      messages,
      activeSession: conversation.session,
      latestSession: conversation.latestSession,
      dueReviews,
    });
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
    const orderedRecent = [...recentMessages].reverse();
    const snapshot = await getStudentAcademicSnapshot(studentId);
    const studentClassLevel = parseStudentClassLevel(snapshot.className);

    // Strict grade scoping: refuse cross-grade requests on normal turns
    if (action === 'normal') {
      const gradeRefusal = checkPromptGradeMismatch(parsed.data.message, studentClassLevel);
      if (gradeRefusal) {
        await db.chatMessage.create({
          data: {
            studentId,
            role: 'assistant',
            content: gradeRefusal,
            metaJson: JSON.stringify({
              mode,
              subject,
              chapter,
              step: learningSession.currentStep,
              evaluation: 'question',
              masteryDelta: 0,
              sourceType: 'Generated CBSE-pattern',
              sourceRef: null,
              action,
              sessionId: learningSession.id,
              kind: 'teaching',
              gradeLockedRefusal: true,
            }),
          },
        });
        return Response.json({
          reply: gradeRefusal,
          mode,
          mastery: learningSession.mastery,
          currentStep: learningSession.currentStep,
          evaluation: 'question',
          masteryDelta: 0,
          checkQuestion: null,
          sourceType: 'Generated CBSE-pattern',
          sourceRef: null,
          sourceMode: 'mentor-engine',
          needsClarification: true,
          gradeLockedRefusal: true,
          snapshotSummary: buildSnapshotSummary(snapshot),
        });
      }

      const catalog = await loadQuestionCatalog(studentClassLevel);
      const intent = parseAcademicIntent(parsed.data.message, {
        studentClassName: snapshot.className,
        lockedClassLevel: studentClassLevel,
        activeSubject: subject,
        activeChapter: chapter,
        recentMessages: orderedRecent.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' as const : 'user' as const,
          content: m.content,
        })),
        catalog,
      });

      if (intent.isGenerationIntent) {
        if (intent.clarificationPrompt || !intent.request) {
          const reply = intent.clarificationPrompt ?? 'Please share the subject, class, or chapters you would like me to generate questions for.';
          await db.chatMessage.create({
            data: {
              studentId,
              role: 'assistant',
              content: reply,
              metaJson: JSON.stringify({
                mode,
                subject,
                chapter,
                step: learningSession.currentStep,
                evaluation: 'question',
                masteryDelta: 0,
                sourceType: 'Generated CBSE-pattern',
                sourceRef: null,
                action,
                sessionId: learningSession.id,
                kind: 'teaching',
              }),
            },
          });
          return Response.json({
            reply,
            mode,
            mastery: learningSession.mastery,
            currentStep: learningSession.currentStep,
            evaluation: 'question',
            masteryDelta: 0,
            checkQuestion: null,
            sourceType: 'Generated CBSE-pattern',
            sourceRef: null,
            sourceMode: 'mentor-engine',
            needsClarification: true,
            snapshotSummary: buildSnapshotSummary(snapshot),
          });
        }

        const artifact = await generateAndPersistArtifact(intent.request, studentId, studentClassLevel);
        const artifactSummary = toCompactArtifactMeta(artifact);
        const reply = summarizeArtifactReply(artifact);
        const sourceType = deriveRegainSource(artifact);
        const assistantMeta = {
          mode,
          subject: artifact.subject,
          chapter: artifact.chapters[0] ?? chapter,
          step: learningSession.currentStep,
          masteryDelta: 0,
          sourceType,
          sourceRef: null,
          evaluation: 'question' as const,
          action,
          sessionId: learningSession.id,
          kind: 'artifact' as const,
          artifactId: artifact.id,
          artifactSummary,
        };

        await db.chatMessage.create({
          data: {
            studentId,
            role: 'assistant',
            content: reply,
            metaJson: JSON.stringify(assistantMeta),
          },
        });

        return Response.json({
          reply,
          mode,
          mastery: learningSession.mastery,
          currentStep: learningSession.currentStep,
          evaluation: 'question',
          masteryDelta: 0,
          checkQuestion: null,
          sourceType,
          sourceRef: null,
          sourceMode: artifact.summary.generationMode === 'live-ai' || artifact.summary.generationMode === 'mixed'
            ? 'live-ai'
            : 'mentor-engine',
          artifactId: artifact.id,
          artifactSummary,
          artifact,
          snapshotSummary: buildSnapshotSummary(snapshot),
        });
      }
    }

    const history = orderedRecent
      .filter((message) => {
        if (!message.metaJson) return false;
        try {
          return (JSON.parse(message.metaJson) as { sessionId?: string }).sessionId === learningSession?.id;
        } catch {
          return false;
        }
      })
      .map((message) => ({ role: message.role === 'assistant' ? 'assistant' as const : 'user' as const, content: message.content }));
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
    let chapterMemory = null;
    if (
      chapter
      && (turn.evaluation === 'correct' || turn.evaluation === 'partial' || turn.evaluation === 'incorrect')
    ) {
      const concept = turn.expectedConcepts[0] ?? learningSession.topic ?? chapter;
      const description = turn.evaluation === 'correct'
        ? null
        : `Student answered ${turn.evaluation}ly on ${concept} while practicing ${chapter}.`;
      const recorded = await recordLearningEvaluation({
        studentId,
        classLevel: studentClassLevel,
        subject,
        chapter,
        concept,
        description,
        evaluation: turn.evaluation,
        masteryDelta: turn.evaluation === 'incorrect' ? -8 : turn.masteryDelta,
        source: 'ai-teacher',
      });
      chapterMemory = {
        status: recorded.chapterMastery.status,
        masteryScore: recorded.chapterMastery.masteryScore,
        attemptsCount: recorded.chapterMastery.attemptsCount,
        correctCount: recorded.chapterMastery.correctCount,
      };
    }

    const activeChapterMemory = await getActiveChapterMemory(studentId, studentClassLevel, subject, chapter);
    const dueReviews = await getDueReviews(studentId, studentClassLevel, 8);
    const sessionMastery = chapterMemory ? chapterMemory.masteryScore : mastery;

    learningSession = await db.learningSession.update({
      where: { id: learningSession.id },
      data: {
        currentStep: turn.nextStep,
        mastery: sessionMastery,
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
      kind: 'teaching' as const,
    };
    await db.chatMessage.create({
      data: { studentId, role: 'assistant', content: turn.reply, metaJson: JSON.stringify(assistantMeta) },
    });

    return Response.json({
      reply: turn.reply,
      mode,
      mastery: sessionMastery,
      currentStep: turn.nextStep,
      evaluation: turn.evaluation,
      masteryDelta: turn.masteryDelta,
      checkQuestion: turn.checkQuestion,
      sourceType: turn.sourceType,
      sourceRef: turn.sourceRef,
      sourceMode: turn.sourceMode,
      chapterMemory: activeChapterMemory,
      dueReviews,
      snapshotSummary: buildSnapshotSummary(snapshot),
    });
  } catch {
    return Response.json({ error: 'REGAIN could not process this turn' }, { status: 500 });
  }
}
