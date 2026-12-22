import { FaFacebook, FaWhatsapp, FaYoutube } from "react-icons/fa";

const LINKS = [
  ["Facebook", "https://www.facebook.com/helloprobash", FaFacebook],
  ["YouTube", "https://www.youtube.com/@musaemon", FaYoutube],
  ["WhatsApp", "https://wa.me/96894578538", FaWhatsapp],
] as const;

/** The one list of the site's social accounts, used in the header, phone menu and footer. */
export default function Socials({ item, size }: { item: string; size: number }) {
  return <>{LINKS.map(([name, href, Icon]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className={item}><Icon size={size} /></a>)}</>;
}
