import type { AtsResumeData } from "./docxExport";
import type { AtsResumePatch } from "../types";

export const applyPatchToSnapshot = (
  prev: AtsResumeData,
  patch: AtsResumePatch
): AtsResumeData => {
  const next: AtsResumeData = JSON.parse(JSON.stringify(prev));
  if (patch.targetSection === "title") {
    next.title = patch.afterText;
  } else if (patch.targetSection === "summary") {
    next.summary = patch.afterText;
  } else if (patch.targetSection === "skills") {
    const existingCore = next.skills?.core || [];
    const toAdd =
      patch.skillsToAdd && patch.skillsToAdd.length > 0
        ? patch.skillsToAdd
        : patch.afterText
            .replace(/^adds?:\s*/i, "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    const merged = Array.from(new Set([...existingCore, ...toAdd]));
    next.skills = { ...(next.skills || {}), core: merged };
  } else if (patch.targetSection === "experience") {
    if (!next.experience || next.experience.length === 0) {
      next.experience = [
        {
          id: `exp_${Date.now()}`,
          company: "Target Organization",
          position: next.title || "Lead Engineer",
          duration: "Present",
          bulletPoints: [patch.afterText],
        },
      ];
    } else {
      const eIdx = Math.min(Math.max(0, patch.expIndex ?? 0), next.experience.length - 1);
      const bullets = [...(next.experience[eIdx].bulletPoints || [])];
      if (
        typeof patch.bulletIndex === "number" &&
        patch.bulletIndex >= 0 &&
        patch.bulletIndex < bullets.length
      ) {
        bullets[patch.bulletIndex] = patch.afterText;
      } else {
        bullets.push(patch.afterText);
      }
      next.experience[eIdx] = { ...next.experience[eIdx], bulletPoints: bullets };
    }
  }
  return next;
};
