import type { Ref } from "react";
import { haptic } from "ios-haptics";
import type { Item } from "~/utils/api.server";

/** Loaded replies, skipping dead, deleted and empty comments. */
export const visibleKids = (item: Item) =>
  ((item.kids ?? []) as (Item | number | null)[]).filter(
    (kid): kid is Item => typeof kid === "object" && !!kid?.text && !kid.dead && !kid.deleted,
  );

export function Comment({ comment, originalPoster, topLevel = false, selected = false, ref }: {
  comment: Item;
  originalPoster?: string;
  topLevel?: boolean;
  selected?: boolean;
  ref?: Ref<HTMLDetailsElement>;
}) {
  return (
    <details
      ref={ref}
      open
      onClick={(e) => {
        // Links and the entire summary keep their native behavior, even when a
        // nested span or emphasis element receives the click.
        if (!(e.target as HTMLElement).closest("a, summary")) {
          haptic.confirm();
          e.currentTarget.open = false;
          e.stopPropagation();
        }
      }}
      className={`cursor-pointer ${topLevel ? `w-full scroll-my-20 rounded-lg bg-orange-50 ${selected ? "shadow-raised outline-3 outline-offset-2 outline-blue-500" : "shadow-card outline-none"}` : "mt-2"}`}
    >
      <summary
        className="rounded-lg bg-gray-100 p-4 text-left font-semibold [[open]>&]:rounded-b-none"
        onClick={(e) => (e.currentTarget.parentElement as HTMLDetailsElement).open ? haptic.confirm() : haptic()}
      >
        <span className={originalPoster === comment.by ? "text-orange-600" : undefined}>{comment.by}</span>{" "}
        | {comment.kids?.length || "0"} {comment.kids?.length === 1 ? "comment" : "comments"}
        {" | "}{comment.relativeTime}
      </summary>
      <div className={`border-l border-transparent transition-[border-color] duration-170 ease-in hover:border-orange-300 ${topLevel ? "py-2" : ""}`}>
        <div className="mx-4 font-serif text-lg leading-[1.65]" dangerouslySetInnerHTML={{ __html: comment.text || "" }} />
        {!!comment.kids?.length && (
          <div className="px-2">
            {visibleKids(comment).map((kid) => <Comment key={kid.id} comment={kid} originalPoster={originalPoster} />)}
          </div>
        )}
      </div>
    </details>
  );
}
