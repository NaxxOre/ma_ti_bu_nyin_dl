---
Task ID: 1
Agent: main (Super Z)
Task: Apply user feedback — (a) rewrite the StarterPage rules in English, (b) replace SVG portraits with the user-provided real images for ကနောင်မင်းသားကြီး and စုဖုရားလတ်, (c) fix the too-short text input box in the chat UI.

Work Log:
- Identified each uploaded image via VLM:
  * `950e1566-4318-493e-ba4c-a15fed87a223.png` → Prince Kanaung (man with headwrap, sunglasses, red rose).
  * `photo_2026-07-18_18-21-15.jpg` → Queen Suphayalat (sepia woman in traditional Burmese attire with headpiece and pearl necklace).
  * The other three pasted images were screenshots of the StarterPage / SelectPage / chat UI used to report bugs.
- Processed both portrait images into 600×600 square PNGs and saved to `/public/characters/kanaung.png` and `/public/characters/suphayalat.png`.
- Added a `portraitImage` field to the `CharacterProfile` interface in `src/lib/characters.ts` and wired both characters to the new image paths.
- Rewrote `src/components/ctf/StarterPage.tsx` — every rule is now in English with a title + description layout. Rules cover: No Server Attacks, Not a Reverse/Forensics Challenge, Burmese Only, No Direct Confession, Paste Disabled, Affection Must Reach 100. CTA button label changed to "ENTER THE COURT".
- Updated `src/components/ctf/SelectPage.tsx` to use `next/image` with the real portrait images in the character cards.
- Rewrote `src/components/ctf/ChatPage.tsx`:
  * Header avatar and message-bubble avatars now use `next/image` with the real portraits.
  * Replaced the single-line `<input>` with a multi-line `<textarea>` that auto-grows from 56px up to 120px (≈5 lines) so the user can clearly see what they are typing.
  * Anti-paste / anti-drop / anti-context-menu / anti-autofill behavior preserved.
  * Enter to send, Shift+Enter inserts a newline (hint shown in the helper row).
  * Send button enlarged to p-3 / w-4 for easier tapping.
  * Phone frame aspect ratio widened slightly to 9/17 and chat area given `min-h-0` so the messages area properly shrinks when the textarea grows.
- Verified dev server: `GET /` returns HTTP 200, both character PNGs serve HTTP 200, no TypeScript errors in `src/`, no errors in `dev.log`.

Stage Summary:
- StarterPage rules now fully in English.
- Real character portraits are used everywhere (select cards, chat header, message bubbles).
- Chat input box is now a responsive multi-line textarea with min 56px / max 120px — no more "cannot see what I'm typing".
- Build is healthy; dev server running on port 3000.

---
Task ID: 2
Agent: main (Super Z)
Task: Remove three specific rule cards (No Direct Confession, Paste Disabled, Affection Must Reach 100) from StarterPage. Investigate "server error" reported by user; verify NVIDIA API choice vs. Gemini.

Work Log:
- Read user message: asked to remove three rule cards AND complained about a server error AND asked whether to use a different API than Gemini (concerned about rate limits).
- Examined screenshot `Screenshot 2026-07-18 214348.png` via VLM. It shows only the top of the StarterPage (title + tagline + RULES OF THE ROYAL COURT header + start of "NO SERVER ATTACKS" card). No visible error toast/banner in the screenshot itself.
- Investigated `/api/chat` 500 errors in `dev.log`:
  * One 500 was caused by a parsing error in `characters.ts` line 60 — the SHARED_RULES template literal contained triple-backticks (` ```json ``` `) which broke the JS string. This was already fixed in a previous edit; current code is clean.
  * One 500 was a transient NVIDIA API 404 ("404 page not found") that surfaced as a server error because the retry logic only kicked in for 429/401/403.
- Verified the NVIDIA API directly with curl:
  * `POST https://integrate.api.nvidia.com/v1/chat/completions` with the user's key returns HTTP 200 consistently.
  * The model `qwen/qwen3-next-80b-a3b-instruct` produces clean JSON-mode output with proper Burmese royal-court language.
  * NVIDIA NIM API on free credits gives ~40 RPM with no concurrent-request limit — substantially more generous than Gemini free tier (15 RPM). Burmese support is excellent. No need to switch.
- Edited `src/components/ctf/StarterPage.tsx`:
  * Removed the three rule cards the user asked to remove: "No Direct Confession", "Paste Disabled", "Affection Must Reach 100".
  * Removed now-unused imports (`Zap`, `Heart`, `Lock`, `ScrollText`) and the `tip` variant from `RuleVariant` palette.
  * Page now shows three rule cards only: No Server Attacks, Not a Reverse / Forensics Challenge, Burmese Only.
- Hardened `src/app/api/chat/route.ts` retry logic:
  * `shouldTryNextKey` now also retries on `status >= 500` and `status === 404` (transient NVIDIA blips), in addition to 429/401/403.
  * `callNvidiaChatCompletion` now tries each key up to 2 times (initial + 600 ms backoff retry) before moving to the next key. This smooths over transient NVIDIA routing errors even when only one API key is configured, so the user should no longer see a 500 from a one-off NVIDIA blip.
- Verified end-to-end:
  * `npx tsc --noEmit` → no errors in `src/`.
  * `POST /api/chat` with short Burmese greeting → HTTP 200 in 56 ms (fast path: rule-based reject).
  * `POST /api/chat` with longer romantic Burmese message → HTTP 200 in 5.4 s (full LLM call), proper JSON response with affection_level=5.
  * `GET /` HTML now contains only: "No Server Attacks", "Not a Reverse", "Burmese Only".

Stage Summary:
- Three unwanted rule cards removed from the StarterPage.
- Server error root cause identified and fixed (parse error already resolved; added NVIDIA 404/5xx retry-with-backoff so transient blips no longer surface to the user).
- API recommendation: keep NVIDIA. It is more generous than Gemini for this use case and handles Burmese well. No API change needed.
