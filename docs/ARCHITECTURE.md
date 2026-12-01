# Architecture

## Components

- **Browser:** static HTML and CSS, plus a small browser script for clipboard and form state. HTMX posts the link and swaps the returned fragment into the result region.
- **Express:** serves the UI, validates input, applies request limits, and manages short-lived download identifiers.
- **yt-dlp:** runs as a child process with argument arrays (the URL is not interpolated into a shell command) and writes to a random temporary file.
- **FFmpeg:** available in the container for format merging when required by yt-dlp.

## Request flow

1. The browser submits a URL-encoded POST to `/download`.
2. The server parses the URL and requires HTTPS/HTTP and a host under one of the four platform allow-lists.
3. The server starts yt-dlp with a no-playlist policy, automatic format selection, maximum file size, and process timeout.
4. On success, the server stores the temporary file behind a random, short-lived identifier and returns a small HTML fragment.
5. The browser displays a `/files/:id` link. The file is streamed once and removed.

## Operational boundaries

The download map is process-local. Links do not survive restarts and are not shared across replicas. Use a shared job/store design if deploying multiple workers. The downloader depends on third-party platform behavior and may stop working when those sites change. No attempt is made to access private or DRM-protected content.

## Security controls

- Supported host allow-list and URL protocol checks.
- No shell invocation for external process execution.
- HTML escaping for server-produced labels and errors.
- Helmet security headers, request body limit, and rate limiting.
- Random download identifiers, limited file size, timeout, expiry, and cleanup.
- Container runs as non-root with dropped capabilities, no-new-privileges, and read-only root filesystem under Compose.

The service is intended for personal use behind a trusted network or TLS reverse proxy. Public deployment should add authentication, stronger abuse controls, monitoring, and an explicit content policy.
