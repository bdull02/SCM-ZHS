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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body && body.db) {
      writeServerDb(body.db);
      return NextResponse.json({ ok: true, db: body.db });
    }
    return NextResponse.json({ ok: false }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
