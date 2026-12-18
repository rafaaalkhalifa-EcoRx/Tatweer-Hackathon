import { describe, expect, it } from "vitest";
import { clearAllowed, testDataVictims } from "@/lib/server/test-data";

const env = { ADMIN_EMAILS: "boss@example.com", DEMO_REVIEWER_EMAIL: "judge@example.com", ALLOW_CLEAR_TEST_DATA: "1" };
const users = [
  { id: "a", email: "boss@example.com" },
  { id: "r", email: "judge@example.com" },
  { id: "d", email: "donor@example.com" },
];

describe("clear test data", () => {
  it("is switched off unless explicitly allowed", () => {
    expect(clearAllowed({})).toBe(false);
    expect(clearAllowed({ ALLOW_CLEAR_TEST_DATA: "true" })).toBe(false);
    expect(clearAllowed(env)).toBe(true);
  });
  it("keeps admins and the demo reviewer account", () => {
    expect(testDataVictims(users, env)).toEqual(["d"]);
  });
});
