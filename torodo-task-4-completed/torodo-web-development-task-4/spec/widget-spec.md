# `<nadipaar-departures>` widget specification (W1 to W15)

Nadipaar Ferry Co-operative (fictional) - office team, January 2027. Version 1.0.

Partner websites (a guest house, a school, the market committee and others) want to show the next boats from their nearest jetty. They are small organisations with simple websites and different styles. They will paste **one script tag and one HTML element**. Your widget must look right and behave the same on every one of those sites.

The test bench in `bench/` checks most of these rules automatically. The reviewer checks the rest by hand.

---

## W1. Delivery

- One file, `nadipaar-departures.js`, at the root of your repository. Plain JavaScript: no framework, no `import` of other files, no build step, no external fonts or CDNs.
- At most **30 KB** (30,720 bytes) as written. Readable code with comments is fine.
- It works when loaded with `<script src="nadipaar-departures.js" defer></script>` and also as `type="module"`.
- It defines the element `nadipaar-departures` once. Loading the file twice must not throw an error: check `customElements.get` first, and keep your `class` and variables inside a function or block so a second copy does not clash with the first in the page's global scope.

## W2. Attributes

| Attribute | Meaning | Rules |
| --- | --- | --- |
| `src` | URL of the jetty's JSON feed | Required. Fetch it with `GET`. |
| `limit` | How many departures to show | Whole number from 1 to 10. Default 5. Not a number: use 5. Below 1: use 1. Above 10: use 10. |
| `labels` | Full or short texts | `full` (default) or `short`. Anything else: use `full`. |
| `now` | Freeze the clock (for demos and tests) | An ISO 8601 date-time with an offset, such as `2027-01-15T07:42:00+05:30`. When it is set and valid: use it as the current time, fetch the feed **once**, and set **no timers**. Invalid: ignore it. |
| `refresh` | Seconds between feed reloads | Default 60. Below 30: use 30. Above 600: use 600. Ignored while `now` is set. |

Changing any attribute after the element is on the page must update it:

- a new `src` (or `now`) loads the feed again;
- a new `limit` or `labels` re-draws from the data already loaded, **without** fetching again.

## W3. Isolation

- Use an **open** Shadow DOM (`attachShadow({ mode: "open" })`). Put all your markup and all your styles inside it.
- Add nothing to the host page's `<head>` or `document.adoptedStyleSheets`. Use no global CSS class names.
- The host page's CSS must not change how the widget looks. Selectors do not cross the shadow boundary, but **inherited properties do** (`color`, `font-family`, `font-size`, `line-height`, `text-align`, `white-space`, `letter-spacing` and more). Set the values you need on your own wrapper element inside the shadow root.
- Use `px` or `em` for sizes inside the widget, not `rem`. Some partner pages change the root font size. Use a base size of 16 px on your wrapper unless `--nadipaar-font-size` is set.

## W4. Theming

Partners may change these CSS custom properties on the element or any parent. Use these names and defaults:

| Property | Default | Used for |
| --- | --- | --- |
| `--nadipaar-accent` | `#3b1f4a` | Header background |
| `--nadipaar-accent-text` | `#ffffff` | Header text |
| `--nadipaar-bg` | `#ffffff` | Widget background |
| `--nadipaar-text` | `#1f1630` | Main text |
| `--nadipaar-muted` | `#5d5468` | Secondary text |
| `--nadipaar-radius` | `12px` | Corner radius |
| `--nadipaar-font` | `system-ui, "Segoe UI", Roboto, "Noto Sans", sans-serif` | Font family |
| `--nadipaar-font-size` | `16px` | Base font size |

Also expose these parts with the `part` attribute, so partners can use `::part()`: `header`, `clock`, `alert`, `row`, `time`, `status`, `message`.

## W5. Reading the feed

Feeds come in two versions, described in `feed-schema.md`. Turn both into the same internal shape first (one small "normalise" function), then draw from that shape only.

- Ignore fields you do not know.
- `schema_version` other than 1 or 2, a missing `departures` array, invalid JSON, a network error or an HTTP status that is not 2xx: this is an **error** (W8).

## W6. Which departures to show

