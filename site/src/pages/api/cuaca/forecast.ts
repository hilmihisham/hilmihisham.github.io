import type { APIRoute } from "astro";
import { handleForecastRequest } from "../../../lib/cuacaEndpoint";

// Runs this route on the Worker at request time. Without it, Astro would try to build it
// as a static file, which can't call the API.
export const prerender = false;

// Only wires in the real fetch and cache. All the logic is in lib/cuacaEndpoint.ts.
export const GET: APIRoute = ({ request }) =>
  handleForecastRequest(new URL(request.url), {
    fetchImpl: (input, init) => fetch(input, init),
    // caches.default exists in the Workers runtime only. It's missing in `astro dev`.
    cache:
      (globalThis.caches as unknown as { default?: Cache } | undefined)
        ?.default ?? null,
  });
