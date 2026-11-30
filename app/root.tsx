import type { ComponentProps } from "react";
import type { LinksFunction, MetaFunction } from "react-router";
import {
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useNavigation,
  useRouteLoaderData,
} from "react-router";
import { Analytics } from "@vercel/analytics/react";
import { Text } from "./components/ui";
import type { loader as itemLoader } from "./routes/item.$id";

import "@fontsource/vollkorn/latin.css";
import "@fontsource/vollkorn/400-italic.css";
import "@fontsource-variable/inter";
import "./styles.css";

export const links: LinksFunction = () => [
  { rel: "icon", type: "image/png", href: "/favicon.png" },
  {
    rel: "icon",
    type: "image/svg+xml",
    href: "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>👨‍💻</text></svg>",
  },
];

export const meta: MetaFunction = () => [
  { title: "Hacker News" },
  { property: "og:site_name", content: "Jon's Hacker News Reader" },
];

const pageWidth = "mx-auto max-w-[min(100vw,72rem)] px-4 sm:px-6 lg:px-8";

function ExternalLink(props: ComponentProps<"a">) {
  return <a target="_blank" rel="noopener noreferrer" {...props} />;
}

export default function App() {
  const story = useRouteLoaderData<typeof itemLoader>("routes/item.$id")?.story;
  const loading = useNavigation().state !== "idle";

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <Meta />
        <Links />
      </head>
      <body className="grid min-h-full grid-rows-[auto_auto_1fr_auto] bg-orange-100 font-sans text-gray-800">
        <nav className="w-full bg-orange-400" aria-label="Breadcrumb">
          <ol className={`${pageWidth} flex items-center py-4 text-xl leading-[1.33] font-black md:leading-[1.2]`}>
            <li className="inline-flex items-center">
              <Link to="/" className="block text-white visited:text-white" viewTransition>Home</Link>
            </li>
            {story && (
              <li className="inline-flex items-center">
                <span aria-hidden="true" className="mx-2">/</span>
                {story.url ? (
                  <ExternalLink href={story.url} className="flex items-center gap-1 text-white visited:text-white">
                    {story.title} ↗
                  </ExternalLink>
                ) : story.title}
              </li>
            )}
          </ol>
        </nav>
        <div
          role="progressbar"
          aria-label="Loading page"
          aria-hidden={!loading}
          className={`sticky top-0 z-[1100] h-1 overflow-hidden bg-orange-100 ${loading ? "visible" : "invisible"}`}
        >
          <div className="absolute inset-y-0 animate-progress bg-orange-500" />
        </div>
        <main className={`${pageWidth} mt-8 mb-9`}>
          <div className="mx-auto w-full max-w-[37.5rem] md:w-[37.5rem]">
            <Outlet />
          </div>
        </main>
        <footer className="w-full bg-orange-400">
          <div className={`${pageWidth} py-4`}>
            <NavLink to="/"><h2 className="text-xl leading-[1.33] font-black text-white md:leading-[1.2]">Home</h2></NavLink>
            <Text className="text-white">All content comes from <ExternalLink href="https://news.ycombinator.com">Hacker News ↗</ExternalLink>.</Text>
            <Text className="text-white">Please enjoy <ExternalLink href="https://joncallahan.com">my ↗</ExternalLink> reader. Front page intentionally limited to top 30 stories. Get back to work.</Text>
          </div>
        </footer>
        <ScrollRestoration getKey={(location) => location.pathname} />
        <Scripts />
        <Analytics />
      </body>
    </html>
  );
}
