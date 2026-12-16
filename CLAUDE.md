# Fiona Golf

A golf scoring web app for a group of friends. The big round is the yearly Fiona Cup
on December 27, but the app works for regular rounds all year, with any number of
players and foursomes.
Next.js (App Router), TypeScript and Tailwind CSS, deployed on Vercel.

The owner is the designer and a beginner. Claude writes all the code.

**Before any work, read [docs/PLAN.md](docs/PLAN.md)**: the rules, side games, screens and build stages.

@AGENTS.md

## Working with the owner

- After every change, explain what you changed in plain words: which files, what
  they do now, and anything the owner needs to do (like redeploying). No jargon
  without a short explanation.

## Where the design lives

- `app/tokens.css` holds the design tokens (colors, spacing, corners, fonts, type
  styles). It is imported in `app/layout.tsx`.
- `app/globals.css` maps those tokens into Tailwind. Tailwind's own colors,
  shadows, corners, font sizes and number spacing are switched off, so only
  token classes work:
  - Colors: `bg-surface`, `bg-surface-raised`, `bg-surface-sunken`,
    `bg-logo-ground`, `border-line`, `border-line-strong`, `text-ink`,
    `text-ink-muted`, `primary`, `on-primary`, `primary-ink`, `neon`, `on-neon`,
    `neon-ink`, `accent`, `on-accent`, `accent-ink`, `go`, `amber`, `on-amber`,
    `amber-ink`, `danger`, and the tag colors `bar-tab`, `on-bar-tab`, `skins`,
    `pin`, `snake`, `hustler`, `on-tag` (with any prefix: `bg-`, `text-`, `border-`, ...).
  - Spacing: `1` (4px), `2` (8px), `3` (12px), `4` (16px), `6` (24px),
    `8` (32px), `12` (48px), `tap` (56px), `tap-big` (72px), e.g. `p-4`,
    `gap-3`, `min-h-tap`, `h-tap-big`.
  - Corners: `rounded-tag` (6px), `rounded-control` (8px), `rounded-card`
    (12px), `rounded-full` (circles only).
  - Shadow: `shadow-glow` only (Fiona spot only).
  - Borders: `border-accent-line` for the 2px accent line.
  - Fonts: `font-display` (Manrope), `font-body` (DM Sans), and the thin
    wordmark font Jost (only through the `wordmark-xl`, `wordmark`, `wordmark-sm` styles).
  - Text styles are the token classes: `display-xl`, `title`, `heading`,
    `label`, `score-xl`, `score`, `body`, `caption`, plus `wordmark-xl`, `wordmark`
    and `wordmark-sm` for the thin all-caps FIONA (Home and the header), and `wordmark-xs`
  for the labels of Home's quiet row.
- Fonts load with `next/font` in `app/layout.tsx`: Manrope 700 and 800, DM Sans
  500, 600 and 700, Jost 200 and 300.

## Where the code lives

- `app/components/ui/`: shared building blocks. Use these before making new ones:
  `Button`/`ButtonLink` (one `primary` per screen), `Card`, `Tag`, the leaderboard tags and `RowTags`,
  `Stepper` (big for score, small for putts), `StrokeDots`, `ScoreMark`, `Switch`,
  `Tabs`, `Page` (in `page-shell.tsx`), `PageTitle`, `InfoNote` (rules and explanations folded behind a
  quiet "ⓘ How it works" line; use it instead of a paragraph of rules), `choiceClass` (in `field.tsx`: the quiet
  look of every pick-one button and toggle, outlined in white when on, never filled teal), `HandicapField` (the Handicap Index box with a
  + button beside it for plus handicaps, because phone number pads have no + key; used on Players
  and Profile; `splitIndexText` / `joinIndexText` in `lib/profile-rules.ts`).
