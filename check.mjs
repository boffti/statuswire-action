// Run: node check.mjs
// Runs the two scripts the way a GitHub runner does (inputs, saved state and a summary file per step), against a
// made-up statuswire on this machine. `node check.mjs serve <port>` runs only that server, for ci.yml.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------- a made-up statuswire: what it answers depends only on the names asked ----------
let asked = [];
const server = createServer(async (req, res) => {
  let body = "";
  for await (const part of req) body += part;
  if (req.method !== "POST") return res.end("ready");
  const { services, minutes } = JSON.parse(body);
  asked.push({ url: req.url, services, minutes });
  if (services.includes("silent")) return; // never answers
  const now = Date.now(), at = (ago) => new Date(now - ago * 60_000).toISOString();
  const wrong = services.flatMap((s, index) => (/^(stripe|npm|github|evil|google cloud)$/i.test(s) ? [] : [{ index, did_you_mean: [{ id: "github" }] }]));
  if (wrong.length) return res.writeHead(400).end(JSON.stringify({ error: "x", unknown: wrong }));
  const title = { stripe: "Elevated API errors", evil: "\n::error::x\r##[error]x %0A::error::x" };
  const incident = (s) => ({ title: title[s], kind: "incident", phase: "Investigating", at: at(90), start: at(90), link: "https://status.example/x" });
  res.end(JSON.stringify({ v: 1, at: at(0), published: at(1), from: at(minutes ?? 0), services: services.map((s) => ({
    id: s, name: s, page: "https://status.example", state: title[s] ? "incident" : "ok", open: title[s] && [incident(s)], incidents: title[s] ? [incident(s)] : [],
  })) }));
});
const serving = process.argv[2] === "serve";
await new Promise((ok) => server.listen(serving ? Number(process.argv[3]) : 0, "127.0.0.1", ok));
if (!serving) {
  await checks(`http://127.0.0.1:${server.address().port}`);
  server.closeAllConnections();
  server.close();
  console.log("statuswire action: all checks passed");
}

