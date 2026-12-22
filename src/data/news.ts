export interface NewsArticle {
  id: string;
  title: string;
  category: string;
  image: string;
  date: string;
  excerpt?: string;
  content?: string;
  reporter?: string;
  reporterPhoto?: string;
  published_date?: string;
}

export const CATEGORIES = [
  "প্রচ্ছদ",
  "ওমান",
  "প্রবাস",
  "সর্বশেষ",
  "বাংলাদেশ",
  "আন্তর্জাতিক",
  "মধ্যপ্রাচ্য",
  "রাজনীতি",
  "অর্থনীতি",
  "শিক্ষা",
  "খেলাধুলা",
  "বিনোদন",
  "লাইফস্টাইল",
];

export function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    const bnNums = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    
    let day = d.getDate().toString();
    let year = d.getFullYear().toString();
    
    day = day.split('').map(n => bnNums[parseInt(n)] || n).join('');
    year = year.split('').map(n => bnNums[parseInt(n)] || n).join('');
    
    return `${day} ${months[d.getMonth()]} ${year}`;
  } catch (e) {
    return dateStr;
  }
}

export function getRelativeTime(dateStr: string | undefined): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const now = new Date();
    const diffInMs = now.getTime() - d.getTime();
    if (diffInMs < 0) return formatDate(dateStr);
    
    const diffInMins = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMins / 60);
    const diffInDays = Math.floor(diffInHours / 24);
    
    const bnNums = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const toBn = (num: number) => num.toString().split('').map(n => bnNums[parseInt(n)] || n).join('');
    
    if (diffInMins < 1) return 'এইমাত্র';
    if (diffInMins < 60) return `${toBn(diffInMins)} মিনিট আগে`;
    if (diffInHours < 24) return `${toBn(diffInHours)} ঘণ্টা আগে`;
    if (diffInDays < 7) return `${toBn(diffInDays)} দিন আগে`;
    
    return formatDate(dateStr);
  } catch (e) {
    return dateStr;
  }
}


