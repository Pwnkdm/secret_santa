# THE SECRET FILES 2026

> **Everyone has a secret. Everyone is a suspect.**

**THE SECRET FILES 2026** is an interactive, Christmas-themed detective mystery game show built with **Next.js (App Router)**, **Tailwind CSS**, **Framer Motion**, **MongoDB**, and **Socket.IO**. Designed for a 45–60 minute live office Secret Santa party with **14 Detectives**, it turns gift-giving into a synchronized multi-screen investigation combining real team photographs, live mobile guessing games, puzzles, wax-sealed challenges, and a dramatic final Secret Santa reveal.

---

## Table of Contents

1. [The Three Application Modes](#the-three-application-modes)
2. [Core Features](#core-features)
3. [The 14 Official Detectives & Photographs](#the-14-official-detectives--photographs)
4. [How to Play (Step-by-Step Party Guide)](#how-to-play-step-by-step-party-guide)
   - [Pre-Event Host Setup](#pre-event-host-setup)
   - [Game 1: The Investigation Begins](#game-1-the-investigation-begins)
   - [Game 2: The Anonymous Witness](#game-2-the-anonymous-witness)
   - [Game 3: Decode the Christmas Clues](#game-3-decode-the-christmas-clues)
   - [Game 4: The Suspect Board](#game-4-the-suspect-board)
   - [Game 5: The Red Envelope](#game-5-the-red-envelope)
   - [Game 6: The Final Verdict](#game-6-the-final-verdict)
5. [Tech Stack & Project Structure](#tech-stack--project-structure)
6. [Getting Started & Running Locally](#getting-started--running-locally)

---

## The Three Application Modes

Every screen stays synchronized in real time via Socket.IO and persists state in MongoDB:

| Mode | Route | Purpose |
| :--- | :--- | :--- |
| **Landing Page** | `/` | Atmospheric entry dossier with quick join inputs and links to all three modes. |
| **Host Command Center** | `/host` | Passcode-protected control room to create a case room, manage photos & decks, import confidential Secret Santa pairs, control timers, reveal answers, and direct the finale. |
| **Player Mode (Mobile)** | `/play` & `/play/[roomCode]` | Phone-friendly interface where participants scan the QR code, claim their official profile, pick a detective codename, submit answers/predictions, and view live standings. |
| **Projector Mode (Big Screen)** | `/projector` & `/projector/[roomCode]` | Widescreen cinema display for the office TV/projector featuring QR check-in, live agent walls, countdowns, dramatic reveals, leaderboards, and the final Secret Santa showcase. |

---

## Core Features

- **Real-Time Multi-Screen Sync**: Host controls immediately update the Projector screen and all 14 Player phones via Socket.IO, with MongoDB persistence so temporary disconnects or refreshes never lose progress.
- **Strict Confidentiality & Anti-Cheat**:
  - Secret Santa assignments (`SecretAssignment`), unrevealed Anonymous Witness owners, and unrevealed Christmas Clue answers are stripped on the server from all Player and Projector payloads until the Host authorizes a reveal.
  - Host API routes and socket channels require a signed JWT (`hostToken`) authenticated via the Host Secret Passcode.
  - Server-side timers automatically lock round submissions when the clock reaches `0` (plus pause/resume/manual lock controls).
- **Locked 14-Detective Identity Protection**:
  - Only the 14 confirmed participants can join a room; arbitrary names are rejected (`HTTP 400`).
  - Duplicate check-ins on a second device are blocked (`HTTP 409`), while original browsers seamlessly reconnect via stored `playerSecret`.
  - Hosts can unlock a participant's check-in (`Reset Check-In`) from the Host Dashboard if someone needs to switch phones.
- **Photo Management Studio**:
  - Real participant photos from `src/assets/` are automatically bundled and shown across check-in, Anonymous Witness reveals, the Suspect Board, Leaderboards, and the Final Verdict.
  - Hosts can upload or replace individual photos (or bulk drop photos) live via `/api/host/[roomCode]/participants/...`, served dynamically from `/api/uploads/[...path]`.
- **Synthesized Sound Effects & Visual Atmosphere**:
  - Procedural Web Audio API sound effects (countdown ticks, lock alerts, dramatic reveal chords, envelope opens, and victory fanfare) with a mute toggle on every screen.
  - Subtle animated snowfall, string lights, wax seals, Polaroid evidence cards, and confetti bursts.

---

## The 14 Official Detectives & Photographs

The single source of truth lives in `src/lib/officialParticipants.js` and `src/data/participants.js`:

1. **Divya** (`Divya Monga.png`)
2. **Dhanu** (`Dhanushree Condareddy.png`)
3. **Karishma** (`Karishma Rajput.png`)
4. **Vidhya** (`Vidya Sudarshan.png`)
5. **Himanshi** (`Himanshi Sharma.jpg`)
6. **Sharesth** (`Sharesth Vij.png`)
7. **Kumkum** (`kumkum.jpeg`)
8. **Pawan** (`pwnkdm.png`)
9. **Manvi** (`Manvi Bhopali.png`)
10. **Prerna** (`prerna.jpeg`)
11. **Pavitra** (`Pavitra Prakash.png`)
12. **Sadiya** (`sadiya_shaikh.jpeg`)
13. **Parry** (`parry_sood.jpg`)
14. **Mehak** (`Mehak guru.png`)

---

## How to Play (Step-by-Step Party Guide)

### Pre-Event Host Setup

1. Open `/host` and create a new room with an **Event Title** and a **Host Secret Passcode** (at least 4 characters). Note your 6-character **Room Code**.
2. **(Optional) Photos**: Open the **14 DETECTIVES** tab to review all 14 profiles. Upload Kumkum's photo (or replace anyone's photo) if available.
3. **Import Secret Santa Assignments**: Open the **Secret Assignments** tab and either:
   - Paste/upload a CSV (`santa,recipient` using exact names from the 14-detective list), **or**
   - Select each recipient's Secret Santa in the **Manual Pair Assignments** builder and click **Save Pairs**.
   - *(Use the **Hide Screen (Privacy)** toggle if projecting your laptop while setting up.)*
4. **Prepare Game 2 Facts**: Open the **Game Decks** tab and add anonymous personal facts for your team members (e.g., *"I once travelled 500 km just to attend a concert."*). Game 3 clues and Game 5 Red Envelopes come pre-loaded and can also be customized here.
5. **Launch Projector**: Click **Open Projector** in the Host header (or open `/projector/<ROOM_CODE>` on the big screen) and toggle fullscreen.

---

### Game 1: The Investigation Begins
- **Goal**: Gather everyone into the room and kick off the mystery.
- **Projector**: Displays the scannable QR code, Room Code, and a live grid of all **14 DETECTIVES** lighting up as they check in.
- **Players**: Scan the QR code (or go to `/play`), tap their own photo/name card, choose a **Detective Codename**, and tap **Accept Case & Enter**.
- **Host**: Once everyone is checked in, click **Start 5s Dramatic Countdown** to officially open the investigation.

### Game 2: The Anonymous Witness
- **Goal**: Guess which colleague each anonymous personal fact belongs to.
- **Host**: Select Game 2, then click **Launch** next to any fact in your deck.
- **Players**: Read the Witness Statement and tap the suspect's photo on their phone before the countdown locks. You can change your pick until time expires.
- **Reveal**: Host clicks **Reveal Witness & Score**. The Projector unveils the true detective's photograph and awards points (`100 pts` default) to everyone who guessed correctly.

### Game 3: Decode the Christmas Clues
- **Goal**: Solve 5 styles of holiday puzzles—Emoji Ciphers, Christmas Riddles, Word Scrambles, A=1 Number Codes, and Missing-Letter Redactions.
- **Host**: Launch a clue from the deck. If the room is stumped, click **Release Hint** to reveal the clue hint on all screens (answers after a hint award 80% points).
- **Players**: Type the decoded answer on their phone before the timer locks. Matching is case-insensitive and punctuation-tolerant.
- **Reveal**: Host clicks **Reveal & Score** to display the solution and winning detectives.

### Game 4: The Suspect Board
- **Goal**: The main event! Predict who is whose Secret Santa.
- **Host**: Set the prediction timer (e.g., `300–480` seconds) and click **Open Suspect Board Predictions**.
- **Players**: View the list of colleagues on their phone, tap each recipient, and pick who they suspect is their Secret Santa from the photo picker, then tap **File Suspect Board Dossier**.
- **Scoring & Confidentiality**:
  - When the timer ends (or Host clicks **Lock Now**), click **Score Predictions (Keep Pairs Secret)**. Every player earns `+100 pts` per correct match and sees how many they got right, while the actual Secret Santa pairs **remain completely hidden** until Game 6!
  - *(An optional **Authorize Pair Reveal** button exists if the Host explicitly chooses to reveal pairs during Game 4 instead.)*

### Game 5: The Red Envelope
- **Goal**: Break the tension with live party spotlight challenges and bonus points.
- **Host**: Click **Draw Random Seal** (or pick any numbered seal). Optionally enable **Auto-pick performer** to randomly spotlight one of the checked-in detectives on the Projector.
- **Challenge Types**: Office Imitation, Christmas Carol, 3-Clue Colleague Guess, Declassified Office Incident, Golden Compliment, Bonus Riddle, and Victory Dance.
- **Points**: Use the **Award Bonus** bar right below the envelope to grant bonus points to performers or winners in real time.

### Game 6: The Final Verdict
- **Goal**: Crown the top detectives and declassify every Secret Santa match one by one.
- **Host Manual Sequence**:
  1. **Step 1 — Show Final Leaderboard**: Full final standings.
  2. **Step 2 — Announce Top 3 Detectives**: Animated podium reveal with confetti and fanfare.
  3. **Step 3 — Start 5s Reveal Countdown**: Suspenseful vault-unlock countdown.
  4. **Step 4 — Reveal Next Secret Santa Pair**: Click repeatedly to reveal each Secret Santa → Recipient pair manually one by one with both real photographs and celebration animations!

---

## Tech Stack & Project Structure

- **Framework**: Next.js 16 (App Router) + React 19
- **Styling & Motion**: Tailwind CSS v4, Framer Motion, Lucide React, `canvas-confetti`, `qrcode.react`
- **Database & Real-Time**: MongoDB + Mongoose, Socket.IO (`server.mjs` unified HTTP + WebSocket server)
- **Auth & Parsing**: JWT (`jsonwebtoken`), `crypto.scryptSync`, `csv-parse`, `qrcode`

```text
├── server.mjs                    # Unified Next.js + Socket.IO server
├── next.config.mjs               # Next.js configuration
├── src/
│   ├── app/
│   │   ├── page.jsx              # Landing page (/)
│   │   ├── host/page.jsx         # Host dashboard (/host)
│   │   ├── play/                 # Mobile player mode (/play & /play/[roomCode])
│   │   ├── projector/            # Big-screen mode (/projector & /projector/[roomCode])
│   │   └── api/                  # Next.js Route Handlers (rooms, host, player, uploads, health)
│   ├── assets/                   # Official participant photographs
│   ├── components/
│   │   ├── common/               # SnowfallOverlay, ParticipantAvatar, CountdownTimer, Leaderboard, SoundToggle
│   │   ├── games/                # SuspectBoardView, RedEnvelopeAnimation, FinalVerdictView, GameMetadata
│   │   ├── host/                 # HostDashboard, ParticipantManager, SecretAssignmentsManager, GameDecksManager
│   │   ├── player/               # PlayerInterface
│   │   └── projector/            # ProjectorInterface
│   ├── data/participants.js      # Bundled 14-detective photo configuration
│   ├── hooks/useCountdown.js     # Server-offset-synced countdown timer hook
│   ├── lib/                      # DB connection, JWT auth, Mongoose models, state sanitizer, timer manager
│   └── utils/                    # API client, Socket.IO client factory, Web Audio SFX engine
```

---

## Getting Started & Running Locally

### Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **MongoDB** running locally on `127.0.0.1:27017` (or a remote MongoDB connection string)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

Copy `.env.example` to `.env` and adjust values if needed:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/secret_files_2026
JWT_SECRET=change-this-secret-in-production
```

### 3. Run the Application

- **Development**:
  ```bash
  npm run dev
  ```
- **Production Build & Start**:
  ```bash
  npm run build
  npm run start
  ```

Open **http://localhost:3000** in your browser.

> **Party Wi-Fi / Cloudflare Tunnel Tip**:
> - **Local Wi-Fi**: Open `/host` and `/projector` using your computer's LAN IP (e.g., `http://192.168.1.42:3000/host`) so the QR code points to your LAN IP.
> - **Cloudflare Tunnel** (recommended for external phones): Run `npm run build` then `npm run start` (or `npm run dev`), and in a second terminal run:
>   ```bash
>   cloudflared tunnel --protocol http2 --url http://localhost:3000
>   ```
>   Open the generated `https://*.trycloudflare.com/host` URL — QR codes, API calls, and Socket.IO sync will automatically use that public HTTPS origin.
