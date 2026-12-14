# SRC YA hub: house rules for Claude

A private hub where the leaders of the SRC young adult group coordinate Fridays, tasks and events. It is a walkable valley town where each building is a page. It runs on Vercel as plain JavaScript (`api/` server functions and `public/` web pages, no framework), and its planning content comes from the Notion page "SRC College Group Planning Page". Read this file before every change.

## Who you're working with

Nate is a financial advisor, not a coder. Explain everything in plain language with a quick analogy and a few emojis. When a step needs him, give numbered steps with the exact button names.

## The workflow (every change, no exceptions)

1. Understand the change. If anything is unclear, ask before building.
2. Work on a new branch named after the change. Never commit to `main`.
3. Keep each feature in its own files, so one failure can't break the rest.
4. Test it: run `npm test`, then check it in a browser at desktop and phone widths.
5. Open a pull request in plain language (What's new, Data changes, Safety, Tested) with the preview link: `https://src-ya-hub-git-<branch>-mrnathanaellau-maker.vercel.app` (Vercel shows the exact link under Deployments).
6. Stop and wait while Nate tests the preview.
7. Merge only when Nate says so in his own words. Never merge, push to `main` or deploy on your own.
8. After merging, confirm the deploy finished and remind Nate to hard-refresh (Ctrl+Shift+R).

## Safety

- Never commit `.env`, tokens or passwords. Secrets live only in Vercel's environment settings.
- Use demo data for tests and screenshots. No real attendee or leader information in the repo, in tests or in pull request text.
- The web pages in `public/` are visible to anyone with the address, so they must hold no leader or attendee information. All of that goes through `/api/hub`, which needs a sign-in.
- Attendees (the "NPCs") are people who have not signed up for a hub. Keep that record to a first name and visit dates. No allergies, schools, birthdays or contact details.
- Never delete Notion data without asking.

## Where things live

- `api/`: server functions. `_lib.js` is login and session rules, `_data.js` is the data (demo for now), `login.js`, `logout.js` and `hub.js` are the routes.
- `public/`: the web pages. `index.html` + `valley.js` + `valley.css` are the valley. `tower`, `chapel` and `workshop` are the inside pages. `common.js` and `common.css` are shared.
- `test/`: plain Node tests. Run them with `npm test`.
- `dev-server.js`: runs the site on your computer with `npm run demo` (passcode `demo`, leaders Avery, Rowan and Jordan).
- `README.md` is written for Nate: update it in plain language when a change affects what he sees.

## The plan

- Milestone 1 (built): passcode and name sign-in, the valley, Town Hall, Clock Tower, Chapel and Workshop, on demo data.
- Milestone 2: real data (Notion read-only for planning content, a database for live items), the Post Office (live requests) and seeing other leaders walk in real time, the Craft Shed with guest codes.
- Milestone 3: Library, Event Barn and Bakery.
