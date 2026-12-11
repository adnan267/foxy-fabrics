import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export type PayMethodCfg = { enabled: boolean; accountTitle?: string; accountNumber?: string; bankName?: string; iban?: string; instructions?: string };

export const DEFAULT_SETTINGS = {
  store: {
    name: "Foxy Fabrics",
    tagline: "Style • Comfort • Elegance",
    description: "Premium bathrobes, winter bedsheets and suiting for the whole home and wardrobe.",
    welcomeText: "Welcome to Foxy Fabrics",
    announcementText: "Free Delivery All Over Pakistan",
    showAnnouncement: true,
    email: "",
    phone: "",
    address: "",
    logoUrl: "/logo.png",
    facebook: "",
    instagram: "",
    youtube: "",
    tiktok: "",
    currency: "PKR",
  },
  whatsapp: {
    enabled: true,
    number: "",
    message: "Hello Foxy Fabrics, I need help with an order.",
    position: "right" as "left" | "right",
    showOnMobile: true,
    showOnDesktop: true,
  },
  payment: {
    cod: { enabled: true, instructions: "Pay in cash when your order is delivered." } as PayMethodCfg,
    bankTransfer: { enabled: false, bankName: "", accountTitle: "", accountNumber: "", iban: "", instructions: "Transfer the total to the account below and enter the transaction reference at checkout." } as PayMethodCfg,
    jazzcash: { enabled: false, accountTitle: "", accountNumber: "", instructions: "Send the total to the JazzCash account below and enter the transaction ID at checkout." } as PayMethodCfg,
    easypaisa: { enabled: false, accountTitle: "", accountNumber: "", instructions: "Send the total to the Easypaisa account below and enter the transaction ID at checkout." } as PayMethodCfg,
  },
  shipping: {
    defaultFee: 0,
    freeShippingMin: 0,
    estimatedDays: "3-5 working days",
    returnsText: "Easy returns within 7 days of delivery.",
  },
  seo: {
    siteTitle: "Foxy Fabrics | Premium Fabrics, Bedding & Suits in Pakistan",
    titleTemplate: "%s | Foxy Fabrics",
    description: "Shop premium fabrics, bedding, bathrobes and festive suits online in Pakistan. Cash on delivery available.",
    ogImage: "",
  },
};

export type SettingsShape = typeof DEFAULT_SETTINGS;
export type SettingGroup = keyof SettingsShape;

function merge<T>(base: T, over: unknown): T {
  if (over && typeof over === "object" && !Array.isArray(over) && base && typeof base === "object") {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
      out[k] = k in out ? merge(out[k], v) : v;
    }
    return out as T;
  }
  return (over === undefined || over === null ? base : over) as T;
}

export const getSettings = cache(async (): Promise<SettingsShape> => {
  let rows: { key: string; value: unknown }[] = [];
  try {
    rows = await db.storeSetting.findMany();
  } catch {
    rows = [];
  }
  const result = { ...DEFAULT_SETTINGS } as SettingsShape;
  for (const row of rows) {
    if (row.key in DEFAULT_SETTINGS) {
      const k = row.key as SettingGroup;
      (result as Record<string, unknown>)[k] = merge(DEFAULT_SETTINGS[k], row.value);
    }
  }
  return result;
});

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
