# Veterans Run Club website

A plain HTML site for [Veterans Run Club](https://www.instagram.com/veteransrunclub/) in New Orleans. There is no build step: open `index.html` in a browser, or upload the folder to any web host.

## Common changes

- **Announce a run location:** in `index.html`, find the run by its date and add `data-place`, `data-detail` and the visible text, following the January run. Update `vrc-2027-runs.ics` too, so calendar downloads match.
- **Change a photo:** replace the file in `images/` and keep the same name.
- **Make a reel play on the page:** put the video in `videos/` and add `data-video="videos/name.mp4"` to that reel's link in `index.html`. It plays silently when scrolled into view.
- **Change the picture at the top:** edit `art/skyline.js`, then run `node art/skyline.js`.
- **Change the group chat links:** they are in the "Fall in with us" section of `index.html`.

The "Next run" banner picks the next date from the list of runs automatically.
