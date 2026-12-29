<p align="center">
  <a href="https://statuswire.foo"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/statuswire-stacked-dark.svg"><img src="docs/images/statuswire-stacked-light.svg" height="112" alt="statuswire"></picture></a>
</p>

<h3 align="center">Is it your build, or is it GitHub?</h3>

<p align="center">One step in your CI. It warns you when a service you depend on has an incident, and checks again if the build fails.</p>

<p align="center">
  <a href="#quick-start"><b>Quick start</b></a> ·
  <a href="#recipes">Recipes</a> ·
  <a href="#inputs">Inputs</a> ·
  <a href="#trust">Trust</a> ·
  <a href="https://github.com/boffti/statuswire">The wall</a>
</p>

<p align="center">
  <a href="https://github.com/boffti/statuswire-action/actions/workflows/ci.yml"><img src="https://github.com/boffti/statuswire-action/actions/workflows/ci.yml/badge.svg?branch=main" alt="Checks on the main branch"></a>
  <a href="https://github.com/boffti/statuswire-action/releases/latest"><img src="https://img.shields.io/github/v/release/boffti/statuswire-action?label=release&style=flat-square&labelColor=171717&color=52525b" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-52525b?style=flat-square&labelColor=171717" alt="MIT license"></a>
  <a href="https://www.npmjs.com/package/statuswire"><img src="https://img.shields.io/npm/v/statuswire?label=npm&logo=npm&logoColor=white&style=flat-square&labelColor=171717&color=cb3837" alt="The statuswire command on npm"></a>
  <a href="https://claude.ai/plugins/id/7eea8ed1-8491-4851-bdeb-684f65c70388%40anthropic-plugin-directory?via=directory"><img src="https://img.shields.io/badge/Claude-plugin-ae5630?logo=claude&logoColor=white&style=flat-square&labelColor=171717" alt="The statuswire plugin in Claude&#39;s directory"></a>
</p>

<p align="center">
  <picture><source media="(min-width: 1100px) and (prefers-color-scheme: dark)" srcset="docs/images/run-dark.svg"><source media="(max-width: 1099px) and (prefers-color-scheme: dark)" srcset="docs/images/run-phone-dark.svg"><source media="(max-width: 1099px)" srcset="docs/images/run-phone-light.svg"><img src="docs/images/run-light.svg" alt="An example, in motion. A job runs its tests while statuswire reads the status pages of GitHub, npm and Stripe. Stripe reports an incident, the tests fail, and the job asks statuswire what was going on. The answer appears under the job: Incident, Stripe: Elevated API errors, since 13:07 UTC, still open. Nothing reported at that time: GitHub, npm."></picture>
</p>

A red build sends you to your own code first. With this step, the end of the log also says whether a service the job needs reported a problem while it ran.

## Quick start

Put it first in the job, and list the services the job needs:

```yaml
steps:
  - uses: boffti/statuswire-action@v1
    with:
      services: stripe github npm
  - uses: actions/checkout@v7
  - run: npm ci && npm test
```

