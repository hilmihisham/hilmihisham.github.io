import { astro, FetchState } from "astro/fetch";
import { cf, finalize } from "@astrojs/cloudflare/fetch";

// Spike: old .html URLs get a plain 404 before any asset or page is served.
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname.endsWith(".html")) {
      return new Response("Not Found", { status: 404 });
    }

    const state = new FetchState(request);
    const asset = await cf(state, env, ctx);
    if (asset) return asset;
    return finalize(state, await astro(state));
  },
};
