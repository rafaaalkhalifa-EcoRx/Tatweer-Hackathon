"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QR({ value, size = 96, className }: { value: string; size?: number; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(value, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1f1b16", light: "#ffffff00" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [value]);
  return <div className={className} style={{ width: size, height: size }} role="img" aria-label={`QR code ${value}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
