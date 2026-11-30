import { useEffect, useRef, useState } from "react";
import type { Item } from "~/utils/api.server";
import { getOGImagePlaceholderContent } from "~/utils/getOGImagePlaceholderContent";
import { getTweetUrl } from "~/utils/tweet";
import { getTweetPost } from "~/utils/tweet-post.client";
import type { RenderReply, RenderRequest } from "~/workers/tweet.worker";

type Rendered = { src: string; text: string; width: number; height: number };

/** Renders X posts in a worker; other links (and failed posts) show their preview image. */
export default function HeroImage({ story }: { story: Item }) {
  const storyUrl = story.url ?? "https://news.ycombinator.com";
  const tweetUrl = getTweetUrl(storyUrl);
  const frameRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<Rendered | null>(null);
  const [needsExpansion, setNeedsExpansion] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!tweetUrl) return;
    const narrow = window.matchMedia("(max-width: 600px)");
    const wide = window.matchMedia("(min-width: 480px)");
    const worker = new Worker(new URL("../workers/tweet.worker.ts", import.meta.url), { type: "module" });
    const ready = getTweetPost(tweetUrl);
    let disposed = false;
    let version = 0;
    let objectUrl: string | undefined;
    const fail = (id = version) => {
      if (!disposed && id === version) setFailed(true);
    };

    worker.onerror = () => fail();
    worker.onmessage = async ({ data }: MessageEvent<RenderReply>) => {
      if (disposed || data.id !== version) return;
      if ("error" in data) return fail();
      const src = URL.createObjectURL(new Blob([Uint8Array.from(data.png).buffer], { type: "image/png" }));
      try {
        const decoded = new Image();
        decoded.src = src;
        await decoded.decode();
        if (disposed || data.id !== version) return URL.revokeObjectURL(src);
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = src;
        const { post } = await ready;
        const shownHeight = (data.height * (frameRef.current?.clientWidth ?? data.width)) / data.width;
        setNeedsExpansion(shownHeight > (wide.matches ? 300 : 150));
        setImage({ src, text: post.text, width: data.width, height: data.height });
      } catch {
        URL.revokeObjectURL(src);
        fail(data.id);
      }
    };
    // Re-render when the post width or the collapsed frame height changes.
    const paint = async () => {
      const id = ++version;
      try {
        const { post } = await ready;
        if (disposed || id !== version) return;
        const options = { width: narrow.matches ? 390 : 600, dpr: 2, theme: "light" } as const;
        worker.postMessage({ id, post, options } satisfies RenderRequest);
      } catch {
        fail(id);
      }
    };
    void paint();
    narrow.addEventListener("change", paint);
    wide.addEventListener("change", paint);
    return () => {
      disposed = true;
      worker.terminate();
      narrow.removeEventListener("change", paint);
      wide.removeEventListener("change", paint);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [tweetUrl]);

  const tweet = tweetUrl && !failed ? image : null;
  const placeholder = btoa(getOGImagePlaceholderContent(new URL(storyUrl).hostname));
  return (
    <div ref={frameRef} className={`relative w-full bg-white ${expanded && tweet ? "" : "h-[150px] sm:h-[300px]"}`}>
      <a href={storyUrl} className="block size-full" aria-label={tweet ? undefined : `Preview of ${story.title}`}>
        {tweet ? (
          <img
            src={tweet.src}
            alt={tweet.text}
            width={tweet.width * 2}
            height={tweet.height * 2}
            className={expanded ? "mx-auto block h-auto w-full max-w-[600px]" : "size-full object-contain"}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="size-full bg-cover bg-center" style={{ backgroundImage: `url("data:image/svg+xml;base64,${placeholder}")` }}>
            {/* If the host's image fails, even before hydration, hide it and keep the placeholder. */}
            {(!tweetUrl || failed) && (
              <img
                src={`/api/ogImage?redirect&url=${encodeURIComponent(storyUrl)}`}
                alt=""
                className="size-full object-cover"
                ref={(img) => void (img?.complete && !img.naturalWidth && (img.hidden = true))}
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
          </div>
        )}
      </a>
      {tweet && (needsExpansion || expanded) && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="absolute right-2 bottom-2 rounded-md bg-white px-3 py-2 text-sm font-semibold shadow-card"
        >
          {expanded ? "Collapse post" : "Expand post"}
        </button>
      )}
    </div>
  );
}
