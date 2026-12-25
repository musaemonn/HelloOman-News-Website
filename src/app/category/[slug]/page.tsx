import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GoogleAd from "@/components/GoogleAd";
import { CATEGORIES } from "@/data/news";
import { countNews, listNews } from "@/server/news-store";
import BusinessAd, { type Brand } from "@/components/BusinessAd";

const PER_PAGE = 24;
const CATEGORY_AD: Record<string, Brand> = { "ওমান": "sheba", "প্রবাস": "sheba", "মধ্যপ্রাচ্য": "musafly", "অর্থনীতি": "founders" };

export const dynamic = "force-dynamic"; // served from memory

interface CategoryProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: CategoryProps): Promise<Metadata> {
  const { slug } = await params;
  const categoryName = decodeURIComponent(slug);

  if (!CATEGORIES.includes(categoryName)) {
    return {
      title: "বিভাগ পাওয়া যায়নি",
    };
  }

  return {
    title: `${categoryName} সংবাদ ও খবর`,
    description: `হ্যালো প্রবাসে ${categoryName} বিভাগের সর্বশেষ সংবাদ, খবরাখবর এবং বিস্তারিত প্রতিবেদন পড়ুন।`,
    openGraph: {
      title: `${categoryName} সংবাদ | Hello Probash`,
      description: `হ্যালো প্রবাসে ${categoryName} বিভাগের সর্বশেষ সংবাদ পড়ুন।`,
      type: "website",
    },
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryProps) {
  const resolvedParams = await params;
  const categoryName = decodeURIComponent(resolvedParams.slug);

  if (!CATEGORIES.includes(categoryName)) {
    notFound();
  }

  // "প্রচ্ছদ" and "সর্বশেষ" mean everything, newest first.
  const filter = categoryName === "প্রচ্ছদ" || categoryName === "সর্বশেষ" ? undefined : categoryName;
  const total = await countNews(filter);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, parseInt((await searchParams).page || "1", 10) || 1));
  const categoryNews = await listNews({ category: filter, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const cards = total > 0 ? categoryNews : await listNews({ limit: 6 }); // a quiet category shows the newest news instead of an empty page
  const link = (n: number) => `/category/${encodeURIComponent(categoryName)}${n > 1 ? `?page=${n}` : ""}`;

  return (
    <>
      <Header />
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8">
        <div className="container mx-auto px-4">
          {/* Category Header */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
              <span className="w-2 h-8 md:h-10 bg-brand inline-block rounded"></span>
              {categoryName}
            </h1>
            <p className="text-slate-500 mt-3 ml-5">
              {total > 0 ? `${total.toLocaleString("bn-BD")} টি সংবাদ পাওয়া গেছে` : "এই বিভাগে গত ৩০ দিনে নতুন খবর নেই। সর্বশেষ খবরগুলো দেখুন:"}
            </p>
          </div>

          <BusinessAd brand={CATEGORY_AD[categoryName] || null} className="mb-8" />

          {/* Category News Grid */}
          {cards.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cards.map((article) => (
                  <div
                    key={article.id}
                    className="bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 hover:shadow-xl transition-all duration-300 flex flex-col group"
                  >
                    <Link href={`/news/${article.id}`} className="relative aspect-video overflow-hidden">
                      <Image
                        src={article.image}
                        alt={article.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </Link>
                    <div className="p-5 flex flex-col flex-1">
                      <span className="inline-block text-xs font-bold text-brand bg-brand/10 px-3 py-1 rounded mb-3 w-fit">
                        {article.category}
                      </span>
                      <Link href={`/news/${article.id}`}>
                        <h2 className="text-lg font-bold text-foreground mb-3 group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                          {article.title}
                        </h2>
                      </Link>
                      {article.excerpt && (
                        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">
                          {article.excerpt}
                        </p>
                      )}
                      <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                        <p className="text-xs text-slate-400">{article.date}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {pages > 1 && (
                <nav className="flex justify-center items-center gap-4 mt-10" aria-label="পাতা">
                  {page > 1 && <Link href={link(page - 1)} className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-foreground">← নতুন খবর</Link>}
                  <span className="text-sm text-slate-500">{page.toLocaleString("bn-BD")} / {pages.toLocaleString("bn-BD")}</span>
                  {page < pages && <Link href={link(page + 1)} className="px-5 py-2.5 rounded-lg bg-brand text-white font-bold">আগের খবর →</Link>}
                </nav>
              )}

              {/* Ad Space below category grid */}
              <div className="mt-12 max-w-4xl mx-auto">
                <GoogleAd adFormat="horizontal" />
              </div>
            </>
          ) : (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                <span className="text-4xl">📰</span>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-2">
                এই বিভাগে কোনো সংবাদ নেই
              </h3>
              <p className="text-slate-500 mb-6">শীঘ্রই এই বিভাগে নতুন সংবাদ যুক্ত করা হবে</p>
              <Link
                href="/"
                className="inline-block px-6 py-3 bg-brand text-white rounded-lg font-medium hover:bg-brand-dark transition-colors"
              >
                হোমপেজে ফিরে যান
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
