import { APP_NAME } from "@/lib/config";
export default function Logo({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`grid place-items-center rounded-full bg-cream font-display font-semibold text-surface ${small ? "h-6 w-6 text-xs" : "h-7 w-7 text-sm"}`}>6</span>
      <span className="font-display text-sm font-semibold tracking-tight">{APP_NAME}</span>
    </div>
  );
}
