import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  plugins: [pluginReact()],
  html: {
    meta: {
      viewport: "width=device-width, initial-scale=1.0, maximum-scale=1.0",
    },
    title: "AI 探店点评生成器",
    favicon: "./public/favicon-32.png",
    tags: [
      {
        tag: "link",
        attrs: { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      },
      {
        tag: "link",
        attrs: { rel: "stylesheet", href: "/static/fonts/fonts.css" },
      },
    ],
    appIcon: {
      name: "AI 探店点评生成器",
      icons: [
        { src: "./public/icon-180.png", size: 180, target: "apple-touch-icon" },
        { src: "./public/icon-192.png", size: 192, target: "web-app-manifest" },
        { src: "./public/icon-512.png", size: 512, target: "web-app-manifest" },
      ],
    },
  },
  server: {
    port: 10482,
    proxy: {
      "/api": {
        target: "http://localhost:10483",
        changeOrigin: true,
      },
    },
  },
  source: {
    entry: {
      index: "./src/index.tsx",
    },
  },
});
