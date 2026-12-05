import Mascot from "./Mascot";

/** Empty state: minimal and editorial. Manuela's pigeon (and bubble tea), a mono label and a big heading. */
export default function QuietPlatform({ label = "Next stop", title = "your first photo" }: { label?: string; title?: string }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center pt-6 text-center">
      <div className="flex items-end">
        <span className="relative block">
          <span aria-hidden className="absolute bottom-[5%] left-[20%] h-3 w-[66%] rounded-[50%] bg-cream/30 blur-[0.5px]" />
          <Mascot className="relative h-28 w-auto md:h-36" />
        </span>
        <span className="relative -ml-7 mb-[9px] block md:-ml-9 md:mb-[12px]">
          <span aria-hidden className="absolute -bottom-1 left-1/2 h-2 w-[150%] -translate-x-1/2 rounded-[50%] bg-cream/30 blur-[0.5px]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/bubble-tea.svg" alt="" aria-hidden className="relative h-12 w-auto md:h-14" />
        </span>
      </div>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold leading-tight tracking-[-0.02em] md:text-4xl">{title}</p>
    </div>
  );
}
