export const THEMES = [
  { id: "dusk", name: "Dusk", pro: false },
  { id: "navy", name: "Navy", pro: false },
  { id: "paper", name: "Paper", pro: false },
  { id: "mint", name: "Mint", pro: false },
  { id: "coral", name: "Coral", pro: true },
  { id: "night", name: "Night", pro: true },
] as const;
export type ThemePreset = (typeof THEMES)[number]["id"];
export type ButtonFill = "fill" | "outline" | "hard" | "soft";
export type ButtonShape = "square" | "rounded" | "pill";
export const isProTheme = (p: string) => p === "coral" || p === "night";
