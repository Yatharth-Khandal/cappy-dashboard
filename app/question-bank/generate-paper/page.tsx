export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { Navbar } from '@/components/home/Navbar';
import { PaperGeneratorForm, type PaperCatalogItem, type SavedPaperSummary } from '@/components/question-bank/PaperGeneratorForm';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';

export default async function GenerateSamplePaperPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const [student, catalogRows, paperRows] = await Promise.all([
    getDb().student.findUnique({ where: { id: studentId }, select: { name: true } }),
    getDb().question.findMany({ select: { classLevel: true, subject: true, chapter: true }, orderBy: [{ classLevel: 'asc' }, { subject: 'asc' }, { chapter: 'asc' }] }),
    getDb().generatedPaper.findMany({ where: { studentId }, orderBy: { createdAt: 'desc' }, select: { id: true, classLevel: true, subject: true, difficulty: true, chaptersJson: true, totalMarks: true, durationMinutes: true, createdAt: true }, take: 12 }),
  ]);
  if (!student) redirect('/login');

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
      <Navbar studentName={student.name} />
      <PaperGeneratorForm catalog={catalog} savedPapers={papers} />
    </main>
  );
}
