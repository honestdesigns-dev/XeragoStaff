import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import xeragoLogo from '../../assets/Xerago_logo.svg';

export const LoginScreen: React.FC = () => {
  const { login } = useHRMS();
  const [email, setEmail] = useState('ananya@xerago.com');
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(email);
    if (!res.ok) setError(res.error || 'Unable to sign in');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FA] p-4">
      <div className="w-full max-w-[420px] rounded-lg border border-[#DDE3EA] bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <img src={xeragoLogo} alt="Xerago" className="h-11 w-auto object-contain" />
          <h1 className="mt-4 text-2xl font-semibold text-[#1F1F1F]">Employee Portal</h1>
          <p className="mt-1 text-sm text-[#5B6780]">Sign in to Xerago StaffSync</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wide text-[#1F1F1F]">
              Work Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              className="mt-1.5 w-full rounded-md border border-[#8A94A6] px-3 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wide text-[#1F1F1F]">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#8A94A6] px-3 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-xerago-primary flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-bold"
          >
            Log In <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-[#5B6780]">
          <ShieldCheck className="h-4 w-4 text-[#0E811C]" /> Single Sign-On • Employee Self-Service
        </p>
      </div>
    </div>
  );
};
