# Departures feed: schema versions 1 and 2

Each jetty publishes one JSON file. The co-operative's server is moving from version 1 to version 2 jetty by jetty, so for a while **both versions are live**. Kaithi Ghat already sends version 2.

All examples are synthetic. The files in `feeds/` are fixtures that copy real situations; do not edit them.

---

## Version 1

```json
{
  "schema_version": 1,
  "generated_at": "2027-01-15T07:41:20+05:30",
  "jetty": { "code": "BHG", "name": "Bhuvanghat Main Jetty", "name_short": "Bhuvanghat Jetty" },
  "departures": [
    {
      "trip_id": "R1-BHG-0800-WKD",
      "route": "R1",
      "route_name": "Town Crossing",
      "route_name_short": "Town",
      "to": "Pipaltola",
      "to_short": "Pipaltola",
      "pier": "A",
      "scheduled": "2027-01-15T08:00:00+05:30",
      "delay_min": 0,
      "status": "scheduled"
    }
  ],
  "alerts": [
    { "id": "AL-201", "severity": "warning", "text": "Fog on the river...", "text_short": "Fog: ..." }
  ],
  "first_departure_next_day": "2027-01-16T05:30:00+05:30"
}
```

| Field | Notes |
| --- | --- |
| `generated_at` | When the server made the file. Times have a `+05:30` offset. |
| `departures` | **Not sorted.** May include boats that have already left. |
| `scheduled` | Timetable time. |
| `delay_min` | Whole minutes late. **May be `0`, `null` or missing**: treat `null` and missing as 0. |
| `status` | `scheduled`, `boarding` or `cancelled`. |
| `name_short`, `route_name_short`, `to_short`, `text_short` | Short texts for `labels="short"`. May be missing: use the full text. |
| `pier` | Optional. |
| `alerts` | May be an empty array or missing. `severity` is `info` or `warning`. |
| `first_departure_next_day` | Optional. Sent late in the day. |

Departures may carry extra fields (for example `vessel`). Ignore them.

## Version 2 (what changed)

```json
{
  "schema_version": 2,
  "generated_at": "2027-01-15T02:11:05Z",
  "jetty": { "code": "KTG", "name": { "full": "Kaithi Ghat", "short": "Kaithi" } },
  "departures": [
    {
      "trip_id": "R4-KTG-0845-NMK",
      "route": { "id": "R4", "name": { "full": "Market Boat", "short": "Market" } },
      "destination": { "full": "Nayabazar Ghat", "short": "Nayabazar" },
      "pier": null,
      "scheduled": "2027-01-15T03:15:00Z",
      "expected": "2027-01-15T03:20:00Z",
      "status": "scheduled"
    }
  ],
  "alerts": [
    { "id": "AL-204", "severity": "warning", "text": { "full": "...", "short": "..." } }
  ],
  "next_day_first": "2027-01-16T00:57:00Z"
}
```

| Change from version 1 | What to do |
| --- | --- |
| Times are in **UTC** (`Z`) | Still show them in IST. 03:15Z is 08:45 IST. |
| Names are objects `{ "full": ..., "short": ... }` | For the jetty, route, destination and alert text. |
| `delay_min` is gone; `expected` is new | Delay in minutes = `expected - scheduled`. `expected` is `null` when cancelled. |
| New status `departed` | Never show these. |
| `first_departure_next_day` is renamed `next_day_first` | Same meaning. |
| `pier` may be `null` | Treat like missing. |

## Any other version

`schema_version` 3 does not exist yet. If you see any version other than 1 or 2, show the error state. Do not guess.
