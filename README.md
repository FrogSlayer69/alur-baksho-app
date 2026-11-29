# Alur Baksho V2 🥔📦

> **Cook your potatoes together.** An upgraded social storytelling & private crew platform powered by **Netlify** and **Supabase** (PostgreSQL + Row Level Security + Storage + Realtime + Edge Functions).

- **Live V2 App:** https://alur-baksho-app.netlify.app
- **GitHub Repository:** https://github.com/FrogSlayer69/alur-baksho-v2

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/FrogSlayer69/alur-baksho-v2)

---

## What's New in Alur Baksho V2

1. **Compact `"Let me cook"` Bar + Cook Your Potato Composer & Direct Image Uploads** — Home opens straight to stories with a compact Facebook-style **`🥔 Let me cook`** bar (smooth reveal transition on desktop, instant zero-animation toggle on mobile, and configurable in **Settings** via `ab_v2_compact_cook` cookie), plus direct browser image optimization and upload to Supabase Storage (`alur-baksho-v2-media`).
2. **Discord-Style Rich Text Formatting Everywhere** — Posts, nested comments, and Box Chat support `**bold**`, `***bold italic***`, `*italic*`, `__underline__`, `~~strikethrough~~`, `||spoilers||`, `` `inline code` ``, syntax-highlighted fenced code blocks (`` ```js ``, `` ```c ``, `` ```py ``, etc. with one-click Copy), `#` / `##` / `###` headings, `-#` subtext, `>` / `>>>` blockquotes, `-` / `1.` lists, and `[links](https://...)`.
3. **Tenor GIFs & Stickers in Box Chat** — Search and send vibe-matching Tenor GIFs and transparent Stickers right inside Box Chat (`tenor-v2` Edge Function).
4. **Facebook-Style + Custom Post Reactions** — Every story keeps the classic default reactions (`👍 ❤️ 😂 😮 😢 🔥`) while letting authors attach custom reaction emojis (`🥔 🌶️ 💀 😍 ✨`) when cooking a post.
5. **React, Comment, Share, & Save** — Full 4-button action bar on every post with deep-link sharing (`?post=<id>`) and personal Saved Potatoes bookmarking.
6. **Nested Comments (Collapsed by Default)** — Reply to any comment; nested threads stay neatly tucked behind `"View X replies"` until expanded.
7. **Hidden Anonymous Commenting** — A discreet `⋯` toggle inside the comment input unlocks anonymous commenting for sensitive notes, masked at the Postgres view layer (`public.v2_comments_feed`) so commenter identities are never exposed over the network.
8. **Private Boxes (Max 10 Created per Chef), YouTube-Style Home Chips, & Recent Boxes** — Create up to 10 private Boxes per chef, jump into them from compact YouTube-style chips on Home, or browse **Recently Navigated Boxes** inside the Box hub.
9. **Baksho Anti-Spam & Same-Network Anti-Bot Shield** — Server-side IP-hashed signup rate limiting, honeypot & bot-timing checks in `register-v2`, plus PostgreSQL `BEFORE INSERT` anti-spam/anti-flood triggers across Boxes, Posts, Comments, Box Chat, and Invites.
10. **Smart Username Search (Previously Viewed & Searched Chefs)** — Opening username search shows only chefs you previously viewed or invited (rather than dumping the entire user directory), while typing searches usernames live.
9. **Box Privacy + Facebook-Style Home Feed Algorithm** — Box stories stay strictly visible only inside their respective Box to members, while Global Home stays clean and ranks stories from Box-mates ("friends") and viral top-reaction posts first.
10. **Live Realtime Box Group Chat + Messenger Seen/Unseen Receipts** — Every Box includes real-time group chat (`v2_box_messages`) with Messenger-style `✓ Sent · Unseen` status and mini circular `Seen` avatars (`v2_box_chat_reads`), plus a **Read Receipts ON/OFF** privacy toggle in Profile Settings and Settings.
11. **Facebook-Style Active Presence Dots & Forgot Password** — Live WebSocket presence (`v2-global-presence` + `last_seen_at`) lights up green active dots across avatars and Chef Cards, paired with full Forgot Password email recovery and in-app Change Password support.
12. **Username Search, Box Invites, & Single Admin Crown** — Search usernames to invite friends into a Box; each Box has a single Admin who can transfer the Admin role (`v2_assign_box_admin` RPC).
13. **Blurred Floating Chef Card ("Rizz" & Mutuals)** — Tap any user's avatar or name on posts, comments, chat, or members to open a Discord-style blurred modal showing their **Rizz** bio, **Invite to Box** action, and **Mutual Friends & Boxes** (displaying up to 3 pills + `+N more mutual`), while keeping email addresses 100% private.
14. **Mobile-First 5-Tab Bottom Bar & Phone-Optimized Box Workspace** — Dedicated mobile navigation (`Home`, `Box`, `Cook`, `Notifications`, and `Profile`), compact Single-Box banner & 3-column subtabs, viewport-fitted Box Chat (`100dvh`), and automatic mobile badge clearance so bottom controls are never obstructed.
15. **Signature Potato-in-Box Loader & 12 Dual-Color Theme Combinations** — Instant cached `#ff0000` Box + `#DD9220` dotted Potato flash/glaze loader on first load and refresh (floating without a background card box on mobile screens), paired with 1-year cookie-persisted Dark Mode and a **Settings & Themes Studio** featuring 12 curated dual-color palettes (including the default `Potato & Crimson` and the classic V1 `Matcha Sage & Slate` green theme).

---

## Quick Start (Run Locally in 30 Seconds)

No build step is required to run locally:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/FrogSlayer69/alur-baksho-v2.git
   cd alur-baksho-v2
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
2. Open the **SQL Editor** and run [`supabase/migrations/20261129000001_alur_baksho_v2_schema.sql`](supabase/migrations/20261129000001_alur_baksho_v2_schema.sql) followed by [`supabase/migrations/20261129000002_v2_presence_and_read_receipts.sql`](supabase/migrations/20261129000002_v2_presence_and_read_receipts.sql) to create all `v2_*` tables, RLS policies, `v2_comments_feed` view, `v2_assign_box_admin` RPC, `alur-baksho-v2-media` storage bucket, and Realtime publication.
3. Deploy the Edge Functions [`supabase/functions/register-v2/index.ts`](supabase/functions/register-v2/index.ts) and [`supabase/functions/tenor-v2/index.ts`](supabase/functions/tenor-v2/index.ts):
   ```bash
   supabase functions deploy register-v2 --no-verify-jwt
   supabase functions deploy tenor-v2 --no-verify-jwt
   ```
4. Copy [`frontend/js/config.example.js`](frontend/js/config.example.js) to `frontend/js/config.js` (or set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Netlify Environment Variables — `scripts/build-config.sh` injects them automatically at deploy time).

---

## Project Structure

```text
alur-baksho-v2/
├── frontend/
│   ├── index.html                           # Login page + Potato-in-Box loader
│   ├── register.html                        # Instant signup + Rizz + Avatar upload
│   ├── feed.html                            # Home, Boxes, Realtime Chat, Alerts, & Modals
│   ├── assets/css/styles.css                # Roasted Potato & Crimson theme + Dark mode
│   └── js/
│       ├── config.js                        # Public Supabase V2 configuration
│       ├── config.example.js                # Template for custom Supabase setups
│       ├── login.js                         # Login flow
│       ├── register.js                      # Instant signup + photo upload flow
│       ├── feed.js                          # Core V2 social, Box, Chat, & Rizz engine
│       ├── vendor/supabase.min.js           # Vendored @supabase/supabase-js v2
│       └── utils/
│           ├── api.js                       # Supabase client, profile sync, loader helpers
│           ├── auth.js                      # Session guard, avatar chrome, logout
│           ├── image_upload.js              # Client resize + Storage upload
│           ├── theme.js                     # 1-year cookie theme & dark mode sync
│           └── calculate_time_difference.js # Relative timestamps
├── scripts/
│   └── build-config.sh                      # Netlify build-time config generator
├── supabase/
│   ├── functions/register-v2/index.ts       # Instant email-confirmed signup Edge Function
│   └── migrations/20261129000001_alur_baksho_v2_schema.sql
├── ER_DIAGRAM.md                            # V2 Entity-Relationship Diagram
├── netlify.toml                             # Netlify build & security headers config
└── README.md
```
