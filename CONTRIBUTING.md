# Contributing to Pixxle Sense

Thank you for helping improve Pixxle Sense. Report reproducible issues and include the question, expected source passage and actual response when relevant. Do not submit private website captures or confidential user data.

## Source attribution

New Pixxle-maintained code files begin with the standard comment:

```js
/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
```

Use the file's native comment syntax. Required first-line declarations stay first. JSON and binary files do not accept comments; upstream files retain their own notices. This project header identifies the project and publisher, not the individual author of every contribution. Preserve existing contributor and third-party notices.

```sh
npm ci
npm run headers:fix
npm run check:headers
npm run typecheck
npm run build
npm test
```

Header checks run in GitHub Actions. The release builder adds the same attribution to generated code before packaging and calculating hashes.

## Visible acknowledgement

Please consider keeping **Pixxle Sense [Pixxle logo] — © current year - Pixxle** visible in your integration. It is a simple way to thank the team and help other developers discover the project. This is a recommendation, not an additional licence condition. Existing branding options remain available; preserve legal notices as required by Apache 2.0.

[French documentation](docs/fr/README.md) · [English documentation](docs/en/README.md)
