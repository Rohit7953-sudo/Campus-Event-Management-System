import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, User, Mail, Lock, Building2, Hash, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: '',
    studentId: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        department: form.department.trim(),
        studentId: form.studentId.trim(),
      });
      showToast(`Account created! Welcome, ${user.name}.`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F4FB] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl rounded-[28px] border border-[#ECE6FA] bg-white p-8 sm:p-10 shadow-card">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-lavender-600 to-lavender-400 text-white flex items-center justify-center shadow-soft">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-ink tracking-tight">Student Registration</h1>
            <p className="text-xs text-ink-muted">Join CampusEvent to register for upcoming college events</p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">Full Name *</label>
            <div className="relative">
              <User className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                minLength={2}
                placeholder="e.g., Aarav Sharma"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">College Email *</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="aarav@campus.edu"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Department</label>
              <div className="relative">
                <Building2 className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Computer Science"
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Student ID / Roll No.</label>
              <div className="relative">
                <Hash className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  name="studentId"
                  value={form.studentId}
                  onChange={handleChange}
                  placeholder="CS2026001"
                  className="input-field pl-10"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Password *</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  placeholder="Min. 6 characters"
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Confirm Password *</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                  minLength={6}
                  placeholder="Repeat password"
                  className="input-field pl-10"
                />
              </div>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3 mt-2">
            {submitting ? 'Creating Account...' : 'Create Student Account'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-lavender-700 hover:text-lavender-800">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
