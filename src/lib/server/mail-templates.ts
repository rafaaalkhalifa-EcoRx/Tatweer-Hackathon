import "server-only";
import type { Status } from "../domain";
import { ELIGIBLE_MEANING, STATUS_LABEL } from "../strings/status";

export interface Mail {
  subject: string;
  html: string;
  text: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(en: { lines: string[]; cta?: [string, string] }, ar: { lines: string[]; cta?: [string, string] }): string {
  const block = (b: typeof en, dir: "ltr" | "rtl") => `
    <div dir="${dir}" style="text-align:${dir === "rtl" ? "right" : "left"};font-family:${dir === "rtl" ? "Tahoma," : ""}Arial,sans-serif;color:#1f1b16;font-size:15px;line-height:1.6">
      ${b.lines.map((l) => `<p style="margin:0 0 12px">${l}</p>`).join("")}
      ${b.cta ? `<p style="margin:20px 0"><a href="${esc(b.cta[1])}" style="background:#1d5c3f;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block">${esc(b.cta[0])}</a></p>` : ""}
    </div>`;
  return `<!doctype html><html><body style="margin:0;background:#f7f4ee;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#fdfbf7;border:1px solid #e5ddd0;border-radius:12px;padding:28px">
    <p style="margin:0 0 20px;font:600 18px Arial,sans-serif;color:#1d5c3f">EcoRx</p>
    ${block(en, "ltr")}
    <hr style="border:none;border-top:1px solid #e5ddd0;margin:24px 0">
    ${block(ar, "rtl")}
    <p style="margin:24px 0 0;font:12px Arial,sans-serif;color:#756c60">EcoRx · ecorx23@gmail.com</p>
  </div></body></html>`;
}

export function verifyEmail({ name, url }: { name: string; url: string }): Mail {
  const n = esc(name);
  return {
    subject: "Confirm your email for EcoRx · تأكيد بريدك الإلكتروني",
    html: layout(
      { lines: [`Hello ${n},`, "Please confirm this email address for your EcoRx account. The link works for 24 hours."], cta: ["Confirm email", url] },
      { lines: [`مرحباً ${n}،`, "يرجى تأكيد بريدك الإلكتروني لحسابك في EcoRx. الرابط صالح لمدة 24 ساعة."], cta: ["تأكيد البريد", url] },
    ),
    text: `Hello ${name},\nConfirm your EcoRx email (valid for 24 hours):\n${url}\n\nمرحباً ${name}،\nأكّد بريدك الإلكتروني (صالح 24 ساعة):\n${url}\n`,
  };
}

export function resetEmail({ name, url }: { name: string; url: string }): Mail {
  const n = esc(name);
  return {
    subject: "Reset your EcoRx password · إعادة تعيين كلمة المرور",
    html: layout(
      { lines: [`Hello ${n},`, "We received a request to reset your password. The link works once, for 60 minutes. If you did not ask for this, you can ignore this email."], cta: ["Choose a new password", url] },
      { lines: [`مرحباً ${n}،`, "وصلنا طلب لإعادة تعيين كلمة المرور. الرابط يعمل مرة واحدة ولمدة 60 دقيقة. إن لم تطلب ذلك فتجاهل هذه الرسالة."], cta: ["اختيار كلمة مرور جديدة", url] },
    ),
    text: `Hello ${name},\nReset your EcoRx password (one use, 60 minutes):\n${url}\nIf you did not ask for this, ignore this email.\n\nمرحباً ${name}،\nلإعادة تعيين كلمة المرور (مرة واحدة، 60 دقيقة):\n${url}\n`,
  };
}

export function statusEmail(p: { name: string; itemId: string; itemName: string; status: Status; note: string; url: string }): Mail {
  const en = STATUS_LABEL.en[p.status];
  const ar = STATUS_LABEL.ar[p.status];
  const eligible = p.status === "eligible_referral" || p.status === "referred";
  const enLines = [
    `Hello ${esc(p.name)},`,
    `The status of <strong>${esc(p.itemName)}</strong> (${esc(p.itemId)}) is now: <strong>${esc(en)}</strong>.`,
    ...(p.note ? [`Note from the reviewer: ${esc(p.note)}`] : []),
    ...(eligible ? [esc(ELIGIBLE_MEANING.en)] : []),
  ];
  const arLines = [
    `مرحباً ${esc(p.name)}،`,
    `أصبحت حالة <strong>${esc(p.itemName)}</strong> (${esc(p.itemId)}): <strong>${esc(ar)}</strong>.`,
    ...(p.note ? [`ملاحظة المراجع: ${esc(p.note)}`] : []),
    ...(eligible ? [esc(ELIGIBLE_MEANING.ar)] : []),
  ];
  return {
    subject: `EcoRx ${p.itemId}: ${en}`,
    html: layout({ lines: enLines, cta: ["View item", p.url] }, { lines: arLines, cta: ["عرض الغرض", p.url] }),
    text: [
      `Hello ${p.name},`,
      `The status of ${p.itemName} (${p.itemId}) is now: ${en}.`,
      p.note ? `Note from the reviewer: ${p.note}` : "",
      eligible ? ELIGIBLE_MEANING.en : "",
      p.url,
      "",
      `أصبحت حالة ${p.itemName} (${p.itemId}): ${ar}.`,
      p.note ? `ملاحظة المراجع: ${p.note}` : "",
    ]
      .filter((l, i, a) => l !== "" || a[i - 1] !== "")
      .join("\n"),
  };
}

const PARTNER_STATUS = {
  en: { approved: "approved", rejected: "not approved", suspended: "suspended", pending: "pending" },
  ar: { approved: "تمت الموافقة عليه", rejected: "لم تتم الموافقة عليه", suspended: "تم إيقافه مؤقتاً", pending: "قيد المراجعة" },
} as const;

export function partnerDecisionEmail(p: { name: string; organisation: string; status: keyof typeof PARTNER_STATUS.en; reason: string; url: string }): Mail {
  const en = PARTNER_STATUS.en[p.status];
  const ar = PARTNER_STATUS.ar[p.status];
  return {
    subject: `EcoRx partner application: ${en}`,
    html: layout(
      { lines: [`Hello ${esc(p.name)},`, `The partner application for <strong>${esc(p.organisation)}</strong> was ${esc(en)}.`, `Reason: ${esc(p.reason)}`], cta: ["Open partner portal", p.url] },
      { lines: [`مرحباً ${esc(p.name)}،`, `طلب الشراكة الخاص بـ <strong>${esc(p.organisation)}</strong> ${esc(ar)}.`, `السبب: ${esc(p.reason)}`], cta: ["فتح بوابة الشركاء", p.url] },
    ),
    text: [`Hello ${p.name},`, `The partner application for ${p.organisation} was ${en}.`, `Reason: ${p.reason}`, p.url].join("\n\n"),
  };
}

export function referralEmail(p: { name: string; organisation: string; itemId: string; itemName: string; url: string }): Mail {
  return {
    subject: `EcoRx referral ${p.itemId}`,
    html: layout(
      { lines: [`Hello ${esc(p.name)},`, `EcoRx referred <strong>${esc(p.itemName)}</strong> (${esc(p.itemId)}) to ${esc(p.organisation)} for your assessment. Please accept or decline it in the partner portal.`], cta: ["Open referral", p.url] },
      { lines: [`مرحباً ${esc(p.name)}،`, `أحالت EcoRx الغرض <strong>${esc(p.itemName)}</strong> (${esc(p.itemId)}) إلى ${esc(p.organisation)} لتقييمه. يرجى قبوله أو الاعتذار عنه في بوابة الشركاء.`], cta: ["فتح الإحالة", p.url] },
    ),
    text: [`Hello ${p.name},`, `EcoRx referred ${p.itemName} (${p.itemId}) to ${p.organisation} for your assessment. Please accept or decline it in the partner portal.`, p.url].join("\n\n"),
  };
}
