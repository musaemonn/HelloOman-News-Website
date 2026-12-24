import { Suspense } from "react";
import Header from "@/components/Header";
import NewsTicker from "@/components/NewsTicker";
import HeroSection from "@/components/HeroSection";
import CategorySection from "@/components/CategorySection";
import Footer from "@/components/Footer";
import BreakingNews from "@/components/BreakingNews";
import YourAdHere from "@/components/YourAdHere";
import LatestNewsList from "@/components/LatestNewsList";
import VideoGalleryHome from "@/components/VideoGalleryHome";
import MusaflyAd from "@/components/MusaflyAd";
import HelloOmanAd from "@/components/HelloOmanAd";
import RokyAd from "@/components/RokyAd";
import GoogleAd from "@/components/GoogleAd";
import { listNews } from "@/server/news-store";

export const dynamic = "force-dynamic"; // served from memory, see src/server/news-store.ts

export default async function Home() {
  const latestNews = await listNews({ limit: 15 });
  const topNews = latestNews[0] || null;
  const trendingNews = latestNews.slice(1, 10);
  const section = (category: string) => listNews({ category, limit: 5 });
  const [omanNews, probashNews, middleEastNews, nationalNews, worldNews, politicsNews, sportsNews, entertainmentNews] = await Promise.all(
    ["ওমান", "প্রবাস", "মধ্যপ্রাচ্য", "বাংলাদেশ", "আন্তর্জাতিক", "রাজনীতি", "খেলাধুলা", "বিনোদন"].map(section));

  return (
    <>
      <Header />

      <NewsTicker allTickerNews={[...(topNews ? [topNews] : []), ...trendingNews]} />
      <main className="flex-1">
        
        {/* Hello Oman Sheba Ad Space */}
        <HelloOmanAd />

        <HeroSection topNews={topNews} trendingNews={trendingNews} />
        
        {/* Ad space for sale */}
        <YourAdHere />
        
        {/* Mobile Latest News List */}
        <LatestNewsList 
          title="সর্বশেষ খবর" 
          articles={latestNews.slice(0, 5)} 
          categoryLink="/category/%E0%A6%B8%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%B6%E0%A7%87%E0%A6%B7"
        />

        {/* Desktop Category Section (hidden on mobile for Latest News to show LatestNewsList instead) */}
        <div className="hidden md:block">
          <CategorySection 
            title="সর্বশেষ সংবাদ" 
            articles={latestNews} 
            categoryLink="/category/%E0%A6%B8%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%B6%E0%A7%87%E0%A6%B7"
          />
        </div>
        
        <CategorySection 
          title="ওমান" 
          articles={omanNews} 
          categoryLink="/category/ওমান"
        />

        <RokyAd />
        
        <CategorySection 
          title="প্রবাস" 
          articles={probashNews} 
          categoryLink="/category/প্রবাস"
        />
        
        <CategorySection 
          title="মধ্যপ্রাচ্য" 
          articles={middleEastNews} 
          categoryLink="/category/মধ্যপ্রাচ্য"
        />
        
        <CategorySection 
          title="জাতীয়" 
          articles={nationalNews} 
          categoryLink="/category/বাংলাদেশ"
        />

        <div className="container mx-auto px-4">
          <GoogleAd adFormat="horizontal" />
        </div>

        <MusaflyAd />

        <CategorySection 
          title="আন্তর্জাতিক" 
          articles={worldNews} 
          categoryLink="/category/আন্তর্জাতিক"
        />
        
        <CategorySection 
          title="রাজনীতি" 
          articles={politicsNews} 
          categoryLink="/category/রাজনীতি"
        />

        <CategorySection 
          title="খেলাধুলা" 
          articles={sportsNews} 
          categoryLink="/category/খেলাধুলা"
        />

        <CategorySection 
          title="বিনোদন" 
          articles={entertainmentNews} 
          categoryLink="/category/বিনোদন"
        />

        {/* YouTube may be slow to answer; the news must not wait for it */}
        <Suspense fallback={null}><VideoGalleryHome /></Suspense>
      </main>
      <Footer />
    </>
  );
}
