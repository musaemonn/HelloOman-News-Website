"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MapPin, Mail, Phone, Send, MessageCircle } from "lucide-react";
import { FaFacebook, FaTwitter, FaYoutube, FaInstagram } from "react-icons/fa";
import { CATEGORIES } from "@/data/news";

const LINKS = [["আমাদের সম্পর্কে", "/about"], ["যোগাযোগ করুন", "/contact"], ["খবর পাঠান", "/reporter"], ["ই-পেপার", "/epaper"], ["গোপনীয়তা নীতি", "/privacy"], ["ব্যবহারের শর্তাবলী", "/terms"]];
const heading = "text-base font-bold text-white mb-3";
const row = "flex flex-wrap justify-center items-center gap-x-6 gap-y-2.5";
const item = "text-sm text-slate-300 hover:text-white transition-colors inline-flex items-center gap-1.5";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setMessage("ধন্যবাদ! আপনার সাবস্ক্রিপশন সফল হয়েছে।");
    setEmail("");
    setIsSubmitting(false);
    
    setTimeout(() => setMessage(""), 3000);
  };

  return (
    <footer className="bg-slate-950 text-slate-400 pt-8 pb-4 border-t-[4px] border-brand mt-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-6">
          
          {/* About Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              {/* Note: You might want a white version of the logo for the dark footer if it's currently dark */}
              <Image src="/images/logo-dark.png" alt="হ্যালো প্রবাস" width={941} height={240} sizes="200px" className="h-14 w-auto mx-auto object-contain" />
            </Link>
            <p className="text-sm leading-relaxed text-slate-300">
              হ্যালো প্রবাস - ওমান ও মধ্যপ্রাচ্যসহ বিশ্বজুড়ে থাকা প্রবাসী বাংলাদেশীদের জন্য সবচেয়ে নির্ভরযোগ্য ও জনপ্রিয় সংবাদ মাধ্যম। সত্য ও বস্তুনিষ্ঠ সংবাদ প্রকাশে আমরা বদ্ধপরিকর।
              <br />
              <strong className="text-brand">সম্পাদক ও প্রকাশক:</strong> মুসা ইমন
            </p>
            <div className="flex items-center justify-center gap-4 pt-2">
              <a href="#" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand hover:text-white hover:border-brand transition-colors">
                <FaFacebook size={18} />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand hover:text-white hover:border-brand transition-colors">
                <FaTwitter size={18} />
              </a>
              <a href="https://www.youtube.com/@musaemon" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand hover:text-white hover:border-brand transition-colors">
                <FaYoutube size={18} />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand hover:text-white hover:border-brand transition-colors">
                <FaInstagram size={18} />
              </a>
            </div>
          </div>
        </div>

        {/* Three sections in one shape: heading, then items side by side */}
        <div className="max-w-4xl mx-auto text-center divide-y divide-slate-800/70 border-t border-slate-800/70">
          <section className="py-5">
            <h3 className={heading}>সংবাদ বিভাগ</h3>
            <ul className={row}>
              {CATEGORIES.map((category) => (
                <li key={`footer-${category}`}><Link href={category === "প্রচ্ছদ" ? "/" : `/category/${category}`} className={item}>{category}</Link></li>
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
              <li className={item}><MapPin size={16} className="text-brand shrink-0" /> রুই, মাস্কাট, ওমান</li>
              <li><a href="tel:+96894578538" className={item}><Phone size={16} className="text-brand shrink-0" /> +968 94578538</a></li>
              <li><a href="mailto:info@helloprobash.com" className={item}><Mail size={16} className="text-brand shrink-0" /> info@helloprobash.com</a></li>
              <li><a href="https://wa.me/96894578538?text=আমি%20বিজ্ঞাপন%20দিতে%20চাই" target="_blank" rel="noopener noreferrer" className={item}><MessageCircle size={16} className="text-brand shrink-0" /> বিজ্ঞাপনের জন্য WhatsApp</a></li>
            </ul>
          </section>
          <section className="py-5">
            <h3 className={heading}>নিউজলেটার</h3>
            <form onSubmit={handleNewsletterSubmit} className="space-y-3 max-w-sm mx-auto">
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="আপনার ইমেইল"
                  required
                  className="w-full px-4 py-3 pr-12 rounded-lg bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all text-sm"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-brand hover:bg-brand-dark text-white rounded-md transition-colors disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </div>
              {message && (
                <p className="text-xs text-green-500">{message}</p>
              )}
            </form>
          </section>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-slate-800 pt-4">
        <div className="container mx-auto px-4 flex flex-col items-center text-center gap-1 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} হ্যালো প্রবাস। সর্বস্বত্ব সংরক্ষিত।</p>
          <p className="font-medium">Developed by <a href="https://probashtech.com" target="_blank" rel="noopener" className="text-white font-bold hover:text-brand">Probash Tech</a></p>
        </div>
      </div>
    </footer>
  );
}
