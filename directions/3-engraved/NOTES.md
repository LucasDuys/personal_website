# 3 Engraved

LAYOUT READY (22 Dec evening): one scrolling page, all sections in place.

Idea: a share certificate that became a website. He is drawn only with lines; seven of those lines leave the first plate, run down the whole page as its thread (past the sheet, round the medal, round the talk photo, between the Recall windows, under the folders) and end in the last portrait. One of them becomes the 500.
Taken from the Replay film: deep flat grounds, bone paper with real shadows, light high-contrast serif, room round the objects.
Type: Noto Serif Display 250, width 84 percent (headings, story, replies), Hanken Grotesk (everything else). Grounds: oxblood (hero, proof), sage (about, Recall, work), navy (contact). Seal red only for the two marks, the second bead, wax and hover.
Motion: the page scrolls one to one. Things come to life once when reached (sheet inks in, marks are struck, medal turns up, one line splits to 500, portrait rises, headings swell from lines, thread grows). The pointer is the light and a finger on the plate (a wave through the lines).

How it works: #plate is one WebGL canvas that lies in the page behind the words, a little taller than the window, and is moved with the scroll; everything is drawn in page coordinates (gl.js, stage.js, shaders.js). main.js measures the elements (L), weaves the thread (thread.js, check: `node thread.js`) and runs the light. recall.js, folders.js. bake/ makes assets/ from the photos: `node bake/bake.mjs`.
Tools and the earlier scene version: ~/CLAUDE-SESSIONS-2026-12-22/personal-site/work/3-engraved/

## Open
see the end of this file while work goes on: phone thread and spacing, reduced motion, tray polish, frame times
