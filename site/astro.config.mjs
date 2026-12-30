// @ts-check
import { defineConfig } from "astro/config";

import react from "@astrojs/react";
import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  adapter: cloudflare(),
  session: false,
  // Plain code blocks, styled by MarkdownShadow.astro, to match the old blog posts.
  markdown: {
    syntaxHighlight: false,
  },
});
