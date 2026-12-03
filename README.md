# 8mm

A Super 8 camera in the browser. Load a cartridge, hold the trigger to film, eject, then play the roll on the deck or record it out as a video.

Works fully offline once opened: `sw.js` precaches the whole app (fonts and the MP4 muxer are self-hosted), and rolls are kept in IndexedDB. Screens use hash routes (`#/`, `#/camera/<roll>`, `#/deck/<roll>`), so Back steps between them. When a new version is deployed, an amber lamp appears on the camera; tap it to update.

Bump `VERSION` in `sw.js` with every release so installed copies pick up the change.
