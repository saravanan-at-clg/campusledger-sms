import { z } from 'zod';

export const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Data Science',
  'Civil Engineering',
  'Information Technology',
  'Biotechnology',
  'Business Administration',
] as const;

export const studentPayloadSchema = z.object({
  roll_number: z
    .string()
    .trim()
    .min(2, 'Roll number must be at least 2 characters.')
    .max(32, 'Roll number must be 32 characters or fewer.')
    .regex(
      /^[A-Za-z0-9-]+$/,
      'Roll number may only contain letters, numbers, and hyphens.',
    ),
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(160, 'Email must be 160 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number.')
    .max(32, 'Phone number must be 32 characters or fewer.')
    .regex(/^[0-9+\-() ]+$/, 'Phone number contains invalid characters.'),
  department: z
    .string()
    .trim()
    .min(2, 'Select or enter a department.')
    .max(80, 'Department must be 80 characters or fewer.'),
  year_of_study: z.coerce
    .number()
    .int('Year of study must be a whole number.')
    .min(1, 'Year of study must be between 1 and 4.')
    .max(4, 'Year of study must be between 1 and 4.'),
  gpa: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined || value === '') {
        return null;
      }
      const parsed = typeof value === 'number' ? value : Number(String(value).trim());
      return parsed;
    })
    .refine(
      (value) => value === null || (!Number.isNaN(value) && value >= 0 && value <= 4),
      'GPA must be a number between 0.00 and 4.00.',
    ),
});

export type StudentPayload = z.infer<typeof studentPayloadSchema>;

export interface Student {
  id: number;
  roll_number: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  year_of_study: number;
  gpa: number | null;
  created_at: string;
}

export interface DepartmentStat {
  department: string;
  count: number;
  average_gpa: number | null;
}

export interface StudentSummary {
  total_students: number;
  total_departments: number;
  average_gpa: number | null;
  honor_roll_count: number;
  departments: DepartmentStat[];
}

export type SortField = 'roll_number' | 'full_name' | 'department' | 'year_of_study' | 'gpa' | 'created_at';
export type SortDirection = 'asc' | 'desc';
