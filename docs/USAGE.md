# Usage and troubleshooting

## Download a video

1. Copy a public video link from Facebook, TikTok, or Instagram.
2. Paste it into the link field. Use **Paste** to read the clipboard, or use **Clear** to reset the field.
3. Choose **Get video** and wait for the server to prepare the file.
4. Follow the one-time download link.

Clipboard access generally requires HTTPS or localhost. If clipboard reading is unavailable, paste into the field using your browser or keyboard.

## Common issues

- **Link not accepted:** confirm the URL is from a supported platform and is a public video page.
- **Video cannot be retrieved:** the platform may require login, restrict the post, or have changed its page format. Update yt-dlp and try again.
- **Download timed out:** try a shorter or smaller video, or adjust `DOWNLOAD_TIMEOUT_SECONDS` for a trusted personal deployment.
- **Video exceeds the limit:** adjust `MAX_DOWNLOAD_MB` and ensure the Compose tmpfs limit can hold it.
- **Generated link expired:** request a new download. Links expire after 30 minutes and can be used once.

The app cannot download DRM-protected or private content. It does not provide a way to bypass access controls.
