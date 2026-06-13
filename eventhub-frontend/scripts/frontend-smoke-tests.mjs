import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const readSource = (relativePath) =>
  readFile(path.join(rootDir, relativePath), "utf8");

const assertContains = (source, expected, label) => {
  assert.ok(
    source.includes(expected),
    `${label}: expected source to include ${expected}`
  );
};

const assertMatches = (source, pattern, label) => {
  assert.match(source, pattern, `${label}: expected source to match ${pattern}`);
};

const tests = [
  {
    name: "events page requests and renders BMF recommendations",
    run: async () => {
      const source = await readSource("src/pages/Events.jsx");

      assertMatches(
        source,
        /api\.get\(`\/recommendations\/\$\{userId\}`,\s*\{\s*params:\s*\{\s*limit:\s*4\s*\}/s,
        "recommendation API request"
      );
      assertContains(source, "Recommended Events", "recommendation heading");
      assertContains(source, "Biased Matrix Factorization", "BMF label");
      assertContains(source, "visibleRecommendations.map", "recommendation card list");
    }
  },
  {
    name: "event details records visits for recommendation history",
    run: async () => {
      const source = await readSource("src/pages/EventDetails.jsx");

      assertContains(source, 'api.post("/recommendations/visits"', "visit tracking endpoint");
      assertMatches(source, /userId,\s*eventId:\s*Number\(id\)/s, "visit tracking payload");
      assertContains(source, "loadMyBookings", "booking refresh after detail booking");
    }
  },
  {
    name: "admin dashboard exposes recommendation evaluation metrics",
    run: async () => {
      const source = await readSource("src/pages/AdminDashboard.jsx");

      assertContains(source, 'api.get("/admin/recommendations/evaluate"', "BMF metrics endpoint");
      assertContains(source, "Evaluate BMF", "BMF evaluation action");
      assertContains(source, "Precision@", "precision metric");
      assertContains(source, "Recall@", "recall metric");
      assertContains(source, "MAP@", "MAP metric");
      assertContains(source, "RMSE", "RMSE metric");
      assertContains(source, "Factors / iterations", "model parameter metric");
    }
  },
  {
    name: "messages page loads inbox, sent, and messageable booked events",
    run: async () => {
      const source = await readSource("src/pages/Messages.jsx");

      assertContains(source, "Promise.all", "parallel message loading");
      assertContains(source, "messages/inbox", "inbox endpoint");
      assertContains(source, "messages/sent", "sent endpoint");
      assertContains(source, "bookings/my", "booked events endpoint");
      assertContains(source, "Select one of your booked events", "attendee booking guard");
    }
  }
];

for (const test of tests) {
  await test.run();
  console.log(`ok - ${test.name}`);
}

console.log(`${tests.length} frontend smoke tests passed`);
