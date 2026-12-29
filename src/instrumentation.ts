// Load the news once when the server starts, so the first visitor does not wait.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { ensureNews } = await import("@/server/news-store");
    const { startSite } = await import("@/server/site-store");
    void ensureNews();
    void startSite();
  }
}
