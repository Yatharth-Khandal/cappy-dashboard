export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Navbar } from '@/components/home/Navbar';
import { GeneratedPaperView, type PrintablePaper } from '@/components/question-bank/GeneratedPaperView';
import { getCurrentStudentId, gradeMismatchMessage, parseStudentClassLevel } from '@/lib/auth';
import { getDb } from '@/lib/db';

interface PaperPageProps {
  params: { id: string };
  searchParams?: { print?: string };
}

export default async function SamplePaperPage({ params, searchParams }: PaperPageProps) {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const [student, savedPaper] = await Promise.all([
    getDb().student.findUnique({ where: { id: studentId }, select: { name: true, className: true, board: true } }),
    getDb().generatedPaper.findUnique({ where: { id: params.id } }),
  ]);
  if (!student) redirect('/login');
  if (!savedPaper || savedPaper.studentId !== studentId) notFound();

  const studentClassLevel = parseStudentClassLevel(student.className);
  if (savedPaper.classLevel !== studentClassLevel) {
    return (
      <main className="min-h-screen bg-transparent">
        <Navbar studentName={student.name} studentClass={String(studentClassLevel)} board={student.board} />
        <div className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-3xl border border-amber-200 bg-white/90 p-8 text-center shadow-lg">
            <h1 className="font-serif text-2xl font-semibold text-ink">Class mismatch</h1>
            <p className="mt-3 text-sm leading-relaxed text-stone">{gradeMismatchMessage(studentClassLevel)}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/question-bank" className="inline-flex min-h-10 items-center rounded-full border border-indigo-200 bg-white px-4 text-sm font-semibold text-indigo-800 hover:bg-indigo-50">Back to Question Bank</Link>
              <Link href="/profile" className="inline-flex min-h-10 items-center rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700">Update class in Profile</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  let paper: PrintablePaper;
  try {
    const sections: unknown = JSON.parse(savedPaper.sectionsJson);
    const chapters: unknown = JSON.parse(savedPaper.chaptersJson);
    if (!Array.isArray(sections) || !Array.isArray(chapters) || !chapters.every((chapter) => typeof chapter === 'string')) notFound();
    let warnings: string[] = [];
    let resolvedKind: PrintablePaper['kind'] = savedPaper.kind === 'question_bank' ? 'question_bank' : 'paper';
    if (savedPaper.summaryJson) {
      try {
        const parsedSummary = JSON.parse(savedPaper.summaryJson) as { warnings?: unknown; mode?: unknown };
        if (Array.isArray(parsedSummary.warnings)) {
          warnings = parsedSummary.warnings.filter((item): item is string => typeof item === 'string');
        }
        if (parsedSummary.mode === 'combine') resolvedKind = 'combine';
      } catch {
        warnings = [];
      }
    }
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
      kind: resolvedKind,
      title: savedPaper.title,
      warnings,
    };
  } catch {
    notFound();
  }

  const actualMarks = paper.sections.reduce((sum, section) => sum + section.questions.reduce((sectionSum, question) => sectionSum + question.marks, 0), 0);
  const sectionMarksMatch = paper.sections.every((section) => section.questions.reduce((sum, question) => sum + question.marks, 0) === section.totalMarks);

  return (
    <main className="paper-page min-h-screen bg-transparent">
      <Navbar studentName={student.name} studentClass={String(studentClassLevel)} board={student.board} />
      <GeneratedPaperView
        paper={paper}
        marksVerified={actualMarks === paper.totalMarks && sectionMarksMatch}
        autoPrint={searchParams?.print === '1'}
      />
    </main>
  );
}
