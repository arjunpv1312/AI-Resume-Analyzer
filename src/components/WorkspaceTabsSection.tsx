import React, { lazy, Suspense } from "react";
import { BarChart2, FileText, Loader2, Sparkles, Target, TrendingUp } from "lucide-react";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import type { AnalysisResult } from "../types";

const ScorecardTabView = lazy(() =>
  import("./ScorecardTabView").then((m) => ({ default: m.ScorecardTabView }))
);
const SkillsKeywordsTabView = lazy(() =>
  import("./SkillsKeywordsTabView").then((m) => ({
    default: m.SkillsKeywordsTabView,
  }))
);
const CareerPrepTabView = lazy(() =>
  import("./CareerPrepTabView").then((m) => ({ default: m.CareerPrepTabView }))
);
const ResumeCanvasTab = lazy(() =>
  import("./ResumeCanvasTab").then((m) => ({ default: m.ResumeCanvasTab }))
);
const FutureIntelligenceTab = lazy(() =>
  import("./FutureIntelligenceTab").then((m) => ({ default: m.FutureIntelligenceTab }))
);

export type StudioTabId = "scorecard" | "skills" | "career" | "canvas" | "future";

export const LazyPanelFallback: React.FC = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

export interface WorkspaceTabsSectionProps {
  result: AnalysisResult;
  file: File | null;
  activeStudioTab: StudioTabId;
  onSelectStudioTab: (tab: StudioTabId) => void;
  isExecutiveMode: boolean;
  hasLinkedInConnected: boolean;
  linkedinUrl: string;
  linkedinData: string;
  linkedInTrustScore: number | null;
  linkedInTrustReport: any | null;
  isVerifyingLinkedInTrust: boolean;
  linkedInSubView: "network" | "trust";
  onSetLinkedInSubView: React.Dispatch<React.SetStateAction<"network" | "trust">>;
  isDownloadingNetworkDossier: boolean;
  networkDossierSuccess: boolean;
  jobDescription: string;
  skillVisualizationMode: "network" | "cloud";
  onSetSkillVisualizationMode: React.Dispatch<React.SetStateAction<"network" | "cloud">>;
  skillSearchQuery: string;
  onSetSkillSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  skillStatusFilter: "all" | "matched" | "missing";
  onSetSkillStatusFilter: React.Dispatch<React.SetStateAction<"all" | "matched" | "missing">>;
  checkedActionItems: Record<string, boolean>;
  onToggleActionItem: (actionKey: string) => void;
  selectedRecommendation: string | null;
  recommendationDetail: { explanation: string; examples: string[] } | null;
  isGeneratingRecDetail: boolean;
  onExpandRecommendation: (step: string) => void;
  onOpenResumeBuilder: () => void;
  onPrintFullReport: () => void;
  onOpenPdfPreview: () => void;
  onExportExcel: () => void;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
  onOpenShareTrustScore: () => void;
  onOpenWalkthrough: () => void;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onDownloadNetworkDossier: () => void;
  onMissingSkillClick: (skillName: string) => void;
  onMissingKeywordClick: (keyword: string, e: React.MouseEvent<HTMLElement>) => void;
  onAnalysisUpdated: React.Dispatch<React.SetStateAction<AnalysisResult | null>>;
  onFixInCopilot: (prompt: string) => void;
  onOpenTraceDrawer: () => void;
}

