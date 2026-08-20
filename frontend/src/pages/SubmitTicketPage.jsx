import { FileText, Info, LockKeyhole, Send, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

function SubmitTicketPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ requester_name: "", subject: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (profile?.full_name) {
      setFormData((current) => ({
        ...current,
        requester_name: current.requester_name || profile.full_name,
      }));
    }
  }, [profile]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");

    try {
      const ticket = await apiRequest("/tickets", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      navigate(`/tickets/${ticket.id}`, { state: { ticketCreated: true } });
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Student portal</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">Submit a new query</h2>
            <p className="mt-2 text-sm text-slate-500">
              Provide clear details. Department and priority are determined by the system, not selected by the student.
            </p>
          </div>
          <Link to="/tickets" className="text-sm font-semibold text-blue-600 hover:text-blue-800">View query history →</Link>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
          <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900">Query details</h3>
                <p className="mt-1 text-xs text-slate-500">All required fields are validated before submission.</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">Web intake</span>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                Full name
                <input
                  name="requester_name"
                  minLength={2}
                  maxLength={100}
                  required
                  value={formData.requester_name}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-lg border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                University email
                <div className="mt-2 flex min-h-12 items-center rounded-lg border border-slate-200 bg-slate-50 px-4 font-normal text-slate-500">
                  {profile?.email}
                </div>
              </label>
            </div>

            <label className="mt-5 block text-sm font-semibold text-slate-700">
              Subject
              <input
                name="subject"
                minLength={5}
                maxLength={200}
                required
                placeholder="Example: Challan payment verification and late fee"
                value={formData.subject}
                onChange={handleChange}
                className="mt-2 w-full rounded-lg border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="mt-5 block text-sm font-semibold text-slate-700">
              What can we help you with?
              <textarea
                name="description"
                rows={8}
                minLength={10}
                maxLength={10000}
                required
                placeholder="Describe what happened, when it happened, and any relevant fee/challan/payment details."
                value={formData.description}
                onChange={handleChange}
                className="mt-2 w-full resize-y rounded-lg border border-slate-200 px-4 py-3 font-normal leading-6 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <p className="mt-1 text-right text-xs text-slate-400">{formData.description.length}/10000</p>

            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <div className="flex items-start gap-3">
                <FileText size={18} className="mt-0.5 text-slate-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-700">Supporting attachment</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Attachment storage is part of the SDD design and will be connected during final integration. The current prototype intake uses subject and description.
                  </p>
                </div>
              </div>
            </div>

            {errorMessage && <p className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</p>}

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
              <Link to="/dashboard/student" className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                <Send size={16} /> {submitting ? "Submitting..." : "Submit query"}
              </button>
            </div>
          </form>

          <aside className="space-y-4">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">What happens next?</h3>
              <div className="mt-4 space-y-4 text-sm text-slate-600">
                {["System records your query as Pending", "AI/NLP identifies category and priority", "Routing sends it to the correct desk", "You can track progress from your dashboard"].map((text, index) => (
                  <div key={text} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">{index + 1}</span>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex gap-3">
                <LockKeyhole size={18} className="mt-0.5 text-emerald-700" />
                <div>
                  <p className="font-bold text-emerald-900">Secure submission</p>
                  <p className="mt-1 text-xs leading-5 text-emerald-800">Your email is taken from the authenticated account; you cannot submit under another identity.</p>
                </div>
              </div>
            </section>

            <section className="rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 p-5 text-white shadow-sm">
              <Sparkles size={18} />
              <p className="mt-3 font-bold">Need quick guidance?</p>
              <p className="mt-1 text-xs leading-5 text-blue-100">The AI guidance assistant interface is ready; model integration is scheduled for Day 4.</p>
              <Link to="/assistant" className="mt-4 inline-flex rounded-lg bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/20">Open assistant</Link>
            </section>

            <div className="flex gap-2 text-xs leading-5 text-slate-500">
              <Info size={15} className="mt-0.5 shrink-0" />
              Do not include passwords, authentication tokens, or unrelated sensitive information.
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

export default SubmitTicketPage;
