# 5 Painted

LAYOUT READY (22 Dec 21:30). One continuous page, scroll one to one, every picture is its own canvas in the document.

Idea: a page illustrated by one good painter. A brush engine I wrote (paint.js) paints every picture stroke by stroke, once, when you reach it. The red sky of the opening runs on behind the proof and ends in torn dry strokes on raw white; Recall is a green field, the footer a blue one.
Type: Libre Caslon Condensed 500 for everything said, Hanken Grotesk for interface and chat. No italics.
Colours: coral #CE3E43, green #1F5C3A, blue #1F4AA8, yellow #F6C232 for "him" in a crowd, raw white #FDFBF6.
Motion: pictures paint in once (about 1.2 s). Then they are plain images, nothing runs. The visitor's pointer is a brush: it repaints him, makes the stadium wave, bends the 500 strokes, and wipes the covered word in "Building [patch] in stealth": there is only ever another coat of paint.
From the references: flat strong sky, five values per material, paper where strokes run out, small flecks.

## How it is made
- paint.js: engine (instanced ribbons, bristles, height lit from the side) and coat() = one flat ground. scenes.js: crowd (10,000), race (70), fan (500), patch, laptop. main.js: Pic = one picture, its layout, its interaction. recall.js, folders.js.
- data/*.bin: planned strokes of him, 20 bytes each; data/*-sdf.webp: his outline.
- Planner and image maker (not shipped): ~/CLAUDE-SESSIONS-2026-12-22/personal-site/work/5-painted/ : `python rooms.py behind talkroom portraitroom` (numpy, opencv, scikit-image, pillow), `python scenes.py prints award`, then `node make.mjs [torn|key|...]` writes img/*.webp. one.mjs = still of one section.

## State
Done: layout, all sections, engine, Recall, folders.
Open: phone pass, reduced motion pass, keys and folder clicks tested, frame times, page weight.
