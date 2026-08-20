import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function UnauthorizedPage() {
  const { profile, signOut } = useAuth();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <section className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-2xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-red-600">
          Access denied
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          You cannot access this page
        </h1>

        <p className="mt-4 text-slate-600">
          Your current SmartQuery role is{" "}
          <strong>{profile?.role || "unknown"}</strong>.
        </p>

        <div className="mt-7 flex justify-center gap-3">
          <Link
            to="/dashboard"
            className="rounded-lg bg-cyan-600 px-5 py-2 font-semibold text-white hover:bg-cyan-700"
          >
            My dashboard
          </Link>

          <button
            type="button"
            onClick={signOut}
            className="rounded-lg bg-slate-200 px-5 py-2 font-semibold text-slate-800 hover:bg-slate-300"
          >
            Sign out
          </button>
        </div>
      </section>
    </main>
  );
}

export default UnauthorizedPage;