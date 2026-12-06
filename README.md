# Fitcheck: your personal outfit stylist

A phone-friendly web app that picks your outfit every morning.

## Build plan

| Step | What it adds | Status |
|------|--------------|--------|
| 1 | **Closet**: add, edit and delete clothes, with photos | ✅ Done |
| 2 | **Outfit picking**: one full outfit for your style and occasion, plus "Pick again" | ✅ Done |
| 3 | **Stylist rules**: colors, fit balance, vibe, shoes, texture, and a reason for each outfit | ✅ Done |
| 4 | **Weather**: today's Fayetteville forecast decides layers | ✅ Done |
| 5A | **Extras, part A**: Wore it, no repeats for 3 days, laundry | ✅ Done |
| 5B | **Extras, part B**: favorites that learn your taste, "what's missing" shopping tips, closet check | ✅ Done |

## How to run it

Double-click `index.html` and it opens in your browser. No install needed.

To see it at phone size on a computer, open Chrome DevTools (F12) and click the phone icon.

## What each file does

The app uses only the three basic languages of the web: **HTML** (what's on the page), **CSS** (how it looks), and **JavaScript** (what it does). There's no framework, so you can read every line.

```
index.html        the skeleton
css/styles.css    the look
js/data.js        the dictionary
js/storage.js     the memory
js/history.js     your outfit diary
js/closet.js      the closet screen
js/weather.js     today's Fayetteville weather
js/taste.js       learns what you like from your hearts
js/stylist.js     the brain that builds outfits
js/shopping.js    "what's missing": one item to buy
js/today.js       the Today screen
js/saved.js       the Saved screen
js/app.js         the starter
```

### `index.html`: the skeleton
Lists everything that exists on the page: the top bar, the Today screen, the Closet screen, the bottom tabs, and the add-item form that slides up. Some parts start out empty, like the clothing grid, and JavaScript fills them in. At the bottom it loads the JavaScript files **in order**, because each file uses things from the files before it.

### `css/styles.css`: the look
Colors, fonts, spacing, rounded cards, and the slide-up animation. The top of the file has **design tokens** (`--bg`, `--ink`, `--radius`...). These are variables, so if you change `--accent` once, every button changes. The look is a warm off-white background with black buttons, so your clothes supply the color, the same way real fashion apps do it.

### `js/data.js`: the dictionary
Holds every list of choices: types, colors, styles, fits, warmth, materials and occasions. It also has a sample closet for testing. Each color has a **kind** (`neutral`, `muted` or `bold`). That's how a stylist sorts colors, and Step 3 uses it for the "one bold color max" rule.

### `js/storage.js`: the memory
Saves and loads data with `localStorage`, a small storage box every browser gives each website. It keeps six things: your closet, your preferences (your usual style), today's outfit, the last weather report, your outfit diary, and your saved (hearted) outfits. It also has `todayKey()`, which gives today's date as text like "2026-12-06". Saved things are tagged with it so the app can tell when a new day starts. Two general helpers, `loadJSON` and `saveJSON`, do the real work, and the other functions are short shortcuts built on them. All saving goes through this one file, so if we ever move to a real database, nothing else has to change. That idea is called *separation of concerns*.

The first time the app opens on a device, it fills your closet with the starter clothes in `data.js`, since those are your real clothes. After that it always uses whatever you've saved.

### `js/history.js`: your outfit diary
Every time you tap **Wore it**, one entry is written down: the date, the item ids, and the occasion. The rest of the app asks the diary questions:
- **`recentlyWorn()`:** "What did I wear in the last 3 days, not counting today?" It returns a lookup like `{ item_abc: 1 }`, meaning that item was worn 1 day ago. The stylist uses this for the no-repeat rule.
- **`lastWornDaysAgo(id)`:** "When did I last wear this?" This is what puts "Worn yesterday" on closet cards.
- **`daysAgo(date)`:** counts the days between two dates. It uses `Date.UTC` so daylight-saving days (23 or 25 hours long) don't throw the count off by one.

`NO_REPEAT_DAYS = 3` sits at the top, so change that one number for a 2-day or 5-day rule. The diary keeps about 4 months, so storage never fills up.

### `js/closet.js`: the closet screen
- **`renderCloset()`** turns your list of items into the grid of cards.
- **Filter chips** show only tops, only shoes, and so on.
- **The form** opens empty for a new item, or filled in for an existing one. It checks that type, color, style and occasion are picked before saving.
- **`shrinkImage()`** shrinks phone photos (which are huge) to about 500px so dozens of them fit in storage.
- **Laundry:** each item has an `inLaundry` true/false value. You can flip it with the switch in the edit form or from the Today screen's wash panel. Laundry items get a 🧺 badge and a faded picture, and a **🧺 Laundry** filter appears (only when something is in the wash) with a "Mark all clean" button. `setLaundry(ids, true/false)` is the one function that changes it, and the Today screen uses it too.

### `js/weather.js`: today's weather
Gets the forecast from **Open-Meteo**, a free weather service that needs no account or key. It's the app's first time talking to the internet, so this file shows a few new ideas:
- **`async` / `await`:** asking a server takes time. `await` means "wait for the answer here, without freezing the app."
- **A timeout:** if the server hasn't answered in 8 seconds, it gives up (with an `AbortController`), so a bad connection can't hang the app.
- **Caching:** the result is saved for an hour, so opening the app again is instant and doesn't use data. If you're offline, it falls back to today's saved weather, and if there's none, it picks without weather.

**`summarizeWeather()`** turns 48 hours of raw numbers into what a stylist cares about, for *your* day (7am–5pm, or the next 6 hours if you open the app after 3pm):
- **Feels-like temperatures,** which include wind chill. Today it's 50° but feels like 41° in the morning wind, and that's the number that decides your jacket.
- **The chance of rain,** and whether snow is likely.
- **A band:** `cold` (feels under 40°), `cool` (under 55°), `mild`, `warm` (75°+), `hot` (85°+).

### `js/taste.js`: learning what you like
Every time you tap **♡** on an outfit, it's saved as a list of item ids. `buildTaste()` then counts up what your saved outfits have in common: which top + bottom pairs, which items, which color combos, which colors and which style show up most. That's all "learning" means here: **counting**. There's no AI, just tallies.

`tasteBonus()` turns those tallies into up to **+6 points** for an outfit that looks like ones you saved (+3 for the exact same top + bottom, a bit for liked colors and items, and a bit for your favorite style). Six points is enough to break a tie between two good outfits, but nowhere near enough to beat a rule like "max 3 colors". **Favorites nudge, they never override the stylist.**

### `js/stylist.js`: the brain
This file has no buttons and no HTML. You hand it your closet, a style and an occasion, and it hands back an outfit. Keeping the "thinking" apart from the "showing" makes it easy to test and improve. It works in six steps:
1. **`slotsFor()`** decides which pieces the occasion needs. You always get a top and a bottom. Shoes are added everywhere except Lounge, and a jacket for bad weather. Optional extras are a cap for streetwear, a beanie for bad weather, and a watch for smart or clean looks.
2. **`candidatesFor()`** finds the items that could fill each piece. The best matches have both the style *and* the occasion. If none exist, it falls back to the right occasion in a different style ("closest match"). For bad weather, your everyday tops and bottoms count too, because the jacket and boots handle the rain.
3. **`allOutfits()`** builds **every** possible combination (a *cartesian product*). Your closet makes about 1,000 per style, and checking them all takes milliseconds. If a closet ever got huge (over 40,000 combos), it would check a random sample of 5,000 instead.
4. **`scoreOutfit()`** is the stylist. It gives points for good choices and takes points away for mistakes (see the table below).
5. **`rankOutfits()`** scores every combination and sorts them: outfits that break no rules first, then by points. Both the picker and the shopping tips use this list, so they always agree on what "best" means.
6. **`pickOutfit()`** keeps the best version of each top + bottom pair, then picks randomly among the top 5 that score close to the best. That way "Pick again" gives you a different *good* outfit, not the same #1 every time. It also skips pairs you've already seen today.

When you choose **Auto**, `OCCASION_STYLE_PREFS` tells it which styles suit each occasion. For example, Dressy tries smart casual first and never streetwear.

#### The stylist rules (`scoreOutfit`)

| Rule | What earns points | What loses points |
|------|------------------|-------------------|
| **Color** | 2–3 colors; all neutrals; neutrals + exactly one bold "pop" | 4+ colors (big penalty); 2 bold colors (huge penalty); a bold and a muted accent competing. Exception: 4 colors is allowed with a small penalty if *all* of them are neutral. Accessories don't count as a color. |
| **Fit balance** | Baggy top + slimmer bottom, or the reverse | Baggy on baggy, unless it's streetwear or lounging; a slim jacket over a baggy top |
| **Vibe** | Every piece about equally dressy, and the whole outfit about as dressy as the occasion | Mixing dressy and sporty pieces. Streetwear is allowed a wider mix. |
| **Shoes** | Shoes as dressy as the clothes; loafers for Dressy | Running shoes with chinos, and so on |
| **Layering** | A jacket that works open *and* closed (neutral, or worn with neutral pants); a different texture from the top | A jacket and pants in two clashing colors |
| **Texture** | Two or more materials, with extra points for classic pairs like knit + denim or nylon + cotton | Everything the same material; denim on denim |
| **Weather** | Cold: a warm jacket, warm hat, warmer base layer. Cool: a medium jacket. Rain or snow: weatherproof boots and a nylon jacket. Hot: light pieces. | No jacket when it's cold or cool; shorts in the cold; a puffer on a mild day; warm pieces or boots in the heat; suede, canvas or mesh shoes in the rain |
| **No repeats** | Pieces you haven't worn lately | Tops and bottoms worn in the last 3 days; a small penalty for shoes, jackets and extras |
| **Your taste** | Up to +6 for outfits that look like ones you hearted (shows a "♥ Your taste" badge) | Nothing: taste only adds, never takes away |

**The weather also changes which pieces you get, not just the score:**
- Cold or cool days *require* a jacket (except at the gym or at home), and mild days make one optional.
- On chilly days, any jacket in your style can be used, even if it isn't tagged for the occasion. A coat isn't really "for" one occasion.
- On rainy days, your weatherproof shoes can be used for anything except the gym.

**Pieces that work with all three styles** (white sneakers, a plain white tee, dark jeans) count as "middle" dressy, because they're the versatile core of a closet. A **coat that's a bit dressier than the outfit** is fine (a wool coat over a tee and jeans is a classic), and only a big gap counts as a clash.

**Laundry and no repeats:**
- **Laundry items are removed before anything else** (`available` in `pickOutfit()`), so the stylist never sees them. If that leaves a piece missing, the app says "It's all in the laundry" and offers an **It's clean now** button.
- **Tops and bottoms you wore in the last 3 days are skipped.** If *every* option was worn recently (Dressy has only one bottom), it rewears it rather than leaving you with nothing, and shows a badge like "! Chinos worn 2 days ago."
- **Shoes, jackets, hats and accessories may repeat,** with a small penalty that nudges toward variety. Rewearing your white sneakers or puffer is normal, and blocking them would quickly make outfits impossible. To make them strict too, add them to `STRICT_NO_REPEAT_TYPES` in `stylist.js`.

**The `ctx` object.** The stylist's functions used to take 4–5 separate inputs (style, occasion, weather...). Now they take one bundle: `{ style, occasion, weather, worn, taste }`. Adding a new piece of information now means changing one object instead of every function call. This is a common pattern called a *context object*.

**Rule breakers are last resort.** `pickOutfit()` only shows an outfit with a ! badge if no outfit without one exists.

**How does it know how dressy something is?** `formality()` gives each item a number from 0 (gym shorts) to 4 (loafers, wool coat), worked out from tags you already entered. For example, being worn to Dressy events adds points, the Streetwear tag takes some away, and mesh or fleece workout gear takes away more.

**The reason** combines a color sentence ("Neutral base with one pop of red.") with the item's best highlight ("Knit against denim adds texture."). The **badges** under the outfit show each rule: ✓ passed, ~ so-so, ! broken. A ! only shows up when your closet truly had nothing better.

### `js/shopping.js`: "what's missing"
Holds a small **catalog** of 18 basics in the $30–60 range (black jeans, navy chinos, chelsea boots...), each with a price range and where to find it. Prices are estimates, so check the store.

How it decides what you should buy is the cleverest trick in the app: **it pretends you already own each item**. For every catalog item, it adds it to a copy of your closet, re-runs the stylist (`rankOutfits`), and measures how much better your outfits get. The item that helps most wins. The score (`bestValue`) counts three things:
- **How good the best outfit is.**
- **Whether it breaks a rule.** Breaking one costs a lot.
- **How many good options you have** (up to 6). That's what makes a second pair of pants worth buying even if your best outfit was already fine.

If an item fixes the thing that's actually wrong (a missing piece, a "closest match" borrowed from another style, a broken rule), it gets a big bonus so the real fix wins over a nice-to-have.

`alreadyOwned()` skips things you basically have already (same type, color and material). `whyBuy()` writes the one-sentence reason, like "Your only smart casual bottom for dressy (navy chinos) was worn yesterday. A second option means no repeats."

**Where you see it:**
- **On Today, only when the outfit is weak**: a closest match, a broken rule, or a forced repeat. On a good day there's no shopping card. A stylist who tells you to buy something every day is just selling you things. If the only problem is laundry, it doesn't suggest buying anything either.
- **The Closet check** (top of the Closet screen): tap **Check my closet** and it tests every occasion for each style, then suggests one item per style. It never suggests the same item twice.

### `js/saved.js`: the Saved screen
The third tab (♥). The top card shows what the app has learned ("You lean Streetwear, mostly in black, navy, white"). Below that is every outfit you've hearted, with **Wear today** (puts it on the Today screen) and **Remove**. If a piece was deleted or is in the laundry, Wear today is turned off and it tells you why.

### `js/today.js`: the Today screen
Draws the style and occasion chips, asks `stylist.js` for an outfit, and shows it as a mood board: the clothes as big tiles, then shoes and extras in a smaller row, with a strip of the outfit's colors at the top. Under the title sits the stylist's reason, and under the outfit the rule badges. Both are re-checked every time the outfit is drawn, so if you edit an item, they update.
- **The weather strip at the top** shows the temperature range, the sky, and one line of advice ("Cool start, feels like 41°. Bring a jacket."). Tap it to refresh.
- **It waits for the weather.** While the forecast loads, it shows "Checking the weather…" instead of picking an outfit for the wrong weather.
- **It remembers today's outfit.** It saves the item *ids* (not whole items), so reopening the app shows the same outfit. You only get a new one when you tap Pick again, change a choice, the weather changes enough (for example from cool to cold, or dry to rainy), or it's a new day.
- **It handles a phone that keeps the app open overnight.** When you come back to the app (`visibilitychange`), it checks whether it's a new day and refreshes the weather if the saved copy is over an hour old.
- **It starts on a smart occasion for the day:** School on weekdays, Friends on Saturday, Dressy on Sunday (church).
- **If your closet can't finish an outfit,** it says exactly what's missing, and the "Add" button opens the form already filled in.
- **Wore it** writes the outfit in your diary and opens a small **"Anything going in the wash?"** panel. Tap items to send them to the laundry. After that, the outfit is locked for the day (you're wearing it!), with an **Undo** link in case you tapped by mistake.
- **The ♡ in the corner** saves the outfit to your favorites (it turns pink ♥). Tap again to unsave.
- **One click listener for the whole outfit card** (`onOutfitCardClick`) handles every button inside it. The buttons are redrawn often, so listening on the card that holds them is simpler than re-attaching a listener to each button. This is called *event delegation*.

### `js/app.js`: the starter
Runs when the page loads. It writes today's date, sets up the bottom tabs, and starts all three screens (Today, Closet, Saved). `showView()` hides every screen and shows the one you tapped. When that's Today, it redraws the outfit in case your closet changed.

## How a clothing item is stored

Each item is a JavaScript **object**:

```js
{
  id: "item_lq3k9x_4f2a",
  name: "Navy polo",
  type: "top",
  color: "navy",
  styles: ["smart"],
  fit: "regular",
  warmth: "light",
  material: "cotton",
  occasions: ["school", "friends", "date"],
  photo: null            // or a small image saved as text
}
```

The closet is just a **list (array)** of these objects. Picking an outfit in Step 2 means choosing objects from this list that work well together.
