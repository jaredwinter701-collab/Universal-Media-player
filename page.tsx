'use client';
import { useEffect, useRef, useState } from 'react';
import { Player } from '@media-player/ui';
import type { Player as CorePlayer } from '@media-player/core';
import { WatchPartyClient, type ChatMessage, type ConnectionStatus, type Member } from '@media-player/watch-party';

const PARTY_URL = process.env.NEXT_PUBLIC_PARTY_URL || 'ws://localhost:4000';
const SOURCE = { src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' };
const STATUS_TEXT: Record<ConnectionStatus, string> = {
  connecting: 'Connecting…',
  open: 'Connected',
  closed: 'Disconnected, retrying',
};

export default function WatchPartyPage() {
  const [room, setRoom] = useState('');
  const [name, setName] = useState('');
  const [joined, setJoined] = useState(false);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [members, setMembers] = useState<Member[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const client = useRef<WatchPartyClient | null>(null);
  const player = useRef<CorePlayer | null>(null);

  useEffect(() => {
    if (!joined) return;
    const c = new WatchPartyClient({
      url: PARTY_URL,
      room: room.trim(),
      name: name.trim(),
      onStatus: setStatus,
      onMembers: setMembers,
      onChat: (m) => setMessages((list) => [...list.slice(-199), m]),
      onError: setError,
    });
    client.current = c;
    c.connect();
    if (player.current) c.bind(player.current);
    return () => { c.disconnect(); client.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined]);

  if (!joined) {
    return (
      <section>
        <h1>Watch party</h1>
        <p className="lede">Everyone in the same room sees the same moment. Play, pause and seek are shared.</p>
        <form className="party-join" onSubmit={(e) => { e.preventDefault(); if (room.trim() && name.trim()) setJoined(true); }}>
          <label>Your name<input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} required /></label>
          <label>Room<input type="text" value={room} onChange={(e) => setRoom(e.target.value)} maxLength={64} required /></label>
          <button className="primary" type="submit">Join room</button>
        </form>
      </section>
    );
  }

  return (
    <section>
      <h1>Room {room}</h1>
      <p className="lede">{STATUS_TEXT[status]}{error ? `. ${error}` : ''}</p>
      <div className="party">
        <Player source={SOURCE} onReady={(p) => { player.current = p; client.current?.bind(p); }} />
        <aside className="party-side" aria-label="Room">
          <h2>{members.length} watching</h2>
          <p className="party-members">{members.map((m) => m.name).join(', ') || 'Just you'}</p>
          <ol className="party-chat" aria-live="polite">
            {messages.length === 0 && <li className="party-empty">No messages yet. Say hello.</li>}
            {messages.map((m) => (
              <li key={`${m.from}-${m.at}`}><b>{m.name}</b>{m.text}</li>
            ))}
          </ol>
          <form className="party-form" onSubmit={(e) => { e.preventDefault(); client.current?.chat(text); setText(''); }}>
            <input type="text" aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Message" />
            <button className="primary" type="submit">Send</button>
          </form>
        </aside>
      </div>
    </section>
  );
}
