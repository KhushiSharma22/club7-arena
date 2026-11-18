import { resourceKey } from "./resources";
import Database from "better-sqlite3";
import { mkdirSync, chmodSync } from "node:fs";
import path from "node:path";

let db: Database.Database | undefined;
export function getDb() {
  if (db) return db;
  if (process.env.VERCEL) throw new Error("SQLite needs a persistent disk. Configure a persistent Node host before deploying this backend.");
  const filename = process.env.CLUB7_DB_PATH || path.join(process.cwd(), ".data", "club7.sqlite");
  mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  db = new Database(filename);
  chmodSync(filename, 0o600);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, passwordHash TEXT NOT NULL, createdAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      tokenHash TEXT PRIMARY KEY, adminId TEXT NOT NULL REFERENCES admins(id), expiresAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS slots (
      id TEXT PRIMARY KEY, sport TEXT NOT NULL CHECK(sport IN ('football','cricket','pickleball')),
      resource TEXT NOT NULL, resourceKey TEXT NOT NULL,
      startsAt INTEGER NOT NULL, endsAt INTEGER NOT NULL CHECK(endsAt > startsAt),
      pricePaise INTEGER NOT NULL CHECK(pricePaise >= 0), maxPeople INTEGER NOT NULL CHECK(maxPeople > 0),
      state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','closed')), version INTEGER NOT NULL DEFAULT 1,
      createdBy TEXT NOT NULL REFERENCES admins(id), createdAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS slots_lookup ON slots(sport, startsAt);
    CREATE INDEX IF NOT EXISTS slots_resource ON slots(resourceKey, startsAt, endsAt);
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY, slotId TEXT NOT NULL REFERENCES slots(id),
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, people INTEGER NOT NULL,
      notes TEXT NOT NULL, totalPaise INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','cancelled')),
      paymentStatus TEXT NOT NULL DEFAULT 'pending' CHECK(paymentStatus IN ('pending','paid')),
      requestKey TEXT NOT NULL UNIQUE, requestHash TEXT NOT NULL, createdAt INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_booking_per_slot ON bookings(slotId) WHERE status IN ('pending','confirmed');
    CREATE TABLE IF NOT EXISTS rateLimits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expiresAt INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, adminId TEXT NOT NULL REFERENCES admins(id), action TEXT NOT NULL, target TEXT NOT NULL, createdAt INTEGER NOT NULL);
  `);
  const columns = new Set((db.pragma("table_info(bookings)") as {name:string}[]).map(c => c.name));
  for (const [name, definition] of Object.entries({checkoutTokenHash:"TEXT", holdExpiresAt:"INTEGER", bookingMode:"TEXT NOT NULL DEFAULT 'manual'", cancelledReason:"TEXT", paymentReview:"INTEGER NOT NULL DEFAULT 0"})) {
    if (!columns.has(name)) db.exec(`ALTER TABLE bookings ADD COLUMN ${name} ${definition}`);
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS paymentOrders (
      bookingId TEXT PRIMARY KEY REFERENCES bookings(id), orderId TEXT UNIQUE,
      amountPaise INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'INR',
      state TEXT NOT NULL DEFAULT 'creating', createdAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY, bookingId TEXT NOT NULL REFERENCES bookings(id), orderId TEXT NOT NULL,
      amountPaise INTEGER NOT NULL, currency TEXT NOT NULL, status TEXT NOT NULL,
      refundedPaise INTEGER NOT NULL DEFAULT 0, updatedAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS payments_booking ON payments(bookingId,updatedAt);
    CREATE TABLE IF NOT EXISTS webhookEvents (id TEXT PRIMARY KEY, event TEXT NOT NULL, createdAt INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '', preferredDate TEXT NOT NULL DEFAULT '', details TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new', staffNotes TEXT NOT NULL DEFAULT '',
      requestKey TEXT NOT NULL UNIQUE, requestHash TEXT NOT NULL,
      createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS enquiries_created ON enquiries(createdAt DESC);
    CREATE INDEX IF NOT EXISTS booking_holds ON bookings(holdExpiresAt) WHERE status = 'pending';
  `);
  if (Number(db.pragma("user_version", {simple:true})) < 1) {
    const update=db.prepare("UPDATE slots SET resourceKey=? WHERE id=?");
    db.transaction(()=>{for(const row of db!.prepare("SELECT id,resource FROM slots").all() as {id:string;resource:string}[])update.run(resourceKey(row.resource),row.id);db!.pragma("user_version=1");}).immediate();
  }
  return db;
}
