# Mobile app: design decisions so far

Design stage only. No app code changes come from this file.

## Navigation
- Bottom tabs (5): Poojan, Panchang, Aarti-Bhajan, Mantra-Jaap, Darshan.
- "Aaj" (home) is the first screen on launch and via the logo; it is not a tab.
- Acharya Ji chat: a floating round button with the Acharya Ji logo replaces the header "help" button.
  - It is hidden on reading screens (pooja vidhi/samagri/katha, aarti/bhajan text, mantra library text pages, jaap) so it never covers
    the A-/A+ text-size buttons or the player. It shows on all other screens.
- While the user is scrolling, the floating chat button slides out of the way and comes back when scrolling stops,
  so it never covers text, times or list rows.
- Header keeps search and bell.

## First launch
- Splash, language, 3 intro cards (pooja, panchang, darshan/aarti/jaap), permissions (notifications, location; both optional), profile (optional).
- Profile fields: name, date of birth, gotra (optional), rashi, city.
- The real Acharya Ji logo is used wherever Acharya Ji is referred to.

## Guided pooja
- Keep mantras and shlokas as they are.

## Notifications (native)
- Drop the web-only lines in notification settings ("blocked in browser", "web only when app open");
  use a phone notification-permission button instead. Notifications work when the app is closed.
- Native-only extras: add a date to the phone calendar, a home-screen "today's panchang" widget.
- Month calendar: swipe left/right to change month.

## Native-app points to keep in mind
- Offline: vidhi, samagri and katha content can ship inside the app.
- Reminders: local notifications (work when the app is closed).
- Katha / aarti audio: background playback with lock-screen controls.
- System back gesture goes back one screen, it does not close the app.
- Haptics for tap jaap and the month wheel.
