import { eventService } from "@/services/eventService";
import type { TrackedEvent, TrackedEventType } from "@/types/recommendation";

const FLUSH_INTERVAL_MS = 5000;
const MAX_BATCH = 20;

let queue: TrackedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listenersAttached = false;
const seenImpressions = new Set<string>();

let anonymousSessionId: string | null = null;

function getAnonymousSessionId(): string {
  anonymousSessionId ??= crypto.randomUUID();
  return anonymousSessionId;
}

function sanitizeEvent(input: {
  type: TrackedEventType;
  productId: number | string;
  surface: string;
  position?: number;
}): TrackedEvent {
  return {
    type: input.type === "click" ? "click" : "impression",
    productId: String(input.productId),
    surface: String(input.surface).slice(0, 40),
    ...(Number.isInteger(input.position) ? { position: input.position } : {}),
    sessionId: getAnonymousSessionId(),
    timestamp: new Date().toISOString(),
  };
}

async function flush(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (queue.length === 0) return;
  const batch = queue;
  queue = [];
  try {
    await eventService.sendBatch(batch);
  } catch {
  }
}

function attachListeners() {
  if (listenersAttached || typeof document === "undefined") return;
  listenersAttached = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  window.addEventListener("pagehide", () => void flush());
}

function enqueue(event: TrackedEvent) {
  attachListeners();
  queue.push(event);
  if (queue.length >= MAX_BATCH) {
    void flush();
    return;
  }
  if (!timer) timer = setTimeout(() => void flush(), FLUSH_INTERVAL_MS);
}

export function trackImpression(productId: number | string, surface: string, position?: number) {
  const key = `${surface}:${productId}`;
  if (seenImpressions.has(key)) return;
  seenImpressions.add(key);
  enqueue(sanitizeEvent({ type: "impression", productId, surface, position }));
}

export function trackClick(productId: number | string, surface: string, position?: number) {
  enqueue(sanitizeEvent({ type: "click", productId, surface, position }));
}
