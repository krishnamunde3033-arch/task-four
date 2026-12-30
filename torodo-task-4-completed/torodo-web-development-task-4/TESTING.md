# Testing notes

## Automated bench

The supplied browser bench is at `bench/index.html`. Serve this repository over HTTP (not `file://`) with `python3 -m http.server 8000`, then open `http://localhost:8000/bench/`. The fixture files in `feeds/`, `spec/`, `design/` and `bench/` are retained from the starter kit.

## Scenario coverage

| Scenario | Expected result |
|---|---|
| Bhuvanghat normal feed | Ready board, sorted upcoming departures, alert and status words |
| Bhuvanghat short labels | Same data with compact labels |
| Majhi Tapu stale feed | Stale state, warning and rows |
| Chandrachar late evening | Empty state and next-day first departure |
| Kaithi Ghat version 2 | Ready state; UTC feed times rendered in IST |
| Nayabazar XSS fixture | Feed text rendered as text, not executable markup |
| Broken JSON | Friendly error state |
| Missing feed | Friendly error state |
| Unsupported schema version | Friendly error state |
| Themed board | Green header and square corners from custom properties |

## Hand-worked Bhuvanghat board

At the demo clock `2027-01-15T07:42:00+05:30`, departures earlier than the one-minute grace window are omitted, remaining departures are sorted by expected time, and the first five are displayed. Expected time is scheduled time plus `delay_min`; boarding status takes precedence over delayed status. The widget calculates countdowns from the frozen demo clock and formats all times in Asia/Kolkata.

## Additional checks to perform before submission

- **Browsers:** The project is written against standard Custom Elements, Shadow DOM, Fetch, AbortController and Intl APIs. Record the actual Chrome/Edge and Firefox versions after running the bench in both; no browser version is claimed here because those interactive manual checks were not performed in this packaging environment.
- **Time zone:** Set browser emulation to `America/New_York` and reload `scenarios.html`; displayed feed times should remain IST because formatting explicitly sets `timeZone: 'Asia/Kolkata'`.
- **Narrow layout:** Inspect the school sidebar at 220 px and a widget at 640 px. The component uses a container query to stack status/countdown below the destination under 300 px.
- **Keyboard/accessibility:** The widget has no focusable controls. Inspect the named section and single polite live region with the browser accessibility tree or a screen reader. Countdown text is outside the live region.
- **Live refresh/cleanup:** Remove `now` from a widget using a feed whose times are in the future. Verify countdown redraws every 30 seconds and feed refreshes at the configured interval. Remove the element and verify requests stop; reinsert it and verify it fetches again.

These manual checks should be completed and the browser versions/results added by the submitter before claiming full cross-browser verification.
