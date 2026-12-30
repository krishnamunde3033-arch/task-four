# Design notes for the departures board

From: the co-operative's volunteer designer. Read with `board-mockup.svg` (the Bhuvanghat board at 07:42 with `limit="5"`). The mockup is a guide: match the hierarchy, colours and spacing, not every pixel.

## Layout

- Card with `--nadipaar-radius` corners and a 1 px border `#d9d0e0` on `--nadipaar-bg`.
- **Header** (accent background): small "Next boats" label above the jetty name on the left; small "Now" label above the clock on the right. Padding 16 px.
- **Alerts** below the header, 12 px from the card edges. Warning: background `#fff4d6`, border `#e6cf8a`. Info: background `#efe6f5`, border `#d9d0e0`. Radius 8 px.
- **Rows**, separated by a 1 px line `#d9d0e0`:
  - left: expected time, 20 px bold, `font-variant-numeric: tabular-nums`; under it, for delayed boats, the scheduled time struck through, 12 px, muted;
  - middle: "to {place}" 15 px semibold; under it the route name and pier, 12 px, muted;
  - right: the status chip; under it the countdown, 12 px, muted.
- Below 300 px wide: move the status chip and countdown under the destination, left-aligned. Container queries (`@container`) are a good fit because the widget does not know the page width.

## Status chips

| Status | Background | Text | Contrast |
| --- | --- | --- | --- |
| On time | `#1e7a46` | `#ffffff` | 5.3:1 |
| Delayed | `#f2c14e` | `#3b2a00` | 8.2:1 |
| Boarding | `#5b3470` | `#ffffff` | 9.7:1 |
| Cancelled | `#b3261e` | `#ffffff` | 6.5:1 |

Chips are 22 px tall, fully rounded, 12 px semibold text. For cancelled rows, also strike through or fade the destination so the row reads as "not running" at a glance.

## States

- **Loading:** three grey placeholder bars the height of a row, or the loading label. No spinner needed.
- **Stale:** keep the rows, add the message in a pale amber box under the header.
- **Empty:** a friendly message in the body area: "No more boats today." and, on its own line, "First boat tomorrow: 06:24".
- **Error:** only the message, in a pale red box (`#fde2df` background, `#7d1a10` text). No rows.

## Type and motion

- System fonts only. Test the short labels too, with `labels="short"`.
- No animation is needed. If you add any, respect `prefers-reduced-motion`.
- Focus outlines visible if you add anything focusable.
