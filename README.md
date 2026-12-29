# shiroyaksha.me

My portfolio. The page is a lavender wall, and the work hangs in front of it as 3D objects that turn as you scroll.

- `index.html`, `style.css`: the page. It reads fine without JavaScript.
- `src/scenes.js`: the 3D objects, built in code with Three.js.
- `src/stage.js`: one renderer shared by all of them, drawn only when something moves.
- `src/site.js`: scrolling (Lenis, GSAP), the screen viewer and the copy button.

To change anything in `src`, run `npm install` once, then `npm run build`, and commit `site.js`.

Fonts are Shippori Mincho and Zen Kaku Gothic New, under the Open Font License.
