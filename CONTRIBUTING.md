# Contributing

Small pull requests are welcome. Please do not report a security problem in an issue or pull request: [SECURITY.md](SECURITY.md) says how to do it privately.

## Run the checks

You need Node.js 24. There is nothing to install.

```bash
node check.mjs
```

It runs both scripts the way a GitHub runner does, against a made-up statuswire on your machine. It asks no real service. A pull request also runs the Action itself on Linux, macOS and Windows.

## Where things are

| Path | What it holds |
| --- | --- |
| `action.yml` | The inputs, and which script runs when |
| `main.mjs` | The step itself: what is open right now |
| `post.mjs` | After a failed job: what was reported since the step began |
| `check.mjs` | The checks |
| `docs/picture/` | The moving picture in the README. `node docs/picture/make.mjs` draws its four files again |
| `statuswire/` | An exact copy of the [npm package](https://www.npmjs.com/package/statuswire). Do not edit it here: CI compares it with npm |

## Where a change belongs

- **How the Action behaves:** here.
- **The words of a report, or what is sent:** [`cli/` in statuswire-feeds](https://github.com/boffti/statuswire-feeds/tree/main/cli), where the command is made.
- **A service that is missing or read wrongly:** [Add a vendor](https://github.com/boffti/statuswire/blob/main/CONTRIBUTING.md#add-a-vendor).

## Keep to these

- It never fails a job unless `stop` is `true`.
- It downloads nothing when it runs, and has no dependencies.
- Service names and incident titles come from others. They are never an option, a shell command or a workflow command.
- A change to what it reads, stores or sends also changes [Trust](README.md#trust) in the README.
