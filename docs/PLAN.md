# Fiona Golf plan
The app is called Fiona Golf. Its big day is the Fiona Cup, the annual round on Dec 27: highest net score carries Fiona, a pink flamingo driver headcover, for the year. Lowest net score wins the Cup.

## Rounds and players
- Each round is set up as either the **Fiona Cup** (one per year) or a **regular round** (any day of the year, as many as you like).
- Any number of players, 4 to a foursome, in as many foursomes as needed.
- Each phone has its own current round: the round it joined, or the newest one it started or (signed in) played in. A phone with no rounds of its own sees the newest round. Join finds any round that is on by its code, so a solo round never takes over the group's round. Starting a new round can copy the last round's players and foursomes.
- The Fiona spot, Results' Fiona carrier and the Hall of Fame and Shame are for Fiona Cup rounds only. Regular rounds use the same scoring and side games.

## Scoring
- Net stroke play at 100% of course handicap.
- Course handicap = Handicap Index x (Slope / 113) + (Course Rating - Par), rounded. Players with no index get a manual course handicap (90% of their average score over par, capped at 36).
- Strokes go on holes by stroke index (1 = hardest); second strokes above 18.
- No hole counts worse than net double bogey (par + 2 + strokes received).
- Ties are broken on the back 9, then the last 6, last 3 and 18th hole, all net.
- In a Fiona Cup round, the Fiona spot is whoever currently has the highest net total. On the leaderboard that player gets the pink glow and a FIONA tag.

## Side games (each can be switched on or off in Setup)
- Skins: lowest unique net score on a hole wins it; ties carry over.
- Closest to the Pin on every par 3.
- Snake: the last player to three-putt holds it at the end.
- 2-man best ball Nassau inside each foursome (optional).
- Beer Putt: once a player is on the green, others in the same foursome can call Beer Putt before the first putt. The player must hole out in 2 strokes or fewer, with no gimmes. If they make it, each caller owes them 1 beer. If they miss, they owe each caller 1 beer. Track it in a Beer Bank (won, owed, net, and a settle-up list per pair). The app reads made or missed from the putts on the scorecard, so nobody has to say. It never changes golf scores.

## Leaderboard tags
Each tag has its own color and icon so players are easy to spot. A side game's tag shows only when that game is on.
- FIONA (pink, the Fiona spot, Cup only)
- CUP (amber, the leader, Cup only)
- BAR TAB (violet): whoever owes the most Beer Putt beers
- SKIN DEALER (mint): the most skins
- SNIPER (sky blue): the most par 3s won in Closest to the Pin
- SNAKEBIT (orange): whoever holds the snake right now
- HUSTLER (silver): the team that is up overall in each Nassau match

## Screens (version 1)
Home, Join (4-digit code and pick your name), New round in three steps (round and course, with course search that fills in the tees and all 18 holes; players; side games; anyone can start one), a bottom menu (Score, Board, a big Play button in the middle that opens your card or starts a round, Games, Settings) with Settings for the round in progress and the light/dark switch (the admin code only clears scores), Players and Handicaps, Splash screen on launch, Score Entry (spin the tee for the foursome's teeing order, one hole at a time, + and - buttons, stroke dots, putts, side game inputs), Live Leaderboard (tap a player for their scorecard, switch to one scorecard with everyone, or the Feed of moments with emoji reactions), Side Games with the Beer Bank, Scorecards, the Results page (every round played, each with its winners and a story-style wrap-up of the winner, Fiona or last place and every side game), Hall of Fame and Shame (Cup winners and Fiona carriers by year, with a Fame/Shame toggle), Share (a QR code friends scan to open the app).

## Build stages
1. Every screen with fake data and shared components.
2. Supabase database and tables.
3. Setup, players and handicap math with tests.
4. Real score entry.
5. Live leaderboard with Supabase Realtime.
6. Side games and Beer Putt with tests.
7. Results and Hall of Fame and Shame. The organizer finishes the round in Setup: scores lock, Results go up, and in a Cup the winner joins the Hall of Fame and the Fiona carrier the Hall of Shame (reopen to fix a mistake). Past years can be added on the Hall.
8. Polish on a phone in dark and light mode. Every screen is checked in both modes at 360px and 320px wide: 56px tap targets, nothing wider than the screen, no errors. A web app manifest lets phones add Fiona Golf to the home screen.
9. Profiles: sign in with an email code or link, then a photo (a circle), name, nickname, handicap index, a ring color from 8 (no pink), round history and Sign out. The profile picture sits in the header and on Home.
10. Personas: nine playing personalities with adult-humor mini-challenges (Long Ball, Grinder, Sandbagger, Chaos Agent, Grip It and Sip It, Mulligan Merchant, The Hall Pass, Big Swing Energy, Ball Hunter). Picked on the profile, shown to the whole round on the Games screen, some tracked from the scores.

Schedule: test round Dec 23, freeze Dec 25, open the app Dec 26 so Supabase wakes up.
