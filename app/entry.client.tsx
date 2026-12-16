import { startTransition, StrictMode, type ErrorInfo } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

let reloading = false;

function handleRouterError(error: unknown, renderInfo?: ErrorInfo) {
  if (renderInfo || !(error instanceof Error) || error.message !== "Unable to decode turbo-stream response") {
    console.error(error);
    return;
  }

  // The router has committed the destination URL. A document request can
  // display a Vercel challenge and loads initial data without a .data fetch.
  if (!reloading) {
    reloading = true;
    window.location.reload();
  }
}

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter unstable_onError={handleRouterError} />
    </StrictMode>,
  );
});
