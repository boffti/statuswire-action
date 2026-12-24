// The step itself: what do the listed services report right now?
// It runs the published statuswire command, carried in statuswire/, inside this process: no shell and no download.
import { appendFileSync } from "node:fs";

const started = Date.now();
const input = (name) => (process.env[`INPUT_${name}`] ?? "").trim();
// Only fixed text goes in here, so nothing needs escaping.
const annotate = (level, message) => console.log(`::${level} title=statuswire::${message}`);

const text = input("SERVICES"), from = input("FROM"), stop = input("STOP").toLowerCase();
const services = text.split(/[,\n]/.test(text) ? /[,\n]/ : /\s+/).map((name) => name.trim()).filter(Boolean);
if (!["", "true", "false"].includes(stop)) annotate("warning", "The input `stop` takes true or false. It is something else here, so an incident will not stop this job.");

try {
  // After "--" nothing is an option, whatever a name looks like.
  process.argv = [process.argv[0], "statuswire", "check", ...(stop === "true" ? ["--stop"] : []), ...(from ? [`--from=${from}`] : []), "--", ...services];
  await import("./statuswire/statuswire.js");
  if (process.exitCode === 1) {
    // Nothing is saved, so post.mjs does not tell the same news again.
    // ponytail: with continue-on-error on this step the job goes on, and a later failure gets no report either.
    annotate("error", "Stopped here because `stop` is on and a listed service has an open incident. The log of this step says which.");
  } else if (process.exitCode) {
    // ponytail: one wrong name and none is checked, because the service refuses the whole question.
    annotate("warning", "Nothing was checked, because an input of this step is wrong. The log of this step says which.");
    process.exitCode = 0;
  } else {
    appendFileSync(process.env.GITHUB_STATE, `asked=${JSON.stringify({ started, services, from })}\n`);
  }
} catch (e) {
  console.error(e);
  process.exitCode = 0; // a fault in here is not the build's
}
