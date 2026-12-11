import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Contact Us", description: "Get in touch with Foxy Fabrics.", path: "/contact" });

export default async function ContactPage() {
  const { store, whatsapp } = await getSettings();
  const wa = whatsapp.number.replace(/\D/g, "");
  const items = [
    store.phone && { Icon: Phone, label: "Phone", value: store.phone, href: `tel:${store.phone}` },
    wa && whatsapp.enabled && { Icon: MessageCircle, label: "WhatsApp", value: "Chat with us", href: `https://wa.me/${wa}?text=${encodeURIComponent(whatsapp.message)}` },
    store.email && { Icon: Mail, label: "Email", value: store.email, href: `mailto:${store.email}` },
    store.address && { Icon: MapPin, label: "Address", value: store.address, href: undefined },
  ].filter(Boolean) as { Icon: typeof Phone; label: string; value: string; href?: string }[];
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-4xl font-bold">Contact Us</h1>
      <p className="mt-2 text-muted">We&apos;d love to hear from you. Reach out for orders, product questions or support.</p>
      {items.length === 0 ? (
        <p className="mt-6 rounded-xl bg-cream p-6 text-sm">Contact details have not been added yet. Add them in Admin → Store Settings.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map(({ Icon, label, value, href }) => (
            <li key={label} className="flex items-start gap-3 rounded-xl border border-line p-4">
              <Icon className="mt-0.5 text-burgundy" size={22} />
              <div><p className="text-sm font-semibold">{label}</p>{href ? <a href={href} className="break-all text-sm text-muted hover:text-burgundy">{value}</a> : <p className="text-sm text-muted">{value}</p>}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
