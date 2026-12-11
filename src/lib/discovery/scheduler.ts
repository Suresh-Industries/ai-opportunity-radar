import { getDb } from "@/lib/db";
import { runCollection } from "./collector";

declare global {
  var __schedulerStarted: boolean | undefined;
  var __bootstrapCollectionPromise: Promise<void> | undefined;
}

const INTERVAL_MINUTES = Number(process.env.COLLECTION_INTERVAL_MINUTES || "360") || 360;

export function ensureSchedulerStarted(): void {
  if (globalThis.__schedulerStarted) return;
  globalThis.__schedulerStarted = true;

  // Periodic background collection job while server process stays active
  const timer = setInterval(() => {
    void runCollection({ triggeredBy: "scheduler" }).catch((err) => {
      console.error("Scheduled collection failed:", err);
    });
  }, INTERVAL_MINUTES * 60_000);

  if (typeof timer.unref === "function") {
    timer.unref();
  }
}

export async function ensureInitialOpportunitiesCollected(): Promise<void> {
  ensureSchedulerStarted();
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE is_duplicate = 0")
    .get() as { cnt: number };

  if (row.cnt > 0) return;

  if (!globalThis.__bootstrapCollectionPromise) {
    globalThis.__bootstrapCollectionPromise = runCollection({ triggeredBy: "startup" })
      .then(() => undefined)
      .catch((err) => {
        console.error("Initial collection error:", err);
      })
      .finally(() => {
        globalThis.__bootstrapCollectionPromise = undefined;
      });
  }
  await globalThis.__bootstrapCollectionPromise;
}
