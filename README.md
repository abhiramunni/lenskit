# LensKit — Shoot Golden Hour Like a Pro

A golden-hour planner for Indian photographers. No account, no backend — everything
is saved only in your browser (localStorage).

**Live:** https://abhiramunni.github.io/lenskit/

## What it does

- **Golden Hour Planner** — pick one of 8 Indian cities (Bengaluru, Kozhikode,
  Kochi, Mumbai, Delhi, Chennai, Jaipur, Kolkata) and a date. Shows sunrise,
  sunset, morning and evening golden-hour windows, both blue-hour windows,
  solar noon, daylight length, and a live countdown to the next golden hour.
  A live light status in the hero tells you what the light is doing right now
  ("Golden hour — 24 min left", "Harsh midday light", "Night — plan
  tomorrow's shoot").
- **7-day light strip** — sunrise and sunset for the next 7 days, with the
  longest-daylight day badged "Best light".
- **Settings cheat cards** — 6 scenes (golden-hour portrait, landscape,
  street, night, food, monsoon/overcast) with aperture / shutter / ISO
  starting points and a plain-words tip each. Tap to expand.
- **Composition studio** — 6 techniques (rule of thirds, leading lines,
  framing, symmetry, negative space, foreground interest), each with a small
  diagram and a plain-words tip.
- **Golden-hour shot list** — 10 shots for one photo walk, checkable, with a
  progress ring; add your own shot ideas.
- **Photo log** — save a shot (title, city, settings, 1–5 star rating, note),
  with count and average rating. Seeded with 2 sample entries, removable.
- **7-day challenge** — one photo prompt a day, checkable, with a streak ring.
- **Guides** — 6 short plain-language reads (exposure triangle, phone vs
  camera, editing basics, monsoon light, asking strangers for portraits,
  backing up your photos).
- **Copy summary / erase-all** — copy your shoot plan as text; erase everything
  with a two-tap confirm.

## How sun times are computed

Sun times are calculated on your device with the standard NOAA solar-position
algorithm (Julian day, solar declination, equation of time, hour angle with
the 90.833° sunrise/sunset zenith). No API, no internet needed after the
first load. Golden hour = the hour after sunrise and the hour before sunset;
blue hour = the half hour before sunrise and after sunset. Times are shown in
IST (Asia/Kolkata).

Ground-truth check (verified 3 Dec 2026 via weather.com): Bengaluru,
3 Dec 2026 — sunrise 6:26–6:27 AM IST, sunset 5:51 PM IST. This app's
algorithm returns 6:27 AM / 5:52 PM for the same city and date — within
5 minutes. The QA suite asserts that tolerance on every run.

## How to use

1. Pick your city and the date you plan to shoot.
2. Read the golden-hour windows and the countdown — plan to be in place
   15 minutes early.
3. Check the settings card for your scene and one composition technique to
   practise.
4. Go shoot, tick off the shot list, and log your best frame with its
   settings and a star rating.

## Files

- `index.html` — the whole app, one self-contained file (photos embedded as
  base64 in the local copy; the published copy references the two `.webp`
  files at the repo root).
- `lenskit-hero.webp`, `lenskit-flatlay.webp` — AI-generated warm editorial
  photos.
- `qa-test.js` — headless jsdom QA (see below).
- `LICENSE` (MIT), `MANIFEST.txt`, `favicon.svg`, `.nojekyll`, `404.html`,
  `robots.txt`.

## QA

`node qa-test.js` — jsdom assertions, zero uncaught JS errors. `node --check`
on the extracted script from both `index.html` and `index-publish.html`.
See `qa-test.js` header for hand-verified ground truth.

## Built

Single-file HTML + CSS + JS, localStorage only. Warm editorial palette
(ivory paper, espresso ink, bronze, terracotta). Cinematic intro with
tap-to-skip (quick version on return visits), a 3-step onboarding coach,
Ken Burns hero photo framed like a camera viewfinder, and a filmstrip
navigation rail.
