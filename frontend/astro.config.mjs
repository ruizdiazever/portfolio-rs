import svelte from "@astrojs/svelte";
import { defineConfig, envField, fontProviders } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { seoConfig } from "./src/common/seoConfig";
import tailwindcss from "@tailwindcss/vite";
import node from "@astrojs/node";
import mdx from "@astrojs/mdx";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import icon from "astro-icon";
import playformCompress from "@playform/compress";
import { remarkReadingTime } from "./remark-reading-time.mjs";

/**
 * The trust pages answer at the root for agents that probe /about, /contact and
 * /privacy. Astro's i18n routing only serves page routes under a locale prefix,
 * and routes injected by an integration live outside that rule, so they are
 * injected instead of placed in src/pages.
 */
const trustAliasRoutes = {
  name: "trust-alias-routes",
  hooks: {
    "astro:config:setup": ({ injectRoute }) => {
      for (const [pattern, entrypoint, prerender] of [
        ["/about", "./src/aliases/about.astro", false],
        ["/contact", "./src/aliases/contact.astro", false],
        ["/privacy", "./src/aliases/privacy.astro", false],
      ]) {
        injectRoute({ pattern, entrypoint, prerender });
      }
    },
  },
};

export default defineConfig({
  markdown: {
    processor: unified({
      remarkPlugins: [remarkReadingTime],
    }),
  },
  vite: {
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: {
                // One file for the Svelte runtime and one for what the bits-ui
                // islands share. Left alone, each new island splits them again
                // and the home page loads one more file.
                groups: [
                  {
                    name: "svelte",
                    test: /node_modules\/svelte\//,
                    minShareCount: 2,
                    priority: 1,
                  },
                  {
                    name: "bits-shared",
                    test: /node_modules\/(bits-ui\/dist\/internal|svelte-toolbelt|runed)\//,
                    minShareCount: 2,
                  },
                ],
              },
            },
          },
        },
      },
    },
    server: {
      proxy: {
        "/api": {
          target: "http://127.0.0.1:3002",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
    plugins: [
      tailwindcss({
        applyBaseStyles: false,
      }),
      paraglideVitePlugin({
        project: "./project.inlang",
        outdir: "./src/paraglide",
        strategy: ["url", "cookie", "preferredLanguage", "baseLocale"],
        urlPatterns: [
          {
            pattern: "/:path(.*)?",
            localized: [
              ["en", "/en/:path(.*)?"],
              ["zh", "/zh/:path(.*)?"],
            ],
          },
        ],
      }),
    ],
  },
  adapter: node({
    mode: "standalone",
  }),
  output: "server",
  server: { port: 4321, host: true },
  site: seoConfig.baseURL,
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Inter",
      cssVariable: "--font-inter",
      weights: ["100 900"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: [
        "system-ui",
        "PingFang SC",
        "Hiragino Sans GB",
        "Microsoft YaHei",
        "Noto Sans CJK SC",
        "Noto Sans SC",
        "sans-serif",
      ],
    },
  ],
  devToolbar: {
    enabled: false,
  },
  build: {
    inlineStylesheets: "auto",
  },
  compressHTML: true,
  integrations: [
    trustAliasRoutes,
    svelte(),
    mdx(),
    icon(),
    playformCompress({
      CSS: true,
      HTML: true,
      Image: true,
      JavaScript: true,
      SVG: true,
    }),
  ],
  i18n: {
    defaultLocale: "en",
    locales: ["en", "zh"],
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
  security: {
    checkOrigin: true,
  },
  env: {
    schema: {
      API_URL: envField.string({
        context: "client",
        access: "public",
        optional: false,
      }),
      GITHUB_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: false,
      }),
      // The protected pages. Unset means off: their routes answer 404.
      PROTECTED_PIN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      PROTECTED_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // Seen from the folder the server starts in. Only the tests change it, to open pages of their own.
      PROTECTED_DIR: envField.string({
        context: "server",
        access: "secret",
        default: "src/assets/protected",
      }),
    },
  },
});
