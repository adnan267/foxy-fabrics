import Link from "next/link";
import { ChevronDown, Heart, LayoutGrid, Search, ShoppingCart, Truck, User } from "lucide-react";
import type { SettingsShape } from "@/lib/settings";
import type { NavItem } from "@/lib/nav";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { FacebookIcon, InstagramIcon, TiktokIcon, YoutubeIcon } from "./social-icons";

type Cat = { id: string; name: string; slug: string; children: { id: string; name: string; slug: string }[] };

export function AnnouncementBar({ store }: { store: SettingsShape["store"] }) {
  const socials = [
    { href: store.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: store.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: store.youtube, label: "YouTube", Icon: YoutubeIcon },
    { href: store.tiktok, label: "TikTok", Icon: TiktokIcon },
  ].filter((s) => s.href);
  return (
    <div className="bg-burgundy-deep text-xs text-white">
      <div className="container-page flex min-h-9 items-center justify-between gap-4">
        <div className="flex items-center gap-3 truncate">
          <span className="truncate">{store.welcomeText}</span>
          {store.showAnnouncement && store.announcementText && (
            <span className="hidden items-center gap-1.5 border-l border-white/30 pl-3 sm:flex"><Truck size={14} />{store.announcementText}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Link href="/track-order" className="hover:underline">Track Order</Link>
          <span className="hidden text-white/40 sm:inline">|</span>
          <Link href="/p/returns-refunds" className="hidden hover:underline sm:inline">Help</Link>
          <span className="hidden text-white/40 sm:inline">|</span>
          <Link href="/contact" className="hidden hover:underline sm:inline">Contact Us</Link>
          {socials.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hidden hover:text-gold sm:inline"><Icon /></a>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Header({ store, nav, categories, cartCount, wishlistCount, userName }: {
  store: SettingsShape["store"]; nav: NavItem[]; categories: Cat[]; cartCount: number; wishlistCount: number; userName: string | null;
}) {
  const logo = <Link href="/" aria-label={`${store.name} home`}><Logo src={store.logoUrl} name={store.name} /></Link>;
  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="container-page flex items-center gap-3 py-3 md:gap-6">
        <MobileMenu items={nav} logo={logo} />
        <div className="shrink-0">{logo}</div>
        <form action="/shop" role="search" className="mx-2 hidden flex-1 md:flex">
          <label htmlFor="q" className="sr-only">Search products</label>
          <input id="q" name="q" type="search" placeholder="Search for products..." className="h-11 w-full rounded-l-full border border-r-0 border-line bg-white px-5 text-sm outline-none focus:border-burgundy" />
          <button aria-label="Search" className="flex h-11 w-14 items-center justify-center rounded-r-full bg-burgundy text-white hover:bg-burgundy-deep"><Search size={19} /></button>
        </form>
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <Link href={userName ? "/account" : "/login"} className="flex min-h-11 items-center gap-2 px-2 text-xs hover:text-burgundy" aria-label="My account">
            <User size={22} /><span className="hidden leading-tight lg:block"><span className="block font-medium">My Account</span><span className="text-muted">{userName ? userName.split(" ")[0] : "Login / Register"}</span></span>
          </Link>
          <Link href="/wishlist" className="relative flex min-h-11 items-center gap-2 px-2 text-xs hover:text-burgundy" aria-label={`Wishlist, ${wishlistCount} items`}>
            <Heart size={22} /><span className="hidden leading-tight lg:block"><span className="block font-medium">Wishlist</span><span className="text-muted">({wishlistCount})</span></span>
            {wishlistCount > 0 && <span className="absolute right-0 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[10px] text-white lg:hidden">{wishlistCount}</span>}
          </Link>
          <Link href="/cart" className="relative flex min-h-11 items-center gap-2 px-2 text-xs hover:text-burgundy" aria-label={`Cart, ${cartCount} items`}>
            <ShoppingCart size={22} /><span className="hidden leading-tight lg:block"><span className="block font-medium">Cart</span><span className="text-muted">({cartCount})</span></span>
            <span className="absolute -top-0.5 left-6 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[10px] text-white lg:left-auto lg:right-8 lg:top-1">{cartCount}</span>
          </Link>
        </div>
      </div>
      <form action="/shop" role="search" className="container-page pb-3 md:hidden">
        <div className="flex">
          <label htmlFor="q-m" className="sr-only">Search products</label>
          <input id="q-m" name="q" type="search" placeholder="Search for products..." className="h-11 w-full rounded-l-full border border-r-0 border-line px-4 text-sm outline-none" />
          <button aria-label="Search" className="flex h-11 w-12 items-center justify-center rounded-r-full bg-burgundy text-white"><Search size={18} /></button>
        </div>
      </form>
      <nav aria-label="Main" className="hidden border-t border-line lg:block">
        <div className="container-page flex items-center gap-8">
          <div className="group relative">
            <button className="flex h-12 items-center gap-2 rounded-b bg-burgundy px-5 text-sm font-semibold text-white"><LayoutGrid size={17} /> All Categories <ChevronDown size={15} /></button>
            <div className="invisible absolute left-0 top-full z-50 min-w-60 rounded-b-lg border border-line bg-white py-2 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {categories.map((c) => (
                <div key={c.id}>
                  <Link href={`/category/${c.slug}`} className="block px-5 py-2 text-sm font-medium hover:bg-cream hover:text-burgundy">{c.name}</Link>
                  {c.children.map((s) => <Link key={s.id} href={`/category/${s.slug}`} className="block px-8 py-1.5 text-xs text-muted hover:text-burgundy">{s.name}</Link>)}
                </div>
              ))}
            </div>
          </div>
          <ul className="flex flex-1 items-center gap-7">
            {nav.map((it) => (
              <li key={it.id} className="group relative">
                <Link href={it.href} target={it.newTab ? "_blank" : undefined} className="flex h-12 items-center gap-1 text-sm font-medium hover:text-burgundy">{it.label}{it.children.length > 0 && <ChevronDown size={14} />}</Link>
                {it.children.length > 0 && (
                  <div className="invisible absolute left-0 top-full z-50 min-w-52 rounded-b-lg border border-line bg-white py-2 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {it.children.map((c) => <Link key={c.id} href={c.href} className="block px-5 py-2 text-sm hover:bg-cream hover:text-burgundy">{c.label}</Link>)}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
