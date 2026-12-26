import axios from 'axios';
import { auth } from './firebase.ts';
import type {
  SortDirection,
  SortField,
  Student,
  StudentPayload,
  StudentSummary,
} from './validation.ts';

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/$/, '');

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface ApiErrorInfo {
  message: string;
  fieldErrors?: Record<string, string>;
  status?: number;
}

export function extractApiError(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: string; fieldErrors?: Record<string, string> }
      | undefined;
    return {
      message:
        data?.error ??
        (error.response?.status === 401
          ? 'Please sign in to continue.'
          : error.code === 'ECONNABORTED'
            ? 'Request timed out. Please try again.'
            : 'Unable to reach the server. Please check your connection.'),
      fieldErrors: data?.fieldErrors,
      status: error.response?.status,
    };
  }
  if (error instanceof Error) {
    return { message: error.message };
  }
  return { message: 'An unexpected error occurred.' };
}

export interface StudentQueryParams {
  search?: string;
  department?: string;
  year?: number | 'all';
  sortBy?: SortField;
  sortDir?: SortDirection;
}

export async function fetchStudents(params: StudentQueryParams = {}): Promise<Student[]> {
  const query: Record<string, string> = {};
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.department && params.department !== 'all') query.department = params.department;
  if (params.year && params.year !== 'all') query.year = String(params.year);
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortDir) query.sortDir = params.sortDir;

  const { data } = await apiClient.get<{ students: Student[] }>('/api/students', {
    params: query,
  });
  return data.students;
}

export async function fetchStudentSummary(): Promise<StudentSummary> {
  const { data } = await apiClient.get<StudentSummary>('/api/students/summary');
  return data;
}

export async function createStudent(payload: StudentPayload): Promise<Student> {
  const { data } = await apiClient.post<{ student: Student }>('/api/students', payload);
  return data.student;
}

export async function updateStudent(id: number, payload: StudentPayload): Promise<Student> {
  const { data } = await apiClient.put<{ student: Student }>(`/api/students/${id}`, payload);
  return data.student;
}

export async function deleteStudent(id: number): Promise<void> {
  await apiClient.delete(`/api/students/${id}`);
}

export async function seedSampleStudents(): Promise<{ message: string; inserted: number; summary: StudentSummary }> {
  const { data } = await apiClient.post<{
    message: string;
    inserted: number;
    summary: StudentSummary;
  }>('/api/students/seed');
  return data;
}
