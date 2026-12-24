// After a failed job (post-if in action.yml): what did the listed services report since the step began?
// A post step that fails makes the job fail, so this always exits 0. The command gives up after 10 seconds by itself
// (a name server that never answers can hold it for as long as the machine's own resolver waits).
try {
  const { started, services, from } = JSON.parse(process.env.STATE_asked || "{}");
  if (services) {
    // Rounded up, so that the window holds the moment the step began. The command takes 1 minute to 7 days.
    const minutes = Math.min(Math.max(Math.ceil((Date.now() - started) / 60_000), 1), 7 * 24 * 60);
    console.log("This job failed. What the listed services reported since this step began:\n");
    process.argv = [process.argv[0], "statuswire", "why", `--since=${minutes}m`, ...(from ? [`--from=${from}`] : []), "--", ...services];
    await import("./statuswire/statuswire.js");
  }
} catch (e) {
  console.error(e);
}
process.exitCode = 0;
