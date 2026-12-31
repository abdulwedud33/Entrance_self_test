import { DASHBOARD_PATHS, takeEarly } from "@/lib/early";

// Same address as the site (next.config.ts forwards it to the backend): iPhones block
// the sign-in cookie when it comes from another domain.
const BASE_URL = "/api";

interface FetchOptions extends Omit<RequestInit, "body"> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body?: any;
}

export class ApiError extends Error {
  constructor(public message: string, public status?: number) {
    super(message);
  }
}

async function request(path: string, options: FetchOptions = {}): Promise<Response> {
  const { body, headers, ...rest } = options;
  const isJson = body && typeof body === "object" && !(body instanceof Blob);

  // Without an answer the browser's own error is in English and says little.
  const early = rest.method ? null : await takeEarly(path);
  const res = early ?? await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    ...rest,
    headers: { "Content-Type": "application/json", ...headers },
    body: isJson ? JSON.stringify(body) : (body as BodyInit | null),
  }).catch(() => { throw new ApiError("No connection. Check your internet and try again."); });

  if (!res.ok) {
    let errMsg = res.status >= 500 ? "The server is not answering. Wait a moment and try again." : "Request failed";
    try {
      const err = await res.json();
      errMsg = err.error || err.message || errMsg;
    } catch {}
    throw new ApiError(errMsg, res.status);
  }
  return res;
}

export async function apiFetch<T = unknown>(path: string, options: FetchOptions = {}): Promise<T> {
  const res = await request(path, options);
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

/** Fetches a file from the API and offers it to the user as a download. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  saveBlob(await (await request(path)).blob(), filename);
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const imageUrl = (id: string) => `${BASE_URL}/images/${id}`;

const query = (params: Record<string, string | number | undefined> = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, String(value));
  return search.size ? `?${search}` : "";
};

/** A whole dashboard in one request. While the server still runs an older version, `older` asks for the parts. */
const dashboard = <T>(path: string, older: () => Promise<T>) =>
  apiFetch<T>(path).catch((err) => {
    if (err instanceof ApiError && err.status === 404) return older();
    throw err;
  });

// ─── APIs ─────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (username: string, password: string) =>
    apiFetch("/auth/login", { method: "POST", body: { username, password } }),
  logout: () => apiFetch("/auth/logout", { method: "POST" }),
  me: () => apiFetch("/auth/me"),
  updateProfile: (data: UpdateProfileData) =>
    apiFetch<{ message: string; user: { id: string; username: string; role: Role } }>("/auth/profile", {
      method: "PATCH",
      body: data,
    }),
};

