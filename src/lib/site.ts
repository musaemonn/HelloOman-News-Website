/** What the owner can change from the admin panel. Saved there as the setting "home", read here from /api/site (src/server/site-store.ts).
 *  A part is drawn in its own built-in way until `edited` says he changed it. The panel has the same types and gets START from /media/site/start.json */
export interface Ad { logo: string; line1: string; line2: string; button: string; link: string; bg: string; ink: string; btn: string; btnInk: string }
export interface MenuItem { name: string; category: string }
export type Kind = 'header' | 'ticker' | 'slider' | 'ad' | 'latest' | 'news' | 'google' | 'video' | 'footer';
export interface Part { id: string; kind: Kind; name: string; on: boolean; edited?: boolean; auto?: boolean; picks?: number[]; category?: string; count?: number; ad?: Ad; text?: Record<string, string>; phone?: MenuItem[]; wide?: MenuItem[] }

const ad = (id: string, name: string, a: Ad): Part => ({ id, kind: 'ad', name, on: true, ad: a });
const news = (id: string, name: string, category = name): Part => ({ id, kind: 'news', name, category, count: 5, on: true });
const m = (name: string, category = name): MenuItem => ({ name, category });

export const START: Part[] = [
  { id: 'header', kind: 'header', name: 'মেনু ও লোগো', on: true, text: { logo: '' },
    phone: [m('সর্বশেষ', ''), m('ওমান'), m('জাতীয়', 'বাংলাদেশ'), m('রাজনীতি'), m('আন্তর্জাতিক'), m('অর্থনীতি'), m('খেলা', 'খেলাধুলা')],
    wide: [m('প্রচ্ছদ', ''), m('ওমান'), m('প্রবাস'), m('সর্বশেষ'), m('বাংলাদেশ'), m('আন্তর্জাতিক'), m('মধ্যপ্রাচ্য'), m('রাজনীতি'), m('অর্থনীতি'), m('শিক্ষা'), m('খেলাধুলা'), m('বিনোদন'), m('লাইফস্টাইল')] },
  { id: 'ticker', kind: 'ticker', name: 'ব্রেকিং খবর', on: true, auto: true, picks: [], count: 10 },
  ad('sheba', 'হ্যালো প্রবাস সেবা', { logo: '/ads/sheba-logo.png', line1: 'ওমানের কাজের খবর এবং সব কিছু জানতে', line2: 'ডাউনলোড করুন হ্যালো প্রবাস সেবা', button: 'ডাউনলোড', link: 'https://helloprobashsheba.com/', bg: '#ffffff', ink: '#02205f', btn: '#0078ff', btnInk: '#ffffff' }),
  { id: 'slider', kind: 'slider', name: 'স্লাইডার', on: true, auto: true, picks: [], count: 5 },
  ad('yours', 'বিজ্ঞাপন দিন (খালি জায়গা)', { logo: '', line1: 'এই জায়গায় আপনার প্রতিষ্ঠানের বিজ্ঞাপন দিন', line2: '', button: '+968 94578538', link: 'https://wa.me/96894578538', bg: '#7d0f35', ink: '#ffffff', btn: '#ffffff', btnInk: '#8b0f3a' }),
  { id: 'latest', kind: 'latest', name: 'সর্বশেষ খবর', on: true, count: 5 },
  news('oman', 'ওমান'),
  ad('roky', 'রকি ওয়ার্ল্ড', { logo: '/ads/roky-logo.webp', line1: 'ওমানে বাংলাদেশি নিজস্ব ব্র্যান্ড মোবাইল এক্সেসরিজ', line2: 'কিনতে যোগাযোগ করুন 9164 4415, 9077 2737', button: 'WhatsApp', link: 'https://wa.me/96891644415', bg: '#ffffff', ink: '#0b1b5c', btn: '#c8000b', btnInk: '#ffffff' }),
  news('probash', 'প্রবাস'), news('mideast', 'মধ্যপ্রাচ্য'), news('national', 'জাতীয়', 'বাংলাদেশ'),
  { id: 'google', kind: 'google', name: 'Google বিজ্ঞাপন', on: true },
  ad('musafly', 'MusaFly', { logo: '/ads/musafly-logo.webp', line1: 'ওমান ও বাংলাদেশের এয়ার টিকিট', line2: 'ভিসা, উমরাহ ও হোটেল বুকিং', button: 'WhatsApp', link: 'https://wa.me/8801577512189', bg: '#000348', ink: '#ffffff', btn: '#ffb403', btnInk: '#000348' }),
  news('world', 'আন্তর্জাতিক'), news('politics', 'রাজনীতি'), news('sports', 'খেলাধুলা'), news('fun', 'বিনোদন'),
  { id: 'video', kind: 'video', name: 'সর্বশেষ ভিডিও', on: true, count: 7 },
  { id: 'footer', kind: 'footer', name: 'ফুটার', on: true, text: { logo: '', about: 'হ্যালো প্রবাস - ওমান ও মধ্যপ্রাচ্যসহ বিশ্বজুড়ে থাকা প্রবাসী বাংলাদেশীদের জন্য সবচেয়ে নির্ভরযোগ্য ও জনপ্রিয় সংবাদ মাধ্যম। সত্য ও বস্তুনিষ্ঠ সংবাদ প্রকাশে আমরা বদ্ধপরিকর।', editor: 'মুসা ইমন', place: 'রুই, মাস্কাট, ওমান', phone: '+968 94578538', email: 'info@helloprobash.com', whatsapp: '96894578538', facebook: 'https://www.facebook.com/helloprobash', youtube: 'https://www.youtube.com/@musaemon', copyright: 'হ্যালো প্রবাস। সর্বস্বত্ব সংরক্ষিত।' } },
];
