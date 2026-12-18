// Prepares a local end-to-end run: clears rate-limit counters and marks the two test reviewer
// accounts as verified, since configured roles apply only to verified addresses,
// and retires any methodology left behind by a failed run.
// Usage: node tests/e2e/reset-rate.mjs
import fs from "node:fs";
import { neon } from "@neondatabase/serverless";

if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
const sql = neon(process.env.DATABASE_URL);
await sql`DELETE FROM erx3_rate`.catch(() => {});
await sql`UPDATE erx3_users SET email_verified = true WHERE email IN ('e2e-admin@example.com', 'e2e-reviewer@example.com')`.catch(() => {});
// Methods made by browser tests never stay on the shared dashboard.
await sql`UPDATE erx3_methods SET status = 'retired' WHERE title LIKE 'E2E %' AND status <> 'retired'`.catch(() => {});
console.log("rate limits cleared, test reviewers verified");
