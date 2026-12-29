import { Fragment, Suspense, type ReactNode } from "react";
import Header from "@/components/Header";
import NewsTicker from "@/components/NewsTicker";
import HeroSection from "@/components/HeroSection";
import CategorySection from "@/components/CategorySection";
import Footer from "@/components/Footer";
import YourAdHere from "@/components/YourAdHere";
import LatestNewsList from "@/components/LatestNewsList";
import VideoGalleryHome from "@/components/VideoGalleryHome";
import MusaflyAd from "@/components/MusaflyAd";
import HelloOmanAd from "@/components/HelloOmanAd";
import RokyAd from "@/components/RokyAd";
import GoogleAd from "@/components/GoogleAd";
import PanelAd from "@/components/PanelAd";
import type { Part } from "@/lib/site";
import { listNews, newsByNumber } from "@/server/news-store";
import { siteParts, startSite } from "@/server/site-store";

export const dynamic = "force-dynamic"; // served from memory, see src/server/news-store.ts and site-store.ts

const LATEST = "/category/%E0%A6%B8%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%B6%E0%A7%87%E0%A6%B7";
const BUILT_IN: Record<string, () => ReactNode> = { sheba: HelloOmanAd, yours: YourAdHere, roky: RokyAd, musafly: MusaflyAd };

/** Automatic: the newest. Otherwise the owner's picks first, filled up with the newest. */
async function chosen(part: Part) {
  const count = part.count || 5, latest = await listNews({ limit: 25 });
  const picks = part.auto === false ? (await newsByNumber(part.picks || [])).slice(0, count) : [];
  return [...picks, ...latest.filter((n) => !picks.some((p) => p.id === n.id))].slice(0, count);
}

async function draw(part: Part): Promise<ReactNode> {
  switch (part.kind) {
    case "ticker": return <NewsTicker allTickerNews={await chosen(part)} />;
    case "slider": { const [top, ...rest] = await chosen(part); return <HeroSection topNews={top || null} trendingNews={rest} />; }
    case "ad": { const Own = part.edited ? undefined : BUILT_IN[part.id]; return Own ? <Own /> : <PanelAd name={part.name} ad={part.ad!} />; }
    case "latest": {
      const news = await listNews({ limit: part.count });
      return <>
        <LatestNewsList title={part.name} articles={news} categoryLink={LATEST} />
        {/* Computers show the same news in the wider shape */}
        <div className="hidden md:block"><CategorySection title={part.name} articles={news} categoryLink={LATEST} /></div>
      </>;
    }
    case "news": return <CategorySection title={part.name} articles={await listNews({ category: part.category, limit: part.count })} categoryLink={`/category/${part.category}`} />;
    case "google": return <div className="container mx-auto px-4"><GoogleAd adFormat="horizontal" /></div>;
    // YouTube may be slow to answer; the news must not wait for it
    case "video": return <Suspense fallback={null}><VideoGalleryHome title={part.name} count={part.count || 7} /></Suspense>;
    default: return null; // header and footer have their fixed places below
  }
}

/** The home page: its parts, their order and content come from the admin panel. */
export default async function Home() {
  await startSite();
  const parts = siteParts().filter((p) => p.on);
  const drawn = await Promise.all(parts.map(draw));
  return (
    <>
      <Header />
      <main className="flex-1">{parts.map((p, i) => <Fragment key={p.id}>{drawn[i]}</Fragment>)}</main>
      <Footer />
    </>
  );
}
