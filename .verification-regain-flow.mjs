import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const baseUrl = 'http://localhost:3000';
let cookie = '';
let learningSessionId = null;
let verificationStudentId = null;

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...(options.headers ?? {}), ...(cookie ? { cookie } : {}) },
  });
}

try {
  const loginResponse = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'aarav@demo.com', password: 'password123' }),
  });
  const login = await loginResponse.json();
  verificationStudentId = login.student.id;
  cookie = `student_session=${loginResponse.headers.get('set-cookie')?.match(/student_session=([^;]+)/)?.[1]}`;

  const page = await request('/ai-teacher');
  console.log(`ai_teacher_page_status=${page.status}`);
  const firstResponse = await request('/api/ai-teacher/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'Teach me Quadratic Equations step by step.', mode: 'step_by_step', subject: 'Math', chapter: 'Verification Quadratic Equations' }),
  });
  const first = await firstResponse.json();
  if (!firstResponse.ok) throw new Error(`First turn failed with ${firstResponse.status}: ${JSON.stringify(first)}`);
  console.log(`first_turn_ends_with_question=${first.reply.trim().endsWith('?')}`);
  console.log(`first_turn_source=${first.sourceType}`);
  console.log(`first_turn_source_mode=${first.sourceMode}`);

  const answer = first.checkQuestion.options[0];
  const answerResponse = await request('/api/ai-teacher/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: answer, mode: 'step_by_step', subject: 'Math', chapter: 'Verification Quadratic Equations' }),
  });
  const second = await answerResponse.json();
  if (!answerResponse.ok) throw new Error(`Answer turn failed with ${answerResponse.status}: ${JSON.stringify(second)}`);
  console.log(`answer_evaluation=${second.evaluation}`);
  console.log(`mastery_advanced=${second.mastery > first.mastery}`);
  console.log(`step_advanced=${second.currentStep > first.currentStep}`);
  console.log(`second_turn_ends_with_question=${second.reply.trim().endsWith('?')}`);

  const reloadResponse = await request('/api/ai-teacher/chat');
  const reloaded = await reloadResponse.json();
  learningSessionId = reloaded.activeSession?.id ?? null;
  console.log(`reload_preserved_mastery=${reloaded.activeSession?.mastery === second.mastery}`);
  console.log(`reload_preserved_step=${reloaded.activeSession?.currentStep === second.currentStep}`);
  console.log(`reload_preserved_chat=${reloaded.messages.length >= 4}`);
} finally {
  if (learningSessionId && verificationStudentId) {
    const recent = await prisma.chatMessage.findMany({ where: { studentId: verificationStudentId }, orderBy: { createdAt: 'desc' }, take: 20 });
    const messageIds = recent.filter((item) => {
      try { return JSON.parse(item.metaJson ?? '{}').sessionId === learningSessionId; } catch { return false; }
    }).map((item) => item.id);
    if (messageIds.length > 0) await prisma.chatMessage.deleteMany({ where: { id: { in: messageIds } } });
    await prisma.learningSession.deleteMany({ where: { id: learningSessionId } });
  }
  await prisma.$disconnect();
}