export const adminApi = {
  dashboard: () => dashboard<AdminDashboardData>(DASHBOARD_PATHS["/admin"], async () => {
    const [stats, exams, results, reports] = await Promise.all([
      apiFetch<DashboardStats>("/admin/dashboard-stats"), adminApi.exams(), staffApi.results({}), staffApi.reports({}),
    ]);
    return { stats, exams, results, reports };
  }),
  
  // Students
  students: (params?: { stream?: Stream }) => apiFetch<Student[]>(`/admin/students${query(params)}`),
  studentDetail: (id: string) => apiFetch<StudentProfile>(`/admin/students/${id}`),
  createStudent: (data: CreateStudentData) =>
    apiFetch("/admin/students", { method: "POST", body: data }),
  updateStudent: (id: string, data: StudentFields) =>
    apiFetch(`/admin/students/${id}`, { method: "PUT", body: data }),
  deleteStudent: (id: string) =>
    apiFetch(`/admin/students/${id}`, { method: "DELETE" }),
  importStudents: (file: File) => importCsv("/admin/students/import", file),

  // Instructors
  instructors: (params?: { stream?: Stream }) => apiFetch<Instructor[]>(`/admin/instructors${query(params)}`),
  createInstructor: (data: CreateInstructorData) =>
    apiFetch("/admin/instructors", { method: "POST", body: data }),
  updateInstructor: (id: string, data: InstructorFields) =>
    apiFetch(`/admin/instructors/${id}`, { method: "PUT", body: data }),
  deleteInstructor: (id: string) =>
    apiFetch(`/admin/instructors/${id}`, { method: "DELETE" }),

  // Administrators and account tools
  admins: () => apiFetch<Account[]>("/admin/admins"),
  createAdmin: (data: { username: string; fullName: string; password: string }) =>
    apiFetch("/admin/admins", { method: "POST", body: data }),
  setAccountActive: (userId: string, isActive: boolean) =>
    apiFetch(`/admin/users/${userId}/status`, { method: "PATCH", body: { isActive } }),
  resetPassword: (userId: string) =>
    apiFetch<{ temporaryPassword: string }>(`/admin/users/${userId}/reset-password`, { method: "POST" }),

  // Subjects
  subjects: () => apiFetch<Subject[]>("/admin/subjects"),
  createSubject: (data: { name: string; type: SubjectType; stream?: Stream }) =>
    apiFetch("/admin/subjects", { method: "POST", body: data }),
  renameSubject: (id: string, name: string) =>
    apiFetch(`/admin/subjects/${id}`, { method: "PUT", body: { name } }),
  deleteSubject: (id: string) =>
    apiFetch(`/admin/subjects/${id}`, { method: "DELETE" }),

  // Questions (instructors use these too, limited to their subjects)
  questions: (params?: { stream?: Stream; subjectId?: string }) =>
    apiFetch<Question[]>(`/admin/questions${query(params)}`),
  createQuestion: (data: CreateQuestionData) =>
    apiFetch("/admin/questions", { method: "POST", body: data }),
  updateQuestion: (id: string, data: CreateQuestionData) =>
    apiFetch<Question>(`/admin/questions/${id}`, { method: "PUT", body: data }),
  setQuestionActive: (id: string, isActive: boolean) =>
    apiFetch(`/admin/questions/${id}/status`, { method: "PATCH", body: { isActive } }),
  deleteQuestion: (id: string) =>
    apiFetch<{ retired: boolean }>(`/admin/questions/${id}`, { method: "DELETE" }),
  uploadImage: (file: File) =>
    apiFetch<{ id: string }>("/admin/questions/images", {
      method: "POST", body: file, headers: { "Content-Type": file.type || "image/png" },
    }),
  importQuestions: (file: File, subjectId?: string) =>
    importCsv(`/admin/questions/import${query({ subjectId })}`, file),

  // Scheduled exams
  exams: () => apiFetch<ScheduledExam[]>("/admin/exams"),
  createExam: (data: ScheduledExamData) => apiFetch("/admin/exams", { method: "POST", body: data }),
  updateExam: (id: string, data: ScheduledExamData) =>
    apiFetch(`/admin/exams/${id}`, { method: "PUT", body: data }),
  deleteExam: (id: string) => apiFetch(`/admin/exams/${id}`, { method: "DELETE" }),

  systemCheck: () => apiFetch<SystemCheck>("/admin/system-check"),

  // Exam Config
  examConfig: () => apiFetch<ExamConfig>("/admin/exam-config"),
  updateExamConfig: (data: Partial<ExamConfig>) =>
    apiFetch<ExamConfig>("/admin/exam-config", { method: "PUT", body: data }),

  // Comments
  comments: () => apiFetch<Comment[]>("/admin/comments"),
  deleteComment: (id: string) =>
    apiFetch(`/admin/comments/${id}`, { method: "DELETE" }),

  // Events
  events: () => apiFetch<Event[]>("/admin/events"),
  createEvent: (data: CreateEventData) =>
    apiFetch("/admin/events", { method: "POST", body: data }),
  deleteEvent: (id: string) =>
    apiFetch(`/admin/events/${id}`, { method: "DELETE" }),
};

