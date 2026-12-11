import type { SettingGroup } from "@/lib/settings";

export type SField = { name: string; label: string; type: "text" | "textarea" | "boolean" | "number" | "select" | "image"; help?: string; options?: { value: string; label: string }[]; max?: number };
export type SSection = { title?: string; hint?: string; fields: SField[] };

const pay = (k: string, title: string, bank = false): SSection => ({
  title,
  hint: k === "cod" ? undefined : "Customers pay manually and enter their transaction reference at checkout. You verify it and mark the order Paid. No online gateway is connected.",
  fields: [
    { name: `${k}.enabled`, label: "Enabled at checkout", type: "boolean" },
    ...(bank ? [{ name: `${k}.bankName`, label: "Bank name", type: "text" as const }] : []),
    ...(k === "cod" ? [] : [
      { name: `${k}.accountTitle`, label: "Account title", type: "text" as const },
      { name: `${k}.accountNumber`, label: "Account number", type: "text" as const },
    ]),
    ...(bank ? [{ name: `${k}.iban`, label: "IBAN", type: "text" as const }] : []),
    { name: `${k}.instructions`, label: "Instructions shown to customer", type: "textarea" },
  ],
});

export const SETTINGS_CONFIG: Record<SettingGroup, { title: string; subtitle?: string; sections: SSection[] }> = {
  store: {
    title: "Store Settings",
    sections: [
      { title: "Brand", fields: [
        { name: "name", label: "Store name", type: "text" },
        { name: "tagline", label: "Tagline", type: "text" },
        { name: "description", label: "Short description (footer)", type: "textarea" },
        { name: "logoUrl", label: "Logo", type: "image", help: "Upload your original logo. It is shown as-is, never recreated." },
      ] },
      { title: "Announcement bar", fields: [
        { name: "showAnnouncement", label: "Show announcement bar", type: "boolean" },
        { name: "welcomeText", label: "Welcome text", type: "text" },
        { name: "announcementText", label: "Free delivery / offer text", type: "text" },
      ] },
      { title: "Contact", fields: [
        { name: "email", label: "Email", type: "text" },
        { name: "phone", label: "Phone", type: "text" },
        { name: "address", label: "Address", type: "textarea" },
      ] },
      { title: "Social links", hint: "Full URLs, e.g. https://facebook.com/yourpage. Empty ones are hidden.", fields: [
        { name: "facebook", label: "Facebook", type: "text" }, { name: "instagram", label: "Instagram", type: "text" },
        { name: "youtube", label: "YouTube", type: "text" }, { name: "tiktok", label: "TikTok", type: "text" },
      ] },
    ],
  },
  whatsapp: {
    title: "WhatsApp Settings",
    sections: [{ fields: [
      { name: "enabled", label: "Show floating WhatsApp button", type: "boolean" },
      { name: "number", label: "WhatsApp number (with country code)", type: "text", help: "e.g. 923001234567" },
      { name: "message", label: "Default chat message", type: "textarea" },
      { name: "position", label: "Button position", type: "select", options: [{ value: "right", label: "Bottom right" }, { value: "left", label: "Bottom left" }] },
      { name: "showOnDesktop", label: "Show on desktop", type: "boolean" },
      { name: "showOnMobile", label: "Show on mobile", type: "boolean" },
    ] }],
  },
  payment: {
    title: "Payment Settings",
    subtitle: "Choose which payment methods customers see at checkout.",
    sections: [pay("cod", "Cash on Delivery"), pay("bankTransfer", "Bank Transfer", true), pay("jazzcash", "JazzCash"), pay("easypaisa", "Easypaisa")],
  },
  shipping: {
    title: "Shipping Settings",
    subtitle: "Zones and per-zone fees are managed under Shipping Zones.",
    sections: [{ fields: [
      { name: "defaultFee", label: "Fallback shipping fee (Rs.)", type: "number", help: "Used when no zone matches. 0 = free." },
      { name: "freeShippingMin", label: "Free shipping above order total (Rs.)", type: "number", help: "0 disables the free-shipping threshold." },
      { name: "estimatedDays", label: "Estimated delivery time", type: "text" },
      { name: "returnsText", label: "Returns note (checkout & product pages)", type: "text" },
    ] }],
  },
  seo: {
    title: "SEO Settings",
    sections: [{ fields: [
      { name: "siteTitle", label: "Default site title", type: "text" },
      { name: "titleTemplate", label: "Title template", type: "text", help: "Use %s where the page title goes." },
      { name: "description", label: "Default meta description", type: "textarea" },
      { name: "ogImage", label: "Default social share image", type: "image" },
    ] }],
  },
};
