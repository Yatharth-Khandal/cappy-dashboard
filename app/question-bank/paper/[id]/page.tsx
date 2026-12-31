export const dynamic = 'force-dynamic';

import { notFound, redirect } from 'next/navigation';
import { Navbar } from '@/components/home/Navbar';
import { GeneratedPaperView, type PrintablePaper } from '@/components/question-bank/GeneratedPaperView';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';

interface PaperPageProps {
  params: { id: string };
}

export default async function SamplePaperPage({ params }: PaperPageProps) {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const [student, savedPaper] = await Promise.all([
    getDb().student.findUnique({ where: { id: studentId }, select: { name: true } }),
    getDb().generatedPaper.findUnique({ where: { id: params.id } }),
  ]);
  if (!student) redirect('/login');
  if (!savedPaper || savedPaper.studentId !== studentId) notFound();

  let paper: PrintablePaper;
  try {
    const sections: unknown = JSON.parse(savedPaper.sectionsJson);
    const chapters: unknown = JSON.parse(savedPaper.chaptersJson);
    if (!Array.isArray(sections) || !Array.isArray(chapters) || !chapters.every((chapter) => typeof chapter === 'string')) notFound();
    paper = {
      id: savedPaper.id,
      classLevel: savedPaper.classLevel,
      subject: savedPaper.subject,
      difficulty: savedPaper.difficulty,
      chapters,
      totalMarks: savedPaper.totalMarks,
      durationMinutes: savedPaper.durationMinutes,
      createdAt: savedPaper.createdAt.toISOString(),
      sections: sections as PrintablePaper['sections'],
    };
  } catch {
    notFound();
  }

  const actualMarks = paper.sections.reduce((sum, section) => sum + section.questions.reduce((sectionSum, question) => sectionSum + question.marks, 0), 0);
  const sectionMarksMatch = paper.sections.every((section) => section.questions.reduce((sum, question) => sum + question.marks, 0) === section.totalMarks);

  return (
    <main className="paper-page min-h-screen bg-transparent">
      <Navbar studentName={student.name} />
      <GeneratedPaperView paper={paper} marksVerified={actualMarks === paper.totalMarks && sectionMarksMatch} />
    </main>
  );
}
