import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth/AuthForm";
import { sanitizeUsername } from "@/lib/username";

export const Route = createFileRoute("/signup")({ staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>): { claim?: string | undefined } => {
    const c = typeof s["claim"] === "string" ? sanitizeUsername(s["claim"]) : "";
    return c ? { claim: c } : {};
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Create your page · Postnobill" },
      { name: "description", content: "Claim your Postnobill link and put everything you share in one place." },
      { property: "og:title", content: "Create your page · Postnobill" },
      { property: "og:description", content: "Claim your link in two minutes." },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const { claim } = Route.useSearch();
  return <AuthForm mode="signup" claim={claim} />;
}
