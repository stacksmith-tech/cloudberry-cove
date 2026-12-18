import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

function CloudPupEmblem() {
  return (
    <div
      className="relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-[#E5F4FF] via-[#FFF6F9] to-[#FFE8F1] shadow-[0_10px_24px_rgba(214,90,138,0.18)]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 80 80"
        className="h-16 w-16 drop-shadow-[0_3px_6px_rgba(154,102,128,0.16)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Fluffy floppy cloud ears */}
        <ellipse cx="19" cy="43" rx="11" ry="15" transform="rotate(14 19 43)" fill="#FFFFFF" />
        <ellipse cx="61" cy="43" rx="11" ry="15" transform="rotate(-14 61 43)" fill="#FFFFFF" />
        <ellipse cx="20" cy="44" rx="6" ry="9" transform="rotate(14 20 44)" fill="#FFE3EE" />
        <ellipse cx="60" cy="44" rx="6" ry="9" transform="rotate(-14 60 44)" fill="#FFE3EE" />

        {/* Cloud-fluff head tuft */}
        <circle cx="33" cy="23" r="9" fill="#FFFFFF" />
        <circle cx="46" cy="22" r="10" fill="#FFFFFF" />
        <circle cx="40" cy="19" r="8" fill="#FFFFFF" />

        {/* Round cloud-pup face */}
        <ellipse cx="40" cy="44" rx="22" ry="19" fill="#FFFFFF" />

        {/* Tiny pink beret / cloudberry crown accent */}
        <ellipse cx="47" cy="22" rx="8" ry="4.5" transform="rotate(12 47 22)" fill="#F39BB9" />
        <circle cx="49" cy="17.5" r="2.2" fill="#D65A8A" />

        {/* Sweet berry eyes */}
        <circle cx="32" cy="43" r="3" fill="#4A3846" />
        <circle cx="48" cy="43" r="3" fill="#4A3846" />
        <circle cx="33" cy="41.8" r="1.1" fill="#FFFFFF" />
        <circle cx="49" cy="41.8" r="1.1" fill="#FFFFFF" />

        {/* Rosy cheeks */}
        <ellipse cx="25.5" cy="48.5" rx="4" ry="2.4" fill="#FFB8D0" opacity="0.78" />
        <ellipse cx="54.5" cy="48.5" rx="4" ry="2.4" fill="#FFB8D0" opacity="0.78" />

        {/* Little nose & smile */}
        <ellipse cx="40" cy="47.2" rx="2.4" ry="1.7" fill="#D65A8A" />
        <path
          d="M36.8 50.4C37.9 52.1 39.2 52.2 40 50.8C40.8 52.2 42.1 52.1 43.2 50.4"
          stroke="#6A4D5E"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#FFF4D2] text-[#E6A732] shadow-xs">
        <Sparkles className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

export function LoginScreen() {
  const signIn = useGameStore((s) => s.signIn);
  const authError = useGameStore((s) => s.authError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = localError ?? authError;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('Please enter both your email and password.');
      return;
    }

    setLocalError(null);
    setSubmitting(true);
    try {
      await signIn(trimmedEmail, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#D9EEFF] via-[#FFF3F7] to-[#FFFDF9]">
      {/* Soft decorative pastel clouds */}
      <div
        className="pointer-events-none absolute -top-16 -left-14 h-56 w-56 rounded-full bg-white/65 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-24 -right-16 h-60 w-60 rounded-full bg-[#FFE4EF]/70 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#E3F6EE]/65 blur-2xl"
        aria-hidden="true"
      />

      <div
        className="cozy-scroll relative z-10 flex w-full flex-1 flex-col items-center justify-center"
        style={{
          paddingTop: 'calc(var(--safe-top) + 20px)',
          paddingBottom: 'calc(var(--safe-bottom) + 20px)',
          paddingLeft: 'calc(var(--safe-left) + 20px)',
          paddingRight: 'calc(var(--safe-right) + 20px)',
        }}
      >
        <section
          aria-label="Sign in to Cloudberry Cove"
          className="animate-pop-in w-full max-w-[350px] rounded-[24px] border-2 border-white/95 bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] p-6 shadow-[0_16px_38px_rgba(154,102,128,0.16),0_2px_8px_rgba(154,102,128,0.08)]"
        >
          {/* Emblem & Title */}
          <div className="flex flex-col items-center text-center">
            <CloudPupEmblem />
            <h1 className="font-display mt-3.5 text-[24px] leading-tight font-bold text-[#4A3846]">
              Cloudberry Cove
            </h1>
            <p className="mt-1 text-xs font-semibold text-[#7E6978]">
              Sign in to visit your cozy pocket island
            </p>
          </div>

          {/* Inline Error Banner */}
          {displayError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl border border-[#F6C8D6] bg-[#FFF0F4] px-3.5 py-2.5 text-xs font-semibold text-[#B43B5E]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="leading-snug">{displayError}</span>
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5" noValidate>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-email"
                className="pl-1 text-xs font-bold text-[#6E5968]"
              >
                Email
              </label>
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#B592A4]" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  disabled={submitting}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full select-text rounded-2xl border border-[#F0DCE5] bg-white py-2.5 pr-3.5 pl-10 text-sm font-semibold text-[#4A3846] placeholder-[#BFAAB7] shadow-2xs outline-none transition focus:border-[#D65A8A] focus:ring-2 focus:ring-[#D65A8A]/20 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-password"
                className="pl-1 text-xs font-bold text-[#6E5968]"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#B592A4]" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Enter your password"
                  className="w-full select-text rounded-2xl border border-[#F0DCE5] bg-white py-2.5 pr-10 pl-10 text-sm font-semibold text-[#4A3846] placeholder-[#BFAAB7] shadow-2xs outline-none transition focus:border-[#D65A8A] focus:ring-2 focus:ring-[#D65A8A]/20 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={submitting}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 flex h-7 w-7 items-center justify-center rounded-full text-[#9E7D8F] transition hover:bg-[#FFF0F5] hover:text-[#D65A8A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="font-display mt-1.5 flex w-full items-center justify-center gap-2 rounded-full bg-[#D65A8A] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(214,90,138,0.34)] transition hover:bg-[#C64D7C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          {/* Friendly Persistence Note */}
          <div className="mt-5 rounded-2xl bg-[#FFF0F5]/80 px-3.5 py-2.5 text-center text-[11px] leading-relaxed font-semibold text-[#7E6676]">
            Your session stays signed in on your phone so your island is always one tap away.
          </div>
        </section>
      </div>
    </main>
  );
}
