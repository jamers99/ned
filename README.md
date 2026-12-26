# Ned

A calm baby app focusing on sleep and simplicity. An offline-first PWA (`client/`) syncs through a Benevia Core API (`server/`), which also serves the app. Every tap is local first; the server is only for sync and backup. [AGENTS.md](AGENTS.md) has the rules for working on it.

Anyone can make an account. The first parent's account starts a family; the other parent enters the invite code shown in that parent's Settings when they create theirs, and the two share one log. A family has one baby.

## What it's for

One goal: help the baby sleep well. It replaced the Nara Baby app for one family and is open to anyone.

- **Native and instant.** Every tap shows in the same frame, and it works fully offline.
- **Calm and simple.** Fewer features, done beautifully.
- **One-handed at 3am.** Big targets, almost no typing, and from bedtime to morning the whole app goes near-black with dim warm text.

The screens:

- **Welcome:** a new log starts by asking for the baby's name and pronouns, bedtime and morning, and whether to track diapers.
- **Home:** awake time against the next nap or bedtime window, big **Sleep** and **Feed** buttons, Solids and Note (and Diaper, if tracked), and a 24-hour strip.
- **Mom:** her water first. One tap adds her bottle's ounces (16 until she sets her own size), with the day's total and the week. Below it, medicines and vitamins (typed once, then offered again) and pumping (ounces and when).
- **Sleep:** one tap starts it. A nap ends with **Woke up**; a night holds its wakings (feeds, how the baby settled) and ends with **Up for the day**.
- **Feed:** a left/right nursing timer, or a bottle in oz. **Solids:** recent and preset foods, and how much.
- **Day:** a day's sleeps, wake windows, feeds and what Mom logged, each one tappable to edit or delete.
- **Insights:** longest night stretch, bedtime, night wakings, the best last wake window and Mom's water. **Growth:** weight, length and head charts.
- **Settings:** the baby's name and pronouns, diapers on or off, wake windows and night range, the invite code, and **Export data** to CSV.

It looks like a cottage: warm linen, sage for sleep, terracotta for awake time and feeds, Fraunces and Nunito Sans. [Mockups](https://claude.ai/artifact/JxGTeQYmZo3M7Pds4MbMMz).

**Not doing:** milestones, more than one baby, handoff notifications, native apps or app stores. **Maybe later:** an iPhone home-screen widget for the running timer, and start-time reminders.

## Run it locally

You need the .NET 10 SDK, Node 24+ and PostgreSQL on `localhost` (user `postgres`, password `postgres`).

```bash
cd server && dotnet run --project Ned.API --launch-profile http
```

Building the server builds the client into `server/Ned.API/wwwroot` first (and installs its packages if needed), skipping it when nothing in `client/` changed. Pass `-p:SkipClientBuild=true` to leave `wwwroot` alone.

Open http://localhost:5205 and sign in as `John` / `Dev-john-1` or `Jane` / `Dev-jane-1` (one family, from `Parents` in `appsettings.Development.json`), or choose **Create account**. For hot reload, also run `npm run dev` in `client/` and open http://localhost:5173.

## Tests

```bash
cd client && npm run check && npm test
```

```bash
cd server && dotnet test Ned.slnx
```

```bash
node --test tools/nara-import/nara.test.ts
```

Screen tests click through the app in a phone-sized Chromium, on a fixed clock, with three days of seeded history and no server (`client/e2e/`). The first time, run `npx playwright install chromium` in `client/`.

```bash
cd client && npm run e2e           # flows: sleep, feeds, solids, notes, Day, Insights
cd client && npm run e2e:screens   # a picture of every screen, day and night colors, in client/e2e/screens/
```

## Deploy

Every push to `main` that passes the tests deploys to Azure App Service through `./deploy.sh`. The database is on [Neon](https://neon.tech).

To set it up the first time, sign in with `az login` and `gh auth login`, then run `./setup.sh`. It creates the Azure resources, asks for the Neon connection string, and lets GitHub Actions deploy. Leave the encryption key it generates alone: changing it signs everyone out.

On each phone, open the site, choose **Add to Home Screen**, and sign in or create an account from the installed app. On iPhone, the installed app keeps its own storage, separate from Safari.

Sign-ups are limited to 10 an hour from one address (`SignUp__PerHour`), since an invite code is all that guards a family's log. There is no password reset yet.

## Connect Claude

Claude can read Ned's data and log entries over MCP. In the Claude app, open **Settings → Connectors → Add custom connector** and enter `https://ned-baby.azurewebsites.net/mcp`. Claude opens a Ned page: sign in with your Ned account and choose **Allow**. Claude sees only your family's log. Uncheck **Also let it log and edit entries** for read-only access.

This needs two app settings, which `./setup.sh` creates. To add them to an app set up before Ned had MCP:

```bash
az webapp config appsettings set --resource-group rg-ned --name ned-baby --output none --settings \
  "OAuth__Secret=$(openssl rand -hex 32)" OAuth__PublicOrigin=https://ned-baby.azurewebsites.net
```

Without `OAuth__Secret`, MCP is off and the rest of Ned works as before. Changing the secret disconnects Claude, which then asks to sign in again. Locally, OAuth only works over HTTPS, so try a connector through a tunnel (e.g. `ngrok http 5205`) with `OAuth__PublicOrigin` set to the tunnel's URL.

## Import from Nara

Export the CSV from Nara (Activity → tap the avatar → Export Data) and check it with a dry run:

```bash
node tools/nara-import/import.ts export.csv --dry-run
```

If a count or sample looks off, Nara may have renamed a column: check the `columns` map in `tools/nara-import/nara.ts`. Then import as one of the parents; it goes into that parent's family. Re-running is safe.

```bash
read -s NED_PASSWORD && export NED_PASSWORD
```

```bash
node tools/nara-import/import.ts export.csv --server https://ned-baby.azurewebsites.net --user John
```

Run the import in the baby's time zone (or set `TZ`), since that decides which sleeps count as night.
