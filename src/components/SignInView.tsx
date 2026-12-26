import { useState } from 'react';
import { BookOpen, Loader2 } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase.ts';

interface SignInViewProps {
  onError: (message: string) => void;
}

export function SignInView({ onError }: SignInViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setSigningIn(true);
    setInlineError(null);
    try {
      await signInWithGoogle();
    } catch (error: unknown) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setSigningIn(false);
        return;
      }
      const message =
        code === 'auth/popup-blocked'
          ? 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.'
          : 'Sign-in could not be completed. Please try again.';
      setInlineError(message);
      onError(message);
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16 lg:py-12">
          <header className="flex items-center justify-between">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              CampusLedger
            </span>
          </header>

          <main className="mx-auto my-12 w-full max-w-md lg:my-0">
            <p className="text-xs font-medium text-slate-500">
              Academic Records · Student Directory
            </p>
            <h1 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Manage student records with clarity.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Maintain enrollment profiles, monitor department GPAs, search across records in real time, and export clean rosters from one organized workspace.
            </p>

            <div className="mt-8 border-t border-slate-200 pt-8">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap"
              >
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.46Z"
                    />
                    <path
                      fill="currentColor"
                      opacity="0.85"
                      d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
                    />
                    <path
                      fill="currentColor"
                      opacity="0.7"
                      d="M6.3 13.75a5.98 5.98 0 0 1 0-3.5V7.61H2.89a10 10 0 0 0 0 8.78l3.41-2.64Z"
                    />
                    <path
                      fill="currentColor"
                      opacity="0.9"
                      d="M12 6.05c1.5 0 2.84.51 3.9 1.52l2.92-2.92A9.97 9.97 0 0 0 12 2a10 10 0 0 0-9.11 5.61l3.41 2.64C7.1 7.84 9.35 6.05 12 6.05Z"
                    />
                  </svg>
                )}
                <span>{signingIn ? 'Signing in…' : 'Continue with Google'}</span>
              </button>

              {inlineError ? (
                <p
                  role="alert"
                  className="mt-3 text-sm text-red-700"
                >
                  {inlineError}
                </p>
              ) : null}

              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Sign in with your Google account to access your private student roster and cloud-synced academic records.
              </p>
            </div>
          </main>

          <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>CampusLedger</span>
            <span aria-hidden="true">·</span>
            <span>Enrollment &amp; GPA Administration</span>
          </footer>
        </div>

        <div className="relative hidden overflow-hidden bg-slate-900 lg:col-span-6 lg:block">
          {!imageFailed ? (
            <img
              src="/src/assets/images/campus_library_hall_1798250519869.jpg"
              alt="Sunlit modern university library atrium with pale oak reading desks"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 p-12 text-center text-white">
              <BookOpen className="h-12 w-12 text-slate-300" aria-hidden="true" />
              <p className="mt-4 font-display text-lg font-medium">CampusLedger</p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-12 text-white">
            <p className="max-w-md font-display text-xl font-medium leading-snug text-balance">
              Structured records for registrars, advisors, and department coordinators.
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs text-slate-200">
              <span>Live Search</span>
              <span aria-hidden="true">·</span>
              <span>Department Summaries</span>
              <span aria-hidden="true">·</span>
              <span>CSV Export</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
