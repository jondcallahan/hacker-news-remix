import { type LoaderFunctionArgs, type MetaFunction, redirect, useLoaderData, useNavigate } from "react-router";
import { useHotkeys } from "react-hotkeys-hook";
import { haptic } from "ios-haptics";
import { fetchAllKids } from "~/utils/api.server";
import { Heading, Text, useSelection } from "~/components/ui";
import { Comment, visibleKids } from "~/components/Comment";
import HeroImage from "~/components/HeroImage";

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: `${data?.story?.title} | HN` },
  { property: "og:title", content: data?.story?.title },
  { property: "og:description", content: data?.story?.text },
  { property: "og:image", content: data?.story?.url ? `/api/ogImage?url=${data.story.url}` : undefined },
];

export async function loader({ params, request }: LoaderFunctionArgs) {
  if (!params.id) return redirect("/");
  const timeZone = request.headers.get("Cookie")?.match(/time_zone=([^;]+)/)?.[1] ?? "America/Los_Angeles";
  return { story: await fetchAllKids(params.id), timeZone };
}

export default function ItemPage() {
  const { story, timeZone } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const comments = story ? visibleKids(story) : [];
  const { selected, refs } = useSelection<HTMLDetailsElement>(comments.length, "start");
  const options = { preventDefault: true };

  useHotkeys("h", () => {
    haptic();
    navigate("/", { viewTransition: true });
  }, options);

  // Enter toggles the selected comment.
  useHotkeys("enter", () => {
    const details = selected === null ? null : refs.current[selected];
    if (details) {
      haptic();
      details.open = !details.open;
    }
  }, options, [selected]);

  if (!story) return null;

  return (
    <>
      <div className="mb-4 overflow-hidden rounded-lg bg-orange-50 shadow-card" style={{ viewTransitionName: "story-title" }}>
        {story.url && (
          <div className="relative w-full overflow-hidden rounded-t-lg border-b-2 border-gray-100">
            <HeroImage key={story.url} story={story} />
          </div>
        )}
        <div className="flex flex-col gap-1 px-3 py-2">
          <Heading>{story.title}</Heading>
          <Text className="truncate"><a href={story.url}>{story.url}</a></Text>
          <Text>
            By {story.by} at{" "}
            <time>{new Intl.DateTimeFormat("en", { timeStyle: "short", timeZone }).format(story.time * 1_000)}</time>
          </Text>
          {story.text && <span className="text-lg leading-[1.65]" dangerouslySetInnerHTML={{ __html: story.text }} />}
        </div>
      </div>
      <div className="flex flex-wrap gap-4">
        {comments.map((comment, index) => (
          <Comment
            key={comment.id}
            ref={(el) => { refs.current[index] = el; }}
            comment={comment}
            topLevel
            selected={selected === index}
            originalPoster={story.by}
          />
        ))}
      </div>
    </>
  );
}
