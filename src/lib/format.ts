const nf = new Intl.NumberFormat("en-GH");
export const fmtNum = (n: number) => nf.format(n);
export const fmtPct = (n: number) => new Intl.NumberFormat("en-GH", { style: "percent", maximumFractionDigits: 1 }).format(n);
export const fmtDay = (iso: string) => new Intl.DateTimeFormat("en-GH", { day: "numeric", month: "short" }).format(new Date(iso));
