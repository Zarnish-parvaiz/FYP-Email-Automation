import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Route,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function LoginPage() {
  const { user, profile, loading, signInWithGoogle, authError } = useAuth();

  if (!loading && user && profile?.role) {
    return <Navigate to={`/dashboard/${profile.role}`} replace />;
  }

  return (
    <main className="min-h-screen bg-[#eef4ff] px-4 py-8 sm:px-6 lg:grid lg:place-items-center lg:py-12">
      <section className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-2xl shadow-blue-950/10 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative overflow-hidden bg-[#071a38] p-8 text-white sm:p-12">
          <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-500/20 blur-2xl" />
          <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600">
                <ShieldCheck size={22} />
              </div>
              <div>
                <p className="font-bold">SmartQuery</p>
                <p className="text-xs text-slate-400">University Intelligent Communication Hub</p>
              </div>
            </div>

            <div className="mt-16 max-w-md">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-300">
                Secure university communication
              </p>
              <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
                One secure hub for every university query.
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-6 text-slate-300">
                Submit, classify, route and track student queries through one role-based system with Google authentication.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-4 gap-2 text-center text-[11px] text-slate-300">
              {["Submit", "Classify", "Route", "Resolve"].map((label, index) => (
                <div key={label}>
                  <div className="mx-auto grid h-8 w-8 place-items-center rounded-full border border-blue-400/40 bg-blue-500/20 font-bold text-blue-200">
                    {index + 1}
                  </div>
                  <p className="mt-2">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
              <div className="flex gap-3">
                <CheckCircle2 className="mt-0.5 text-emerald-300" size={18} />
                <div>
                  <p className="text-sm font-semibold">Secure role-based access</p>
                  <p className="mt-1 text-xs leading-5 text-slate-300">
                    Google OAuth verifies identity; FastAPI applies application roles and permissions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-12 lg:p-14">
          <div className="mx-auto max-w-xl">
            <p className="text-sm font-semibold text-blue-600">WELCOME BACK</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">Sign in to SmartQuery</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Use your authorized Google account. SmartQuery does not collect or store your password.
            </p>

            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={loading}
              className="mt-8 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 font-bold text-blue-600">G</span>
                <span>
                  <span className="block text-sm font-bold text-slate-900">Continue with Google</span>
                  <span className="block text-xs text-slate-500">Secure OAuth 2.0 sign-in</span>
                </span>
              </span>
              <ArrowRight size={18} className="text-slate-400" />
            </button>

            {authError && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {authError}
              </p>
            )}

            <div className="mt-8 rounded-2xl bg-blue-50 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <LockKeyhole size={17} className="text-blue-600" /> Secure sign-in process
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  [Mail, "Google verifies identity"],
                  [ShieldCheck, "FastAPI validates role"],
                  [Route, "Role dashboard opens"],
                ].map(([Icon, text]) => (
                  <div key={text} className="rounded-xl bg-white p-3 text-xs text-slate-600 shadow-sm">
                    <Icon size={16} className="mb-2 text-blue-600" />
                    {text}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-xs leading-5 text-slate-500">
              <Sparkles size={17} className="mt-0.5 shrink-0 text-violet-500" />
              AI-generated content remains advisory. Official replies require authorized staff review and approval.
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
