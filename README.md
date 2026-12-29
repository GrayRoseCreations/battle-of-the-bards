# Battle of the Bards

A two-player card game by GrayRose Creations Games. You are the Bard: your songs help your four heroes or hinder the enemy's.

Needs Node.js 22.12 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Installs the project |
| `npm run dev` | Runs the game and prints addresses for this computer and for phones on the same Wi-Fi |
| `npm test` | Checks the rules, cards and bots |
| `npm run simulate` | Plays bots against each other and prints win rates |
| `npm run build` | Makes the finished site in `dist/` |

The rules come from "Battle of the Bards - Consolidated Game Design Document" in Google Drive.

Online play uses the Firebase project shared by all Game Hub games. Its settings and database rules live in the `killer-escape` repo. The host's device runs the match.

Every push to `main` deploys the site to GitHub Pages. This needs Settings > Pages > Source set to "GitHub Actions".
