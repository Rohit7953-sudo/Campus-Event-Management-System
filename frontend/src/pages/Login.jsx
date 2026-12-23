import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, Lock, ArrowRight, Sparkles, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      const fallback =
        user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : '/dashboard';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F4FB] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 overflow-hidden rounded-[28px] border border-[#ECE6FA] bg-white shadow-card">
        {/* Left Lavender Hero Panel */}
        <div className="hero-lavender relative p-8 sm:p-12 text-white flex flex-col justify-between overflow-hidden">
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

          <div className="relative flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight leading-none">CampusEvent</p>
              <p className="text-xs text-lavender-100 mt-0.5">College Event & Registration Hub</p>
            </div>
          </div>

          <div className="relative my-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Discover · Register · Organize
            </span>
            <h1 className="mt-5 text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight">
              Every campus event, effortlessly managed.
            </h1>
            <p className="mt-4 text-sm text-lavender-100 leading-relaxed max-w-md">
              Browse workshops, hackathons, and cultural nights. Track available seats in real time and manage authorized events with role-based security.
            </p>
          </div>

          <div className="relative flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">JWT Secured</span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">Bcrypt Hashing</span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">Role-Based Access</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div>
            <h2 className="text-2xl font-extrabold text-ink tracking-tight">Sign in to your account</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Enter your college email and password to continue.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@campus.edu"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-lavender-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full !py-3 mt-2">
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between text-sm text-ink-muted">
            <span>
              New student?{' '}
              <Link to="/register" className="font-bold text-lavender-700 hover:text-lavender-800">
                Create an account
              </Link>
            </span>
            <Link to="/events" className="text-xs font-semibold text-lavender-600 hover:underline">
              Browse events
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
