import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { ServerRouter, type EntryContext } from "react-router";
import { isbot } from "isbot";
// React 19 resolves react-dom/server to the Web Streams API under Bun.
// This handler uses Node streams, so select that entry point explicitly.
import { renderToPipeableStream } from "react-dom/server.node";

// On a browser's first visit, store its time zone in a cookie and reload, so
// server-rendered dates match the client and don't flicker on hydration.
const storeTimeZone = `<html><body><script>
  document.cookie = 'time_zone=' + Intl.DateTimeFormat().resolvedOptions().timeZone + '; path=/';
  window.location.reload();
</script></body></html>`;

export default function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
) {
  const bot = isbot(request.headers.get("user-agent"));
  if (!bot && !request.headers.get("cookie")?.includes("time_zone")) {
    return new Response(storeTimeZone, {
      headers: {
        "Content-Type": "text/html",
        "Set-Cookie": "time_zone=America/Los_Angeles; path=/",
        Refresh: `0; url=${request.url}`,
      },
    });
  }

  return new Promise<Response>((resolve, reject) => {
    let didError = false;
    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={context} url={request.url} />,
      {
        // Bots get the complete document; browsers get the shell streamed.
        [bot ? "onAllReady" : "onShellReady"]() {
          const body = new PassThrough();
          headers.set("Content-Type", "text/html");
          resolve(
            new Response(createReadableStreamFromReadable(body), {
              headers,
              status: didError ? 500 : status,
            }),
          );
          pipe(body);
        },
        onShellError: reject,
        onError(error: unknown) {
          didError = true;
          console.error(error);
        },
      },
    );
    setTimeout(abort, 5000);
  });
}
