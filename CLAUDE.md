# Triunfo — Multiplayer Card Game

## Stack
- **Backend:** Node.js + Express + Socket.IO (in-memory, no DB)
- **Frontend:** Vanilla JS + CSS (no React, no build step)
- **Structure:** npm workspaces monorepo

## Project Layout
```
triumph/
├── start.sh / stop.sh          # ./start.sh [port=3000]
├── shared/
│   ├── constants.js            # suits, ranks, cardsForRound()
│   ├── scoring.js              # scoring logic
│   └── validation.js           # play validation
├── server/
│   ├── index.js                # Express + Socket.IO entry
│   ├── socketHandlers.js       # event handlers
│   ├── RoomManager.js          # room create/join
│   ├── GameEngine.js           # state machine + game logic
│   ├── Deck.js                 # deck creation/shuffle
│   ├── BotPlayer.js            # bot AI
│   └── BotGameManager.js       # bot game orchestration
└── client/
    ├── index.html
    ├── css/style.css
    └── js/
        ├── app.js / socket.js / state.js / sound.js / i18n.js
        └── screens/ + components/
```

## Game Rules
- 2–10 players, 2 standard decks (104 cards, no jokers)
- **20 rounds:** 1,2,3…10,10,9,8…1 cards per player
- Dealer rotates left each round; plays in the round too
- **Must follow suit** if possible
- Trump beats all other suits; last bidder has no restriction
- **Scoring:** hit = 10 + 5×tricks | miss = −5×|diff|
- 2 identical cards in same trick → first played wins

## State Machine
```
LOBBY → DEALING → BIDDING → PLAYING → TRICK_COMPLETE
            ↑                               |
            |                        more tricks? → PLAYING
            |                        no → ROUND_SCORING
            └──────── next round ──────────┘
                      (round 19 → GAME_OVER)
```

## Socket Events
**Client→Server:** `create-room` `join-room` `start-game` `place-bid` `play-card` `next-round` `new-game`

**Server→Client:** `room-created` `room-joined` `player-joined` `player-left` `round-start` `bid-update` `play-update` `trick-won` `round-end` `game-over` `error`

Server sends `validCardIds` with `play-turn` so client only highlights legal cards.

## Key Constraints
- Card limit: 10 players × 10 cards = 100 of 104 — always ≥4 left to flip trump. Validate in `startRound()`.
- Duplicate card IDs: `hearts-A-0` vs `hearts-A-1`
- No DB — server restart loses all games (acceptable)
- Room codes: 4 uppercase letters, random
