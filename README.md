# Piyush Rathod

A local React portfolio built with strict TypeScript, Vite, Tailwind CSS and CSS custom properties. The site works without remote fonts, analytics, a GitHub token or a paid service. The approved résumé is the only public PDF.

## Preview

The working folder is `~/Desktop/portfolio`. Node 26 and npm were used for verification. The existing installation is ready to run. On a fresh checkout, run `npm ci` first.

```sh
cd ~/Desktop/portfolio
npm run dev -- --host 127.0.0.1
```

For the optimized version, run `npm run build` and then `npm run preview -- --host 127.0.0.1`. Open the loopback URL printed by Vite. The output directory is `dist/`. URLs assume hosting at the root of a site. Use a server because opening index.html directly does not load ES modules reliably.

## Edit the site

- **Portrait** — Replace `public/images/piyush.webp` to update the About photo. The particle reveal uses `public/images/piyush-mono.jpg` as the second photo. Both photos are center-cropped to the same 4:5 frame and square avatar. For the closest match, use photos taken with the same framing. Remove `revealSrc` in `src/data/profile.ts` to keep just the static photo, or set `profile.portrait` to `null` to hide it.
- **Résumé** — Keep the old copy outside the project. Replace only `public/Piyush-Rathod.pdf` with an approved PDF. Run `shasum -a 256 public/Piyush-Rathod.pdf`, update the expected digest in `tests/site.spec.ts` and rerun the served-file test. Keep the master PDF, source recordings and personal files out of public.
- **Profile** — Update contacts, education and the internship in `src/data/profile.ts`. Check the emergency HTML fallback too if changing the address or résumé path. The internship displays 2026 while the start and end months await confirmation. When an approved certificate confirms them, edit `role.year`, place a redacted public copy in public and set `role.certificate` to its root-relative URL. Review the student wording in About after graduation.
- **Projects** — Edit the ordered records in `src/data/projects.ts`. For a recorded preview, use the same base name for `preview.recording`, the silent first-screen MP4 in `public/videos/projects/` and its WebP fallback in `public/images/projects/`. Keep both files at a 5:3 aspect ratio. Backend projects use a named diagram in `src/components/Diagram.tsx`. About and Experience link by repository slug. Preserve repository capitalization and verify visibility before release. CodeQuiz links its private tutor API from the same entry as its frontend.
- **Skills** — Edit the nine groups and learning set in `src/data/skills.ts`. The controls and alternate grid use the same ordered list.
- **Theme** — The eye sets a local choice. Use the monitor icon beside it to follow the operating system again. The initial script in index.html and the palette in `src/styles/tokens.css` should agree.

## Motion and interaction

- `src/motion/Motion.tsx` owns Lenis and the intro, menu and case-study lock set. The GSAP ticker drives Lenis in milliseconds, pupil and cursor interpolation, the resting lens and skill cards. The résumé effect uses a short-lived animation frame loop. Touch uses native scroll. Deep links and history restore without curtains. Reduced motion switches live to natural document flow and a static skills grid.
- `src/components/Intro.tsx` shows four numbered pillars spelling “Hey!”. Letters rise over 1.3 seconds with a 0.16-second stagger. At 2.8 seconds the pillars begin lifting with a 0.13-second stagger, revealing the page by 4.59 seconds. Keyboard input can skip it. A recovery timer releases the lock.
- `src/motion/workTransition.ts` uses the entrance of Projects to drive the receding hero, the silver bead on the curved edge, the title and first two cards. Browsers without ViewTimeline scrub the same keyframes using scroll position. Short windows scroll the hero normally. The grid stays in document flow. The original glass zoom and restoration instructions are saved in [archive/glass-transition.md](archive/glass-transition.md).
- `src/motion/portraitReveal.ts` caches the front and back photos on canvases. The brush clears tiles from a copy of the front photo and animates those tiles back home. Hover or drag horizontally to reveal the second image. Vertical swipes still scroll the page. The About demo stops on first interaction and pauses offscreen. The small avatar responds on demand. Reduced motion leaves both photos static.
- `src/sections/Projects.tsx` opens native modal dialogs and uses shared image transitions where supported. Visible previews loop silently and keep their position across the card and dialog. The pause control applies to all previews. Reduced motion and blocked autoplay leave the screenshots visible. The separate GitHub links remain independently focusable.
- `src/components/Venom.tsx` shares the résumé link between Home and Contact. `src/motion/venom.ts` draws four thick and four fine threads that catch a nearby pointer or a drag starting on the link. Each thread has its own midpoint spring. They taper as they stretch and retract together on release. `src/motion/venomArt.ts` draws the glass and shadows. Light mode uses black glass and dark mode uses pearl. A click, tap or Enter opens the PDF. Reduced motion keeps the glass still.
- `tools/sculpture.mjs` is the offline artwork renderer. With Node and cwebp installed, `node tools/sculpture.mjs` regenerates the silver knot. Normal builds use the existing WebP and need no renderer.

## Contact and zero billing

Leave the variables in `.env.example` empty. The current button constructs a local mailto draft. The visitor must review and send it in their email app. Copy email and all direct links are independent. Long messages may exceed a particular email app’s URI limit. The form keeps its contents.

Optional delivery requires separate server setup and approval. A static Vite build cannot send email. No provider, credentials or account were provisioned.

1. First confirm a pre-existing free service with a verified sender, no payment method, hard free limits and no overage billing. Keep draft mode if any condition is uncertain.
2. Mount `createContact` from `server/contact.ts` once at the same-origin POST route `/api/contact`. Supply server-only `CONTACT_ORIGIN` (exact origin), `CONTACT_FROM` (verified sender) and `CONTACT_SECRET` via the config object. Pass the HTTP Request and a trusted runtime client IP. Never trust an arbitrary forwarded header. Inject a transport that sends plain text and returns true only after acceptance. The recipient is fixed. Avoid logging form data. The in-memory limiter applies per process. For multiple instances, add a shared hard limit within the same no-billing constraint.
3. Only after the endpoint works, build with `VITE_CONTACT_MODE=api`. Never prefix secrets with VITE_. The client clears fields only on acceptance. Tests inject mock responses and intercept draft URLs.

The [live portfolio](https://portfolio.piyushrathod.workers.dev/) runs on Cloudflare Workers. The configuration in `wrangler.jsonc` serves the built `dist/` assets and routes `/api/contributions` to `worker/index.ts`. After a release, check the [project gallery](https://portfolio.piyushrathod.workers.dev/#projects) on desktop and mobile.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e -- --project chromium --project webkit
```

Playwright uses loopback port 4173, reusing the local preview when running. Install missing browsers using `npx playwright install chromium webkit` if required. Run `npm run test:e2e -- tests/site.spec.ts --project=firefox` when the Firefox test browser is available. Browser tests cover fragment focus, history, case studies, preview playback and fallbacks, keyboard, touch emulation, themes, graphics and font failure, accessibility and scroll motion. The motion and screenshot studies run in Chromium. Output under test-results is temporary. Use `--trace on` for replayable traces. Review the retained samples in `review/`.

## Credits

Source Serif 4 by Adobe and Inter by Rasmus Andersson are served locally via Fontsource. Both OFL notices ship in public. Icons use Lucide. The diagram artwork, CSS materials, favicon and 3D mesh render were made for this portfolio. The supplied design references informed timing, material and layout. No reference recording pixels or unrelated portraits are shipped.
