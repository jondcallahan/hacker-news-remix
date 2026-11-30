import { getOrSetToCache } from "./caching.server";

export type Item = {
  by: string;
  descendants: number;
  id: number;
  kids?: number[] | Item[]; // IDs until fetchAllKids loads them
  score: number;
  time: number;
  relativeTime?: string;
  title: string;
  type: string;
  url?: string;
  text?: string;
  dead?: boolean;
  deleted?: boolean;
};

const RETRY_STATUSES = [408, 413, 429, 500, 502, 503, 504];

async function fetchWithRetry(url: string, retry = 3, timeout = 10_000): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
      if (response.ok || attempt === retry || !RETRY_STATUSES.includes(response.status)) return response;
    } catch (error) {
      if (attempt === retry) throw error;
    }
    await Bun.sleep(300 * Math.min(attempt + 1, 3));
  }
}

const relativeTime = new Intl.RelativeTimeFormat("en-us", { numeric: "auto" });
const DAY = 86400;
const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", DAY * 365], ["month", DAY * 30], ["week", DAY * 7], ["day", DAY], ["hour", 3600], ["minute", 60], ["second", 1],
];

// Formatted on the server so the client hydrates the same "N minutes ago".
function getRelativeTimeString(seconds: number) {
  const delta = Math.round(seconds - Date.now() / 1000);
  const [unit, size] = units.find(([, size]) => Math.abs(delta) >= size) ?? units[6];
  return relativeTime.format(Math.floor(delta / size), unit);
}

export const getItem = (id: string): Promise<Item | null> =>
  getOrSetToCache(`item:${id}`, async () => {
    const item = (await (await fetchWithRetry(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)).json()) as Item;
    item.relativeTime = getRelativeTimeString(item.time);
    return item;
  });

export const getTopStories = (limit: number): Promise<(Item | null)[] | null> =>
  getOrSetToCache("/v0/topstories", async () => {
    const ids = (await (await fetchWithRetry("https://hacker-news.firebaseio.com/v0/topstories.json")).json()) as number[];
    return Promise.all(ids.slice(0, limit).map((id) => getItem(String(id))));
  });

/** Fetches an item with its whole comment tree. */
export async function fetchAllKids(id: string): Promise<Item | null> {
  const item = await getItem(id);
  if (!item?.kids?.length) return item;
  const kids = await Promise.all(item.kids.map((kid) => fetchAllKids(String(typeof kid === "number" ? kid : kid.id))));
  item.kids = kids.filter((kid): kid is Item => kid != null);
  return item;
}

const IMAGE_TAGS = ["og:image", "og:image:url", "twitter:image", "twitter:image:src"];

// HTMLRewriter returns attributes as written, so `&amp;` in a URL must be decoded.
const decodeEntities = (value: string) =>
  value.replace(/&(?:(amp)|#(\d+)|#x([\da-f]+));/gi, (_, amp, dec, hex) =>
    amp ? "&" : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16)),
  );

/** Finds a page's preview image, in IMAGE_TAGS priority order, streaming only as much of the page as needed. */
export async function getOgImageUrlFromUrl(url: string): Promise<string | null> {
  try {
    const response = await fetchWithRetry(url, 2, 5000);
    if (!response.ok || !response.body) return null;
    const found: Record<string, string> = {};
    let headClosed = false;
    const page = new HTMLRewriter()
      .on("meta[property], meta[name]", {
        element(el) {
          const tag = el.getAttribute("property") || el.getAttribute("name");
          const content = el.getAttribute("content");
          if (tag && content && IMAGE_TAGS.includes(tag)) found[tag] = new URL(decodeEntities(content), url).href;
        },
      })
      .on("head", { element: (el) => el.onEndTag(() => void (headClosed = true)) })
      .transform(response);
    // Stop downloading once an Open Graph image turns up or the <head> ends.
    const reader = page.body!.getReader();
    while (!headClosed && !found["og:image"] && !found["og:image:url"]) {
      if ((await reader.read()).done) break;
    }
    await reader.cancel();
    return IMAGE_TAGS.map((tag) => found[tag]).find(Boolean) ?? null;
  } catch (error) {
    console.error(`Failed to fetch OG image from ${url}:`, error);
    return null;
  }
}
