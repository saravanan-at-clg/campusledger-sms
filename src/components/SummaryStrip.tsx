import type { StudentSummary } from '../lib/validation.ts';

interface SummaryStripProps {
  summary: StudentSummary | null;
  loading: boolean;
}

export function SummaryStrip({ summary, loading }: SummaryStripProps) {
  const items = [
    {
      label: 'Total Students',
      value: summary ? String(summary.total_students) : '0',
      detail: summary && summary.total_students === 1 ? 'Active enrollment' : 'Active enrollments',
    },
    {
      label: 'Total Departments',
      value: summary ? String(summary.total_departments) : '0',
      detail: 'Academic disciplines',
    },
    {
      label: 'Average GPA',
      value:
        summary && summary.average_gpa !== null ? summary.average_gpa.toFixed(2) : '—',
      detail: '4.00 cumulative scale',
    },
    {
      label: 'Honor Roll',
      value: summary ? String(summary.honor_roll_count) : '0',
      detail: 'Students at 3.50 GPA or above',
    },
  ];

  return (
    <section
      aria-label="Enrollment summary metrics"
      className="grid grid-cols-2 border-y border-slate-200 bg-white lg:grid-cols-4"
    >
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={[
            'px-5 py-5 sm:px-6',
            idx % 2 === 1 ? 'border-l border-slate-200' : '',
            idx >= 2 ? 'border-t border-slate-200 lg:border-t-0' : '',
            idx === 2 ? 'lg:border-l lg:border-slate-200' : '',
          ].join(' ')}
        >
          <p className="text-xs font-medium text-slate-500">{item.label}</p>
          {loading ? (
            <div className="mt-2 h-8 w-20 animate-pulse rounded bg-slate-100" />
          ) : (
            <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
              {item.value}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
        </div>
      ))}
    </section>
  );
}
