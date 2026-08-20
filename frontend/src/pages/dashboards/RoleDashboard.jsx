import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  Eye,
  Gauge,
  Inbox,
  Layers3,
  Route,
  Send,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../../components/AppShell";
import MetricCard from "../../components/MetricCard";
import StatusBadge, { formatLabel } from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/api";

function normalizeStatus(status) {
  if (status === "pending_user") return "needs_information";
  if (["new", "classified", "assigned"].includes(status)) return "pending";
  return status;
}

function useTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest("/tickets")
      .then((result) => {
        if (active) setTickets(result);
      })
      .catch(() => {
        if (active) setTickets([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { tickets, loading };
}

function QueryTable({ tickets, title = "Recent queries", emptyText = "No queries available yet." }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="mt-1 text-xs text-slate-500">Most recent records available to your role</p>
        </div>
        <Link to="/tickets" className="text-xs font-bold text-blue-600">View all →</Link>
      </div>
      {tickets.length === 0 ? (
        <p className="p-8 text-center text-sm text-slate-500">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.slice(0, 6).map((ticket) => (
                <tr key={ticket.id} className="hover:bg-blue-50/40">
                  <td className="px-5 py-4"><Link to={`/tickets/${ticket.id}`} className="font-bold text-blue-600">{ticket.ticket_number}</Link></td>
                  <td className="max-w-xs px-5 py-4 font-semibold text-slate-800">{ticket.subject}</td>
                  <td className="px-5 py-4 text-slate-500">{formatLabel(ticket.category || ticket.ai_category, "Pending")}</td>
                  <td className="px-5 py-4 text-slate-500">{formatLabel(ticket.priority)}</td>
                  <td className="px-5 py-4"><StatusBadge status={normalizeStatus(ticket.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}


function DepartmentStaffTable({ tickets }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Accounts Department query queue</h3>
          <p className="mt-1 text-xs text-slate-500">
            AI-classified queries routed to your authorized department
          </p>
        </div>
        <Link to="/tickets" className="text-xs font-bold text-blue-600">
          View all →
        </Link>
      </div>

      {tickets.length === 0 ? (
        <p className="p-8 text-center text-sm text-slate-500">
          No routed Accounts queries are available yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">AI classification</th>
                <th className="px-4 py-3">Routing</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {tickets.map((ticket) => {
                const confidence =
                  ticket.ai_confidence == null
                    ? "—"
                    : `${Math.round(
                        Number(ticket.ai_confidence) *
                          (Number(ticket.ai_confidence) <= 1 ? 100 : 1),
                      )}%`;

                return (
                  <tr key={ticket.id} className="align-top hover:bg-blue-50/40">
                    <td className="px-4 py-4">
                      <Link
                        to={`/tickets/${ticket.id}`}
                        className="font-bold text-blue-600"
                      >
                        {ticket.ticket_number}
                      </Link>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-800">
                        {ticket.requester_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {ticket.requester_email}
                      </p>
                    </td>

                    <td className="max-w-[260px] px-4 py-4">
                      <p className="font-semibold text-slate-800">
                        {ticket.subject}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">
                        {ticket.ai_summary || "AI summary pending"}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-700">
                        {formatLabel(
                          ticket.category || ticket.ai_category,
                          "Pending",
                        )}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-violet-600">
                        Confidence {confidence}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-start gap-2">
                        <Route size={15} className="mt-0.5 text-blue-600" />
                        <div>
                          <p className="font-semibold text-slate-700">
                            {ticket.desk_name || "Awaiting desk"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {ticket.queue_name || "Awaiting queue"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Officer: {ticket.assigned_officer_name || "Unassigned"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                        {formatLabel(ticket.priority)}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={normalizeStatus(ticket.status)} />
                      <p className="mt-2 text-[11px] text-slate-400">
                        AI: {formatLabel(ticket.classification_status)}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <Link
                        to={`/tickets/${ticket.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        <Eye size={14} />
                        Open
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ProgressBars({ tickets }) {
  const counts = useMemo(() => {
    const map = {};
    tickets.forEach((ticket) => {
      const key = ticket.category || ticket.ai_category || "Unclassified";
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [tickets]);
  const max = Math.max(1, ...counts.map(([, count]) => count));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Query workload</h3>
          <p className="mt-1 text-xs text-slate-500">Current category distribution</p>
        </div>
        <Gauge size={18} className="text-blue-600" />
      </div>
      <div className="mt-5 space-y-4">
        {counts.length === 0 && <p className="text-sm text-slate-500">Workload data will appear after queries are classified.</p>}
        {counts.map(([label, count]) => (
          <div key={label}>
            <div className="flex justify-between text-xs"><span className="font-semibold text-slate-600">{formatLabel(label)}</span><span className="text-slate-400">{count}</span></div>
            <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.max(12, (count / max) * 100)}%` }} /></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StudentDashboard({ profile, tickets, loading }) {
  const active = tickets.filter((ticket) => !["resolved", "closed"].includes(normalizeStatus(ticket.status))).length;
  const resolved = tickets.filter((ticket) => normalizeStatus(ticket.status) === "resolved").length;
  const needsInfo = tickets.filter((ticket) => normalizeStatus(ticket.status) === "needs_information").length;
  const latest = tickets[0];

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Student portal</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">Welcome back, {profile?.full_name?.split(" ")[0] || "Student"}.</h2>
          <p className="mt-2 text-sm text-slate-500">Track queries, follow progress, and submit a new issue from one secure dashboard.</p>
        </div>
        <Link to="/submit-query" className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"><Send size={16} /> Submit new query</Link>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total queries" value={loading ? "—" : tickets.length} icon={FileText} />
        <MetricCard label="Active" value={loading ? "—" : active} icon={Clock3} />
        <MetricCard label="Needs information" value={loading ? "—" : needsInfo} icon={AlertTriangle} />
        <MetricCard label="Resolved" value={loading ? "—" : resolved} icon={CheckCircle2} />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_360px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div><h3 className="text-sm font-bold text-slate-900">Active query journey</h3><p className="mt-1 text-xs text-slate-500">Submission → classification → routing → staff review → resolution</p></div>
              {latest && <Link to={`/tickets/${latest.id}`} className="text-xs font-bold text-blue-600">Open latest →</Link>}
            </div>
            <div className="mt-6 grid grid-cols-5 gap-2 text-center text-[11px] text-slate-500">
              {["Submitted", "AI classify", "Desk routed", "Staff review", "Resolved"].map((label, index) => (
                <div key={label}>
                  <div className={`mx-auto grid h-8 w-8 place-items-center rounded-full font-bold ${index === 0 ? "bg-emerald-100 text-emerald-700" : index <= 2 ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-400"}`}>{index + 1}</div>
                  <p className="mt-2">{label}</p>
                </div>
              ))}
            </div>
          </section>
          <QueryTable tickets={tickets} title="Recent queries" />
        </div>

        <div className="space-y-6">
          <section className="rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 p-5 text-white shadow-sm">
            <div className="flex items-center gap-2"><Bot size={18} /><p className="font-bold">AI guidance assistant</p></div>
            <p className="mt-3 text-sm leading-6 text-blue-100">Get general guidance and, after Day 4 integration, convert unresolved issues into tracked queries only after your confirmation.</p>
            <Link to="/assistant" className="mt-5 flex items-center justify-between rounded-lg bg-white/15 px-4 py-3 text-sm font-bold hover:bg-white/20">Open assistant <ArrowRight size={16} /></Link>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Quick actions</h3>
            <div className="mt-4 space-y-2">
              <Link to="/submit-query" className="flex items-center justify-between rounded-lg bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">Submit a new query <ArrowRight size={15} /></Link>
              <Link to="/tickets" className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">View query history <ArrowRight size={15} /></Link>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}

function StaffDashboard({ role, profile, tickets, loading }) {
  const pending = tickets.filter((ticket) => normalizeStatus(ticket.status) === "pending").length;
  const inProgress = tickets.filter((ticket) => normalizeStatus(ticket.status) === "in_progress").length;
  const escalated = tickets.filter((ticket) => normalizeStatus(ticket.status) === "escalated").length;
  const urgent = tickets.filter((ticket) => ticket.priority === "urgent" || ticket.priority === "high").length;

  const config = {
    instructor: {
      eyebrow: "Instructor portal",
      title: "Instructor dashboard",
      description: "Review assigned academic queries, monitor pending replies and manage availability.",
      metrics: [
        ["Assigned queries", tickets.length, Inbox],
        ["Pending replies", pending, Clock3],
        ["In progress", inProgress, FileCheck2],
        ["Overdue / escalated", escalated, ShieldAlert],
      ],
    },
    department_staff: {
      eyebrow: "Accounts officer portal",
      title: "Accounts Department query queue",
      description: "Review AI-classified student queries routed to the Accounts desks and queues.",
      metrics: [
        ["Routed queries", tickets.length, Inbox],
        ["AI classified", tickets.filter((ticket) => ticket.classification_status === "classified").length, Bot],
        ["High priority", urgent, AlertTriangle],
        ["Manual review", tickets.filter((ticket) => ["needs_review", "failed"].includes(ticket.classification_status)).length, ShieldAlert],
      ],
    },
    hod: {
      eyebrow: "HOD portal",
      title: "HOD escalation center",
      description: "Monitor escalated, overdue and high-risk department queries and workload.",
      metrics: [
        ["Escalated", escalated, ShieldAlert],
        ["Open department", tickets.length, Layers3],
        ["High priority", urgent, AlertTriangle],
        ["In progress", inProgress, Clock3],
      ],
    },
    admin: {
      eyebrow: "Admin console",
      title: "University operations overview",
      description: "Monitor system-wide query volume, routing health and operational workload.",
      metrics: [
        ["Total queries", tickets.length, FileText],
        ["Pending", pending, Clock3],
        ["Resolved", tickets.filter((ticket) => normalizeStatus(ticket.status) === "resolved").length, CheckCircle2],
        ["Escalated", escalated, ShieldAlert],
      ],
    },
  }[role];

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">{config.eyebrow}</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">{config.title}</h2>
          <p className="mt-2 text-sm text-slate-500">{config.description}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs text-slate-500 shadow-sm">
          Signed in as <strong className="text-slate-800">{profile?.full_name || profile?.email}</strong>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {config.metrics.map(([label, value, Icon]) => <MetricCard key={label} label={label} value={loading ? "—" : value} icon={Icon} />)}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_360px]">
        <div className="space-y-6">
          <ProgressBars tickets={tickets} />
          {role === "department_staff" ? (
            <DepartmentStaffTable tickets={tickets} />
          ) : (
            <QueryTable
              tickets={
                role === "hod"
                  ? tickets
                      .filter((ticket) => normalizeStatus(ticket.status) === "escalated")
                      .concat(
                        tickets.filter(
                          (ticket) => normalizeStatus(ticket.status) !== "escalated",
                        ),
                      )
                  : tickets
              }
              title={
                role === "hod"
                  ? "Escalated and department queries"
                  : role === "admin"
                    ? "Unified query activity"
                    : "Assigned queries"
              }
            />
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Operational status</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3"><span className="flex items-center gap-2 text-emerald-800"><UserCheck size={15} /> Authentication / RBAC</span><strong className="text-emerald-700">Ready</strong></div>
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3"><span className="flex items-center gap-2 text-emerald-800"><Bot size={15} /> Gemini / LangChain</span><strong className="text-emerald-700">Ready</strong></div>
              <div className="flex items-center justify-between rounded-lg bg-amber-50 p-3"><span className="flex items-center gap-2 text-amber-800"><Send size={15} /> Gmail / n8n</span><strong className="text-amber-700">Day 5</strong></div>
            </div>
          </section>

          {role === "department_staff" && (
            <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <div className="flex items-start gap-3">
                <Route size={18} className="mt-0.5 text-blue-700" />
                <div>
                  <h3 className="text-sm font-bold text-blue-950">Smart routing active</h3>
                  <p className="mt-2 text-xs leading-5 text-blue-800">
                    Gemini classifies each query, while FastAPI applies controlled
                    desk and queue rules before assigning an available Accounts officer.
                  </p>
                </div>
              </div>
            </section>
          )}

          {role === "instructor" && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Availability mode</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500">Current account availability: <strong>{profile?.is_available === false ? "Unavailable" : "Available"}</strong>. The update endpoint is scheduled with the remaining workflow.</p>
            </section>
          )}

          {role === "hod" && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">HOD decision controls</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500">Reassign, override and escalation actions will be enabled after Day 4 routing records are connected.</p>
            </section>
          )}

          {role === "admin" && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Administration modules</h3>
              <div className="mt-4 grid gap-2 text-xs">
                {["Users & departments", "Routing rules", "Broadcast announcements", "Audit logs", "PDF / Excel reports"].map((label) => <div key={label} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5"><span>{label}</span><span className="font-bold text-slate-400">Final integration</span></div>)}
              </div>
            </section>
          )}
        </div>
      </section>
    </>
  );
}

function RoleDashboard({ role }) {
  const { profile } = useAuth();
  const { tickets, loading } = useTickets();

  return (
    <AppShell>
      {role === "student"
        ? <StudentDashboard profile={profile} tickets={tickets} loading={loading} />
        : <StaffDashboard role={role} profile={profile} tickets={tickets} loading={loading} />}
    </AppShell>
  );
}

export default RoleDashboard;