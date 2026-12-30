# Partner guide: Nadipaar Departures

Add the script once and place one element wherever the board should appear. The script and feed paths below are relative to the page URL; adjust them if your site uses another folder layout.

```html
<script src="/nadipaar-departures.js" defer></script>
<nadipaar-departures src="/feeds/BHG.json"></nadipaar-departures>
```

## Attributes

| Attribute | Default | Behaviour |
|---|---|---|
| `src` | Required | URL to a JSON feed. Uses GET; only successful HTTP responses with schema version 1 or 2 are accepted. |
| `limit` | `5` | Whole number from 1 to 10. Invalid values use 5; values outside the range are clamped. |
| `labels` | `full` | `full` or `short`; other values use `full`. |
| `now` | Current time | Optional ISO 8601 timestamp including `Z` or an explicit UTC offset. Freezes time, fetches once and disables timers. **Demo/test only; remove it on a live partner site.** |
| `refresh` | `60` seconds | Reload interval, clamped to 30–600 seconds. Ignored when `now` is valid. |

Changing `src` or `now` reloads the feed. Changing `limit` or `labels` redraws without another request.

## Theme properties

Set these custom properties on the element or one of its ancestors:

| Property | Default | Purpose |
|---|---|---|
| `--nadipaar-accent` | `#3b1f4a` | Header background |
| `--nadipaar-accent-text` | `#ffffff` | Header text |
| `--nadipaar-bg` | `#ffffff` | Board background |
| `--nadipaar-text` | `#1f1630` | Main text |
| `--nadipaar-muted` | `#5d5468` | Secondary text |
| `--nadipaar-radius` | `12px` | Board corner radius |
| `--nadipaar-font` | `system-ui, "Segoe UI", Roboto, "Noto Sans", sans-serif` | Font family |
| `--nadipaar-font-size` | `16px` | Base font size |

Example:

```html
<nadipaar-departures src="/feeds/CHC.json"
  style="--nadipaar-accent:#176b45;--nadipaar-accent-text:#fff;--nadipaar-radius:0px">
</nadipaar-departures>
```

## CSS parts

The open shadow root exposes `header`, `clock`, `alert`, `row`, `time`, `status` and `message` for `::part()` styling. For example:

```css
nadipaar-departures::part(header) { background: #176b45; }
nadipaar-departures::part(row) { padding-block: 1rem; }
```

## States

- `loading`: loading message while the first feed request is pending.
- `ready`: current departures and any feed alerts.
- `stale`: departures remain visible with a warning when `generated_at` is more than ten minutes old.
- `empty`: no upcoming departures; shows the next day's first departure when supplied.
- `error`: friendly unavailable message for missing, broken, unsupported or failed feeds. A later successful refresh recovers automatically.

The widget uses an open Shadow DOM, accessible named region, a single polite live region, keyboard-friendly non-interactive content, and text-only insertion for feed values. Times are always shown in Indian Standard Time.
