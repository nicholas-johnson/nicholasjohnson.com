import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

import { labelFor } from "./subdomains.mjs";

const [name, portText] = process.argv.slice(2);
const port = Number(portText);
if (!name || labelFor(name) !== name || name === "site" ||
    !Number.isInteger(port) || port < 4001 || port > 65535) {
  throw new Error("Usage: pnpm new-site <lowercase-subdomain> <port 4001-65535>. www and site are reserved.");
}

const dir = `apps/${name}`;
const host = `${name}.nicholasjohnson.com`;
const site = JSON.parse(readFileSync("apps/nicholasjohnson.com/package.json", "utf8"));
const write = (path, data) => writeFileSync(`${dir}/${path}`,
  typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n");

mkdirSync(dir); // Refuse to overwrite any existing app.
mkdirSync(`${dir}/src/pages`, { recursive: true });
write("package.json", {
  name, private: true, type: "module",
  scripts: { dev: "astro dev", build: "astro build", preview: "astro preview" },
  dependencies: { astro: site.dependencies.astro },
});
write("astro.config.mjs", `import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://${host}",
  server: { port: ${port} },
});
`);
write("tsconfig.json", { extends: "astro/tsconfigs/strict" });
write("src/pages/index.astro", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${host}</title>
  </head>
  <body>
    <main>
      <h1>${host}</h1>
      <a href="https://nicholasjohnson.com/">Nicholas Johnson</a>
    </main>
  </body>
</html>
`);
execFileSync("pnpm", ["install", "--no-frozen-lockfile"], { stdio: "inherit" });
console.log(`Run pnpm nx dev ${name}. Merging to main will publish https://${host}.`);
