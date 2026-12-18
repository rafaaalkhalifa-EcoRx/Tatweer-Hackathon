// Builds fake camera videos for the browser tests: a GS1 DataMatrix pack code, or a QR label.
// Usage: node tests/e2e/feeds.mjs pack <out.y4m>   |   node tests/e2e/feeds.mjs label <url> <out.y4m>
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import bwipjs from "bwip-js";

const [kind, a, b] = process.argv.slice(2);
const out = kind === "pack" ? a : b;
const opts =
  kind === "pack"
    ? { bcid: "gs1datamatrix", text: "(01)06291100145010(17)280531(10)AB12C(21)SN998" }
    : { bcid: "qrcode", text: a };
const png = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "erx-feed-")), "code.png");
fs.writeFileSync(png, await bwipjs.toBuffer({ scale: 8, paddingwidth: 20, paddingheight: 20, backgroundcolor: "FFFFFF", ...opts }));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-i", png, "-vf", "scale=640:480:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(oh-ih)/2:white,format=yuv420p", "-t", "3", "-r", "15", out]);
console.log(out);
