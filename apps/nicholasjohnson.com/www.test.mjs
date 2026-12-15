import assert from "node:assert/strict";
import test from "node:test";
import worker from "./www.mjs";

for (const path of ["/", "/courses/?a=1&a=2", "//example.com/a%20b?x=%2F"]) {
  test(`www redirects ${path} to the HTTPS apex`, () => {
    const response = worker.fetch(new Request("http://www.nicholasjohnson.com" + path));
    assert.equal(response.status, 301);
    assert.equal(response.headers.get("location"), "https://nicholasjohnson.com" + path);
  });
}
