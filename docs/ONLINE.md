# Online play

Anyone can play anyone, as a guest, from the web page or the desktop app. There are no accounts: each player picks a nickname, which is stored only on their own device (owner decision, 12 Nov 2026).

## Playing a friend (one tap)

1. In any game that can be played online, press **Play a friend** in the bar above the screen. (From the arcade page, **Play a friend** under the shelves does the same without a game picked.)
2. Press **SHARE INVITE LINK**: on a phone it opens the share menu, elsewhere it copies the link. The link always points at the public site, so links made in the desktop app or a local copy work for anyone. The 6-letter code and a QR code are shown too.
3. Your friend opens the link. A **JOIN NOW** card counts down from 5 and joins by itself (they can press it straight away, or Cancel). When they arrive, the game you picked starts for both of you.
4. Got a code or link instead? Paste either into the **Got an invite?** box.

In a 3D world, **DUEL ONLINE** on the world's menu gives the same SHARE INVITE LINK button; the link opens that world and joins the duel.

## Tournaments

Open **Tournaments** under the shelves (or from the Play a friend panel).

- **Host:** pick a game, a format and when it starts, then **CREATE TOURNAMENT** and share the invite link. Anyone who opens it lands in the lobby. Press **START NOW**, or let the start time you picked start it.
- **Formats:** *Arena* (a set number of minutes; you are paired again as soon as you finish; two wins in a row light a streak and each further win is worth double), *Swiss* (a set number of rounds, players on the same points meet, no repeat pairings), *Round robin* (everyone plays everyone) and *Knockout* (lose once and you are out; a tied match goes to the higher seed).
- **Matches:** every match is a score duel on one of the solo cabinets: both players play the same level from the same random seed with the same clock, and the higher score wins (lower for games where low is better). Win 2 points, draw 1, bye 2. Ranking: points, then wins, then total score.
- **Lobby:** live standings (green ready, yellow playing, red knocked out, grey offline), your current match, chat, and a podium plus **Copy results** at the end.

How it works without a server: **the host's browser runs the tournament.** Every player links directly to the host (the same signaling server and WebRTC links as above), never to each other, so players only see the host's address. Honest limits, also shown in the lobby: the host must keep the page open until the end (the page asks before closing); up to 32 players; a player on a strict network may not get in; a player who drops out loses the match they were in and can rejoin under the same name. Rules: `js/online/tourney.js` (tested by `node tests/tourney.test.js`); lobby and networking: `js/tour.js`; multi-guest host link: `PXLink.hub` in `js/online/link.js`.

## Playing with a room code

1. Open **Play a friend** (the link under the shelves).
2. One player presses **INVITE A FRIEND** and sends the link or the 6-character room code (or the QR code) to a friend.
3. The friend opens the link (it joins by itself after a short countdown) or types the code and presses **JOIN**. In a 3D world, the same room box opens from **DUEL ONLINE** on the world's menu.
4. The host picks a game. Both screens start together. There is a chat box and quick emotes in the lobby; it stays open from the **ONLINE · chat** button while you play.

| Kind of cabinet | Online mode | How it works |
|---|---|---|
| 2-player cabinets (145) | **Head to head** | Lockstep: both browsers run the same game from the same random seed and swap only button presses, a few frames ahead. A state hash is compared every 2 seconds; if it ever differs, the players are told. The host is player 1 and, as in local 2-player, owns the mouse: the host's pointer is sent with its buttons. |
| Solo cabinets (399) | **Score duel** | Both players get the same seed and the same round clock, see each other's score live, and the results card names the winner. **SPACE** asks for a rematch. |
| 3D worlds (56) | **World duel** | The worlds run their own engines, so each player plays a round in their own browser and every finished round's score is sent across; when both have finished a round, a banner names the winner. Pick a world in the lobby (both browsers open it and link again by themselves) or press **DUEL ONLINE** on a world's menu. |

No internet server reachable (a school network, a LAN party)? **Swap codes instead** does the same setup by copy-paste or QR code, with no signaling server; it normally only works on one network.

## How it connects

```
host browser ──offer/answer (a few KB, once)──> free PeerJS signaling server <── guest browser
     │                                                                              │
     └───────────── direct WebRTC data channel: buttons, scores, chat ──────────────┘
```

