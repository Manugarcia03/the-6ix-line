import Mascot from "./Mascot";

/** Empty state: a quiet platform waiting for the first photo. Pure CSS, no assets. */
export default function QuietPlatform({ label = "Next stop", title = "your first photo" }: { label?: string; title?: string }) {
  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-xl bg-surface">
      <div className="absolute inset-x-0 top-[16%] h-[2.5%] bg-signal" />
      <div className="absolute inset-x-0 top-[20%] h-[2%] bg-cobalt" />
      <div className="absolute inset-x-0 top-[23.5%] h-[2%] bg-sun" />
      <span className="absolute left-[29%] top-[15.2%] h-[5%] w-[3.6%] rounded-full border-[3px] border-ink bg-cream" />
      <span className="absolute left-[68%] top-[15.2%] h-[5%] w-[3.6%] rounded-full border-[3px] border-ink bg-cream" />
      <div className="absolute left-[11%] top-[31%] grid aspect-square w-[10%] place-items-center rounded-full border-2 border-cream">
        <span className="absolute left-1/2 top-[22%] h-[30%] w-[2px] bg-cream" /><span className="absolute left-1/2 top-[50%] h-[2px] w-[22%] bg-cream" />
      </div>
      <span className="absolute left-[37%] top-[25.5%] h-[4%] w-[2px] bg-muted/50" />
      <span className="absolute left-[62.5%] top-[25.5%] h-[4%] w-[2px] bg-muted/50" />
      <div className="absolute left-[28.5%] top-[29%] w-[43%] rounded-xl border-2 border-sun bg-surface px-2 py-1.5 sm:py-2.5 text-center">
        <p className="font-mono text-[10px] uppercase tracking-widest text-sunink">{label}</p>
        <p className="truncate font-display text-sm font-semibold sm:text-lg">{title}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/bubble-tea.svg" alt="" aria-hidden className="absolute left-[38%] top-[48%] h-[10%] w-auto rotate-[-6deg]" />
      <Mascot className="absolute left-[69%] top-[54.5%] h-[16%] w-auto" />
      <span className="absolute left-[34%] top-[58%] h-[2%] w-[30%] rounded-full bg-pink" />
      <span className="absolute left-[34%] top-[62%] h-[3%] w-[30%] rounded-full bg-pink" />
      <span className="absolute left-[37%] top-[65%] h-[5.5%] w-[1.5%] bg-muted/50" /><span className="absolute left-[59.5%] top-[65%] h-[5.5%] w-[1.5%] bg-muted/50" />
      <span className="absolute left-[84%] top-[27%] h-[3.5%] w-[7.5%] rounded-full bg-cream" />
      <span className="absolute left-[87.5%] top-[30%] h-[40%] w-[1%] bg-muted/70" />
      <span className="absolute left-[85.5%] top-[30%] h-[5%] w-[3.4%] rounded-full bg-sun/40 blur-[1px]" />
      <div className="absolute inset-x-0 top-[70.5%] h-[1.6%] bg-[repeating-linear-gradient(90deg,var(--color-sun)_0_18px,var(--color-surface)_18px_26px)]" />
      <div className="absolute inset-x-0 top-[72%] bottom-0 bg-raised" />
      <div className="absolute inset-x-0 bottom-[6%] h-[10%] bg-[repeating-linear-gradient(90deg,#9a9a9a_0_8px,transparent_8px_46px)]" />
      <div className="absolute inset-x-0 bottom-[10%] h-[1%] bg-[#9a9a9a]" /><div className="absolute inset-x-0 bottom-[6%] h-[1%] bg-[#9a9a9a]" />
    </div>
  );
}
