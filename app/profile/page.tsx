export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { Navbar } from '@/components/home/Navbar';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { getCurrentStudentId, toSafeStudentSummary } from '@/lib/auth';
import { getDb } from '@/lib/db';

export default async function ProfilePage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const student = await getDb().student.findUnique({ where: { id: studentId } });
  if (!student) redirect('/login');
  const profile = toSafeStudentSummary(student);

  return (
    <main className="min-h-screen bg-transparent">
      <Navbar studentName={student.name} studentClass={student.className} board={student.board} />
      <ProfileForm student={profile} />
    </main>
  );
}
