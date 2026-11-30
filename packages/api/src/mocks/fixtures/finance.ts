import type {
  FinanceLedgerEntry,
  FinanceLedgerEntryType,
  TeacherEarnings,
} from "../../contracts/finance";

export const MOCK_FINANCE_NOW = "2026-11-30T10:00:00.000Z";

export const MOCK_FINANCE_TEACHERS = [
  { id: "approved-teacher-id", name: "أ. أحمد حسن — Ahmed Hassan", system: "general" },
  { id: "browse-teacher-2", name: "أ. منى عادل — Mona Adel", system: "general" },
  { id: "browse-teacher-3", name: "أ. كريم نبيل — Karim Nabil", system: "al_azhar" },
  { id: "teacher-4", name: "أ. هدى سامي — Hoda Samy", system: "languages" },
  { id: "teacher-5", name: "أ. طارق فؤاد — Tarek Fouad", system: "general" },
  { id: "teacher-6", name: "أ. رانيا محمود — Rania Mahmoud", system: "al_azhar" },
  { id: "teacher-7", name: "أ. عمر شريف — Omar Sherif", system: "american_diploma" },
  { id: "teacher-8", name: "أ. ندى عصام — Nada Essam", system: "general" },
  { id: "teacher-9", name: "أ. حسام الدين — Hossam El-Din", system: "languages" },
  { id: "teacher-10", name: "أ. ياسمين طه — Yasmin Taha", system: "general" },
  { id: "teacher-11", name: "أ. محمود رضا — Mahmoud Reda", system: "al_azhar" },
  { id: "teacher-12", name: "أ. دينا كامل — Dina Kamel", system: "languages" },
  { id: "teacher-13", name: "أ. وليد زكي — Walid Zaki", system: "american_diploma" },
  { id: "teacher-14", name: "أ. سلمى أشرف — Salma Ashraf", system: "general" },
  { id: "teacher-15", name: "أ. إسلام مجدي — Islam Magdy", system: "al_azhar" },
] as const;

export const MOCK_FINANCE_STUDENTS = [
  { id: "student-id", name: "منى علي — Mona Ali" },
  { id: "student-youssef", name: "يوسف كريم — Youssef Karim" },
  { id: "student-tarek", name: "طارق سمير — Tarek Samir" },
  { id: "student-sara", name: "سارة محمود — Sara Mahmoud" },
  { id: "student-nour", name: "نور هاني — Nour Hany" },
  { id: "student-omar", name: "عمر عادل — Omar Adel" },
] as const;

function buildCairoDates(days: number): string[] {
  const start = Date.UTC(2026, 9, 27);
  return Array.from({ length: days }, (_, index) => {
    const dt = new Date(start + index * 86_400_000);
    return dt.toISOString().slice(0, 10);
  });
}

/** 35 consecutive Cairo calendar dates ending 2026-11-30. */
export const MOCK_FINANCE_DATES: readonly string[] = buildCairoDates(35);

export interface MockLedgerRecord extends FinanceLedgerEntry {
  studentId: string;
  system: string;
  cairoDate: string;
}

function buildLedgerRecords(): MockLedgerRecord[] {
  const records: MockLedgerRecord[] = [];
  const types: readonly FinanceLedgerEntryType[] = ["sale", "platform_fee", "teacher_share"];
  for (let i = 0; i < 80; i += 1) {
    const teacher = MOCK_FINANCE_TEACHERS[i % MOCK_FINANCE_TEACHERS.length]!;
    const student = MOCK_FINANCE_STUDENTS[i % MOCK_FINANCE_STUDENTS.length]!;
    const cairoDate = MOCK_FINANCE_DATES[i % MOCK_FINANCE_DATES.length]!;
    const gross = 300 + (i % 5) * 100;
    const fee = Math.round(gross * 0.15);
    const share = gross - fee;
    const amounts = [gross, fee, share] as const;
    const orderNumber = `ORD-2026-${String(1001 + i).padStart(5, "0")}`;
    const createdAt = `${cairoDate}T${String(9 + (i % 10)).padStart(2, "0")}:15:00.000Z`;
    types.forEach((type, idx) => {
      records.push({
        id: `led-${String(i * 3 + idx + 1).padStart(4, "0")}`,
        type,
        amount: amounts[idx]!,
        orderNumber,
        teacher: { id: teacher.id, name: teacher.name },
        studentId: student.id,
        studentDisplayName: student.name,
        system: teacher.system,
        cairoDate,
        createdAt,
      });
    });
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** 240 deterministic append-only ledger records across 35 days, 15 teachers, and 4 systems. */
export const MOCK_LEDGER_RECORDS: readonly MockLedgerRecord[] = buildLedgerRecords();

export const MOCK_TEACHER_EARNINGS_COURSES = [
  { id: "course-general-secondary-1", title: "Mathematics — الرياضيات (الأول الثانوي)" },
  { id: "course-physics-sec1", title: "Physics — الفيزياء (الأول الثانوي)" },
] as const;

export const MOCK_TEACHER_EARNINGS_SALES: ReadonlyArray<
  TeacherEarnings["sales"]["items"][number] & { courseId: string; cairoDate: string }
> = [
  {
    orderId: "order-e1",
    orderNumber: "ORD-2026-01080",
    studentDisplayName: "منى علي — Mona Ali",
    productName: "Foundations package — باقة التأسيس",
    amount: 500,
    fee: 75,
    net: 425,
    courseId: "course-general-secondary-1",
    cairoDate: "2026-11-30",
    createdAt: "2026-11-30T08:30:00.000Z",
  },
  {
    orderId: "order-e2",
    orderNumber: "ORD-2026-01076",
    studentDisplayName: "يوسف كريم — Youssef Karim",
    productName: "Algebra bundle — باقة الجبر",
    amount: 400,
    fee: 60,
    net: 340,
    courseId: "course-general-secondary-1",
    cairoDate: "2026-11-28",
    createdAt: "2026-11-28T14:20:00.000Z",
  },
  {
    orderId: "order-e3",
    orderNumber: "ORD-2026-01061",
    studentDisplayName: "طارق سمير — Tarek Samir",
    productName: "Physics unit 1 — الفيزياء الوحدة الأولى",
    amount: 300,
    fee: 45,
    net: 255,
    courseId: "course-physics-sec1",
    cairoDate: "2026-11-22",
    createdAt: "2026-11-22T11:00:00.000Z",
  },
  {
    orderId: "order-e4",
    orderNumber: "ORD-2026-01045",
    studentDisplayName: "سارة محمود — Sara Mahmoud",
    productName: "Introduction — مقدمة الجبر",
    amount: 200,
    fee: 30,
    net: 170,
    courseId: "course-general-secondary-1",
    cairoDate: "2026-11-12",
    createdAt: "2026-11-12T16:45:00.000Z",
  },
];
