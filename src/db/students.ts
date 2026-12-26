import { and, asc, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from './index.ts';
import { students, users, type StudentRecord } from './schema.ts';
import type {
  DepartmentStat,
  SortDirection,
  SortField,
  Student,
  StudentPayload,
  StudentSummary,
} from '../lib/validation.ts';

export class ConflictError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ConflictError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

const SAMPLE_STUDENTS: StudentPayload[] = [
  {
    roll_number: 'CS-2026-001',
    full_name: 'Ananya Krishnan',
    email: 'ananya.krishnan@campus.edu',
    phone: '+1 415 555 0142',
    department: 'Computer Science',
    year_of_study: 4,
    gpa: 3.92,
  },
  {
    roll_number: 'DS-2026-014',
    full_name: 'Marcus Chen',
    email: 'marcus.chen@campus.edu',
    phone: '+1 415 555 0189',
    department: 'Data Science',
    year_of_study: 3,
    gpa: 3.74,
  },
  {
    roll_number: 'EC-2026-008',
    full_name: 'Priya Nair',
    email: 'priya.nair@campus.edu',
    phone: '+1 415 555 0126',
    department: 'Electronics & Communication',
    year_of_study: 2,
    gpa: 3.58,
  },
  {
    roll_number: 'ME-2026-021',
    full_name: 'Daniel Brooks',
    email: 'daniel.brooks@campus.edu',
    phone: '+1 415 555 0194',
    department: 'Mechanical Engineering',
    year_of_study: 3,
    gpa: 3.21,
  },
  {
    roll_number: 'IT-2026-005',
    full_name: 'Sofia Alvarez',
    email: 'sofia.alvarez@campus.edu',
    phone: '+1 415 555 0167',
    department: 'Information Technology',
    year_of_study: 1,
    gpa: 3.65,
  },
];

function serializeStudent(row: StudentRecord): Student {
  return {
    id: row.id,
    roll_number: row.rollNumber,
    full_name: row.fullName,
    email: row.email,
    phone: row.phone,
    department: row.department,
    year_of_study: row.yearOfStudy,
    gpa: row.gpa === null ? null : Number(row.gpa),
    created_at: row.createdAt.toISOString(),
  };
}

function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const direct = error as { code?: string; cause?: { code?: string; constraint?: string }; constraint?: string };
  if (typeof direct.code === 'string') return direct.code;
  if (direct.cause && typeof direct.cause.code === 'string') return direct.cause.code;
  return undefined;
}

function getPgConstraint(error: unknown): string {
  if (!error || typeof error !== 'object') return '';
  const direct = error as { constraint?: string; cause?: { constraint?: string } };
  return String(direct.constraint ?? direct.cause?.constraint ?? '');
}

