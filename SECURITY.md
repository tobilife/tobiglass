# Security

## Supported versions

The latest release receives fixes.

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private reporting: the **Security** tab of this repository, then **Report a vulnerability**. Include what you did, what happened and what you expected. You should hear back within 7 days.

## What the library does and does not do

- It makes no network requests and stores nothing.
- It injects one `<svg>` with filters and one stylesheet per document or shadow root, and sets `backdrop-filter` and one custom property on glass elements. With a Content Security Policy, `img-src` must allow `data:` (the displacement and rim-light maps are PNG data URLs); constructable stylesheets are used where available, so `style-src` needs no `unsafe-inline` for the library itself.
- `toast()` inserts text with `textContent`. Strings are never parsed as HTML.
- Templates load no outside resources; the build rejects one that does.
