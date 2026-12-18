import Image from "next/image";

export function Logo({ sub }: { sub?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Image src="/img/mark.png" alt="" width={128} height={212} className="h-7 w-auto" priority />
      <span className="text-[17px] font-medium text-ink">EcoRx</span>
      {sub && <span className="text-[15px] text-ink-3">{sub}</span>}
    </span>
  );
}
