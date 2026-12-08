# Media Player

An open-source, extensible web media player. A headless TypeScript core handles playback, a React UI package draws the controls, and an optional watch-party package keeps several viewers in sync over WebSocket.

## Features

- **Playback:** HLS (`.m3u8`) via hls.js, DASH (`.mpd`) via dash.js, and native MP4/WebM, chosen automatically per source
- **Tracks:** WebVTT subtitles, quality levels, audio tracks and chapters
- **Controls:** seek bar with buffered range, hover time preview and chapter marks; volume; settings menu for speed, quality, audio and subtitles; auto-hiding controls
- **Viewing:** picture-in-picture, fullscreen (with an iOS fallback) and keyboard shortcuts
- **Playlist:** multiple sources, next/previous, and auto-advance
- **Plugins:** keyboard, PiP, progress persistence, analytics, plus your own
- **Watch party:** shared play, pause, seek and speed, late joiners start at the right moment, chat, and automatic reconnects

## Project structure

```
media-player/
├── packages/
│   ├── player-core/        @media-player/core – headless player, adapters, plugins (built with tsup)
│   ├── player-ui/          @media-player/ui – React components and styles.css
│   └── watch-party/        @media-player/watch-party – WebSocket sync client
└── apps/
    ├── web/                Next.js demo site (player + watch-party room)
    └── watch-party-server/ Node WebSocket relay on port 4000
```

`player-core` is compiled to `dist/`. The `ui` and `watch-party` packages ship TypeScript source, which Next.js compiles through `transpilePackages`.

## Getting started

You need **Node 18+** and **pnpm 9** (`corepack enable` sets pnpm up).

```bash
pnpm install
pnpm build          # run once so player-core's dist/ exists
pnpm dev            # demo site at http://localhost:3000
pnpm start:party    # in a second terminal: watch-party server at ws://localhost:4000
```

`pnpm dev` also starts the watch-party server in watch mode, so `start:party` is only needed when you run the server on its own.

| Script | What it does |
|---|---|
| `pnpm dev` | Runs every package and app in development mode |
| `pnpm build` | Builds player-core and the Next.js app |
| `pnpm typecheck` | Type-checks every package |
| `pnpm start:party` | Starts only the watch-party server |
| `pnpm clean` | Removes build output and `node_modules` |

## Using the React player

```tsx
'use client';
import { Player } from '@media-player/ui';
import '@media-player/ui/styles.css'; // once, e.g. in your root layout

export default function Page() {
  return (
    <Player
      playlist={[
        { src: 'https://example.com/stream.m3u8', chapters: [{ start: 0, title: 'Intro' }] },
        { src: 'https://example.com/manifest.mpd', type: 'application/dash+xml' },
        {
          src: 'https://example.com/video.mp4',
          subtitles: [{ id: 'en', label: 'English', language: 'en', src: '/subs/en.vtt', default: true }],
        },
      ]}
      onReady={(player) => console.log('ready', player)}
    />
  );
}
```

| Prop | Type | Description |
|---|---|---|
| `source` | `MediaSource` | A single source |
| `playlist` | `MediaSource[]` | Several sources; takes priority over `source` |
| `autoPlay` | `boolean` | Start playing on load (browsers may require `muted`) |
| `plugins` | `PlayerPlugin[]` | Extra plugins; keyboard, PiP and progress persistence are always on |
| `className` | `string` | Extra class on the outer wrapper |
| `onReady` | `(player) => void` | Receives the core `Player` instance |

Restyle the player with the CSS variables `--mp-accent` and `--mp-fg` on `.mp-wrap`, or override any `.mp-*` class in `styles.css`.

## Using the core without React

```ts
import { Player, keyboardPlugin, persistProgressPlugin } from '@media-player/core';

const player = new Player({
  container: document.getElementById('player')!,
  source: { src: 'https://example.com/stream.m3u8' },
  crossOrigin: true,
});
player.addPlugin(keyboardPlugin());
player.addPlugin(persistProgressPlugin());
player.on('timeupdate', ({ currentTime, duration }) => console.log(currentTime, duration));
```

