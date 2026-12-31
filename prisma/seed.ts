import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../lib/auth';
import { seedQuestions } from './questions';

const prisma = new PrismaClient();
const DEMO_STUDENT_ID = 'demo-student';
const DEMO_ROOM_IDS = ['demo-room-math', 'demo-room-science'];
const LEADERBOARD_PEERS = [
  { id: 'leaderboard-peer-calm-capy', name: 'Peer One', alias: 'Calm Capy 12', activeDays: [0, 1, 2, 4, 6], durations: [45, 40, 60, 35, 50], completedGoals: 2, practiceAttempts: 16 },
  { id: 'leaderboard-peer-focus-fox', name: 'Peer Two', alias: 'Focus Fox 08', activeDays: [0, 1, 2, 3, 4, 6], durations: [55, 60, 50, 45, 65, 40], completedGoals: 3, practiceAttempts: 24 },
  { id: 'leaderboard-peer-study-owl', name: 'Peer Three', alias: 'Study Owl 21', activeDays: [1, 3, 6], durations: [35, 45, 40], completedGoals: 1, practiceAttempts: 9 },
  { id: 'leaderboard-peer-meadow-bear', name: 'Peer Four', alias: 'Meadow Bear 04', activeDays: [0, 2, 4, 5], durations: [45, 50, 35, 60], completedGoals: 2, practiceAttempts: 14 },
];
const LEADERBOARD_STUDENT_IDS = [DEMO_STUDENT_ID, ...LEADERBOARD_PEERS.map((peer) => peer.id)];

