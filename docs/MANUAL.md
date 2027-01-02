# HR Stallion & Mare Ledger — User Manual

A visual walkthrough of installing and using the extension. For a quick technical overview instead, see the [main README](../README.md).

> The dashboard screenshots below use fictional sample data (no real player or horse names) so this manual can be published safely.

## Contents

1. [Installing](#installing)
2. [Pin the toolbar icon](#pin-the-toolbar-icon)
3. [First-time setup](#first-time-setup)
4. [Your Stallions](#your-stallions)
5. [The Open in Ledger button](#the-open-in-ledger-button)
6. [Looking up any horse](#looking-up-any-horse)
7. [A stallion's detail page](#a-stallions-detail-page)
8. [Adding a stallion by hand](#adding-a-stallion-by-hand)
9. [Bulk-importing breeding records](#bulk-importing-breeding-records)
10. [Mares](#my-mares)
11. [A mare's detail page & pregnancy tracking](#a-mares-detail-page--pregnancy-tracking)
12. [My Herd](#my-herd) (high scores, sales, retired horses, highlight goals)
13. [Handy extras](#handy-extras)
14. [Separate goals for mares and stallions](#separate-goals-for-mares-and-stallions)
15. [Goal suggestions](#goal-suggestions)
16. [Breeding calendar, money and more](#breeding-calendar-money-and-more)
17. [Times, ages and the game's rules](#times-ages-and-the-games-rules)
18. [Breed picker on every page and best disciplines](#breed-picker-on-every-page-and-best-disciplines)
19. [Show results](#show-results)
20. [Removing a horse](#removing-a-horse)
21. [Other Horses](#other-horses)
22. [The Table tab and CSV export](#the-table-tab-and-csv-export)
23. [Herd relatedness, Copy summary and the colour theme](#herd-relatedness-copy-summary-and-the-colour-theme)
24. [Analytics](#analytics)
25. [Sell ideas](#sell-ideas)
26. [Breeding suggestions](#breeding-suggestions)
27. [Foal Calculator](#foal-calculator)
28. [Foals, covered mares and breeding dates](#foals)
29. [Understanding breeding statuses](#understanding-breeding-statuses)
30. [Reviewing coverings before they auto-fail](#reviewing-coverings-before-they-auto-fail)
31. [Updating](#updating)
32. [Privacy](#privacy)
33. [Troubleshooting](#troubleshooting)
34. [Notes the suggestions use](#notes-the-suggestions-use)
35. [Mares that out-produce themselves](#mares-that-out-produce-themselves)
36. [Side menu shortcuts](#side-menu-shortcuts)
37. [Market end times in your time zone](#market-end-times-in-your-time-zone)
38. [Warning before entering unprepared horses](#warning-before-entering-unprepared-horses)
39. [Type to search in long drop-downs](#type-to-search-in-long-drop-downs)
40. [Your own backgrounds](#your-own-backgrounds)
41. [Sync between computers](#sync-between-computers)
42. [Stud book](#stud-book)
43. [Preferred genetics](#preferred-genetics)
44. [Fit summary on Horse Reality pages](#fit-summary-on-horse-reality-pages)
45. [Purchase criteria](#purchase-criteria)
46. [Market board colours](#market-board-colours)
47. [Listing, retiring and selling a horse](#listing-retiring-and-selling-a-horse)
48. [Card colours at a glance](#card-colours-at-a-glance)
49. [Tags, partners and other tools](#tags-partners-and-other-tools)

## Installing

1. On the [repository page](https://github.com/GoodaleEnt/hr-stallion-mare-ledger), click the green **Code** button, then **Download ZIP**.
2. Extract the ZIP somewhere you'll keep it — Chrome loads the extension directly from this folder, so don't delete or move it later.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode**, then click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).

![chrome://extensions — turn on Developer mode, then Load unpacked](images/00a-install-load-unpacked.png)

## Pin the toolbar icon

Chrome hides new extension icons behind the puzzle-piece menu by default. Pin it so the dashboard is always one click away:

![Pin the toolbar icon so the dashboard is always one click away](images/00-pin-to-toolbar.png)

## First-time setup

Open the dashboard (click the toolbar icon) and enter your Horse Reality username under **"My Horse Reality username"** on the Stallions tab. This is how the extension tells *your* horses apart from everyone else's — without it, "Mares" stays empty and owned horses won't auto-track.

## Your Stallions

This is the dashboard's home view. As you browse Horse Reality, stallions you own are tracked here automatically — no manual entry needed for a horse you own, though you can always add one by hand (see below).

![Stallions overview: roster, fees, earnings, and the search box](images/01-stallions-overview.png)

The row of tiles at the top counts your **Active stallions, Active mares, Active colts and Active fillies** (retired and sold horses are left out), with **Breedings logged** and **Total earned**. Under each of the four counts, if you have set highlight goals, are three lines: how many **fit your goals**, how many are **off by one** goal box and how many are **off by more**. The ledger has five main tabs: **Horses**, **Analytics**, **Stud book** (see [Stud book](#stud-book)), **Foal Calculator** and **⚙ Settings**. Under **Horses** a second row holds the horse lists: **Stallions, Mares, Colts, Fillies, My Herd**, **Other Horses** and **Table**; **Horses** reopens the list you were last on. The **Breed** picker under the tabs limits everything to one breed, and the **Filter** box hides cards that do not match what you type.

Each stallion card shows his public/private stud fee, how many breedings are logged, and total earnings. A stat bar across the top rolls all of this up across your whole roster.

**How stallions get added automatically:**
- A bank transaction where you *earned* a stud fee (proves you own the stud)
- Viewing your own horse's page, when its owner matches the username you set above

Studs that show up here only because they were needed to track one of *your mares'* breedings with someone else's stallion are kept off this grid — they still show up wherever that mare's history is displayed.

**Export backup / Restore backup** (on the **Settings** tab) save or reload your *entire* ledger as a single JSON file — every stallion, mare, breeding record, and cached horse passport. Use it before doing anything risky (switching computers, clearing browser data), or just periodically for peace of mind. Restoring a backup replaces everything currently stored, so you'll be asked to confirm first.

**Settings file and debug info** (on the **Settings** tab, General, under Backup) are for moving or fixing a set-up without touching the horses.

- **Export settings** saves how the ledger is set up as a small JSON file: your username, every switch, goals, buying criteria, notes, breeder focus, shortcuts, partners, stars, presets, backgrounds, the colour theme and the Table's column and sort choices. No horses, breedings or pictures are in it.
- **Import settings** loads such a file. You are asked to confirm, because the file's settings replace yours (your horses are not touched), and the page reloads afterwards. Your own username stays if the file has none, and the time of your last backup stays yours. A full backup file is refused here with a note to use Restore backup instead.
- **Save debug info** writes a small file to attach when you ask for help: the version, your browser, how much is stored, counts of horses and breedings, which switches are on and off, the sync state and the last problems the ledger noticed on Horse Reality's pages. It holds no horse names, notes, prices, username or pictures.

## The Open in Ledger button

On every horse's page on Horse Reality there is a white **Open in Ledger** pill inside the horse's picture, in the top-left corner. When the horse has status pills such as *Covered* or *Stud or semen* it sits beside them; when it doesn't, it sits in the same corner on its own. Click it to jump straight to that horse in the ledger: your stallions open on their stallion page, any other horse on its profile (your mares open on their mare page). If the dashboard is already open it is brought to the front instead of opening a second copy. If the ledger hasn't saved that horse yet, the dashboard opens with its life number in the search box. On mobile, the button opens the Ledger overlay on the same horse.

**Refreshing keeps your place.** If you refresh the ledger's tab (F5), it comes back to the same tab, the same horse or list and the same place on the page, instead of going back to the Today tab. This is remembered for that browser tab only, so a new ledger tab still starts as usual. After *Open in Ledger* has taken you to a horse, the address is cleaned up so a later refresh does not jump back to that horse.

Each horse's card or row has a **Horse Reality ↗** link to its page in the game. Click the name (or the card) for its ledger entry. In the phone and userscript versions the link closes the ledger and goes to the page.

## Looking up any horse

The search box (top of every list view) looks up *any* horse the extension has ever cached a passport snapshot for — by name or life number — even if that horse isn't tied to a tracked stallion or a logged breeding yet.

![Typing a search and getting a result](images/02-search-results.png)

Clicking a result opens a lightweight passport view: genetics, pedigree, and pregnancy status, pulled straight from Horse Reality's own data the moment you last viewed that horse's page.

## A stallion's detail page

Click any stallion card to see his full breeding ledger.

![A stallion's detail page: genetics, pedigree, and the breeding ledger](images/03-stallion-detail.png)

This page shows:
- **Genetics & pedigree** — genetic potential, conformation, tested colours, training, COI, and sire/dam (stacked, each linking back to Horse Reality)
- **A link to view him on Horse Reality** directly
- **Prev / Next** buttons to flip through your whole roster without going back to the list
- **The full breeding ledger** — every mare bred to him, her owner, the price paid, and status
- **Edit / Delete / status** controls, and buttons to add a breeding by hand or bulk-import a JSON backfill

## Adding a stallion by hand

Anything the auto-capture misses can be entered manually — useful for backfilling history from before you installed the extension.

![The Add Stallion form](images/04-add-stallion-form.png)

## Bulk-importing breeding records

Both a stallion's detail page and the Stallions tab have an **Import** button, for pasting in a JSON array of breeding records all at once — handy for backfilling history from before you installed the extension, or migrating from a spreadsheet.

![The bulk JSON import form on a stallion's detail page](images/08-import-json.png)

A record naming its own stud (`stallionName` or `stallionLifeNumber`) routes to that stallion automatically — but only if he's already in your ledger; records for a stud that isn't are skipped, and you're told which ones so you can add him first. Anything that doesn't name a stud goes to whichever stallion's page you opened Import from. A record that matches an existing one (same mare, date, foal, and price) updates it in place instead of duplicating.

## Mares

Switch to the **Mares** tab to see every mare *you* own — scoped by the username you set in first-time setup. A mare appears here the moment you view her page, even before she's been bred; once she has breeding history, it shows too.

![Mares: your own mares at a glance](images/05-my-mares.png)

## A mare's detail page & pregnancy tracking

Click any mare to see her full picture, including live pregnancy status if she's currently carrying.

![A mare's detail page showing pregnancy, genetics, and pedigree](images/06-mare-pregnancy.png)

While she's pregnant, you'll see her due date and the covering sire (linked), pulled directly from her passport the moment you last viewed her page — no manual entry needed.

## My Herd

The **My Herd** tab lists every horse you own that the extension has seen (it uses the same username match as Mares). For each one you can set:

- **Role** — Broodmare, Public Stud, Private Stud, Public & Private Stud, Competition or Young Stock
- **Status** — Active, Observation, Companion, For Sale, Sold, Retired or Deceased
- **Project** — a free-text group name for a breeding goal (e.g. "Leopard line"); use the filters above the list to view one role or project at a time
- **Show scores** — the highest conformation show score is captured automatically whenever you open a horse's stats page (it reads the "Latest 25 show results" list, skipping breed-type shows) and is **only ever raised**, so it stays even after that score drops off the 25-show list. If you also use the HRToolkit extension, its "All-time Confo" figure is read too. You can still type earlier scores separated by commas (e.g. `84.2, 91.5, 77`) for results the page no longer shows; the best of everything is displayed, for example "Best 91.5 · from stats page". Horse Reality's conformation grades (like "2G 9A 1BA") are shown under each horse's details automatically.

When you buy a horse, the price and transport fee are picked up automatically the next time you open your Horse Reality **bank page** (the "You have bought…" row). You can also open "Purchase price & shipping" on a horse's page to enter or correct what you paid and the shipping fee (each with its own currency); figures you typed yourself are never overwritten by the automatic ones. They show as **Paid / Shipping / Total** tags on the horse's page and as rows on its Stallions or Mares card, and under its name in My Herd. Leave them empty for horses you bred.

**Offers you won.** A bank row "You placed an offer of N HRC on <horse> ... and paid an additional N HRC for transport" counts as the purchase once the horse is yours (an offer that was outbid is not a purchase, so it is kept aside until the horse's page shows you as the owner).

**Purchase rows are read more forgivingly.** The ledger finds the horse as the first link to a horse in the row, ignores words in the horse's own name, reads "for N HRC" as the price and "additional N HRC for transport" as the shipping, and when the wording is not recognised it uses the amount column as the price. If a row that looks like a purchase still cannot be read, a message says so and the row's wording is written to the browser console, so it can be fixed.

**Highest conformation score by hand.** Under **Highest conformation score** on a horse's page (below Purchase price & shipping) you can enter the horse's best score, and optionally the date and show. The stats page only lists recent shows, so a horse with many shows, often one you bought, can have a higher score than the ledger has read. The value is used for Breed Total, rankings and suggestions; a higher score read later from a page replaces it, and clearing the box removes it.

Each horse also has a **200 × 200 picture** beside it (a "No picture yet" tile until one has been saved).

Horses marked **Sold, Retired or Deceased** move out of the working list and the headline numbers into an archive — click **Show archive** to see them. The tiles at the top summarise your active herd: size, mares, stallions, mares in foal, foals born, number of breeds and average genetic potential. You can also set the same three tags from a horse's own page (click her name). These tags are separate from a tracked stallion's Active/Sold/Retired status on the Stallions tab.

### High scores and Breed Total

Each horse's card and page shows its **top conformation score** and its **Breed Total (BT)**, with when each was reached. The conformation high is read from the horse's stats page (the show results list, with the show date when the page gives one) and only ever goes up, so it stays after the score drops off the latest-25 list. **Breed Total = ((Genetic Potential ÷ 10) + Top Conformation Score) ÷ 2**, and its high score is kept the same way. A date shown as "seen" means the ledger first noticed the score that day because the page didn't give the show date.

### Horses for sale

Set a horse's **Status** to **For Sale** (on My Herd, on its own page, or from the status menu on a stallion's or mare's card) and a big faint **$** appears behind its card or row everywhere it is listed, and a gold **$ For sale** tag appears on its profile. The horse stays on all your normal lists. When it is sold, change the status to Sold (or let the bank page do it) and it moves to Other Horses.

### Selling a horse

When you sell a horse, the sale shows on your Horse Reality bank page. The next time you open that page the ledger records what it sold for, the date and the buyer, and marks the horse **Sold** (so it moves to Other Horses). The horse's own page then shows **Sold for …** and, if you recorded what you paid, a **Profit** or **Loss** tag (sale price minus price paid plus shipping, when both use the same currency). You can also open the **Sale** section on a horse's page to enter or correct the price, date or buyer by hand; entering a price marks the horse Sold. Sold horses are left out of the Analytics lists and totals, and the **Sold horses** section at the bottom of Analytics lists them with what they fetched, what they cost and the profit.

### Retired and sold horses

Set a horse's **Status** to **Retired** (on My Herd, on a mare's card or page, on its own page, or on a stallion's status menu) and it leaves the Stallions, Mares, Colts & Fillies and My Herd lists and appears on the **Retired** tab (next to Analytics) instead. Set a horse's status to **Sold** and it moves to **Other Horses**, tagged *Sold*. Nothing is deleted: change the status back to Active (or press **Restore** on a sold horse) and it returns to its usual place. A retired stallion's earnings still count in your totals.

### Highlight goals

**Colours:** a horse that meets every goal is outlined in **gold** (on its card or row, and across the top of its own page); a horse that misses **exactly one** goal box is outlined in **blue**. Anything else has no outline. Gold and blue are separate from the pink and amber outlines used for in-foal and covered mares.

Fertility can only be tested from age 3, so for a horse younger than that the Fertility box is greyed ("tested from age 3") and is left out of your goals. On the **Settings** tab, open **Highlight goals** and fill in any of: a minimum top conformation score, a minimum Breed Total, and, for conformation traits and for the five vet-check health traits, the **worst rating you will accept** and **how many** may be at that rating (for example, worst = Below average with 2 allows up to two BA traits; worst = Average with 3 allows up to three Average traits and no BA). Nothing may be rated worse than the one you pick. You can also set a **minimum fertility**. Leave a goal on "no limit" to ignore it.

Every My Herd and Other Horses card and every horse page then shows labelled goal boxes: **Conformation**, **Breed Total**, **Conformation traits**, **Health** and **Fertility**. A box is green if the horse meets that goal, red if it doesn't, and grey if there's no goal set or no data yet. A horse that meets every goal you set is outlined. A **Health** box turns **gold** when more than 3 of the 5 health traits are Excellent, and the **Fertility** box turns gold when fertility is Excellent, whatever your goals say. On a horse's page, each Excellent rating is gold too. Each horse's own page lists its health and fertility ratings once it has had a vet health check (and, for an adult, a fertility test); they are read from the horse's page on Horse Reality. Trait limits are "at or under": a maximum of 2 BA traits accepts horses with 0, 1 or 2.

**Reading the page.** Every page now opens with a line in plain words saying what it is for. On My Herd and Other Horses a small **colour key** under it says what the goal boxes mean: green meets your goal, red misses it, gold is excellent, grey means there is no goal or no data yet. **Set your goals** in the key takes you straight to Settings → Goals & buying.

## Cards or rows on your horse lists

Above the **Stallions**, **Mares**, **Colts** and **Fillies** lists are two buttons and a tick box:

- **Cards** shows horses side by side with large pictures. **Rows** shows one horse per line, so scores line up for comparing.
- **Show pictures** can be unticked to hide the pictures. The goal stars then sit beside each name.

The choice changes the page straight away and is remembered on that device only, so your phone and computer can differ.

On these lists each horse shows three numbers, **Conformation**, **Potential** and **Breed total**, green when they meet your goal and red when they do not, with one line naming anything below goal. Competition scores, purchase price and the full goal boxes are on the horse's own page; click the horse to open it.

## Which version do I have?

The bottom of the **Settings** tab shows your version and since when it has been on this device.

## Today

The ledger opens on the **Today** tab. A button or link for a particular horse or the Foal Calculator goes straight there instead. The **Today** tab lists offers on your horses, foals due in the next week and coverings to check. Offers are read when you open your Horse Reality notifications; press **Clear** to remove one.

## Help and messages

You can also join the [HR Stable Works Discord](https://discord.gg/KdvEMcT253) to chat, get help and suggest features. The link is at the top of the Help tab.

1. Open the **Help** tab.
2. Choose **a problem**, **a suggestion** or **something else**, write your message and press **Send**.
3. When there is an answer, the Help tab shows **(1 new)**, Today says you have a new message, and the number on the Ledger button or toolbar icon goes up. The ledger looks about every 10 minutes while you are using it.
4. Open Help to read it, and write back under the message.

Only what you write, your Horse Reality username and the ledger version are sent, to Nemoriamini's server, and nothing is sent until you write. Answers show on the device you wrote from.

## Bank and reminders

The **Bank** tab shows your balance and savings, income and spending by category and over time, a monthly statement, a savings goal and monthly budget, and a searchable history with CSV export.

- Open your bank page on Horse Reality to record it. The game only lists about ten pages, so press **Save all 10 pages to the Ledger bank** there now and then.
- **Reminders** are off until you switch them on: Riding School (timed from its countdown), daily savings interest, and your own.
- The ledger only reads these pages. It never deposits, withdraws or does chores for you.

## Handy extras

- **Breed page links:** on Horse Reality's Breed page, **Open mare ↗** (it follows the mare you pick in the drop-down) and **Open stallion ↗** appear beside the mare selector and open each parent's own page in a new tab.
- **Foal Calculator pages:** each parent's card and every box of the pedigree links to that horse on Horse Reality.
- **Refresh:** the Foal Calculator's **Refresh** button reloads the saved horses and recalculates without clearing the mare and stallion you picked, which are also remembered when you reload the page.
- **Filter box:** every list tab (Stallions, Mares, Colts, Fillies, My Herd, Retired, Other Horses) has a box under the tabs that hides the horses that don't match what you type (name, breed or status).
- **Open in Foal Calculator:** pairing ideas on Analytics and the stallions on a mare's Breeding suggestions page have a button that opens the Foal Calculator with both parents already chosen.
- **Max stud fee:** the Foal Calculator suggestions have a "Max stud fee (HRC)" box that hides other players' stallions that cost more.
- **Breeding plan:** in the Foal Calculator, add the chosen pairing to your plan and tick it off when it's done.
- **Foal results vs. the parents:** Analytics compares each foal's score with its parents' average top conformation.
- **Mark For Sale:** each Sell ideas row has a button that sets the horse's status to For Sale.
- **Backup reminder:** if you haven't exported a backup for 30 days, a bar at the top offers to export one (or to remind you in a week).

**Colour goals:** under your highlight goals, press **Add a colour** and pick coat colours (such as Buckskin) or colour genes (such as Tobiano). Choose whether any one is enough or a horse needs all of them. A horse with no colour test or genes entered shows as not known.

## Separate goals for mares and stallions

In **Highlight goals**, tick **Separate goals for mares & fillies and for stallions & colts** if the two should have different goals. Two buttons then appear: **Mares & fillies** and **Stallions & colts**. Click one to edit that set; a line under them says which set you are editing. Each horse's goal boxes, the "fit your goals" counts, the outlines, Analytics and the goal suggestions then use the goals for its own sex. The foal partner suggestions count a foal as fitting if it would fit either set. Un-tick the box to go back to one set for everyone; your two sets are kept if you tick it again. Saved goal sets keep the whole arrangement.

**Goal groups.** In **Highlight goals**, type a name under **Goal groups**, choose a breed and press **Add group**. The group starts as a copy of your general goals; click its button and change the fields to set its own. You can make as many groups per breed as you like. Put a horse in one with the **Goal group** box on its page, or choose several on **My Herd**, **Table** or **Other Horses** (**Select horses to tag or group**) and press **Set goal group**. A horse in a group is checked against that group's goals only; horses in no group use the general goals. Deleting a group sends its horses back to the general goals.

## Fit summary on Horse Reality pages

When you open a horse's page on Horse Reality, a small card appears in the bottom-left corner of the page saying whether the horse fits your criteria and why. Its colour shows the verdict: **green** (fits), **blue** (off by one), **red** (misses two or more). Click it to open the reasons, each with a ✓ (met), ✗ (missed) or • (not known yet or a note):

- each of your goal boxes (conformation, genetic potential, Breed Total, traits, health, fertility) with the horse's value and your minimum;
- preferred and unwanted genes it carries (and a reminder if its colours have not been tested);
- what your own notes on it say, and for a mare or stallion whether its foals beat their dams.

The **×** hides it for that page, and a checkbox at the bottom of the **My notes** panel turns it off everywhere. It appears a moment after the page loads, once the ledger has saved the horse.

**A horse that is not yours is checked as a purchase.** The card starts "Buying check", uses your **purchase criteria** for the horse's breed (or your goals if you have not set any), and adds whether the horse **would help your herd**: its genetic potential, top conformation and Breed Total against the median and top quarter of your own horses of the same breed, and whether it is strong in the traits your herd is weakest in.

## Purchase criteria

The **Purchase criteria** panel (on the Settings tab, under My notes) is where you set what a horse should have for you to buy it. Two drop-downs choose whose criteria you are editing: **Applies to** (mares & fillies, colts & stallions, or both) and **Set for** (all breeds or one breed). So you can ask, for example, for genetic potential 600 and conformation 70 in mares and fillies and 650 and 75 in colts and stallions, for every breed. A field left empty uses the next wider setting: that breed for both sexes, then all breeds for that sex, then all breeds for both. The fields are the same as your goals (minimum genetic potential, top conformation and Breed Total, the **lowest conformation trait rating allowed** and how many traits may sit at it, the worst health rating you accept, minimum fertility) plus the **highest price you will pay** and a list of traits the horse **must be Good or better in**. Your preferred and unwanted genes (set per breed under Preferred genetics) count as well.

**Suggestions from your herd:** once at least three of your horses of that breed are saved, the panel suggests values with an **Apply** button: the level that would put a new horse in the top 40% of your herd (of that sex, when you chose one) for genetic potential, top conformation and Breed Total, and the traits that at least half of your horses are Below average or Average in.

## Ranch page cards: keep or sell, and the best stallion

On your **ranch (estate) page** on Horse Reality, each horse card of yours that is saved in the ledger gets a section **at the bottom of the card** showing where the horse sits between keeping and selling, compared with the rest of your herd:

**Breeding suggestions are collapsed.** On a free mare's card the *→ Yours* and *→ Other* stallion suggestions sit behind a **▸ Breeding suggestions** button; click it to open or close that card's suggestions. **Expand all suggestions** and **Close all suggestions** buttons are above and below the horses on the page.

**Card style on the dashboard.** In **Settings**, under **Card style**, tick **Use the card style** to give the dashboard the look of the enhanced cards: stars in a bar above each picture, tags as a short list and boxed scores. It follows the Light / Dark / Auto button, and unticking it brings the usual look back.

**Enhanced cards.** Tick **Enhanced cards** beside the *HR Ledger sort* box (or in **Settings**, then reload the ranch page) for a different look. It is off until you tick it, and unticking it brings the normal cards back.

- The name has up to two lines, with breed and age under it and a **gender icon** labelled Mare, Filly, Stallion, Colt or Gelding (taken from Horse Reality's own icon).
- Three tiles: **GP** (genetic potential), **Conf** (top conformation score) and the **discipline** with the horse's best saved competition score, with its current training level (for example *Reining · L10*). With no score yet it shows the discipline trained furthest. A dash means nothing is saved.
- Your tagline and the horse's COI, then a bar for each of the three condition numbers.
- Click the **pedigree warning** to see the full list.
- Buttons along the bottom: pedigree details, open in the ledger, and breeding suggestions (only those that apply to the horse).

**Sorting the ranch page.** A small **HR Ledger sort** box appears above the horses on your ranch page. Choose *Conformation score*, *Conformation stats* (the trait ratings, better first or weaker first), *Breed Total* or *Genetic potential* (each high to low or low to high), *Conformation range*, *Ranged first* or *Keep / sell rank* and the cards reorder using what the ledger has recorded; horses with no value for it go last, and *Site order* puts them back. Your choice is remembered in this browser.

- **Level and five segments:** **Top keeper** (dark green, all 5 filled), **Keep** (green), **Middle of the herd** (olive), **Consider selling** (amber) or **Sell** (red, 1 filled), with the horse's **rank** in its group (for example 12/60). A selling level also shows the asking price the ledger would use; a mare also shows **in foal** or **covered**; a listed horse shows **For sale**.
- **Who it is ranked against:** the same breed and sex (mares & fillies, or colts & stallions), or all breeds of that sex when fewer than 6 of the breed. A group of fewer than 4 shows "Too few to rank".
- **How it is ranked:** a blend of Breed Total, conformation and genetic potential (and your **breeder focus**, which counts more), pulled down by missed goals and unwanted genes, lifted by meeting every goal. A miss of under 1% on a number goal outside your focus is not counted. Notes, a proven producer record, a gene you keep, a stallion's failed coverings and a mare never bred adjust it. A keep note, a proven producer or a keep gene makes a horse a **Top keeper** (shown with a ★, and the segments still follow its real rank); a sell note makes it **Sell**; a horse that meets every goal is never lower than Middle.
- For an adult mare free to breed, an arrow and **the stallion the ledger would pick**, with the foal's estimated Breed Total. Stallions are ranked on the foal's **expected conformation score, genetic potential and conformation stats** (not on Breed Total, which depends on how the foal does in conformation shows); the same ranking is used in the Foal Calculator's partner suggestions and the **Pairing ideas** list on the Analytics tab. A breeder focus counts the matching measure more. The card shows **Yours** (your best stallion) and **Other** (the best-crossing stallion of another player that is saved in the ledger, with his fee, or "no fee saved" when you have not seen one). Hover for your top 5 and the other players' top 5 and why. The **Breeding suggestions** page shows the same two lists. A stallion of another player with no stud fee saved is still offered but marked, because he may not be at stud.

Hover the section for the rank and every reason. The cards are kept the same height, with the three condition numbers level. Cards for horses not yet saved in the ledger (open their page once) show nothing. A checkbox in **My notes** turns it off.

## Tags, partners and other tools

Partner horses in HR Breeding Partners are marked with how they fit your goals: a goal group for their breed if you have one, otherwise your general goals.

### Taglines from HRToolkit on the ranch page

If you use the **HRToolkit** extension, each horse's tagline on your **ranch page** holds numbers the ledger would otherwise need a visit to the horse's page for: for example `3G|6A|3BA|580|64|69.176` (3 Good, 6 Average, 3 Below average traits, genetic potential 580, Breed Total 64, conformation 69.176) and its private stable tag `69.18-62.69|GGGGG` (all-time high and low conformation, then the five health ratings). When you open the ranch page the ledger reads these for every horse on it: it fills in a missing genetic potential, raises the top conformation score, keeps the **all-time low**, uses the trait counts for the goal check when the individual traits have not been read, and fills in health ratings that are missing. A tag is only used when its numbers agree with each other (the Breed Total must match the genetic potential and conformation), so a differently laid-out tagline is simply ignored. Ratings read from a tag are replaced by the real ones the next time you open the horse's page.

### Lowest conformation score, range and Ranged

The ledger records each horse's **lowest** conformation score just like the highest: the score, **when** it was earned and **which show**, and where it was read. It only ever goes down. It is read from the show scores listed on a horse's stats page, from show results pages, from HRToolkit's all-time low and from the ranch tag above, and you can type it (with a date and show) under **Highest conformation score** on the horse's page. The horse's card shows **Lowest conformation** with its range, and the page header has a **Low confo** tag next to **Top confo**.

A horse with **12 conformation stats** can vary by at most **6.928** between its lowest and its highest score. When highest minus lowest reaches 6.928 the horse is marked **◆ Ranged**: both ends are found, so no later show can widen it. Until then the card shows how far it has got ("range 6.846 of 6.928"). A low found automatically that is further under the high than 6.928 is ignored as a misread (for breeds whose full range is not known the limit is 12 points); one you type is always kept. **Ranged** shows on the card, in the horse's header, as a blue pill on the ranch cards, in the keep/sell reasons, and as **Ranged first** in the Sort box; `#ranged` in a list filter finds them.

Where to see it. On a horse's card, the lowest score, its range and how far it is from the full range (a horse part-way, "range 6.846 of 6.928", next to a ranged one, which gets the blue **◆ Ranged** line):

![A card part-way to the full range, and a ranged card](images/11-ranged-cards.png)

In the horse's own page header, **Top confo**, **Low confo** and, once the range is full, the blue **◆ Ranged** tag:

![The tags in a horse's page header: Top confo, Low confo and Ranged](images/12-ranged-profile.png)

On your ranch page, a blue **◆ Ranged** tag under the keep/sell segments (an illustration of the card; your own horses' pictures show as usual):

![The Ranged pill on a ranch page card](images/13-ranged-ranch-card.png)

**On a show entry page** (conformation shows and the discipline competitions, the page where you tick horses and press Enter), every horse gets a coloured badge and a coloured edge: blue **◆ Ranged 6.928 / 6.928**, orange **Range 6.846 / 6.928 — 0.082 to go** (still worth showing), or grey **Range unknown** (no lowest score saved yet). A bar above the list counts them. Nothing is entered until you press the site's own Enter button.

### Competition scores

The highest and lowest **competition** score of each horse, overall and per discipline (Dressage, Driving, Endurance, Eventing, Flat Racing, Show Jumping, Western Reining, Basic Training), is read from a competition's **results page** (a list of horses with a score; the discipline comes from the page title or address) and from the competition results block on a horse's **stats page**. A message says how many scores were read. They show in a **Competition scores** box on the horse's page. Conformation shows are kept separate.

### Horse tags

Give a horse up to **10 tags** in the **Tags** box on its page: 2 to 24 characters, lower case, spaces joined by hyphens (for example `comp-team`). Tags show as chips on **My Herd**; click one to filter the list. In the filter box above a list, type `#tag` (a part of a tag matches, and several `#tag` terms narrow it further) to see the horses with that tag. **Tagging many horses at once:** on **My Herd**, **Other Horses** and the **Table** tab, **Select horses to tag** puts a tick box on each horse and opens a bar with **Select all shown** (only the horses left by your filter box, breed, pedigree, predicate and gene filters, and, on the Table, by the *Show* list), **Clear**, a tag box that suggests the tags you already use, **Add tag**, **Remove tag** and **Done**. A line under the bar says what happened, for example *Added #comp-team on 12 of 14 horses (2 already had it)*; a horse that already has 10 tags is skipped and counted. The Table's *Every horse saved* list lets you tag horses from any list, even other players' horses. The selection is cleared when you leave the list, change the Table's *Show* list or press **Done**, so a tick left on another list is never tagged by mistake. The tags **keep**, **sell** and **no-breed** work like the same words in a horse's notes, so they change the keep/sell ranking, Sell ideas and the breeding suggestions.

**Filter by clean pedigree, predicate, tested gene and more.** Next to the filter box above the Stallions, Mares, Colts, Fillies, My Herd and Other horses lists are three drop-downs and a **More filters** button that narrow the list further (together with the text, `#tag` and breed filters):

- **Pedigree:** *Clean pedigree* (none of the horses on your Horses to limit list are in its pedigree) or *Not clean*. It needs a limit list; without one the choices are greyed out.
- **Predicate:** *Has any predicate*, *Star*, *Proven*, *Clinical Approved* or *Any other predicate*.
- **Gene:** pick a gene copy from the list (it holds the genes found in your horses' colour tests and the genes you entered, such as *Extension — E* or *Dun — nd1*). It appears as a chip with its own choice: *has at least one copy*, *has two copies*, *tested, does not have it* or *not tested for it*. Pick **+ Add another gene** to combine several (for example *Extension — E* **and** *Dun — nd1*), and a box appears to say whether a horse must match **all** of the genes or **any** one of them. The ✕ on a chip removes it.

- **More filters:** a button that opens a panel with the detailed filters. It shows how many are set, for example *More filters (3)*. Everything in it combines with the other filters.
  - **Sex:** stallions and colts only, or mares and fillies only.
  - **Sire** and **Dam:** part of the parent's name (the horse needs a saved pedigree or a saved sire/dam).
  - **Number ranges** (a minimum, a maximum or both): **Age (years)**, **Genetic potential**, **Breed Total**, **Top conformation**, **Ranging gap** (how far the highest score can still climb) and **COI (%)**. A horse whose number is not saved yet is left out while a limit is set on that number.
  - **Trait grade:** pick a trait (Walk, Trot, Hindquarters and so on) and tick the grades you accept (VG, G+, G, A, BA, P). Add several traits to require each of them.
  - **Genetic potential stat:** pick a stat (Speed, Agility, Stamina and so on) and give a minimum and/or maximum.

**Clear filters** appears when one is on. The choices stay when you change tab. On **My Herd** the totals above the list (herd size, mares, stallions, in foal, foals born, breeds, average genetic potential) count only the horses that match these filters, say *(filtered)*, and a note gives how many of how many match. When you have a Horses to limit list, an extra **Clean / not clean** total shows how many of those horses have a clean pedigree and how many do not.

### Typeahead pickers

The **Mare** and **Stallion** boxes in the Foal Calculator are typeahead boxes: type part of a name or a life number and pick from the list that appears (each entry says whether it is your horse, under 3, in foal or covered), instead of scrolling a long drop-down. **clear** empties the box.

### Breeding partners

Under **My notes → Breeding partners**, add the Horse Reality user names of up to 20 players whose stallions you breed to. Their stallions saved in the ledger are marked **Partner** on the suggestion cards and ranked a little higher, and `#partner` (or `#bp`) in a list filter finds their horses. Horses of theirs you open are saved like any other horse.

If you also use HR Breeding Partners, its **Try in Foal Calculator** button opens the calculator here with that pair picked. Both horses need to have been seen by the ledger first.

### How each gene shows

- **Dominant, shows with one copy:** Tobiano, Sabino, Agouti (A), White spotting (W20), Champagne, Roan and Silver (silver only on a black-based coat).
- **Flaxen is recessive:** it shows only with two copies (**ff**) and only on a chestnut; **Ff** is a carrier and **FF** is not there.
- **Sooty** is written **STY / STY**, **STY / n** and **n / n**. On a black-based coat (EE or Ee) one copy shows; on a chestnut (ee) it needs **STY / STY**, and STY / n is only a carrier. Sooty cannot be told on a foal until it turns 3 (the gene editor says so for a horse under 3). Genotypes saved earlier as Sty / sty are read as STY / n.

### Flaxen notation

Flaxen is written **ff** (shows flaxen), **Ff** (carrier) and **FF** (not there), in the Extra genes choices, the genetics chips and the Foal Calculator's colour odds. Flaxen only shows on a chestnut. Genotypes you saved earlier as Fl / fl are read as F / f automatically.

### Suspected genes and Peacock

In **Extra genes** on a horse's page, each hidden gene has a **Suspected (not confirmed)** group of choices such as `? / n` (one copy of sty, the other not known). A suspected copy does not change the colour odds, but it counts as a possible gene: it shows as an italic chip, appears in the preferred and unwanted gene lists with a **?** (a suspected unwanted gene counts against the horse; a suspected preferred one does not protect it), and the Foal Calculator's chance of a gene counts a suspected copy as a coin toss. **Peacock** has its own tick box and a line-strength estimate (0 to 100%); `#peacock` in a list filter finds those horses.

### Address-bar search and the side panel

In Chrome's address bar type **hrl**, press **Tab**, then a horse's name or life number to open it in the ledger, or one of **mares**, **stallions**, **colts**, **fillies**, **herd**, **retired**, **others**, **analytics**, **calc** to open that tab. **hrl panel** opens the ledger in Chrome's **side panel**, beside the Horse Reality page you are on. The side panel uses a compact one-column layout of lists and details (the goals, notes and purchase-criteria settings stay in the full view; the **Full view** button at the top opens the ledger in a tab).

**Game pages from the address bar.** The same keyword also opens pages of Horse Reality itself, so **hrl vet**, **hrl bank**, **hrl lab**, **hrl store**, **hrl sales**, **hrl studs**, **hrl market**, **hrl foal calendar** or **hrl noti** go straight there, in the tab you are in (**Alt+Enter** opens a new tab). A command can be shortened while it is still clear: **hrl fou** is the foundation breeder, and **hrl comps arab** the Arabian competitions. While you type, the list under the address bar shows the commands that fit.

- **Competitions:** **hrl comps** lists them all; **hrl comps** plus a breed (**hrl comps friesian**, **hrl comps pura raza**) opens that breed's discipline competitions; **hrl comps all** the ones open to every breed.
- **Club shows:** **hrl shows club** lists the shows the clubs host. Add a breed and a sort in any order: **hrl shows club friesian lowest entry**, or **highest prize**. Game-hosted shows are **hrl shows**.
- **Sales, studs and trades:** **hrl sales** (**sales vials**, **sales items**), **offers**, **studs** (**studs priv**, **studs in**, **studs vials**), **priv** for incoming private trades, **market** (**market studs**, **market items**) and **list** to list a horse, stallion or item.
- **When a word means two things:** the ledger's own words come first, so **hrl settings** opens the ledger's Settings tab. The game's account settings are **hrl account** (also **hrl settings billing**, **settings noti** and **settings blocked**). A horse whose name starts like a command is still reached by typing its name in full or choosing it from the list.
- **hrl commands** opens a page listing every command with a search box and an Open link for each; it is also linked from **Settings → On Horse Reality → Address-bar commands**.

**When a foal is due.** Open Horse Reality's *Foal Calendar* and each foal's due time shows in your own time, there and in *Foals due* on the Mares tab.

**Opened from HR Breeding Partners.** The calculator shows your pairing straight away; press **Show best partners** for the ranked lists and suggestions.

**Clean-pedigree suggestions.** With a *Horses to limit* list, a mare's suggested stallions are split into clean pedigrees and the rest.

## Pictures

The ledger saves a **link** to each horse's picture, not a copy of it, and your browser loads the picture from Horse Reality when the ledger shows it. This takes almost no space, but a picture needs an internet connection, and one that Horse Reality removes will no longer show. Pictures saved as copies by older versions are kept, under their own storage keys that Horse Reality pages never load, until that horse's page gives a newer picture, and **Backup** includes them. In the stud book, **Copy picture**, **Save picture** and the pictures in **Save as web page** need the Chrome extension.

**Pictures of horses that have grown up.** A horse's picture is saved when you open its page, so a horse opened as a foal kept its foal picture. Now, opening a horse's page saves its new picture whenever the picture on Horse Reality has changed, or the saved one was taken while the horse was under 3 and it no longer is. For horses you have not opened since they grew up, the ledger refreshes their pictures by itself: 4 at a time (two passes on each Horse Reality page you open, with a pause between each, only while the browser is idle), your own horses aged 3 or more first. *My notes* has a checkbox **Refresh the pictures of horses that have grown up** (on by default) and says how many are still waiting; a picture that could not be loaded is tried again in a few days, or at once with **Try them now**.

## Ages

The age Horse Reality shows is read for you: from the **ranch page** cards (every horse's real age, "9 years, 2 months", is saved when you open the page) and from a horse's own page (the age shown in its profile, which the page draws inside its own web components, is searched for until it appears). Owners can age horses up with Delta Points, so the birth date alone is not the age. When a horse's own age has not been read yet, the age control under its name lets you enter **how many months older than its birth date** it is, and the ledger adds that to the age by birth date from then on.

## Foals as keepers, and the full reasoning

The hover on a ranch card, and a **Keep or sell** panel at the top of the horse's own page in the ledger (My Herd, Mares, Stallions), show every step of how the level was worked out: the level and rank, each measure against the group average with its weight, each adjustment with its amount, the final score and where it falls in the level bands, and any rule that overrode the rank (a keep note, a proven producer, a sell note, the "meets every goal" floor).

For a mare they also list **her foals as keepers**, for foals of hers that you own:

- A **colt** is a keeper only if he would **make your herd of stallions better** (the same check used on a horse you are thinking of buying; it needs 3 stallions of the breed saved).
- A **filly** is a keeper if she is **better than her dam**: Breed Total at least 0.5 higher and better in at least two of Breed Total, conformation and genetic potential, without making your mares worse. Better in only part of that shows as "maybe".
- A **daughter whose own foals average at least 1 point above her dam's foals** (2 scored foals each) **out-produces her dam**. That lowers the dam's rank (minus 0.3 each, up to two), and her own producer record then no longer protects her as a Top keeper. A note, a gene you keep or a keep-all setting still does.

A foal's own page and card show how she or he compares with the dam.

## When a daughter replaces her dam

A mare of yours is marked **OK to sell?** when a daughter you own is better than she is and should produce better:

- the daughter beats her in Breed Total (by at least 0.5) and in conformation or genetic potential, and has at least as much genetic potential; or
- the daughter's own foals already average at least 1 point above her dam's foals (2 scored foals each).

A son never replaces her: you still need a daughter for that. The mark **Keep her colt** (and **Exceptional colt: keep him** on the colt) appears only for a son who would make your stallions better, has more genetic potential than his dam and beats every other colt and stallion of yours of the breed in Breed Total or genetic potential.

The marks show on your mare, stallion, young-horse and My Herd cards, on the horse's page in the ledger (with the reasons), on your ranch cards on Horse Reality and in the small box on the horse's page there (that box follows the **fit summary** setting, the ranch cards the **ranch advice** setting). Daughters and sons that are sold, retired, deceased, for sale or companions are not counted. A keep note on the mare stops the mark. Warnings are listed with it: the daughter is still a filly, the mare is in foal, she carries a gene you keep that the daughter does not show, or her own foals still average above her.

## Breeder focus

Under **My notes** tick what you breed for: **Conformation**, **Genetic potential**, **Breed Total**, **Competition** (pick a discipline, or leave it as whichever suits each horse best), **Health & fertility**, **Colour & preferred genes**, **Proven producers**, and **Buying & selling for profit**. You can tick several. A focus rates horses that are strong in it a bit higher and weak ones a bit lower: Sell ideas are less likely to suggest selling a horse in the top quarter of your herd for that, a missed goal in that area counts for more, partners strong in it rank higher in the breeding suggestions, a horse to buy counts for more when it is strong in it, and the ranch card level weighs it 1.6 times as much. The profit focus raises the margin kept in the suggested top bid to at least 25%.

**Competition scores in the decisions.** Scores earned in competitions (read from results pages and a horse's stats page) show on the horse's card (*Top competition*, with the discipline) and in its page header (*Top comp*). They count in keep/sell ranking, partner suggestions and buying advice. How much depends on your focus: with **Conformation** ticked, the conformation score leads; with **Competition** ticked (and not Conformation), the score earned in your chosen discipline leads, is listed first on cards and tags, and counts more than conformation. With neither ticked, competition scores count a little. The reasons in the card hover list it as *Competition score*.

**Seeing and adding competition scores.** On any horse's page, near the bottom, the **Competition scores** box (click to open) lists the high, low, range, how many results and when and where the high was earned, per discipline. Under it, pick a discipline and type its highest and lowest score, with an optional date and competition, exactly like the conformation box. The ledger also reads scores itself when you open a competition's results page, and on a horse's page from the "Latest 25 competition results" block (each row's date, level and score, and the All-time high and low from the HRToolkit summary). A level shown only by a short code such as "BRE - Training Level" is filed under the discipline the horse is in training for, and the code is remembered. The best score shows on the horse's card (*Top competition*) and in the page header (*Top comp*). The **Keep or sell** box on a horse's page is a toggle: its title is the keep/sell pill, and clicking it opens the reasons.

## What the ledger learns

Nothing is stored and nothing comes from outside: each time it is needed the ledger looks again at your own records, and the **Analytics** tab shows **What the ledger has learned**.

- **Breeding.** Every foal with a saved score whose parents both have a show score shows how far the plain average of its parents was off. From at least 3 such foals the ledger learns how your foals really score against that average, whether they lean towards the better parent, how genetic potential comes out, and which stallions and mares keep beating or missing the prediction. Breeding suggestions, pairing ideas and the ranch card use the adjusted estimate, and say so ("Learned from your 6 scored foals..."). A stallion whose coverings fail much more or less often than his fertility predicts (the wiki's chances) is marked down or up once he has 5 resolved coverings. A few foals count for little; the effects grow with more.
- **Buying.** How your bought horses resold (average profit by breed), and the genetic potential and conformation of the horses that have proved themselves as producers: with 3 of the same sex, the Purchase criteria panel suggests those levels ("Learned: ..."). The market row hover shows a **suggested top bid**: what similar horses went for (from your sales and the bids you won or lost) less the margin your resales earned (15% until you have resold 3).

A checkbox in **My notes** turns learning off.

## Studs & Semen market

**Studs are saved for you.** Opening the market saves the stallions listed on the page, 5 per pass with a pause between each and only while the browser is idle, the way a visit to their page would, together with the fee shown. They then appear in the Foal Calculator's Other horses, the mare cards' suggestions and the market rows. A checkbox in **My notes** turns it off.

On the market's **Studs & Semen** pages, a stallion the ledger has saved (open his page once) gets the same treatment as a horse for sale:

- **Badges** under his name: **GP**, **Conf**, **BT**, **Traits** and **Fert** (green with a tick when he meets your purchase criteria for colts & stallions, red with a cross when not), the **stud fee**, and a verdict: **Better for N mares** (with the best mare and how much better), **Worse for your mares** or **Same as your studs**.
- **Clean-pedigree mark** in the upper left of his row, from your **Horses to limit** list (nothing shows while that list is empty or his pedigree is not saved yet): the clean-pedigree icon (the flower, or whichever you chose under Settings) when none of those horses are in his pedigree, a red **X** when one is within the first 6 generations, and an **orange circle** when the first 6 generations are clean but one is further back. Hover the mark to see which horses.
- **Row colour:** gold when he meets all your criteria and is better for at least one of your mares, green fading towards a colour for how many criteria he meets when he is better but misses some, red when he would be worse for most of your mares, grey when he is about the same.
- **Hover:** his numbers and fertility (with the wiki's chance of a failed covering), the **stud fee** in every currency shown and how it compares with what other studs of his Breed Total ask (from the fees you have saved), whether it is above your maximum stud fee, and **your mares that would suit him best and why**: for each, the the expected foal's conformation score, genetic potential and conformation stats (and how each compares with a foal by your own best stallion), whether he is strong where she is Below average, and the inbreeding. Mares that are in foal or covered, or that your notes say not to breed, are left out.

"Better" is **not** judged on Breed Total, because that depends on how the foal performs in conformation shows. Each expected foal is judged on three things separately against a foal by your best stallion of the breed (or against the mare herself when you have none): the **conformation score** (0.5 points counts), the **genetic potential** (3 points counts) and the **conformation stats** (the average rating of the 11 traits, taken from the two parents, and how many come out weak). He is better for a mare when the foal is ahead on balance with nothing clearly worse, and the inbreeding is not heavy. A breeder focus on conformation, genetic potential or competition counts the matching measure more. The hover also says whether the best foal would meet your conformation and genetic potential goals. The estimate uses what the ledger has learned from your own foals. The same checkbox in **My notes** turns the market colours off.

## Listing, retiring and selling a horse

The ledger keeps a horse's status up to date as things happen on Horse Reality:

- **Listing for sale.** When you create a listing on the **New sale** form, the ledger marks the horse **For Sale** and saves the horse's buyout price and starting bid from the form. When you open your **My Sales** page it reads each listing's buyout price too. Every change of asking price adds a line, so a horse's page keeps a tally: the date you listed it, the current asking price, how many times you changed it, the lowest and highest, and a table of each price with the change from the one before.
- **Retiring.** When you press a **Retire** button (for example on the horse's Edit tab in your barn), the ledger marks the horse **Retired** with the date, replacing For Sale, and it moves to the Retired tab like any other retired horse. If a confirmation box opens, it waits until you confirm (cancelling does nothing). The horse is found from the page address, a link to it on the page, or the life number in the page header; if it can't tell, a message says so and opening the horse's page updates it. A horse that shows a **Retired** status on its page is marked too.
- **Selling.** A horse you had listed that now shows another owner when you open its page is marked **Sold**, with who has it and when the ledger noticed. Reading your bank page (as before) fills in the sale price, date and buyer.

A horse already Sold or Retired is never put back to For Sale by an old listing. Each of these shows in the **For sale / Retired / Sold** panel on the horse's page, and For Sale horses get the price check in Sell ideas.

## Sorting, and My Herd's submenu

**Sort.** The Stallions, Mares, Colts, Fillies and My Herd tabs each have a **Sort** box beside the filter box: **Order as listed**, **Name** A–Z or Z–A, **Age** (oldest or youngest first), **Breed Total**, **Genetic potential** or **Conformation** (high to low), **Goals: met first**, or **Keep / sell rank: best first** (the same rank the ranch cards use). Each tab remembers its own order.

**Retired.** Retired horses are no longer a tab of their own: **My Herd** has a small menu at the top, **Herd** and **Retired**.

## The Table tab and CSV export

**Horses → Table** lists horses in one sortable grid, like a spreadsheet.

- **Show** picks the horses: **My horses** (the default), **My horses incl. retired and sold**, **Other players' horses** or **Every horse saved**.
- **Columns** opens a list of tick boxes in groups: **Horse** (name, life number, sex, breed, age, date of birth, owner, status, height), **Scores** (genetic potential, top and lowest conformation, Breed Total, score range so far, ranging gap, fully ranged, conformation stats, fertility, inbreeding), **Conformation grades** (the grade of each of the twelve traits), **Genetic potential stats** (each of the ten stats), **Health tests** (each of the five), **Disciplines** (how well the horse's conformation grades suit each discipline, and its best one), **Predicates and pedigree**, **Colours and parents** (tested genes, sire, dam), **Breeding** (covering status, covered by, covering date, due, foals born) and **Your notes** (tags, role, project, notes). **Default columns** puts the standard set back and **Every column** ticks them all. Your choice is remembered. A grade column sorts from the best grade to the worst.
- Click a column heading to sort by it (click again to reverse). Click a name to open the horse's page.
- The **Breed** menu, the filter box (name, breed, status or `#tag`) and the clean pedigree, predicate and gene filters above the table all narrow it, and the heading says how many horses are shown.
- **Export CSV** downloads the horses currently shown, in the table's order and with the columns you chose, as a file that opens in Excel or Google Sheets. With **Show: Every horse saved** and **Every column**, this is a full spreadsheet of everything the ledger knows about your horses, like HRToolkit's CSV export.

## Herd relatedness, Copy summary and the colour theme

- **Herd relatedness** (Analytics): compares every pair of your active horses using the pedigrees the ledger has saved, three generations back. It finds the nearest ancestor two horses share (a horse counts as its own ancestor, so a mare and her dam are close) and sorts the pair into **Close** (parent, grandparent or sibling), **Cousin** (aunt, uncle or first cousin), **Distant** (a shared great-grandparent) or **Outcross** (nothing shared). The tiles show how many pairs share no ancestor, how many horses have a close relative, the median number of relatives a horse has and your least-related stallion. The table lists each horse's relatives, a bar of its close / cousin / distant / outcross mix against the herd and how many horses of the other sex it is related to (handy when choosing a mate); below it are the ancestors found in the most pedigrees. It only knows the pedigrees saved, so it is not the game's inbreeding figure, and horses without a saved pedigree are left out.
- **Copy summary** (on a horse's page, next to *View on Horse Reality*): copies a short text description of the horse (name, life number, breed, sex, age, height, genetic potential, conformation, inbreeding, predicates, tested genes, sire and dam, and its link) ready to paste into a chat or forum post.
- **Colour theme** (button in the top right): cycles **Auto** (follows your computer), **Light** and **Dark**. The choice is kept in this browser.
- **Raw data** (General, at the bottom): the stored data as text, for tracking down a problem. It used to sit at the foot of the Stallions page; it is only built when you press **Show raw data**, because a large ledger takes a moment to write out.
- On a wide screen the Settings pages use two columns so more fits without scrolling.

## Analytics sections

The **Analytics** tab is built from sections you can open and close: click a heading to open or close it, use the bar of names under the tiles to jump to one (it opens it), or **Open all** / **Close all**. The small overview sections (Herd profile, Suggestions, Goals, Breedings per month and the top lists) start open and the long tables start closed; the page remembers what you left open.

**Former horses are tucked away.** The **Stallions**, **Your mares** and **Colts & Fillies** tables list only horses that are still part of your program. Retired and sold horses, and ones that Horse Reality now shows as owned by someone else, are hidden from those tables, but their breedings, fees and foals still count in every total and tile. Under each table, a line says how many are hidden; tick **Show horses I no longer have** to list them again.

## The Settings tab

Everything you set up is on one tab, **⚙ Settings**, at the end of the tab bar. It is split into four groups, chosen from the row of names under the heading (the group you were on is remembered):

- **General:** **You** (your Horse Reality username, and whether retired stallions are deleted automatically), **Appearance** (the colour theme), **Backup** (export and restore, with the date of the last backup), **Sync between computers** and **Breeds in your ledger**, which lists every breed that has horses saved, with how many are yours and how many belong to other players; **Remove** next to a breed deletes the other players' horses of that breed (yours are never touched; they stay in Recently deleted for 30 days and are not saved again), which is how to clear out a breed you do not keep.
- **On Horse Reality:** the on / off switches for what the ledger adds to the horse pages, the ranch page and the Market, and what it saves and learns in the background, grouped by where they act; the herd-overuse warning; **Side menu shortcuts**; **Stars on pictures**; and the **presets** for the Update horse form.
- **Goals & buying:** **Highlight goals** (with goal sets and suggestions) and **Purchase criteria**.
- **Breeding:** **My notes**, **Breeder focus**, **Breeding partners** and **Preferred genetics**.

The side panel does not show Settings; its **Full view** button opens the ledger in a tab.

**Stars on pictures.** In Settings, *Stars on pictures* has three limits, each chosen from a list (or Off). A **gold star** appears in the top-left corner of a horse's picture when its conformation stats (the trait ratings, like the 2G 8A 2BA on its card) have nothing lower than the rating you choose: *Average* (no Below average trait), *Good*, *Good+* or *Very good*. A **teal star marked GP** appears when its genetic potential is at or above the *Genetic potential at least* limit, and a **violet star marked BT** when its Breed Total reaches *Breed Total at least*. Stars show on the cards and profile in the ledger and on the cards of your ranch page; hover one for the numbers. On your ranch page cards they show as small square badges: a gold star, **GP** and **BT**.

## Conformation stats and genetic potential on a profile

Each horse's profile has a **Conformation stats & genetic potential** box. On the left, each of the 12 conformation stats with its grade (Poor, Below average, Average, Good, Good+, Very good), the grade letter and the number range behind it (Poor 0–39, Below average 40–59, Average 60–69, Good 70–84 with Good+ the top at about 80–84, Very good 85–100). On the right, the ten genetic potential stats (Acceleration, Agility, Balance, Bascule, Pulling Power, Speed, Sprint, Stamina, Strength, Surefootedness) with their numbers, and their total. Both are read when you open the horse's Stats tab on Horse Reality; until then the box says so.

**Grade colours.** Grades run from the top down in colour: **Very good gold** (with a star), **Good+ green**, **Good light green**, **Average yellow**, **Below average orange**, **Poor red**. The same colours are used on the stat chips in the profile box and the Foal Calculator's trait comparison, in the stats line (`1VG 1G+ 2G 7A 1BA`), and on the Good+ and Very good pills on ranch cards.

**Totals in the horse page's Conformation header.** On a horse's page on Horse Reality, the **Conformation** header shows the totals of its trait ratings, such as `Conformation - 1VG 1G+ 2G 5A 3BA`, each total in its grade colour, with the genetic potential (like `580GP`) on the right when the ledger knows it. Good+ saved by the ledger is counted as G+ even where the page says Good. The ledger adds nothing if the header already shows totals.

## Presets for the Update horse form

On a horse's **Update horse** page on Horse Reality, the *Change name*, *Change tagline*, *Private notes* and *Public notes* fields each get a **Ledger preset** box. Pick a preset and the field is filled from its template, with each `{token}` replaced by what the ledger knows about that horse: for example `{tagline}` gives `1+G|9A|2BA|557|63|71.286`, `{high}-{low}|{health}` gives `71.29-64.42|GEGGG`, and `{ln}|{hidden}` gives the life number and hidden colour genes. Nothing is saved until you press the site's own Update button. Make, edit and remove presets in Settings → On Horse Reality → *Presets for the Update horse form*: each preset is one row (field, name, template, Remove) under a short note on the 25-character limit for names and taglines, and the tokens are listed below, grouped (the horse, scores and stats, earnings, colour and genes, predicates and icons), in a section you can open and close. Four starting presets are provided. The genes are available too: `{genes}` lists only the genes that show, each with its copy count as a small superscript (like E¹ A¹ nd1¹: the recessive e, a, g and nd2 are left out, but a recessive gene like Flaxen shows as f¹ or f²), `{allgenes}` lists every known allele (like E¹e¹ A¹a¹), and `{ext}` and `{agouti}` give just Extension or Agouti. The name presets include *Number + genes that show* (like 30747188|E¹ A¹ nd1¹) and *Number + tested colours* (like 30747188|Ee Aa gg nd1nd2). If you changed your presets before, press *Reset to defaults* in Settings to get them.

**Token legend, and HR Tools' tokens.** Under the presets, **Settings → On Horse Reality → Token legend** lists every token a template can use, in groups, each with what it gives for a horse you pick. Type a horse's name or life number (or pick from your own horses) next to *Values for*, **click a token to copy it**, or search the tokens by name or description. A blank value means the ledger does not know that for the horse yet. A number token takes **`_r1`, `_r2` or `_r3`** for that many decimals (`{hs_r1}` gives `68.4`). Many tokens are named the way **HR Tools** names them, so a template written for HR Tools mostly works here: `{hs}` `{ls}` `{rng}` and the `at_` versions for conformation scores (the latest shows, and all-time), `{chs}` `{cls}` for competition, `{at_bt}`, rating counts `{vg}` `{g+}` `{g}` `{allg}` `{a}` `{ba}`, the twelve conformation ratings (`{wal}` `{trt}` `{can}` `{gal}` `{pos}` `{hea}` `{nck}` `{bck}` `{sld}` `{flg}` `{hdq}` `{sck}`), the ten genetic potential stats (`{acc}` `{agi}` `{bal}` `{bas}` `{pul}` `{spd}` `{spr}` `{sta}` `{str}` `{sft}`), health letters (`{fer}` `{col}` `{hof}` `{bpr}` `{rsp}` `{lam}`), and `{sex_u}` `{sex_l}` `{sex_au}` `{sex_al}` `{coi}` `{bd}` `{ht_cm}` `{ht_hh}` `{tested_colours}`. A few differ: the ledger has no separate Very good minus or Poor count, `{at_chs}` and `{at_cls}` give the same as `{chs}` and `{cls}`, and when the latest shows are not known `{hs}` `{ls}` fall back to the all-time scores. HR Tools' tokens for a single discipline (like `{dr_est_hs}` or `{dr}`) and for colour groups are not available; like any unknown token they are left as written.

**Keep a real name: `{id}`.** `{ln}` always writes the life number. `{id}` writes the life number too, **unless the name field already holds a name without the life number in it**: then it keeps that name (the part before a `|`), so *RC's Igor ♔* becomes *RC's Igor ♔|✔* instead of being replaced by a number. The starting name presets use `{id}`. A preset you saved earlier keeps `{ln}`: change it to `{id}` in the presets panel, or press *Back to the starting presets*.

**Name and tagline limit.** Horse Reality takes at most **25 characters** in a horse's name and in its tagline (the notes fields have no limit). When a preset fills one of those fields and the result is longer, it is cut at 25 characters (or at the field's own limit), any dangling separator is dropped, and a note says how many characters were cut. Keep those presets short enough to fit; the presets panel in Settings repeats the limit.

**Icons for predicates and a clean pedigree.** Horse Reality has no official icons for predicates (the wiki lists them only as words: Star, Proven, Clinical Approved), so the ledger gives you tokens that print a small symbol instead. `{star}`, `{proven}` and `{clinical}` each give their symbol only when the horse has that predicate, `{preds}` joins a symbol for **every** predicate the horse has (like ★♔): Star, Proven and Clinical Approved have their own symbols, and any other predicate Horse Reality lists uses the *Any other predicate* symbol (◆ to start with). The starting Clinical Approved symbol is a check mark ✔ and the clean-pedigree symbol is ❀, so the two look different. A name is plain text on Horse Reality, so a symbol cannot be coloured there, one per predicate. `{predicates}` gives the words instead, all of them (like Star, Proven). `{clean}` gives the clean-pedigree symbol when you have a limit list and the horse carries none of those horses, and `{overused}` gives the overused symbol with the limit-list names and counts (like ❗Caesar×1). The new name preset *Number + predicate icons + clean pedigree* is `{ln}|{preds}{clean}` (like 27962860|✔❀). Change any symbol in Settings → *Presets for the Update horse form* → *Icons for names* (up to 4 characters each; *Back to the starting icons* undoes it). Presets you made earlier are kept: add the new one with *+ Add a preset*, or press *Back to the starting presets*.

## Show results summary

On a horse's Stats tab, under *Latest 25 show results*, the ledger draws a summary of **High**, **Low**, **Max Range** and **Gap** for All-time and Current Breed Total and conformation (only when HRToolkit is not already drawing it). Max Range is the highest score the horse can reach: its lowest score plus the full range for its breed (6.928 with 12 stats). Gap is how far its high is from that. The same table is in the profile's *Conformation stats & genetic potential* box.

## Good+ (G+) traits

The game's page only says **Good** for a trait whose hidden number is 70 to 84. HRToolkit's tag splits that band: the **+G** in `1+G|9A|2BA` (and `1+1G` for one Good+ and one Good) counts traits at **Good+**, which we take to be the top of Good, a hidden number of about **80 to 84** (a Good trait scores 70 to 79; Very good starts at 85). The spreadsheet's herd tracker uses the same split, with the middle of each band as its score: Average 64.5, Good- 74.5, Good 76.5, Good+ 82, Very good 92.5.

The ledger notes a horse's Good+ traits whenever its HRToolkit tag shows them (the tag is read from the ranch page, the horse's name line and show entry lists): a gold **G+ x1** tag in the horse's page header, a *Good+ traits* row on its card, a gold **G+ x1** pill on its ranch card, and `#gplus` finds them in a list filter. The *Conformation stats have nothing lower than* star can use *Good+*. Good+ counts as its own conformation stat everywhere stats are shown or compared: the stats line reads like `1G+ 1G 9A 1BA`, the Foal Calculator's parent comparison counts it above Good, the ranch sort *Conformation stats* ranks it between Good and Very good, and goals and stars can ask for it. The horse's Stats tab names each trait's rating, Good+ included (for example *Hindquarters: Good+*), and the ledger reads that: the G+ tag names the traits (*G+ x1 Hindquarters*), the Foal Calculator's trait comparison shows a Good+ chip above Good, and the conformation line in the horse's header counts it (*1G+ 9A 2BA*). Open a horse's Stats or Info page once to save its trait ratings.

## Card colours at a glance

The coloured ring around a horse's card (and the outline on a row or a horse's page) says where the horse stands. Rings can combine, so a card can show more than one colour at once.

![What each ring and mark around a horse's card means](images/10-card-colours.png)

| Ring or mark | What it means | More detail |
|---|---|---|
| **No outline** | The horse misses two or more of your highlight goals, or you have no goals set | [Highlight goals](#highlight-goals) |
| **Gold** outline | The horse meets **every** goal | [Highlight goals](#highlight-goals) |
| **Blue** outline | The horse misses **exactly one** goal box ("off by one") | [Highlight goals](#highlight-goals) |
| **Amber** outline and a **✔ Covered** ribbon | A covering was recorded in the last 7 days and has no result yet | [Foals, covered mares and breeding dates](#foals) |
| **Pink** outline and a **♥ In foal** ribbon | The mare is pregnant (her due date shows when known) | [Foals, covered mares and breeding dates](#foals) |
| **Red** ring and **⚠ below goals** on the ribbon | A mare that is covered or in foal clearly misses one of your goals (hover the ribbon to see which) | [Foals, covered mares and breeding dates](#foals) |
| A big faint **$** behind the card | The horse is marked **For Sale** | [Listing, retiring and selling a horse](#listing-retiring-and-selling-a-horse) |

**Combinations.** The goal outline (gold or blue) and the breeding ring (amber, pink or red) are separate, so they can appear together:

- **Red and blue:** an in-foal or covered mare that misses **exactly one** goal. The ring is red because she is below your goals, and the outline inside it is blue because only one goal box is missed. If she misses two or more, the ring is red with no blue.
- **Gold and pink** (or amber): an in-foal or covered mare that meets every goal.

Inside each card, the six small boxes at the top are the goals: **green** means the horse meets that goal, **red** that it does not, **grey** that there is no goal set or no data yet, and a **gold** box marks an exceptional score (more than 3 Excellent health ratings, or Excellent fertility). The colours on the market pages and the ranch page are explained in [Market board colours](#market-board-colours) and [Ranch page cards](#ranch-page-cards-keep-or-sell-and-the-best-stallion).

## Market board colours

On the market's **Explore** pages, a listing whose horse the ledger has already saved gets its row coloured, with a bar down the left edge in the same colour:

- **Gold:** the horse would lift your herd **and** fits all of your criteria.
- **Green fading to another colour:** the horse would lift your herd but misses some criteria. The row runs from green on the left to a colour on the right that shows how many criteria it meets: **red** for none, **orange** for about half, and getting closer to **gold** as it meets more. When the horse has **no conformation score yet** (its *Conf* badge shows a question mark), the green part is a **paler green**, so you can tell a horse that looks good on paper from one whose conformation is still unknown.
- **Red:** the horse would not lift your herd.

Each row also gets a line of small badges under the horse's name: **GP**, **Conf**, **BT** and **Traits** (green with a tick when it meets your purchase criteria for that sex, red with a cross when it does not, grey when it is not known or not asked), **$ ~price** (what horses of that Breed Total have gone for, from your sales and the market results below) and **Helps herd** / **May help herd** / **No herd lift**. Hover the row for the full card, the same details you see when you open the horse: name, breed and sex, GP, conformation and Breed Total, fertility, each criterion met or missed, how it compares with your own mares & fillies or colts & stallions of that breed, how the asking price compares with similar horses, and the overall colour verdict. A row with no colour is a horse the ledger does not know, or cannot compare yet (fewer than 3 of your horses of that breed are saved, or its scores are not known).

**Lifting the herd** is the "would it help my herd" check: the horse's genetic potential, top conformation and Breed Total against your own horses of the same breed and sex (mares & fillies, or colts & stallions, when at least three are saved), and whether it is strong in the traits your herd is weakest in. **Your criteria** are your purchase criteria for that breed (or your goals if you have not set any), the traits it must be Good or better in, and any unwanted gene it carries; a score the ledger does not know yet is not counted for or against it.

**Your offers.** A listing you have made an offer on gets a small circle next to its name: a green **$** while your offer is the highest, and a red **X** once you have been outbid. The ledger notes an offer when you press a **Bid** or **Offer** button on the listing's page (it reads the amount in the box; a Buyout button is ignored), and it also reads the listing page's own wording such as "outbid" or "you are the highest bidder". On the Explore pages it compares your offer with the listing's highest bid: higher than yours means X. These marks show whether or not the ledger knows the horse, and stay on when you turn the row colours off. Only offers made after this feature was installed are known; open the listing again to refresh its status.

**Lost and won bids from notifications.** When you open your notifications, the ledger looks for ones saying you lost or were outbid on an auction (red X) or won it (green $), matches them to the listing or horse they link to, and shows a message. It also keeps the highest bid it saw on a listing you bid on. Both feed the **sale price numbers**: a lost bid counts as a price the horse went for (at least the highest bid) and a won bid as what you paid, next to your own past sales, when Sell ideas and the market badges work out what a horse of a given Breed Total is worth. (The notification wording is matched loosely; if a notification is not picked up, open the listing page to refresh it.)

The market page doesn't give a horse's life number, so the ledger finds the horse in three ways: a listing you have opened before (the ledger remembers which horse it was), a life number written in the horse's name, or an exact name, breed and sex that only one saved horse has (a name followed by "/score" or "| tags" is matched on the part before it). Horses that are yours are not coloured. A checkbox at the bottom of the **My notes** panel turns the colours off.

## Side menu shortcuts

Your own links can sit in Horse Reality's side menu. In **Settings → Side menu shortcuts** add up to five: pick a page from **Add a page…** (Market, Studs & semen, My sales, Foal Calendar, Competitions, Bank and more) or press **Add my own link** and type a name (up to 24 letters) and the address of any page on horsereality.com. The arrows move a shortcut up or down and **Remove** deletes it. Until you change the list the group shows three starter links (Market, Studs & semen and My sales), so you can see it straight away; edit or remove them in the same place. A **Shortcuts** group then appears above **My Estate** in the side menu (and the phone menu) on Horse Reality; reload the page after changing the list. Links to any other site are ignored, and a shortcut needs both a name and a valid address to show.

## Market end times in your time zone

Horse Reality only counts a market listing down (for example *0d 03:12:40*). On the Market pages the ledger adds the clock time the listing ends in your own time zone next to each countdown, in blue: *ends today 4:30 PM*, *ends tomorrow 9:10 AM* or *ends Sat, 12 Dec 9:10 AM* (hover it for the full date). A listing's own page, which says *This trade will expire in … from now*, gets the same line. The end time is worked out from the countdown when you open the page and kept, so it does not drift; if the listing's countdown later jumps by more than a minute (it was extended), it is worked out again. Turn it off with **Show when each market listing ends, in my own time zone** in **Settings → On Horse Reality → Market**.

## Warning before entering unprepared horses

On a conformation show's entry page the ledger looks at every horse in the list. A horse that **needs caretaking** or has **no show halter** on gets a small amber badge in its row (*⚠ needs caretaking*, *⚠ no halter*), because it may get a worse result in the show. When you press **Enter for … each**, the ledger first lists the ticked horses that are not ready and asks whether to go on; **Enter ALL** checks every horse in the list instead. Choose **Go back** (or press Esc) to fix them first, or **Enter anyway** to carry on as normal. Nothing is entered until you choose. Turn it off with **Warn me before I enter horses that need caretaking or have no halter on** in **Settings → On Horse Reality → Conformation shows**.

## Type to search in long drop-downs

Horse Reality's horse and breed pickers are plain lists that can run to hundreds of horses. On the **Breed page** (the mare list), the **Fitting Room**, **Foal Pastures**, the **Market** and **Laboratory** forms, and the task pickers, a list of **8 or more** entries gets a box you can type in. Click it and the whole list opens; type to narrow it (every word you type must appear in the name, the life number or the label, so *dah 30* finds *Dahlia 30…*). Use the **arrow keys** and **Enter**, or click, to choose; **Esc** puts your old choice back, and the top *none / select* row clears it. On the Breed page the mares keep the ledger's labels (*IN FOAL*, *COVERED*, *BELOW GOALS*) and colours, so you still see them while you search. The site's own list stays on the page, hidden, and gets the same choice, so everything works as before. Shorter lists are left alone. If you also run HR Toolkit, whichever starts first takes the list and the other leaves it alone. Turn it off with **Let me type to search in those lists** in **Settings → On Horse Reality → Drop-down lists**.

## Your own backgrounds

**Settings → On Horse Reality → Backgrounds** lets you put pictures of your own behind Horse Reality, kept in a **gallery** of thumbnails.

- **The switches.** **Behind every Horse Reality page** replaces the site's scenery with your picture, fixed in place so it does not scroll; set a **Blur** (0 to 50 pixels) to soften it so the page stays easy to read, and leave **Leave players' own profile backgrounds alone** on (the default) so a player's profile page keeps the look they set up. **Behind the horse on its page** replaces the game's standard backdrop on a horse's picture; a background the horse has equipped is never replaced, and other pages are not touched.
- **The gallery.** Paste the link of a picture into the box, give it a name if you like (otherwise it is named after the file) and press **Add to gallery**. Each picture is a card with its thumbnail (click it to open the picture), a name you can edit, and three buttons: **Page** and **Horse** put it behind the pages and / or the horses (lit when on), **Remove** takes it out. Where more than one picture is switched on for a place, **one is picked at random each time a page loads**. The gallery holds up to 30 pictures and up to 10 can be on for each place. With more than three pictures, buttons above the grid show **All**, **On pages**, **Behind horses** or **Not used**, and a box searches the names. A picture that cannot be loaded shows *Cannot load this picture*.
- **Links.** Use direct links to pictures (ending in .jpg, .png or .gif), starting with https:// and without spaces or brackets. Horse Reality only lets its pages show pictures from some sites, so keep yours on imgur.com, giphy.com or tinymce.com; a picture that shows in the gallery can still be blocked on Horse Reality's own pages, in which case it is simply not used. A picture is only used once it has loaded, so a blocked or broken link never leaves the page blank.
- **HR Tools.** If HR Tools' own page background is also on, the ledger leaves the page alone, so use one or the other. The ledger has no library of ready-made backgrounds; the gallery is for your own.
- Reload a Horse Reality page after changing any of this. Older lists of addresses you had entered become your first gallery automatically.

## Sync between computers

To keep the ledger the same on more than one computer or browser, with no account, open **Settings → General → Sync between computers**, click **Choose sync folder** and pick a folder that **Google Drive, OneDrive or Dropbox already syncs** on your computer. The ledger saves a file there, **hr-ledger-sync.json**, which is your ledger without the pictures, and on every computer you do the same with the same folder. It needs the ledger open in a **browser tab** of desktop Chrome or Edge (not the side panel, not a phone).

- **What happens when it syncs:** the ledger reads the file, merges it with what this browser has, keeps the result here and writes it back. Horses, stallions and breeding records are matched by **life number or name** (and the mare and date for a breeding), not by the hidden ids each browser makes up, so the same stallion on two computers is one stallion. If you change one thing on one computer and something else on the other, both changes are kept. A horse deleted on one computer is deleted on the other. Where both changed the same horse's details, the newer capture wins; your own *recently deleted* lists are combined.
- **Edits that clash:** if both computers changed the same field of a stallion, a breeding or a setting, this browser's version is kept and the clash is listed under the buttons, with **Use the file's** to take the other computer's value instead.
- **Safety:** before the file is changed, the old copy is kept next to it as **hr-ledger-sync.previous.json**. If the file would remove a large share of your records (it was replaced or emptied), nothing is changed and you are asked whether to **keep everything here and add what the file has**. A file that is not a ledger sync file is left alone.
- **When it syncs:** when you click **Sync now**, a few seconds after the ledger page opens, when you come back to the tab after a while, and about 45 seconds after you change something. The switch **Sync automatically while this page is open** turns the automatic part off. After the browser restarts it may ask for permission to use the folder again; **Sync now** asks it.
- **Pictures are not synced.** Each computer loads its own pictures as you browse; a horse that arrives from the file shows without one until then. Your pictures stay in your backup files (**Export backup** still holds everything).
- **Stop or change:** **Stop syncing** forgets the folder (the file stays where it is); **Change folder** starts from the new folder as if it were the first time.

The file is yours: the extension never uploads anything. If the folder is a Google Drive, OneDrive or Dropbox folder, that service stores it under its own terms.

## Stud book

The **Stud book** tab turns the stallions you have at stud into a list you can share, like the stud listings in HRToolkit, but with no account and nothing uploaded. It lists the stallions you own that have a life number; retired, sold and deceased ones are left out.

- **Your estate:** your **Discord** name, a few lines **About your estate**, and **Default terms for guests** (up to 200 characters, for stallions you take guests for). Your Horse Reality username (Settings) is used as the name of the list.
- **Listed:** tick **Listed** on each stallion you want in the list. Each card shows his **public stud fee** and a line of scores and colours taken from what the ledger has already read from his page. A stallion with only a private fee, no fee saved, or a fee that was last read more than 30 days ago gets a red note, because a stud book is for public studs and the fees you share should be current; open his page on Horse Reality and it is refreshed.
- **Open to guests:** tick it to add the stallion's own terms (or leave the box empty and your default terms are used). The Horse Reality name of a stallion written with presets (`Name|tags`) is shown as just the name.
- **Stat line:** the line of scores under each name comes from a template you can change, using the same tokens as the legend in Settings (for example `GP {gp} | BT {at_bt_r1} | Top conformation {at_hs_r3} | Colours {tested_colours}`). Parts are split at `|`, and a part with nothing to show for a stallion is simply left out. **Use the standard line** puts the original back.
- **Share it:** under each listed stallion the tab shows his **picture above his name**, with his post text beneath. For **Discord**, where a picture cannot travel inside text, post each stallion in two steps: **Copy picture**, paste it into your message, then **Copy text** and paste that under it (**Save picture** keeps the picture as a file instead). **Copy the whole list** copies every stallion's text with Discord's bold markers in one go, for the forum or a single message. **Save as web page** downloads a single page with each picture built in above the stallion's name (scaled down so the file stays small; no scripts, follows light or dark). A stallion whose picture has not been saved yet says so; open his page on Horse Reality and it is saved. Fees and scores are as last read from each stallion's page.

Your listing choices and estate details are part of the ledger, so backups and **Sync between computers** carry them. HRToolkit's public stud book website, Google sign-in and 30-day expiry are not part of this: the list only goes where you paste or send it.

## Preferred genetics

To give more weight to keeping certain genes in your herd, and to mark genes you do not want, open the **My notes** panel (under Highlight goals) and choose a level for each gene under **Preferred genetics**: **No preference**, **Prefer**, **Keep** or **Avoid**. The genes offered are the colour genes the ledger knows (Cream, Dun, Grey, Leopard complex, PATN1, Splashed white, W20, Sooty, Flaxen, Silver, Champagne, Roan, Tobiano, Sabino); Extension and Agouti are base colours and are left out.

**Set by breed:** the **Set for** drop-down at the top of the section chooses which breed the choices apply to. **All breeds** applies everywhere; picking a breed shows that breed's own choices, where **Same as all breeds** uses your all-breeds choice for that gene and **No preference** switches it off for that breed. A horse is judged by the choices for its own breed.

- **A horse with the gene** (one copy is enough, from Horse Reality's test or from genes you entered under Extra genes) is marked on its card and page: a green **✦** for Prefer or Keep, a red **✖** for Avoid. Untested counts as not there.
- **Genetics panel:** every horse's page has a **Genetics** panel listing the genes the ledger knows for it as chips (for example "Leopard complex LP/lp"), with preferred genes in green and unwanted ones in red, and the panel's border and a line at the top say when the horse carries one. Each chip shows the alleles with how many copies the horse has as a small superscript: E² for two big E, E¹ e¹ for one of each, e² for two recessive, f¹ or f² when Flaxen is there, and for Agouti and Extension whichever alleles it has (A+, A, At, a). Hover a chip to see which allele is dominant and which is recessive.
- **Sell ideas:** with **Prefer**, the horse is less likely to be suggested for sale. With **Keep**, it is never suggested for sale and is listed under "Kept off the list because of their record". With **Avoid**, it is more likely to be suggested, with the reason "Carries X, a gene you don't want".
- **Breeding suggestions, the Foal Calculator's suggested partners and the pairing ideas on Analytics:** a pairing that could give a foal a preferred gene ranks higher (Keep more than Prefer), and one that could give an unwanted gene ranks lower. The reason says the chance (for example "Foal has a 50% chance of Leopard complex").
- **Foal Calculator:** a **Your preferred and unwanted genes** card shows the chance, for the pair you picked, that the foal has each one.

## Reserving a horse or a breeding

On a horse's page in the dashboard, the **Reserved** box holds two names: the player **this horse is reserved for**, and the player **a breeding is reserved for**. Your breeding partners are suggested as you type, and any user name can be entered. Clear a box and press **Save** to end a reservation.

- The horse is labelled on its dashboard card and its ranch page card, and `#reserved` finds it in a list filter.
- The box shows a name to use on Horse Reality, such as `123|Res Bob` or `123|BR Amy`, cut to 25 characters. The name presets **Number + reserved for** and **Number + breeding reserved for** do the same; if you have edited your preset list, add them yourself with the `{reserved}` and `{brood}` tokens.
- A reserved horse is left out of Sell ideas.
- Only you see a reservation, unless you put it in the horse's name.

## Notes the suggestions use

There are two kinds of notes, and the ledger **reads them for plain phrases**. It does not guess: whatever it recognised is listed back to you, so you can see what it will do.

**Overall notes** (the **My notes** panel under Highlight goals):

- `max stud fee 500000` (or "fees under 500k") leaves out other players' stallions that cost more.
- `avoid inbreeding` makes the inbreeding limit stricter (under 3.1% instead of 12.5%).
- `fertility matters` gives a stallion's fertility extra weight.
- `keep all mares` (or stallions, fillies, colts) means Sell ideas never lists them.

**Notes on a horse** (the **Notes** box on its page, with the phrases it understood shown as tags):

- `keep`, `don't sell`, `never sell` or `foundation`: never suggested for sale.
- `sell` or `for sale soon`: suggested for sale, with "Your note says to sell" as a reason.
- `don't breed`: left out of breeding suggestions (a mare with this note gets none).
- `reserved for <player>`: labelled **Reserved for** that player on the horse's cards, and left out of Sell ideas.
- `brood for <player>` (or `breeding reserved for <player>`): labelled **Breeding reserved** for that player. The **Reserved** box on the horse's page does the same, and what you type there comes before the notes.
- `pair with <name>`: that partner is ranked higher, with your note as a reason.
- `avoid <name>` or `don't breed to <name>`: never suggested together.

These apply to Breeding suggestions, the Foal Calculator's suggested partners, the pairing ideas on Analytics and Sell ideas. The Breeding suggestions page shows a "From your notes" line and how many stallions your notes left out. Names are matched loosely (part of a name is enough). Notes are saved when you click away from the box.

## Goal suggestions

Besides conformation and Breed Total, you can set a **minimum Genetic Potential**; it has its own box on every horse. Under the goal boxes, **Goal suggestions** looks at the horses you own (3 and older) and your recent foals and tells you when to change a goal and to what: it suggests a starting value if a goal isn't set, a higher one when 60% or more of your herd already meets it (the level the top third of your herd starts at), or a reachable one when nobody meets it. Click **Apply** to use a suggestion. It also reminds you to review your goals every three months or after three or more new foals.

## Breeding calendar, money and more

- **Mares** starts with **Foals due** (soonest first) and **Mares ready to breed** (longest open first).
- The toolbar icon badge counts coverings to review plus foals due within a week.
- **Analytics** adds **Money (HRC)**, **Stud fee changes**, **Compare two horses** and **Export to a spreadsheet** (herd, breedings or sales as CSV).
- Every horse page has a **Notes** box (the filter box searches it) and a **Copy sales ad** button.
- **Goal sets** (in Highlight goals) save named sets of goals, such as one per breed, to swap in with one click.
- **Recently deleted** (Other Horses tab) keeps removed horses, stallions and breeding records for 30 days with a **Restore** button.

## Times, ages and the game's rules

The ledger follows the rules on the Horse Reality wiki:

- **Show results:** opening a show's Results page saves the scores of your horses (see Show results below).
- **Time of breeding:** when you click Breed, the time is saved with the date and shown under the date in the ledger (and in the CSV export).
- **Due date window:** a pregnancy lasts 13.5 to 17 days, so for a mare in foal whose due date the site hasn't shown, Foals due gives an estimated window counted from the covering.
- **Ageing:** a game month is 32 real hours. The age read off a horse's page is moved forward by the time since you last saw it, so a horse that turns 3 shows up as an adult without you opening its page. If Horse Reality's data includes the exact time of birth it is used to land on the right hour, and a foal's official time of birth is saved and shown under its date born.
- **Coverings to review:** Horse Reality announces a failed covering on day 2 and a miscarriage on day 4 (only to the mare's owner), and from day 5 the mare's page says "Due on ..." if she is in foal, so a covering still marked Pending five full days after breeding is listed for review (the days are counted on Horse Reality's clock, not your computer's). It is only marked Failed automatically when her page, saved on day 5 or later, shows no pregnancy, or when 17 days (the longest pregnancy; birth comes 13.5 to 17 days after breeding) have passed with no foal. Covering rows show the day and the expected birth window, and foals show their age: nursing until 6 months, then weaned, and breeding age from 3 years. A mare carries one foal at a time, so once she is in foal (or has a foal) her older Pending coverings by other stallions or on earlier days are marked Failed and leave the list, both when her page is read and when the ledger opens.
- **Label ranges:** hover a conformation or health label to see the hidden number range it stands for (for example Good conformation is 70 to 84).
- **Clinical Approved:** a stallion's Health & Fertility panel says whether he can qualify for the predicate (all five health stats and fertility 75 or more, checked at 7).

## Breed picker on every page and best disciplines

If you breed more than one breed, the **Breed** picker under the tabs on every page limits the whole ledger to one breed: the lists, the Active stallions / mares / colts / fillies counts, Analytics, the calendar, sell ideas and goal suggestions, and the Foal Calculator and Compare lists. Choose **All breeds** to go back. Your choice is remembered.

Every horse page also has **Best disciplines from conformation**, which scores the seven disciplines from the conformation traits each one uses (from the wiki). The game also counts genetic potential stats, training, fitness and tack, which the ledger cannot see, so it is a guide only.

## Show results

When you open a conformation show's **Results** page on Horse Reality (the page with the Foals / Mares / Stallions / Geldings tables), the ledger reads every score on it:

- A horse that is yours, or already in the ledger, gets its **top conformation score** raised if the score is higher. The new best is shown as "seen <date>" with the show's name, and Breed Total, the goal boxes and the best-disciplines panel follow from it. A lower score never replaces a higher one.
- Each horse's page then has a **Show results saved from results pages** panel with the latest shows, the rank, the score and the premium, and a count towards the **Star predicate** (three scores of 80 or more). Only shows whose results page you have opened are counted.
- A small message in the corner says how many scores were saved. Opening the same results page again changes nothing unless a score changed.
- **Blue and gold lines.** On a conformation show's results page, the line of one of **your** horses turns **blue** when its score matches or beats the highest score the ledger has recorded for it, and **gold** when it matches or is under the lowest, with a small note under its name (*Highest recorded score: 73.4*). Recorded scores are its saved show results, scores you typed in, its saved best and lowest, and the top score in its tagline on that line. A score in between, or a horse with only one score, is not coloured. The same colours are used on a **competition's results page**, where a horse is judged against the highest and lowest score recorded for it in that **same discipline** (a Dressage score is compared with its other Dressage scores). On one of **your** horse's own **Stats tab**, the same colours appear on the lines of the *Latest 25 competition results* block: each line is compared with the highest and lowest score the ledger has recorded for that horse in the same discipline: blue with a ▲ when it matches the highest, gold with a ▼ when it matches the lowest. A discipline with only one score is not coloured.

You can enter a show and open the results as soon as it has finished; there is no need to visit each horse's stats page. (The stats page's "Latest 25 show results" list is still read as well.)

## Removing a horse

Every horse page (stallion, mare, or any other horse) has a **Remove from ledger** button. After you confirm, it deletes everything saved about that horse: its page data and tags, its stallion record with the breedings under him, the breedings where she is the mare, and any foal row for it. The ledger then stops saving that horse when you visit its page. To undo it, open **Other Horses → Removed horses** and click **Allow again**; the horse is saved again the next time you open its page. Export a backup first if you are unsure, because a removal cannot be undone.

## Other Horses

When you open a horse on Horse Reality that **isn't yours**, a small box appears in the bottom-right corner asking whether to add it to your ledger (this needs your username set in Settings, so the extension can tell your horses from other people's).

- **Add to ledger** puts the horse on the **Other Horses** tab. It stays out of My Herd, Mares and the Stallions tab, so your own numbers aren't affected.
- **No thanks** remembers your answer, and the box won't ask about that horse again.

The Other Horses tab shows each added horse with its picture, breed, sex and owner. To see only one breed, pick it in the **Breed** menu above the list (it also works together with the filter box and the clean / predicate / gene filters); the heading then shows how many horses are shown, e.g. *3 of 18 shown · Friesian*. Click a name to open its passport, or search for it in the box at the top of any tab (added horses are tagged "Other Horses" in the results). **Remove** takes a horse off the tab but keeps it searchable; the box may appear again the next time you open its page.

## Analytics

The **Analytics** tab turns what the ledger has saved into numbers and advice. It never contacts Horse Reality; it only reads your own records.

- **Overview:** breedings logged, success rate, foals born, pending coverings, stud fees earned and the average foal score.
- **Suggestions:** coverings waiting for a result, stallions with a high failure rate (40% or more once at least 5 have resolved), stallions with no breedings in 45+ days, mares that are not in foal and haven't been bred in 30+ days, horses missing data, and horses that miss your goals by only one box.
- **Pairing ideas:** your free mares crossed with your active stallions, keeping only pairs with an estimated inbreeding under 6.25%. They are ranked by the foal's estimated Breed Total (from both parents' average genetic potential and average top conformation score), nudged up when one parent is strong where the other is Below average ("Covers") and down when both are Below average in the same trait ("Watch") and for inbreeding. A pair where a parent has no show score yet uses the other parent's score only.
- **Herd profile:** a picture of a whole group of horses, built only from numbers already saved in the ledger (a horse missing a number is left out of that figure, and every figure says how many horses it is based on). At the top, choose **Horses** (yours, other players' horses saved here, or both), **Breed** and **Sex** (all, stallions and colts, or mares and fillies); everything below follows those three choices, and the tiles show how many horses, stallions, mares, adults (3 and over) and young stock are in the group. The sections under it, each opened and closed like the others, are:
  - **Conformation scores:** median and best highest score, how many horses have a score, how many are fully ranged, the typical points left to climb, a bar chart of highest scores in steps of 2, and the five best horses.
  - **Trait grades:** for each trait, how many horses are Very good, Good+, Good, Average, Below average or Poor, sorted from strongest to weakest, with the strongest and weakest named.
  - **Genetic potential and Breed Total:** median and best of each, and the average of each genetic potential stat.
  - **Health tests:** how many horses are fully tested and the spread of ratings for each health test.
  - **Tested colour genes:** for each gene, how many horses are tested, carry one copy and carry two, with a tick box to hide genes none of the group carry.
  - **Inbreeding (COI):** median and highest, how many are at 0%, and the most and least inbred horses.
  - **Discipline affinity:** the average fit for each discipline and how many horses it is the best for.
- **Breedings per month:** the last 12 months as a bar chart.
- **Top Breed Total, top conformation and goals:** your best horses and how many meet your highlight goals.
- **Stallion and mare tables:** breedings, success rate, failures, foals, foal scores, fees earned and when each was last bred. These list horses aged 3 and over only.
- **Colts and Fillies:** horses under 3 are listed on two tabs of their own, a young stallion on **Colts** and a young mare on **Fillies**, with age, genetic potential, top conformation and Breed Total.

Click any column heading in the stallion, mare or Colts & Fillies tables to sort by it; click it again to reverse the order (a small arrow shows the direction). Empty values always sort to the bottom. Foal scores are out of 100 (the highest a foal can score). Success rate counts every covering with a known result (pending ones are left out) and counts a covering that produced a foal once.

## Mares that out-produce themselves

The ledger compares each mare's foals with the mare herself: every foal's score against her own top conformation score. A mare with **at least two scored foals that average higher than she scored, with half or more beating her**, is marked **★ Out-produces herself** on her card and her page, and is listed in a card on the Analytics tab.

On a mare's page, **Her foals compared with her** shows each foal, its sire, its score and the difference from her, then **What to look for in a stallion**:

- the cross that has worked best so far, and sires whose foals scored below her;
- the traits to look for (Good or better) where she is weak or her foals came out weaker than she is, and the traits her foals usually improve on;
- the genetic potential to keep to or beat, and a note on fertility if she has had several failed coverings;
- up to three **stallions in the ledger that fit** (available, same breed, not ruled out by your notes), with the traits each is good in and a Foal Calculator button.

A stallion gets the same kind of record from his foals against their dams (at least three scored foals). Scores come from the Foals tab and the foals' own pages, so open those to fill it in.

**This feeds Sell ideas:** an improver mare, her daughters, and a stallion whose foals beat their dams are kept off the sell list (listed under "Kept off the list because of their record"). A mare or stallion whose scored foals average well below herself or their dams gets a reason to sell. For horses that are for sale, the suggested price gets +10% for an improver mare or such a stallion and +5% for a daughter of an improver mare.

## Sell ideas

Suggestions are grouped by sex: mares and fillies are compared with each other, and stallions and colts with each other, for the herd median, the bottom quarter and the goal suggestions. With separate goals switched on, each group is judged against its own goals.

The **Sell ideas** card on the Analytics tab suggests which of your horses to sell and what to ask. Use its form to choose what to look at (mares, stallions, colts and fillies), how to pick (horses missing your highlight goals, or the weakest in your herd) and how to price (quick sale 15% under, fair, or top dollar 15% over). Each suggestion lists the reasons (missed goals, Breed Total below your herd median, never bred, a stallion that fails a lot) and a suggested price with a range. It never suggests a horse that meets all your goals, a Companion, or a mare that is covered or in foal. Prices come from the price per Breed Total point of your most similar past sales, and never go below what you paid; with no sales yet it starts from what you paid. Horses already marked For Sale get a price check too. These are estimates, so check the market before listing.

## Breeding suggestions

Open a mare's page (Mares, or any mare's profile) and click **Breeding suggestions →** to see the 10 best stallions for her, each with the reasons: the foal's estimated Breed Total (from both parents' genetic potential and top conformation), inbreeding, conformation traits where he covers her weak ones (or where you are both weak), his fertility, what he costs (stud fee, transport and semen vial when known), and whether they have been bred together before.

**Hide relatives.** The **Hide relatives of the horse** menu above the suggestions (and above the Foal Calculator's suggested partners; it is one setting for both) leaves out partners that are related to the horse you picked, judged from the saved pedigrees three generations back: **Parents, children and siblings**; **+ aunts, uncles and first cousins**; or **Any shared ancestor (3 generations)**. **Off** (the default) hides nobody. The page says how many were hidden. Partners more than 12.5% inbred to her are still always left out.

Each suggested stallion is a collapsed row showing its rank, name, tags, estimated foal Breed Total and a Foal Calculator button; click a row (or its arrow) to open the reasons. **Expand all** and **Close all** buttons sit at the top and the bottom of the list.

**Only horses saved in the ledger are considered**: stallions whose pages you have opened on Horse Reality (age 3 and over, not sold or retired, with a genetic potential saved). Open more stallions' pages and they join the list. A mare under 3 gets no suggestions, and a covered or in-foal mare shows a note that the list is for her next breeding.

**Only stallions you can actually use are suggested:** yours that are active, and any stallion with semen vials or an active public or private stud fee saved from his page or Breed page. Retired, sold and deceased stallions, and other players' stallions the ledger has no stud details for, are left out (the page says how many). Suggestions are also limited to the mare's own breed, because Horse Reality has no crossbreeding.

**Stud fees.** The ledger saves what a stallion costs from two places. His own page lists his *Public Stud Service* and *Private Stud Service* (and any semen vial) with the price in HRC, Delta Points, Foundation and Wildlife tickets. His **Breed** page states the transport fee and the cheapest price per currency. Both are saved on the stallion and shown as his cost in the suggestions. When you click **Breed** on a stallion that isn't yours, the covering is recorded straight away with the price option you ticked and the transport fee; when the bank row for it appears, the amount you really paid replaces it. The last fee you paid him is the fallback when nothing has been saved from his pages.

**Your own stallions.** Your stallions' fees come from the **My Studs** page in the Horse Reality market office (v2.horsereality.com/market/office/my-studs). Open it and the ledger reads your **public** offers (every currency with a price); flip its **Private** switch on and it reads your **private** offers too. Each stallion listed there is yours, so he is added to your Stallions tab if he wasn't, and his **Public** and **Private** fee fields are filled in (when a stallion has several offers, the lowest price per currency is kept). His card always shows both fees (plus a semen vial price when there is one), and his page has a **Stud fees** panel with the date it was read and a **fee history** of every change. You can still edit the fees by hand; they are replaced the next time you open that page.

**Other players' stallions.** A stallion you added to **Other Horses** shows what he costs right on his row (public and private stud, semen vial, the transport fee, who offers him, and the last fee you paid him), and his profile page has a **Stud fees** panel with the same details and the date they were read. They are saved whenever you open his page or his Breed page on Horse Reality.

## Foal Calculator

**Suggestions for a horse you pick.** Pick a mare or a stallion and a panel proposes partners from the horses the ledger has saved. The panels start **collapsed** with a one-line count ("4 would give a better foal, of 41 considered"). Opened, they list only the partners whose expected foal would be **better than the horse you picked**, judged on the foal's conformation score, genetic potential and conformation stats (the numbers in brackets say by how much), split into your horses and other players'. Tick **Also show partners whose foal would only match or fall short** to see the rest.

**How the page is laid out.** Pick a mare and a stallion and the answer appears right under them: shared ancestors and inbreeding, what he **helps** with, what he **risks**, traits weak in both, and the difference in genetic potential. Below it, four buttons hold the detail: **Summary** (both parents, their scores, disciplines and health), **Traits**, **Colour** and **Pedigree** (which includes Horses to limit). The partner lists, the breeding plan and suggestions come underneath, with finished plan items folded under **Finished**. The **?** beside Breed explains the page.

**Ranked lists.** Two lists show every horse best fit first for the horse you picked on the other side (the mare list is ordered for the stallion, the stallion list for the mare). In the stallion list the ones you can book are highlighted: **breeding partner** (green), **private offer to you** with the fee (gold) and **stud fee** or semen price (green); yours show as *Yours*. A stallion that has no fee for you and is not yours or a partner's cannot be booked, so he is dimmed and listed last. Horses under 3 and mares that are covered or in foal come after the ranked ones. A horse you have listed for sale is tagged **FOR SALE** in the lists, the drop-down and the suggestions, and a yellow warning appears under the pickers when the mare or stallion you picked is for sale, so you don't breed it by accident. A horse marked **Retired** (or deceased) is left out of the pickers and suggestions, except a retired stallion that still has semen vials available, which stays and is tagged *Retired — semen vials only*. Fees are as last seen on the Studs & Semen market or the stallion's page. **Use** puts a horse in the picker; the picker's own drop-down is in the same order, with the fee and fit in its labels.

**Breeding planner controls.** Above each ranked list (once you have picked the horse on the other side) is a bar, like HRToolkit's Breeding Planner, to change how the partners are ordered and which ones are shown. Your choices are remembered.

- **Rank by:** *Best overall* (the ledger's own ranking, the default), or the foal's expected **conformation**, **genetic potential**, **Breed Total**, **health**, **fit for a discipline** (Dressage, Driving, Endurance, Eventing, Flat Racing, Show Jumping, Western Reining), or the **chance of the colour genes you chose**. Each row then shows that number. A partner with no number for it goes last.
- **Hide relatives:** hides partners related to the horse you picked within 1, 2 or 3 generations (1 = a parent, child or sibling through a shared parent, 2 adds grandparents and their descendants, 3 is everything in the saved three-generation pedigree). The bar says how many were hidden.
- **Only show improvements:** keeps the partners whose expected foal beats the horse you picked on the thing you rank by (the bar says what number it has to beat). With *Best overall* it keeps the pairs the ledger calls a better foal; with colour it keeps the partners that give any chance of the genes.
- **Hide covered / in foal:** hides mares that are already covered or in foal (on by default).
- **Colour genes you want:** pick one or more gene copies (for example *Leopard complex — LP*); the list switches to ranking by the chance the foal gets all of them (a partner not tested for a gene it needs goes last).

Foal numbers here are the average of the two parents' saved numbers. Below the trait comparison, a card **Expected foal: disciplines and health** shows the same numbers for the pair you picked: the foal's conformation, genetic potential, Breed Total and health, how well it would suit each discipline, and the expected result of each of the five health tests.

There is a **Breed** picker (all 34 breeds in Horse Reality, from the wiki) above the selectors. Horse Reality has no crossbreeding, so once you choose a breed, or pick one parent, the other list shows only horses of that breed; the Compare card on Analytics works the same way, and the suggested partners and breeding suggestions only offer the same breed. Horses with no breed saved are never hidden.

A **Filter** button above each selector opens check boxes (All, 3+, Under 3, My horses, Other horses, Suggestions) that narrow the horses it offers, one set for mares and one for stallions. **Suggestions** keeps only the horses suggested for the parent picked on the other side. Under the selectors the calculator suggests partners for the mare and/or stallion you picked, split into your horses and other players' horses, saying whether the foal might fit your minimum Breed Total and conformation goals. Click **Use** to pick one. Only horses saved in the ledger are considered.

In the **Mare** list, a mare who is already covered or in foal says so next to her name (✔ COVERED by … / ♥ IN FOAL, in colour), and picking her shows a notice under the pickers saying who she is covered by or due to, and whether the stallion you are comparing is the pairing she already has.

Pick a **mare** and a **stallion** from any horses whose pages you've visited (the lists are grouped into 3 and older, then under 3, with your own horses first in each group) and the **Foal Calculator** shows the average of their genetic potential and checks both pedigrees for shared ancestors up to eight generations behind each parent, as far as the ledger has saved them. If any turn up, it lists them with how far back they sit on each side and gives an *estimated* inbreeding percentage (an estimate that ignores the ancestors' own inbreeding, so Horse Reality's figure can be higher). A line under the answer says how much to trust it: when both pedigrees go back to Foundation horses within those eight generations, the whole pedigree was considered; when some lines are longer, the older horses are not counted; and without the full pedigree the ledger can't say for sure.

Once both parents are chosen, each is shown as a card with its picture, breed, genetic potential and tested colours. A **Parent stats** table then compares genetic potential, conformation grades, best conformation show score, inbreeding (COI), height, age, breed, location and training, and a **Conformation traits** table compares each of the 12 traits (Walk, Trot, Canter, Gallop, Posture, Head, Neck, Back, Shoulders, Frontlegs, Hindquarters, Socks) as Good / Average / Below average. Rows where the parents differ are highlighted with ≠, and ▲ marks the stronger parent. Trait ratings are read from each horse's own page the first time you open it on Horse Reality. A **Foal pedigree** tree follows (sire on top, dam below, going back as far as the cached pedigrees reach). Any ancestor that appears on both sides is outlined in red.

The check only knows what has been cached. If some ancestors haven't been visited it says **Pedigree incomplete** and lists them — open those horses' pages on Horse Reality to fill the gaps, rather than treating a missing result as "not inbred". 

### Where the stallion can help the mare

Under the trait table, **Where (stallion) can help (mare)** compares the two horses trait by trait. **He helps here** lists the traits where his rating is higher than hers, and marks the ones that **cover a weak trait** (she is Below average or Average, he is Good or better). **Both weak** lists traits where neither parent is above Average, so the foal is likely to be weak there too, and **He could pull these down** lists the traits where she is stronger. Below that, **Overall** shows genetic potential, best conformation show score and the conformation stats for each parent with how far he is ahead of (or behind) her, and **Disciplines** shows where he lifts or lowers her fit for each discipline (from conformation alone). A foal can get either parent's rating for a trait, so a trait where he is stronger gives her foals a chance at the better rating. Trait ratings come from each horse's own page, so open both once.

### Horses to limit

**Horses to limit** is a list of horses you want to keep down in the stallion you breed a mare to. Type a **life number** (or paste the horse's Horse Reality link) and a **reference name** of your own, then **Add to the list**; adding a number that is already on the list changes its reference name. The list is saved with your settings, and it shows even before you pick a mare and a stallion. Once both are picked, each horse on the list is checked against the mare's and the stallion's **whole pedigree** (see below), and the result is shown in colour: red when it is in the stallion's pedigree (using him adds that horse to the foal; stronger wording when it is on both sides, which makes the foal inbred to it), amber when only the mare already has it, green when it is in neither. Each hit says which generation it is and the line it came down, for example *grandparent (sire's sire)*. In the **Stallions** ranking, a stallion that has a horse from the list in his pedigree is tagged **carries (reference name)**. The list holds up to 60 horses; **Remove** takes one off.

### Limit-list pills on stallions and mares

Once the list has at least one horse on it, every stallion and every mare is checked against it (his whole pedigree, as above) and gets a pill:

- **Red, with each listed horse's name and how many times it appears**, for example *Caesar ×2*, when he carries any of them (*+2 more* when there are more than two; hover for the full list and how many ancestors are not traced back yet).
- **Green, *Clean pedigree***, when none of the listed horses is in his pedigree. It reads *Clean pedigree (so far)* while some ancestors have not been looked at yet, because one of your listed horses could still be behind them.

The pill shows in three places: on **each stallion's page and card in the ledger** (a tag, plus a **Horses to limit** panel on the stallion's page that lists each listed horse, how many times it appears, and which generation and line it came down), on **his own page on Horse Reality** (on its own line under the *Stud or semen* and *Open in Ledger* pills; click it to open him in the ledger), and on **his card on a Horse Reality ranch page** (a warning line at the top of the ledger's section at the bottom of the card; hover it for the full list; it follows the *Show Keep / Sell … on my ranch page* checkbox). Mares get exactly the same: the tag on each mare's card (My Mares, Fillies and Colts too) and on her page in the ledger, a **Horses to limit** panel on her page that says *her pedigree*, and the pill on her own Horse Reality page and on her ranch-page card. Nothing shows while the list is empty.

### Warning when your herd has too much of one horse

The ledger counts, across the horses you keep (not sold, retired, deceased or companions), how many of them have each ancestor within four generations. When one horse is in **at least 5 of your horses and at least 25% of them** (horses whose pedigree the ledger knows), you are told:

- **A yellow box at the top of the dashboard**, *Your herd leans on N horses*. Each line gives the horse, how many of your horses carry it (*in 24 of 71 horses (34%)*), how close it is (*nearest a parent*), and how many times it appears in all. Hover the line to see which horses. **Add to Horses to limit** puts it on your limit list and takes it off this box (a horse on the limit list is not warned about again), and every stallion and mare that carries it is flagged (the pills, the Breed page and the Foal Calculator all use that list). **Hide** stops warning about that horse (a *Show again* button brings them back).
- **A short note** at the bottom-right of a Horse Reality page the first time the list appears, and again whenever it changes.
- **On the Breed page**, a line *Already common in your herd* in the cross check when the stallion carries one of those horses (or is one), so you see it before breeding again.

In the **My notes** panel (with the other on/off choices) you can switch the warning off and change the share of horses, the number of horses and the number of generations it looks back. Pedigrees the ledger has not traced yet count only as far as they are known, so opening more horses' pages makes the counts more complete.

### Repeated horses and traced horses in the Pedigree box

On a horse's own page on Horse Reality, the ledger marks up the **Pedigree** box:

- **A coloured edge on a cell** when that horse appears more than once in the pedigree shown. Horse Reality already draws a blue edge on those cells; the ledger keeps that blue for the first repeated horse and gives each further repeated horse a colour of its own (orange, purple, red and so on), so you can match its cells by eye. The box only shows three generations, so this is about the horses you can see.
- **A small green tick in the top-right corner of a cell** when the ledger has already traced that horse's whole line back to Foundation horses (or the horse is a Foundation horse itself, with no sire or dam). Hover the tick to see which. A horse without a tick still has ancestors the ledger has not looked at yet; opening its page on Horse Reality fills that in.
- **Where each third-generation line ends.** On every great-grandparent cell (where the page's pedigree stops), a small blue line says which Foundation horse that line goes back to and how many generations back it is, counted from the horse you are looking at, for example *Foundation: Astro (5 gens back), Honey (6 gens back)*. A Foundation horse says *Foundation horse*; a line with ancestors still to look at says *goes back to ... 2 not traced*; one with nothing known above it says *not traced further yet*. The Breed page's pedigree trees show the same line on their third-generation cells.

### The Breed page: a proper pedigree and a cross check

On a stallion's **Breed** page (`/breed/<number>/`), each horse's **Pedigree** tab is redrawn as a tree, with the parents on the left, then the grandparents and great-grandparents, so every horse sits next to its own parents instead of the loose column layout. The other tabs (*Genetic potential*, *Colour genetics*, *Conformation*) are left as they are. The cells carry marks:

- **A coloured left edge** when the same horse appears more than once on that side.
- **A colour ring, a coloured right edge and a *Co-ancestor · also in his / her pedigree* tag** when the horse is in **both** pedigrees, so a foal would be inbred to it. Each shared ancestor gets its own colour (orange, pink, blue, green, purple and so on), and the same horse has the same colour on her side, on his side and as the dot in front of its name in the cross check, so you can pair them at a glance. Turn the colours off with **Give each ancestor that is in both pedigrees its own colour and a Co-ancestor tag** in **Settings → On Horse Reality → Breeding page** and every shared ancestor goes back to a plain magenta edge.
- **Red, *On your limit list***, for a horse on your Horses to limit list, and an amber **carries (name ×n)** line for a horse that has one of them further back.
- **A green tick** when the ledger has already traced that horse back to the Foundation horses.

Under the page's own top box, a **Cross check** box appears once a mare is picked:

- **Shared ancestors**: the horses both parents have (each with its colour dot), with where each sits on her side and on his side. This uses the ledger's saved pedigrees as well as the three generations the page draws, so it reaches further back (the page's own *coefficient of inbreeding* line stays the exact figure).
- **Horses to limit**: which of your listed horses are on her side, his side or both (both means the foal would carry it twice), or a green *none in either pedigree*.
- **Where the stallion can help the mare**: the traits where he is stronger, where both are weak, and where he could pull her down, with the overall differences. Open each horse's own page once so the ledger has its trait ratings.

### Market, player Horses and Sales pages: fit and crosses under each horse

**Compact lists (the default).** Long lists used to get a box under every horse, which made the page very long and slow to draw, because working out the best crosses for hundreds of horses takes time. Now, on another player's **Horses** and **Sales** pages, the horse's own row is coloured by how well it fits your criteria and gets one short line (for example *↑ fits 5 of 6 criteria · would lift your herd*); a **Details** link on the row opens the full box below it, and the best crosses are only worked out then. A **pale** colour means the ledger knows no conformation score for the horse yet. Horses the ledger has not seen say *not in the ledger yet*; the bar above the list has **Load the next 25** (about one horse a second, from the top; **Stop** ends it) and **Load all**. On the Market the rows already carry their colours and chips, so only the box is left out. The switch **Keep the lists compact** in Settings → On Horse Reality brings the old boxes back; reload the Horse Reality page after changing it. The rest of this section describes the box.

On the **Market** pages (the trade lists and Studs & Semen), and on another player's **Horses** page (`/user/<number>/horses`) and **Sales** page (`/user/<number>/sales`), the ledger adds a box under each horse's own row (on the Market the row already carries the criteria chips, so the box leaves them out):

- **Would it lift your herd?** The box is coloured like the Market rows: gold when it would lift your herd and fits all your purchase criteria, green-to-red shading by how many criteria it fits when it would lift your herd, red when it would not. The chips show its GP, conformation, Breed Total and traits against your criteria (green tick or red cross), and hovering the box gives the full reasons.
- **The limit-list pill** (*carries …* or *Clean pedigree*), when you have a Horses to limit list.
- **Best crosses with your herd**: the best three of your own horses to cross it with (your mares for a stallion, your stallions for a mare), each with the expected foal's conformation, genetic potential and inbreeding; hover a cross for the reasons. A horse under 3 is judged as the breeder it will become (the box says *Best crosses once grown*), because what matters when buying is whether it will be worth breeding; it only says it cannot be judged yet when its genetic potential is not known. A horse your notes say not to breed says so instead.

A bar above the list says how many of the page's horses the ledger already knows. Horses it has not seen get a short note, and the bar's **Load the rest** button fetches them one at a time (about one a second, up to 200 at a time; **Stop** ends it) and fills the boxes in as they arrive. On the Sales page each horse's number is read from its sale page first. Nothing is requested until you press the button.

**Filters on those pages.** The same bar has the dashboard's three filters: **Pedigree** (clean or not clean, using your Horses to limit list), **Predicate** (Star, Proven, Clinical Approved, any other, or any) and **Gene** (a gene copy from the colour tests, with *has at least one copy*, *has two copies*, *tested, does not have it* or *not tested for it*). They work on the Market (Explore, studs), a player's Horses page (your own horses too), Sales and **your ranch page** (a second green bar under the ledger's Sort box, hiding the cards that do not match). The choice is shared between those pages for as long as the browser tab stays open. Rows that do not match are hidden along with their boxes, and the bar says *Showing N of M*. Horses the ledger does not know yet cannot be judged, so the filter never hides them: they get a **dashed amber outline** to show they are not being filtered, and press **Load the rest** to bring them in so they can be. **Clear filters** shows everything again; the choice is kept for the browser tab until you clear it.

**Clean total for your horses.** On your own Horses page and your ranch page the bar also gives a complete count across all the horses you keep (not sold, retired, deceased or companions), whatever the page is showing: for example *Your 82 horses: 54 clean pedigrees · 28 not clean (15 of the clean ones not fully traced yet)*. A pedigree is clean when none of the horses on your Horses to limit list are in it; *not fully traced* means some ancestors have not been looked at yet, so a clean pedigree could still turn out otherwise. Without a limit list the bar says to add one.

**A mare sold with her foal.** On the Market, a listing with a foal at foot gets a second box, indented, right under the mare's box, with the same information for the foal (it is judged by its crosses once grown). A bar down the left of the foal's box shows its sex: **blue** for a colt or stallion, **pink** for a filly or mare, **black** for a gelding, **grey** while it is not known. The foal's horse number is only on the sale page, so **Load the rest** reads it (one extra page per mare-and-foal listing) and remembers it; until then the foal's box says so.

**Back button.** If the Market redraws its rows (for example when you come back to the page with the Back button), the ledger notices the unmarked rows within a second or two and colours and boxes them again, so a refresh is no longer needed.

### Pedigree back to the Foundation horses

At the bottom of the pedigree and inbreeding results, **Pedigree back to the Foundation horses** follows each parent's ancestors as far back as the ledger can, not just three generations. Horse Reality shows three generations on a horse's page, so the ledger goes further by looking each ancestor up among the horses it has saved, and so on. A **Foundation horse** is one the game gives no sire and no dam. For each parent it shows how many generations are known, how many different ancestors there are, which Foundation horses were reached, and **how many lines are not traced back yet**: an ancestor whose page has not been opened has no known parents, so it is listed with a link; open it on Horse Reality once and its line is followed the next time you open the calculator. **Ancestors on both sides, in every generation** lists each ancestor the two parents share at any depth, with the generation on each side and how many times it appears. **+ limit** beside any horse adds it to your list of horses to limit, using its name as the reference.

### Colour possibilities

Below the inbreeding check, the calculator shows the odds for the foal's **coat colour** (for example Bay 56.3%, Chestnut 25%, Black 18.8%) and **Appaloosa pattern**, plus a collapsible gene-by-gene breakdown. Each parent passes on one copy of every gene with equal chance, and the genes are treated as independent.

- A gene Horse Reality does not list for a horse was not tested, and is treated as not there (so a parent with no PATN1 listed counts as having none). Only the base colour genes E and A are left out when untested. The extension reads the genes Horse Reality shows under "tested colours" (E, A, G, CR, D, LP, PATN1, SW1, W20); anything else is listed as "not known" instead of being guessed.
- **Hidden agouti and W20:** Horse Reality shows agouti only as A or a, but the game also has hidden wild bay (A+) and seal brown (At) alleles (dominance A+ > A > At > a). Under a horse's **Extra genes** you can enter its real agouti genotype, and it only accepts a genotype that agrees with the tested result. Wild bay and seal brown (and wild/brown buckskin and perlino) then show in the colour odds. **W20** (white spotting) can also be entered by hand when Horse Reality has not tested it.
- **Carried or visible:** for genes that can hide (extension E, agouti a, flaxen, silver on a chestnut, PATN1 without LP and so on) a card shows the chance the foal shows the gene, carries it without showing, or does not have it.
- **Colour names:** a single cream copy makes Smokey Black, Buckskin or Palomino, and a double makes Smokey Cream, Perlino or Cremello. Dun (D) makes a black Grulla, a bay Dun and a chestnut Red Dun; a horse with nd1 and no D is a Pseudo Dun.
- **Enter extra genes by hand:** set Sooty, Silver, Flaxen, Champagne, Roan, Tobiano or Sabino for a horse if you know them, either under "Extra genes" on the horse's own page (a stallion's page, a mare's page or any cached horse) or in the calculator itself. Genes are saved on the horse, so you enter them once and every future pairing uses them automatically. They also appear with the horse's other genetics (next to its tested colours) on its page and in the calculator's parent cards. They're also included in backups. If Horse Reality itself ever reports one of these genes for a horse, its value is used and the box is locked.
- Extra genes are part of the **Coat colour** list (for example "Bay Sooty 42.2%"). Any extra gene you haven't set counts as **not present** on that parent (the "Not present (default)" option), so you only need to enter genes a horse actually carries. If the base colour gene (E) isn't tested on both parents, the list still combines the other known genes under "Base colour unknown". An **Extra genes** card lists the chance the foal shows each hand-entered gene (for example Sooty 75%) with the genotype split beneath it; it appears even when the combined coat-colour list can't be built. Colour names follow standard equine genetics (for example Silver only shows on black-based coats and Flaxen only on chestnuts); Horse Reality may label some combinations differently.

## Foals

A mare's foals are picked up three ways: from the **Offspring** tab of one of your stallions, from the mare's own **Foals** tab on Horse Reality (open it once and every foal listed there, with its sire, is added to her breeding history), and from a foal's own page when its dam is one of your mares. A foal is recorded once, under its sire; if the same foal was ever recorded more than once, the copies are merged into one (keeping its score, picture and birth date); a sire you don't own is kept as an *outside stud* (it appears in the mare's history but not on your Stallions tab), and foal scores are read from the list. The same goes for breedings you do to a stallion that isn't yours: clicking **Breed** records the covering against that outside stud with today's date, and the next time you open your bank page the **stud fee you paid** (plus any transport) is read from the "You paid … to breed … with the stud …" row and added to that covering. It shows in the mare's breeding history under Price, with "+ transport" and who you paid beneath it.

## Covered and in-foal mares

A mare's card on **Mares** shows where she stands: an amber outline and a **✔ Covered** ribbon (with the date) while a covering has been recorded in the last 7 days and has no result yet, and a pink outline with a **♥ In foal** ribbon (with her due date when known) once she is pregnant. The same labels appear as a tag on her own page and in the Status column on Analytics. On Horse Reality's **Breed** page, the mare dropdown also marks them: *♥ IN FOAL (due …)* and *✔ COVERED by …* next to the mare's name, so you can see at a glance who is already bred. The ledger also reads Horse Reality's own signs, so a covering it didn't see you make still shows: the **Covered** pill on a mare's picture, her pregnancy status, and the "Covered 1 day ago … Sire: …" line on her **Info** tab (open her page once). From that line it adds the covering to her history under that sire, with its date. Mares with no label are free to breed. If you have set **Highlight goals** and a covered or in-foal mare clearly misses one of them (one of her goal boxes is red), her card gets a **red outline** and a **⚠ below goals** note on the ribbon (hover it to see which goal), and the Breed page dropdown adds “⚠ BELOW GOALS (…)” in red. Goals with no data yet are not counted as misses, so open the mare's page once to fill them in.

## Breeding dates

When you click **Breed** on Horse Reality's Breed page, the ledger records the covering with today's date (shown as **Date bred**) and the status *Pending*, unless the site shows an error. The foal's **Date born** is filled in from the foal's passport once it's born.

## Understanding breeding statuses

| Status | Meaning |
|---|---|
| **Pending** | A covering was logged (bank transaction or notification), outcome not yet known |
| **Succeeded** | Confirmed pregnant — captured from the mare's own pregnancy status |
| **Failed** | Confirmed not pregnant |
| **Foal Born** | A foal resulting from this covering has arrived, captured from the stallion's Offspring tab |

**A note on failures:** Horse Reality only sends the "covering has failed" notification to the *mare's* owner, never the stud's — so if you're a stud owner, you'd normally never find out a customer's mare didn't take. To cover this gap, the extension automatically marks a "Pending" record **Failed** once it's more than 6 days old with no matching foal for that mare — Horse Reality resolves a covering within about that window, so a longer silence almost always means it didn't take.

You can also change any record's status by hand at any time using the dropdown in its row.

## Reviewing coverings before they auto-fail

Since that 6-day auto-fail happens quietly the next time you're browsing Horse Reality, it's easy to miss — and you'd have no way to double-check it before it happens. So as soon as a "Pending" covering crosses the 6-day mark, it's surfaced at the top of both the Stallions and Mares tabs, and the toolbar icon badges with a count — even if you haven't opened Horse Reality that day.

![The "Needs Review" panel at the top of the dashboard](images/07-needs-review.png)

Each row links straight to **her page on Horse Reality** — since the failure notification went to her, not you, that's the only place to actually check what happened. From there you can either leave it for the automatic sweep to mark Failed, or jump to the stallion's page and set the status yourself once you know.

## Updating

<p><strong>Updating keeps your ledger. Never click Remove, delete or uninstall to update: that erases it. To be safe, first press Export backup on the Settings tab.</strong></p>
<p>Follow the part for how you installed it.</p>

### Phone, or a userscript manager on a computer

<p>When there is a new version, the ledger shows a yellow <strong>Update available</strong> bar at the top (it looks once a day): press <em>Update now</em> in it. Your userscript manager may also update the script by itself, or you can ask it to look, as below.</p>

#### Tampermonkey

<ol><li>Click the Tampermonkey icon, then <em>Utilities</em>, then <em>Check for userscript updates</em>.</li>
<li>If a page opens showing a new version, press <em>Update</em>.<p><img src="images/update-tampermonkey.png" alt="Tampermonkey update page with the Update button marked" loading="lazy" style="max-width:min(420px,100%);height:auto;border:1px solid #DBD5BE;border-radius:8px;"></p></li>
<li>Refresh Horse Reality.</li></ol>

#### Violentmonkey (Android Firefox)

<ol><li>Open Violentmonkey and go to its list of scripts (the gear icon).</li>
<li>Press the round arrow to check for updates.<p><img src="images/update-violentmonkey.png" alt="Violentmonkey script list with the check for updates button marked" loading="lazy" style="max-width:min(420px,100%);height:auto;border:1px solid #DBD5BE;border-radius:8px;"></p></li>
<li>Refresh Horse Reality.</li></ol>

#### Userscripts (iPhone, iPad, Safari)

<ol><li>In Safari, open the Userscripts menu from the address bar.</li>
<li>If it lists an update, tap <em>Update All</em>.<p><img src="images/update-userscripts.png" alt="Userscripts menu with Update All marked" loading="lazy" style="max-width:min(420px,100%);height:auto;border:1px solid #DBD5BE;border-radius:8px;"></p></li>
<li>Refresh Horse Reality.</li></ol>
<p><strong>If no update shows,</strong> open <a href="https://raw.githubusercontent.com/GoodaleEnt/hr-stallion-mare-ledger/master/mobile/hr-ledger.user.js">the phone version</a> and install it over the old one.</p>

### Chrome extension installed from a folder

<p>When there is a new version, the ledger dashboard shows a yellow <strong>Update available</strong> bar (it looks once a day). Get the newest files from the <a href="https://github.com/GoodaleEnt/hr-stallion-mare-ledger">project page</a> (<em>Code</em>, then <em>Download ZIP</em>) and unzip them.</p>
<ol><li>Copy everything from the new folder into <strong>the same folder you loaded before</strong>, and choose <em>Replace</em>.<p><img src="images/update-replace.png" alt="Windows box with Replace the files in the destination marked" loading="lazy" style="max-width:min(420px,100%);height:auto;border:1px solid #DBD5BE;border-radius:8px;"></p></li>
<li>Type <code>chrome://extensions</code> in the address bar and click the round arrow on the ledger.<p><img src="images/update-reload.png" alt="Extension card with the reload arrow marked" loading="lazy" style="max-width:min(420px,100%);height:auto;border:1px solid #DBD5BE;border-radius:8px;"></p></li>
<li>Refresh Horse Reality.<p><img src="images/update-refresh.png" alt="Browser reload button marked" loading="lazy" style="max-width:min(420px,100%);height:auto;border:1px solid #DBD5BE;border-radius:8px;"></p></li></ol>

### Chrome extension from the Chrome Web Store

<p>Chrome updates it for you. Refresh Horse Reality afterwards.</p>

## Privacy

Everything lives in `chrome.storage.local` inside your own browser profile and never leaves your machine, except for requests the extension itself makes to `horsereality.com`/`v2.horsereality.com` — the same site you're already using — to read pages and fetch horse data. A copy installed from a folder also asks GitHub (raw.githubusercontent.com) once a day for the newest version number, to tell you about updates; nothing from your ledger is sent. A userscript copy does the same once a day, asking the place it was installed from. A message you write in the **Help** tab is sent to the developer's server with your Horse Reality username and the ledger version, and kept there with the replies until the developer deletes it. There is no account and no analytics. See the [full privacy policy](../README.md#privacy) for details.

## Troubleshooting

Still stuck? Message [**nemoriamini**](https://discord.com/users/212024698119127050) on Discord.

- **The Foal Calculator is slow to open from HR Breeding Partners.** In the userscript versions, a line at the top of the calculator says how long it took; send that line with your message.

- **"Extension context invalidated" in the extension's Errors list.** This appears when the extension is reloaded or updated while a Horse Reality tab is still open: that tab keeps running the old copy of the page script. It is harmless and the old script now stops quietly; reload the Horse Reality tab to get the new one.
- **Nothing is showing up.** Make sure you've set your username in Settings (Stallions tab) — most auto-tracking depends on matching it against a horse's owner.
- **A stallion I don't own is cluttering things.** If it only exists to anchor one of your mares' breeding history with an outside stud, it's intentionally kept off the Stallions grid — check that mare's own detail page instead.
- **Data seems stale after a Horse Reality update.** The extension reads Horse Reality's own API and page content directly; if the site changes its markup or API shape, some captures may need an update. Open an issue on the [GitHub repository](https://github.com/GoodaleEnt/hr-stallion-mare-ledger/issues) if something stops working.

## Earnings

Each horse's profile shows an **Earned** tag in its header and has an **Earnings** panel (open, next to Competition scores). **Stud fees** add up on their own from the coverings by that stallion (failed coverings are left out). **Competition winnings** you enter by hand (amount, currency, optional date and where); each one can be removed. The total shows in the panel heading. On Horse Reality's *Update horse* page the presets can use `{earned}` (stud fees plus winnings), `{studearned}` and `{compearned}`, for example the *Breeding summary + earnings* public-notes preset (press *Reset to defaults* in Settings to get it if you changed your presets before).

Prizes are added to each horse's earnings **automatically** when you open your Horse Reality **Notifications** page: every "Your horse ... became 1st in the ... show (category: ...). You received 30" and "became Day Champion ... You received 250" line is read once (reading the page again does not add it twice; a prize you remove stays removed). Only prizes paid in coins (HRC) are read. Go through the notification pages (1, 2, 3 ...) to bring in older ones.
