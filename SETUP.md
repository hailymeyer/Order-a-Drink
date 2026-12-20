# The Basement Bar — setup guide

Plan on about 20 minutes. Everything here is free.

## What's in the folder

| File | Who uses it | What it does |
|---|---|---|
| `index.html` | Guests (from the QR code) | Name → menu → drink details → cart → live order status → star rating |
| `bar.html` | You, on the iPad | Order board, recipes, check off drinks, mark picked up |
| `common.js` | Both | Settings, guest-safe menu, drink art, database connection |
| `images/` | Both | Drink photos shown on the menu cards and recipe cards |
| `sign.html` | You | Printable QR table signs (two per page) |
| `database.rules.json` | Firebase | Realtime Database security rules |

**The recipes are only in `bar.html`.** The guest page never downloads them.

## 0. Try it now (demo mode, no setup)

Open `index.html` and `bar.html` in two tabs **of the same browser** (served from a local web server or after step 2 below). Orders sync between the tabs. Add `?fast` to the guest URL (`index.html?fast`) to make the rating prompt appear 15 seconds after pickup instead of 15 minutes.

Demo mode can't sync between different phones. For the party you need step 1.

## 1. Create the free Firebase database (this connects all the phones)

1. Go to **console.firebase.google.com** → **Create a project** (name it e.g. `basement-bar`). You can turn Google Analytics off.
2. In the left menu: **Build → Realtime Database → Create Database**. Choose a US location and **Start in locked mode**.
3. Open the **Rules** tab, delete what's there, paste in the contents of `database.rules.json`, and click **Publish**.
   (These rules allow ordering and rating until **Jan 2, 2027** (Jan 1, 6 PM Central), then lock the database. After that, orders fail with "The bar isn't taking orders right now". To reopen, change the number `1798848000000` in all four places to a later date in milliseconds, paste the rules in again and click **Publish**.)
4. Click the gear icon → **Project settings** → scroll to **Your apps** → click the **`</>`** (Web) icon → give it a nickname → **Register app**. (Skip Firebase Hosting here.)
5. Firebase shows a `firebaseConfig = { … }` block. Copy just the `{ … }` part.
6. Open `common.js` and replace `firebase: null` with your config, like this:

```js
firebase: {
  apiKey: "AIza…",
  authDomain: "basement-bar.firebaseapp.com",
  databaseURL: "https://basement-bar-default-rtdb.firebaseio.com",
  projectId: "basement-bar",
  storageBucket: "basement-bar.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abc123"
}
```

The Firebase web key is meant to be public. The security rules are what protect the database.

**While you're in `common.js`**, you can also change `barName` and `ratingDelayMin`.

## 2. Put it on the web (Netlify Drop, the easiest way)

1. Go to **app.netlify.com/drop** and sign up for a free account so the site stays up.
2. Drag the whole `basement-bar` folder onto the page.
3. You'll get a link like `https://jolly-elf-123.netlify.app`. In **Site configuration → Change site name** you can rename it to something like `smith-basement-bar`.
4. Your two pages:
   - Guests: `https://YOUR-SITE.netlify.app/` (this loads `index.html`)
   - You: `https://YOUR-SITE.netlify.app/bar.html`

To make changes later, edit the files and drag the folder onto the site's **Deploys** page.

*(Firebase Hosting or GitHub Pages also work. Any static host is fine.)*

## 3. Print the QR signs

Open `https://YOUR-SITE.netlify.app/sign.html` and print it. The QR code already points at your guest page. Cardstock folded into a tent works well.

## 4. Set up the iPad

1. Open `…/bar.html` in Safari. It opens straight to the order board (there is no PIN).
2. **Tap anywhere once.** iPads block sound until you touch the page, and this turns on the new-order chime.
3. Optional: Share → **Add to Home Screen** for a full-screen app.
4. In Settings, set **Display & Brightness → Auto-Lock → Never** and keep the iPad plugged in. The page also tries to keep the screen awake.

## How the night works

| Guest sees | You do on the iPad |
|---|---|
| "Sent to the bar" | A new ticket appears under **Incoming** with a chime and a red banner |
| "Your drinks are being made" | Tap a drink name to see its recipe, or tap **Start this order**. The ticket moves to **Making** |
| Progress, e.g. "1 of 3 done" | Tap the circle next to each drink, or **Mark this drink done** inside the recipe |
| **"Ready for pickup!"** with a gold banner, chime and vibration | Happens on its own when the last drink is checked off |
| "Enjoy!" | Tap **Picked up** when they collect it |
| 15 minutes later: "How were your drinks?" with 1–5 stars | Stars appear on the guest menu and in your Recipe book |

## Good to know

- **Alerts show while the guest has the page open.** iPhones only allow lock-screen web notifications for sites saved to the Home Screen. If a guest locks their phone, their status updates as soon as they open the tab again. Android/Chrome guests can tap "Allow alerts when my phone is locked."
- Guests' names and orders are saved on their phones, so if they close the tab and scan again, they can pick up where they left off.
- **Editing drinks:** the menu cards (name, tagline, description, photo) are in the `MENU` list in `common.js`. The matching recipes are in the `RECIPES` list in `bar.html`. Keep the `id` the same in both.
- **Photos:** each drink's `img` points to a file in `images/`. Square JPEGs about 560×560 px work best. Paper Plane has no photo yet, so it uses a drawn glass. To add one, upload `images/paper-plane.jpg` and add `img: "images/paper-plane.jpg",` to the Paper Plane entry in `common.js`.
- **Uploading to GitHub:** include the `images` folder. Dragging the folder into GitHub's upload page keeps it as a folder.
- **Clearing test orders before the party:** Firebase console → Realtime Database → Data → hover over `orders` and `ratings` and click the trash icon.
- There is no PIN on `bar.html`. Anyone who knows the address could open it, so don't put that link on the QR signs.

