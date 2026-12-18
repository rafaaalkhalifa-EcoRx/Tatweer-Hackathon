import "server-only";
import { roleFor } from "./roles";

type Env = { ALLOW_CLEAR_TEST_DATA?: string; [k: string]: string | undefined };

/** Clearing test data is destructive, so it works only while the deployment explicitly allows it. */
export function clearAllowed(env: Env = process.env) {
  return env.ALLOW_CLEAR_TEST_DATA === "1";
}

/** Accounts removed by a clear: everyone except configured admins and the demo reviewer. */
export function testDataVictims(users: { id: string; email: string }[], env: Env = process.env) {
  return users.filter((u) => roleFor(u.email, env) === "user").map((u) => u.id);
}
