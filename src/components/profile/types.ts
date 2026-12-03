import type { ButtonFill, ButtonShape, ThemePreset } from "@/lib/themes";

export type PageLink = { id: string; kind: "link" | "header"; title: string; url: string | null; is_enabled: boolean };
export type PageSocial = { platform: string; url: string };
export type PageData = {
  profile: { id: string; username: string; display_name: string | null; bio: string | null; avatarUrl: string | null; social_placement: "top" | "bottom" };
  theme: { preset: ThemePreset; button_fill: ButtonFill; button_shape: ButtonShape; hide_branding: boolean };
  links: PageLink[];
  socials: PageSocial[];
};
