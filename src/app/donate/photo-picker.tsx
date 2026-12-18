"use client";
import { useRef, useState } from "react";
import { useS } from "@/components/providers";
import { resizeImage } from "@/lib/client/image-resize";
import { MAX_PHOTOS_PER_ITEM } from "@/lib/photo-rules";
import { donateStrings } from "@/lib/strings/donate";
import type { PhotoRef } from "./draft";

export const photoSrc = (p: PhotoRef) => (p.preview.startsWith("blob:") ? p.preview : `/api/photos?p=${encodeURIComponent(p.pathname)}`);

export function PhotoPicker({ photos, onChange, name = "" }: { photos: PhotoRef[]; onChange: (p: PhotoRef[]) => void; name?: string }) {
  const s = useS(donateStrings);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_PHOTOS_PER_ITEM - photos.length;

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files).slice(0, room);
    if (files.length > room) setError(s.photos.max);
    setBusy(list.length);
    const added: PhotoRef[] = [];
    for (const f of list) {
      let blob: Blob;
      try {
        blob = await resizeImage(f);
      } catch {
        setError(s.photos.unreadable);
        setBusy((b) => b - 1);
        continue;
      }
      try {
        const res = await fetch("/api/uploads", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob, credentials: "same-origin" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.pathname) {
          const code = data?.error as keyof typeof s.photos | undefined;
          setError(code && typeof s.photos[code] === "string" ? (s.photos[code] as string) : s.photos.failed);
        } else added.push({ pathname: data.pathname, preview: URL.createObjectURL(blob) });
      } catch {
        setError(s.photos.failed);
      }
      setBusy((b) => b - 1);
    }
    if (added.length) onChange([...photos, ...added]);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <p className="text-[15px] text-ink">{s.photos.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink-3">{s.photos.hint}</p>
      <ul className="mt-3 flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <li key={p.pathname} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoSrc(p)} alt={s.photos.alt.replace("{n}", String(i + 1)).replace("{name}", name)} className="h-24 w-24 rounded-[10px] border border-line object-cover" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((x) => x.pathname !== p.pathname))}
              aria-label={s.photos.remove.replace("{n}", String(i + 1))}
              className="absolute -end-2 -top-2 grid h-7 w-7 place-items-center rounded-full border border-line-2 bg-card text-ink-2 shadow-sm hover:text-dispose"
            >
              <span aria-hidden>×</span>
            </button>
          </li>
        ))}
        {Array.from({ length: busy }, (_, i) => (
          <li key={`busy-${i}`} className="grid h-24 w-24 place-items-center rounded-[10px] border border-dashed border-line-2 text-[13px] text-ink-3" aria-live="polite">
            {s.photos.uploading}
          </li>
        ))}
        {room > 0 && busy === 0 && (
          <li>
            <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-[10px] border border-dashed border-[#968b7b] px-2 text-center text-[13px] text-ink-2 transition-colors duration-150 hover:border-ink-2 hover:text-ink focus-within:outline focus-within:outline-2 focus-within:outline-accent">
              {s.photos.add}
              <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
            </label>
          </li>
        )}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-sm text-dispose">
          {error}
        </p>
      )}
    </div>
  );
}
