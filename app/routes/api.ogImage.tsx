import type { LoaderFunctionArgs } from "react-router";
import { getOrSetToCache } from "~/utils/caching.server";
import { getOGImagePlaceholderContent } from "~/utils/getOGImagePlaceholderContent";
import { getOgImageUrlFromUrl } from "~/utils/api.server";

const DAY = 60 * 60 * 24;

/** Proxies a story's preview image, or a placeholder naming its host when it has none. */
export async function loader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams;
  const url = params.get("url");
  if (!url) return new Response(null, { status: 400 });

  const imageUrl: string | null = await getOrSetToCache(`og-image:${url}`, () => getOgImageUrlFromUrl(url), DAY);
  // Story heroes ask for a redirect, so browsers load the image straight from its host.
  if (imageUrl && params.has("redirect")) {
    return new Response(null, {
      status: 302,
      headers: { Location: imageUrl, "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    });
  }
  const image = imageUrl
    ? await fetch(imageUrl, {
        headers: {
          Accept: request.headers.get("Accept") || "image/*",
          "If-None-Match": request.headers.get("If-None-Match") || "",
        },
      }).catch((error) => {
        console.log("Error fetching og:image", error);
      })
    : undefined;

  if (!image) {
    return new Response(getOGImagePlaceholderContent(new URL(url).hostname), {
      headers: { "Content-Type": "image/svg+xml", "Cache-Control": `public, max-age=${DAY}` },
    });
  }
  image.headers.delete("set-cookie");
  if (!image.headers.get("cache-control")) image.headers.set("cache-control", `public, max-age=${DAY}`);
  return image;
}
