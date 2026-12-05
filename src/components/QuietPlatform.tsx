import Mascot from "./Mascot";

/** Empty state: minimal and editorial. Manuela's pigeon (and bubble tea), a mono label and a big heading. */
export default function QuietPlatform({ label = "Next stop", title = "your first photo" }: { label?: string; title?: string }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center pt-6 text-center">
      <div className="flex items-end gap-1">
        <Mascot className="h-28 w-auto md:h-36" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/bubble-tea.svg" alt="" aria-hidden className="mb-1 h-12 w-auto rotate-[6deg] md:h-14" />
      </div>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold leading-tight tracking-[-0.02em] md:text-4xl">{title}</p>
    </div>
  );
}
