export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { Navbar } from '@/components/home/Navbar';
import { LeaderboardClient } from '@/components/leaderboard/LeaderboardClient';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';

export default async function LeaderboardPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');
  const student = await getDb().student.findUnique({ where: { id: studentId }, select: { name: true } });
  if (!student) redirect('/login');

  return (
    <main className="min-h-screen bg-transparent">
      <Navbar studentName={student.name} />
      <LeaderboardClient />
    </main>
  );
}
