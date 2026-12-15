import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { discover, labelFor, preflight } from "./subdomains.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "sites-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const add = (file) => {
    const path = join(root, file);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, "");
  };
  return { root, add };
}

test("folder-only sites and built apps each get their own custom domain", t => {
  const { root, add } = fixture(t);
  add("nicholasjohnson.com/package.json");
  add("demo/index.html");
  add("notes.nicholasjohnson.com/package.json");
  add("notes.nicholasjohnson.com/dist/index.html");
  const sites = discover(root);
  assert.equal(sites.size, 2);
  const demo = sites.get("demo.nicholasjohnson.com");
  assert.deepEqual(demo.routes, [{ pattern: "demo.nicholasjohnson.com", custom_domain: true }]);
  assert.equal(demo.assets.directory, join(root, "demo"));
  assert.equal(sites.get("notes.nicholasjohnson.com").assets.directory,
    join(root, "notes.nicholasjohnson.com/dist"));
});

test("reject invalid, reserved and duplicate hostnames and private files", t => {
  for (const name of ["www", "www.nicholasjohnson.com", "a.b", "-foo", "bad_", "A"]) {
    assert.throws(() => labelFor(name));
  }
  const { root, add } = fixture(t);
  add("demo/index.html");
  add("demo.nicholasjohnson.com/index.html");
  assert.throws(() => discover(root), /Duplicate/);
  add("demo/.env");
  assert.throws(() => discover(root), /Unexpected/);
});

test("allow new and repeat deployments but refuse DNS and Worker conflicts", async () => {
  const hostname = "demo.nicholasjohnson.com";
  const sites = new Map([[hostname, { name: "nicholasjohnson-sub-demo" }]]);
  const check = (owners, records) => preflight(sites, async path => {
    if (path.startsWith("/zones?")) return [{ id: "zone" }];
    if (path.includes("/workers/domains?")) return owners;
    assert.equal(path, "/zones/zone/dns_records?name=" + hostname);
    return records;
  });
  await check([], []);
  await check([{ hostname, service: "nicholasjohnson-sub-demo" }], [{}]);
  await assert.rejects(check([], [{}]), /already in use/);
  await assert.rejects(check([{ hostname, service: "other" }], []), /already in use/);
});