export const WorkspaceTabsSection: React.FC<WorkspaceTabsSectionProps> = ({
  result,
  file,
  activeStudioTab,
  onSelectStudioTab,
  isExecutiveMode,
  hasLinkedInConnected,
  linkedinUrl,
  linkedinData,
  linkedInTrustScore,
  linkedInTrustReport,
  isVerifyingLinkedInTrust,
  linkedInSubView,
  onSetLinkedInSubView,
  isDownloadingNetworkDossier,
  networkDossierSuccess,
  jobDescription,
  skillVisualizationMode,
  onSetSkillVisualizationMode,
  skillSearchQuery,
  onSetSkillSearchQuery,
  skillStatusFilter,
  onSetSkillStatusFilter,
  checkedActionItems,
  onToggleActionItem,
  selectedRecommendation,
  recommendationDetail,
  isGeneratingRecDetail,
  onExpandRecommendation,
  onOpenResumeBuilder,
  onPrintFullReport,
  onOpenPdfPreview,
  onExportExcel,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
  onOpenShareTrustScore,
  onOpenWalkthrough,
  onVerifyLinkedInTrust,
  onDownloadNetworkDossier,
  onMissingSkillClick,
  onMissingKeywordClick,
  onAnalysisUpdated,
  onFixInCopilot,
  onOpenTraceDrawer,
}) => {
  const tabs: {
    id: StudioTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: "scorecard", label: "Scorecard", icon: BarChart2 },
    {
      id: "skills",
      label: "Skills & Keywords",
      icon: Target,
      badge: `${result.missingSkills?.length ?? result.skillGapReport?.length ?? 0} Gaps`,
    },
    { id: "career", label: "Career & Prep", icon: TrendingUp },
    {
      id: "canvas",
      label: "Resume Canvas",
      icon: FileText,
      badge: file ? "Live" : undefined,
    },
    { id: "future", label: "Forecast Lab", icon: Sparkles },
  ];

  const focusTab = (targetIdx: number) => {
    const target = tabs[targetIdx];
    if (!target) return;
    onSelectStudioTab(target.id);
    requestAnimationFrame(() => {
      document.getElementById(`studio-tab-${target.id}`)?.focus();
    });
  };

  return (
    <>
      {/* Simplified 5-Tab Studio Navigation */}
      <div className="pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-4 p-1.5 bg-zinc-100/90 dark:bg-zinc-900/90 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-x-auto no-print">
          <div
            role="tablist"
            aria-label="Analysis Workspace Views"
            className="flex items-center gap-1 min-w-max"
          >
            {tabs.map((tab, tabIdx) => {
              const Icon = tab.icon;
              const isActive = activeStudioTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`studio-tab-${tab.id}`}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`studio-tabpanel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => onSelectStudioTab(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      focusTab((tabIdx + 1) % tabs.length);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      focusTab((tabIdx - 1 + tabs.length) % tabs.length);
                    } else if (e.key === "Home") {
                      e.preventDefault();
                      focusTab(0);
                    } else if (e.key === "End") {
                      e.preventDefault();
                      focusTab(tabs.length - 1);
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-white dark:bg-zinc-950 text-[#4c1d95] dark:text-purple-300 shadow-sm border border-zinc-200/80 dark:border-zinc-800 font-extrabold"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-white/60 dark:hover:bg-zinc-800/70"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-[#7e22ce] dark:text-purple-400" : "text-zinc-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                        isActive
                          ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300"
                          : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* TAB 4: Resume Artboard View */}
      {activeStudioTab === "canvas" && (
        <div
          id="studio-tabpanel-canvas"
          role="tabpanel"
          aria-labelledby="studio-tab-canvas"
          className="mb-12"
        >
          <PanelErrorBoundary compact title="Resume Canvas View">
            <Suspense fallback={<LazyPanelFallback />}>
              <ResumeCanvasTab
                result={result}
                file={file}
                onOpenBuilder={onOpenResumeBuilder}
                onPrint={onPrintFullReport}
                onPreviewPdf={onOpenPdfPreview}
              />
            </Suspense>
          </PanelErrorBoundary>
        </div>
      )}

      {/* TAB 1: SCORECARD (Also shown in Executive Brief Mode) */}
      {activeStudioTab !== "canvas" && (isExecutiveMode || activeStudioTab === "scorecard") && (
        <div
          id="studio-tabpanel-scorecard"
          role="tabpanel"
          aria-labelledby="studio-tab-scorecard"
        >
          <PanelErrorBoundary compact title="Scorecard View">
            <Suspense fallback={<LazyPanelFallback />}>
              <ScorecardTabView
                result={result}
                file={file}
                isExecutiveMode={isExecutiveMode}
                hasLinkedInConnected={hasLinkedInConnected}
                linkedinUrl={linkedinUrl}
                linkedInTrustScore={linkedInTrustScore}
                linkedInTrustReport={linkedInTrustReport}
                isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
                linkedInSubView={linkedInSubView}
                setLinkedInSubView={onSetLinkedInSubView}
                isDownloadingNetworkDossier={isDownloadingNetworkDossier}
                networkDossierSuccess={networkDossierSuccess}
                onOpenPdfPreview={onOpenPdfPreview}
                onPrintFullReport={onPrintFullReport}
                onExportExcel={onExportExcel}
                onOpenResumeBuilder={onOpenResumeBuilder}
                onCalibrateWeights={() => {
                  onSelectStudioTab("career");
                  setTimeout(() => {
                    document
                      .getElementById("model-training-studio-section")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 80);
                }}
                onOpenConnectLinkedInModal={onOpenConnectLinkedInModal}
                onOpenLinkedInVerificationModal={onOpenLinkedInVerificationModal}
                onOpenShareTrustScore={onOpenShareTrustScore}
                onOpenWalkthrough={onOpenWalkthrough}
                onVerifyLinkedInTrust={onVerifyLinkedInTrust}
                onDownloadNetworkDossier={onDownloadNetworkDossier}
              />
            </Suspense>
          </PanelErrorBoundary>
        </div>
      )}

      {/* TAB 2: SKILLS & KEYWORDS */}
      {activeStudioTab === "skills" && !isExecutiveMode && (
        <div
          id="studio-tabpanel-skills"
          role="tabpanel"
          aria-labelledby="studio-tab-skills"
        >
          <PanelErrorBoundary compact title="Skills & Keywords View">
            <Suspense fallback={<LazyPanelFallback />}>
              <SkillsKeywordsTabView
                result={result}
                jobDescription={jobDescription}
                skillVisualizationMode={skillVisualizationMode}
                setSkillVisualizationMode={onSetSkillVisualizationMode}
                skillSearchQuery={skillSearchQuery}
                setSkillSearchQuery={onSetSkillSearchQuery}
                skillStatusFilter={skillStatusFilter}
                setSkillStatusFilter={onSetSkillStatusFilter}
                onMissingSkillClick={onMissingSkillClick}
                onMissingKeywordClick={onMissingKeywordClick}
                onYoYDataLoaded={(yoyData) =>
                  onAnalysisUpdated((prev) =>
                    prev ? { ...prev, skillYoYGrowth: yoyData } : prev
                  )
                }
                onFixInCopilot={onFixInCopilot}
              />
            </Suspense>
          </PanelErrorBoundary>
        </div>
      )}

      {/* TAB 3: CAREER & PREP */}
      {activeStudioTab === "career" && !isExecutiveMode && (
        <div
          id="studio-tabpanel-career"
          role="tabpanel"
          aria-labelledby="studio-tab-career"
        >
          <PanelErrorBoundary compact title="Career & Prep View">
            <Suspense fallback={<LazyPanelFallback />}>
              <CareerPrepTabView
                result={result}
                jobDescription={jobDescription}
                linkedinUrl={linkedinUrl}
                linkedinData={linkedinData}
                checkedActionItems={checkedActionItems}
                onToggleActionItem={onToggleActionItem}
                selectedRecommendation={selectedRecommendation}
                recommendationDetail={recommendationDetail}
                isGeneratingRecDetail={isGeneratingRecDetail}
                onExpandRecommendation={onExpandRecommendation}
                onFixInCopilot={onFixInCopilot}
                onAnalysisUpdated={onAnalysisUpdated}
              />
            </Suspense>
          </PanelErrorBoundary>
        </div>
      )}

      {/* TAB 5: FORECAST LAB */}
      {activeStudioTab === "future" && !isExecutiveMode && (
        <div
          id="studio-tabpanel-future"
          role="tabpanel"
          aria-labelledby="studio-tab-future"
        >
          <PanelErrorBoundary compact title="Career Forecast Lab">
            <Suspense fallback={<LazyPanelFallback />}>
              <FutureIntelligenceTab
                result={result}
                onOpenTraceDrawer={onOpenTraceDrawer}
              />
            </Suspense>
          </PanelErrorBoundary>
        </div>
      )}
    </>
  );
};
