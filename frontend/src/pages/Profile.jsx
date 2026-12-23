import { useState } from 'react';
import { User, Mail, Building2, Hash, Phone, Save, ShieldCheck } from 'lucide-react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import { getInitials } from '../utils/format';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    studentId: user?.studentId || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout title="My Profile" subtitle="Manage your personal information and account details.">
      <div className="max-w-3xl space-y-6">
        <div className="card p-6 flex flex-wrap items-center gap-5">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-lavender-600 to-purple-400 text-white font-extrabold text-xl flex items-center justify-center shadow-soft">
            {getInitials(user?.name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-ink truncate">{user?.name}</h2>
              <StatusBadge status={user?.role} />
            </div>
            <p className="mt-1 text-sm text-ink-muted flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-lavender-500" /> {user?.email}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-lavender-50 border border-lavender-100 px-3 py-2 text-xs font-semibold text-lavender-700">
            <ShieldCheck className="h-4 w-4" /> JWT Protected
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-5">
          <h3 className="text-base font-extrabold text-ink">Personal Information</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Full Name</label>
              <div className="relative">
                <User className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input name="name" value={form.name} onChange={handleChange} required className="input-field pl-10" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Department</label>
              <div className="relative">
                <Building2 className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input name="department" value={form.department} onChange={handleChange} className="input-field pl-10" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Student / Staff ID</label>
              <div className="relative">
                <Hash className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input name="studentId" value={form.studentId} onChange={handleChange} className="input-field pl-10" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input name="phone" value={form.phone} onChange={handleChange} className="input-field pl-10" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">Bio</label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={handleChange}
              rows={3}
              maxLength={400}
              placeholder="A brief introduction..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