async function checks(FROM) {
  const dir = mkdtempSync(join(tmpdir(), "statuswire-action-"));
  const metadata = readFileSync(new URL("action.yml", import.meta.url), "utf8").replaceAll("\r\n", "\n"); // git on Windows adds the \r
  const file = (stage) => fileURLToPath(new URL(new RegExp(`^  ${stage}: (\\S+)$`, "m").exec(metadata)[1], import.meta.url));

  async function run(stage, env) {
    asked = [];
    const state = join(dir, "state"), summary = join(dir, "summary");
    for (const f of [state, summary]) writeFileSync(f, "");
    const child = spawn(process.execPath, [file(stage)], { cwd: dir, env: { GITHUB_ACTIONS: "true", CI: "true", GITHUB_STATE: state, GITHUB_STEP_SUMMARY: summary, ...env } });
    let log = "";
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (d) => (log += d));
    const hung = setTimeout(() => child.kill(), 20_000); // then `code` is null, which no check expects
    const code = await new Promise((ok) => child.on("close", ok));
    clearTimeout(hung);
    // The runner splits a line of the state file at its first "=".
    const saved = Object.fromEntries(readFileSync(state, "utf8").split("\n").filter(Boolean).map((l) => [`STATE_${l.slice(0, l.indexOf("="))}`, l.slice(l.indexOf("=") + 1)]));
    return { code, log, saved, asked, summary: readFileSync(summary, "utf8"), notes: log.split(/\r\n|\r|\n/).filter((l) => /^\s*::|##\[/.test(l)) };
  }
  const main = (services, { stop = "false", from = FROM, ...env } = {}) => run("main", { INPUT_SERVICES: services, INPUT_STOP: stop, INPUT_FROM: from, ...env });
  const post = (saved) => run("post", saved);

  // After the job, only when it failed. The runner decides that from this line.
  assert.match(metadata, /^  post-if: failure\(\)/m);
  assert.match(metadata, /^  using: node24$/m);
  // Stopping a job is only ever asked for.
  assert.match(metadata, /^  stop:\n(?:    .*\n)*?    default: "false"$/m);

  // ---------- how names are separated ----------
  for (const [text, names] of [
    ["stripe github npm", ["stripe", "github", "npm"]], ["  stripe\t github  ", ["stripe", "github"]], ["stripe github\n", ["stripe", "github"]],
    ["stripe, Google Cloud,npm,", ["stripe", "Google Cloud", "npm"]], ["stripe\r\nGoogle Cloud\n\nnpm\n", ["stripe", "Google Cloud", "npm"]], ["Google Cloud,", ["Google Cloud"]],
  ]) assert.deepEqual((await main(text)).asked, [{ url: "/v1/check", services: names, minutes: undefined }], text);

  // ---------- the step: it warns, and stops only when told to ----------
  const warned = await main("stripe npm");
  assert.deepEqual([warned.code, warned.notes.length], [0, 1]);
  assert.match(warned.notes[0], /^::warning title=statuswire::Open incidents: 1 of 2 services\..*Elevated API errors/);
  assert.match(warned.summary, /### statuswire check/);
  for (const stop of ["true", "TRUE"]) {
    const stopped = await main("stripe npm", { stop });
    assert.equal(stopped.code, 1);
    assert.ok(stopped.notes.some((n) => /^::error title=statuswire::Stopped here/.test(n)));
    // Its own stop is not told a second time after the job.
    const after = await post(stopped.saved);
    assert.deepEqual([after.code, after.log, after.summary, after.asked], [0, "", "", []]);
  }
  assert.equal((await main("npm github", { stop: "true" })).code, 0);

  // ---------- after a failed job ----------
  const { saved } = await main("stripe, Google Cloud");
  const began = (ago) => ({ STATE_asked: JSON.stringify({ ...JSON.parse(saved.STATE_asked), started: Date.now() - ago }) });
  const after = await post(began(12.2 * 60_000));
  assert.deepEqual([after.code, after.asked], [0, [{ url: "/v1/why", services: ["stripe", "Google Cloud"], minutes: 13 }]]);
  assert.match(after.log, /^This job failed\..*\n\nIncidents in the last 13 minutes [^]*Since .*, still open/m); // one that was open before the step began, too
  assert.match(after.summary, /### statuswire why/);
  for (const [ago, minutes] of [[0, 1], [-3_600_000, 1], [30 * 86_400_000, 10_080]]) assert.equal((await post(began(ago))).asked[0].minutes, minutes); // at once, a clock set back, a very long job
  // Nothing saved, or something else than was saved: quiet or not, never a failure.
  for (const state of [{}, { STATE_asked: "" }, { STATE_asked: "{" }]) assert.deepEqual([(await post(state)).code, asked.length], [0, 0]);

  // A service that left the catalogue during the job, and a name that looks like an option.
  assert.deepEqual([(await post({ STATE_asked: JSON.stringify({ started: Date.now(), services: ["githb", "--json"], from: FROM }) })).code, asked[0].services], [0, ["githb", "--json"]]);

  // ---------- mistakes in the inputs: said on the run, and the build goes on ----------
  for (const [services, options, requests, said] of [
    ["stripe githb", { stop: "true" }, 1, /no service "githb" in the catalogue\. Did you mean github/], [" \n", {}, 0, /at least one service/], ["npm", { from: "ftp://x" }, 0, /must be an http or https address/],
  ]) {
    const r = await main(services, options);
    assert.deepEqual([r.code, r.asked.length, r.saved, r.notes], [0, requests, {}, ["::warning title=statuswire::Nothing was checked, because an input of this step is wrong. The log of this step says which."]], services);
    assert.match(r.log, said);
  }
  const yes = await main("stripe", { stop: "yes" });
  assert.deepEqual([yes.code, yes.asked.length], [0, 1]);
  assert.match(yes.notes[0], /^::warning title=statuswire::The input `stop` takes true or false\./);

  // ---------- names and titles from elsewhere are text: not options, not shell, not workflow commands ----------
  const names = ["--json", "--stop", "$(touch canary)", "; touch canary", "::error::x", "%0A::error::x", "##[error]x"];
  const odd = await main(names.join(","));
  assert.deepEqual([odd.asked[0].services, odd.code, odd.notes.length, existsSync(join(dir, "canary"))], [names, 0, 1, false]);
  const evil = await main("evil");
  assert.deepEqual([evil.notes.length, (await post(evil.saved)).notes.length], [1, 1]); // our own warning, and nothing else that starts one

  // ---------- statuswire not answering: never a failure, not even with stop, and never a hang ----------
  const gone = { STATE_asked: JSON.stringify({ started: Date.now(), services: ["npm"], from: "http://127.0.0.1:9" }) };
  const quiet = { STATE_asked: JSON.stringify({ started: Date.now(), services: ["silent"], from: FROM }) };
  const slow = await Promise.all([main("silent", { stop: "true" }), post(quiet)]);
  assert.ok(Date.now() - JSON.parse(slow[0].saved.STATE_asked).started > 9_000); // when the step began, not when it got its answer
  for (const r of [await main("npm", { stop: "true", from: "http://127.0.0.1:9" }), await post(gone), ...slow]) {
    assert.equal(r.code, 0);
    assert.match(r.log, /statuswire could not be reached/);
  }
  // Nor is a fault in the script itself, here a state file that cannot be written.
  assert.deepEqual([(await main("npm", { GITHUB_STATE: dir })).code, asked.length], [0, 1]);
  // The after-job part asks again, in case it was only a moment.
  assert.ok((await main("npm", { from: "http://127.0.0.1:9" })).saved.STATE_asked);

  rmSync(dir, { recursive: true });
}