That is all. It needs no checkout, no token, no permissions and no sign-up. The names are in the [catalogue](https://app.statuswire.foo/catalog).

## What you see

| When | What it asks | What you get |
| --- | --- | --- |
| **At the step** | Which of them have an open incident now? | A warning on the run if there is one. The job goes on, unless `stop` is on |
| **After the job, only if it failed** | Which had an incident or maintenance since the step began? | The answer in the log, and a warning if there was an incident |

The second answer includes what is over by now, and what was already open before the step. Both are also in the job summary.

The end of a failed job's log, with a made-up incident:

```text
This job failed. What the listed services reported since this step began:

Incidents in the last 12 minutes (from 2026-12-23 13:05 UTC): 1 of 3 services.

Incident     Stripe: Elevated API errors
             Since 2026-12-23 13:07 UTC, still open
             https://status.stripe.com/incidents/example

Nothing reported at that time: GitHub, npm
```

## What you can count on

- **It fails your build only if you ask.** Without `stop: true` it only warns. If statuswire itself is down, your job goes on.
- **Tested where it runs.** Every change runs the Action in jobs on Linux, macOS and Windows.
- **Nothing is downloaded when it runs.** [`statuswire/`](statuswire) is the [npm package](https://www.npmjs.com/package/statuswire): one plain JavaScript file you can read. [CI](.github/workflows/ci.yml) compares it with npm byte for byte.
- **Version tags stay put.** [This repo's rules](https://github.com/boffti/statuswire-action/rules) block moving or deleting a version tag such as `v1.0.0`. `v1` moves to the newest 1.x.
- **There is a place for problems.** [Open an issue](https://github.com/boffti/statuswire-action/issues/new/choose), or report a security problem [in private](SECURITY.md).

## Recipes

**Stop before a deploy.** The step fails when a listed service has an open incident, so the deploy does not run:

```yaml
steps:
  - uses: boffti/statuswire-action@v1
    with:
      services: aws cloudflare
      stop: true
  - uses: actions/checkout@v7
  - run: ./deploy.sh
```

**Use names with spaces.** With a comma or a new line in the list, those separate the services:

```yaml
- uses: boffti/statuswire-action@v1
  with:
    services: stripe, Google Cloud, npm
```

**Ask your own copy.** For a wall at `https://status.example.com`, add `/feeds`:

```yaml
- uses: boffti/statuswire-action@v1
  with:
    services: stripe github npm
    from: https://status.example.com/feeds
```

**Pin it.** A tag can be moved. The full commit SHA of a release cannot ([GitHub's advice on actions from others](https://docs.github.com/en/actions/reference/security/secure-use#using-third-party-actions)):

```yaml
- uses: boffti/statuswire-action@1c9a15ecb28e27604b679ce7e2e1d1ce667a2a65 # v1.0.1
  with:
    services: stripe github npm
```

## Inputs

| Input | Effect |
| --- | --- |
| `services` | Required. Up to 50 services, by [id](https://feeds.statuswire.foo/v1/vendors.json) or by name |
| `stop` | `true` makes the step fail when a listed service has an open incident. `false` if left out |
| `from` | The address of [your own copy](https://github.com/boffti/statuswire-feeds/blob/main/docs/run-your-own.md) of statuswire. The `STATUSWIRE_FROM` environment variable does the same |

## When it fails a job

Only with `stop: true` and an open incident. Maintenance, and a status page that could not be read, do not stop a job. Everything else is a warning at most:

- **A wrong name, no name, or a wrong address:** a warning, and nothing is checked. One wrong name is enough for that. The log has the closest ids. It does not fail the job, because the catalogue can change while your workflow does not.
- **A `stop` that is neither `true` nor `false`:** a warning, and it counts as `false`.
- **statuswire not answering within 10 seconds, or answering with an error:** a warning, even with `stop: true`.
- **The part after the job** never changes the job's result.

## Limits

- It only knows what a vendor published. A problem a vendor never posted, or posted after your job ended, is not in it.
- An incident at the same time as your job is not proof that it broke the job.
- A cancelled job, or one that ran into its `timeout-minutes`, gets no report.
- A job that `stop` ended gets no second report. With `continue-on-error` on this step as well, neither does a later failure.
- Each use reports on its own services, and in a matrix each job asks for itself.

## Trust

- **Reads** its three inputs, and a few environment variables, such as the ones that say it runs in CI. It does not read your code or your secrets.
- **Stores** nothing of its own. Your list, your `from` address and the time the step began wait in the runner's state file until the job ends.
- **Sends** one request at the step, and one more after a failed job, to `feeds.statuswire.foo` or the copy you name.

<details>
<summary><b>What is in a request, and what the hosted copy keeps</b></summary>

Each request holds:

- the services you listed
- how many minutes to look back, for the one after the job
- that it runs in CI
- the command's version, as its user agent

No repository name, run id, branch, token or other variable is sent.

Like any server, that copy sees the IP address the request comes from. The hosted copy uses it for a rate limit and does not store it. It keeps daily totals of how often it was asked, from which country, and how often each service was named. [TRUST.md](https://github.com/boffti/statuswire-feeds/blob/main/TRUST.md) has the details.

</details>

## Self-hosted runners

- The runner must be version [2.327.1](https://github.com/actions/runner/releases/tag/v2.327.1) or newer, for Node.js 24.
- It must reach `feeds.statuswire.foo`, or your own copy, over HTTPS. Behind a proxy, set `NODE_USE_ENV_PROXY: 1` in the step's `env`, beside your `HTTPS_PROXY`.

## More

| | |
| --- | --- |
| **Elsewhere** | [The same command in GitLab, CodeBuild or a terminal](https://github.com/boffti/statuswire-feeds/blob/main/cli/README.md) · [In Claude](https://github.com/matangilabs/statuswire-plugin) · [From another AI assistant](https://github.com/boffti/statuswire-feeds/blob/main/docs/mcp.md) |
| **The rest of statuswire** | [The wall](https://github.com/boffti/statuswire) · [The feed service and its open data](https://github.com/boffti/statuswire-feeds) · [Run your own](https://github.com/boffti/statuswire#quick-start) |
| **Check it** | [What the service reads, stores and sends](https://github.com/boffti/statuswire-feeds/blob/main/TRUST.md) · [Security](SECURITY.md) |

## Contributing

Small pull requests are welcome. `node check.mjs` runs the checks, with nothing to install. [CONTRIBUTING.md](CONTRIBUTING.md) says where each kind of change belongs, and how to add a service that is missing.

## License

[MIT](LICENSE) covers this project's code. The fonts inside the picture keep their own license: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The license does not cover the names and logos of the services. Those belong to their owners. statuswire is not affiliated with any of them, and showing one does not mean its owner endorses statuswire.
