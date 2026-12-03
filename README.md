# Alur Baksho V2 🥔📦

> **Cook your potatoes together.** An upgraded social storytelling & private crew platform powered by **Netlify** and **Supabase** (PostgreSQL + Row Level Security + Storage + Realtime + Edge Functions).

- **Live V2 App:** https://alur-baksho-app.netlify.app
- **GitHub Repository:** https://github.com/FrogSlayer69/alur-baksho-app

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/FrogSlayer69/alur-baksho-app)

---

## What's New in Alur Baksho V2

1. **24-Hour `"Hot Crisps"` (Ephemeral Stories Strip & Studio)** — Facebook-style horizontal stories strip at the top of Home (`Create crisp` + active chef cards) that auto-expires after **24 hours**, complete with a `9:16` creation studio (photo upload with Cover/Contain fit, 8 gradient backgrounds, multi-layer draggable/resizable text with font/color/pill styles, emoji stickers, and live Tenor Sticker search) plus a segmented auto-advancing viewer.
2. **Email OR Username Sign-In & Password Recovery (`auth-v2`)** — Log in or request a password reset using either your **email address** or **username** without exposing private user emails, plus an in-dialog recovery link unlocker and in-app Change Password support.
3. **Compact `"Let me cook"` Bar + Cook Your Potato Composer & Direct Image Uploads** — Home opens straight to stories with a compact Facebook-style **`🥔 Let me cook`** bar (smooth reveal transition on desktop, instant zero-animation toggle on mobile, and configurable in **Settings** via `ab_v2_compact_cook` cookie), plus direct browser image optimization and upload to Supabase Storage (`alur-baksho-v2-media`).
4. **Discord-Style Rich Text Formatting Everywhere** — Posts, nested comments, and Box Chat support `**bold**`, `***bold italic***`, `*italic*`, `__underline__`, `~~strikethrough~~`, `||spoilers||`, `` `inline code` ``, syntax-highlighted fenced code blocks (`` ```js ``, `` ```c ``, `` ```py ``, etc. with one-click Copy), `#` / `##` / `###` headings, `-#` subtext, `>` / `>>>` blockquotes, `-` / `1.` lists, and `[links](https://...)`.
5. **Lazy-Loaded Realtime Box Chat + Multiline `Ctrl+Enter` + Unread Jump + Hold Actions** — Box chats load on demand with a potato-box loader only when opening a specific Box. Supports `Ctrl+Enter` / `Shift+Enter` multiline messages, a floating **`↓ X unread`** jump-to-bottom pill, Messenger-style `Seen` mini-avatars (with **Read Receipts ON/OFF** privacy toggle), Tenor GIFs & Stickers (`tenor-v2`), and long-press hold (`Bump`, `Edit`, or `Delete`).
6. **Potato-Themed Poke (`🥔 Throw Hot Alu`) & Right-Rail Active Box-Mates** — Toss a sizzling hot Alu at any Box-mate from Box Members, their Floating Chef Card, Notifications (`Throw Alu Back`), or the fixed-height scrollable **Active Box-Mates** card in the right rail.
7. **2-Comment Preview + Nested Replies + Hidden Anonymous Commenting** — Shows at most 2 top-level comments by default (prioritizing most liked/replied or most recent) with `"▾ View X more comments"` expansion, comment `♡ Like`, collapsed nested replies (`"↳ View X replies"`), and a discreet `⋯` anonymous toggle masked at the PostgreSQL view layer (`public.v2_comments_feed`).
8. **Three-Dot (`⋯`) Hover Actions on Notifications** — Hover any notification to mark individual alerts as read or delete them cleanly.
9. **Facebook-Style + Custom Post Reactions, Share, & Save** — Default reactions (`👍 ❤️ 😂 😮 😢 🔥`) plus author-defined custom emojis on every post, deep-link sharing (`?post=<id>`), and Saved Potatoes bookmarking.
10. **Private Boxes (Max 10 Created per Chef), 20 Searchable Environments, Custom Roles, & Optional Admin Approval** — Choose from 20+ Box genres (`Regular Adda`, `University / Versity`, `College`, `School`, `Bangladesh Office`, `Family`, `Gaming Squad`, `Shop / Dokan`, `Mess / Hostel`, etc.) with custom member role badges (`CR`, `Teacher`, `Boss`, `Manager`, `Dad`, `Sister`, etc.), optional Admin Invite Approval, and Messenger-style Join/Leave chat alerts.
11. **`"🍳 Cook Alur Dom"` Live Group Voice, Video, Dual 50/50 Camera, & Screen-Share Calls** — Start a Discord-style WebRTC group call inside any Box from the top-left `⋯` menu, with Host forwarding/kick controls, screen sharing, and `Front`, `Back`, or `Dual 50/50` split camera modes.
12. **Photo Focus Framing, Full Image Lightbox, Author Photo Protection, & Security Gates** — Interactive drag/zoom/rotate focus framing on upload, full-screen image lightbox with `Save Image`, optional author `🛡️ Protect photo` mode (disables Save & activates anti-screenshot blur curtain), and 8 MB / magic-byte / anti-Zalgo Security Gates.
13. **Zero-Trust Super Admin Command Center (`admin.html` / `Ctrl+Shift+A`)** — Locked strictly to the verified Super Admin JWT + PBKDF2-SHA256 Step-Up Vault Passphrase, featuring 14-day interactive analytics charts, device telemetry, permanent Email & IP Firewall bans, user suspensions, live warnings, and full content moderation.
14. **Signature Golden Potato Logo, Potato-in-Box Loader, & 12 Dual-Color Theme Combinations** — Emoji-inspired golden potato logo, `#ff0000` Box + `#DD9220` Potato loader, 1-year cookie-persisted Dark Mode, and 12 dual-color palettes in **Settings & Themes**.

---

## Quick Start (Run Locally in 30 Seconds)

No build step is required to run locally:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/FrogSlayer69/alur-baksho-app.git
   cd alur-baksho-app
   ```

2. **Serve the `frontend/` directory with any static server:**
   ```bash
   # Using Python 3:
   python -m http.server 5500 --directory frontend

   # Or using Node.js:
   npx serve frontend -l 5500
   ```

3. Open **http://localhost:5500** in your browser.

> `frontend/js/config.js` comes pre-configured with the public Supabase project URL and publishable key (`sb_publishable_...`), protected by PostgreSQL Row Level Security (RLS).

---

## Bring Your Own Supabase & Netlify Setup

If you want to host your own independent database and deployment:

1. Create a new project at [supabase.com](https://supabase.com).
2. In **Authentication → URL Configuration**, set **Site URL** to your production URL (e.g., `https://alur-baksho-app.netlify.app`) and add `https://alur-baksho-app.netlify.app/**` under **Redirect URLs**.
3. Run all SQL migrations in [`supabase/migrations/`](supabase/migrations/) in order (`0001` through `0006`) inside the **SQL Editor**.
4. Deploy the Edge Functions [`register-v2`](supabase/functions/register-v2/index.ts), [`auth-v2`](supabase/functions/auth-v2/index.ts), [`tenor-v2`](supabase/functions/tenor-v2/index.ts), [`music-v2`](supabase/functions/music-v2/index.ts), and [`admin-v2`](supabase/functions/admin-v2/index.ts):
   ```bash
   supabase functions deploy register-v2 --no-verify-jwt
   supabase functions deploy auth-v2 --no-verify-jwt
   supabase functions deploy tenor-v2 --no-verify-jwt
   supabase functions deploy music-v2 --no-verify-jwt
   supabase functions deploy admin-v2 --no-verify-jwt
   ```
5. Copy [`frontend/js/config.example.js`](frontend/js/config.example.js) to `frontend/js/config.js` (or set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Netlify Environment Variables — `scripts/build-config.sh` injects them automatically at deploy time).

---

## Project Structure

```text
alur-baksho-app/
├── frontend/
│   ├── index.html                           # Email/Username login + Forgot Password + Link Unlocker
│   ├── register.html                        # Instant anti-bot signup + Rizz + Avatar upload
│   ├── feed.html                            # Home, 24h Crisps, Boxes, Lazy Chat, Alerts, & Modals
│   ├── assets/css/styles.css                # 12 Dual-Color Themes + Dark Mode + Crisps & Responsive UI
│   └── js/
│       ├── config.js                        # Public Supabase V2 configuration
│       ├── config.example.js                # Template for custom Supabase setups
│       ├── crisps.js                        # 24h Hot Crisps strip, 9:16 studio, & segmented viewer
│       ├── login.js                         # Email/Username login & recovery flow
│       ├── register.js                      # Instant signup + photo upload flow
│       ├── feed.js                          # Core V2 social, Box, Lazy Chat, Poke, & Rizz engine
│       ├── vendor/supabase.min.js           # Vendored @supabase/supabase-js v2
│       └── utils/
│           ├── api.js                       # Supabase client, profile sync, loader helpers
│           ├── auth.js                      # Session guard, avatar chrome, logout
│           ├── image_upload.js              # Client resize + Storage upload
│           ├── markdown.js                  # Discord-style rich text & code highlighter
│           ├── theme.js                     # 1-year cookie theme & dark mode sync
│           └── calculate_time_difference.js # Relative timestamps
├── scripts/
│   └── build-config.sh                      # Netlify build-time config generator
├── supabase/
│   ├── functions/
│   │   ├── auth-v2/index.ts                 # Username-or-email login & password reset Edge Function
│   │   ├── register-v2/index.ts             # Anti-bot / IP-rate-limited signup Edge Function
│   │   └── tenor-v2/index.ts                # Tenor GIF & Sticker search proxy Edge Function
│   └── migrations/                          # Ordered V2 PostgreSQL schema, RLS, & trigger migrations
├── ER_DIAGRAM.md                            # V2 Entity-Relationship Diagram
├── netlify.toml                             # Netlify build & security headers config
└── README.md
```
