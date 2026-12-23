# Pixel Forge Studio 2.0

Static site — vanilla HTML/CSS/JS + GSAP, ScrollTrigger, Lenis, Three.js (all vendored in `assets/vendor`, no CDN, no build step).
Deploy: drag the folder to Netlify (or `netlify deploy --dir=.`). `netlify.toml` and `_redirects` are included.

## Structure
- `index.html` — cinematic home (hero → services → creation → works → products → process → about → research → contact)
- `software.html`, `GitSyncPro.html`, `pptx-to-pdf.html`, `license.html`, `blog.html`, `blog-post.html?id=N`, `404.html`
- `css/` — variables, reset, global, navigation, hero, sections, projects, products, blog, animations, responsive
- `js/` — main (shared), navigation, three-scenes (3D engine), animations (Lenis/GSAP), projects, products, blog, interactions
- `data/` — projects.json, blogs.json, products.json, services.json, site.json (edit these to change content)
- `assets/` — images (AVIF/WebP + `source/` originals untouched), models (GLB), fonts (self-hosted), vendor libs (three, GLTFLoader+meshopt, GSAP, ScrollTrigger, Lenis), icons

## How the 3D works (v2: the studio)
One fixed canvas behind the whole page. The hero is now your uploaded 3D room (`assets/models/studio-room.glb`, mobile: `studio-room-lite.glb`), replacing the PF cubes.
Scroll story: scan-line build (Spark) → orbit (Transformation) → camera flies inside past the screens (Engineering) → settles on the monitors (Creation) → backdrop while you read work/process/about (Portfolio) → pulls out to the wide shot (Next reality).
The model's 13 animations (PC/GPU fans, robot, football…) loop. Camera keyframes live in `makeKeys()`; per-device framing in `device()` (js/three-scenes.js).
Optimised from 15.8 MB / 98 materials / 2–4K textures to 2.9 MB (desktop) and 2.2 MB (mobile, 50 % simplified, 512 px textures) — meshopt-compressed, WebP textures.
Tiers: desktop (900 dust, shadows) · tablet/touch (420 dust) · mobile (lite model, 150 dust, 30 fps cap). Reduced motion → one static built frame. No WebGL / load failure → rendered poster image. Content never depends on 3D.

### Model credit (required by CC BY 4.0 — already in the footer)
"Programmer Desk Setup – Stylized 3D Room" by Saad Hesham, CC BY 4.0. Changes: web optimisation (mesh/texture compression, simplified mobile variant) and replacement of the wall-poster and monitor artwork with Pixel Forge Studio art.
Please keep the credit. If you got the file from Sketchfab, confirm the licence on the model page.

### Artwork replaced in the model
The original posters/monitor wallpaper were anime artwork (third-party, likely copyrighted). They were replaced with a Pixel Forge Studio screen and GitSync Pro / PPTX-to-PDF posters. To change them, edit `/art` source images and re-run the optimisation (see tools note below) or ask me to regenerate.

## Fixes made to the original project
1. GitSyncPro.html contained unresolved git merge markers and two download URLs. `…/v.1.0.0/…` returns 404; `…/V1.0.0/…` works (verified). Using V1.0.0 everywhere.
2. `./Logo.png` was referenced but the file is `logo.png` — broken on Netlify (case-sensitive). Fixed; `/Logo.png` also redirected.
3. `/gitsyncpro` (link in projects.json) did not match `GitSyncPro.html` on Netlify — added redirect.
4. `software.html` fetched a `products.json` that was missing from the ZIP (fell back to inline data, which said PPTX V 0.0.1 while its page says V 0.0.2). Created `data/products.json` with V 0.0.2.
5. Research "Notify me" form showed a fake success message with no backend → replaced by an honest "Email to be notified" mailto link.
6. Contact form: builds a message and opens the visitor's own WhatsApp/email app; never shows a success state for delivery.
7. projects.json: "PTTX" → "PPTX", "Now Availble" → "Now Available", category case normalised, Learn-Forge categorised as Web App, internal links made relative, local screenshots used where they exist.

## Content that was NOT carried over (not supported by your resume PDF) — please confirm
- "5+ years experience", "CEO … 2020 – Present", "6+ projects shipped", "Available Now" badge
- Skill percentage bars (95 %, 82 % …)
- "Sinhala — Native / English — Professional" (PDF lists Sinhala, English, Tamil only)
- Third-party reference phone numbers/emails from the PDF are not shown on the page (still inside the PDF)

## Things to review
- Project images for Grains & Grounds and Amber perfume web are Pinterest hot-links (`i.pinimg.com`). They may break; a typographic fallback shows if so. Replace with your own screenshots (drop into `assets/images/`, add `local` + `localExt` in projects.json).
- The license text still says "PPTX to PDF Merger V 0.0.1, June 2025" (kept verbatim) while the app is V 0.0.2.
- Unused originals kept in `assets/images/source/` (log.png, logs.png owl art, banner3.png "Doctor PC", programmer stock photo, studio-pixel.gif).
- Blog covers are also Pinterest hot-links; articles keep working if they fail.
- The 3D was developed without a GPU browser: the real model was loaded through the production loader in Node, every camera keyframe was checked numerically, and framing was previewed with a software renderer. Please eyeball it on a real phone and desktop and tune `device()`/`makeKeys()` if needed.
