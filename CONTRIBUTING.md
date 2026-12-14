# Contributing

Thanks for helping improve cleanmask-three!

## Setup

```bash
git clone <repo-url>
cd cleanmask-three
npm test          # Node >= 18, no dependencies to install
npm run demo      # try the interactive demo
```

## Guidelines

- Keep the core (`src/index.js`) dependency-free and renderer-agnostic.
- Three.js-specific code belongs in `src/three.js` (peer dependency).
- Add a test for every behavior change (`test/`, Node's built-in runner).
- Keep the public API small; discuss new options in an issue first.
- Update `CHANGELOG.md` under "Unreleased" in your PR.

## Pull requests

1. Fork, branch from `main`.
2. Make the change + tests; `npm test` must pass.
3. Describe what changed and why; link the related issue if any.
