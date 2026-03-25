```
  ████████╗██████╗ ██╗██╗   ██╗███╗   ███╗██████╗ ██╗  ██╗ ██████╗
  ╚══██╔══╝██╔══██╗██║██║   ██║████╗ ████║██╔══██╗██║  ██║██╔═══██╗
     ██║   ██████╔╝██║██║   ██║██╔████╔██║██████╔╝███████║██║   ██║
     ██║   ██╔══██╗██║██║   ██║██║╚██╔╝██║██╔═══╝ ██╔══██║██║   ██║
     ██║   ██║  ██║██║╚██████╔╝██║ ╚═╝ ██║██║     ██║  ██║╚██████╔╝
     ╚═╝   ╚═╝  ╚═╝╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝     ╚═╝  ╚═╝ ╚═════╝
```

> **A real-time multiplayer trick-taking card game — no sign-up, no install, just play.**

---

## What is Triunfo?

Triunfo is a **20-round trick-bidding card game** for 2–10 players, played entirely in the browser. Each round you see your hand, declare how many tricks you think you'll win, then fight for them. Nail your bid exactly and score big. Miss it and pay the price.

The round count follows a pyramid: **1 → 2 → … → 10 → 10 → … → 2 → 1**. The player with the most points after all 20 rounds wins.

---

## Quick Start

```bash
git clone <repo>
cd triumph
npm install
./start.sh          # opens on http://localhost:3000
./start.sh 8080     # custom port
./stop.sh           # tear down
```

Open your browser, pick a name, create or join a room. That's it.

---

## Game Rules at a Glance

| Topic | Rule |
|---|---|
| Players | 2 – 10 |
| Decks | 2 standard decks, 104 cards (no jokers) |
| Rounds | 20 total — 1,2,3…10,10,9,8…1 cards per player |
| Dealer | Rotates left each round; participates in play |
| Trump | One card is flipped after dealing to set the trump suit |
| Follow suit | You **must** follow the led suit if you have it |
| Trump beats | Trump cards beat all non-trump cards |
| Identical cards | When two identical cards land in the same trick, the **first played wins** |

### Scoring

```
Exact bid  →  +10 + (5 × tricks won)
Wrong bid  →  −5 × |bid − tricks won|
```

| Bid | Won | Score | Note |
|-----|-----|-------|------|
| 5   | 5   | **+35** | 10 + 25 |
| 0   | 0   | **+10** | 10 + 0  |
| 3   | 5   | **−10** | −5 × 2  |
| 5   | 0   | **−25** | −5 × 5  |

Scores accumulate across all 20 rounds. Going negative is very much possible.

---

## Features

