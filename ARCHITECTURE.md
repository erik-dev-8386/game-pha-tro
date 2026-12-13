# ARCHITECTURE — Mực Ơi Đừng Dậy (Game Gọi Tên Ngẫu Nhiên)

## Overview
A standalone, zero-dependency classroom interactive random-name-picker web game inspired by **"Mực ơi đừng dậy"** (chú chó Mực sleeping in a Vietnamese schoolyard surrounded by chibi students). Runs both directly via `file://` (opening `index.html`) and over any static HTTP server.

## Directory Structure
```text
muc-oi-dung-day/
├── ARCHITECTURE.md          # Module boundaries and design conventions
├── .agent_scratchpad.md     # Agent task tracking
├── index.html               # Game stage, schoolyard scenery, SVG Chó Mực, modals, HUD
├── css/
│   └── style.css            # Thick-outlined cartoon schoolyard theme, animations, responsive layout
└── js/
    ├── sound.js             # Web Audio API sound effects (tiptoe, stir, rubber-chicken squeak, bark, win)
    ├── storage.js           # State persistence (students, attendance, questions, settings)
    ├── import.js            # Zero-dependency .xlsx / .csv / .txt file & Excel paste parser
    ├── sprites.js           # Deterministic chibi Vietnamese student SVG generator & comic bubbles
    └── app.js               # Game loop, suspense/panic/chase animations, UI & modal bindings
```

## Design Rules
- **No external runtime dependencies or ES modules**: Plain `<script defer>` tags in `index.html` attaching to `window.MucGame` namespace so teachers can open `index.html` directly from Explorer without CORS issues.
- **State management**: Pure helper functions with explicit state object (`MucGame.Storage`) synced to `localStorage`.
- **Guard clauses**: Early returns for empty/all-absent rosters, concurrent spin requests, or missing audio context.
