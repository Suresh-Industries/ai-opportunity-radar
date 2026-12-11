import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, hashToken } from "../src/lib/auth/crypto";
import { signSessionToken, verifySessionToken } from "../src/lib/auth/session";
import {
  computeContentHash,
  createSummary,
  extractEligibility,
  extractSkills,
  stripHtml,
  titleTokenSimilarity,
} from "../src/lib/discovery/normalizer";
import { computePersonalMatch } from "../src/lib/matching/scorer";

test("password hashing and timing-safe verification", () => {
  const hash = hashPassword("RadarPass123");
  assert.ok(hash.includes(":"));
  assert.equal(verifyPassword("RadarPass123", hash), true);
  assert.equal(verifyPassword("WrongPass123", hash), false);
});

test("JWT session signing and verification", async () => {
  const token = await signSessionToken({
    sub: "user-123",
    email: "alice@example.com",
    role: "admin",
  });
  const payload = await verifySessionToken(token);
  assert.ok(payload);
  assert.equal(payload.sub, "user-123");
  assert.equal(payload.email, "alice@example.com");
  assert.equal(payload.role, "admin");

  const invalid = await verifySessionToken("tampered.token.value");
  assert.equal(invalid, null);
});

test("token hashing is deterministic", () => {
  assert.equal(hashToken("abc"), hashToken("abc"));
  assert.notEqual(hashToken("abc"), hashToken("abcd"));
});

test("normalizer strips HTML, decodes numeric entities, extracts skills/eligibility, and detects duplicates", () => {
  const clean = stripHtml("<p>Hello <strong>World</strong> &amp; AI! It&#x27;s India&#8217;s turn.</p>");
  assert.equal(clean, "Hello World & AI! It's India’s turn.");
  assert.ok(createSummary(clean, 50).includes("Hello World"));

  const skills = extractSkills("Looking for TypeScript, Python, and Machine Learning engineers.");
  assert.ok(skills.includes("TypeScript"));
  assert.ok(skills.includes("Python"));
  assert.ok(skills.includes("Machine Learning"));

  const elig = extractEligibility("Open worldwide for graduate students and remote fellows.");
  assert.ok(elig.includes("Open Worldwide"));
  assert.ok(elig.includes("Remote Eligible"));

  assert.equal(
    computeContentHash("https://example.com/a/", "Test Role"),
    computeContentHash("https://example.com/a", "test  role")
  );

  const sim = titleTokenSimilarity(
    "Senior TypeScript Engineer Remote",
    "Senior TypeScript Engineer (Remote)"
  );
  assert.ok(sim >= 0.85);
});

test("personalized opportunity matcher scores aligned opportunities higher", () => {
  const prefs = {
    educationLevel: "masters",
    experienceLevel: "intermediate",
    skills: ["TypeScript", "React", "Python"],
    interests: ["AI", "developer tools"],
    preferredCategories: ["jobs-internships", "scholarships"],
    preferredLocations: ["Remote"],
    jobPreferences: { remoteOnly: true },
    scholarshipPreferences: {},
    notificationSettings: {
      inApp: true,
      email: false,
      deadlineReminders: true,
      digestFrequency: "daily",
    },
  };

  const strongOpp = {
    id: "1",
    title: "AI Developer Tools Engineer",
    category_slug: "jobs-internships",
    location: "Remote",
    is_remote: 1,
    skills_required: JSON.stringify(["TypeScript", "React", "Docker"]),
    eligibility: JSON.stringify(["Remote Eligible"]),
    description: "Build AI developer tools using TypeScript and React.",
    deadline: null,
  };

  const weakOpp = {
    id: "2",
    title: "On-site Structural Civil Inspector",
    category_slug: "grants-competitions",
    location: "Berlin",
    is_remote: 0,
    skills_required: JSON.stringify(["AutoCAD", "Surveying"]),
    eligibility: JSON.stringify(["Nonprofits / Universities"]),
    description: "Physical bridge inspection.",
    deadline: null,
  };

  const strongMatch = computePersonalMatch(strongOpp, prefs);
  const weakMatch = computePersonalMatch(weakOpp, prefs);

  assert.ok(strongMatch.matchPercentage > weakMatch.matchPercentage);
  assert.ok(strongMatch.relevantSkills.includes("TypeScript"));
  assert.ok(strongMatch.missingRequirements.includes("Docker"));
});
