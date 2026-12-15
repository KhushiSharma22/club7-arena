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
    CREATE TABLE IF NOT EXISTS bookingCancellations (
      bookingId TEXT PRIMARY KEY REFERENCES bookings(id), paymentId TEXT, policyVersion TEXT NOT NULL,
      gameRefundPaise INTEGER NOT NULL, cafeRefundPaise INTEGER NOT NULL, amountPaise INTEGER NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('not_eligible','queued','processing','pending','processed','needs_review')),
      idempotencyKey TEXT UNIQUE, providerRefundId TEXT UNIQUE, attempts INTEGER NOT NULL DEFAULT 0,
      nextAttemptAt INTEGER NOT NULL DEFAULT 0, leaseToken TEXT, leaseUntil INTEGER,
      failureReason TEXT NOT NULL DEFAULT '', cancelledAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS booking_cancellations_due ON bookingCancellations(state,nextAttemptAt,leaseUntil);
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
  const bookingRangeColumns = new Set((db.pragma("table_info(bookings)") as {name:string}[]).map(c => c.name));
  for (const [name,definition] of Object.entries({startsAt:"INTEGER",endsAt:"INTEGER",resourceKey:"TEXT"})) if(!bookingRangeColumns.has(name))db.exec(`ALTER TABLE bookings ADD COLUMN ${name} ${definition}`);
  db.exec(`UPDATE bookings SET startsAt=(SELECT startsAt FROM slots WHERE id=slotId),endsAt=(SELECT endsAt FROM slots WHERE id=slotId),resourceKey=(SELECT resourceKey FROM slots WHERE id=slotId) WHERE startsAt IS NULL;
    DROP INDEX IF EXISTS one_booking_per_slot;
    CREATE INDEX IF NOT EXISTS booking_occupancy ON bookings(resourceKey,startsAt,endsAt,status);
    CREATE INDEX IF NOT EXISTS bookings_history ON bookings(startsAt,id);
    CREATE INDEX IF NOT EXISTS bookings_status_end ON bookings(status,endsAt);
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updatedAt INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,slug TEXT NOT NULL UNIQUE,name TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft',summary TEXT NOT NULL,description TEXT NOT NULL,startsAt INTEGER,endsAt INTEGER,location TEXT NOT NULL,cover TEXT NOT NULL,gallery TEXT NOT NULL DEFAULT '[]',sport TEXT NOT NULL DEFAULT '',playersPerTeam INTEGER,entryInfo TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL DEFAULT 1,createdAt INTEGER NOT NULL,updatedAt INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS events_public ON events(status,startsAt);
    CREATE TABLE IF NOT EXISTS eventMedia(id TEXT PRIMARY KEY,mime TEXT NOT NULL,bytes BLOB NOT NULL,createdAt INTEGER NOT NULL);
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS cafeMenu(id TEXT PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',diet TEXT NOT NULL,pricePaise INTEGER NOT NULL CHECK(pricePaise>0),available INTEGER NOT NULL DEFAULT 1,version INTEGER NOT NULL DEFAULT 1,sortOrder INTEGER NOT NULL DEFAULT 0,deletedAt INTEGER);
    CREATE TABLE IF NOT EXISTS cafeOrders(bookingId TEXT PRIMARY KEY REFERENCES bookings(id),lines TEXT NOT NULL,totalPaise INTEGER NOT NULL,serveAt INTEGER NOT NULL,notes TEXT NOT NULL DEFAULT '',kitchenStatus TEXT NOT NULL DEFAULT 'queued',version INTEGER NOT NULL DEFAULT 1,createdAt INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS cafe_service ON cafeOrders(serveAt,kitchenStatus);
  `);
  db.exec(`CREATE TABLE IF NOT EXISTS emailJobs(
    id TEXT PRIMARY KEY,eventKey TEXT NOT NULL UNIQUE,kind TEXT NOT NULL,reference TEXT NOT NULL,audience TEXT NOT NULL,
    recipient TEXT NOT NULL,subject TEXT NOT NULL,textBody TEXT NOT NULL,htmlBody TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,nextAttemptAt INTEGER NOT NULL,
    leaseToken TEXT,leaseUntil INTEGER,lastError TEXT NOT NULL DEFAULT '',messageId TEXT,sentAt INTEGER,createdAt INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS email_due ON emailJobs(state,nextAttemptAt,leaseUntil);
    CREATE TABLE IF NOT EXISTS workerHeartbeats(name TEXT PRIMARY KEY,updatedAt INTEGER NOT NULL);
  `);
  const eventColumns = new Set((db.pragma("table_info(events)") as {name:string}[]).map(c=>c.name));
  if(!eventColumns.has("deletedAt"))db.exec("ALTER TABLE events ADD COLUMN deletedAt INTEGER");
  const enquiryColumns = new Set((db.pragma("table_info(enquiries)") as {name:string}[]).map(c => c.name));
  if (!enquiryColumns.has("followUpAt")) db.exec("ALTER TABLE enquiries ADD COLUMN followUpAt INTEGER");
  db.exec("CREATE INDEX IF NOT EXISTS enquiries_work ON enquiries(status,followUpAt,createdAt)");
  if (Number(db.pragma("user_version", {simple:true})) < 1) {
    const update=db.prepare("UPDATE slots SET resourceKey=? WHERE id=?");
    db.transaction(()=>{for(const row of db!.prepare("SELECT id,resource FROM slots").all() as {id:string;resource:string}[])update.run(resourceKey(row.resource),row.id);db!.pragma("user_version=1");}).immediate();
  }
  return db;
}
