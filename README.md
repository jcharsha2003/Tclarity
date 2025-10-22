# Clarity — Dose Reminder Clock (React + Vite)

Clarity is a small React application built with Vite. It displays the current time (in IST), the day, and a simple alternating "dose" reminder that switches between two values based on an anchor date. The UI includes a stylized clock card and a decoder-style animated text for day and dose values.

Key behaviors:

- Shows current IST time (hours:minutes:seconds) and date.
- Computes a repeating dose value (2 mg or 3 mg) based on an anchor date and alternates daily.
- Animates the day and dose text with a decoder-style effect: the letters briefly scramble, reveal the real text, wait 5 seconds, then scramble again.

Why this project exists

- A lightweight UI demo for time-based logic and simple animations.
- Useful as a small helper or demonstration component for reminders or medication schedule prototypes.

Tech stack

- React (JSX)
- Vite (dev server + build)
- GSAP (loaded from CDN at runtime) for the decoder animation
- Plain CSS for styling

How it works (high level)

- The app calculates IST time from the local clock and updates every second.
- The dose is computed by comparing days to an anchor date and alternating between two values.
- The `Decoder` component injects letter spans and uses GSAP to animate random characters before revealing the actual text. After revealing, it waits 5s and animates again.

Run locally (PowerShell)

1. Install dependencies:

```powershell
npm install
```

2. Start the dev server:

```powershell
npm run dev
```

3. Open the URL printed by Vite (usually http://localhost:5173) in your browser.

Build for production:

```powershell
npm run build
```

Preview a production build locally:

```powershell
npm run preview
```

Notes and next steps

- If you want the decoder timing or animation duration configurable, I can expose those as props.
- The project loads GSAP from a CDN at runtime; if you need an offline or locked-dependency setup, we can add GSAP to package.json and import it.

License

This repository is intended for learning/demo purposes. Add a license file if you plan to publish or share widely.
