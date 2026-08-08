import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Shedflare from "@shedflare/alchemy";
import * as Effect from "effect/Effect";
import { loadDeployConfig } from "./deploy/config.ts";

export const AnkiStack = Alchemy.Stack(
  "ShedflareAnki",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const config = loadDeployConfig(stage);

    const db = yield* Cloudflare.D1.Database("ANKI_DB", {
      name: Shedflare.physicalName(stage, "anki"),
      migrationsDir: "drizzle/migrations",
    });

    const worker = yield* Cloudflare.Worker("AnkiWorker", {
      name: Shedflare.physicalName(stage, "anki"),
      main: "src/worker.ts",
      assets: "dist",
      compatibility: {
        date: "2026-03-22",
        flags: ["nodejs_compat"],
      },
      env: {
        DB: db,
        APP_PUBLIC_URL: config.appUrl,
        AUTH_ISSUER_URL: config.auth.issuerUrl,
        AUTH_CLIENT_ID: `shedflare-anki`,
        OWNER_EMAIL: config.ownerEmail,
      },
      domain: new URL(config.appUrl).hostname,
    });

    return {
      app: "anki" as const,
      url: worker.url ?? config.appUrl,
      configuredUrl: config.appUrl,
      workerName: worker.workerName,
      dbId: db.databaseId,
    };
  }),
);

export default AnkiStack;
