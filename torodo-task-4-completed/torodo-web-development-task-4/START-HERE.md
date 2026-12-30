# Start here: Task 4, Embeddable Departures Widget

This is all you need for your certificate. `README.md` describes the full version. It is optional, for those who want to do more.

## Steps

1. **Look at the example.** You build a small departures board that other websites can add with one line. Look at starter/design/board-mockup.svg and starter/feeds/BHG.json.
2. **Make your own tag.** Write a custom element, for example nadipaar-departures, in JavaScript. Use a shadow root, so that the styles of the other website do not change it.
3. **Show the boats.** Load the feed with fetch and show time, place and pier for each boat. Use textContent and never innerHTML. Test it with starter/feeds/NYB-xss.json.
4. **Show delays.** Show "on time", "10 minutes late" and "cancelled" in words, not only in colours.
5. **Handle problems.** Show a friendly text when there are no boats (starter/feeds/CHC-empty.json) and when the feed is broken (starter/feeds/PPT-broken.json).
6. **Put it on two websites.** Add your board to two of the three pages in starter/hosts. Do not change their CSS.
7. **Test small and large.** Test it at 220 and at 640 pixels width, and with the keyboard.
8. **Publish and explain.** Put the two pages on GitHub Pages. The README shows the line that a website owner must copy.

## What you submit

- The links to the two live pages
- The GitHub repository link with a README

Write this title at the top of your work: **Task 4: Embeddable Departures Widget**

Paste one link that opens without signing in into Task 4 on your Torodo dashboard. More links go into the note for your reviewer.

## What your reviewer looks for

- The board looks right on both pages.
- Text from the feed never runs as code.
- Empty and broken feeds show a friendly text.
- The README has the line to copy.