export const instructorApi = {
  home: () => apiFetch<InstructorHome>("/instructor/dashboard"),
  dashboard: () => dashboard<InstructorDashboardData>(DASHBOARD_PATHS["/instructor"], async () => {
    const [home, results, reports] = await Promise.all([instructorApi.home(), staffApi.results({}), staffApi.reports({})]);
    return { home, results, reports };
  }),
};

export type ResultFilters = {
  q?: string; section?: string; subjectId?: string; stream?: string; type?: string; examId?: string; page?: number;
};

/** Pages shared by administrators and instructors. */
export const staffApi = {
  filters: () => apiFetch<StaffFilters>("/staff/filters"),
  results: (filters: ResultFilters) => apiFetch<ResultPage>(`/staff/results${query(filters)}`),
  exportResults: (filters: ResultFilters) =>
    downloadFile(`/staff/results/export${query({ ...filters, page: undefined })}`, "results.csv"),
  attempt: (id: string) => apiFetch<AttemptReview>(`/staff/attempts/${id}`),
  students: (filters: { q?: string; section?: string; stream?: string }) =>
    apiFetch<StudentSummary[]>(`/staff/students${query(filters)}`),
  student: (id: string) => apiFetch<StudentPerformance>(`/staff/students/${id}`),
  addRemark: (studentId: string, message: string) =>
    apiFetch(`/staff/students/${studentId}/remarks`, { method: "POST", body: { message } }),
  deleteRemark: (id: string) => apiFetch(`/staff/remarks/${id}`, { method: "DELETE" }),
  reports: (filters: { subjectId?: string; section?: string; stream?: string }) =>
    apiFetch<Reports>(`/staff/reports${query(filters)}`),
};

export const examApi = {
  setup: (subjectId: string) => apiFetch<ExamSetup>(`/exam/setup/${subjectId}`),
  start: (data: StartExamData) =>
    apiFetch<{ attemptId: string }>("/exam/start", { method: "POST", body: data }),
  startScheduled: (examId: string) =>
    apiFetch<{ attemptId: string }>(`/exam/scheduled/${examId}/start`, { method: "POST" }),
  session: (attemptId: string) => apiFetch<ExamSession>(`/exam/attempt/${attemptId}/session`),
  saveAnswer: (attemptId: string, questionId: string, selected: string) =>
    apiFetch(`/exam/attempt/${attemptId}/answer`, { method: "PUT", body: { questionId, selected } }),
  submit: (attemptId: string, answers: Record<string, string>) =>
    apiFetch(`/exam/attempt/${attemptId}/submit`, { method: "POST", body: { answers } }),
  discard: (attemptId: string) => apiFetch(`/exam/attempt/${attemptId}`, { method: "DELETE" }),
  review: (attemptId: string) => apiFetch<AttemptReview>(`/exam/attempt/${attemptId}`),
};

// Compatibility for student pages
export const studentApi = {
  dashboard: () => dashboard<StudentDashboardData>(DASHBOARD_PATHS["/student"], async () => {
    const [home, results, progress, events] = await Promise.all([
      studentApi.home(), studentApi.results(), studentApi.progress(), studentApi.events(),
    ]);
    return { home, results, progress, events };
  }),
  home: () => apiFetch<StudentHome>("/student/home"),
  progress: () => apiFetch<Progress>("/student/progress"),
  results: () => apiFetch<ExamAttempt[]>("/student/results"),
  events: () => apiFetch<Event[]>("/student/events"),
  submitFeedback: (message: string) =>
    apiFetch("/student/feedback", { method: "POST", body: { message } }),
};

const importCsv = (path: string, file: File) =>
  apiFetch<ImportReport>(path, { method: "POST", body: file, headers: { "Content-Type": "text/csv" } });

// ─── Types ────────────────────────────────────────────────────────────────────

export type Role = "ADMIN" | "STUDENT" | "INSTRUCTOR";
export type Stream = "NATURAL_SCIENCE" | "SOCIAL_SCIENCE";
export type SubjectType = "STREAM_SPECIFIC" | "SHARED";

export type Gender = "MALE" | "FEMALE";
export type ExamMode = "PRACTICE" | "EXAM";

