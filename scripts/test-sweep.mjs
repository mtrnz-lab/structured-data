// End-to-end test of the daily sweep with an in-memory database (node:sqlite)
// standing in for D1 and fake Browser Rendering and Resend APIs.
// Checks: retry after a rate-limited request, baseline creation, one email for
// new changes, no second email for the same change. Run with `npm test`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const root = new URL("..", import.meta.url);
const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("migrations/001_init.sql", root), "utf8"));

const D1 = {
  prepare(sql) {
    let args = [];
    const statement = {
      bind(...values) {
        args = values.map((value) => (value === undefined ? null : value));
        return statement;
      },
      async all() {
        return { results: db.prepare(sql).all(...args) };
      },
      async first() {
        return db.prepare(sql).get(...args) ?? null;
      },
      async run() {
        db.prepare(sql).run(...args);
        return { success: true };
      },
    };
    return statement;
  },
};

const { runDueChecks } = await import(new URL("cloudflare/shared/monitoring.mjs", root));
const { createTarget } = await import(new URL("cloudflare/shared/repository.mjs", root));

let title = "First title";
let refuseNext = 1;
const emails = [];

globalThis.fetch = async (url, init) => {
  if (String(url).startsWith("https://api.resend.com/")) {
    emails.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ id: "test" }), { status: 200 });
  }
  if (refuseNext > 0) {
    refuseNext -= 1;
    return new Response(
      JSON.stringify({ success: false, errors: [{ message: "Rate limit exceeded" }] }),
      { status: 429, headers: { "Retry-After": "1" } }
    );
  }
  const html = `<html><head><title>${title}</title><link rel="canonical" href="https://example.com/"></head><body></body></html>`;
  return new Response(JSON.stringify({ success: true, result: html }), { status: 200 });
};

const env = {
  ALERT_EMAIL_FROM: "Monitor <monitor@example.com>",
  ALERT_EMAIL_TO: "owner@example.com",
  BROWSER_RUN_API_TOKEN: "test-token",
  CLOUDFLARE_ACCOUNT_ID: "test-account",
  DB: D1,
  MONITOR_CHECK_DELAY_MS: "50",
  RESEND_API_KEY: "re_test",
};

const appState = (key) => db.prepare("SELECT value FROM app_state WHERE key = ?").get(key)?.value;
const statuses = () => db.prepare("SELECT status FROM targets ORDER BY label").all().map((row) => row.status);
const makeDue = () => db.exec("UPDATE targets SET last_check_at = '2000-01-01T00:00:00.000Z'");

await createTarget(env, { defaultLabel: () => "a", label: "Page A", url: "https://example.com/" });
await createTarget(env, { defaultLabel: () => "b", label: "Page B", url: "https://example.org/" });

await runDueChecks(env);
assert.deepEqual(statuses(), ["baseline", "baseline"], "a rate-limited page is retried");
assert.equal(emails.length, 0);
assert.equal(appState("last_sweep_email"), "no new alerts");

title = "Second title";
makeDue();
await runDueChecks(env);
assert.deepEqual(statuses(), ["changed", "changed"]);
assert.equal(emails.length, 1, "one email for the sweep");
assert.match(emails[0].subject, /2 pages changed/);
assert.deepEqual(emails[0].to, ["owner@example.com"]);
assert.equal(appState("last_sweep_email"), "email sent");

makeDue();
await runDueChecks(env);
assert.equal(emails.length, 1, "the same change is not emailed twice");

console.log("sweep test OK");
