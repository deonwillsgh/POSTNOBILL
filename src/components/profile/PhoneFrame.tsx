import { cn } from "@/lib/utils";
import { ProfilePage } from "./ProfilePage";
import type { PageData } from "./types";

export function PhoneFrame({ data, className, label = "Page preview" }: { data: PageData; className?: string; label?: string }) {
  return (
    <div className={cn("mx-auto w-[300px] rounded-[44px] bg-primary p-3 shadow-pop", className)} role="img" aria-label={label}>
      <div className="h-[600px] overflow-y-auto overflow-x-hidden rounded-[34px]">
        <ProfilePage data={data} mode="preview" className="min-h-full" />
      </div>
    </div>
  );
}
