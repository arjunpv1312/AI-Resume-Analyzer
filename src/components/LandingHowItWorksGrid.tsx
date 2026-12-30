import React from "react";

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: "Upload & Parse",
    body: "Drop in your resume and an optional job description. Our engine parses your formatting just like Workday or Greenhouse.",
  },
  {
    step: 2,
    title: "Deep AI Analysis",
    body: "We scan for keyword density, structural integrity, and skill gaps using the latest Gemini models.",
  },
  {
    step: 3,
    title: "Actionable Report",
    body: "Get a visual dashboard with your ATS score, missing keywords, and ready-to-copy bullet point improvements.",
  },
];

const ATS_PLATFORMS = ["WORKDAY", "GREENHOUSE", "LEVER", "TALEOS"];

export const LandingHowItWorksGrid: React.FC = () => (
  <>
    <div className="text-center mb-16">
      <h3 className="text-2xl font-black font-display text-zinc-900 dark:text-white mb-4">
        How It Works
      </h3>
      <p className="text-zinc-600 dark:text-zinc-400 text-sm max-w-2xl mx-auto">
        Our AI engine reverse-engineers the Applicant Tracking Systems used by top Fortune 500 companies to give you a competitive edge.
      </p>
    </div>

    <div className="grid md:grid-cols-3 gap-8 relative">
      <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-purple-600/20 to-transparent -z-10 hidden md:block"></div>

      {HOW_IT_WORKS_STEPS.map(({ step, title, body }) => (
        <div
          key={step}
          className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10"
        >
          <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
            {step}
          </div>
          <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
            {title}
          </h4>
          <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
            {body}
          </p>
        </div>
      ))}
    </div>

    <div className="mt-24 text-center">
      <p className="text-[10px] font-black tracking-[0.2em] text-zinc-500 uppercase mb-8">
        Built to beat top ATS platforms
      </p>
      <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-40 grayscale">
        {ATS_PLATFORMS.map((name) => (
          <div key={name} className="text-lg font-black tracking-widest fill-current">
            {name}
          </div>
        ))}
      </div>
    </div>
  </>
);
