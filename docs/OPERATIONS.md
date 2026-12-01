# Operations and deployment

## Docker Compose

Build and run:

```sh
docker compose up --build -d
docker compose logs -f clipdrop
docker compose down
```

Compose publishes port 3000 by default. Set `PORT` in `.env` to change the host port. `MAX_DOWNLOAD_MB` and `DOWNLOAD_TIMEOUT_SECONDS` tune the per-video limit and extraction timeout. The temporary filesystem is memory-backed and capped at 1 GB; set this higher if you raise the video size limit.

## Health check

`GET /health` returns `{"status":"ok"}` and is used by the container health check.

## Application errors

Downloader failures are written to the container's stderr as structured JSON with an error reference and platform. The submitted video URL is not logged. View recent errors with:

```sh
docker compose logs --tail=200 clipdrop
```

The page also shows a short downloader diagnostic and its error reference. If Docker reports a socket permission error, run the command from an account that can access the Docker daemon.

## Reverse proxy

For remote access, terminate TLS at a reverse proxy and forward requests to port 3000. Allow enough proxy request time for the configured extraction timeout. Do not expose an unauthenticated public instance without adding access controls and abuse monitoring.

## Updates

Rebuild periodically to receive Node base image and yt-dlp (including its default JavaScript support package) updates:

```sh
docker compose build --pull
docker compose up -d
```

No video data is persisted in a Docker volume. Container restart removes temporary files and invalidates generated links.
