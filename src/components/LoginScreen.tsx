import React, {useState} from 'react';
import {Bus, Eye, EyeOff, Lock, User, Wifi, WifiOff} from 'lucide-react';
import {PWAInstallButton} from './PWAInstallButton';

interface LoginScreenProps {
  isOnline: boolean;
  onLogin: (username: string, password: string) => Promise<void>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({isOnline, onLogin}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Enter both username and password.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-[#0A192F] px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#64FFDA]/40 bg-[#112240] shadow-lg">
            <Bus className="h-8 w-8 text-[#64FFDA]" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            A&amp;B LINER INC.
          </h1>
          <p className="mt-1 text-sm font-semibold tracking-wide text-[#EF5350]">
            Bus Maintenance &amp; Shop Log
          </p>

          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#233554] bg-[#112240] px-3 py-1 text-xs font-medium">
            {isOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-[#64FFDA]" />
                <span className="text-[#64FFDA]">Online — Ready to Sync</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-amber-300">Offline Mode — Local Auth Available</span>
              </>
            )}
          </div>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-[#233554] bg-[#112240] p-6 shadow-2xl">
          <h2 className="font-display text-lg font-bold text-white">Staff Sign In</h2>
          <p className="mt-1 text-xs text-[#8892B0]">
            Sign in with your shop account. Works both online and offline.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-[#CCD6F6]"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a4a]" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="min-h-[48px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] py-2.5 pl-10 pr-4 text-base font-semibold text-[#1a1a1a] placeholder:font-normal placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-[#CCD6F6]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a4a]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="min-h-[48px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] py-2.5 pl-10 pr-12 text-base font-semibold text-[#1a1a1a] placeholder:font-normal placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-[#4a4a4a] hover:text-[#1a1a1a]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#EF5350]/50 bg-[#EF5350]/15 px-3.5 py-2.5 text-sm font-medium text-[#FF8A80]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[50px] w-full rounded-xl bg-[#64FFDA] px-4 py-3 text-base font-bold text-[#0A192F] shadow-lg transition hover:bg-[#52e8c4] active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? 'Signing In...' : 'Sign In to Shop'}
            </button>
          </form>

          <div className="mt-5 border-t border-[#233554] pt-4">
            <PWAInstallButton variant="full" />
          </div>
        </div>
      </div>
    </div>
  );
};
