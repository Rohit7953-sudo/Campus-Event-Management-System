import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  TicketCheck,
  Bell,
  User,
  LogOut,
  ShieldCheck,
  ClipboardList,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

export default function Layout({ children, title, subtitle }) {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [];
  if (user?.role === 'student') {
    navItems.push({ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard });
    navItems.push({ to: '/events', label: 'Browse Events', icon: CalendarDays });
    navItems.push({ to: '/my-registrations', label: 'My Registrations', icon: TicketCheck });
    navItems.push({ to: '/notifications', label: 'Notifications', icon: Bell });
    navItems.push({ to: '/profile', label: 'Profile', icon: User });
  } else if (user?.role === 'organizer') {
    navItems.push({ to: '/organizer', label: 'Organizer Hub', icon: ClipboardList });
    navItems.push({ to: '/events', label: 'Browse Events', icon: CalendarDays });
    navItems.push({ to: '/notifications', label: 'Notifications', icon: Bell });
    navItems.push({ to: '/profile', label: 'Profile', icon: User });
  } else if (user?.role === 'admin') {
    navItems.push({ to: '/admin', label: 'Admin Console', icon: ShieldCheck });
    navItems.push({ to: '/organizer', label: 'Event Manager', icon: ClipboardList });
    navItems.push({ to: '/events', label: 'Browse Events', icon: CalendarDays });
    navItems.push({ to: '/notifications', label: 'Notifications', icon: Bell });
    navItems.push({ to: '/profile', label: 'Profile', icon: User });
  } else {
    navItems.push({ to: '/events', label: 'Browse Events', icon: CalendarDays });
  }

  const roleHeading =
    user?.role === 'admin'
      ? 'Admin Console'
      : user?.role === 'organizer'
        ? 'Organizer Portal'
        : user?.role === 'student'
          ? 'Student Dashboard'
          : 'Campus Events';

  return (
    <div className="min-h-screen flex bg-[#F6F4FB]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/30 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#ECE6FA] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 h-[72px] border-b border-lavender-100">
          <Link to={isAuthenticated ? '/' : '/events'} className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-lavender-600 to-lavender-400 text-white flex items-center justify-center shadow-soft">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-ink leading-tight tracking-tight">CampusEvent</p>
              <p className="text-[11px] font-medium text-lavender-600">Event System</p>
            </div>
          </Link>
          <button
            className="lg:hidden rounded-lg p-1.5 text-ink-subtle hover:bg-lavender-50"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-lavender-100 text-lavender-700 shadow-xs'
                    : 'text-ink-muted hover:bg-lavender-50 hover:text-lavender-700'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom user section */}
        <div className="border-t border-lavender-100 p-4">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-lavender-600 to-purple-400 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {getInitials(user?.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink truncate">{user?.name}</p>
                <p className="text-[11px] font-medium text-lavender-600 capitalize">{user?.role}</p>
              </div>
              <button
                onClick={handleLogout}
                title="Log out"
                className="rounded-lg p-2 text-ink-subtle hover:bg-rose-50 hover:text-rose-600 transition-colors"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Link to="/login" className="btn-primary w-full !py-2 !text-xs">
                Sign In
              </Link>
              <Link to="/register" className="btn-secondary w-full !py-2 !text-xs">
                Student Sign Up
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-[72px] bg-white/85 backdrop-blur-md border-b border-[#ECE6FA] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden rounded-xl p-2 border border-lavender-200 bg-white text-ink-muted hover:text-lavender-700"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-ink truncate tracking-tight">
                {title || roleHeading}
              </h1>
              <p className="text-xs text-ink-muted truncate">
                {subtitle ||
                  (isAuthenticated
                    ? `Welcome back, ${user.name}! Manage your events and activities.`
                    : 'Discover upcoming workshops, cultural fests, and campus activities.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <>
                <Link
                  to="/notifications"
                  className="relative rounded-xl border border-lavender-200 bg-white p-2.5 text-ink-muted hover:bg-lavender-50 hover:text-lavender-700 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-lavender-600 ring-2 ring-white" />
                </Link>
                <Link
                  to="/profile"
                  className="hidden sm:flex items-center gap-2 rounded-full border border-lavender-200 bg-lavender-50/70 pl-1.5 pr-3.5 py-1 hover:border-lavender-300 transition-colors"
                >
                  <span className="h-7 w-7 rounded-full bg-gradient-to-br from-lavender-600 to-lavender-400 text-white text-[11px] font-bold flex items-center justify-center">
                    {getInitials(user?.name)}
                  </span>
                  <span className="text-xs font-semibold text-ink capitalize">{user?.role}</span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary !py-2 !px-3.5 !text-xs">
                  Log In
                </Link>
                <Link to="/register" className="btn-primary !py-2 !px-3.5 !text-xs">
                  Register
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
