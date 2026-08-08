import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "jsonc-parser";
import { stageSubdomain } from "@shedflare/alchemy";

type ExternalAuthConfig = {
  readonly mode: "external";
  readonly issuerUrl: string;
};

export type DeployConfig = {
  readonly appUrl: string;
  readonly ownerEmail: string;
  readonly auth: ExternalAuthConfig;
};

type ConfigFile = {
  readonly appUrl?: unknown;
  readonly ownerEmail?: unknown;
  readonly auth?: unknown;
};

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`CONFIG_INVALID: ${field} must be a non-empty string`);
  }
  return value.trim();
}

function validHttpsUrl(value: string, field: string): string {
  const parsed = new URL(value);
  if (parsed.protocol !== "https:") throw new Error(`CONFIG_INVALID: ${field} must use HTTPS`);
  return parsed.toString().replace(/\/$/, "");
}

function stageUrl(configuredUrl: string, stage: string): string {
  if (stage === "prod") return configuredUrl;
  const url = new URL(configuredUrl);
  const [subdomain, ...domain] = url.hostname.split(".");
  if (!subdomain || domain.length < 2) {
    throw new Error("CONFIG_INVALID: appUrl must use a subdomain for non-production stages");
  }
  url.hostname = [stageSubdomain(subdomain, stage), ...domain].join(".");
  return url.toString().replace(/\/$/, "");
}

function loadConfigFile(): ConfigFile {
  const path = resolve("shedflare.config.jsonc");
  if (!existsSync(path)) return {};
  const parsed = parse(readFileSync(path, "utf8"), undefined, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("CONFIG_INVALID: shedflare.config.jsonc must contain an object");
  }
  return parsed as ConfigFile;
}

export function loadDeployConfig(stage: string): DeployConfig {
  const file = loadConfigFile();
  const auth =
    typeof file.auth === "object" && file.auth !== null && !Array.isArray(file.auth)
      ? (file.auth as Record<string, unknown>)
      : {};
  const configuredUrl = validHttpsUrl(
    requiredString(process.env.SHEDFLARE_APP_URL ?? file.appUrl, "appUrl"),
    "appUrl",
  );
  const ownerEmail = requiredString(
    process.env.SHEDFLARE_OWNER_EMAIL ?? file.ownerEmail,
    "ownerEmail",
  );
  if (!ownerEmail.includes("@")) {
    throw new Error("CONFIG_INVALID: ownerEmail must be an email address");
  }
  const mode = process.env.SHEDFLARE_AUTH_MODE ?? auth.mode;
  if (mode !== "external") {
    throw new Error('CONFIG_INVALID: auth.mode must currently be "external"');
  }
  const issuerUrl = validHttpsUrl(
    requiredString(process.env.SHEDFLARE_AUTH_ISSUER_URL ?? auth.issuerUrl, "auth.issuerUrl"),
    "auth.issuerUrl",
  );

  return {
    appUrl: stageUrl(configuredUrl, stage),
    ownerEmail,
    auth: { mode, issuerUrl },
  };
}
