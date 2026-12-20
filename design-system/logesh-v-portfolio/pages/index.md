# Logesh V portfolio home page

## Cinematic edition · 19 December 2026

The home page now follows the [cinematic portfolio reference](https://github.com/gireeshkumarreddy/cinematic-portofilo). The active files are `src/pages/index.astro`, `src/styles/cinema.css`, `src/scripts/cinema.ts` and `src/scripts/film.ts`. The earlier white stage is archived below.

- The title uses Anton over a red print texture. Oswald labels and Manrope body text accompany the black, amber and blue scenes. All fonts and media load locally.
- The opening plays 202 frames from the supplied Gemini video at 1.18× speed, then holds the standing pose. The two halves of each frame contain the subject and the mask. WebGL or Canvas 2D combines them. The poster covers reduced motion, skip and failed playback.
- `src/components/SceneFilm.astro` and `src/scripts/backgrounds.ts` manage the seven additional films. The website keeps the twelve skill tiles, clock, six project buttons and contact links interactive. The timeline and project gallery stay in view while scrolling. In the closing sequence, the car slides in from the left and covers the portrait. Scrolling back reverses that transition.
- Desktop wheels ease into each chapter with Lenis. Touch, keyboard and anchor navigation remain native. The scene wrappers keep the anchors stable while their contents overlap along a feathered edge. The contact transition uses the reference's exponential damper and quintic curve, with the incoming video kept in focus.
- The numbered source takes stay outside the site. The browser uses local MP4, WebM and WebP files in `public/film`. The closing shots use 2× scaling with a locally restored detail layer. Only the visible part of the studio portrait is encoded, with an eight-frame overlap around the first blink. The car master is scaled to 1920 × 972 for browser playback. The other scenes and the car use twelve-frame overlaps.
- Only to regenerate the seven numbered takes, install FFmpeg and run `npm install --prefix .astro/upscale --ignore-scripts --no-save onnxruntime-node@1.17.3`. Save [realesr-general-x4v3-dn50.onnx](https://huggingface.co/Danielmm78/realesrgan-general-x4v3) as `.astro/video-sr.onnx`. The restoration script checks its SHA-256 before use. Normal site builds only need the rendered assets.
- Run `node tools/restore-detail.mjs "path/to/folder"` and then `node tools/prepare-scenes.mjs "path/to/folder"` from the project root. The folder must contain the original `2.mp4`, `3.mp4`, `4.mp4`, `5.mp4`, `6.mp4`, `7a.mp4` and `7b.mp4` takes. Corner positions, studio crops and frame counts are specific to these files. Keep the intermediate files in `.astro` until both commands finish.
- The pause button beside the menu stops the background movies. Opening a dialog also pauses them. The site requests no background video when the device prefers reduced motion. Verify this on a fresh page load and check that the contact scene resumes when scrolling back up.
- The skills stage leads to a five-date timeline, six projects, two proposals, research and the contact sequence. Project descriptions, links and dates live in `src/data/site.ts`. The two-column cover sheet follows the project order with the upcoming pair in its final row. Keep the display names and fields in `Gallery.astro` aligned with that order.
- To regenerate the opening from the original white studio clip, install dependencies and put FFmpeg on the path. From the project root run `node tools/prepare-hero.mjs "path/to/gemini_generated_video_9a54ac45.mp4"`. This replaces the two packed videos and the poster in `public/film` and regenerates `src/data/walk.json`. Check the crop, mask and resting frame before using different footage.
- Run `npm run build` and `npm run preview`. Check early skip, replay, keyboard navigation, each project dialog, direct links to `#upcoming` and `#contact`, mobile widths and reduced motion.

<details>
<summary>Archived white stage · 17 December 2026</summary>

This page used the white and blood-red direction requested on 17 December 2026. Its theme is in `src/styles/global.css`.

## Visual system

- Use cool white `#f8f9fa`, ink `#111319`, secondary copy `#49505b`, and deep crimson `#c30723`. Keep the stage lights neutral. Reserve crimson for type, controls, small accents and the footer.
- Set headings in Space Grotesk, body text in Manrope, and section numbers and figure labels in IBM Plex Mono. Keep the grid subtle behind text.
- The opening stage uses neutral CSS gradients in `src/styles/global.css`. The shadow lifts to reveal a white spotlight. Keep the backdrop free of scenery or geometry.

## Portrait and motion

Both the hero and About portrait use the original 682 × 1024 photograph at `public/hero.png`. `src/components/Silhouette.astro` supplies one outline for the static and animated poses. The renderer compensates for the faded alpha of the original shoes before applying this outline. Keep the source file unchanged.

The nine-step entrance lasts about five seconds. The figure starts at roughly one third of the final size. The floor lights come up first, then the overhead light reveals the face and clothing. Scrolling from the standing pose adds three steps. If scrolling starts early, the camera moves while the entrance continues at its own pace. Once the feet leave the viewport, the camera can complete the move without starting another walk.

`src/scripts/gait.ts` computes the feet, hips and knees in 3D using the 682 × 1024 photograph as the standing pose. `src/scripts/character.ts` projects the joint motion onto a textured mesh. The primary renderer uses WebGL 2. Canvas 2D follows the same joints if WebGL is unavailable. If the silhouette or proportions change, update the joints, coat outline and shoe boundaries together.

`src/scripts/motion.ts` moves one canvas between the two layout anchors. The spotlight fades as the portrait window crops the figure at its bottom edge. The other sections retain their normal scroll positions. With reduced motion or no JavaScript, both sections show the fully lit static artwork.

Test a fresh page load, a replay while partway down the page, a scroll to About and back, a direct #about link, resizing mid-scroll, mobile menu navigation and reduced motion. Check that the feet meet the ground, the portrait enters its frame without a jump, and no section has horizontal overflow.

## Project cards

At 960 × 680 CSS pixels and above, the project cards stack as the visitor scrolls. Each card uses its measured height to keep the Results section readable before the next card covers it. Keyboard focus inside the list releases the stack. Smaller windows and reduced motion use the regular grid.

A separate Upcoming Projects section follows the six featured projects. Olist and SevaSaathi are proposals. Show their scope and intended tools without suggesting measured results or a published demo.

## Archived illustration prompt (unused)

```text
Use case: style-transfer. Create a single gorgeous full-length smooth ANIME illustration of the young Indian man in the first photo for his personal AI engineering portfolio. First image is the full-length edit target; second image is close-up reference for identity. Preserve his individual face, warm medium brown complexion, distinctive voluminous swept-up wavy black hair, understated fine moustache and tiny chin stubble, confident relaxed expression and gaze, and the fashion of the reference. Stylize clearly as beautiful hand-drawn modern Japanese animated feature key art. Very clean, expressive fine ink contours, subtly larger intelligent dark eyes, polished geometric cel shading, painterly highlights and soft bounced light. A little rich crimson rim lighting glancing off the RIGHT edges of his hair, cheek, shoulder and clothes, narrow deep red inner lining on his open blazer near the hem. Fitted tailored charcoal-black suit, matching charcoal open collar black dress shirt, belt with silver buckle, slim tailored slacks, polished black lace up dress shoes. Casual grown-up fashion model proportions. BOTH hands tucked into pants pockets like photo, elbows slightly out. Stand still facing directly towards camera with weight centered, feet slightly apart with a clearly visible gap between his legs, both shoes fully visible at same height. Relaxed shoulders, subtle head tilt and hint of a smile. Straight-on perspective with body facing front. One single character centered, fill tall vertical portrait canvas from head to feet with only slim breathing room above hair and below shoes, no cropping. Completely transparent alpha background, crisp clean silhouette, no ground shadow, no scenery, no props, no text, no logo. No photorealism, no 3D render, no chibi, no costume or technology on the body. An elegant, stylish, very appealing anime version of THIS man.
```

</details>
