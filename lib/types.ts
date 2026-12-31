export interface StudentSummary {
  id: string;
  name: string;
  className: string;
  board: string;
}

export interface RegainMessage {
  id: string;
  studentId: string;
  content: string;
  createdAt: Date;
}

export interface Priority {
  id: string;
  studentId: string;
  subject: string;
  chapter: string;
  estimatedMinutes: number;
  completed: boolean;
  order: number;
}

export interface Exam {
  id: string;
  studentId: string;
  subject: string;
  label: string;
  examDate: Date;
  daysRemaining: number;
}

export interface Goal {
  id: string;
  studentId: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  period: string;
}

export interface StudySession {
  id: string;
  studentId: string;
  subject: string;
  durationMinutes: number;
  objective: string;
  objectiveAchieved: boolean;
  startedAt: Date;
}

export interface SubjectProgress {
  id: string;
  studentId: string;
  subject: string;
  chaptersCompleted: number;
  chaptersTotal: number;
  accuracy: number;
  trend: string;
}

export interface CappyState {
  studentId: string;
  level: number;
  xp: number;
  streak: number;
  expression: string;
  environment: string;
  message: string;
}

export interface HomepagePayload {
  student: StudentSummary;
  regain: RegainMessage | null;
  priorities: Priority[];
  exams: Exam[];
  goals: Goal[];
  recentSessions: StudySession[];
  subjects: SubjectProgress[];
  cappy: CappyState | null;
}

export interface ApiError {
  error: string;
}