async function main(): Promise<void> {
  await prisma.studyRoomParticipant.deleteMany({ where: { roomId: { in: DEMO_ROOM_IDS } } });
  await prisma.questionAttempt.deleteMany({ where: { studentId: { in: LEADERBOARD_STUDENT_IDS } } });
  await prisma.studySession.deleteMany({ where: { studentId: { in: LEADERBOARD_PEERS.map((peer) => peer.id) } } });
  await prisma.goal.deleteMany({ where: { studentId: { in: LEADERBOARD_PEERS.map((peer) => peer.id) } } });

  for (const question of seedQuestions) {
    await prisma.question.upsert({
      where: { id: question.id },
      update: question,
      create: question,
    });
  }

  await prisma.session.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.learningSession.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.chatMessage.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.regainMessage.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.priority.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.exam.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.goal.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.studySession.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.subjectProgress.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });
  await prisma.cappyState.deleteMany({ where: { studentId: DEMO_STUDENT_ID } });

  const passwordHash = await hashPassword('password123');
  const student = await prisma.student.upsert({
    where: { id: DEMO_STUDENT_ID },
    update: {
      name: 'Aarav',
      className: '10',
      board: 'CBSE',
      email: 'aarav@demo.com',
      passwordHash,
      subjectsJson: JSON.stringify(['Math', 'Science', 'English', 'Social Science', 'Hindi']),
      strongestSubjectsJson: JSON.stringify(['Math', 'Science']),
      weakestSubjectsJson: JSON.stringify(['Social Science', 'Hindi']),
      dailyStudyHours: 4,
      academicTarget: 'Above 90% in Class 10',
      ambition: 'Prepare for NDA after Class 10',
    },
    create: {
      id: DEMO_STUDENT_ID,
      name: 'Aarav',
      className: '10',
      board: 'CBSE',
      email: 'aarav@demo.com',
      passwordHash,
      subjectsJson: JSON.stringify(['Math', 'Science', 'English', 'Social Science', 'Hindi']),
      strongestSubjectsJson: JSON.stringify(['Math', 'Science']),
      weakestSubjectsJson: JSON.stringify(['Social Science', 'Hindi']),
      dailyStudyHours: 4,
      academicTarget: 'Above 90% in Class 10',
      ambition: 'Prepare for NDA after Class 10',
    },
  });

  await prisma.leaderboardProfile.upsert({
    where: { studentId: student.id },
    update: { alias: 'Calm Capy 42', optIn: false, showStreak: true, showFocusHours: true, showGoals: true, showPractice: true },
    create: { studentId: student.id, alias: 'Calm Capy 42', optIn: false },
  });

  const peerGoals = [
    [
      { title: 'Finish weekly revision plan', target: 5, current: 5, unit: 'sessions', period: 'this week' },
      { title: 'Complete practice set', target: 20, current: 20, unit: 'questions', period: 'this week' },
      { title: 'Review science notes', target: 4, current: 2, unit: 'chapters', period: 'this week' },
    ],
    [
      { title: 'Complete focus blocks', target: 6, current: 6, unit: 'sessions', period: 'this week' },
      { title: 'Practice algebra', target: 25, current: 25, unit: 'questions', period: 'this week' },
      { title: 'Revise biology', target: 3, current: 3, unit: 'chapters', period: 'this week' },
      { title: 'Read English', target: 4, current: 2, unit: 'lessons', period: 'this week' },
    ],
    [
      { title: 'Review class notes', target: 3, current: 3, unit: 'sessions', period: 'this week' },
      { title: 'Solve geometry questions', target: 12, current: 7, unit: 'questions', period: 'this week' },
    ],
    [
      { title: 'Complete study blocks', target: 4, current: 4, unit: 'sessions', period: 'this week' },
      { title: 'Revise two chapters', target: 2, current: 2, unit: 'chapters', period: 'this week' },
      { title: 'Practice questions', target: 18, current: 11, unit: 'questions', period: 'this week' },
    ],
  ];
  const peerSubjects = ['Math', 'Science', 'English', 'Social Science', 'Hindi', 'Math'];
  const now = Date.now();
  for (const [peerIndex, peerData] of LEADERBOARD_PEERS.entries()) {
    const peer = await prisma.student.upsert({
      where: { id: peerData.id },
      update: { name: peerData.name, className: '10', board: 'CBSE', email: null, passwordHash: null },
      create: { id: peerData.id, name: peerData.name, className: '10', board: 'CBSE' },
    });
    await prisma.leaderboardProfile.upsert({
      where: { studentId: peer.id },
      update: { alias: peerData.alias, optIn: true, showStreak: true, showFocusHours: true, showGoals: true, showPractice: true },
      create: { studentId: peer.id, alias: peerData.alias, optIn: true },
    });
    await prisma.studySession.createMany({
      data: peerData.activeDays.map((dayOffset, sessionIndex) => ({
        studentId: peer.id,
        subject: peerSubjects[(peerIndex + sessionIndex) % peerSubjects.length],
        durationMinutes: peerData.durations[sessionIndex],
        objective: ['Review notes', 'Complete a practice set', 'Revise a chapter'][sessionIndex % 3],
        objectiveAchieved: sessionIndex % 4 !== 3,
        startedAt: new Date(now - dayOffset * 86400000 - 60 * 60 * 1000),
      })),
    });
    await prisma.goal.createMany({ data: peerGoals[peerIndex].map((goal) => ({ studentId: peer.id, ...goal })) });
    await prisma.questionAttempt.createMany({
      data: Array.from({ length: peerData.practiceAttempts }, (_, attemptIndex) => {
        const question = seedQuestions[(peerIndex * 7 + attemptIndex) % seedQuestions.length];
        const isCorrect = (attemptIndex + peerIndex) % 4 !== 0;
        return {
          studentId: peer.id,
          questionId: question.id,
          selectedAnswer: isCorrect ? question.answerText : 'Reviewed answer and tried again',
          isCorrect,
        };
      }),
    });
  }

  await prisma.studyRoom.upsert({
    where: { id: 'demo-room-math' },
    update: { name: 'Class 10 Maths Focus', code: 'FOCUS-4821', isPrivate: false, ownerId: student.id, subject: 'Math', maxMembers: 20 },
    create: { id: 'demo-room-math', name: 'Class 10 Maths Focus', code: 'FOCUS-4821', isPrivate: false, ownerId: student.id, subject: 'Math', maxMembers: 20 },
  });
  await prisma.studyRoom.upsert({
    where: { id: 'demo-room-science' },
    update: { name: 'CBSE Science Sprint', code: 'SCIENCE-7395', isPrivate: false, ownerId: student.id, subject: 'Science', maxMembers: 20 },
    create: { id: 'demo-room-science', name: 'CBSE Science Sprint', code: 'SCIENCE-7395', isPrivate: false, ownerId: student.id, subject: 'Science', maxMembers: 20 },
  });

  await prisma.regainMessage.create({
    data: {
      studentId: student.id,
      content: "You've fallen behind your original schedule. Let's rebuild today's priorities.",
    },
  });

  await prisma.priority.createMany({
    data: [
      { studentId: student.id, subject: 'Math', chapter: 'Quadratic Equations', estimatedMinutes: 45, order: 1 },
      { studentId: student.id, subject: 'Science', chapter: 'Chemical Reactions', estimatedMinutes: 40, order: 2 },
      { studentId: student.id, subject: 'English', chapter: 'First Flight Ch 3', estimatedMinutes: 30, order: 3 },
      { studentId: student.id, subject: 'Social Science', chapter: 'Nationalism in India', estimatedMinutes: 50, order: 4 },
    ],
  });

  const currentTime = Date.now();
  await prisma.exam.createMany({
    data: [
      { studentId: student.id, subject: 'Math', label: 'Unit Test', examDate: new Date(currentTime + 6 * 86400000) },
      { studentId: student.id, subject: 'Science', label: 'Chapter Assessment', examDate: new Date(currentTime + 18 * 86400000) },
    ],
  });

  await prisma.goal.createMany({
    data: [
      { studentId: student.id, title: 'Complete practice questions', target: 40, current: 24, unit: 'questions', period: 'this week' },
      { studentId: student.id, title: 'Revise chapters', target: 5, current: 2, unit: 'chapters', period: 'this week' },
      { studentId: student.id, title: 'Study consistently', target: 10, current: 6, unit: 'hours', period: 'this week' },
    ],
  });

  const sessionStart = Date.now();
  await prisma.studySession.createMany({
    data: [
      { studentId: student.id, subject: 'Math', durationMinutes: 45, objective: 'Solve quadratic equation practice set', objectiveAchieved: true, startedAt: new Date(sessionStart - 3 * 86400000) },
      { studentId: student.id, subject: 'Science', durationMinutes: 35, objective: 'Review reaction types', objectiveAchieved: false, startedAt: new Date(sessionStart - 2 * 86400000) },
      { studentId: student.id, subject: 'English', durationMinutes: 30, objective: 'Read First Flight chapter 3', objectiveAchieved: true, startedAt: new Date(sessionStart - 86400000) },
      { studentId: student.id, subject: 'Social Science', durationMinutes: 40, objective: 'Outline Nationalism in India', objectiveAchieved: false, startedAt: new Date(sessionStart - 3600000) },
    ],
  });

  await prisma.subjectProgress.createMany({
    data: [
      { studentId: student.id, subject: 'Math', chaptersCompleted: 7, chaptersTotal: 14, accuracy: 78, trend: 'up' },
      { studentId: student.id, subject: 'Science', chaptersCompleted: 6, chaptersTotal: 13, accuracy: 72, trend: 'steady' },
      { studentId: student.id, subject: 'English', chaptersCompleted: 8, chaptersTotal: 12, accuracy: 86, trend: 'up' },
      { studentId: student.id, subject: 'Social Science', chaptersCompleted: 5, chaptersTotal: 15, accuracy: 69, trend: 'up' },
      { studentId: student.id, subject: 'Hindi', chaptersCompleted: 9, chaptersTotal: 14, accuracy: 81, trend: 'steady' },
    ],
  });

  await prisma.cappyState.create({
    data: {
      studentId: student.id,
      level: 3,
      xp: 240,
      streak: 7,
      expression: 'calm',
      environment: 'meadow',
      message: 'Ready when you are.',
    },
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
