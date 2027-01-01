# ConsoliDated

A private little web app for two: a shared date-idea list, a journal of dates that happened (with each partner's own reflections and photos from the day), your history month by month, an album for every other photo, and a map with both homes always on it.

Runs free on **Cloudflare Pages** (hosting) + **Firebase Firestore** (database, Spark plan — no credit card). Photos are compressed in the browser and stored right in Firestore, so there's no separate photo-storage service to pay for.

## Setup (one time, ~10 minutes)

### 1. Create the Firebase project
1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Create a project** (any name, e.g. `our-dates`). Google Analytics: off is fine.
2. In the project, open **Build → Firestore Database → Create database**. Pick the region nearest you (e.g. `us-east1`), and choose **production mode**.
3. Go to the **Rules** tab, replace everything with the rules below, and click **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email in ['partner-a@example.com', 'partner-b@example.com'];
    }
  }
}
```

Substitute your two sign-in emails for the placeholders — the real addresses live only here in the Firebase console, never in this repo. The app itself stores only SHA-256 hashes of them (the `PARTNERS` constant in `index.html`) and matches the signed-in email by hash, so the repo being public exposes neither your data nor your logins. If you ever change the emails, update the hashes to match (`echo -n 'new@email' | shasum -a 256`).

### 1½. Create your two logins
1. Firebase console → **Build → Authentication → Get started**.
2. **Sign-in method** tab → enable **Email/Password** (just the first toggle; skip "email link").
3. **Users** tab → **Add user**, twice — exactly the two emails you put in the rules (they don't need to be real or verified addresses); just make the passwords strong.
4. Optional belt-and-braces: **Authentication → Settings → User actions** → disable sign-up ("Enable create"), so nobody can register new accounts. The email allowlist in the rules already protects your data either way.

Each of you signs in with your own login, and the app maps the login to your identity — notes and reflections can't be saved under the wrong name. On iPhone, Safari/iCloud Keychain offers to save the password on first sign-in and autofills it with Face ID after that, so no password manager is needed.

### 2. Get your config keys
1. Firebase console → ⚙️ **Project settings** → **Your apps** → click the **`</>`** (Web) icon → register the app (no hosting needed).
2. Copy the `firebaseConfig = { ... }` block it shows you.
3. Open `index.html`, find the **STEP 1** banner near the top of the `<script>` section, and paste your values over the placeholders (`apiKey`, `authDomain`, `projectId` are all it needs).

### 3. Put it on Cloudflare Pages
1. Create a repo (private is fine) with these files, and a free Cloudflare account.
2. Cloudflare → **Workers & Pages** → **Create** → **Pages** → import the repo. Production branch `main`, framework preset *None*, build command `sh build-cloudflare.sh`, build output directory `dist`.
3. Your app will be live at `https://<project>.pages.dev` in a minute or two. Every push to `main` updates it.
4. On each of your iPhones, open that URL in Safari → Share → **Add to Home Screen**. It'll feel like a real app.

### 4. First run
The app walks you through it: sign in with your own login (once per device — it stays signed in; the app knows who you are from which login you use) → each set your own home in **Settings → Homes**, so every map shows both.

## How it works / good to know
- **Ideas** each have a category, an optional location, and a private-ish notes box per partner (you write in yours; you can read each other's).
- **Lists** — start a line with `-` and it becomes a bullet. In an idea's **details** those bullets are tickable: a watchlist, recipes to try, games to play. Tick one and it drops into a collapsed *Ticked off* list with the date, so the live list stays short and nothing gets lost. Bullets in notes and reflections are just bullets.
- **Ticking off ideas:** "We did this" on an idea marks it done; it moves to Done at the bottom of Ideas, which keeps every idea you've done with how many times. "We did it again" adds another time without adding another line.
- **Goals** for the year open from the first row on Ideas: up to ten, shared by both of you. Each one is done once, reaches a number, happens every month, or is a list to tick off. From December you can set next year's. To keep going with one you didn't finish, open it in the new year and tap "Copy to" that year.
- **Can't decide?** "Pick one for us", beside Someday, picks an undated idea at random; choose a category first and it picks from that.
- **Logging a date** happens from the Journal (**Log a date**), for today or any past day. Add every stop of a long day out — with 2+ stops the map draws the route. Photos and reflections are added on the date's page after saving.
- **Photo size:** photos are resized to ~1600px JPEG on your phone before upload, so each is roughly 200–500 KB. The free 1 GB Firestore tier holds ~3,000 photos. They're "screen quality," not print-res originals — keep the originals in your camera roll.
- **Journal** has three views. **Dates** shows one year at a time, month by month; the month button at the top goes straight to any other. **Album** is for photos that aren't from a date. **Map** shows where you've been and where you'd like to go.
- **Search** is always at the top. In the Journal it looks through every year: titles, notes, places, and collections.
- **Album**: tap **Add photos** to add some to the **Gallery**, group them into a **collection** with its own title and description, and caption them from the photo viewer. **Select** lets you tick several at once to move or delete them. A date's photos stay on that date's page, where they can be selected and deleted but not moved.
- **Deleting a date** takes both of you: one moves it to the trash (in Settings), the other confirms. Either can restore it.
- **Free-tier math**: Firestore's Spark plan gives 1 GB storage, 50K reads and 20K writes per day. Two people can't realistically dent the daily quotas; storage is the only number to watch, and the app keeps photos small.
- **Backup**: Settings → Backup. **Prepare backup** gathers everything (including every full-size photo) into one JSON file, then **Save backup** hands it to your phone — on iOS that's the share sheet, so pick *Save to Files*. It's two taps because iOS only lets a page hand over a file from inside a real tap, and gathering the photos takes a moment. If any photo can't be read it says so rather than quietly leaving it out.

## Customizing
It's one file. Type, spacing, and the plain colors live in the `:root` CSS variables at the top (`DESIGN.md` explains the look); categories in the `CATS` array. Ask Claude to change anything.
