import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@media-player/ui/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Media Player',
  description: 'Open-source web media player with HLS, DASH, subtitles and watch parties.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <a href="/" className="brand">Media Player</a>
          <nav>
            <a href="/">Player</a>
            <a href="/watch-party">Watch party</a>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