- `app/components/`: the header (hidden on Home, which has its own big logo; docked at the top with
  a solid `bg-surface` so nothing scrolls behind it (`fixed`, not `sticky`, so pulling the page
  down on an iPhone never drags it; a 72px spacer under it); its flamingo sits on a round 3D button,
  `.logo-button` in `app/globals.css`, shadow `--logo-button-shadow`; the logo is the way
  home, your picture is top right on every screen, Home included),
  bottom tab bar (`tab-bar.tsx`, a floating round-ended tile: Score, Board, Play, Games, Settings.
  No Home tab. Play is the big round button in the middle that rises above the tile, solid in the main
  color (`primary`: white in dark mode, near-black in light mode, `.play-disc` in
  `app/globals.css`); it goes to
  `/score` while this phone has joined an unfinished round, else `/setup?new=1` (`PlayTarget` in
  `play-target.tsx`, drawn by the server). The page you're on gets a white icon, a bold label and a short line under it. Settings is a gear around a golf ball, lit on the
  Settings, Setup and Players pages), the grass behind every screen
  (`grass-texture.tsx`, whole screen, drawn once in `app/layout.tsx`: a tight green (fine even speckle) in `go` green at 45% in dark mode, a gray paper grain in `ink` at 32% in light mode, both strongest at the top of the screen and fading out toward the bottom), logo (`LogoMark` in `logo-badge.tsx`), leaderboard row and scorecards
  (`scorecard-views.tsx`: one player's card, opened by tapping their row, and the everyone card).
- `lib/scoring.ts`: golf math (course handicap, strokes per hole, net double
  bogey, countback). `lib/setup-rules.ts`: checks for the Setup and Players forms.
  Both are covered by `npm test` (tests in `tests/`). Change the math only with a
  test that shows the new behaviour.
- `lib/data/event.ts`: reads this phone's current round from the database. Each phone has its own
  (`pickCurrentRound` in `lib/current-round.ts`, tested in `tests/current-round.test.ts`): the round
  it joined while that's on, else the newest unfinished round it started (starter pass) or, signed
  in, played in, else the newest of those; a phone with none sees the newest round. Join finds a
  round by its code (`findRoundByCode`), and starting a new round moves only that phone to it. A round is either the Fiona Cup (`kind = 'cup'`, one per year) or a regular
  round (`'regular'`). Name it with `lib/round-name.ts` (tested in `tests/round-name.test.ts`): a Cup is "Fiona Cup 2026", a regular
  round goes by its course and day (`roundLine()` under page titles: "Course · Dec 15"; `roundAt()` in sentences),
  never "Fiona Golf", which is already in the header. `roundTitle()` is the Cup-style name the wrap-up uses. Any number of foursomes, 4 players each.
- `lib/score-rules.ts`: checks for saving scores (tested in `tests/score-rules.test.ts`).
- `lib/player-pass.ts` and `lib/player-session.ts`: the signed "player pass" cookie a
  phone gets on the Join screen (round + player, 2 days, cancelled by changing the round code).
- `app/join/actions.ts` and `app/score/actions.ts`: Join and score saving. `saveHole`
  checks the player pass and only saves scores for the player's own foursome.
- Holes played (`lib/round-holes.ts`, tested in `tests/round-holes.test.ts`): a round plays 18
  holes, the Front 9 or the Back 9 (`events.holes_played`), starting on any of them
  (`events.start_hole`, a dropdown on Round and course, the first played hole by default),
  migration `20261227000000_holes_played.sql`. The course always keeps all 18 holes
  (`CurrentEvent.allHoles`, for Setup); `CurrentEvent.holes` is only the holes played, in play
  order from the starting hole, each with `alloc_index` (where handicap strokes fall: the card's
  stroke index on 18, ranked 1-9 among the nine on 9). Score opens on the starting hole and goes
  round from there; the Board, side games and scorecards use only the holes played. On nine holes
  the course handicap is the 9-hole one (`nineHoleCourseHandicap`: half the index and rating;
  half the manual one), and Nassau is off (it needs a front and a back nine).
- Starting a round is three steps (`RoundSteps` in `app/setup/round-steps.tsx`): Round and
  course (`/setup?new=1`), Players (`/players?new=1`), Side games (`/setup/games?new=1`, "Start
  the round"). Mid-round, the Settings tab opens `app/settings/` (course, players, side games,
  round code, finish the round, start the next one, admin tools); the same three screens open
  from there without `?new=1`.
- Course search on "Round and course" (`CoursePicker` in `app/setup/course-picker.tsx`, server
  actions in `app/setup/course-actions.ts`): type a name, pick the course, then the tees, and the
  course, tees, rating, slope and all 18 holes fill in (still editable). Data from GolfCourseAPI
  (`lib/course-api.ts`; key in the `GOLF_COURSE_API_KEY` setting on Vercel, server only; free plan
  35 lookups a day). Every picked course is kept in the `courses` table (server only, no read
  policy, because GolfCourseAPI's terms don't let us offer the data to others) and listed under
  "Played before". `lib/course-data.ts` turns their data into form values (tested in
  `tests/course-data.test.ts`). Without the key the card says search isn't on and you type it in.
- `app/setup/actions.ts`: the server actions that save Setup and Players (`saveSideGames` for the side-game step). Anyone with the app
  can set up a round, add players and finish or reopen a round, so the group runs it without
  the organizer. Only `clearScores` (wipe every score) starts with `requireAdmin()`.
- Deleting a round (`deleteRound`, the "Delete this round" card in Settings, `app/setup/delete-round.tsx`):
  only while it's getting ready or in progress, and only by whoever started it: the phone that set it
  up (a signed "starter pass" cookie, `lib/starter-pass.ts`, `lib/starter-session.ts`), the signed-in
  person who set it up (`events.created_by`), or an admin (`canDeleteRound`, tested in
  `tests/starter-pass.test.ts`). Everything in the round goes with it; names only in that round go too.
- `lib/standings.ts`: the leaderboard math (net to par, ties, countback after 18, the
  Fiona spot in Cup rounds only). Tested in `tests/standings.test.ts`.
- `lib/side-games.ts`: Skins, Snake and Nassau math (tested in `tests/side-games.test.ts`).
  The Games screen (`app/games/`) shows only the side games switched on in Setup. Persona challenges have a
  Personas tab of their own there.
- `app/score/side-game-cards.tsx`: Closest to the Pin (par 3s) and Beer Putt entry on
  the Score screen; their server actions are in `app/score/actions.ts`.
- `lib/beer-bank.ts`: Beer Putt math (won, owed, settle-up). Made or missed comes from the
  putter's putts on that hole (2 or fewer is made, `resolveBeerPutts()`), never from a button. Also `barTabIds()`, whoever
  owes the most beers (the BAR TAB tag, shown only when Beer Putt is on). Tested in
  `tests/beer-bank.test.ts`.
- `app/components/use-live-scores.ts` and `live-board.tsx`: the live leaderboard. Supabase Realtime pings the phone when a score changes
  (migration `20261216000000_live_scores.sql`), with a 30-second check as a backup.
- `lib/results.ts`: the winner(s), the Fiona carrier (Cup only, ties after countback share
  her), the Hall of Fame and Shame records (`winnerRecord`, `carrierRecord`) and their form
  check. Tested in `tests/results.test.ts`.
- `app/components/splash.tsx`: the launch screen (the flamingo draws in, FIONA rises, then one
  headline per game morphs into the next at a reading pace (`STEP`, about 21 seconds in all; the opening flamingo and FIONA take their time, the headlines run brisker); as each one ends its
  icon docks into a ring of seven, and the finale turns the ring around the flamingo before it
  melts away; "Skip" ends it). Pure CSS timing in
  `app/globals.css`, once per visit (the script in `app/layout.tsx`). Always dark. iPhone launch
  images are in `public/splash/`, listed in `app/layout.tsx` metadata.
- `app/score/tee-order.tsx`: "Spin the tee" on the Score screen, on hole 1 only. The server picks a
  fair order (`spinTeeOrder` in `app/score/actions.ts`, `lib/tee-order.ts`), saves it in `tee_orders`
  for the foursome, and the phone animates the spin with the slim white tee (`TeeArt` in
  `app/score/tee-art.tsx`). Once spun, the card folds to one line and the player cards follow the
  order on every hole (`useTeeOrder` keeps it live).
- Score screen hole header (`app/score/score-entry.tsx`): the hole, then Par, Yards and HCP (the
  hole handicap, also called stroke index) in big teal numbers. Yards live in `holes.yards`
  (migration `20261224000000_hole_yards.sql`), filled in by the course search or typed in on
  Setup (optional; a dash when blank). The course and tees show in a line under it.
- `lib/moments.ts` and `app/components/feed.tsx`: the Feed tab on the Board: birdies, blow-ups,
  skins and beer putts, one short row each (tag, what happened, hole). No emoji reactions (the
  owner took them out; the old `reactions` table stays but nothing reads it). Tested in
  `tests/moments.test.ts`.
- `lib/wrap-up.ts` and `app/results/wrap-up.tsx`: the end-of-round story on Results (plays once
  by itself per phone, then from "Play the wrap-up"; slides morph into each other). Always dark.
  Tested in `tests/wrap-up.test.ts`.
- `app/components/glow-icons.tsx`: glowing neon line icons (`GlowIcon`), one per game, in that
  game's tag color. For the splash and the wrap-up only.
- Motion: `animate-pop` and `animate-rise` (in `app/globals.css`) are off when the phone asks to
  reduce motion. Keep new animations behind the same setting.
- `lib/scorecard.ts`: one player's card hole by hole (Out, In, strokes, net). Tested in
  `tests/scorecard.test.ts`.
- `app/share/` and `lib/qr.ts`: the Share screen, a QR code of the Install page's address
  (always dark on white so every camera reads it) plus Share and Copy link buttons.
- `app/install/`: the Install page (`/install`), the link to text a friend. The phone decides what
  shows (`installView()` in `lib/install.ts`, tested in `tests/install.test.ts`): Android gets one
  "Install Fiona Golf" button (Chrome's own offer, caught early by the script in `app/layout.tsx`),
  an iPhone gets today's four Safari steps (☰ by the address bar, Share, scroll to Add to Home
  Screen, Add) playing by themselves at a reading pace (`ms` per step, about 22 seconds in all, story-style
  bars) with a small drawing of what to tap, then Replay (Apple lets no website add itself), a link opened inside another app (Instagram, ...) says "Open this
  in Safari first" with Copy link, a computer points to Share, and the app opened from its home-screen
  icon goes straight to Home (a link tapped in Safari can't know the icon is there).
- `lib/side-game-tags.ts`: which leaderboard tags each player gets (`rowTags()`): CUP, FIONA,
  BAR TAB, SKIN DEALER, SNIPER, SNAKEBIT, HUSTLER. Tested in `tests/side-game-tags.test.ts`.
- `app/setup/finish-round.tsx`: "Finish the round" (`finishRound` in `app/setup/actions.ts`)
  sets the round to `final`, which locks scores, and in a Cup writes the winner(s) to
  `cup_winners` and the Fiona carrier to `fiona_carriers`. "Reopen round" undoes both. Results
  (`app/results/`) lists every round (`loadRoundList()`); `/results?round=<id>` shows one round
  (`round-results.tsx`, `loadEventById()`), with full results only once it's final.
- Results is called "Scorecards" on screen (its address stays `/results`).
- Home: the logo, FIONA with GOLF under it (words, not a button), then the champions ribbon
  (`ChampionsRibbon` in `app/page.tsx`, `championRibbon()` in `lib/champions.ts`, tested in
  `tests/champions.test.ts`: every Cup winner, year in gold over the first name in the thin
  wordmark letters, the newest at full brightness, the Cup to come as "· · ·", gliding slowly right
  to left without end (`ribbon-ticker`, about 6 seconds a year), both edges fading (`ribbon-fade`);
  with reduced motion it stands still with the last five and the newest in the middle
  (`ribbon-still`); taps to the Hall; shows nothing before the first Cup is won), and a quiet row of four low on
  the screen, just above the menu (Scorecards, Hall, People, Share): thin white line icons with no
  tile or circle behind them, over small wide-spaced labels in the wordmark letters (`wordmark-xs`),
  so the row reads as part of the brand; the board,
  side games, players and setup live in the menu and Settings.
- `app/hall/`: the Hall of Fame (`cup_winners`) and Shame (`fiona_carriers`), switched with
  `?show=fame|shame`; admins can add years from before the app. `/hall-of-shame` redirects there.
  The toggle reads 🏆 Fame / 🦩 Shame. Shown as trophy shelves: the newest year on a shelf of its own
  ("The champ", or "The chump" who has Fiona now, on the same clear glass tile, only the chump with the
  Fiona-spot glow), past years four to a shelf below; no win counts there. A name linked to a profile
  is a link to it. Trophies are in
  `app/hall/trophies.tsx`: a gold cup (`amber-ink`) for Fame, the logo on a plinth (`FionaTrophy`
  in `logo-badge.tsx`, the logo's own pink, never glowing) for Shame.
- Profiles (`app/profile/`): sign in with an email (Supabase sends a code and a link; no
  password). `verifyCode` / `verifyLink` in `app/profile/actions.ts` check it, then the app saves
  its own signed 90-day "profile pass" cookie (`lib/profile-pass.ts`, `lib/profile-session.ts`);
  Supabase never keeps a session on the phone. The link lands on `app/auth/confirm/`. A profile
  (`profiles` table) has a name, nickname, handicap index, one of 17 ring colors (`COLOR_GROUPS` /
  `PROFILE_COLORS` in `lib/profile-rules.ts`: Classic, Bold (pink, chartreuse, red), Metallic, Gradient;
  drawn by `RingPaint` / `COLOR_PAINT` in `app/components/avatar.tsx`; picked in a pop-up from one
  folded box, `app/profile/color-picker.tsx`) and a photo (shrunk to a 512px JPEG on the phone, saved in the
  public `avatars` storage folder by the server). Joining a round or "Which one is you?" while
  signed in links the profile to that player (`linkSignedInPlayer`), which gives the round history
  (`lib/history.ts`, `lib/data/history.ts`). `Avatar` (`app/components/avatar.tsx`) is the round
  picture with a ring in the person's color; `ProfileChip` shows it in the header and on Home.
  Tested in `tests/profile.test.ts` and `tests/history.test.ts`.
- People and friends (`app/people/`): `/people` is the directory of everyone with a profile, with a
  search box and Friends / Everyone (`directory.tsx`); `/people/<id>` is anyone's public profile
  (`public-profile.tsx`: picture, name, nickname, index, how many Cups they've won and times they've
  carried Fiona (with the years), best and average 18, persona, friends, rounds; never the email or
  their color name). Those records come from `cup_winners` / `fiona_carriers` by their round player or by
  `profile_id`, which the admin sets per past year in the Hall's "Who is who" card (`linkHallProfile`,
  migration `20261226000000_more_colors_and_hall_links.sql`). Adding a friend is one tap, no approval,
  one-way (`friends` table, migration `20261225000000_friends.sql`; `addFriend` / `removeFriend` in
  `app/people/actions.ts`). Your profile has a Friends card and "Find people"; Home has a People tile.
  On Players, "Add friends" (`app/players/friend-picker.tsx`, `addFriendsToRound` in
  `app/setup/actions.ts`) adds ticked friends with their name and index from their profile.
  Math in `lib/people.ts` (search, friends not yet in the round, profile numbers), tested in
  `tests/people.test.ts`; reads in `lib/data/people.ts`. The header and menu are wrapped in
  `<Suspense>` in `app/layout.tsx` (fallbacks `SiteHeaderView`, `TabBarView`) because a page with an
  id in its address only knows that address on request; keep `usePathname` out of `PlayButton`.
- Personas (`lib/personas.ts`, tested in `tests/personas.test.ts`): nine playing personalities a
  player picks on their profile (`PersonaPicker` in `app/profile/persona-picker.tsx`, `savePersona`;
  `profiles.persona`). Each brings a mini-challenge to every round they join, listed under "Persona
  challenges" on the Games screen (`loadRoundPersonas` in `lib/data/personas.ts`). `personaStatus()`
  tracks Grinder, Grip It and Sip It, The Hall Pass, Long Ball's hole and the Chaos Agent's two bets
  (steady per round and player) from the scores; the rest run on the honor system.
- Never name a file `page.tsx` inside `app/components/`: Next.js treats it as a page.
- With Cache Components on, call `await io()` (from `next/cache`) before reading the
  time (`Date.now()`, `new Date()`) in a Server Component, inside a `<Suspense>`.
- In cloud sessions, Node's `fetch` needs `NODE_USE_ENV_PROXY=1` and
  `NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` to reach Supabase through the proxy.

## Database (Supabase)

- Tables are created by migrations in `supabase/migrations/`. Never change a table
  by hand in the Supabase dashboard: add a new migration file instead, and update
  `lib/supabase/database.types.ts` in the same pull request.
- Admin access: the admin code is the `ADMIN_CODE` environment variable on Vercel
  (production only). It unlocks only the admin tools: clearing every score (Setup) and adding
  past years to the Hall of Fame and Shame. Typing it saves a signed 30-day pass cookie
  (`lib/admin-session.ts`). Changing the code cancels every pass.
- Security model: phones (the `anon` role) can only READ, and can't read
  `event_secrets` (the round code). Every write goes through the server
  with `supabaseServer()` from `lib/supabase/server.ts`, after checking the code.
  New tables must enable row level security, add a read policy, and revoke
  insert/update/delete from `anon` and `authenticated`. The one exception is `courses`, which phones
  can't read at all (see its migration).
- `supabaseBrowser()` (`lib/supabase/browser.ts`) is read-only, for live updates.
- New migrations reach the real database automatically: every production deploy
  on Vercel runs `scripts/vercel-build.sh`, which applies them before building. So a
  migration goes live when its pull request is merged. Preview deploys skip it.
  Write migrations so the previous app version still works after they run.
- `npm run db:test` checks the rules on a throwaway local Postgres
  (`DATABASE_URL` must point at one). Cloud sessions can't open a direct database
  connection, so check the live database through its web API instead.
- `supabase/seed.sql` is sample data for local tests only. Never load it into the
  real database.

## Design rules

- **Tokens only.** Never add new hex values or arbitrary values like
  `bg-[#...]` or `p-[13px]`. If something is missing, ask the owner for a new
  token.
- **Dark mode is the default.** The Light mode switch (Settings, Appearance) sets
  `data-theme="light"` on the `<html>` element and is remembered on the phone
  (localStorage key `fiona-theme`).
- **Palette A, "Blackout":** a near-black ground (`#111111`, the same as the logo's), with
  white as the main color (`primary`): the one primary button per screen and the active
  state, such as the selected tab.
- **Pink (neon) is used in only two places:** the logo and the Fiona spot (Fiona's keeper
  and whoever is in Fiona position). Only the Fiona spot gets the glow (`shadow-glow`).
  The owner's one exception: a player may pick Pink (or Sunset) as their profile ring, never glowing.
  The one other glow: the neon `GlowIcon`s in the splash and the wrap-up, which glow in
  their own tag color.
- **`go` (teal from Palette D) means "all good":** In progress, Live, Saved, Made.
- **Deep teal (accent) is the everyday accent:** links, chips, stroke dots
  and charts. On/off switches (`Switch`) are outlined like the choice buttons: white outline and knob
  when on, faded gray when off, with the word On or Off. A button that can't be tapped yet is a faded outline. Use `accent-ink` for teal text.
- **Fonts:** Manrope for titles, headings and player names. DM Sans for body
  text, buttons, labels and every number. Numbers always use tabular figures
  (set on `body`, and built into `score` and `score-xl`).
- **Corners are rounded but firm:** 8px on buttons, rows and steppers; 12px on
  cards and panels; 6px on tags and chips. Full circles only for the logo,
  stroke dots, score circles, profile pictures and the menu's Play button.
- **Tiles are clear glass.** Cards, rows and secondary buttons use the `glass` class (in
  `app/globals.css`: barely tinted, a bright top edge, blurring the grass behind; white-tinted in
  light mode), not `bg-surface-raised`. The menu is `glass-bar` on every screen (it floats only on
  Home, `home-float`). Keep solid `bg-surface-raised` only for: the Fiona-glow tiles, the selected
  tab, the QR card on Share, the scorecard grid (its frozen name column must hide what scrolls
  under it) and the wrap-up. Write `backdrop-filter` without the `-webkit-` copy: the build adds it.
- **No pill shapes. No drop shadows.** Exceptions: the phone icon's soft shadow under the flamingo;
  the header's flamingo button (`.logo-button`);
  on Home, the menu's float;
  the bottom menu tile has round ends
  (`rounded-full`), the current page marked by a white icon, a bold label and a short line under it
  (no circle, so the round solid `primary` Play button in the middle is the only circle); and on Home only,
  things float a little above the grass (`float-card`, `float-text`, `float-shape`, `float-logo`
  in `app/globals.css`, values `--float-*` in `app/tokens.css`).
- **The logo glows only when big** (`LogoMark` 120px and up). Smaller logos are a crisp thin
  line with no glow, so they stay sharp.
- **Tap targets are at least 56px** (`min-h-tap`). The Score screen's player tiles use the compact
  `Stepper` (56px buttons, strokes and putts side by side) so a whole foursome fits on a phone.
- **No new text on Home, ever, unless the owner explicitly asks for it.** Home is only the logo,
  FIONA, GOLF, the champions ribbon (the owner asked for it), the four icon tiles with their
  one-word labels, and the profile picture. No
  headlines, prompts, buttons or links (no "Join a round"): joining lives on Score and Board.
- **No redundant buttons on Home.** Never repeat there what the menu already does (Play starts a
  round or opens your card).
- **Buttons are written in normal capitalization** ("Join the round"), `body font-semibold`; all-caps `label`
  is for small section headings only.
- **Leaderboard tags each have their own color**, drawn as an outline (`tag-outline` in `app/globals.css`:
  a thin colored border and colored words; in light mode a pale tint with dark words), so a glance tells them apart:
  FIONA is neon (the Fiona spot), CUP is amber, BAR TAB is violet (`bar-tab`),
  SKIN DEALER is mint (`skins`), SNIPER is sky blue (`pin`), SNAKEBIT is orange
  (`snake`), HUSTLER is silver (`hustler`). Each also has its own icon.
  A new tag gets a new color token from the owner.
- **Color never carries meaning alone.** Always pair it with a shape or a word.
- **The logo** is the thin neon flamingo (`public/fiona-logo.svg`, drawn by `LogoMark` in
  `app/components/logo-badge.tsx`). It sits straight on the app background: no badge, no
  circle behind it. The app icons (`app/icon.png` 512px, `public/icon-192.png`,
  `app/apple-icon.png` 180px) fill the whole square with `#111111` (no white edges) under an even
  green grass speckle (`go`), with a soft shadow under the flamingo's line, and keep the flamingo
  inside the safe middle area.
  `app/manifest.ts` lets phones add the app to the home screen. The name under the icon is FIONA
  (`short_name` there and `appleWebApp.title` in `app/layout.tsx`).
