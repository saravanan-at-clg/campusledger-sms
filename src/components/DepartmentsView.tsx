import { ArrowRight, Users } from 'lucide-react';
import type { StudentSummary } from '../lib/validation.ts';

interface DepartmentsViewProps {
  summary: StudentSummary | null;
  loading: boolean;
  onSelectDepartment: (department: string) => void;
  onAddStudent: () => void;
}

export function DepartmentsView({
  summary,
  loading,
  onSelectDepartment,
  onAddStudent,
}: DepartmentsViewProps) {
  if (loading) {
    return (
      <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between px-6 py-5">
            <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  if (!summary || summary.departments.length === 0) {
    return (
      <div className="border border-slate-200 bg-white px-6 py-16 text-center">
        <Users className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 font-display text-base font-semibold text-slate-900">
          No department records yet
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-600">
          Add your first student record to see enrollment counts and average GPA by department.
        </p>
        <button
          type="button"
          onClick={onAddStudent}
          className="mt-6 min-h-[40px] rounded-md bg-blue-800 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap"
        >
          Add Student
        </button>
      </div>
    );
  }

  const maxCount = Math.max(...summary.departments.map((d) => d.count), 1);

  return (
    <div className="border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Enrollment by Department
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select any department to view its students in the directory.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {summary.total_departments} {summary.total_departments === 1 ? 'department' : 'departments'}
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {summary.departments.map((dept) => {
          const share = summary.total_students > 0
            ? Math.round((dept.count / summary.total_students) * 100)
            : 0;
          const barWidth = Math.max((dept.count / maxCount) * 100, 4);

          return (
            <button
              key={dept.department}
              type="button"
              onClick={() => onSelectDepartment(dept.department)}
              className="group flex w-full flex-col gap-3 px-6 py-5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-800 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-sm font-semibold text-slate-900">
                    {dept.department}
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-800"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-2.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-800"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 shrink-0 text-right">
                <div>
                  <p className="text-xs text-slate-500">Enrolled</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {dept.count} <span className="font-normal text-slate-500">({share}%)</span>
                  </p>
                </div>
                <div className="w-20">
                  <p className="text-xs text-slate-500">Avg GPA</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {dept.average_gpa !== null ? dept.average_gpa.toFixed(2) : '—'}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
