# Study Quali

An 8-bit study racing game. Upload course notes, answer questions, and race a qualifying lap: good answers cut your lap time, weak ones add to it. Play solo against computer rivals, or host a live race that anyone with the link can join.

Everything runs on its own. There's no AI service, no API key, no accounts and no cost per answer. Questions are written and answers are marked by the game's built-in engine.

---

## What's in this folder

| File | What it does |
|---|---|
| `server.js` | The game server. It serves the website, runs live race rooms, keeps the race clock, and marks multiplayer answers. |
| `public/index.html` | The game page. |
| `public/app.js` | The game itself: track, solo mode, saved races, multiplayer screens. |
| `public/pit.js` | The built-in engine that writes questions from notes and marks answers. The browser (solo) and the server (multiplayer) both use it. |
| `package.json` | Tells hosting services how to start the game. |
| `render.yaml` | One-click setup for Render (see below). |

There are no packages to install. All it needs is **Node.js 18 or newer**.

---

## Try it on your own computer

1. Install Node.js (the "LTS" version) from https://nodejs.org.
2. Open a terminal in this folder and run:
   ```
   node server.js
   ```
3. Open http://localhost:3000 in your browser.

**To race people on the same Wi-Fi:** find your computer's local IP address (e.g. `192.168.1.20`). Friends on the same network can open `http://192.168.1.20:3000`. Your firewall may ask you to allow Node.

---

## Put it online for free (Render)

You'll get a link like `https://study-quali.onrender.com` that anyone can open.

1. **Make a GitHub account** at https://github.com if you don't have one.
2. **Create a new repository** (the "+" button, then "New repository"). Name it `study-quali` and keep it Public or Private, either works.
3. **Upload the files.** On the new repository's page, click **"uploading an existing file"** and drag in everything from this folder, *including the `public` folder*. Click **Commit changes**.
4. **Make a Render account** at https://render.com and sign in with GitHub.
5. In Render, click **New → Blueprint**, pick your `study-quali` repository, and click **Apply**. Render reads `render.yaml` and sets everything up.
   - If you'd rather do it by hand: **New → Web Service**, pick the repository, set **Start command** to `node server.js`, **Instance type** to Free.
6. Wait for the first deploy to finish (a minute or two). Your link is shown at the top of the service page.

To update the game later, change the files in GitHub. Render redeploys automatically.

### Things to know about the free plan
- **It sleeps when nobody's playing.** After about 15 minutes with no visitors, the server goes to sleep, and the next visitor waits roughly 30–60 seconds for it to wake. Render's cheapest paid plan keeps it awake.
- **Races live in the server's memory.** A redeploy or restart ends any races in progress (saved notes are unaffected, since they're kept in each player's browser).
- **Run one copy of the server.** All players in a race must reach the same server, so don't scale it to multiple instances.

Other hosts that work the same way: Railway (https://railway.app) and Fly.io (https://fly.io). Any host that can run `node server.js` and keeps long-lived connections open will do. Vercel and Netlify aren't a good fit, because they don't keep a server running.

---

## How multiplayer works

1. A player picks **Multiplayer → Host a race**, chooses notes, the number of questions (1–20), seconds per question (10–50) and difficulty, then clicks **Create race**.
2. Others see the race under **Join a race**, or type its 5-letter code.
3. Players click **Ready up**; the host clicks **Start race**.
4. Everyone gets the same question at the same moment with the same timer. Sending an answer only locks it in: nobody sees their mark (or anyone else's) while the clock is running. Players can see who has locked in, but not how well they did.
5. When the timer runs out (or everyone has locked in), the sector is revealed for everyone at once: all the cars race that sector together, and each player sees their mark plus an explanation of the correct answer and its key ideas. Answers are marked on the server, so nobody can peek or change their score.
6. After the last sector, everyone gets a podium and final classification.

If the host leaves mid-race, the race keeps going for everyone else. Someone who joins after the start watches instead of racing.

### Built-in limits (you can change these in `server.js` or as environment variables)
- `MAX_RACES` (default 300): races running at once.
- `MAX_PLAYERS` (default 16): players per race.
- Notes up to 100,000 characters per race; answers up to 2,000 characters.
- Each address can create up to 10 races and attempt 30 joins per minute.
- Races are removed 3 hours after creation, waiting rooms after 20 minutes idle, and finished races after 10 minutes.

---

## About the built-in marker

It's a rules-based engine, not an AI model. It:
- **writes understanding-style questions**: "In your own words, what is X?", "Explain why…", "What happens if…", "What does X do, and why does it matter?", and at harder levels "How are A and B connected?" and "Compare A and B". Fill-in-the-blank questions only appear occasionally (or more often with the Recall style). Slide-style bullet points under a heading are turned into full sentences first. Web links, image file names, slide numbers, picture credits and the lecturer's own discussion questions are removed before any questions are written, and every question is checked before it's used. If the notes don't contain enough clear material, the game asks fewer questions rather than bad ones;
- **marks written answers** by checking which key ideas from the model answer you covered, allowing for different word endings, common synonyms ("goes up" = rises, "sellers" = producers) and typos;
- **marks more generously on easier difficulties**, and gives an explanation of the correct answer with its key ideas;
- **docks points** for saying the opposite (minimum vs maximum, more vs less), for "is not" contradictions, for bare keyword lists and for just repeating the question.

It works best with notes written in full sentences. It's strong on facts and definitions and weaker than a real AI at judging reasoning or very differently worded answers.

---

## Credits and licences

- Fonts: *Press Start 2P* and *Pixelify Sans* from Google Fonts (SIL Open Font License).
- PDF reading: *pdf.js* by Mozilla (Apache 2.0), loaded from cdnjs only when a PDF is uploaded.
- Word reading: *mammoth.js* (BSD 2-Clause), loaded from cdnjs only when a .docx is uploaded.

The rest of the code is yours to use, change and sell.
