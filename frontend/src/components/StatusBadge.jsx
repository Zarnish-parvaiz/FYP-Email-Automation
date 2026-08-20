const styles = {
  draft: "bg-slate-100 text-slate-700",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  in_progress: "bg-blue-50 text-blue-700 ring-blue-200",
  needs_information: "bg-violet-50 text-violet-700 ring-violet-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  escalated: "bg-rose-50 text-rose-700 ring-rose-200",
  closed: "bg-slate-100 text-slate-600 ring-slate-200",
  new: "bg-amber-50 text-amber-700 ring-amber-200",
  classified: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  assigned: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  pending_user: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function formatLabel(value, fallback = "Not available") {
  if (!value) return fallback;
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${
        styles[status] || "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {formatLabel(status)}
    </span>
  );
}

export default StatusBadge;
