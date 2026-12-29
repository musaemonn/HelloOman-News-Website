"use client";

import { FaFacebook, FaWhatsapp, FaYoutube } from "react-icons/fa";
import { useSite } from "./SiteProvider";

/** The one list of the site's social accounts, used in the header, phone menu and footer. Set in the admin panel. */
export default function Socials({ item, size }: { item: string; size: number }) {
  const f = useSite().footer;
  const links = [["Facebook", f.facebook, FaFacebook], ["YouTube", f.youtube, FaYoutube], ["WhatsApp", f.whatsapp && `https://wa.me/${f.whatsapp}`, FaWhatsapp]] as const;
  return <>{links.map(([name, href, Icon]) => href && <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className={item}><Icon size={size} /></a>)}</>;
}
