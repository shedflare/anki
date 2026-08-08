import { afterEach, describe, expect, test } from "vite-plus/test";
import { loadDeployConfig } from "./config.ts";

const original = {
  appUrl: process.env.SHEDFLARE_APP_URL,
  ownerEmail: process.env.SHEDFLARE_OWNER_EMAIL,
  authMode: process.env.SHEDFLARE_AUTH_MODE,
  authIssuerUrl: process.env.SHEDFLARE_AUTH_ISSUER_URL,
};

afterEach(() => {
  for (const [name, value] of Object.entries({
    SHEDFLARE_APP_URL: original.appUrl,
    SHEDFLARE_OWNER_EMAIL: original.ownerEmail,
    SHEDFLARE_AUTH_MODE: original.authMode,
    SHEDFLARE_AUTH_ISSUER_URL: original.authIssuerUrl,
  })) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("standalone deploy config", () => {
  test("derives an isolated URL for a non-production stage", () => {
    process.env.SHEDFLARE_APP_URL = "https://anki.example.com";
    process.env.SHEDFLARE_OWNER_EMAIL = "owner@example.com";
    process.env.SHEDFLARE_AUTH_MODE = "external";
    process.env.SHEDFLARE_AUTH_ISSUER_URL = "https://auth.example.com";

    expect(loadDeployConfig("pilot-run")).toEqual({
      appUrl: "https://anki-pilot-run.example.com",
      ownerEmail: "owner@example.com",
      auth: { mode: "external", issuerUrl: "https://auth.example.com" },
    });
  });

  test("rejects unsupported authentication modes", () => {
    process.env.SHEDFLARE_APP_URL = "https://anki.example.com";
    process.env.SHEDFLARE_OWNER_EMAIL = "owner@example.com";
    process.env.SHEDFLARE_AUTH_MODE = "embedded";
    process.env.SHEDFLARE_AUTH_ISSUER_URL = "https://auth.example.com";

    expect(() => loadDeployConfig("prod")).toThrow("auth.mode");
  });
});
