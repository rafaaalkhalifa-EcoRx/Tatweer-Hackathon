"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useT } from "./providers";
import { Logo } from "./logo";
import { IMenu, IX } from "./icons";
import { EmiratePicker } from "./emirate";

const links = [
  { href: "/", key: "home" },
  { href: "/register", key: "register" },
  { href: "/admin", key: "admin" },
  { href: "/impact", key: "impact" },
  { href: "/track", key: "track" },
] as const;

export function Navbar() {
  const { t, toggle, lang } = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page/95 backdrop-blur-sm">
      <nav className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-6">
        <div className="flex items-center gap-1">
          <Link href="/" className="rounded-md" aria-label="EcoRx">
            <Logo />
          </Link>
          <span className="mx-2 hidden h-5 w-px bg-line-2 sm:block" aria-hidden />
          <span className="hidden sm:block">
            <EmiratePicker />
          </span>
        </div>
        <ul className="hidden items-center gap-1 whitespace-nowrap lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active(l.href) ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 text-[15px] transition-colors duration-150 ${
                  active(l.href) ? "bg-raised text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {t.nav[l.key]}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            lang={lang === "en" ? "ar" : "en"}
            className="h-9 rounded-lg px-3 text-[15px] text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
            aria-label={lang === "en" ? "التبديل إلى العربية" : "Switch to English"}
          >
            {t.lang}
          </button>
          <Link
            href="/register"
            className="hidden h-9 items-center whitespace-nowrap rounded-lg bg-ink px-4 text-[15px] text-card transition-colors duration-150 hover:bg-accent-ink xl:inline-flex"
          >
            {t.nav.cta}
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 hover:bg-raised lg:hidden"
            aria-expanded={open}
            aria-label={open ? t.nav.close : t.nav.menu}
          >
            {open ? <IX size={18} /> : <IMenu size={18} />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="border-t border-line bg-page px-4 py-3 lg:hidden"
          >
            <li className="mb-2 sm:hidden">
              <EmiratePicker />
            </li>
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`flex h-11 items-center rounded-lg px-3 text-base ${active(l.href) ? "bg-raised text-ink" : "text-ink-2"}`}
                >
                  {t.nav[l.key]}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}

export function Footer() {
  const { t } = useT();
  return (
    <footer className="mt-32 border-t border-line">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-12 md:grid-cols-[1fr_1.4fr]">
        <div>
          <Logo />
          <p className="mt-3 text-[15px] text-ink-2">{t.footer.tagline}</p>
          <p className="mt-6 text-sm text-ink-3">{t.footer.emirates}</p>
          <p className="mt-1 text-sm text-ink-3">{t.footer.event}</p>
          <a href="mailto:ecorx23@gmail.com" className="mt-1 inline-block text-sm text-ink-2 underline decoration-line-2 underline-offset-4 hover:text-ink">
            ecorx23@gmail.com
          </a>
        </div>
        <div className="space-y-6 text-sm">
          <p className="max-w-xl leading-relaxed text-ink-2">{t.footer.disclaimer}</p>
          <div>
            <p className="text-ink">{t.footer.sources}</p>
            <p className="mt-1 max-w-xl leading-relaxed text-ink-3">{t.footer.sourceList}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
