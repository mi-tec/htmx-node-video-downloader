# Security policy

## Reporting a vulnerability

Please report security issues privately to the repository maintainer. Include the affected version, impact, and steps to reproduce. Avoid publicly sharing a working exploit before a fix is available.

## Deployment notes

This app invokes yt-dlp on user-supplied platform URLs and can consume CPU, memory, and bandwidth. The built-in rate limit, time limit, and size limit reduce accidental overuse, but are not a substitute for authentication and monitoring on a public service. Deploy behind TLS and restrict access to trusted users. Keep Node.js, dependencies, and yt-dlp current.
