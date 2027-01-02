# HR Stallion & Mare Ledger

A browser extension for [Horse Reality](https://www.horsereality.com) that automatically tracks your stallions' stud earnings, breeding history, and foal outcomes — all stored privately in your own browser. No account, and your ledger never leaves your machine. The only thing sent to the developer is what you write in the Help tab.

Inspired by tools like HRToolKit and Realtools, built specifically around stud-fee tracking and breeding outcomes.

📖 **[Full illustrated user manual](docs/MANUAL.md)** — installing, pinning the icon, and a screenshot tour of every feature.

## What it does

While you browse Horse Reality normally, the extension watches for a few specific pages and quietly merges what it finds into your ledger:

- **Bank page** — every "used your stud service to breed..." transaction becomes a breeding record: mare, breeder, price, currency, date, and which stud. If that stud isn't in your ledger yet, it's created automatically (this is the one page that actually proves the stud is yours).
- **A stallion's Offspring tab** — dam, breeder, resulting foal (with its portrait and genetic score), and outcome.
- **A horse's Info/passport tab** — fills in breed and refreshes the stallion's name and portrait, and caches a fuller passport snapshot (genetic potential, conformation, tested colours, training, predicates, height, location, date of birth, owner/breeder, COI, and sire/dam) keyed by life number. This cache is populated for *any* horse you view — yours or not — since it's just reference data, not an ownership claim; the dashboard shows it on both a stallion's and a mare's detail page whenever it has a matching life number.
- **A mare's Pregnancy card** — while she's carrying, her current status, due date, and covering sire are captured too and shown on her detail page.
- **Notifications log** — "The covering between X and Y has failed, your mare is not pregnant" is the only source of confirmed failures, so the extension watches for it and marks the matching record.

Nothing is ever auto-created just from *viewing* a horse — only the bank page (which proves ownership) creates new stallion entries. Visiting someone else's stud's Offspring or Info tab will never clutter your ledger with horses you don't own.

Click the toolbar icon to open the full dashboard — a proper tab, not a cramped popup — with:

- **Stallions** — roster, public/private fees per currency (HRC/DP/FT/WT), earnings, Sold/Retired status
- **Mares** — scoped to mares *you* own (set your username once in Settings so it can tell your mares apart from customers')
- **Needs Review** — Pending coverings 5+ days old with no foal yet, badged on the toolbar icon and linked straight to the mare's own page, since Horse Reality only notifies *her* owner when a covering fails
- **My Herd** — tag each horse you own with a Status (Active / Observation / Companion / For Sale / Sold / Retired / Deceased), Role and Project; sold/retired/deceased horses move to an archive; herd stats at a glance
- **Other Horses** — when you view a horse that isn't yours, a box offers to add it; added horses live on their own tab (kept out of My Herd) and are searchable
- **Purchase tracking** — record what you paid for a bought horse plus its shipping fee; shown on its page and cards
- **Foal Calculator** — pick a mare and stallion to see their average genetic potential and an inbreeding check up to eight generations back from cached pedigrees (shared ancestors plus an estimated COI, with any uncached ancestors flagged), a side-by-side parent stats and trait-by-trait conformation comparison with differences highlighted, plus foal colour and Appaloosa-pattern odds with percentages, including hand-entered genes such as Sooty
- Manual add/edit for anything the auto-capture misses, plus a JSON import box for backfilling history
- **Export Backup / Restore Backup** — save your entire ledger as a JSON file, and restore it later on this or another machine
- **Sync between computers** — keep the ledger the same on several computers through a folder that Google Drive, OneDrive or Dropbox already syncs; no account, merged record by record with clashes listed (Settings → General)
- **Fuller spreadsheet export** — the Table tab (and its CSV) now has grouped columns for date of birth, score range and gap, each trait grade, each genetic potential stat, each health test, discipline fit and a mare's covering, with an Every column button (Horses → Table)
- **Settings file and debug info** — Export settings / Import settings move your set-up (username, switches, goals, buying criteria, notes, shortcuts, colour theme, Table columns) to another browser without any horses, and Save debug info writes a small file with counts and switches, but no names, to send when asking for help (Settings → General)
- **Address-bar commands** — type `hrl`, Tab, then `vet`, `bank`, `sales`, `studs`, `comps arabian` or `shows club friesian lowest entry` to jump to that page of Horse Reality (Alt+Enter for a new tab), with a Commands page listing them all (Settings → On Horse Reality)
- **Easier to read** — a plain-language line under each page's title, a colour key for the goal boxes on the horse lists, drop-downs and fields that follow the light or dark theme, two-column Settings on wide screens, and the raw-data panel moved from the Stallions page into Settings
- **Breeding planner controls** — in the Foal Calculator's partner lists: rank by the foal's conformation, genetic potential, Breed Total, health, discipline fit or chance of colour genes you choose; hide relatives (1-3 generations), covered mares, or partners that do not improve; plus an Expected foal card for the pair (disciplines and health)
- **More filters** — beside the list filters: sex, sire and dam names, ranges for age, genetic potential, Breed Total, top conformation, ranging gap and COI, trait grades and genetic potential stats, all combined (Horses tabs)
- **Herd profile** — a group of horses (yours, other players' you saved, or both; one breed; stallions or mares) summed up by conformation scores, trait grades, genetic potential, health tests, tested colour genes, COI and discipline affinity, all from numbers already in the ledger (Analytics tab)
- **Stud book** — pick which of your stallions are at stud, add terms for guests and your Discord, then copy the list for Discord or the forum or save it as a web page; built from the fees and scores already in the ledger, nothing uploaded (Stud book tab)

- **Works with HR Breeding Partners** — if you have that separate tool, it reads your horses from the ledger, so no backup file is needed

## Installing

1. On this repository's GitHub page, click the green **Code** button, then **Download ZIP**. (Or `git clone` it, if you'd rather.)
2. Extract the ZIP somewhere you'll keep it — Chrome loads the extension directly from this folder, so don't delete or move it later.
3. Open `chrome://extensions` in Chrome.
4. Toggle **Developer mode** on (top right).
5. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
6. On the dashboard's Stallions tab, enter your Horse Reality username under "My Horse Reality username" — this is how it tells your own horses apart from other players'.
7. Browse Horse Reality — the ledger fills in as you go. Click the extension's toolbar icon anytime to open the dashboard.

## Updating

**Your ledger data is safe across updates as long as you keep using the same folder.** Chrome ties an unpacked extension's stored data to the folder's location, not its contents — so:

1. Extract the new ZIP **into the same folder** you originally installed to, overwriting the old files (don't extract to a new/different folder).
2. Click the reload icon (⟳) on the extension's card at `chrome://extensions`.
3. If Chrome shows a warning about new permissions, review and accept it — reloading never clears your stored data.

**Never click "Remove" on the extension to update it** — removing an extension deletes its stored data permanently, even if you re-add it from the same folder afterward. If you ever want a safety net regardless, use **Export Backup** on the dashboard (Stallions tab) to save your full ledger as a JSON file, and **Restore Backup** to bring it back.

## Privacy

**What the extension reads.** While you browse `horsereality.com` and `v2.horsereality.com`, the extension reads page content and calls Horse Reality's own API (using your existing logged-in session — no separate login) to capture: your bank/stud-fee transactions, your stallions' offspring, horse genetics/pedigree/passport data, pregnancy status, and breeding-related notifications. This includes in-game text, horse portrait images, and profile hyperlinks (mare, stallion, and owner names/links) — it does not read anything on any other website.

**What it does not read.** No real-world personal information (name, email, address), no passwords, no payment/financial data outside the game's own virtual currency, no browsing history outside horsereality.com, and no keystrokes, clicks, or mouse activity.

**Where the data goes.** Everything captured is written to `chrome.storage.local` inside your own browser profile and never leaves your machine, except for the requests the extension itself makes to `horsereality.com`/`v2.horsereality.com` (the same site you're already using) to read pages and fetch horse portrait images. A copy installed from a folder also asks GitHub (raw.githubusercontent.com) once a day for the newest version number, to tell you about updates; nothing from your ledger is sent. A userscript copy does the same once a day, asking the place it was installed from. A message you write in the **Help** tab is sent to the developer's server with your Horse Reality username and the ledger version. There is no account or analytics, and no third party ever receives this data — it is never sold, shared, or used for any purpose other than building your own breeding ledger.

**Your control.** Your ledger lives in your browser's local storage, so uninstalling the extension or clearing its storage removes it from that browser. Backup files you exported, and the sync file if you turned on Sync between computers, stay where you saved them. Messages you sent from the **Help** tab are kept on the developer's server with the replies until the developer deletes them.

## Mobile

Standard mobile Chrome and Safari don't support loading extensions this way — "Load unpacked" is a desktop-browser feature, and Kiwi Browser (the one Android workaround) has been discontinued and pulled from the Play Store. Instead, `mobile/hr-ledger.user.js` is a **userscript** version of this same tool — same auto-capture, same dashboard — that installs through a userscript manager instead:

- **iOS / iPadOS**: install [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887) from the App Store, enable it under Settings → Safari → Extensions, then open the raw file [`mobile/hr-ledger.user.js`](mobile/hr-ledger.user.js) in Safari and follow its install prompt.
- **Android**: install **Firefox**, then add **[Violentmonkey](https://addons.mozilla.org/en-US/android/addon/violentmonkey/)** (or Tampermonkey) from Mozilla's own Add-ons site — no developer-mode tricks needed — then open the same raw `mobile/hr-ledger.user.js` file and install it.

Once installed, browse Horse Reality as normal — it captures data the same way the desktop extension does. Since there's no browser toolbar for it to live in, look for a small **"Ledger" button** in the bottom-right corner of the page instead (it badges the same "needs review" count the desktop toolbar icon shows); tap it to open the full dashboard as an overlay, and tap **✕ Close** to get back to the game.

**One difference from desktop:** the stud book's **Copy picture**, **Save picture** and the pictures in its saved web page need the desktop extension. Horse pictures themselves are linked from Horse Reality on both.

Since `mobile/hr-ledger.user.js` pulls in the shared `lib.js`/`content.js`/`dashboard.js` files from this repo remotely, an update to the mobile script only reaches installed copies when its own `@version` is bumped (userscript managers cache required files and only re-check on a version change) — reinstalling manually always picks up the latest.

## Known limitations

- The stallion's own large portrait selector (`img[src*="horse-img.horsereality.com/large/"]`) was reverse-engineered from a sample page and may need adjusting if Horse Reality changes its markup.
- Failed-covering detection depends on a notification that appears to go to the *mare's* owner rather than the stud's — it may rarely fire for your own studs. The status dropdown in the dashboard is always available as a manual fallback.
- Horse Reality's bank page only shows the last 7 days of transactions, and its rules don't allow automating page visits — so keeping the ledger current means browsing normally at least every few days.

## License

MIT

## Help

Questions or stuck? Message [**nemoriamini**](https://discord.com/users/212024698119127050) on Discord.
