# FetchVid

FetchVid is a small, self-hosted video link downloader with a responsive HTMX interface and a Node.js backend. It accepts public video links from Facebook, TikTok, and Instagram, then uses [yt-dlp](https://github.com/yt-dlp/yt-dlp) to retrieve a video file.

## Features

- Responsive interface with paste and clear controls.
- HTMX form submission with inline progress, errors, and download result.
- Allow-listed platform URLs and rate limited download requests.
- Temporary downloads; files are removed after download or expiry.
- Docker image and Compose configuration with a read-only root filesystem.

## Run with Docker

Requirements: Docker Engine and the Compose plugin.

```sh
docker compose up --build -d
```

Open [http://localhost:3000](http://localhost:3000). To stop the app:

```sh
docker compose down
```

After the first GitHub Actions publish completes, pull the published image with:

```sh
docker pull ghcr.io/mi-tec/htmx-node-video-downloader:latest
```

The `Build and publish Docker image` workflow publishes `latest` from `main`, branch and version tags, and a commit SHA tag to GitHub Container Registry.

Settings can be placed in a `.env` file (see `.env.example`): `PORT`, `MAX_DOWNLOAD_MB`, and `DOWNLOAD_TIMEOUT_SECONDS`.

## Run locally

Requirements: Node.js 26.14.0 LTS or later, Python/pip with `yt-dlp` installed, and FFmpeg for merging formats.

```sh
npm install
python3 -m pip install yt-dlp
npm start
```

Visit [http://localhost:3000](http://localhost:3000). For automatic server restarts during development, run `npm run dev`.

## Project layout

```text
server.js                 Express app and yt-dlp integration
public/index.html         Accessible page and HTMX form
public/app.js             Paste, clear, and request state controls
public/styles.css         Responsive visual styles
Dockerfile                Container image
docker-compose.yml        Local deployment configuration
docs/                     Architecture, operations, and usage notes
```

## Limits and privacy

Only public links from supported platform domains are accepted. Downloads have a configurable size limit (500 MB by default), a time limit (15 minutes), and a request rate limit. A generated file is held temporarily in memory-indexed storage and deleted after it is sent or after 30 minutes. Restarting the server invalidates outstanding download links. The app does not store a history or keep a copy after cleanup.

Platform availability, login requirements, and media format support can change. Private, age-restricted, DRM-protected, or otherwise unavailable videos may not work. Use this tool only for material you own or are authorized to download, and comply with applicable laws and platform terms.

## Documents

- [Architecture](docs/ARCHITECTURE.md)
- [Operations and deployment](docs/OPERATIONS.md)
- [Usage and troubleshooting](docs/USAGE.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [License](LICENSE)
