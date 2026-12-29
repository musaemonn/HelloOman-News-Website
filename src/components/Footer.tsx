"use client";

import Link from "next/link";
import Image from "next/image";
import { MapPin, Mail, Phone, MessageCircle } from "lucide-react";
import Socials from "./Socials";
import { menuLink, useSite } from "./SiteProvider";

const LINKS = [["আমাদের সম্পর্কে", "/about"], ["যোগাযোগ করুন", "/contact"], ["খবর পাঠান", "/reporter"], ["ই-পেপার", "/epaper"], ["গোপনীয়তা নীতি", "/privacy"], ["ব্যবহারের শর্তাবলী", "/terms"]];
const heading = "text-base font-bold text-white mb-3";
const row = "flex flex-wrap justify-center items-center gap-x-6 gap-y-2.5";
const item = "text-sm text-slate-300 hover:text-white transition-colors inline-flex items-center gap-1.5";

export default function Footer() {
  const { footer: t, wide } = useSite();
  return (
    <footer className="bg-slate-950 text-slate-400 pt-8 pb-4 border-t-[4px] border-brand mt-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-6">
          
          {/* About Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              {/* Note: You might want a white version of the logo for the dark footer if it's currently dark */}
              {t.logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={t.logo} alt="হ্যালো প্রবাস" className="h-14 w-auto max-w-[280px] mx-auto object-contain" />
                : <Image src="/images/logo-dark.png" alt="হ্যালো প্রবাস" width={941} height={240} sizes="200px" className="h-14 w-auto mx-auto object-contain" />}
            </Link>
            <p className="text-sm leading-relaxed text-slate-300">
              {t.about}
              {t.editor && <><br /><strong className="text-brand">সম্পাদক ও প্রকাশক:</strong> {t.editor}</>}
            </p>
            <div className="flex items-center justify-center gap-4 pt-2">
              <Socials item="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand hover:text-white hover:border-brand transition-colors" size={18} />
            </div>
          </div>
        </div>

        {/* Three sections in one shape: heading, then items side by side */}
        <div className="max-w-4xl mx-auto text-center divide-y divide-slate-800/70 border-t border-slate-800/70">
          <section className="py-5">
            <h3 className={heading}>সংবাদ বিভাগ</h3>
            <ul className={row}>
              {wide.map((m, i) => (
                <li key={i}><Link href={menuLink(m)} className={item}>{m.name}</Link></li>
              ))}
            </ul>
          </section>
          <section className="py-5">
            <h3 className={heading}>প্রয়োজনীয় লিংক</h3>
            <ul className={row}>
              {LINKS.map(([name, href]) => <li key={href}><Link href={href} className={item}>{name}</Link></li>)}
            </ul>
          </section>
          <section className="py-5">
            <h3 className={heading}>যোগাযোগ</h3>
            <ul className={row}>
              {t.place && <li className={item}><MapPin size={16} className="text-brand shrink-0" /> {t.place}</li>}
              {t.phone && <li><a href={`tel:${t.phone.replace(/[^+\d]/g, "")}`} className={item}><Phone size={16} className="text-brand shrink-0" /> {t.phone}</a></li>}
              {t.email && <li><a href={`mailto:${t.email}`} className={item}><Mail size={16} className="text-brand shrink-0" /> {t.email}</a></li>}
              {t.whatsapp && <li><a href={`https://wa.me/${t.whatsapp}?text=আমি%20বিজ্ঞাপন%20দিতে%20চাই`} target="_blank" rel="noopener noreferrer" className={item}><MessageCircle size={16} className="text-brand shrink-0" /> বিজ্ঞাপনের জন্য WhatsApp</a></li>}
            </ul>
          </section>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-slate-800 pt-4">
        <div className="container mx-auto px-4 flex flex-col items-center text-center gap-1 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {t.copyright}</p>
          <p className="font-medium">Developed by <a href="https://probashtech.com" target="_blank" rel="noopener" className="text-white font-bold hover:text-brand">Probash Tech</a></p>
        </div>
      </div>
    </footer>
  );
}
