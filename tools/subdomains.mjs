import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const zone = "nicholasjohnson.com";

export function labelFor(folder) {
  const label = folder.endsWith("." + zone) ? folder.slice(0, -zone.length - 1) : folder;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,41}[a-z0-9])?$/.test(label) || label === "www") {
    throw new Error(`Invalid or reserved subdomain folder: ${folder}`);
  }
  return label;
}

export function discover(root = resolve("apps")) {
  const sites = new Map();
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const folder = entry.name;
    if (folder === zone || folder.startsWith(".") || !entry.isDirectory()) continue;
    const label = labelFor(folder);
    const host = `${label}.${zone}`;
    if (sites.has(host)) throw new Error(`Duplicate hostname: ${host}`);
    const dir = join(root, folder);
    const built = existsSync(join(dir, "package.json"));
    const assets = built ? join(dir, "dist") : dir;
    const index = join(assets, "index.html");
    if (!existsSync(index) || !lstatSync(index).isFile() || lstatSync(assets).isSymbolicLink()) {
      throw new Error(`Missing regular file: ${index}`);
    }
    if (!built) {
      for (const file of readdirSync(dir, { recursive: true, withFileTypes: true })) {
        if (file.isSymbolicLink() || (file.name.startsWith(".") && file.name !== ".well-known") ||
            /^(node_modules|wrangler\..*|.*\.pem|.*\.key)$/.test(file.name)) {
          throw new Error(`Unexpected file in public site: ${join(file.parentPath, file.name)}`);
        }
      }
    }
    sites.set(host, {
      name: `nicholasjohnson-sub-${label}`,
      compatibility_date: "2026-01-01",
      workers_dev: false,
      assets: { directory: assets, not_found_handling: "404-page" },
      routes: [{ pattern: host, custom_domain: true }],
    });
  }
  return sites;
}

async function cloudflare(path) {
  const response = await fetch("https://api.cloudflare.com/client/v4" + path, {
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
  });
  const data = await response.json();
  if (!response.ok || !data.success || !Array.isArray(data.result)) {
    throw new Error(`Cannot check ${path}: ${JSON.stringify(data.errors)}`);
  }
  return data.result;
}

// Non-interactive Wrangler can replace DNS records without a prompt.
export async function preflight(sites, api = cloudflare) {
  if (!sites.size) return;
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const [active] = await api(`/zones?name=${zone}&status=active&account.id=${account}`);
  if (!active) throw new Error(`No active zone for ${zone}`);
  for (const [host, config] of sites) {
    const domains = await api(`/accounts/${account}/workers/domains?hostname=${host}`);
    const owner = domains.find(d => d.hostname === host);
    if (owner?.service === config.name) continue;
    if (owner || (await api(`/zones/${active.id}/dns_records?name=${host}`)).length) {
      throw new Error(`${host} is already in use. Resolve the conflict before deploying.`);
    }
  }
}

if (import.meta.main) {
  const dry = process.argv.includes("--dry-run");
  const sites = discover();
  if (!dry) await preflight(sites);
  const temp = mkdtempSync(join(tmpdir(), "subdomains-"));
  try {
    for (const [host, config] of sites) {
      console.log(`${host} → ${config.name}`);
      const path = join(temp, host + ".json");
      writeFileSync(path, JSON.stringify(config));
      execFileSync("wrangler", ["deploy", "--config", path, ...(dry ? ["--dry-run"] : [])], {
        stdio: "inherit",
      });
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
