"use client";
import Image from "next/image";
import Link from "next/link";
import { animate, motion, useInView, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CountUp, EASE, Rise, stagger, useReduce } from "./motion";
import { useT } from "./providers";
import { Blister, DispensingLabel } from "./label";
import { linkBtn } from "./ui";
import { pathTone } from "./pathway";
import { computeStats, type Stats } from "@/lib/rules";
import { listRecords } from "@/lib/repo";
import { PATHWAYS } from "@/lib/types";


function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`mx-auto max-w-[1200px] px-6 pt-24 sm:pt-32 ${className}`}>{children}</section>;
}
function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="max-w-2xl text-[30px] font-medium leading-[1.15] text-ink sm:text-[40px] sm:tracking-[-0.02em]">{children}</h2>;
}

export function Hero() {
  const { t } = useT();
  const reduce = useReduce();
  const [reviewed, setReviewed] = useState(false);
  useEffect(() => {
    if (reduce) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReviewed(true);
      return;
    }
    const id = setTimeout(() => setReviewed(true), 2600);
    return () => clearTimeout(id);
  }, [reduce]);
  return (
    <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 pt-12 lg:min-h-[calc(100svh-64px)] lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="min-w-0">
        <h1 className="text-[40px] font-medium leading-[1.08] text-ink [overflow-wrap:break-word] sm:text-[56px] sm:tracking-[-0.03em] lg:text-[64px] rtl:leading-[1.35]">
          {t.hero.title}
        </h1>
        <p className="mt-6 max-w-[34rem] text-[19px] leading-[1.55] text-ink-2">{t.hero.lead}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/register" className={linkBtn.primary}>
            {t.hero.cta}
          </Link>
          <Link href="/track" className={linkBtn.secondary}>
            {t.hero.cta2}
          </Link>
        </div>
      </motion.div>

      {/* the moment: a blister on the counter with its dispensing label */}
      <motion.figure aria-label="A blister pack with its EcoRx return label"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.08 }}
        className="relative h-[520px] overflow-hidden rounded-[20px] bg-raised sm:h-[540px]"
        dir="ltr"
      >
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-sunk/70" />
        <motion.div
          initial={reduce ? false : { y: -60, rotate: -20, opacity: 0 }}
          animate={{ y: 0, rotate: -9, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
          className="absolute left-[6%] top-[5%] w-[40%] max-w-[240px] sm:left-[8%] sm:top-[8%] sm:w-[42%]"
        >
          <Blister className="w-full drop-shadow-[0_18px_24px_rgba(31,27,22,0.18)]" />
        </motion.div>
        <motion.div
          whileHover={{ y: -4, rotate: 1.5 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="absolute bottom-[4%] right-[4%] w-[84%] max-w-[340px] rotate-[2.5deg] sm:bottom-[7%] sm:right-[6%] sm:w-[64%]"
        >
          <DispensingLabel
            print={0.7}
            notch="var(--color-raised)"
            qrUrl="https://ecorx-aldhafra.vercel.app/track/ERX-AUH-7KQ2MP"
            d={{
              id: "ERX-AUH-7KQ2MP",
              name: t.dir === "rtl" ? "أموكسيسيلين 500 ملغ" : "Amoxicillin 500 mg",
              category: t.opts.category.anti_infective,
              form: t.opts.form.capsule,
              qty: "9",
              expiry: "2027-09",
              condition: t.opts.condition.unused,
              area: `${t.opts.area.ruwais}, ${t.opts.emirate.abu_dhabi}`,
              pathway: reviewed ? "recovery" : "assessment",
            }}
          />
        </motion.div>
      </motion.figure>
    </section>
  );
}

export function Problem() {
  const { t } = useT();
  return (
    <Section>
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div>
          <H2>{t.problem.title}</H2>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">{t.problem.lead}</p>
        </div>
        <div>
          <dl className="divide-y divide-line border-y border-line">
            {t.problem.stats.map(([n, l]) => (
              <div key={n} className="grid grid-cols-[7.5rem_1fr] items-baseline gap-4 py-5 sm:grid-cols-[9rem_1fr]">
                <dt className="tnum text-[32px] font-medium text-ink sm:text-[40px]" dir="ltr">
                  <CountUp value={parseFloat(n)} decimals={1} suffix="%" />
                </dt>
                <dd className="text-[15px] text-ink-2">{l}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-ink-3">{t.problem.statsNote}</p>
        </div>
      </div>
      <Rise className="mt-16">
      <figure className="grid overflow-hidden rounded-[20px] bg-card ring-1 ring-line md:h-[400px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Image src="/img/cabinet.webp" alt="A home medicine cabinet crowded with bottles and boxes" width={677} height={941} className="h-64 w-full object-cover md:h-[400px]" />
        <div className="flex flex-col justify-center p-8 sm:p-12">
          <blockquote className="text-[22px] leading-snug text-ink sm:text-[26px]">{t.problem.quote}</blockquote>
          <figcaption className="mt-5 text-[15px] text-ink-3">{t.problem.quoteBy}</figcaption>
        </div>
      </figure>
      </Rise>
    </Section>
  );
}

const TOWNS: { key: "madinat_zayed" | "ruwais" | "dhannah" | "ghayathi" | "liwa" | "mirfa" | "sila" | "delma"; lat: number; lon: number }[] = [
  { key: "madinat_zayed", lat: 23.684, lon: 53.705 },
  { key: "ruwais", lat: 24.11, lon: 52.73 },
  { key: "dhannah", lat: 24.19, lon: 52.58 },
  { key: "ghayathi", lat: 23.843, lon: 52.81 },
  { key: "liwa", lat: 23.12, lon: 53.77 },
  { key: "mirfa", lat: 24.1, lon: 53.44 },
  { key: "sila", lat: 24.03, lon: 51.76 },
  { key: "delma", lat: 24.51, lon: 52.31 },
];
function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}

function SvgCount({ to, suffix, delay }: { to: number; suffix: string; delay: number }) {
  const ref = useRef<SVGTSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReduce();
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = `${to} ${suffix}`;
      return;
    }
    const c = animate(0, to, { duration: 1, delay, ease: EASE, onUpdate: (v) => (el.textContent = `${Math.round(v)} ${suffix}`) });
    return () => c.stop();
  }, [inView, to, suffix, delay, reduce]);
  return <tspan ref={ref}>{`0 ${suffix}`}</tspan>;
}

function DhafraMap() {
  const { t } = useT();
  const reduce = useReduce();
  const W = 720;
  const H = 400;
  const proj = (lat: number, lon: number) => [((lon - 51.45) / (54.2 - 51.45)) * (W - 80) + 40, ((24.75 - lat) / (24.75 - 22.9)) * (H - 80) + 40] as const;
  const hub = TOWNS[0];
  const [hx, hy] = proj(hub.lat, hub.lon);
  const labelAbove = new Set(["delma", "mirfa"]);
  return (
    <figure className="overflow-hidden rounded-[20px] bg-[#efe6d4] ring-1 ring-line" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={t.dhafra.mapLabel}>
        {/* the Gulf as a calm band along the north */}
        <path d={`M0,0 H${W} V70 C${W * 0.8},96 ${W * 0.62},64 ${W * 0.45},92 C${W * 0.3},112 ${W * 0.16},84 0,104 Z`} fill="#dfe4dc" />
        <text x="32" y="40" fill="#6f7a70" fontSize="13">
          {t.dhafra.gulf}
        </text>
        {TOWNS.slice(1).map((town) => {
          const [x, y] = proj(town.lat, town.lon);
          const dist = km(hub, town);
          return (
            <motion.path
              key={town.key}
              d={`M${hx},${hy} L${x},${y}`}
              stroke="#1d5c3f"
              strokeOpacity="0.45"
              strokeWidth="1.4"
              fill="none"
              initial={reduce ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.4 + dist / 300, delay: 0.3, ease: EASE }}
            />
          );
        })}
        {TOWNS.map((town, i) => {
          const [x, y] = proj(town.lat, town.lon);
          const hubPoint = i === 0;
          const above = labelAbove.has(town.key);
          const side = town.key === "dhannah";
          return (
            <motion.g
              key={town.key}
              initial={reduce ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.4, delay: hubPoint ? 0.1 : 0.3 + (0.4 + km(hub, town) / 300) * 0.8 }}
            >
              {hubPoint && !reduce && (
                <motion.circle cx={x} cy={y} r={6} fill="none" stroke="#1d5c3f" initial={{ r: 6, opacity: 0.5 }} whileInView={{ r: 22, opacity: 0 }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.2, ease: EASE }} />
              )}
              <circle cx={x} cy={y} r={hubPoint ? 6 : 4} fill={hubPoint ? "#1d5c3f" : "#fdfbf7"} stroke="#1d5c3f" strokeWidth={hubPoint ? 0 : 1.5} />
              <text x={side ? x - 12 : x} y={side ? y - 2 : above ? y - 24 : y + 20} textAnchor={side ? "end" : "middle"} fill="#1f1b16" fontSize="13">
                {t.opts.area[town.key]}
              </text>
              {!hubPoint && (
                <text x={side ? x - 12 : x} y={side ? y + 13 : above ? y - 10 : y + 34} textAnchor={side ? "end" : "middle"} fill="#756c60" fontSize="12" fontFamily="var(--font-mono)">
                  <SvgCount to={km(hub, town)} suffix={t.dhafra.km} delay={0.3 + (0.4 + km(hub, town) / 300) * 0.8} />
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>
      <figcaption className="border-t border-line px-6 py-3 text-sm text-ink-2" dir={t.dir}>
        {t.dhafra.mapLabel}
      </figcaption>
    </figure>
  );
}

export function Dhafra() {
  const { t } = useT();
  return (
    <Section>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
        <H2>{t.dhafra.title}</H2>
        <p className="max-w-xl text-[17px] leading-relaxed text-ink-2">{t.dhafra.lead}</p>
      </div>
      <Rise className="mt-12">
        <DhafraMap />
      </Rise>
      <dl className="mt-8 grid gap-8 sm:grid-cols-3">
        {t.dhafra.facts.map(([n, l]) => (
          <div key={n}>
            <dt className="tnum text-[32px] font-medium text-ink">
              <bdi>{n}</bdi>
            </dt>
            <dd className="mt-1 text-[15px] text-ink-2">{l}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function StepNum({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const on = useTransform(progress, [i / 4, i / 4 + 0.08], [0, 1]);
  const bg = useTransform(on, (v) => `color-mix(in srgb, var(--color-accent) ${v * 100}%, var(--color-sunk))`);
  const fg = useTransform(on, (v) => (v > 0.5 ? "#fff" : "var(--color-ink-2)"));
  return (
    <motion.span style={{ backgroundColor: bg, color: fg }} className="grid h-8 w-8 place-items-center rounded-full font-mono text-sm">
      {i + 1}
    </motion.span>
  );
}

export function HowItWorks() {
  const { t } = useT();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <Section>
      <H2>{t.how.title}</H2>
      <div className="relative mt-12">
        <div className="h-0.5 overflow-hidden rounded-full bg-sunk">
          <motion.div style={{ scaleX, originX: t.dir === "rtl" ? 1 : 0 }} className="h-full bg-accent" />
        </div>
      <ol ref={ref} className="mt-4 grid gap-px overflow-hidden rounded-[20px] bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-4">
        {t.how.steps.map(([h, b], i) => (
          <li key={h} className="bg-card p-6 sm:p-8">
            <StepNum i={i} progress={scrollYProgress} />
            <h3 className="mt-6 text-[19px] font-medium text-ink">{h}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{b}</p>
          </li>
        ))}
      </ol>
      </div>
    </Section>
  );
}

export function Pathways() {
  const { t } = useT();
  return (
    <Section>
      <H2>{t.paths.title}</H2>
      <motion.ul variants={stagger.parent} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }} className="mt-12 divide-y divide-line border-y border-line">
        {PATHWAYS.map((p) => (
          <motion.li variants={stagger.child} key={p} className="group grid gap-2 py-6 md:grid-cols-[1fr_1fr] md:items-baseline md:gap-12">
            <span className="flex items-baseline gap-3 text-[17px] text-ink">
              <span className="h-2.5 w-2.5 shrink-0 translate-y-[-1px] rounded-[3px] transition-transform duration-200 group-hover:scale-125" style={{ background: pathTone[p].hex }} aria-hidden />
              {t.paths[p]}
            </span>
            <span className="text-[15px] text-ink-2">{t.paths[`${p}Desc` as const]}</span>
          </motion.li>
        ))}
      </motion.ul>
      <p className="mt-4 text-[15px] text-ink-3">{t.paths.note}</p>
    </Section>
  );
}

export function LiveStats() {
  const { t, emirate } = useT();
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    listRecords()
      .then((r) => setS(computeStats(emirate === "all" ? r : r.filter((x) => x.emirate === emirate))))
      .catch(() => {});
  }, [emirate]);
  const items: [string, number | undefined][] = [
    [t.live.records, s?.total],
    [t.live.units, s?.quantity],
    [t.live.assess, s?.byPathway.assessment.records],
    [t.live.disp, s?.byPathway.disposal.records],
  ];
  return (
    <Section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <H2>{emirate === "all" ? t.live.title : t.live.titleIn.replace("{e}", t.opts.emirate[emirate])}</H2>
        <Link href="/impact" className="text-[15px] text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent">
          {t.live.cta}
        </Link>
      </div>
      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-line ring-1 ring-line lg:grid-cols-4">
        {items.map(([l, n]) => (
          <div key={l} className="bg-card p-6">
            <dt className="text-[15px] text-ink-2">{l}</dt>
            <dd className="tnum mt-3 text-[32px] font-medium text-ink">{n === undefined ? "—" : <CountUp value={n} />}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function FinalCta() {
  const { t } = useT();
  return (
    <Section>
      <Rise className="grid overflow-hidden rounded-[20px] bg-accent text-white md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-center p-8 sm:p-12">
          <h2 className="text-[30px] font-medium leading-tight sm:text-[40px]">{t.final.title}</h2>
          <p className="mt-3 text-[17px] text-white/75">{t.final.lead}</p>
          <div className="mt-8">
            <Link href="/register" className="inline-flex h-11 items-center rounded-[10px] bg-card px-5 text-[15px] text-ink transition-colors duration-150 hover:bg-raised">
              {t.final.cta}
            </Link>
          </div>
        </div>
        <Image src="/img/booth.webp" alt="EcoRx volunteers collecting medicines at a community booth" width={677} height={863} className="h-64 w-full object-cover object-right md:h-full" />
      </Rise>
    </Section>
  );
}