export interface Subject {
  id: string;
  name: string;
  stream: Stream | null;
  type: SubjectType;
}

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export interface Account {
  id: string;
  username: string;
  fullName: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  username: string;
  role: Role;
  student?: Student;
  instructor?: Instructor;
}

export interface Student {
  id: string;
  userId: string;
  fullName: string;
  studentId: string;
  /** Empty until the student chooses it. */
  gender: Gender | null;
  stream: Stream;
  classSection?: string | null;
  user?: Account;
}

export interface Instructor {
  id: string;
  userId: string;
  subjectId: string;
  subject: Subject;
  /** Every subject taught, including the main one. */
  subjects: (Subject & { questionCount?: number })[];
  stream: Stream;
  user?: Account;
}

export interface Question {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer?: string;
  year: number | null;
  subjectId: string;
  subject?: Subject;
  topic: string | null;
  difficulty: Difficulty;
  explanation: string | null;
  source: string | null;
  imageId: string | null;
  isActive: boolean;
  createdByName: string | null;
  createdAt: string;
}

export interface ExamQuestion {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  year: number | null;
  imageId: string | null;
  /** Sent in practice only. */
  correctAnswer?: string;
  explanation?: string | null;
}

export interface ExamConfig {
  id: string;
  naturalPassword: string;
  socialPassword: string;
  durationMins: number;
  practiceNeedsPassword: boolean;
  isActive: boolean;
}

export interface ExamAttempt {
  id: string;
  studentId: string;
  student?: Student;
  subjectId?: string;
  subject?: Subject;
  year?: number | null;
  topic?: string | null;
  totalMarks?: number | null;
  scheduledExam?: { id: string; title: string } | null;
  mode: ExamMode;
  startTime: string;
  endTime?: string;
  score: number;
  totalQuestions: number;
  isCompleted: boolean;
  createdAt: string;
}

export interface ExamSetup {
  years: number[];
  topics: string[];
  questionCount: number;
  durationMins: number;
  practiceNeedsPassword: boolean;
}

export interface StartExamData {
  subjectId: string;
  mode: ExamMode;
  password?: string;
  year?: number | null;
  topic?: string | null;
  count?: number | null;
  unseenFirst?: boolean;
}

export interface ExamSession {
  attemptId: string;
  title: string | null;
  subject: Subject | null;
  year: number | null;
  topic: string | null;
  mode: ExamMode;
  answers: Record<string, string>;
  secondsLeft: number;
  questions: ExamQuestion[];
}

export interface ReviewQuestion extends ExamQuestion {
  topic: string | null;
  difficulty: Difficulty;
  source: string | null;
  selected: string | null;
  correct: string;
  isCorrect: boolean;
}

export interface AttemptReview {
  id: string;
  title: string | null;
  subject: Subject | null;
  student: Pick<Student, "id" | "fullName" | "studentId" | "classSection" | "stream">;
  year: number | null;
  topic: string | null;
  mode: ExamMode;
  startTime: string;
  endTime: string | null;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  totalMarks: number | null;
  marks: number | null;
  wrong: number;
  blank: number;
  topics: { topic: string; total: number; correct: number }[];
  questions: ReviewQuestion[];
}

export interface ScheduledExamData {
  title: string;
  subjectId: string;
  questionCount: number;
  durationMins: number;
  totalMarks: number;
  opensAt: string;
  closesAt: string;
}

export interface ScheduledExam extends ScheduledExamData {
  id: string;
  subject: Subject;
  attemptCount: number;
}

export interface Remark {
  id: string;
  authorName: string;
  authorRole: Role;
  message: string;
  createdAt: string;
  canDelete?: boolean;
}

export interface SubjectStat { subjectId: string; subject: string; answered: number; correct: number; pct: number }
export interface TopicStat { subject: string; topic: string; answered: number; correct: number; pct: number }

export interface Progress {
  subjects: SubjectStat[];
  topics: TopicStat[];
  remarks: Remark[];
}

