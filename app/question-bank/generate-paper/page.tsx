export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { Navbar } from '@/components/home/Navbar';
import { PaperGeneratorForm, type PaperCatalogItem, type SavedPaperSummary } from '@/components/question-bank/PaperGeneratorForm';
import { getCurrentStudentId, parseStudentClassLevel } from '@/lib/auth';
import { getDb } from '@/lib/db';

export default async function GenerateSamplePaperPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const db = getDb();
  const student = await db.student.findUnique({ where: { id: studentId }, select: { name: true, className: true, board: true } });
  if (!student) redirect('/login');
  const studentClassLevel = parseStudentClassLevel(student.className);

  const [catalogRows, paperRows] = await Promise.all([
    db.question.findMany({
      where: { classLevel: studentClassLevel },
      select: { classLevel: true, subject: true, chapter: true },
      orderBy: [{ subject: 'asc' }, { chapter: 'asc' }],
    }),
    db.generatedPaper.findMany({
      where: { studentId, classLevel: studentClassLevel },
      orderBy: { createdAt: 'desc' },
      select: { id: true, classLevel: true, subject: true, difficulty: true, chaptersJson: true, totalMarks: true, durationMinutes: true, createdAt: true },
      take: 12,
    }),
  ]);

  const catalog: PaperCatalogItem[] = catalogRows.map((row) => ({ ...row }));
  const papers: SavedPaperSummary[] = paperRows.map((paper) => {
    let chapters: string[] = [];
    try {
      const parsed: unknown = JSON.parse(paper.chaptersJson);
      if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) chapters = parsed;
    } catch { chapters = []; }
    return { ...paper, chapters, createdAt: paper.createdAt.toISOString() };
  });

  return (
    <main className="min-h-screen bg-transparent">
      <Navbar studentName={student.name} studentClass={String(studentClassLevel)} board={student.board} />
      <PaperGeneratorForm lockedClassLevel={studentClassLevel} catalog={catalog} savedPapers={papers} />
    </main>
  );
}
