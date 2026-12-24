# Security policy

## Report a problem privately

Please do not open a public issue for a security problem.

Use GitHub's private vulnerability reporting for this repo:

1. Open the [new report form](https://github.com/boffti/statuswire-action/security/advisories/new). It is also under the repo's **Security** tab, as **Report a vulnerability**.
2. Say what you found, how to reproduce it, and what harm it could do.

Only the maintainers see the report. No email address is needed, and none is published.

## What counts

Reports about these are welcome:

- A service name, an incident title or a link that makes the Action run a command, set a variable or write a warning of its own on your run.
- Anything that makes it read or send data the [README](README.md#trust) says it does not.
- A way to make it fail a job without `stop: true`.
- A difference between `statuswire/` and the npm package of the same version.
- Build problems. For example a workflow in this repo that can be abused.

For a problem in the service that answers, use [statuswire-feeds](https://github.com/boffti/statuswire-feeds/blob/main/SECURITY.md). A vendor's status page being wrong, slow or down is not in scope.

## Versions

Fixes go into a new 1.x release, and `v1` moves to it. If you pin a commit SHA, update the pin to get them.

## How this repo is protected

- `main` changes only through a pull request that passed the checks.
- A version tag such as `v1.0.0` cannot be moved or deleted.
- The workflows pin every action to a full commit hash, keep credentials out of the checkout, and give each job only the permissions it needs.
