import { Bot, CheckCircle2, Clock3, Route, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import AppShell from "../components/AppShell";
import StatusBadge, { formatLabel } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

function normalizedStatus(status) {
  if (status === "pending_user") return "needs_information";
  if (["new", "classified", "assigned"].includes(status)) return "pending";
  return status;
}

function TicketDetailsPage() {
  const { ticketId } = useParams();
  const location = useLocation();
  const { profile } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    const loadTicket = async () => {
      try {
        const result = await apiRequest(`/tickets/${ticketId}`);
        if (active) setTicket(result);
      } catch (error) {
        if (active) setErrorMessage(error.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadTicket();
    return () => { active = false; };
  }, [ticketId]);

  const staff = ["instructor", "department_staff", "hod", "admin"].includes(profile?.role);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl">
        <Link to="/tickets" className="text-sm font-semibold text-blue-600 hover:text-blue-800">← Back to query queue</Link>

        {location.state?.ticketCreated && (
          <p className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            <CheckCircle2 size={17} /> Query submitted successfully with initial status Pending.
          </p>
        )}

        {loading && <p className="mt-6 rounded-xl bg-white p-8 text-center text-sm text-slate-500">Loading query...</p>}
        {errorMessage && <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{errorMessage}</p>}

        {ticket && (
          <>
            <section className="mt-5 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <p className="text-sm font-bold text-blue-600">Query {ticket.ticket_number}</p>
                <h2 className="mt-2 text-2xl font-bold text-slate-950">{ticket.subject}</h2>
                <p className="mt-2 text-xs text-slate-500">Submitted {new Date(ticket.created_at).toLocaleString()} · Source {formatLabel(ticket.source)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{formatLabel(ticket.priority)} priority</span>
                <StatusBadge status={normalizedStatus(ticket.status)} />
              </div>
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
              <div className="space-y-6">
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-900">Student query</h3>
                    <span className="text-xs text-slate-400">Requester: {ticket.requester_name}</span>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{ticket.description}</p>
                  <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">University email: {ticket.requester_email}</div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Bot size={18} className="text-violet-600" />
                    <h3 className="font-bold text-slate-900">AI classification and draft review</h3>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Category</p><p className="mt-2 text-sm font-bold">{formatLabel(ticket.ai_category || ticket.category, "Awaiting classification")}</p></div>
                    <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Confidence</p><p className="mt-2 text-sm font-bold">{ticket.ai_confidence == null ? "Pending" : `${Math.round(ticket.ai_confidence * (ticket.ai_confidence <= 1 ? 100 : 1))}%`}</p></div>
                    <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Processing</p><p className="mt-2 text-sm font-bold">{formatLabel(ticket.classification_status)}</p></div>
                  </div>

                  <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-violet-700">AI summary</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{ticket.ai_summary || "Gemini/LangChain classification and draft generation will populate this area on Day 4."}</p>
                  </div>

                  {staff && (
                    <div className="mt-5 rounded-xl border border-slate-200 p-4">
                      <p className="text-sm font-bold text-slate-900">Human approval control</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">The SDD requires staff review before any AI-generated response can be sent through Gmail.</p>
                      <textarea disabled value="AI draft will appear here after Day 4 classification." readOnly className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500" rows={5} />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button disabled className="rounded-lg bg-slate-200 px-4 py-2 text-xs font-bold text-slate-500">Approve reply</button>
                        <button disabled className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-400">Request information</button>
                        <button disabled className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-400">Reassign</button>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              <aside className="space-y-4">
                <section className="rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 p-5 text-white shadow-sm">
                  <div className="flex items-center gap-2"><Route size={18} /><p className="font-bold">Routing status</p></div>
                  <p className="mt-4 text-xs text-blue-100">Destination</p>
                  <p className="mt-1 text-sm font-bold">{ticket.desk_id ? "Accounts desk assigned" : "Awaiting Day 4 routing"}</p>
                  <p className="mt-4 text-xs text-blue-100">Assigned officer</p>
                  <p className="mt-1 text-sm font-bold">{ticket.assigned_to ? "Officer assigned" : "Not assigned"}</p>
                </section>

                <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex gap-3"><ShieldCheck size={18} className="text-emerald-700" /><div><p className="font-bold text-emerald-900">Human approval</p><p className="mt-1 text-xs leading-5 text-emerald-800">AI cannot send an official response without authorized staff approval.</p></div></div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-2"><Clock3 size={17} className="text-slate-500" /><p className="font-bold text-slate-900">Query timeline</p></div>
                  <div className="mt-4 space-y-4 text-xs text-slate-500">
                    <div><p className="font-semibold text-slate-700">Submitted</p><p className="mt-1">{new Date(ticket.created_at).toLocaleString()}</p></div>
                    <div><p className="font-semibold text-slate-700">Classification</p><p className="mt-1">{formatLabel(ticket.classification_status)}</p></div>
                    <div><p className="font-semibold text-slate-700">Current status</p><p className="mt-1">{formatLabel(normalizedStatus(ticket.status))}</p></div>
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default TicketDetailsPage;
