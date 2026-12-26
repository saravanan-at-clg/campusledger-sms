import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Building2,
  Download,
  LogOut,
  Menu,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { auth, logOut } from './lib/firebase.ts';
import {
  createStudent,
  deleteStudent,
  extractApiError,
  fetchStudents,
  fetchStudentSummary,
  seedSampleStudents,
  updateStudent,
} from './lib/api.ts';
import type {
  SortDirection,
  SortField,
  Student,
  StudentPayload,
  StudentSummary,
} from './lib/validation.ts';
import { SignInView } from './components/SignInView.tsx';
import { SummaryStrip } from './components/SummaryStrip.tsx';
import { StudentTable } from './components/StudentTable.tsx';
import { DepartmentsView } from './components/DepartmentsView.tsx';
import { StudentFormDrawer } from './components/StudentFormDrawer.tsx';
import { DeleteConfirmModal } from './components/DeleteConfirmModal.tsx';
import { ToastContainer, type ToastItem, type ToastType } from './components/ToastContainer.tsx';

type ActiveView = 'students' | 'departments';

function csvEscape(value: string | number | null): string {
  const str = value === null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('students');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [summary, setSummary] = useState<StudentSummary | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const [pendingDelete, setPendingDelete] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const requestIdRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast],
  );

  // Subscribe to Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setStudents([]);
        setSummary(null);
        setFetchError(null);
      }
    });
    return unsubscribe;
  }, []);

  // Debounce search input before calling backend API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadSummary = useCallback(async () => {
    if (!user) return;
    setLoadingSummary(true);
    try {
      const data = await fetchStudentSummary();
      setSummary(data);
    } catch (error) {
      const apiErr = extractApiError(error);
      pushToast('error', 'Failed to refresh summary', apiErr.message);
    } finally {
      setLoadingSummary(false);
    }
  }, [user, pushToast]);

  const loadStudents = useCallback(async () => {
    if (!user) return;
    const reqId = ++requestIdRef.current;
    setLoadingStudents(true);
    setFetchError(null);
    try {
      const data = await fetchStudents({
        search: debouncedSearch,
        department: departmentFilter,
        year: yearFilter,
        sortBy,
        sortDir,
      });
      if (reqId === requestIdRef.current) {
        setStudents(data);
      }
    } catch (error) {
      if (reqId === requestIdRef.current) {
        const apiErr = extractApiError(error);
        setFetchError(apiErr.message);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoadingStudents(false);
      }
    }
  }, [user, debouncedSearch, departmentFilter, yearFilter, sortBy, sortDir]);

  useEffect(() => {
    if (!user) return;
    void loadStudents();
  }, [user, loadStudents]);

  useEffect(() => {
    if (!user) return;
    void loadSummary();
  }, [user, loadSummary]);

  const existingDepartments = useMemo(() => {
    return summary?.departments.map((d) => d.department) ?? [];
  }, [summary]);

  const hasActiveFilters =
    debouncedSearch.length > 0 || departmentFilter !== 'all' || yearFilter !== 'all';

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'gpa' || field === 'created_at' ? 'desc' : 'asc');
    }
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDepartmentFilter('all');
    setYearFilter('all');
  };

  const handleOpenCreate = () => {
    setDrawerMode('create');
    setEditingStudent(null);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setDrawerMode('edit');
    setEditingStudent(student);
    setDrawerOpen(true);
  };

  const handleFormSubmit = async (payload: StudentPayload, id?: number) => {
    if (id !== undefined) {
      const updated = await updateStudent(id, payload);
      pushToast('success', 'Student updated', `${updated.full_name} (${updated.roll_number})`);
    } else {
      const created = await createStudent(payload);
      pushToast('success', 'Student added', `${created.full_name} (${created.roll_number})`);
    }
    await Promise.all([loadStudents(), loadSummary()]);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteStudent(pendingDelete.id);
      pushToast(
        'success',
        'Student deleted',
        `${pendingDelete.full_name} (${pendingDelete.roll_number})`,
      );
      setPendingDelete(null);
      await Promise.all([loadStudents(), loadSummary()]);
    } catch (error) {
      const apiErr = extractApiError(error);
      pushToast('error', 'Delete failed', apiErr.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const result = await seedSampleStudents();
      pushToast('success', 'Sample records loaded', result.message);
      await Promise.all([loadStudents(), loadSummary()]);
    } catch (error) {
      const apiErr = extractApiError(error);
      pushToast('error', 'Could not load sample records', apiErr.message);
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    if (students.length === 0) {
      pushToast('info', 'Nothing to export', 'Add or match student records first.');
      return;
    }
    const header = [
      'Roll Number',
      'Full Name',
      'Email',
      'Phone',
      'Department',
      'Year of Study',
      'GPA',
      'Created At',
    ];
    const rows = students.map((s) => [
      csvEscape(s.roll_number),
      csvEscape(s.full_name),
      csvEscape(s.email),
      csvEscape(s.phone),
      csvEscape(s.department),
      csvEscape(s.year_of_study),
      csvEscape(s.gpa === null ? '' : s.gpa.toFixed(2)),
      csvEscape(s.created_at),
    ]);
    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campusledger-students-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('success', 'CSV exported', `${students.length} records downloaded.`);
  };

  const handleSignOut = async () => {
    try {
      await logOut();
    } catch {
      pushToast('error', 'Sign-out failed', 'Please try again.');
    }
  };

  const userInitials = useMemo(() => {
    const label = user?.displayName || user?.email || 'U';
    return label
      .split(/\s+|@/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }, [user]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading workspace…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <SignInView onError={(message) => pushToast('error', 'Sign-in error', message)} />
      </>
    );
  }

  const navItems: { id: ActiveView; label: string; icon: typeof Users }[] = [
    { id: 'students', label: 'Students', icon: Users },
    { id: 'departments', label: 'Departments', icon: Building2 },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            CampusLedger
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={[
                  'flex min-h-[40px] w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap',
                  active
                    ? 'bg-blue-50 text-blue-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                ].join(' ')}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 font-display text-xs font-semibold text-slate-700">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-slate-900">
              {user.displayName || 'Administrator'}
            </p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 border-r border-slate-200 bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-30 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Top Bar (Clean Single-Row Contract) */}
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="truncate font-display text-lg font-semibold text-slate-900">
              {activeView === 'students' ? 'Student Directory' : 'Departments'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="hidden min-h-[38px] items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 sm:inline-flex whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-md bg-blue-800 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Student</span>
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <SummaryStrip summary={summary} loading={loadingSummary} />

          {activeView === 'students' ? (
            <section className="space-y-4">
              {/* Search & Filter Toolbar */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1 lg:max-w-md">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by name, roll number, email, or department"
                    aria-label="Search students"
                    className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    aria-label="Filter by department"
                    className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="all">All Departments</option>
                    {existingDepartments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>

                  <div
                    role="group"
                    aria-label="Filter by year of study"
                    className="flex items-center gap-0.5 rounded-md border border-slate-300 bg-slate-100 p-0.5"
                  >
                    {(['all', 1, 2, 3, 4] as const).map((option) => {
                      const active = yearFilter === option;
                      return (
                        <button
                          key={String(option)}
                          type="button"
                          onClick={() => setYearFilter(option)}
                          className={[
                            'min-h-[34px] rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900',
                          ].join(' ')}
                        >
                          {option === 'all' ? 'All' : `Y${option}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <StudentTable
                students={students}
                loading={loadingStudents}
                error={fetchError}
                hasActiveFilters={hasActiveFilters}
                sortBy={sortBy}
                sortDir={sortDir}
                seeding={seeding}
                onSort={handleSort}
                onEdit={handleOpenEdit}
                onDelete={(student) => setPendingDelete(student)}
                onRetry={() => {
                  void loadStudents();
                  void loadSummary();
                }}
                onClearFilters={handleClearFilters}
                onAddStudent={handleOpenCreate}
                onSeedSample={handleSeedSample}
              />
            </section>
          ) : (
            <DepartmentsView
              summary={summary}
              loading={loadingSummary}
              onSelectDepartment={(department) => {
                setDepartmentFilter(department);
                setActiveView('students');
              }}
              onAddStudent={handleOpenCreate}
            />
          )}
        </main>
      </div>

      <StudentFormDrawer
        open={drawerOpen}
        mode={drawerMode}
        initialStudent={editingStudent}
        existingDepartments={existingDepartments}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmModal
        student={pendingDelete}
        deleting={deleting}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
