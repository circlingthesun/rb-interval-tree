# Contributing

Use Node.js 24 LTS and npm to work on the project. Run the following from the repository root.

```sh
npm ci
npm run test:prod
npm run test:package
```

The production checks run Biome, strict TypeScript checking, and the unit suite with coverage thresholds. The package test builds and installs the release tarball in a temporary directory, then checks the CommonJS, ESM, browser, and TypeScript entry points.

Use `npm run test:watch` while editing. `npm run build` writes the distributable files to `dist/`. `npm run docs` generates the API reference in `docs/`. The development tools use modern Node.js. The distributed library has no runtime package dependencies.
