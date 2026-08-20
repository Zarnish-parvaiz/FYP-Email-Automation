import { RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";
import StatusBadge, { formatLabel } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

const statusOptions = [
  "pending",
  "in_progress",
  "needs_information",
  "resolved",
  "escalated",
  "closed",
];

function MyTicketsPage() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    let active = true;

    const loadTickets = async () => {
      setLoading(true);
      setErrorMessage("");
      try {
        const result = await apiRequest("/tickets");
        if (active) setTickets(result);
      } catch (error) {
        if (active) setErrorMessage(error.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTickets();
    return () => {
      active = false;
    };
  }, [reloadNumber]);

  const visibleTickets = useMemo(() => {
    const search = searchText.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const normalizedStatus = ticket.status === "pending_user"
        ? "needs_information"
        : ["new", "classified", "assigned"].includes(ticket.status)
          ? "pending"
          : ticket.status;
      const matchesStatus = statusFilter === "all" || normalizedStatus === statusFilter;
      const matchesSearch = !search
        || ticket.ticket_number.toLowerCase().includes(search)
        || ticket.subject.toLowerCase().includes(search)
        || (ticket.category || "").toLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  }, [tickets, searchText, statusFilter]);

  const pageTitle = profile?.role === "student"
    ? "Query history"
    : profile?.role === "department_staff"
      ? "Department query queue"
      : profile?.role === "instructor"
        ? "Assigned queries"
        : profile?.role === "hod"
          ? "Department queries"
          : "System query queue";

  return (
    <AppShell>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">SmartQuery workspace</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">{pageTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">
            Records shown here are scoped by your authenticated role and department.
          </p>
        </div>
        {profile?.role === "student" && (
          <Link to="/submit-query" className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700">
            + Submit new query
          </Link>
        )}
      </section>

      <section className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <Search size={16} className="text-slate-400" />
          <input
            type="search"
            placeholder="Search tracking ID, subject or category"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
        >
          <option value="all">All statuses</option>
          {statusOptions.map((value) => (
            <option key={value} value={value}>{formatLabel(value)}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setReloadNumber((number) => number + 1)}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </section>

      <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-sm font-bold text-slate-900">Available queries</p>
          <p className="mt-1 text-xs text-slate-500">{visibleTickets.length} record(s) in the current view</p>
        </div>

        {loading && <p className="p-10 text-center text-sm text-slate-500">Loading queries...</p>}
        {errorMessage && <p className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</p>}

        {!loading && !errorMessage && visibleTickets.length === 0 && (
          <div className="p-12 text-center">
            <p className="font-bold text-slate-800">No queries found</p>
            <p className="mt-2 text-sm text-slate-500">New records will appear here when they are available to your role.</p>
          </div>
        )}

        {!loading && visibleTickets.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Tracking ID</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTickets.map((ticket) => {
                  const displayStatus = ticket.status === "pending_user"
                    ? "needs_information"
                    : ["new", "classified", "assigned"].includes(ticket.status)
                      ? "pending"
                      : ticket.status;

                  return (
                    <tr key={ticket.id} className="hover:bg-blue-50/40">
                      <td className="px-5 py-4">
                        <Link to={`/tickets/${ticket.id}`} className="font-bold text-blue-600 hover:text-blue-800">
                          {ticket.ticket_number}
                        </Link>
                      </td>
                      <td className="max-w-xs px-5 py-4 font-semibold text-slate-800">{ticket.subject}</td>
                      <td className="px-5 py-4 text-slate-500">{formatLabel(ticket.category || ticket.ai_category, "Awaiting classification")}</td>
                      <td className="px-5 py-4 text-slate-600">{formatLabel(ticket.priority)}</td>
                      <td className="px-5 py-4"><StatusBadge status={displayStatus} /></td>
                      <td className="px-5 py-4 text-slate-500">{new Date(ticket.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}

export default MyTicketsPage;
