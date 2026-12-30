# Security

Please report a vulnerability privately through [GitHub's advisory form](https://github.com/gqsnt/axylo/security/advisories/new), not in an issue. Include the version, a short reproduction and what an attacker could do.

Fixes go into the latest release.

## What Axylo promises

- Labels, names and other text from your options are written as text, never parsed as HTML, in the browser and in server-rendered markup.
- Charts add no inline scripts or styles, so they work with a Content Security Policy without `unsafe-inline`.
- The packages run no install scripts and make no network requests.

Colours and similar values from your options are written into SVG attributes. Validate them like any other value if they come from users.
