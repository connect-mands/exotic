import { resolveSlugFromHost } from "@/lib/request-host";

export const GOOGLE_ADS_ID = "AW-17728878047";

/** Bhutan lead action. Used for hosts that are not in the Kerala or Andaman domain map. */
export const BHUTAN_LEAD_CONVERSION_SEND_TO =
  "AW-17728878047/x78kCJL2m-gcEN_r5IVC";

export const KERALA_LEAD_CONVERSION_SEND_TO =
  "AW-17728878047/PsurCIOr9sAdEN_r5IVC";

export const ANDAMAN_LEAD_CONVERSION_SEND_TO =
  "AW-17728878047/nJNKCIf09cAdEN_r5IVC";

/** Previous export name. Still the Bhutan lead action, not a label for every domain. */
export const LEAD_FORM_CONVERSION_SEND_TO = BHUTAN_LEAD_CONVERSION_SEND_TO;

const PAGE_VIEW_CONVERSION_SEND_TO =
  "AW-17728878047/s0JSCPaj3L8bEN_r5IVC";

const LEAD_CONVERSION_SEND_TOS = new Set([
  BHUTAN_LEAD_CONVERSION_SEND_TO,
  KERALA_LEAD_CONVERSION_SEND_TO,
  ANDAMAN_LEAD_CONVERSION_SEND_TO,
  PAGE_VIEW_CONVERSION_SEND_TO,
]);

export type LeadCustomerData = {
  email?: string;
  phone?: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Kerala and Andaman hosts come from domainToSlug.
 * Every other host, including the Bhutan site, keeps the existing Bhutan label.
 * localhost and 127.0.0.1 are mapped to Andaman in that same table.
 */
export function leadFormConversionSendTo(host: string): string {
  const slug = resolveSlugFromHost(host);
  if (slug === "kerala") return KERALA_LEAD_CONVERSION_SEND_TO;
  if (slug === "andaman") return ANDAMAN_LEAD_CONVERSION_SEND_TO;
  return BHUTAN_LEAD_CONVERSION_SEND_TO;
}

/** Trimmed lowercase email, or undefined when the visitor left it blank. */
export function normalizeLeadEmail(email: string | undefined): string | undefined {
  const normalized = email?.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return undefined;
  }
  return normalized;
}

/** E.164 Indian mobile. Only a verified 10-digit number is sent. */
export function normalizeLeadPhone(phone: string | undefined): string | undefined {
  const digits = phone?.replace(/\D/g, "") ?? "";
  const local = digits.length > 10 ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(local)) return undefined;
  return `+91${local}`;
}

export function trackLeadFormConversion(customer?: LeadCustomerData): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag !== "function") return;

  const email = normalizeLeadEmail(customer?.email);
  const phoneNumber = normalizeLeadPhone(customer?.phone);
  if (email || phoneNumber) {
    window.gtag("set", "user_data", {
      ...(email ? { email } : {}),
      ...(phoneNumber ? { phone_number: phoneNumber } : {}),
    });
  }

  window.gtag("event", "conversion", {
    send_to: leadFormConversionSendTo(window.location.hostname),
    value: 1.0,
    currency: "INR",
  });
}

/**
 * WhatsApp clicks stay off the lead-form and page-view conversion actions.
 * A Google Ads conversion is sent only when a separate label is configured.
 */
export function trackWhatsAppConversion(): void {
  if (typeof window === "undefined") return;

  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({
    event: "whatsapp_click",
    event_category: "lead",
    event_label: "whatsapp_popup",
  });

  if (typeof window.gtag !== "function") return;

  window.gtag("event", "generate_lead", {
    method: "whatsapp",
  });

  const sendTo = whatsAppConversionSendTo();
  if (!sendTo) return;

  window.gtag("event", "conversion", { send_to: sendTo });
}

function whatsAppConversionSendTo(): string | undefined {
  const sendTo = process.env.NEXT_PUBLIC_GOOGLE_ADS_SEND_TO;
  if (!sendTo?.includes("/")) return undefined;
  if (LEAD_CONVERSION_SEND_TOS.has(sendTo)) return undefined;
  return sendTo;
}
