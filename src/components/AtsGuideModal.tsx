import { FileText, Layout, Target, XCircle, Zap } from "lucide-react";

interface AtsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AtsGuideModal({ isOpen, onClose }: AtsGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ats-guide-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-w-4xl w-full bg-white dark:bg-[#111116] rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-8 md:p-12 space-y-8 my-auto"
      >
        <div className="flex justify-between items-start gap-4">
          <div>
            <h3
              id="ats-guide-modal-title"
              className="text-3xl font-black text-zinc-950 dark:text-white font-display tracking-tight mb-1"
            >
              Resume Formatting Guide
            </h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-widest">
              Best Practices for ATS & Human Readability
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Formatting Guide"
            className="h-10 w-10 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <XCircle className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-h-[60vh] overflow-y-auto pr-2">
          <div className="space-y-6">
            <div className="p-6 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 bg-violet-500/10 border border-violet-500/25 rounded-lg flex items-center justify-center text-violet-700 dark:text-violet-400">
                  <FileText className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                  Typography & Layout
                </h4>
              </div>
              <div className="space-y-4 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <div>
                  <strong className="text-zinc-950 dark:text-white block mb-1">Fonts:</strong>
                  Stick to clean, modern sans-serif fonts like{" "}
                  <strong>Helvetica, Arial, Calibri, or Plus Jakarta Sans</strong>. Size should be{" "}
                  <strong>10–12pt</strong> for body and <strong>14–16pt</strong> for section headers.
                </div>
                <div>
                  <strong className="text-zinc-950 dark:text-white block mb-1">Margins:</strong>
                  Maintain <strong>0.5 to 1-inch margins</strong> on all sides for clean readability.
                </div>
                <div>
                  <strong className="text-zinc-950 dark:text-white block mb-1">Formats:</strong>
                  Export as a text-native <strong>PDF</strong> or standard <strong>DOCX</strong> so automated parsers extract every word reliably.
                </div>
              </div>
            </div>

            <div className="p-6 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 bg-purple-500/10 border border-purple-500/25 rounded-lg flex items-center justify-center text-purple-700 dark:text-purple-400">
                  <Layout className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                  Section Structuring
                </h4>
              </div>
              <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <div>
                  <strong className="text-zinc-950 dark:text-white">1. Contact Header:</strong> Name, Phone, Email, Location, LinkedIn or GitHub.
                </div>
                <div>
                  <strong className="text-zinc-950 dark:text-white">2. Summary:</strong> 2–3 sentences anchored to the target role.
                </div>
                <div>
                  <strong className="text-zinc-950 dark:text-white">3. Experience:</strong> Reverse-chronological roles with 3–5 impact bullets each.
                </div>
                <div>
                  <strong className="text-zinc-950 dark:text-white">4. Skills:</strong> Grouped cleanly by domain so keyword matching succeeds immediately.
                </div>
                <div>
                  <strong className="text-zinc-950 dark:text-white">5. Education:</strong> Degree, major, institution, and relevant certifications.
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="p-6 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 bg-violet-500/10 border border-violet-500/25 rounded-lg flex items-center justify-center text-violet-700 dark:text-violet-400">
                  <Zap className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                  The XYZ Formula
                </h4>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mb-4 leading-relaxed">
                Structure achievement bullets using: <strong>"Accomplished [X] as measured by [Y], by doing [Z]."</strong>
              </p>

              <div className="space-y-3">
                <div className="p-3 bg-rose-500/5 border border-rose-500/20 text-xs rounded-xl">
                  <span className="text-rose-700 dark:text-rose-400 font-bold uppercase text-[10px] block mb-1">
                    Weak Example
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400 line-through">
                    Helped increase sales for the company.
                  </span>
                </div>
                <div className="p-3 bg-violet-500/10 border border-violet-500/25 text-xs text-zinc-900 dark:text-zinc-200 rounded-xl">
                  <span className="text-violet-700 dark:text-violet-400 font-bold uppercase text-[10px] block mb-1">
                    Strong Example
                  </span>
                  "Grew Q3 revenue by 24% ($1.2M) by mapping new enterprise territories and automating CRM pipeline tracking."
                </div>
              </div>
            </div>

            <div className="p-6 bg-violet-500/5 border border-violet-500/25 rounded-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 bg-violet-500/15 rounded-lg flex items-center justify-center text-violet-700 dark:text-violet-400">
                  <Target className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-black text-violet-700 dark:text-violet-300 uppercase tracking-wider">
                  ATS Anti-Patterns
                </h4>
              </div>
              <ul className="text-xs text-zinc-700 dark:text-zinc-300 space-y-3">
                <li className="flex gap-2">
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    <strong>Multi-Column Layouts:</strong> Many ATS parsers read strictly left-to-right and scramble columns.
                  </span>
                </li>
                <li className="flex gap-2">
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    <strong>Tables & Graphics:</strong> Avoid embedded skill bars, icons, and layout tables.
                  </span>
                </li>
                <li className="flex gap-2">
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    <strong>Headers/Footers:</strong> Keep contact details in the document body rather than page headers.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
