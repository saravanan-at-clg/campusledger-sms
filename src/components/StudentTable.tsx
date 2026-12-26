import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Database,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type { SortDirection, SortField, Student } from '../lib/validation.ts';

interface StudentTableProps {
  students: Student[];
  loading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  sortBy: SortField;
  sortDir: SortDirection;
  seeding: boolean;
  onSort: (field: SortField) => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
  onRetry: () => void;
  onClearFilters: () => void;
  onAddStudent: () => void;
  onSeedSample: () => void;
}

function getStandingLabel(gpa: number | null): { text: string; className: string } {
  if (gpa === null) return { text: 'Pending', className: 'text-slate-500' };
  if (gpa >= 3.5) return { text: 'Honors', className: 'text-emerald-700' };
  if (gpa >= 2.5) return { text: 'Good', className: 'text-slate-600' };
  return { text: 'Review', className: 'text-amber-700' };
}

function SortIcon({
  field,
  activeField,
  direction,
}: {
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
}) {
  if (field !== activeField) {
    return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
  }
  return direction === 'asc' ? (
    <ArrowUp className="h-3.5 w-3.5 text-blue-800" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-blue-800" aria-hidden="true" />
  );
}

export function StudentTable({
  students,
  loading,
  error,
  hasActiveFilters,
  sortBy,
  sortDir,
  seeding,
  onSort,
  onEdit,
  onDelete,
  onRetry,
  onClearFilters,
  onAddStudent,
  onSeedSample,
}: StudentTableProps) {
  if (error) {
    return (
      <div
        role="alert"
        className="border border-red-200 bg-white px-6 py-14 text-center"
      >
        <AlertTriangle className="mx-auto h-7 w-7 text-red-700" aria-hidden="true" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
          Could not load students
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 min-h-[40px] rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap"
        >
          Retry Request
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="border border-slate-200 bg-white">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Roll No.</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Year</th>
                <th className="px-5 py-3 text-right">GPA</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  <td className="px-5 py-4"><div className="h-4 w-24 animate-pulse rounded bg-slate-100" /></td>
                  <td className="px-5 py-4">
                    <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
                    <div className="mt-1.5 h-3 w-44 animate-pulse rounded bg-slate-100" />
                  </td>
                  <td className="px-5 py-4"><div className="h-4 w-32 animate-pulse rounded bg-slate-100" /></td>
                  <td className="px-5 py-4"><div className="h-4 w-12 animate-pulse rounded bg-slate-100" /></td>
                  <td className="px-5 py-4"><div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-100" /></td>
                  <td className="px-5 py-4"><div className="h-4 w-28 animate-pulse rounded bg-slate-100" /></td>
                  <td className="px-5 py-4"><div className="ml-auto h-7 w-16 animate-pulse rounded bg-slate-100" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-200 md:hidden">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="space-y-2.5 p-4">
              <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-52 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="border border-slate-200 bg-white px-6 py-16 text-center">
        <Users className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
        <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
          {hasActiveFilters ? 'No matching students found' : 'No students enrolled yet'}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          {hasActiveFilters
            ? 'Try adjusting your search query, department filter, or academic year.'
            : 'Start by adding a student record, or populate 5 sample records to test search, filtering, editing, and CSV export.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-[40px] rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap"
            >
              Clear Filters
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onAddStudent}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-blue-800 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add First Student</span>
              </button>
              <button
                type="button"
                onClick={onSeedSample}
                disabled={seeding}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                <span>{seeding ? 'Loading…' : 'Load 5 Sample Records'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-slate-200 bg-white">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <th className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => onSort('roll_number')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
                >
                  <span>Roll No.</span>
                  <SortIcon field="roll_number" activeField={sortBy} direction={sortDir} />
                </button>
              </th>
              <th className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => onSort('full_name')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
                >
                  <span>Student</span>
                  <SortIcon field="full_name" activeField={sortBy} direction={sortDir} />
                </button>
              </th>
              <th className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => onSort('department')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
                >
                  <span>Department</span>
                  <SortIcon field="department" activeField={sortBy} direction={sortDir} />
                </button>
              </th>
              <th className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => onSort('year_of_study')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
                >
                  <span>Year</span>
                  <SortIcon field="year_of_study" activeField={sortBy} direction={sortDir} />
                </button>
              </th>
              <th className="px-5 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onSort('gpa')}
                  className="ml-auto inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
                >
                  <span>GPA</span>
                  <SortIcon field="gpa" activeField={sortBy} direction={sortDir} />
                </button>
              </th>
              <th className="px-5 py-3 whitespace-nowrap">Phone</th>
              <th className="px-5 py-3 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {students.map((student) => {
              const standing = getStandingLabel(student.gpa);

              return (
                <tr
                  key={student.id}
                  className="transition-colors hover:bg-slate-50/90"
                >
                  <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                    {student.roll_number}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900">{student.full_name}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{student.email}</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{student.department}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    Year {student.year_of_study}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                      {student.gpa !== null ? student.gpa.toFixed(2) : '—'}
                    </div>
                    <div className={`text-[11px] font-medium ${standing.className}`}>
                      {standing.text}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {student.phone}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(student)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-800"
                        aria-label={`Edit ${student.full_name}`}
                        title="Edit student"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(student)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
                        aria-label={`Delete ${student.full_name}`}
                        title="Delete student"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="divide-y divide-slate-200 md:hidden">
        {students.map((student) => {
          const standing = getStandingLabel(student.gpa);

          return (
            <article key={student.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs font-medium text-slate-500">
                    {student.roll_number}
                  </p>
                  <h3 className="mt-0.5 truncate font-display text-sm font-semibold text-slate-900">
                    {student.full_name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{student.email}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {student.gpa !== null ? student.gpa.toFixed(2) : '—'}
                  </p>
                  <p className={`text-[11px] font-medium ${standing.className}`}>
                    {standing.text}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                <span>{student.department}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Year {student.year_of_study}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{student.phone}</span>
              </div>

              <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => onEdit(student)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(student)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Clean footer row count */}
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-500">
        <span className="tabular-nums">
          Showing {students.length} {students.length === 1 ? 'student' : 'students'}
        </span>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="font-medium text-blue-800 hover:underline focus-visible:outline-2 focus-visible:outline-blue-800 whitespace-nowrap"
          >
            Reset filters
          </button>
        ) : null}
      </div>
    </div>
  );
}
