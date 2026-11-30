import type { Post } from "@xeet/core";
import { getTweetUrl } from "./tweet";

type TweetData = { post: Post };
// Successes are reused for an hour and failures for 30 seconds.
const requests = new Map<string, { promise: Promise<TweetData>; expires: number }>();
const waiting: (() => void)[] = [];
let running = 0;

// Visible cards share a queue of two, so scrolling cannot start a request burst.
async function fetchQueued(url: string): Promise<TweetData> {
  if (running < 2) running++;
  else await new Promise<void>((start) => waiting.push(start)); // inherits a finished slot
  try {
    const response = await fetch(`/api/tweet-post?url=${encodeURIComponent(url)}`);
    if (!response.ok) throw new Error("Preview unavailable");
    return (await response.json()) as TweetData;
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

export function getTweetPost(input: string): Promise<TweetData> {
  const url = getTweetUrl(input);
  if (!url) return Promise.reject(new Error("Invalid tweet URL"));
  for (const [key, entry] of requests) if (entry.expires <= Date.now()) requests.delete(key);
  const cached = requests.get(url);
  if (cached) return cached.promise;

  const entry = { promise: fetchQueued(url), expires: Infinity };
  requests.set(url, entry);
  entry.promise.then(
    () => (entry.expires = Date.now() + 3600_000),
    () => (entry.expires = Date.now() + 30_000),
  );
  return entry.promise;
}
