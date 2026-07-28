# Study Room Matcher

**Live app:** https://study-room-matcher-2acb854c.base44.app
**Repo:** https://github.com/ultrletech/study-room-matcher

Study Room Matcher solves a problem every university student knows: you want to study with others, but you don't know who's free, when, or how to actually organize it. Students post the days/times they're free, and the backend automatically matches overlapping availability into real study groups — complete with a live group chat and voice/video calls, so the group can actually coordinate and meet.

Built for Base44's Dev Build-Off, and designed to keep growing into a real product for universities like KNUST, UG, UCC, UDS, and GIMPA.

---

## The problem

Most students want to join a study group but don't know who to approach, how to approach them, or whether the timing will even work out. Study Room Matcher removes that friction entirely — post your free time, get matched automatically, and start coordinating immediately in a dedicated group chat.

---

## How the backend works

This app is built entirely on Base44's backend (created via `npx base44 create`, deployed via `base44 deploy`), and uses **five** of Base44's backend capabilities:

### 1. Authentication & user management
Custom email/password signup with OTP email verification, built directly on `base44.auth` (`register`, `verifyOtp`, `loginViaEmailPassword`, `me`, `isAuthenticated`, `logout`). Every piece of data in the app — availability, profiles, group membership — is tied to a real authenticated user.

### 2. Database / entities
Four core entities model the whole system:
- **`Availability`** — a student's free time slot (day, real calendar date, fixed time window, and a reference to the group it's matched into, if any)
- **`StudyGroup`** — a formed group (members, date, time slot, and lifecycle status: `active`, `completed`, or `disbanded`)
- **`Profile`** — a student's public profile (display name, course, year, bio, study style, avatar) shown to groupmates
- **`Message`** — chat messages scoped to a specific study group

### 3. Backend functions
A custom serverless function (`match-groups`) contains the app's core logic — a real matching algorithm, not just CRUD:
- Buckets all unmatched availability by exact date + time slot
- Forms a new group when 2+ students share a slot
- **Merges late joiners into an already-active group** for the same date/slot instead of creating duplicates
- Runs under the service role so it can read and write across every student's records, not just the caller's

### 4. Real-time subscriptions
Group chat is powered by `base44.entities.Message.subscribe()` — messages appear live for every group member with zero polling and zero manual refresh, confirmed working bidirectionally between separate logged-in accounts.

### 5. (Bonus) Third-party integration
Chat includes a one-click voice/video call button (Jitsi Meet), letting matched students move from text to a live call without leaving the flow.

---

## Key features

- 🔐 Full auth flow with email verification
- 🧑‍🎓 Rich student profiles with unique display names (server-side collision check)
- 🤝 Real matching algorithm grouping by real calendar date + time slot
- 💬 Real-time group chat (WebSocket-backed, not polling)
- 📞 One-click voice/video calling per group
- 📅 "Add to Calendar" links generated from real session dates
- 🚪 Leave-group flow with automatic disbanding when a group drops below 2 members
- 🎉 Match celebration animation on a successful match
- 📱 Mobile-responsive throughout

---

## Tech stack

- **Backend:** Base44 (entities, backend functions, auth, real-time subscriptions) — Deno runtime
- **Frontend:** React + Vite, Tailwind CSS, shadcn/ui components
- **Calls:** Jitsi Meet (embedded via link, no infrastructure required)
- **Deployment:** Base44 CLI (`base44 deploy`)

---

## Running locally

```bash
npm install
npm run dev
```

Deploying:
```bash
npm run build
base44 deploy
```

---

## Roadmap

This was built in ~6 days for the Dev Build-Off, with a genuine intent to keep developing it into a real product for Ghanaian university students. Planned next: auto-completing sessions after their time passes with a keep/disband prompt, PWA installability, and richer group discovery.

---

<<<<<<< HEAD
Built by Andrew Sam.
=======
Built by Andrew Sam.
>>>>>>> 183fc65522abd9f8cc0af95f0106e2d7a24e0f78
