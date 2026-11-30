import { lookup } from "node:dns/promises";
import type { Post } from "@xeet/core";
import { loadXeet } from "@xeet/core/node";
import type { LoaderFunctionArgs } from "react-router";
import { getOrSetToCache } from "~/utils/caching.server";
import { getTweetUrl } from "~/utils/tweet";

// Concurrent requests for one post share a single upstream resolve.
const pending = new Map<string, Promise<{ post: Post } | null>>();

async function resolvePost(url: string) {
  const xeet = await loadXeet({ lazy: true });
  const host = xeet.whatwgHost({
    lookup: async (hostname) => (await lookup(hostname, { all: true })).map(({ address }) => address),
  });
  const { post } = await xeet.resolve(url, { width: 600, dpr: 2, media: true }, host);
  return { post };
}

/** Serves post data; the browser rasterizes it (see HeroImage). */
export async function loader({ request }: LoaderFunctionArgs) {
  const url = getTweetUrl(new URL(request.url).searchParams.get("url") ?? "");
  if (!url) return new Response("Invalid post URL", { status: 400 });

  let result = pending.get(url);
  if (!result) {
    result = getOrSetToCache(`tweet-post:${url}`, () => resolvePost(url), 3600);
    pending.set(url, result);
    result.finally(() => pending.delete(url)).catch(() => {});
  }
  try {
    const body = await result;
    if (!body) throw new Error("Preview unavailable");
    return Response.json(body, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    console.error("Error resolving post preview", error);
    return new Response("Post preview unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
