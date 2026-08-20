import { Bot, LockKeyhole, MessageSquareText, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import AppShell from "../components/AppShell";

function AiAssistantPage() {
  const [message, setMessage] = useState("");

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Student portal</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">AI guidance assistant</h2>
            <p className="mt-2 text-sm text-slate-500">
              Advisory guidance only. The assistant cannot access protected academic or financial records or make an official decision.
            </p>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-200">Day 4 integration pending</span>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-white/15"><Bot size={19} /></div>
                <div>
                  <p className="text-sm font-bold">SmartQuery Assistant</p>
                  <p className="text-xs text-blue-100">General university guidance</p>
                </div>
              </div>
              <Sparkles size={18} />
            </div>

            <div className="min-h-[420px] space-y-5 bg-slate-50 p-5">
              <div className="max-w-2xl rounded-2xl rounded-tl-sm bg-white p-4 text-sm leading-6 text-slate-600 shadow-sm">
                Hi. I can provide general guidance about university processes. For issues that require staff action, you will be asked to confirm creation of a tracked query.
              </div>

              <div className="ml-auto max-w-2xl rounded-2xl rounded-tr-sm bg-blue-600 p-4 text-sm leading-6 text-white">
                Example: My fee challan is paid but LMS still shows unpaid. What should I do?
              </div>

              <div className="max-w-2xl rounded-2xl rounded-tl-sm bg-white p-4 text-sm leading-6 text-slate-600 shadow-sm">
                That issue normally needs verification by the Accounts team. Once Gemini/LangChain is connected on Day 4, this assistant can explain the process and offer to create a tracked query after your confirmation.
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Tracked query conversion</p>
                <p className="mt-2 text-sm text-slate-600">The SDD requires explicit student confirmation before assistant content becomes an official tracked query.</p>
                <button type="button" disabled className="mt-3 rounded-lg bg-slate-200 px-4 py-2 text-xs font-bold text-slate-500">Create tracked query (available after AI integration)</button>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white p-4">
              <div className="flex gap-3">
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Ask a general university question..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
                <button type="button" disabled className="grid h-12 w-12 place-items-center rounded-lg bg-violet-300 text-white" title="Gemini integration starts on Day 4">
                  <MessageSquareText size={18} />
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-400">UI aligned with SDD Section 9.1.4; live AI is intentionally not faked before Day 4.</p>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <p className="font-bold text-amber-900">Important reminder</p>
              <p className="mt-2 text-xs leading-5 text-amber-800">AI output is advisory and never an official university decision.</p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Safety rules</h3>
              <div className="mt-4 space-y-3 text-xs leading-5 text-slate-600">
                <p className="flex gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-blue-600" /> No protected record access.</p>
                <p className="flex gap-2"><LockKeyhole size={15} className="mt-0.5 shrink-0 text-blue-600" /> Do not share passwords or tokens.</p>
                <p className="flex gap-2"><Bot size={15} className="mt-0.5 shrink-0 text-blue-600" /> AI cannot change query status or send official replies.</p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

export default AiAssistantPage;
