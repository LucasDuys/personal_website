# 4 Arena: notes

Idea: his hall. The hero is him as a black silhouette in front of 10,000 lights; the page that follows is a normal, laid out dark site lit by that hall, and it ends with the crowd again.
Type: Anybody (width axis) for headlines, Archivo for text.
Colour: midnight black ground, saffron only for him, powder blue for everybody else. Recall is the one blue section, like a lit screen.
Motion: scroll is one to one. Every 3D picture sits in the page, draws in once, answers the pointer, and only renders while it is on screen (views in main.js, one shared WebGL context, copied into a canvas per picture).

## State (22 Dec, 22:00): LAYOUT READY
Whole page stands in real layout, 5.8 screens, every section works. Now: motion and finish, phone, reduced motion, speed.
Modules: core.js (renderer, finishing pass), arena.js (hall, crowd, sign), him.js (silhouette), journey.js (columns, tree of 500, photo in 500 pieces), recall.js, work.js (folders), main.js (views, page).
