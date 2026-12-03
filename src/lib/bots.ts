const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|facebot|whatsapp|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|skypeuripreview|embedly|pinterest|vkshare|applebot|bingpreview|headless|preview|python-requests|curl|wget/i;
export const isBot = (ua: string | null | undefined) => !ua || BOT_RE.test(ua);
export const deviceOf = (ua: string) => (/mobile|android|iphone/i.test(ua) ? "mobile" : /ipad|tablet/i.test(ua) ? "tablet" : "desktop");
