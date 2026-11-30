import { useLoaderData, useNavigate } from "react-router";
import { useHotkeys } from "react-hotkeys-hook";
import { haptic } from "ios-haptics";
import type { Item } from "~/utils/api.server";
import { getTopStories } from "~/utils/api.server";
import { StoryCard } from "~/components/StoryCard";
import { Text, useSelection } from "~/components/ui";

export async function loader() {
  const stories = (await getTopStories(30)) ?? [];
  return { stories: stories.filter((story): story is Item => story != null) };
}

export function ErrorBoundary({ error }: { error: Error }) {
  return (
    <div>
      <Text>Something went wrong</Text>
      <code className="rounded-sm bg-red-100 px-1 text-sm text-red-800">{error?.message || "Unknown error"}</code>
    </div>
  );
}

export default function Index() {
  const { stories } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const { selected, refs } = useSelection<HTMLDivElement>(stories.length, "center");
  const story = selected === null ? undefined : stories[selected];
  const options = { preventDefault: true };

  // c opens the selected story's comments; enter opens its link, or its comments when it has none.
  useHotkeys("c", () => {
    if (!story) return;
    haptic();
    navigate(`/item/${story.id}`, { viewTransition: true });
  }, options, [story]);
  useHotkeys("enter", () => {
    if (!story) return;
    haptic();
    if (story.url) window.open(story.url, "_blank");
    else navigate(`/item/${story.id}`, { viewTransition: true });
  }, options, [story]);

  return (
    <div className="flex flex-wrap justify-center gap-4">
      {stories.map((story, index) => (
        <StoryCard key={story.id} story={story} selected={selected === index}
          ref={(el) => { refs.current[index] = el; }} />
      ))}
    </div>
  );
}
