<div align="center">
  <h1>dci-cleanup</h1>
  <p>Keep your Discord server list under control.</p>
  <a href="https://dcistudios.xyz">Website</a> ·
  <a href="https://github.com/dcistudios/dci-cleanup/issues">Issues</a>
</div>

## About

dci-cleanup is a command-line tool for reviewing Discord servers you no longer actively participate in. It scans your message history, identifies potential cleanup candidates, and lets you decide which servers to leave.

It runs locally using Bun and TypeScript.

## Features

- Configurable inactivity threshold
- Interactive server selection and confirmation
- Separate results for active, inactive and unknown servers
- Protection for owned servers and configured server IDs
- Dry-run mode
- Read-only server count and target calculation

## Getting started

Install [Bun](https://bun.sh), then run:

```sh
git clone https://github.com/dcistudios/dci-cleanup.git
cd dci-cleanup
bun install
cp .env.example .env
```

Configure your local environment before running the CLI. The inactivity threshold defaults to 30 days. Set `PROTECTED_GUILDS` to a comma-separated list of server IDs you want to keep.

## Usage

Run `bun run scan` to count joined servers and see how many you need to leave to reach 99 or fewer. This does not scan message history or leave any servers.

```sh
bun start --dry-run
bun start
```

Review the scan results and select the servers you want to leave. The tool asks for confirmation before making changes.

## Limitations

Message history is scanned with a bounded page limit. Incomplete or inaccessible history is treated as unknown. Threads, voice activity and other interactions may not be represented, so review candidates carefully.

This project uses unofficial Discord user-account automation. Discord prohibits self-bots, and using them may result in account suspension. Never share account credentials or commit your local environment file.

## Development

```sh
bun test
bun run typecheck
```

Report bugs or suggest improvements through [GitHub Issues](https://github.com/dcistudios/dci-cleanup/issues).
