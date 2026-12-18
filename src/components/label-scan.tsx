"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { parseLabel } from "@/lib/gs1";
import { scanStrings } from "@/lib/strings/scan";
import { useS } from "./providers";
import { Scanner } from "./scanner";
import { Btn } from "./ui";

/** Opens the item behind a scanned EcoRx label, in whatever view the person is allowed to see. */
export function LabelScanButton({ className }: { className?: string }) {
  const sc = useS(scanStrings);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const onCode = useCallback(
    (text: string) => {
      const ref = parseLabel(text);
      if (!ref) return false;
      setOpen(false);
      router.push(`/r/${ref}`);
      return true;
    },
    [router],
  );
  return (
    <>
      <Btn variant="secondary" className={className} onClick={() => setOpen(true)}>
        {sc.labelButton}
      </Btn>
      {open && <Scanner mode="label" onCode={onCode} onClose={close} />}
    </>
  );
}
