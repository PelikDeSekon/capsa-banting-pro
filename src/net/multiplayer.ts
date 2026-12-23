import Peer, { DataConnection } from 'peerjs';
import { ClientMessage, HostMessage } from './types';

const PEER_PREFIX = 'capsa-banting-pro-v2-';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export interface HostCallbacks {
  onReady: (roomCode: string) => void;
  onError: (msg: string) => void;
  onClientMessage: (peerId: string, conn: DataConnection, msg: ClientMessage) => void;
  onClientDisconnect: (peerId: string) => void;
}

export interface GuestCallbacks {
  onConnected: () => void;
  onMessage: (msg: HostMessage) => void;
  onDisconnect: (reason: string) => void;
  onError: (msg: string) => void;
}

export class PeerManager {
  private peer: Peer | null = null;
  private hostConnections = new Map<string, DataConnection>();
  private guestConn: DataConnection | null = null;
  public role: 'none' | 'host' | 'guest' = 'none';
  public roomCode: string | null = null;

  destroy() {
    this.hostConnections.forEach(c => {
      try { c.close(); } catch { /* ignore */ }
    });
    this.hostConnections.clear();
    if (this.guestConn) {
      try { this.guestConn.close(); } catch { /* ignore */ }
      this.guestConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch { /* ignore */ }
      this.peer = null;
    }
    this.role = 'none';
    this.roomCode = null;
  }

  startHost(callbacks: HostCallbacks, requestedCode?: string) {
    this.destroy();
    const code = (requestedCode || generateRoomCode()).toUpperCase();
    this.role = 'host';
    this.roomCode = code;

    const peer = new Peer(PEER_PREFIX + code, {
      debug: 0,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });
    this.peer = peer;

    peer.on('open', () => {
      callbacks.onReady(code);
    });

    peer.on('connection', (conn) => {
      this.hostConnections.set(conn.peer, conn);
      conn.on('data', (raw) => {
        if (raw && typeof raw === 'object') {
          callbacks.onClientMessage(conn.peer, conn, raw as ClientMessage);
        }
      });
      conn.on('close', () => {
        this.hostConnections.delete(conn.peer);
        callbacks.onClientDisconnect(conn.peer);
      });
      conn.on('error', () => {
        this.hostConnections.delete(conn.peer);
        callbacks.onClientDisconnect(conn.peer);
      });
    });

    peer.on('error', (err: { type?: string; message?: string }) => {
      if (err.type === 'unavailable-id') {
        // Retry with a fresh random code
        this.startHost(callbacks);
        return;
      }
      callbacks.onError(`Koneksi Host bermasalah (${err.type || err.message || 'error'}). Coba lagi.`);
    });
  }

  sendToClient(peerId: string, msg: HostMessage) {
    const conn = this.hostConnections.get(peerId);
    if (conn && conn.open) {
      conn.send(msg);
    }
  }

  disconnectClient(peerId: string, reason: string) {
    const conn = this.hostConnections.get(peerId);
    if (conn) {
      try {
        if (conn.open) conn.send({ type: 'KICKED', reason } satisfies HostMessage);
        setTimeout(() => conn.close(), 120);
      } catch { /* ignore */ }
      this.hostConnections.delete(peerId);
    }
  }

  joinRoom(codeInput: string, name: string, avatar: string, callbacks: GuestCallbacks) {
    this.destroy();
    const code = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) {
      callbacks.onError('Kode ruangan tidak valid.');
      return;
    }

    this.role = 'guest';
    this.roomCode = code;

    const peer = new Peer({
      debug: 0,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });
    this.peer = peer;

    let opened = false;
    const timeout = window.setTimeout(() => {
      if (!opened) {
        this.destroy();
        callbacks.onError(`Ruangan "${code}" tidak ditemukan atau Host offline.`);
      }
    }, 10000);

    peer.on('open', () => {
      const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
      this.guestConn = conn;

      conn.on('open', () => {
        opened = true;
        clearTimeout(timeout);
        callbacks.onConnected();
        conn.send({ type: 'HELLO', name, avatar } satisfies ClientMessage);
      });

      conn.on('data', (raw) => {
        if (raw && typeof raw === 'object') {
          callbacks.onMessage(raw as HostMessage);
        }
      });

      conn.on('close', () => {
        clearTimeout(timeout);
        callbacks.onDisconnect('Koneksi ke Host terputus.');
      });

      conn.on('error', () => {
        clearTimeout(timeout);
        callbacks.onError('Gagal terhubung ke Host.');
      });
    });

    peer.on('error', (err: { type?: string; message?: string }) => {
      clearTimeout(timeout);
      if (err.type === 'peer-unavailable') {
        callbacks.onError(`Ruangan "${code}" tidak ditemukan. Pastikan kode benar & Host sudah membuka ruangan.`);
      } else {
        callbacks.onError(`Gagal terhubung (${err.type || err.message || 'error'}).`);
      }
    });
  }

  sendToHost(msg: ClientMessage) {
    if (this.guestConn && this.guestConn.open) {
      this.guestConn.send(msg);
    }
  }
}
