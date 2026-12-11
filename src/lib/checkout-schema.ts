import { z } from "zod";
import { PROVINCES } from "@/lib/constants";

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{10,16}$/, "Enter a valid phone number"),
  addressLine1: z.string().trim().min(5, "Enter your street address").max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter your city").max(80),
  province: z.enum(PROVINCES, { message: "Choose your province" }),
  postalCode: z.string().trim().max(10).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER", "JAZZCASH", "EASYPAISA"]),
  paymentReference: z.string().trim().max(60).optional().or(z.literal("")),
  whatsappOptIn: z.boolean().default(false),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;
