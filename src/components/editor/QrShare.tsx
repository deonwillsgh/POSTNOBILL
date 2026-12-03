import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { profileShareUrl } from "@/lib/share-url";

export function QrShare({ username }: { username: string }) {
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const url = profileShareUrl(username);
  useEffect(() => {
    QRCode.toDataURL(url, { width: 240, margin: 1, color: { dark: "#0B1240", light: "#FFFFFF" } }).then(setQr);
  }, [url]);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center gap-2 rounded-pill border border-border-input bg-background py-1.5 pl-4 pr-1.5">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{url.replace(/^https?:\/\//, "")}</span>
        <Button type="button" size="sm" variant="primary" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {qr && <img src={qr} width={180} height={180} alt={`QR code for ${url}`} className="rounded-md border p-2" />}
      {qr && <a href={qr} download={`postnobill-${username}.png`} className="text-sm font-semibold text-lavender-ink underline">Download QR code</a>}
    </div>
  );
}
