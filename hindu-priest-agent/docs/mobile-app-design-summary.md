# Acharya Ji mobile app: design summary (review copy)

Status: design review. Screens shown so far come from the tested web app plus new first-launch screens.
No app code was changed for the mobile design itself.

## 1. Structure
- Bottom tabs (5): Poojan, Panchang, Aarti-Bhajan, Mantra-Jaap, Darshan.
- "Aaj" (home): first screen on launch and via the logo (not a tab).
- Header: back, logo, title, search, bell (+ hamburger on home).
- Floating Acharya Ji chat button (logo). Hidden on reading screens (pooja vidhi/samagri/katha, aarti/bhajan text, jaap),
  slides away while scrolling, sits above the mini-player when one is showing.
- 39 screens in 6 groups: first launch (5), home and chat (6), Poojan (10), Panchang and alerts (5), Aarti/Bhajan/Jaap (9), Darshan and other (4+).

## 2. Screens reviewed
1. First launch: splash, language, 3 intro cards, permissions, profile (name, birth date, gotra optional, rashi, city). New designs.
2. Home, drawer menu, Acharya Ji pooja chooser, samagri checklist, pooja step card. From web app.
3. Poojan home, search, special poojas, pooja page (self / guided / real pandit coming soon), vidhi, barah mahine wheel, month page,
   katha tab with listen button, reminder sheet, my pooja.
4. Panchang month, day detail, good/bad times, my calendar, notifications inbox, notification settings.
5. Aarti list, bhajan list, aarti text with player, mantra library, deity mantras, jaap setup, tap jaap (bead ring), jaap done.
6. Live darshan (live now, all temples), temple page, today's aartis, profile, contact.

## 3. Decisions made
- Keep the web app's layout as the base for the mobile app.
- Guided pooja keeps mantras and shlokas. "Khud kare" steps show no mantra/shloka boxes.
- Aarti/bhajan: player is a dark card above the bottom menu; audio starts only on Play; A-/A+ bottom right;
  the line being sung is dark and bold, the rest faded.
- Tap jaap: no "Tap" label in the top right; 108-bead ring shows progress.
- Chat button is the real Acharya Ji logo. Logo is used wherever Acharya Ji is referred to.

## 4. Fixes still to do in the design/app
1. Guided pooja step card: the mantra box is half hidden behind the control buttons.
2. Pooja page header: long titles wrap to two lines (e.g. "Shri Satyanarayan Pooja").
3. Darshan page has English words on the Hindi screen: "Live Now", "Upcoming Events", "All Temples", "LIVE".
4. Jaap setup screen: the back button is a bright white square on the dark background.
5. Only one temple has a photo (Ram Janmabhoomi); the other 13 show a placeholder.
6. Notification settings show web-only lines ("blocked in browser", "only when app is open"): remove in the native app.
7. Mini-player and floating chat button stack on top of each other on aarti/bhajan lists: chat button goes above the mini-player.
8. Google voice key is invalid on the server, so the Acharya Ji voice falls back to the phone voice until the key is fixed.

## 5. Open questions for the owner
- Hide the chat button on the mantra text pages too (mantra library)? (recommended: yes)
- Home: add the "upcoming vrat" list and a "Namaste, <name>" greeting? (suggested earlier, no answer yet)
- Remove the "Ginti / Samay" label in listen-mode jaap as well?
- Intro card 1 (pooja) shows a diya; use the Acharya Ji logo there too?
- Use the volume buttons to count taps in tap jaap (optional idea)?

## 6. Native-app points (differ from web)
- Offline: vidhi, samagri, katha can ship inside the app.
- Reminders and live-darshan alerts: phone notifications that work when the app is closed.
- Aarti/bhajan/katha audio keeps playing with the screen off, lock-screen and Bluetooth controls.
- Tap jaap: screen stays on, real haptics; jaap in listen mode keeps playing when locked.
- System back gesture goes back one screen.
- Panchang: add to phone calendar; home-screen "today's panchang" widget; swipe to change month.
- YouTube live video: check YouTube's rules for apps (own player, background play) before store submission.

## 7. Not verified / needs people
- Real phone tests: vibration, tick sound, Google voice, Marwari pronunciation.
- Content (vidhi, katha) is marked unreviewed: a scholar or elder should read it.
- Translations for Marathi, Gujarati, Tamil, Telugu need native speakers.
