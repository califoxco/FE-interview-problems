# React Interview Prep

Local app for a React interview brush-up: 9 lessons with quizzes and 36 coding problems with an in-browser editor, live preview and test suites. Runs React 19.

Two problem tracks: React (20 problems) and "JavaScript from scratch" (16 problems: throttle, memoize, curry, Promise.all, deep clone, event emitter, ...). A problem file with `track: js` in its header belongs to the second track.

## Run

```bash
npm run dev
```

Then open http://localhost:5177

## How it is organised

- `src/content/lessons/*.md` — lessons and their multiple-choice quizzes
- `src/content/problems/*.md` — each problem: description, starter, tests, reference solution, notes
- `src/runner/` — the sandbox that runs inside the preview iframe (Babel compile, real React 19, Testing Library + user-event, a small `expect`)
- `src/pages/`, `src/components/` — the app itself

`#/selftest` runs every reference solution against its tests and checks that every starter fails; `#/selftest/<problem-id>` runs one.

Progress and your code are saved in the browser's localStorage (keys prefixed `rip:`).

## Progress and phone access

- Progress, timers, quiz answers and your code are kept in localStorage and mirrored to `.data/progress.json` by the dev server (`/__state`), so they survive a cleared browser and are shared between devices.
- The dev server listens on your LAN. The plan page shows the address and a QR code; open it on a phone on the same Wi-Fi. Windows may ask once to allow Node.js on private networks.