function handleDuplicateError(error: unknown): never {
  const code = getPgErrorCode(error);
  if (code === '23505') {
    const constraint = getPgConstraint(error);
    if (constraint.includes('email')) {
      throw new ConflictError('A student with this email address already exists.', { cause: error });
    }
    if (constraint.includes('roll')) {
      throw new ConflictError('A student with this roll number already exists.', { cause: error });
    }
    throw new ConflictError('A student with this roll number or email already exists.', {
      cause: error,
    });
  }
  console.error('Database query failed:', error);
  throw new Error('Database query failed. Please try again later.', { cause: error });
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const [user] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export interface ListOptions {
  search?: string;
  department?: string;
  year?: number;
  sortBy?: SortField;
  sortDir?: SortDirection;
}

function resolveOrderColumn(sortBy: SortField) {
  switch (sortBy) {
    case 'roll_number':
      return students.rollNumber;
    case 'full_name':
      return students.fullName;
    case 'department':
      return students.department;
    case 'year_of_study':
      return students.yearOfStudy;
    case 'gpa':
      return students.gpa;
    case 'created_at':
    default:
      return students.createdAt;
  }
}

export async function listStudentsForUser(userId: number, options: ListOptions = {}): Promise<Student[]> {
  try {
    const conditions = [eq(students.userId, userId)];

    const trimmedSearch = options.search?.trim();
    if (trimmedSearch) {
      const pattern = `%${trimmedSearch}%`;
      const searchCond = or(
        ilike(students.fullName, pattern),
        ilike(students.rollNumber, pattern),
        ilike(students.email, pattern),
        ilike(students.department, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }

    const trimmedDept = options.department?.trim();
    if (trimmedDept && trimmedDept.toLowerCase() !== 'all') {
      conditions.push(eq(students.department, trimmedDept));
    }

    if (typeof options.year === 'number' && options.year >= 1 && options.year <= 4) {
      conditions.push(eq(students.yearOfStudy, options.year));
    }

    const orderColumn = resolveOrderColumn(options.sortBy ?? 'created_at');
    const orderExpr = options.sortDir === 'asc' ? asc(orderColumn) : desc(orderColumn);

    const rows = await db
      .select()
      .from(students)
      .where(and(...conditions))
      .orderBy(orderExpr, asc(students.id));

    return rows.map(serializeStudent);
  } catch (error) {
    console.error('Failed to list students:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getStudentSummaryForUser(userId: number): Promise<StudentSummary> {
  try {
    const rows = await db.select().from(students).where(eq(students.userId, userId));

    const deptMap = new Map<string, { count: number; gpaSum: number; gpaCount: number }>();
    let gpaSum = 0;
    let gpaCount = 0;
    let honorRollCount = 0;

    for (const row of rows) {
      const numericGpa = row.gpa === null ? null : Number(row.gpa);
      const current = deptMap.get(row.department) ?? { count: 0, gpaSum: 0, gpaCount: 0 };
      current.count += 1;

      if (numericGpa !== null && !Number.isNaN(numericGpa)) {
        gpaSum += numericGpa;
        gpaCount += 1;
        current.gpaSum += numericGpa;
        current.gpaCount += 1;
        if (numericGpa >= 3.5) {
          honorRollCount += 1;
        }
      }

      deptMap.set(row.department, current);
    }

    const departments: DepartmentStat[] = Array.from(deptMap.entries())
      .map(([department, stat]) => ({
        department,
        count: stat.count,
        average_gpa: stat.gpaCount > 0 ? Number((stat.gpaSum / stat.gpaCount).toFixed(2)) : null,
      }))
      .sort((a, b) => b.count - a.count || a.department.localeCompare(b.department));

    return {
      total_students: rows.length,
      total_departments: deptMap.size,
      average_gpa: gpaCount > 0 ? Number((gpaSum / gpaCount).toFixed(2)) : null,
      honor_roll_count: honorRollCount,
      departments,
    };
  } catch (error) {
    console.error('Failed to compute student summary:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getStudentByIdForUser(userId: number, id: number): Promise<Student> {
  try {
    const [row] = await db
      .select()
      .from(students)
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .limit(1);

    if (!row) {
      throw new NotFoundError('Student record not found.');
    }

    return serializeStudent(row);
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    console.error('Failed to fetch student:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createStudentForUser(userId: number, payload: StudentPayload): Promise<Student> {
  try {
    const [row] = await db
      .insert(students)
      .values({
        userId,
        rollNumber: payload.roll_number.toUpperCase(),
        fullName: payload.full_name,
        email: payload.email.toLowerCase(),
        phone: payload.phone,
        department: payload.department,
        yearOfStudy: payload.year_of_study,
        gpa: payload.gpa === null ? null : payload.gpa.toFixed(2),
      })
      .returning();

    return serializeStudent(row);
  } catch (error) {
    handleDuplicateError(error);
  }
}

export async function updateStudentForUser(
  userId: number,
  id: number,
  payload: StudentPayload,
): Promise<Student> {
  try {
    const [row] = await db
      .update(students)
      .set({
        rollNumber: payload.roll_number.toUpperCase(),
        fullName: payload.full_name,
        email: payload.email.toLowerCase(),
        phone: payload.phone,
        department: payload.department,
        yearOfStudy: payload.year_of_study,
        gpa: payload.gpa === null ? null : payload.gpa.toFixed(2),
      })
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .returning();

    if (!row) {
      throw new NotFoundError('Student record not found.');
    }

    return serializeStudent(row);
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    handleDuplicateError(error);
  }
}

export async function deleteStudentForUser(userId: number, id: number): Promise<Student> {
  try {
    const [row] = await db
      .delete(students)
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .returning();

    if (!row) {
      throw new NotFoundError('Student record not found.');
    }

    return serializeStudent(row);
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    console.error('Failed to delete student:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function seedSampleStudentsForUser(userId: number): Promise<number> {
  try {
    const inserted = await db
      .insert(students)
      .values(
        SAMPLE_STUDENTS.map((item) => ({
          userId,
          rollNumber: item.roll_number.toUpperCase(),
          fullName: item.full_name,
          email: item.email.toLowerCase(),
          phone: item.phone,
          department: item.department,
          yearOfStudy: item.year_of_study,
          gpa: item.gpa === null ? null : item.gpa.toFixed(2),
        })),
      )
      .onConflictDoNothing()
      .returning({ id: students.id });

    return inserted.length;
  } catch (error) {
    console.error('Failed to seed sample students:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
