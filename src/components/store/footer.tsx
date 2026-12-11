import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { SettingsShape } from "@/lib/settings";
import type { NavItem } from "@/lib/nav";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { FacebookIcon, InstagramIcon, TiktokIcon, YoutubeIcon } from "./social-icons";

type Cat = { id: string; name: string; slug: string };

export function Footer({ store, payment, quick, support, legal, categories, showNewsletter = true }: {
  store: SettingsShape["store"]; payment: SettingsShape["payment"]; quick: NavItem[]; support: NavItem[]; legal: NavItem[]; categories: Cat[]; showNewsletter?: boolean;
}) {
  const socials = [
    { href: store.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: store.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: store.youtube, label: "YouTube", Icon: YoutubeIcon },
    { href: store.tiktok, label: "TikTok", Icon: TiktokIcon },
  ].filter((s) => s.href);
  const methods = [
    payment.cod.enabled && "Cash on Delivery",
    payment.bankTransfer.enabled && "Bank Transfer",
    payment.jazzcash.enabled && "JazzCash",
    payment.easypaisa.enabled && "Easypaisa",
  ].filter(Boolean) as string[];
  const linkCls = "block py-1 text-sm text-white/75 hover:text-gold";
  return (
    <footer className="mt-16 bg-charcoal text-white">
      {showNewsletter && (
        <div className="bg-burgundy">
          <div className="container-page flex flex-col items-start gap-4 py-6 md:flex-row md:items-center md:justify-between">
            <div><h2 className="text-2xl font-bold">Subscribe to Our Newsletter</h2><p className="text-sm text-white/80">Get latest updates, exclusive offers and more.</p></div>
            <NewsletterForm />
          </div>
        </div>
      )}
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <Logo src={store.logoUrl} name={store.name} light className="h-16 w-auto brightness-0 invert" />
          <p className="mt-3 text-sm text-white/75">{store.description}</p>
          <p className="mt-2 text-xs tracking-widest text-gold">{store.tagline}</p>
          {socials.length > 0 && <div className="mt-4 flex gap-2">{socials.map(({ href, label, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-gold hover:text-charcoal"><Icon /></a>)}</div>}
        </div>
        <div><h3 className="mb-2 text-lg font-bold">Quick Links</h3>{quick.map((l) => <Link key={l.id} href={l.href} className={linkCls}>{l.label}</Link>)}</div>
        <div><h3 className="mb-2 text-lg font-bold">Categories</h3>{categories.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className={linkCls}>{c.name}</Link>)}</div>
        <div><h3 className="mb-2 text-lg font-bold">Customer Support</h3>{support.map((l) => <Link key={l.id} href={l.href} className={linkCls}>{l.label}</Link>)}</div>
        <div>
          <h3 className="mb-2 text-lg font-bold">Contact</h3>
          <ul className="space-y-2 text-sm text-white/75">
            {store.phone && <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0" /><a href={`tel:${store.phone}`} className="hover:text-gold">{store.phone}</a></li>}
            {store.email && <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0" /><a href={`mailto:${store.email}`} className="break-all hover:text-gold">{store.email}</a></li>}
            {store.address && <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0" />{store.address}</li>}
            {!store.phone && !store.email && !store.address && <li><Link href="/contact" className="hover:text-gold">Contact us</Link></li>}
          </ul>
          {methods.length > 0 && (<><h3 className="mb-2 mt-5 text-lg font-bold">Payment Methods</h3><div className="flex flex-wrap gap-2">{methods.map((m) => <span key={m} className="rounded bg-white/10 px-2.5 py-1 text-xs">{m}</span>)}</div></>)}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-4 text-xs text-white/65 sm:flex-row">
          <p>© {new Date().getFullYear()} {store.name}. All Rights Reserved.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">{legal.map((l) => <Link key={l.id} href={l.href} className="hover:text-gold">{l.label}</Link>)}</div>
        </div>
      </div>
    </footer>
  );
}
