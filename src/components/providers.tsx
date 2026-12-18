"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { dicts, type Dict, type Lang } from "@/lib/i18n";
import { EMIRATES, type Emirate } from "@/lib/types";

export type EmirateChoice = Emirate | "all";

interface LangCtx {
  lang: Lang;
  t: Dict;
  toggle: () => void;
  emirate: EmirateChoice;
  setEmirate: (e: EmirateChoice) => void;
}
const Ctx = createContext<LangCtx>({ lang: "en", t: dicts.en, toggle: () => {}, emirate: "all", setEmirate: () => {} });
export const useT = () => useContext(Ctx);

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [emirate, setEmirateState] = useState<EmirateChoice>("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("erx-lang") as Lang | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "ar" || saved === "en") setLang(saved);
      const em = localStorage.getItem("erx-emirate");
      if (em && (EMIRATES as readonly string[]).includes(em)) setEmirateState(em as Emirate);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dicts[lang].dir;
  }, [lang]);

  const toggle = useCallback(() => {
    setLang((l) => {
      const n = l === "en" ? "ar" : "en";
      try {
        localStorage.setItem("erx-lang", n);
      } catch {}
      return n;
    });
  }, []);

  const setEmirate = useCallback((e: EmirateChoice) => {
    setEmirateState(e);
    try {
      localStorage.setItem("erx-emirate", e);
    } catch {}
  }, []);

  const value = useMemo(() => ({ lang, t: dicts[lang], toggle, emirate, setEmirate }), [lang, toggle, emirate, setEmirate]);
  return (
    <Ctx.Provider value={value}>
      <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </MotionConfig>
    </Ctx.Provider>
  );
}

/** Picks the current language from a { en, ar } strings module. */
export function useS<T>(s: { en: T; ar: T }): T {
  return s[useContext(Ctx).lang];
}
