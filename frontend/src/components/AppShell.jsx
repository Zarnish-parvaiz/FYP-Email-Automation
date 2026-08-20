import {
  Bell,
  Bot,
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const roleNames = {
  student: "Student Portal",
  instructor: "Instructor Portal",
  department_staff: "Department Staff Portal",
  hod: "HOD Portal",
  admin: "Admin Console",
};

function navClass({ isActive }) {
  return `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
    isActive
      ? "bg-blue-600 text-white shadow-sm"
      : "text-slate-300 hover:bg-white/10 hover:text-white"
  }`;
}

function AppShell({ children }) {
  const { profile, signOut } = useAuth();
  const dashboardPath = profile?.role
    ? `/dashboard/${profile.role}`
    : "/dashboard";

  const student = profile?.role === "student";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#08172d] text-white lg:flex">
        <Link to={dashboardPath} className="border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/40">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide">SmartQuery</p>
              <p className="text-[11px] text-slate-400">University Communication Hub</p>
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 px-3 py-5">
          <NavLink to={dashboardPath} className={navClass}>
            <LayoutDashboard size={17} /> Dashboard
          </NavLink>

          {student && (
            <NavLink to="/submit-query" className={navClass}>
              <Send size={17} /> Submit query
            </NavLink>
          )}

          <NavLink to="/tickets" className={navClass}>
            <FileText size={17} /> {student ? "Query history" : "Query queue"}
          </NavLink>

          {student && (
            <NavLink to="/assistant" className={navClass}>
              <Bot size={17} /> AI guidance assistant
            </NavLink>
          )}

          <div className="mt-6 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Prototype modules
          </div>
          <div className="mt-2 space-y-1 px-1 text-sm text-slate-500">
            <p className="flex items-center gap-2 rounded-lg px-2 py-2">
              <Bell size={15} /> Notifications
            </p>
            <p className="flex items-center gap-2 rounded-lg px-2 py-2">
              <CircleHelp size={15} /> Help & support
            </p>
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="truncate text-sm font-semibold">
              {profile?.full_name || profile?.email || "SmartQuery user"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {roleNames[profile?.role] || profile?.role}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <Link to={dashboardPath} className="flex items-center gap-2 lg:hidden">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">
                <ShieldCheck size={18} />
              </div>
              <span className="font-bold">SmartQuery</span>
            </Link>

            <div className="ml-auto hidden w-full max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search size={16} className="text-slate-400" />
              <span className="text-sm text-slate-400">Search queries or tracking ID...</span>
            </div>

            <button
              type="button"
              className="ml-auto grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 md:ml-0"
              aria-label="Notifications"
            >
              <Bell size={17} />
            </button>

            <div className="hidden items-center gap-3 sm:flex">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {(profile?.full_name || profile?.email || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="max-w-44">
                <p className="truncate text-sm font-semibold">
                  {profile?.full_name || profile?.email}
                </p>
                <p className="text-xs text-slate-500">{roleNames[profile?.role]}</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
            <NavLink to={dashboardPath} className="whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold">
              Dashboard
            </NavLink>
            {student && (
              <NavLink to="/submit-query" className="whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold">
                Submit query
              </NavLink>
            )}
            <NavLink to="/tickets" className="whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold">
              Queries
            </NavLink>
            {student && (
              <NavLink to="/assistant" className="whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold">
                AI assistant
              </NavLink>
            )}
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>SmartQuery · CS619 Final Year Project</span>
            <span className="flex items-center gap-1">Secure role-based access <ChevronRight size={12} /></span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default AppShell;
