# lucasduys.com
Plain HTML, CSS and JavaScript in `site/`, no build. A push to `main` puts it live (Vercel, `vercel.json`).
Look at it: `python3 -m http.server 4192 -d site`, then http://127.0.0.1:4192
- `main.js`: one smoothed scroll value drives the opening photo, the sentence and the pictures. `parts.js`: Recall to try, folders. `busy.js`: the year on GitHub, fed by `api/commits.mjs` (a Vercel function; without it, as on the local server above, the section is left out). Check: `node test/commits.mjs`.
- Rules: PRODUCT.md (what it may say) and DESIGN.md (how it looks).
- `depth.jpg` is a depth map of the opening photo. Font: Hanken Grotesk, SIL Open Font License.
