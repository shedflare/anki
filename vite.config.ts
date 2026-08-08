import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite-plus";
import solid from "vite-plugin-solid";
import { buildInfoDefines } from "./build/vite-build-info.ts";

export default defineConfig({
  define: buildInfoDefines(import.meta.url),
  plugins: [solid(), ...(process.env.VITEST ? [] : [cloudflare()])],
  server: {
    allowedHosts: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "deploy/**/*.test.ts"],
  },
  staged: {
    "*": "vp check --fix",
  },
  lint: { options: { typeAware: true, typeCheck: true } },
});
