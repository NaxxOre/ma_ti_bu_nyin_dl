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
