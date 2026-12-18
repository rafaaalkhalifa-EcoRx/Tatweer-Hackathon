import type { Status } from "../domain";

/** Status names exactly as defined in the EcoRx requirements. */
export const STATUS_LABEL: Record<"en" | "ar", Record<Status, string>> = {
  en: {
    submitted: "Submitted – awaiting review",
    under_assessment: "Under eligibility assessment",
    info_required: "Additional information required",
    eligible_referral: "Eligible for referral to an authorized partner",
    referred: "Referred to an authorized partner",
    not_eligible: "Not eligible",
    closed: "Closed",
  },
  ar: {
    submitted: "تم الإرسال – بانتظار المراجعة",
    under_assessment: "قيد تقييم الأهلية",
    info_required: "مطلوب معلومات إضافية",
    eligible_referral: "مؤهَّل للإحالة إلى شريك معتمد",
    referred: "أُحيل إلى شريك معتمد",
    not_eligible: "غير مؤهَّل",
    closed: "مُغلق",
  },
};

export const STATUS_SHORT: Record<"en" | "ar", Record<Status, string>> = {
  en: {
    submitted: "Submitted",
    under_assessment: "Under assessment",
    info_required: "Information needed",
    eligible_referral: "Eligible for referral",
    referred: "Referred",
    not_eligible: "Not eligible",
    closed: "Closed",
  },
  ar: {
    submitted: "تم الإرسال",
    under_assessment: "قيد التقييم",
    info_required: "مطلوب معلومات",
    eligible_referral: "مؤهَّل للإحالة",
    referred: "أُحيل",
    not_eligible: "غير مؤهَّل",
    closed: "مُغلق",
  },
};

export const ELIGIBLE_MEANING = {
  en: "“Eligible” means eligible for referral or further assessment. It does not mean that EcoRx has accepted, collected or approved the item for redistribution.",
  ar: "«مؤهَّل» تعني مؤهَّلاً للإحالة أو لمزيد من التقييم، ولا تعني أن EcoRx قد قبلت الغرض أو استلمته أو وافقت على إعادة توزيعه.",
};
