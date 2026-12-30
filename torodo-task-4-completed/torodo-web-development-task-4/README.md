https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/
https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/bench/

# Task 4: Embeddable Departures Widget

This repository contains a dependency-free JavaScript custom element, `<nadipaar-departures>`, that reads version 1 and version 2 ferry feeds and renders an isolated, responsive departures board. It formats times in Indian Standard Time, sorts and filters upcoming departures, and shows delays, cancellations, alerts, empty feeds and errors. The open Shadow DOM protects the widget from partner-page CSS, while CSS custom properties and exposed parts allow controlled theming. Feed content is added with DOM creation and `textContent`, never interpreted as HTML. A useful next improvement would be adding automated cross-browser tests to continuous integration.

**Before publishing:** replace `YOUR-GITHUB-USERNAME` and `YOUR-REPOSITORY` in the first two lines with your actual GitHub Pages account and repository, then enable Pages for the repository root. The project has not been published to a GitHub account from this environment.

## Project files

- `nadipaar-departures.js` — standalone custom element.
- `hosts/` — two partner examples with the widget embedded.
- `scenarios.html` — ten demo scenarios.
- `bench/` — supplied automated acceptance bench.
- `feeds/`, `spec/`, `design/` — supplied fixtures and specifications.
- `EMBED.md` — partner integration and theming guide.
- `TESTING.md` — test notes and manual checks.
