# statuswire action

Is it your build, or is it GitHub? One step tells you what the services you depend on say on their own status pages.

```yaml
steps:
  - uses: boffti/statuswire-action@v1
    with:
      services: stripe github npm
  - uses: actions/checkout@v7
  - run: npm ci && npm test
```

If the job then fails, the end of its log says:

```
This job failed. What the listed services reported since this step began:

Incidents in the last 12 minutes (from 2026-12-23 13:05 UTC): 1 of 3 services.

Incident     Stripe: Elevated API errors
             2026-12-23 13:07 to 13:15 UTC
             https://status.stripe.com/incidents/x

Nothing reported at that time: GitHub, npm
```

The same is in the job summary, and an incident is also a warning on the run.

- **At the step** it asks what the services report right now. An open incident is a warning, and the job goes on.
- **After the job, only if it failed,** it asks which of them had an incident or maintenance since the step began. That includes what is over by now, and what was already open before the step.

Put it first, so that the time it looks at covers the whole job. It needs no checkout, no token and no permissions.

## Inputs

| Input | Effect |
| --- | --- |
| `services` | Up to 50 services, by id or by name. The ids are in the [catalogue](https://feeds.statuswire.foo/v1/vendors.json) |
| `stop` | `true` makes the step fail when a listed service has an open incident. `false` if left out. Maintenance, and a status page that could not be read, do not stop a job |
| `from` | The address of [your own copy](https://github.com/boffti/statuswire-feeds/blob/main/docs/run-your-own.md) of statuswire. For a wall at `https://status.example.com` it is `https://status.example.com/feeds`. The `STATUSWIRE_FROM` environment variable does the same |

Spaces separate the services. If there is a comma or a new line in the list, those separate instead, and a name can hold spaces:

```yaml
services: stripe, Google Cloud, npm
```

## When it fails a job

Only with `stop: true` and an open incident. Everything else is a warning at most:

- **A wrong name, no name, or a wrong address:** a warning on the run, and nothing is checked. One wrong name is enough for that. The log has the closest ids. It does not fail the job, because the catalogue can change while your workflow does not.
- **A `stop` that is neither `true` nor `false`:** a warning on the run, and it counts as `false`.
- **statuswire itself not answering within 10 seconds, or answering with an error:** a warning on the run, even with `stop: true`.
- **The part after the job** never changes the job's result.

## Limits

- It only knows what a vendor published. A problem a vendor never posted, or posted after your job ended, is not in it.
- An incident at the same time as your job is not proof that it broke the job.
- A cancelled job, or one that ran into its `timeout-minutes`, gets no report.
- A job that `stop` ended gets no second report. With `continue-on-error` on this step as well, neither does a later failure.
- Each use reports on its own services, and in a matrix each job asks for itself.

## What it sends

One request at the step, and one more after a failed job, to `feeds.statuswire.foo` or the copy you name. Each holds:

- the services you listed
- how many minutes to look back, for the one after the job
- that it runs in CI
- the command's version, as its user agent

No repository name, run id, branch, token or other variable is sent. Like any server, that copy sees the IP address the request comes from. The hosted copy uses it for a rate limit and does not store it. It keeps daily totals of how often it was asked, from which country, and how often each service was named. [TRUST.md](https://github.com/boffti/statuswire-feeds/blob/main/TRUST.md) has the details.

Nothing is downloaded when it runs. [`statuswire/`](statuswire) is the [npm package](https://www.npmjs.com/package/statuswire), and [CI](.github/workflows/ci.yml) compares it with npm byte for byte.

## Pin it

A tag can be moved. The full commit SHA of a release cannot:

```yaml
- uses: boffti/statuswire-action@<full commit SHA> # v1
```

## Self-hosted runners

- The runner must be version 2.327.1 or newer, for Node.js 24.
- It must reach `feeds.statuswire.foo` over HTTPS. Behind a proxy, set `NODE_USE_ENV_PROXY: 1` in the step's `env`, beside your `HTTPS_PROXY`.

## License

[MIT](LICENSE). statuswire is not affiliated with the services it names.
