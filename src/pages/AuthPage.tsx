import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck, UserCheck, Lock, Mail, User } from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/Toast.tsx';
import type { AppRoute } from './HomePage.tsx';

export function AuthPage({
  onNavigate,
}: {
  onNavigate: (route: AppRoute) => void;
}) {
  const { login, register } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const authenticated =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(name.trim(), email.trim(), password);

      showToast(
        authenticated.role === 'ADMIN'
          ? `Welcome back, ${authenticated.name}. Opening Admin Dashboard.`
          : `Welcome, ${authenticated.name}. Opening User Dashboard.`,
        'success'
      );
      onNavigate(authenticated.role === 'ADMIN' ? 'admin-dashboard' : 'user-dashboard');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (role: 'admin' | 'user') => {
    setMode('login');
    setFormError(null);
    if (role === 'admin') {
      setEmail('admin@smartcampus.edu');
      setPassword('Admin@123');
    } else {
      setEmail('student@smartcampus.edu');
      setPassword('Student@123');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] lg:grid lg:grid-cols-12">
      {/* Left Institutional Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0F172A] p-10 text-white">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <div className="mt-14">
            <p className="text-xs font-semibold text-blue-400">Role-Based Access Portal</p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-balance">
              Smart Campus AI – College Assistant
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Sign in to access directories, interactive campus navigation, and the multilingual Tamil/English AI assistant. Administrative write operations are verified strictly on the server.
            </p>
          </div>
        </div>

        <div className="space-y-4 border-t border-white/10 pt-6 text-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
            <div>
              <p className="font-semibold text-white">Administrator Portal</p>
              <p className="text-xs text-slate-300">
                Full CRUD management for staff, alumni, departments, map markers, announcements, and chatbot knowledge.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            <div>
              <p className="font-semibold text-white">Student &amp; User Portal</p>
              <p className="text-xs text-slate-300">
                View, search, and filter all college information safely with read-only permissions.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex min-h-screen flex-col items-center justify-center px-5 py-10 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <BrandMark compact />
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setFormError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setFormError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create User Account
              </button>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Sign in to your account' : 'Register as a Student / User'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === 'login'
                  ? 'You will be directed to your Admin or User Dashboard based on your verified role.'
                  : 'New accounts are assigned the read-only USER role automatically.'}
              </p>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Priya Ramanathan"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@smartcampus.edu"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={mode === 'register' ? 6 : 4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition-colors"
              >
                {submitting
                  ? 'Verifying…'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </button>
            </form>

            {/* Quick-fill reviewer helper */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="text-xs font-medium text-slate-500">
                Sample accounts for testing role-based dashboards
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => quickFill('admin')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-blue-300 hover:bg-blue-50 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-900">Admin Demo</p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    admin@smartcampus.edu
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('user')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-blue-300 hover:bg-blue-50 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-900">User Demo</p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    student@smartcampus.edu
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
