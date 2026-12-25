import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";
import path from "node:path";
import { pathToFileURL } from "node:url";
import fs from "node:fs";

// Dev-only plugin: serves api/*.js as if Vercel was hosting them, so
// /api/idn-status (and friends) work under `npm run dev` without needing
// `vercel dev` in a second terminal. Production still goes through
// real Vercel functions — this plugin is a no-op outside dev.
//
// Loads .env.local into process.env so handlers can read FIREBASE_SERVICE_ACCOUNT
// the same way they do on Vercel (Vite normally only exposes VITE_* to
// the client via import.meta.env, never to process.env).
const vercelApiDev = (envFromVite) => ({
  name: "armeniaca-vercel-api-dev",
  apply: "serve",
  configureServer(server) {
    // Mirror .env.local entries into process.env so api handlers can
    // read non-VITE_ secrets (ADMIN_PASSWORD_HASHES, etc.) without each
    // handler having to load dotenv. Vercel injects these at runtime
    // in production; we replicate that locally.
    for (const [k, v] of Object.entries(envFromVite || {})) {
      if (process.env[k] === undefined) process.env[k] = v;
    }
    const apiDir = path.resolve(server.config.root, "api");
    server.middlewares.use(async (req, res, next) => {
      if (!req.url || !req.url.startsWith("/api/")) return next();
      const [pathname, search = ""] = req.url.split("?");
      const route = pathname.replace(/^\/api\//, "").replace(/\/+$/, "");
      if (!route) return next();
      const filePath = path.join(apiDir, `${route}.js`);
      if (!fs.existsSync(filePath)) return next();

      try {
        // Cache-bust on every request so edits to api/*.js take effect
        // without restarting the dev server.
        const mod = await import(
          `${pathToFileURL(filePath).href}?t=${Date.now()}`
        );

        // Parse JSON body for POST/PUT/PATCH. Best-effort — empty body
        // → req.body = {}.
        if (["POST", "PUT", "PATCH"].includes(req.method)) {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString("utf8");
          try {
            req.body = raw ? JSON.parse(raw) : {};
          } catch {
            req.body = {};
          }
        }

        // Parse query params Vercel-style: req.query = { key: string }
        const params = new URLSearchParams(search);
        req.query = Object.fromEntries(params);

        // Vercel-style res helpers — .status(code).json(payload), etc.
        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (payload) => {
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(JSON.stringify(payload));
          return res;
        };
        const origSetHeader = res.setHeader.bind(res);
        res.setHeader = (name, value) => origSetHeader(name, value);

        await mod.default(req, res);
      } catch (err) {
        console.error(`[vercelApiDev] ${route} threw:`, err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ error: err.message || "handler crashed" }));
        }
      }
    });
  },
});

// The splash in index.html. The frame of the home page's first screen is one
// file for the splash and for the component that takes over from it; here it is
// written into the page, where `@apricot-frame;` stands.
const FRAME = "src/components/home/apricotHero/frame.css";
const splashFrame = () => ({
  name: "armeniaca-splash-frame",
  transformIndexHtml: {
    order: "pre",
    handler: (html) => {
      const css = fs.readFileSync(path.resolve(import.meta.dirname, FRAME), "utf8");
      return html.replace("@apricot-frame;", () => css.replace(/\/\*[\s\S]*?\*\//g, ""));
    },
  },
});

// Build only: lets that splash paint with the HTML, instead of after the
// site's CSS, which takes seconds on a slow phone. Browsers don't hold the page
// back for a stylesheet meant for print; src/lib/siteStyles.js turns it on
// before the app renders. It keeps its place in the <head>, so the CSS of a
// lazy page still comes after it and wins.
const splashBeforeStyles = () => ({
  name: "armeniaca-splash-before-styles",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html.replace(
        /<link rel="stylesheet"([^>]*)>/g,
        '<link rel="preload" as="style"$1>\n    <link rel="stylesheet"$1 media="print">',
      ),
  },
});

export default defineConfig(({ mode }) => {
  // Load all env (no prefix filter) so process.env can pick up
  // FIREBASE_SERVICE_ACCOUNT and other server-side secrets for api/ handlers
  // during local dev.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [
      react(),
      tailwindcss(),
      vercelApiDev(env),
      splashFrame(),
      splashBeforeStyles(),
      process.env.ANALYZE && visualizer({
        filename: "dist/stats.html",
        gzipSize: true,
        brotliSize: true,
      }),
    ],
    server: {
      port: 3821,
      strictPort: true,
    },
    build: {
      target: "esnext",
      sourcemap: false,
      chunkSizeWarningLimit: 800,
      // Fonts stay files: the CSP's font-src is 'self', and a small
      // @fontsource subset inlined as a data: URL would be blocked.
      assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf|eot)$/i.test(file) ? false : undefined),
      rollupOptions: {
        output: {
          // Function form: matching by path keeps shared runtime bits
          // (react/jsx-runtime, scheduler, babel helpers) out of the 3D
          // chunk. With the object form, jsx-runtime landed in
          // three-vendor, so every page preloaded ~1.9 MB of Three.js.
          manualChunks(id) {
            // Vite's preload helper must live with React, or Rollup may
            // park it in a lazy vendor chunk the entry then has to fetch.
            if (id.includes("vite/preload-helper") || id.includes("commonjsHelpers")) return "react-vendor";
            if (!id.includes("node_modules")) return undefined;
            if (/[\\/]node_modules[\\/](three|three-stdlib|@react-three|postprocessing|maath|troika-[^\\/]+|camera-controls|meshline|stats-gl|detect-gpu)[\\/]/.test(id)) {
              return "three-vendor";
            }
            if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) {
              return "react-vendor";
            }
            if (/[\\/]node_modules[\\/](firebase|@firebase)[\\/]/.test(id)) return "firebase";
            if (/[\\/]node_modules[\\/]react-helmet-async[\\/]/.test(id)) return "helmet";
            return undefined;
          },
        },
      },
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: "./src/test/setup.js",
      css: false,
    },
  };
});
