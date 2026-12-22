// Load the news once when the server starts, so the first visitor does not wait.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { ensureNews } = await import("@/server/news-store");
    void ensureNews();
  }
}
