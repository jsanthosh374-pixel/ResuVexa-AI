export const TEMPLATE_CATEGORIES = ["Modern","Classic","Creative","Professional"] as const;
export const RESUME_TEMPLATES = [
  { id: "modern", name: "Modern", category: "Modern", preview: "" },
  { id: "classic", name: "Classic", category: "Classic", preview: "" },
  { id: "creative", name: "Creative", category: "Creative", preview: "" },
  { id: "professional", name: "Professional", category: "Professional", preview: "" },
];
export const COLOR_COMBINATIONS = [
  { primary: "#3B82F6", secondary: "#1E3A8A", background: "#FFFFFF" },
  { primary: "#000000", secondary: "#333333", background: "#FFFFFF" },
];
export const RESUME_FONTS = [
  { id: "inter", name: "Inter", family: "Inter, sans-serif" },
  { id: "roboto", name: "Roboto", family: "Roboto, sans-serif" },
];
export const SECTION_LABELS = {
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
};
export function createDefaultDesign(templateId: string = "modern") {
  return {
    templateId,
    primaryColor: "#3B82F6",
    secondaryColor: "#1E3A8A",
    fontFamily: "Inter",
    fontSize: 14,
    spacing: 1.2,
    headerStyle: "left",
    layout: "single",
    colorCombination: COLOR_COMBINATIONS[0],
  };
}
