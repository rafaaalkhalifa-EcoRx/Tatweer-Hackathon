"use client";
import { useEffect, useRef, useState } from "react";
import { FormAlert, TextInput } from "./form";
import { useS } from "./providers";
import { Btn } from "./ui";
import { scanStrings } from "@/lib/strings/scan";

type Mode = "pack" | "label";

/**
 * Camera scanner for GS1 DataMatrix pack codes and EcoRx QR labels, with a typed fallback.
 * The decoder loads only when the dialog opens. onCode returns false when the text is not usable.
 */
export function Scanner({ mode, onCode, onClose }: { mode: Mode; onCode: (text: string) => boolean; onClose: () => void }) {
  const s = useS(scanStrings);
  const video = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"starting" | "looking" | "nocamera" | "denied">("starting");
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const accept = useRef(onCode);
  useEffect(() => {
    accept.current = onCode;
  }, [onCode]);

  useEffect(() => {
    // Focus moves into the dialog and returns to the button that opened it.
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialog.current) return;
      const f = dialog.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), a[href]");
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", esc);
    let stop: (() => void) | null = null;
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setState("nocamera");
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, mode === "pack" ? [BarcodeFormat.DATA_MATRIX, BarcodeFormat.QR_CODE] : [BarcodeFormat.QR_CODE]);
        const reader = new BrowserMultiFormatReader(hints);
        if (cancelled || !video.current) return;
        const controls = await reader.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current, (result, error, ctl) => {
          if (result) {
            if (accept.current(result.getText())) ctl.stop();
            else setErr(s.unreadable[mode]);
            return;
          }
          // Not finding a code in a frame is normal; anything else stops the camera, so offer typing instead.
          if (error && !["NotFoundException", "ChecksumException", "FormatException"].includes(error.name) && !cancelled) {
            ctl.stop();
            setState("nocamera");
          }
        });
        stop = () => controls.stop();
        if (cancelled) stop();
        else setState("looking");
      } catch (e) {
        if (!cancelled) setState((e as Error)?.name === "NotAllowedError" ? "denied" : "nocamera");
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
      document.removeEventListener("keydown", esc);
      opener?.focus?.();
    };
  }, [mode, onClose, s.unreadable]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="scan-title">
      <div ref={dialog} className="w-full max-w-[480px] rounded-t-2xl bg-page p-5 shadow-[0_0_60px_-20px_rgba(31,27,22,0.5)] sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id="scan-title" className="text-[19px] text-ink">
            {s.title[mode]}
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} className="inline-flex h-9 items-center rounded-[10px] border border-line-2 bg-card px-3 text-[15px] text-ink hover:bg-raised">
            {s.close}
          </button>
        </div>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{mode === "pack" ? s.packHint : s.labelHint}</p>
        {state === "starting" || state === "looking" ? (
          <div className="relative mt-4 overflow-hidden rounded-xl bg-ink">
            <video ref={video} className="aspect-[4/3] w-full object-cover" muted playsInline aria-label={s.looking} />
            <div className="pointer-events-none absolute inset-[22%] rounded-lg border-2 border-white/80" aria-hidden />
            <p className="absolute inset-x-0 bottom-0 bg-ink/60 px-3 py-2 text-center text-[13px] text-white" aria-live="polite">
              {state === "starting" ? s.starting : s.looking}
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <FormAlert tone="info">{state === "denied" ? s.denied : s.noCamera}</FormAlert>
          </div>
        )}
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setErr(null);
            if (!accept.current(typed)) setErr(s.unreadable[mode]);
          }}
        >
          <TextInput label={s.typeLabel[mode]} placeholder={s.typePlaceholder[mode]} value={typed} onChange={(e) => setTyped(e.target.value)} dir="ltr" autoComplete="off" spellCheck={false} maxLength={200} />
          {err && <FormAlert>{err}</FormAlert>}
          <Btn type="submit" variant="secondary" disabled={!typed.trim()}>
            {s.use}
          </Btn>
        </form>
      </div>
    </div>
  );
}
