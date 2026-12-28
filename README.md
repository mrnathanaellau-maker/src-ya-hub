# SRC YA hub 🏡

*Version 0.2: reads Notion when connected, otherwise shows demo data.*

A private hub for the leaders of the SRC young adult group. It looks like a little town in a valley. You walk your character along the path, and each building is a different part of the planning:

| Building | What it is | Status |
|---|---|---|
| 🏡 Town Hall | Mission, vision and the LOVE principles | Working |
| 🕰️ Clock Tower | The four-Friday monthly planner | Working |
| ⛪ Chapel | The run-of-show for each Friday night | Working |
| 🔨 Workshop | Leader to-dos | Working (demo tasks) |
| 📮 Post Office | Live requests between leaders | Coming in Milestone 2 |
| 🎨 Craft Shed | Limited access for guest helpers | Coming in Milestone 2 |

**Walk with the ← → arrow keys and press Enter to go inside.** You can also click a building or a tab at the top. On a phone you get a simple list instead of the valley.

---

## ⚠️ What is real and what is a demo

This first version runs on **demo data**. The names (Avery, Rowan, Jordan), the January 2027 dates, the task list and the statuses are examples. The mission, the four-Friday rhythm and the night timelines come from your Notion planning pages.

Nothing you type here is saved yet. The next milestone connects the real data.

## 🔐 How the sign-in works

1. A leader enters the shared **passcode**.
2. Then they pick their **name** from the list of leaders.
3. They stay signed in for 7 days.

The leader names are only shown after the passcode is right. The pages themselves contain no leader information, so nothing private is visible without signing in. Picking a name is an honor system: anyone with the passcode could pick any name, so treat the passcode like a key.

Five wrong guesses lock that address out for about ten minutes.

**To remove a leader:** delete their name from `LEADER_NAMES` on Vercel and redeploy. They are signed out immediately.
**To change the passcode:** change `HUB_PASSCODE` on Vercel. If you also change `SESSION_SECRET`, everyone is signed out at once.

---

## One-time setup on Vercel (about 10 minutes)

The files already live on GitHub. Vercel is what runs the website.

1. Go to **vercel.com** and sign in **with your GitHub account**.
2. Click **Add New → Project**, then click **Import** next to `src-ya-hub`.
3. Before you deploy, open **Environment Variables** and add these three. Leave all environments ticked (Production, Preview and Development).

| Name | Value |
|---|---|
| `HUB_PASSCODE` | The passcode leaders will type. Make it long, like a short sentence. |
| `SESSION_SECRET` | Any long random text, 30 or more characters. You never type this again. |
| `LEADER_NAMES` | The leaders' names separated by commas, like `Sam,Taylor,Morgan` |

4. Click **Deploy**.

### Looking at the preview

While a change is waiting for your approval, it has its own private preview address. To find it, open the project on Vercel, click **Deployments**, and click the one for the branch you want to see. Vercel keeps previews behind your own Vercel login, so only you can open them until you decide otherwise.

The live website only changes when a change is **merged**, and that only happens when you say so.

---

## Connecting Notion (real Fridays and to-dos)

The hub reads two Notion lists inside the **SRC College Group Planning Page**: **Hub: Fridays** (one row per Friday night, with a real date) and **Hub: Tasks**. Keep the column names as they are, because the hub finds them by name.

1. In Notion open **Settings → Connections → Develop or manage integrations → New integration**. Name it `SRC YA Hub`, type **Internal**, and allow read content. Copy its secret.
2. Open the **SRC College Group Planning Page** in Notion, click **•••** (top right) → **Connections** → add `SRC YA Hub`. Do this on that page only, so the hub can never see anything else in your workspace.
3. In Vercel add three variables (all environments): `NOTION_TOKEN` (the secret), `NOTION_FRIDAYS_DB` and `NOTION_TASKS_DB` (the IDs are in `.env.example`). Then **Redeploy**.

With no `NOTION_TOKEN` the hub shows demo data. With one, it shows Notion data, and if Notion fails it shows an error. It never quietly shows demo data in place of real data. Changes in Notion show up within about a minute.

## Trying it on your own computer (optional)

You need Node.js 18 or newer. In the project folder, run:

```
npm run demo
```

Then open http://localhost:3000. The passcode is `demo`, and the leaders are Avery, Rowan and Jordan.

To run the tests: `npm test`.

---

## What's coming

- **Milestone 2:** real data, the Post Office with live requests, seeing other leaders walk around in real time, and the Craft Shed with codes for temporary helpers.
- **Milestone 3:** the Library (topics and questions), the Event Barn (event ideas and polls) and the Bakery (food and budget).