### Core Gameplay
- Real-time multiplayer via **Socket.IO** — no page refresh, no polling
- Full turn enforcement: bidding order, trick leadership, suit-following validation
- Dealer rotation and correct bidding order (dealer's left bids first, dealer bids last)
- Trump flip from the remaining deck after dealing
- Automatic win detection after the final round

### Play vs. Bots
Take on AI opponents without waiting for human players. Choose how many bots and their difficulty:

| Level | Bidding strategy | Play strategy |
|-------|-----------------|---------------|
| **Easy** | Random 0–2 | Random valid card |
| **Medium** | Counts trump + high cards | Plays high to win, low to duck |
| **Hard** | Weighted hand evaluation + avoids sum = total | Strategic card preservation, tracks trick state |

### Reconnection & Resilience
- Players who drop mid-game automatically **rejoin** by name when they reconnect
- If the **host disconnects**, the role transfers instantly to the next connected player
- Disconnected players are shown a visual banner on reconnect so they know it's their turn
- The game **never stops** waiting for a ghost: disconnected players auto-play after a timeout

### 10 Deck Styles
Switch the visual theme of your cards without reloading:

`Classic` · `Filigree` · `Animated` · `Retro` · `Futuristic` · `Animals` · `Nature` · `Astronomy` · `Architecture` · `Mythology`

Dark deck styles automatically adapt when light mode is active to preserve text contrast.

### Bid Suggestion Engine
Before placing your bid, a built-in hand analyzer shows:
- Trump card count and quality
- High non-trump cards (J, Q, K, A)
- A suggested bid with reasoning ("Strong trump → bid aggressively", "Unbalanced hand → play safe")

### Sound System
Fully synthesized audio via the **Web Audio API** — no external files, no CDN:
- Background music with rotating tracks
- Per-event SFX: deal shuffle, bid placed, trick won/lost, rival trump, reconnect chime, win/lose fanfare
- Independent volume sliders for **music** and **SFX**
- Graceful fallback on browsers without Web Audio support

### Emotes
Send quick reactions during the game with one click: 👏 😱 😂 😤 🎉 💀 🤔 👋 — they float over the board for everyone to see.

### Round History Table
An expandable in-game table shows every round's bids, tricks won, and scores for all players. The current round is highlighted. Useful for reading the table and deciding how aggressively to bid.

### Tab Notifications
When it's your turn and the browser tab is in the background, the title changes to **"🎯 Your Turn — Triunfo"** so you never miss it.

### Statistics (Local)
Your personal stats persist in `localStorage` across sessions:
- Games played / won / win rate
- Bid accuracy percentage
- Best single-game score
- Longest winning streak
- Total tricks won

### Responsive & Mobile-Ready
- Overlapping hand cards with horizontal scroll on small screens
- Compact seat grid
- Touch-friendly card play (drag support)
- Sticky bid panel at the bottom on mobile

### i18n — Spanish & English
Every string in the UI is translated. Switch languages without reloading. The preference is saved locally.

---

## Architecture

```
triumph/
├── start.sh / stop.sh          # ./start.sh [port=3000]
├── shared/
│   ├── constants.js            # suits, ranks, cardsForRound()
│   ├── scoring.js              # scoring logic
│   └── validation.js           # play validation (both server & client use this)
├── server/
│   ├── index.js                # Express + Socket.IO entry point
│   ├── socketHandlers.js       # event handlers
│   ├── RoomManager.js          # room create / join / quick-join
│   ├── GameEngine.js           # state machine + all game logic
│   ├── Deck.js                 # deck creation and shuffle
│   ├── BotPlayer.js            # bot AI (Easy / Medium / Hard)
│   └── BotGameManager.js       # bot game orchestration
└── client/
    ├── index.html
    ├── css/style.css
    └── js/
        ├── app.js              # entry, screen routing
        ├── socket.js           # all Socket.IO event handlers
        ├── state.js            # client-side game state
        ├── sound.js            # Web Audio API synthesis
        ├── i18n.js             # translations (es / en)
        └── screens/ + components/
```

**State machine:**
```
LOBBY → DEALING → BIDDING → PLAYING → TRICK_COMPLETE
            ↑                               │
            │                        more tricks? → PLAYING
            │                        round over → ROUND_SCORING
            └──────────── next round ───────────┘
                          (after round 19 → GAME_OVER)
```

**Tech stack:**
- Backend: Node.js · Express 4 · Socket.IO 4
- Frontend: Vanilla ES6 JS · CSS3 · Web Audio API
- No database — all state is in-memory (server restart clears rooms)
- No build step — static files served directly

---

## Socket Event Reference

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `create-room` | `{name}` | Host creates a multiplayer room |
| `join-room` | `{code, name}` | Join by 4-letter room code |
| `quick-join` | `{name}` | Join a random waiting room |
| `start-game` | — | Host starts the game |
| `place-bid` | `{bid}` | Player bids a number of tricks |
| `play-card` | `{cardId}` | Player plays a card |
| `next-round` | — | Host advances to next round |
| `new-game` | — | Host resets (same room) |
| `emote` | `{emoteId}` | Send a floating emote |
| `play-vs-bots` | `{botCount, difficulty, deckStyle}` | Start a single-player bot game |

### Server → Client

| Event | Description |
|-------|-------------|
| `room-created` | Room created; includes 4-letter code |
| `room-joined` | Confirmed join; `reconnected` flag if returning |
| `round-start` | Hand dealt; trump card revealed; bidding begins |
| `bid-update` | A bid was placed; includes next bidder |
| `play-update` | A card was played; includes `validCardIds` for the next player |
| `trick-won` | Trick complete; winner announced |
| `round-end` | Round over; per-player score breakdown |
| `game-over` | All 20 rounds complete; final standings |
| `player-joined` / `player-left` | Lobby roster updates |
| `player-emote` | Emote to display over a seat |
| `error` | Server-side error message |

---

## License

MIT
