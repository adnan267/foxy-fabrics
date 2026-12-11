import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { cartCount, readCartToken } from "@/lib/cart";
import { getMenus } from "@/lib/nav";
import { getCategoryTree } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { AnnouncementBar, Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { WhatsAppButton } from "@/components/store/whatsapp-button";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, menus, cats, user, count, token] = await Promise.all([
    getSettings(), getMenus(), getCategoryTree(), getCurrentUser(), cartCount(), readCartToken(),
  ]);
  const wishlistCount = await db.wishlist.count({ where: user ? { userId: user.id } : token ? { guestToken: token } : { id: "none" } });
  return (
    <>
      <AnnouncementBar store={settings.store} />
      <Header store={settings.store} nav={menus.header} categories={cats} cartCount={count} wishlistCount={wishlistCount} userName={user?.name ?? null} />
      <main id="main">{children}</main>
      <Footer store={settings.store} payment={settings.payment} quick={menus.footerQuick} support={menus.footerSupport} legal={menus.footerLegal} categories={cats} showNewsletter={false} />
      <WhatsAppButton cfg={settings.whatsapp} />
    </>
  );
}
