import type { LoaderFunctionArgs } from "react-router";
import { getOrSetToCache } from "~/utils/caching.server";
import { getOGImagePlaceholderContent } from "~/utils/getOGImagePlaceholderContent";
import { getOgImageUrlFromUrl } from "~/utils/api.server";

const DAY = 60 * 60 * 24;

/** Proxies a story's preview image, or a placeholder naming its host when it has none. */
export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url).searchParams.get("url");
  if (!url) return new Response(null, { status: 400 });

  const imageUrl: string | null = await getOrSetToCache(`ogimage:${url}`, () => getOgImageUrlFromUrl(url), DAY);
  const image = imageUrl
    ? await fetch(imageUrl, { headers: { Accept: request.headers.get("Accept") || "image/*" } }).catch((error) => {
        console.log("Error fetching og:image", error);
      })
    : undefined;

  if (!image?.ok || !image.headers.get("content-type")?.startsWith("image/")) {
    return new Response(getOGImagePlaceholderContent(new URL(url).hostname), {
      headers: { "Content-Type": "image/svg+xml", "Cache-Control": `public, max-age=${DAY}` },
    });
  }
  image.headers.delete("set-cookie");
  if (!image.headers.get("cache-control")) image.headers.set("cache-control", `public, max-age=${DAY}`);
  return image;
}