export interface OpenAttempt {
  id: string;
  title: string | null;
  subject: Subject | null;
  mode: ExamMode;
  year: number | null;
  endsAt: string;
  totalQuestions: number;
  answered: number;
}

export interface StudentHome {
  exams: (Omit<ScheduledExam, "attemptCount"> & {
    state: "OPEN" | "UPCOMING";
    attempt: { id: string; isCompleted: boolean } | null;
  })[];
  open: OpenAttempt[];
  subjects: (Subject & { questionCount: number; answered: number; pct: number | null })[];
  remarks: Remark[];
}

export interface StaffFilters {
  sections: string[];
  subjects: Subject[];
  exams: { id: string; title: string }[];
}

export interface ResultPage {
  items: ExamAttempt[];
  page: number;
  pages: number;
  total: number;
  passed: number;
  average: number;
}

export interface StudentSummary {
  id: string;
  fullName: string;
  studentId: string;
  stream: Stream;
  classSection: string | null;
  attempts: number;
  accuracy: number | null;
  strongest: SubjectStat | null;
  weakest: SubjectStat | null;
}

export interface StudentPerformance extends Progress {
  student: Student;
  attempts: ExamAttempt[];
}

export interface Reports {
  subjects: SubjectStat[];
  topics: TopicStat[];
  hardest: (TopicStat & { id: string; questionText: string })[];
  years: { year: number; answered: number; correct: number; pct: number }[];
  exams: {
    id: string; title: string; subject: string; taken: number;
    average: number | null; highest: number | null; lowest: number | null; passRate: number | null;
  }[];
}

export interface ImportReport {
  created: number;
  skipped: { line: number; reason: string }[];
}

export interface SystemCheck {
  checks: { name: string; ok: boolean; detail: string | null }[];
  records: { students: number; instructors: number; questions: number; exams: number; attempts: number };
  databaseBytes: number;
}

export interface Comment {
  id: string;
  studentId: string;
  student: Student;
  message: string;
  createdAt: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  createdAt: string;
}

export interface StudentProfile {
  student: Student;
  subjects: Subject[];
  examAttempts: ExamAttempt[];
}

export interface DashboardStats {
  totalStudents: number;
  totalQuestions: number;
  totalInstructors: number;
}

type DashboardReports = Pick<Reports, "subjects" | "topics">;

export interface AdminDashboardData {
  stats: DashboardStats;
  exams: ScheduledExam[];
  results: ResultPage;
  reports: DashboardReports;
}

export interface InstructorDashboardData {
  home: InstructorHome;
  results: ResultPage;
  reports: DashboardReports;
}

export interface StudentDashboardData {
  home: StudentHome;
  results: ExamAttempt[];
  progress: Pick<Progress, "subjects" | "topics">;
  /** At least the next three. */
  events: Event[];
}

export interface InstructorHome {
  instructor: Instructor;
  stats: {
    questionCount: number;
  };
  myQuestions: { id: string; questionText: string; isActive: boolean; createdAt: string; subject: { name: string } | null }[];
}

export interface StudentFields {
  username: string;
  fullName: string;
  studentId: string;
  gender: Gender | null;
  stream: Stream;
  classSection: string;
}

export interface CreateStudentData extends StudentFields {
  password: string;
}

export interface InstructorFields {
  username: string;
  fullName: string;
  stream: Stream;
  subjectId: string;
  extraSubjectIds: string[];
}

export interface CreateInstructorData extends InstructorFields {
  password: string;
}

export interface CreateEventData {
  title: string;
  description: string;
  date: string;
}

export interface CreateQuestionData {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: "A" | "B" | "C" | "D";
  year: number | null;
  subjectId: string;
  topic: string;
  difficulty: Difficulty;
  explanation: string;
  source: string;
  imageId: string | null;
}

export interface UpdateProfileData {
  username?: string;
  password?: string;
  currentPassword?: string;
  gender?: Gender;
}
