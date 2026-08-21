import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse as parseJsonc } from "jsonc-parser";
import { stageSubdomain } from "@shedflare/alchemy";
import { object, optional, parse, string } from "valibot";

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
  readonly appUrl?: string;
  readonly ownerEmail?: string;
  readonly auth?: { readonly mode?: string; readonly issuerUrl?: string };
};

const ConfigFileSchema = object({
  appUrl: optional(string()),
  ownerEmail: optional(string()),
  auth: optional(object({ mode: optional(string()), issuerUrl: optional(string()) })),
});

function requiredString(value: string | undefined, field: string): string {
  if (value === undefined || value.trim() === "") {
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
  return parse(
    ConfigFileSchema,
    parseJsonc(readFileSync(path, "utf8"), undefined, {
      allowTrailingComma: true,
      disallowComments: false,
    }),
  ) satisfies ConfigFile;
}

export function loadDeployConfig(stage: string): DeployConfig {
  const file = loadConfigFile();
  const auth = file.auth ?? {};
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
