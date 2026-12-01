# Contributing

Contributions should keep the app small, self-hostable, and accessible on desktop and mobile.

## Development

Install Node.js 26.14.0 LTS or later, Python with yt-dlp, and FFmpeg. Then run:

```sh
npm install
npm run dev
```

Open `http://localhost:3000`. Use public sample links only when manually checking downloader behavior. Do not commit downloaded media, credentials, `.env` files, or personal video URLs.

## Change guidelines

- Keep platform host validation explicit and add tests when changing URL parsing.
- Escape any user-derived content rendered into HTML.
- Do not pass untrusted values through a shell.
- Keep temporary media out of persistent storage and preserve cleanup behavior.
- Check keyboard use, focus visibility, narrow screens, and reduced-motion behavior for UI changes.
