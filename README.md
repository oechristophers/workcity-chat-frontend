# Workcity Chat Frontend

Modern realtime messaging client built with **Next.js 14 App Router, TypeScript, TailwindCSS, shadcn/ui, Socket.IO**, and an opinionated state architecture.

## Highlights

- Optimistic text + media messages (instant local render with attachment spinners)
- Accurate online / offline presence & idle fallback
- Per‑message read receipts (single ✓ sent, double ✓✓ read)
- Typing indicators (debounced, auto-expire)
- Unread badge synchronization (header bell + conversation list unified)
- Token‑based authentication with auto login after register & graceful logout
- Toast feedback for auth + profile lifecycle (login, register, logout, profile save, password change)
- Dark / Light theme toggle (persisted via context)

## Quick Start

```bash
npm install
npm run dev
```

Backend expected at: `http://localhost:5000` (configure via env / proxy as needed).

## Environment (Optional)

Create `.env.local` for overrides (example):

```
NEXT_PUBLIC_API_BASE=http://localhost:5000
```

## Project Structure

```
app/                # Route segments (inbox, chat/[id], auth pages, profile)
components/         # Reusable UI + chat primitives (MessageBubble, ConversationList, etc.)
components/ui/      # shadcn/ui extracted components
context/            # Auth, Chat, Theme providers
hooks/              # useSocket, useAuth, useNotifications
lib/                # API wrappers (api.ts), chat facade, file upload helpers
```

## Key Concepts

### Chat State (`ChatContext`)

Central source for:

- Conversations list (ordered by last message, auto refresh on new events)
- Active conversation messages (paged loading + older pagination)
- Message sending (text & media) with optimistic insertion
- Read receipts & typing state
- Presence overlay (online map keyed by userId)

### Optimistic Media Flow

1. User selects files → local object URLs created.
2. `sendMessageWithUploads` inserts a `temp-*` pending message with attachments flagged `{ uploading: true, _temp: true }`.
3. Files upload (HTTP) → server message create → socket broadcast authoritative message.
4. Pending message replaced via matching logic (sender + content or media-only fallback) and spinners removed; receipts progress from dot (uploading) → ✓ / ✓✓.

### Presence Integration

- Backend emits `presence { userId, online }` on connect/disconnect & idle sweep.
- Client requests snapshot (`check_presence`) after conversations load for backfill.
- UI displays live status pill next to 1:1 partner.

### Unread Handling

- Socket `unread:update` events adjust conversation badges (delta or absolute).
- Opening a conversation clears its unread locally immediately (snappy UX) + emits `mark_read` to backend.
- Global `conversation:read` event keeps header bell & list consistent.

### Read Receipts

Status derivation on client:

- `pending`: Optimistic message not yet confirmed
- `sent`: Server confirmed; not fully read by all others
- `read`: All other participants present in `readBy`

### Error & Feedback UX

- Toasts (sonner) for auth/profile operations.
- Silent handling of token expiry during logout race to avoid noisy errors.

## UI Conventions

| Element          | Behavior                                           |
| ---------------- | -------------------------------------------------- |
| MessageBubble    | Uniform media sizing; uploads show spinner overlay |
| ConversationList | Instant unread clear on click                      |
| NotificationBell | Aggregated unread count (sums map)                 |
| AuthForm         | Zod validation + inline + toast feedback           |

## Development Workflows

- Add new socket events: extend typing in `useSocket` & handle in `ChatContext` effect.
- Add new message fields: update mapping in `ChatContext.loadMessages`, optimistic builder, & server broadcast parser.
- Theming: predominantly Tailwind utility classes; adapt via CSS variables / shadcn config.

## Testing Suggestions (Manual)

1. Open two browsers (different accounts) → verify presence toggles.
2. Send media (images, video, docs) with poor network → observe optimistic placeholder and spinner replacement.
3. Mark read by viewing conversation in second browser → sender ticks advance to double.
4. Logout → ensure no further conversation refresh calls (no 401 spam) + toast displayed.

## Future Enhancements

- Virtualized message list (large conversation performance)
- Finer presence states (idle vs offline) surfaced in UI
- Inline retry for failed (`error`) messages
- Progressive image decoding & blur preview
- Keyboard shortcuts (global command palette)

## Deployment Notes

- Configure `next.config.js` `images.remotePatterns` for storage domains (e.g. `storage.googleapis.com`).
- Set `NEXT_PUBLIC_API_BASE` for production API origin.
- Prefer edge caching for static assets; WebSocket upgrade must reach Node runtime.

## Accessibility & Performance

- Semantic buttons/links, reduced motion compatible (can add motion guard)
- Optimistic rendering minimizes perceived latency; background uploads off main thread
- Further improvements: prefetch active conversation participants & use React Server Components for static profile data

---

Maintained with a focus on smooth real‑time collaboration, low perceived latency, and predictable state transitions.
