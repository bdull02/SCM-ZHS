import { NextResponse } from 'next/server';
import fs from 'fs';
import os from 'os';
import path from 'path';

const FILE_PATH = path.join(os.tmpdir(), 'zhs-demo-shared-v1.json');

declare global {
  // eslint-disable-next-line no-var
  var __zhsDemoDb: any;
}

function readServerDb() {
  if (globalThis.__zhsDemoDb) return globalThis.__zhsDemoDb;
  try {
    if (fs.existsSync(FILE_PATH)) {
      const raw = fs.readFileSync(FILE_PATH, 'utf8');
      globalThis.__zhsDemoDb = JSON.parse(raw);
      return globalThis.__zhsDemoDb;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function writeServerDb(db: any) {
  globalThis.__zhsDemoDb = db;
  try {
    fs.writeFileSync(FILE_PATH, JSON.stringify(db), 'utf8');
  } catch {
    /* ignore */
  }
}

export async function GET() {
  const db = readServerDb();
  return NextResponse.json({ db });
}

function mergeById<T extends { id: string }>(a: T[] = [], b: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const item of a) if (item?.id) map.set(item.id, item);
  for (const item of b) if (item?.id) map.set(item.id, item);
  return Array.from(map.values());
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body && body.db) {
      const prev = readServerDb() || {};
      const incoming = body.db;
      const ticketMap = new Map<string, any>();
      for (const t of prev.supportTickets ?? []) if (t?.id) ticketMap.set(t.id, t);
      for (const t of incoming.supportTickets ?? []) {
        if (!t?.id) continue;
        const old = ticketMap.get(t.id);
        if (!old || new Date(t.updatedAt || 0).getTime() >= new Date(old.updatedAt || 0).getTime()) {
          ticketMap.set(t.id, t);
        }
      }
      const merged = {
        ...prev,
        ...incoming,
        bookings: mergeById(prev.bookings ?? [], incoming.bookings ?? []),
        withdrawals: mergeById(prev.withdrawals ?? [], incoming.withdrawals ?? []),
        supportTickets: Array.from(ticketMap.values()),
        supportMessages: mergeById(prev.supportMessages ?? [], incoming.supportMessages ?? []),
        chatMessages: mergeById(prev.chatMessages ?? [], incoming.chatMessages ?? [])
      };
      writeServerDb(merged);
      return NextResponse.json({ ok: true, db: merged });
    }
    return NextResponse.json({ ok: false }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
