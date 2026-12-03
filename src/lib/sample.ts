import type { PageData } from "@/components/profile/types";

export const SAMPLE_PAGE: PageData = {
  profile: { id: "sample", username: "akosua.bakes", display_name: "Akosua's Kitchen", bio: "Cakes and small chops in Accra. Order 2 days ahead 🎂", avatarUrl: null, social_placement: "top" },
  theme: { preset: "dusk", button_fill: "fill", button_shape: "pill", hide_branding: false },
  links: [
    { id: "1", kind: "link", title: "Chat with me on WhatsApp", url: "https://wa.me/233241234567", is_enabled: true },
    { id: "2", kind: "link", title: "Shop my collection", url: "https://example.com", is_enabled: true },
    { id: "3", kind: "header", title: "This week", url: null, is_enabled: true },
    { id: "4", kind: "link", title: "Book a tasting session", url: "https://example.com/book", is_enabled: true },
  ],
  socials: [
    { platform: "instagram", url: "https://instagram.com" },
    { platform: "tiktok", url: "https://tiktok.com" },
    { platform: "whatsapp", url: "https://wa.me/233241234567" },
  ],
};
