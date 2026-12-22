# 5 Painted

Idea: the whole page is one canvas, painted over again and again by a brush engine (paint.js). Each section is one poster: flat ground, one picture on the right, headline and one plain sentence always in the same top left corner. The visitor holds a brush too, but never needs it.
Type: Libre Caslon Condensed 500 for posters, Hanken Grotesk for interface and chat. White on colour, no italics.
Colours: coral #CE3E43 = his story, deep green #1F5C3A = Recall, track blue #1F4AA8 = work and contact. Yellow is only ever "him". Raw paper only as the bottom strip, where the nav lives.
Motion: crossing into a section starts one paint-over that always finishes by itself (about 1.2 s): 4 or 5 big strokes wipe the old poster and its text, the new text is wiped on, the picture is painted. Then it stands still.
From the references: flat strong sky, five values, paper at the edge where strokes run out, small flecks, type in the corner.

## How it is made
- data/*.bin: planned strokes, 20 bytes each (6 x uint16 curve, uint16 width, rgb, dryness, clip flag, layer), data/*-sdf.webp: his outline, keeps edges crisp.
- Planner (Python, numpy + opencv): ~/CLAUDE-SESSIONS-2026-12-22/personal-site/work/5-painted/ (brush.py = strokes, back.py + people.py = him, rooms.py = him inside his surroundings: `python rooms.py behind talkroom portraitroom`, scenes.py award = print for the folder). Paths to the work folder venv: any Python with numpy, opencv, scikit-image, pillow.
- test.html?n=behind&h=1350&x=0&y=0&bg=CE3E43 shows one planned painting in the engine (delete before shipping).

## State
Done: engine, planner, paintings of back, talk, portrait, award. index.html and style.css first draft.
Open: main.js (scenes, transitions, visitor brush), key/folder/brush images, folders, Recall, phone, reduced motion, measurements.
