import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { Link, NavLink } from "react-router";
import { haptic } from "ios-haptics";
import type { Item } from "~/utils/api.server";
import { getTweetUrl } from "~/utils/tweet";
import { getTweetPost } from "~/utils/tweet-post.client";
import { Heading } from "./ui";

export function StoryCard({ story, selected, ref }: { story: Item; selected: boolean; ref?: Ref<HTMLDivElement> }) {
  const tweetRef = useRef<HTMLDivElement>(null);
  // Prefetch tweet previews once a card is half visible.
  useEffect(() => {
    if (!story.url || !getTweetUrl(story.url) || !tweetRef.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void getTweetPost(story.url!).catch(() => {});
    }, { threshold: 0.5 });
    observer.observe(tweetRef.current);
    return () => observer.disconnect();
  }, [story.url]);
  const hostname = story.url ? new URL(story.url).hostname : undefined;

  return (
    <div
      ref={ref}
      data-story-card
      className={`grid w-full rounded-lg bg-orange-50 p-4 transition-all duration-200 hover:shadow-raised ${selected ? "outline-3 outline-offset-2 outline-blue-500 shadow-raised" : "outline-none"}`}
    >
      <div ref={tweetRef} className="grid gap-2">
        {hostname && (
          <div className="flex items-center">
            <img src={`https://icons.duckduckgo.com/ip3/${hostname}.ico`} alt={`Icon for ${hostname}`} className="mr-2 size-4 text-transparent" />
            <p className="text-base leading-relaxed text-gray-700 break-all">{hostname.replace("www.", "")}</p>
          </div>
        )}
        <Link to={story.url || `/item/${story.id}`}>
          <Heading>{story.title}</Heading>
        </Link>
        <p className="text-base leading-relaxed text-gray-700">
          By {story.by} {story.relativeTime}
        </p>
        <NavLink
          to={`/item/${story.id}`}
          prefetch="intent"
          className="group flex w-full flex-wrap justify-between gap-2 no-underline"
          aria-label={`View comments for ${story.title}`}
          viewTransition
          onClick={() => haptic()}
        >
          <Badge icon="M7 11l5-5m0 0l5 5m-5-5v12" className="bg-gray-100 text-gray-800 [&>svg]:size-5">
            {story.score} points{" "}
          </Badge>
          <Badge
            icon="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            className="border-2 border-transparent bg-blue-100 text-blue-800 transition-[border-color] duration-170 ease-in group-[:hover]:border-blue-500 group-visited:text-purple-500 [&>svg]:size-4"
          >
            {story.descendants || "0"} {story.descendants === 1 ? "comment" : "comments"}
          </Badge>
        </NavLink>
      </div>
    </div>
  );
}

function Badge({ icon, className, children }: { icon: string; className: string; children: ReactNode }) {
  return (
    <span className={`inline-flex min-h-9 min-w-8 items-center gap-1 whitespace-nowrap rounded-md px-2.5 text-base leading-[1.2] font-medium ${className}`}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" className="shrink-0">
        <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
      </svg>
      <span className="flow-root">{children}</span>
    </span>
  );
}
