import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth/AuthForm";

export const Route = createFileRoute("/login")({ staticData: { sitemap: false },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Log in · Postnobill" },
      { name: "description", content: "Log in to edit your Postnobill page, links and theme." },
      { property: "og:title", content: "Log in · Postnobill" },
      { property: "og:description", content: "Log in to edit your Postnobill page." },
    ],
  }),
  component: () => <AuthForm mode="login" />,
});
