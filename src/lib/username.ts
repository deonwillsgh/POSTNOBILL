export type UsernameStatus = "idle" | "checking" | "available" | "taken" | "invalid";

export function sanitizeUsername(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 30);
}

export function isValidUsername(v: string): boolean {
  return /^[a-z0-9._]{2,30}$/.test(v) && !/^[._]/.test(v) && !/[._]$/.test(v) && !v.includes("..");
}

export const RESERVED = new Set([
  "admin", "api", "login", "signup", "register", "settings", "analytics", "pricing", "help", "support",
  "about", "blog", "terms", "privacy", "www", "mail", "billing", "dashboard", "onboarding", "l", "go",
]);