## Custom drinks

Guests can type any drink under **Something else?** at the bottom of the menu (for example "Jack and Coke"). When you tap a custom drink on the iPad, the bar screen finds a recipe in this order:

1. **Common bar recipes** built into `bar.html` (`CALLS` list): Jack and Coke, rum and Coke, vodka soda, gin and tonic, vodka cranberry, screwdriver, whiskey ginger, 7 and 7, ranch water, Malibu and pineapple, Dirty Shirley, Shirley Temple, Arnold Palmer, John Daly, beer, wine, champagne and soft drinks. Add your own by copying an entry.
2. **TheCocktailDB**, a free online cocktail database, for proper cocktails (margarita, mojito, cosmopolitan…). It shows the closest match.
3. A **standard formula** for "X and Y" (1½ oz + 4 oz mixer), "X on the rocks", "X neat" or "shot of X".

A **Search the web** button is always there for anything else. Custom drinks aren't included in the star ratings.

## New-order jingle

When an order arrives, the iPad plays **Jingle Bells** (with sleigh bells) and shows a red banner. It **repeats every 20 seconds** while any order is still sitting in **Incoming**. Tap **Start this order**, or tap one of its drinks, to stop it. The browser tab title also shows the count, e.g. "(2) New orders!".

- iPads only allow sound after you tap the page. If a **yellow bar** says "Tap here to turn on the new-order bell", tap it once.
- Use **Test sound** in the header to check the volume before guests arrive. Turn the iPad volume up.
- On iPadOS 17 or newer, the bell plays even with Silent mode on. On older versions, turn Silent mode off.
- **Sound on / off** in the header mutes it.

## Walk-up orders (at the bar)

For guests who order in person, tap **+ Walk-up** in the iPad header. Type their name, tap each drink they want (tap again for another of the same), or type anything else under **Something else**, then tap **Add to the queue**. The order joins the end of **Incoming**, behind any orders already waiting, with an "At the bar" tag. It doesn't ring the new-order bell, and works like any other ticket: Start, check off drinks, then **Picked up**.

### Sounds

| When | Where | Jingle |
|---|---|---|
| New phone order (repeats every 20 s while waiting) | iPad | Jingle Bells |
| Last drink of an order checked off | iPad | Deck the Halls |
| Order sent | Guest phone | Jingle Bells (first 3 notes) |
| Drinks being made | Guest phone | Joy to the World |
| Drinks ready for pickup | Guest phone | We Wish You a Merry Christmas |

The melodies are in `TUNES` in `common.js` if you want to change them.

## History

Tap **History** on the iPad to see every order tonight, updating live:

- **By order:** newest first, with the time, guest, drinks, status and any note. Walk-ups are tagged "At the bar".
- **By drink:** how many of each drink, and who ordered them.
- **By guest:** each guest's orders and drinks.

Search by guest or drink name. **Copy as spreadsheet** copies everything, one row per drink, to paste into Excel or Google Sheets. **Download CSV** saves the same as a file.

Test orders show up here too. Delete the `orders` collection in Firebase before the party to start fresh.

## In-app ads (Red Beard and Social Club)

Guest phones play two full-screen parody "video ads" (`ad.js`, photos in `images/ad-*.jpg`):

| Ad | Length | Skip | First shows | Then |
|---|---|---|---|---|
| Red Beard (ESOP Partners) | 20 s, 5 slides | at 0:15 | 5 min after sign-up | every hour |
| Social Club ("Inquire with the bartender downstairs") | 12 s, 3 slides | at 0:08 | 35 min after sign-up | every hour |

- Staggered, so a guest sees an ad about every 30 minutes, never two within 10 minutes.
- If the phone was locked or the page closed when an ad came due, it plays the next time they're on the menu.
- Ads wait until the guest is on the menu with nothing open, so they never interrupt ordering. Drink-ready alerts still show on top.
- To preview one right now: add `?play=redbeard` or `?play=social` to the guest link.
- To test the timing, open the guest link with `?ad` on the end: Red Beard after about 5 seconds, Social Club about 20 seconds later, each repeating every minute.
- Change timing in the `ADS` list in `ad.js` (`first`, `every`, `len`, `skipAt`).

## Automatic updates

Both pages check `version.json` when they open. If a newer version has been published, they reload once to get it, so phones and the iPad don't get stuck on an old cached copy. When you change the app, bump the `build` value in `version.json` and the matching `var B="…"` line near the top of `index.html` and `bar.html`.

## Out of stock

To mark a drink out of stock, add `soldOut: true,` to its entry in the `MENU` list in `common.js` (Paloma currently has it). Guests see it greyed out with an "Out of stock" label and can't add it, and it's disabled in the bar's walk-up panel. Remove `soldOut: true,` to bring it back.
