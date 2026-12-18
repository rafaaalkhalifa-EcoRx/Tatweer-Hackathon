"use client";
import { useT, type EmirateChoice } from "./providers";
import { DHAFRA_AREAS, EMIRATE_AREAS, EMIRATES, type Area, type Emirate } from "@/lib/types";
import type { Dict } from "@/lib/i18n";

export function placeLabel(t: Dict, emirate: Emirate, area: Area) {
  if (area === "other") return t.opts.emirate[emirate];
  return `${t.opts.area[area]}, ${t.opts.emirate[emirate]}`;
}

/** Quiet native select used in the header and in filters. */
export function EmiratePicker({ className = "", value, onChange, allLabel }: { className?: string; value?: EmirateChoice; onChange?: (e: EmirateChoice) => void; allLabel?: string }) {
  const { t, emirate, setEmirate } = useT();
  const v = value ?? emirate;
  const set = onChange ?? setEmirate;
  return (
    <span className={`relative inline-flex items-center ${className}`}>
      <select
        value={v}
        onChange={(e) => set(e.target.value as EmirateChoice)}
        aria-label={t.emirate.label}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-[#968b7b] bg-card pe-8 ps-3 text-[15px] text-ink transition-[background-color,box-shadow] duration-150 hover:bg-raised focus-visible:shadow-[0_0_0_3px_rgba(29,92,63,0.25)]"
      >
        <option value="all">{allLabel ?? t.emirate.all}</option>
        {EMIRATES.map((e) => (
          <option key={e} value={e}>
            {t.opts.emirate[e]}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" className="pointer-events-none absolute end-3 text-ink-3" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}

/** Area options for one emirate, with the Al Dhafra towns grouped under Abu Dhabi. */
export function AreaOptions({ emirate }: { emirate: Emirate }) {
  const { t } = useT();
  const list = EMIRATE_AREAS[emirate] as readonly Area[];
  if (emirate === "abu_dhabi") {
    const main = list.filter((a) => !(DHAFRA_AREAS as readonly string[]).includes(a));
    return (
      <>
        {main.map((a) => (
          <option key={a} value={a}>
            {t.opts.area[a]}
          </option>
        ))}
        <optgroup label={t.emirate.dhafraGroup}>
          {DHAFRA_AREAS.map((a) => (
            <option key={a} value={a}>
              {t.opts.area[a]}
            </option>
          ))}
        </optgroup>
        <option value="other">{t.opts.area.other}</option>
      </>
    );
  }
  return (
    <>
      {list.map((a) => (
        <option key={a} value={a}>
          {t.opts.area[a]}
        </option>
      ))}
      <option value="other">{t.opts.area.other}</option>
    </>
  );
}
