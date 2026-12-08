export type PartyAction = 'play' | 'pause' | 'seek' | 'rate';

export type Member = { id: string; name: string };

export type PartyState = { paused: boolean; time: number; rate: number; at: number };

export type ChatMessage = { from: string; name: string; text: string; at: number };

export type ConnectionStatus = 'connecting' | 'open' | 'closed';

export type ClientMessage =
  | { type: 'join'; room: string; name: string }
  | { type: 'sync'; action: PartyAction; time: number; rate?: number }
  | { type: 'chat'; text: string };

export type ServerMessage =
  | { type: 'welcome'; id: string; members: Member[]; state: PartyState | null }
  | { type: 'members'; members: Member[] }
  | { type: 'sync'; from: string; action: PartyAction; time: number; rate?: number; at: number }
  | ({ type: 'chat' } & ChatMessage)
  | { type: 'error'; message: string };

export interface WatchPartyOptions {
  /** WebSocket URL of the watch-party server, e.g. ws://localhost:4000 */
  url: string;
  room: string;
  name: string;
  onStatus?: (status: ConnectionStatus) => void;
  onMembers?: (members: Member[]) => void;
  onChat?: (message: ChatMessage) => void;
  onError?: (message: string) => void;
}
