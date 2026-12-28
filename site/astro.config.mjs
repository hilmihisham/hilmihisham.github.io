// @ts-check
import { defineConfig } from "astro/config";

import react from "@astrojs/react";

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  // Plain code blocks, styled by MarkdownShadow.astro, to match the old blog posts.
  markdown: {
    syntaxHighlight: false,
  },
});
