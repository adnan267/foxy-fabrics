import type { SettingsShape } from "@/lib/settings";
import { WhatsappIcon } from "./social-icons";

export function WhatsAppButton({ cfg }: { cfg: SettingsShape["whatsapp"] }) {
  const digits = cfg.number.replace(/\D/g, "");
  if (!cfg.enabled || !digits || (!cfg.showOnMobile && !cfg.showOnDesktop)) return null;
  const vis = cfg.showOnMobile && cfg.showOnDesktop ? "flex" : cfg.showOnMobile ? "flex md:hidden" : "hidden md:flex";
  return (
    <a
      href={`https://wa.me/${digits}?text=${encodeURIComponent(cfg.message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`${vis} fixed bottom-5 ${cfg.position === "left" ? "left-5" : "right-5"} z-40 h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105`}
    >
      <WhatsappIcon />
    </a>
  );
}