1. Drop departures with status `departed` (version 2 only).
2. The **expected time** is the scheduled time plus the delay. For a cancelled departure, use the scheduled time.
3. Drop any departure whose expected time is more than 60 seconds before now.
4. Sort by expected time, earliest first. If two are equal, sort by `trip_id`. **The feed is not in order.**
5. Keep the first `limit` departures.

## W7. What each row shows

Each departure is one row with:

- the **expected time** as `HH:MM`, 24-hour, in **Indian Standard Time** whatever the visitor's device time zone is, inside `<time datetime="...">` (any valid ISO date-time for that moment);
- if delayed, the scheduled time as well, struck through (`<s>` or `<del>`);
- the **destination** (`to {place}`), the **route name** and, if present, the **pier**;
- the **status label**, from `strings.json`:

  | Status | When | Label (full) |
  | --- | --- | --- |
  | `cancelled` | status is `cancelled` | Cancelled |
  | `boarding` | status is `boarding` (even if it is also late) | Boarding |
  | `delayed` | delay is 1 minute or more | Delayed {n} min |
  | `on-time` | everything else | On time |

- the **countdown**, except for cancelled rows: `in {n} min`, where n is the whole minutes from now to the expected time, rounded down; `Due` when that is less than 1 minute.

Status must never be shown by colour alone: the words are always there.

## W8. States

The element keeps an attribute `state` on itself, always one of:

| `state` | When | What to show |
| --- | --- | --- |
| `loading` | Before the first answer | The `loading` label |
| `ready` | Rows to show, feed is fresh | Alerts and rows |
| `stale` | Rows to show, but `generated_at` is more than 10 minutes before now | Alerts, rows and the `stale` message with the last update time |
| `empty` | No rows left after W6 | The `empty` message, plus `first_tomorrow` if the feed gives the next day's first departure |
| `error` | Anything in W5's error list | The `error` message and nothing else |

Put state messages in an element with `part="message"`. After an error, a later successful refresh must recover.

## W9. Header

Show the jetty name (full or short, as `labels` says) and the current time (`HH:MM`, IST) with the `now` label. When `now` is set, show that time. Mark the header `part="header"` and the clock `part="clock"`.

## W10. Alerts

Show each alert above the rows with `part="alert"`, full or short, as `labels` says (fall back to the full text if the short text is missing). For `severity: "warning"` show the `warning` label before the text (visible, or visually hidden next to an icon).

## W11. Security

- Never put text from the feed into `innerHTML`, `outerHTML` or `insertAdjacentHTML`. Use `textContent` and `createElement`. Fixed template strings that contain no feed data are fine.
- Fetch with `credentials: "omit"`.

## W12. Accessibility

- The widget is a region named "Next boats from {jetty}" (the `region` label), for example a `<section aria-label="...">` inside the shadow root.
- Use a list (`<ol>`) or a table for the rows.
- Have **one** polite live region (`aria-live="polite"`) that announces only changes of state or a new alert. The countdowns change every 30 seconds: keep them **out** of the live region.
- Text and status colours meet WCAG AA contrast (4.5:1) with the default theme.

## W13. Timers and clean-up

When `now` is not set:

- re-draw the countdowns every 30 seconds;
- reload the feed every `refresh` seconds.

When the element is removed from the page (`disconnectedCallback`), clear **every** timer and cancel any fetch that is still running (`AbortController`). When it is added back, start again.

## W14. Layout

- Works in any width from 220 px to 640 px, with no sideways scrolling inside the widget. At narrow widths, let the text wrap and stack.
- Follow `design/board-mockup.svg` and `design/design-notes.md` for colours, spacing and type.

## W15. Event

After every draw, dispatch a `CustomEvent` named `nadipaar-departures:render` from the element, with `bubbles: true`, `composed: true` and `detail: { state, rows }` (`rows` = number of rows shown).

---

## The contract the bench relies on

- `element.shadowRoot` is not `null` (open mode).
- `element.getAttribute("state")` follows W8.
- Rows: elements with `part~="row"`, each with `data-trip="<trip_id>"` and `data-status="on-time|delayed|boarding|cancelled"`, in display order.
- Header: an element with `part~="header"` whose text includes the jetty name.
- Messages: an element with `part~="message"`.
- Labels: exactly as in `strings.json`, with `{n}`, `{time}`, `{jetty}`, `{place}` and `{pier}` replaced.
