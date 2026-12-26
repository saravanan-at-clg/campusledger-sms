import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  DEPARTMENTS,
  studentPayloadSchema,
  type Student,
  type StudentPayload,
} from '../lib/validation.ts';
import { extractApiError } from '../lib/api.ts';

interface StudentFormDrawerProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialStudent: Student | null;
  existingDepartments: string[];
  onClose: () => void;
  onSubmit: (payload: StudentPayload, id?: number) => Promise<void>;
}

interface FormValues {
  roll_number: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  year_of_study: string;
  gpa: string;
}

const EMPTY_VALUES: FormValues = {
  roll_number: '',
  full_name: '',
  email: '',
  phone: '',
  department: DEPARTMENTS[0],
  year_of_study: '1',
  gpa: '',
};

export function StudentFormDrawer({
  open,
  mode,
  initialStudent,
  existingDepartments,
  onClose,
  onSubmit,
}: StudentFormDrawerProps) {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const departmentOptions = Array.from(
    new Set([...DEPARTMENTS, ...existingDepartments]),
  ).sort((a, b) => a.localeCompare(b));

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialStudent) {
      setValues({
        roll_number: initialStudent.roll_number,
        full_name: initialStudent.full_name,
        email: initialStudent.email,
        phone: initialStudent.phone,
        department: initialStudent.department,
        year_of_study: String(initialStudent.year_of_study),
        gpa: initialStudent.gpa === null ? '' : initialStudent.gpa.toFixed(2),
      });
    } else {
      setValues(EMPTY_VALUES);
    }
    setFieldErrors({});
    setFormError(null);
  }, [open, mode, initialStudent]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const updateField = (key: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formError) {
      setFormError(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = studentPayloadSchema.safeParse({
      ...values,
      year_of_study: Number(values.year_of_study),
      gpa: values.gpa.trim() === '' ? null : values.gpa.trim(),
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError('Please review the highlighted fields before saving.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsed.data, mode === 'edit' && initialStudent ? initialStudent.id : undefined);
      onClose();
    } catch (error) {
      const apiErr = extractApiError(error);
      if (apiErr.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      }
      if (apiErr.status === 409) {
        if (apiErr.message.toLowerCase().includes('roll')) {
          setFieldErrors((prev) => ({ ...prev, roll_number: apiErr.message }));
        } else if (apiErr.message.toLowerCase().includes('email')) {
          setFieldErrors((prev) => ({ ...prev, email: apiErr.message }));
        }
      }
      setFormError(apiErr.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: keyof FormValues) =>
    [
      'mt-1.5 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2',
      fieldErrors[field]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
        : 'border-slate-300 focus:border-blue-700 focus:ring-blue-100',
    ].join(' ');

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-drawer-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/35 transition-opacity"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="animate-panel-in relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2
              id="student-drawer-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              {mode === 'create' ? 'Add Student' : 'Edit Student'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'create'
                ? 'Enter the student profile details to enroll them in the directory.'
                : 'Update enrollment details and save changes directly to the database.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:opacity-50"
            aria-label="Close form panel"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden" noValidate>
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {formError ? (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {formError}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="roll_number" className="block text-xs font-medium text-slate-700">
                  Roll Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="roll_number"
                  type="text"
                  value={values.roll_number}
                  onChange={(e) => updateField('roll_number', e.target.value)}
                  placeholder="CS-2026-042"
                  className={`${inputClass('roll_number')} font-mono uppercase`}
                  autoComplete="off"
                  required
                />
                {fieldErrors.roll_number ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.roll_number}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="year_of_study" className="block text-xs font-medium text-slate-700">
                  Year of Study <span className="text-red-600">*</span>
                </label>
                <select
                  id="year_of_study"
                  value={values.year_of_study}
                  onChange={(e) => updateField('year_of_study', e.target.value)}
                  className={inputClass('year_of_study')}
                  required
                >
                  <option value="1">Year 1</option>
                  <option value="2">Year 2</option>
                  <option value="3">Year 3</option>
                  <option value="4">Year 4</option>
                </select>
                {fieldErrors.year_of_study ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.year_of_study}</p>
                ) : null}
              </div>
            </div>

            <div>
              <label htmlFor="full_name" className="block text-xs font-medium text-slate-700">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="full_name"
                type="text"
                value={values.full_name}
                onChange={(e) => updateField('full_name', e.target.value)}
                placeholder="e.g. Rohan Verma"
                className={inputClass('full_name')}
                autoComplete="name"
                required
              />
              {fieldErrors.full_name ? (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.full_name}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-700">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="email"
                type="email"
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="student@campus.edu"
                className={inputClass('email')}
                autoComplete="email"
                required
              />
              {fieldErrors.email ? (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs font-medium text-slate-700">
                Phone Number <span className="text-red-600">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+1 415 555 0138"
                className={`${inputClass('phone')} font-mono`}
                autoComplete="tel"
                required
              />
              {fieldErrors.phone ? (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.phone}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="department" className="block text-xs font-medium text-slate-700">
                  Department <span className="text-red-600">*</span>
                </label>
                <input
                  id="department"
                  list="campus-departments-list"
                  type="text"
                  value={values.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  placeholder="Select or enter department"
                  className={inputClass('department')}
                  required
                />
                <datalist id="campus-departments-list">
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept} />
                  ))}
                </datalist>
                {fieldErrors.department ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.department}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="gpa" className="block text-xs font-medium text-slate-700">
                  GPA (0–4)
                </label>
                <input
                  id="gpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  value={values.gpa}
                  onChange={(e) => updateField('gpa', e.target.value)}
                  placeholder="3.75"
                  className={`${inputClass('gpa')} font-mono tabular-nums`}
                />
                {fieldErrors.gpa ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.gpa}</p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[40px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:opacity-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-blue-800 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>
                {submitting
                  ? 'Saving…'
                  : mode === 'create'
                    ? 'Save Student'
                    : 'Update Student'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
