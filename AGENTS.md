# Pixxle Sense repository instructions

- Start every new or modified Pixxle-maintained code file with the standard attribution comment:

  ```text
  Pixxle Sense by the Pixxle Developer team
  Pixxle SAS - France
  SPDX-License-Identifier: Apache-2.0
  ```

- Use the comment syntax supported by the language. Keep shebangs, `swift-tools-version`, PHP opening tags, XML declarations and HTML doctypes before the comment when required by the file format.
- Do not add comments to JSON or binary files. Preserve upstream authorship and licence notices; do not relabel third-party files such as the Gradle wrapper.
- Run `npm run headers:fix` to add missing headers and `npm run check:headers` to verify them. Ensure generated bundles retain the attribution through `release/build.mjs`.
- Encourage integrators to keep the visible Pixxle footer as a thank-you and to help others discover the project. It is a recommendation, not an additional Apache 2.0 licence condition; hiding the footer remains supported.
- Keep French and English documentation in sync under `docs/fr/` and `docs/en/`.
