import type { Emirate } from "./types";

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODES: Record<Emirate, string> = {
  abu_dhabi: "AUH",
  dubai: "DXB",
  sharjah: "SHJ",
  ajman: "AJM",
  umm_al_quwain: "UAQ",
  ras_al_khaimah: "RAK",
  fujairah: "FUJ",
};

/** Item reference, e.g. ERX-DXB-7K2M9Q. Unambiguous characters only (no 0/O, 1/I). */
export function makeId(emirate: Emirate, rand: () => number = Math.random) {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPH[Math.floor(rand() * ALPH.length)];
  return `ERX-${CODES[emirate]}-${s}`;
}
