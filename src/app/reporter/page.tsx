import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ReporterDesk from "./ReporterDesk";

export const metadata: Metadata = { title: "খবর পাঠান | হ্যালো প্রবাস", description: "হ্যালো প্রবাসের প্রতিনিধিরা এখান থেকে খবর পাঠান।", robots: { index: false } };

export default function ReporterPage() {
  return (
    <>
      <Header />
      <main className="flex-1 bg-slate-50 dark:bg-slate-950 min-h-[70vh] py-6 md:py-10">
        <div className="container mx-auto px-4 max-w-3xl"><ReporterDesk /></div>
      </main>
      <Footer />
    </>
  );
}