**Methods:** `play`, `pause`, `seek`, `setVolume`, `setMuted`, `setPlaybackRate`, `setQuality` (`-1` for auto), `setAudioTrack`, `setSubtitle` (`null` turns subtitles off), `togglePip`, `enterFullscreen`, `exitFullscreen`, `load`, `getState`, `addPlugin`, `removePlugin`, `dispose`.

**Events:** `ready`, `play`, `pause`, `ended`, `timeupdate`, `durationchange`, `volumechange`, `ratechange`, `seeking`, `seeked`, `waiting`, `canplay`, `buffered`, `error`, `sourcechange`, `subtitlechange`, `enterpip`, `leavepip`, `fullscreenchange`, `dispose`. `player.on()` returns an unsubscribe function.

## Keyboard shortcuts

These work when the player has focus.

| Key | Action |
|---|---|
| Space / K | Play or pause |
| ← / → | Seek 5 seconds |
| ↑ / ↓ | Volume |
| M | Mute |
| F | Fullscreen |
| I | Picture-in-picture |
| C | Subtitles on or off |
| 0–9 | Jump to 0%–90% |

On a focused seek bar, Shift + ←/→ seeks 30 seconds, and Home/End jump to the start or end.

## Plugins

| Plugin | Options |
|---|---|
| `keyboardPlugin()` | `seekStep` (default 5s), `volumeStep` (default 0.05) |
| `pipPlugin()` | `autoEnterOnHide`: try PiP when the tab is hidden (browsers may block it) |
| `persistProgressPlugin()` | `storageKey`, `minTime` (default 5s), `interval` (default 5000ms) |
| `analyticsPlugin()` | `endpoint` (batched JSON POST), `onEvent`, `heartbeatMs` (default 30000) |

To write your own plugin:

```ts
import type { PlayerPlugin } from '@media-player/core';

export const logPlugin: PlayerPlugin = {
  name: 'log',
  setup(player) {
    player.on('play', () => console.log('playing', player.getState().source?.src));
  },
  dispose() {},
};
```

Then call `player.addPlugin(logPlugin)`, or pass it through the `plugins` prop.

## Watch party

1. Start the server with `pnpm start:party`.
2. Open http://localhost:3000/watch-party in two browser tabs.
3. Join the same room in both with different names. Play, pause, seek and speed changes are now shared, and chat appears in the side panel.

| Variable | Where | Default |
|---|---|---|
| `NEXT_PUBLIC_PARTY_URL` | `apps/web` | `ws://localhost:4000` |
| `PORT` | `apps/watch-party-server` | `4000` |

To use the client in your own app:

```ts
import { WatchPartyClient } from '@media-player/watch-party';

const party = new WatchPartyClient({ url: 'wss://party.example.com', room: 'movie-night', name: 'Winter' });
party.connect();
party.bind(player);      // a core Player instance, e.g. from onReady
party.chat('Hello!');
```

Rooms live in the server's memory, so they reset when it restarts.

## Deployment

- **Web app:** the Next.js app needs a Node host such as Vercel, Netlify or Render. Static-only hosts like InfinityFree can't run it as-is. To serve it from one, add `output: 'export'` to `next.config.mjs` and upload the generated `out/` folder.
- **Watch-party server:** needs a host that runs Node and keeps WebSocket connections open, such as Render, Railway or Fly.io. Use `wss://` in `NEXT_PUBLIC_PARTY_URL` once the site is on HTTPS.
- **Streams:** HLS and DASH sources must send CORS headers, because the player loads them with `crossOrigin`.

## Known issues

These are marked with `FIXME` in the code and currently make `pnpm typecheck` and CI fail:

- `packages/player-core/src/adapters/index.ts`: `typeof MediaSource` uses a type-only import as a value.
- `packages/player-core/src/adapters/base.ts`: the default methods infer `never[]` and `null`, so subclass overrides don't typecheck.
- `.github/workflows/ci.yml`: `--frozen-lockfile` needs `pnpm-lock.yaml`, but `.gitignore` excludes it. Commit the lockfile or remove the flag.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: use conventional commits (`feat:`, `fix:`, `docs:`, `chore:`) and put new plugins in `packages/player-core/src/plugins/`.

## License

MIT. See [LICENSE](LICENSE).