- **Signaling:** the free public PeerJS server (`0.peerjs.com`). It only passes the two connection offers. As soon as the players are linked, both browsers leave it, so nobody else can join the room. Settings: `js/online/config.js`; the connection code shared by the hub and the worlds is `js/online/link.js`. If it is ever down, `node tools/signal-server.js` runs a compatible one with no dependencies.
- **STUN (Session Traversal Utilities for NAT, network address translation):** Google's and Cloudflare's public STUN servers tell each browser its public address. This works for most home networks. Some strict networks (some offices, schools and mobile carriers) block direct links; the lobby says so. A TURN (Traversal Using Relays around NAT) relay would fix that, but every TURN service found needs an account with a provider (checked again 13 Nov 2026), so none is configured.
- **Privacy:** game data never passes through a server. Like any direct link, each browser can see the other's internet address, so the lobby suggests playing with people you know.

## Security

Every input is treated as hostile: names, chat, room codes, copy-paste codes, network messages, scores, saved data and imported files.

- **Strict schemas.** Each data-channel message type has a schema in `js/online/safe.js` (`MSG`). A message with an unknown type, an unknown or missing field, a wrong type, a number out of range, or more than 2 KB is dropped. Keys like `__proto__` and `constructor` are rejected. Signaling-server messages and copy-paste codes have their own schemas; session descriptions must start with `v=0` and ICE (Interactive Connectivity Establishment) candidates must look like one, with no line breaks. Outgoing messages are validated too.
- **Sanitised text.** Names keep letters (any script), digits, spaces, dots, dashes and underscores, 16 at most. Chat is 120 characters at most. Both are Unicode-normalised (NFKC), and control characters, right-to-left overrides, zero-width characters and stacked combining marks ("zalgo") are removed.
- **3D world hand-off.** The hub sends only a world's id and a fresh room code; each browser looks the world up in its own catalogue and opens only the arcade's own world folders. The room is passed to the world through same-site session storage (valid for one minute and read once). An invite link only fills in a room code and shows a JOIN card with a visible 5-second countdown and a Cancel button; it carries no game data.
- **No HTML from people.** Other players' text is only ever shown with `textContent` or drawn on the canvas. `js/net.js` builds its interface with `createElement` and never uses `innerHTML`.
- **Rate limits.** Per connection: 240 messages a second (input runs at 60), chat and emotes at about one every 1.7 seconds with a burst of 4, signaling at 30 a second. A peer that keeps sending bad data is disconnected. 
- **Content Security Policy (CSP).** The hub and the builder carry a policy (`tools/csp.py`) that only runs the site's own scripts plus their exact inline scripts (pinned by SHA-256 hash), blocks plugins, frames and form posts, and limits network calls to the site, the GitHub API, and the signaling server. `python3 tools/csp.py --check` runs in CI (continuous integration).
- **Saved data and files.** The profile, the GitHub username, leaderboard rows and the "My games" shelf are checked when they are read back (only `builder/` links and PNG/JPEG/WebP thumbnails are allowed). Builder imports go through the builder's own `PX.normalize`.
- **No database, no SQL.** There are no accounts and no server-side storage, so there is no SQL (Structured Query Language) or other query language to inject into. Leaderboards are read from GitHub's API and every row is checked.
- **No secrets in the repository.** Everything in `js/online/config.js` is public by design; there are no keys or passwords.
- **Desktop app.** Context isolation, sandbox, no Node.js in pages, no `<webview>`, permission requests denied except fullscreen, pointer lock and clipboard writes, only `https:` links open (in the system browser), and the file server refuses paths outside the app.

Tests: `node tests/tourney.test.js` (pairing, byes, streaks, timeouts and standings for every tournament format), `node tests/tour.e2e.js` (Play a friend link with auto-join, then a 4-browser round robin and a 1-minute arena through a local signaling server), `node tests/safe.test.js` (sanitisers and schemas, 100+ checks), `node tests/net.test.js` (lockstep determinism of every online 2-player cabinet), `node tests/online.e2e.js` (two real browser tabs link through a local signaling server, chat, play a lockstep game and a score duel, hand a 3D world to both players, link from a world's own menu, and survive injection attempts; needs Playwright).
