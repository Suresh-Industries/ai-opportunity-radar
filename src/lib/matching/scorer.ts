export interface UserPreferencesData {
  educationLevel: string;
  experienceLevel: string;
  skills: string[];
  interests: string[];
  preferredCategories: string[];
  preferredLocations: string[];
  jobPreferences: {
    remoteOnly?: boolean;
    employmentTypes?: string[];
    minCompensation?: string;
  };
  scholarshipPreferences: {
    fundingType?: string;
    targetRegions?: string[];
  };
  notificationSettings: {
    inApp: boolean;
    email: boolean;
    deadlineReminders: boolean;
    digestFrequency: string;
  };
}

export interface MatchableOpportunity {
  id: string;
  title: string;
  category_slug: string;
  location: string;
  is_remote: number;
  skills_required: string;
  eligibility: string;
  description: string;
  deadline: string | null;
}

export interface PersonalMatchResult {
  matchPercentage: number;
  reasons: string[];
  relevantSkills: string[];
  missingRequirements: string[];
  recommendedNextAction: string;
}

function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function computePersonalMatch(
  opp: MatchableOpportunity,
  prefs: UserPreferencesData | null
): PersonalMatchResult {
  const oppSkills = safeJsonArray(opp.skills_required);
  const oppEligibility = safeJsonArray(opp.eligibility);

  if (!prefs) {
    return {
      matchPercentage: 50,
      reasons: ["Complete your profile preferences to unlock personalized matching."],
      relevantSkills: [],
      missingRequirements: oppSkills.slice(0, 4),
      recommendedNextAction: "Set your skills and interests in Settings.",
    };
  }

  let score = 35; // baseline alignment before specific criteria
  const reasons: string[] = [];

  // 1. Category match (+22)
  if (prefs.preferredCategories.includes(opp.category_slug)) {
    score += 22;
    reasons.push(`Matches your preferred category (${opp.category_slug.replace(/-/g, " ")})`);
  }

  // 2. Skill overlap (up to +25)
  const userSkillSet = new Set(prefs.skills.map((s) => s.toLowerCase()));
  const relevantSkills: string[] = [];
  const missingRequirements: string[] = [];

  for (const skill of oppSkills) {
    if (userSkillSet.has(skill.toLowerCase())) {
      relevantSkills.push(skill);
    } else {
      missingRequirements.push(skill);
    }
  }

  if (relevantSkills.length > 0) {
    const ratio = oppSkills.length > 0 ? relevantSkills.length / oppSkills.length : 0.5;
    score += Math.min(25, Math.round(10 + ratio * 15));
    reasons.push(`Aligns with ${relevantSkills.length} of your skills (${relevantSkills.slice(0, 3).join(", ")})`);
  }

  // 3. Interests keyword overlap (up to +12)
  const textLower = `${opp.title} ${opp.description}`.toLowerCase();
  const matchedInterests = prefs.interests.filter((i) => textLower.includes(i.toLowerCase()));
  if (matchedInterests.length > 0) {
    score += Math.min(12, matchedInterests.length * 6);
    reasons.push(`Matches your interest in ${matchedInterests.slice(0, 2).join(", ")}`);
  }

  // 4. Location / remote preference (+10)
  const wantsRemote = Boolean(prefs.jobPreferences?.remoteOnly);
  const locLower = opp.location.toLowerCase();
  const locationMatch =
    (wantsRemote && (opp.is_remote === 1 || locLower.includes("remote") || locLower.includes("global"))) ||
    prefs.preferredLocations.some(
      (loc) => locLower.includes(loc.toLowerCase()) || loc.toLowerCase() === "global"
    );

  if (locationMatch) {
    score += 10;
    reasons.push(opp.is_remote === 1 ? "Matches remote-friendly preference" : "Matches preferred location");
  }

  // 5. Education / experience alignment (+6)
  const eligText = oppEligibility.join(" ").toLowerCase();
  if (
    (prefs.educationLevel === "phd" && eligText.includes("phd")) ||
    (prefs.educationLevel === "masters" && eligText.includes("graduate")) ||
    (prefs.educationLevel === "bachelors" && eligText.includes("undergraduate")) ||
    (prefs.experienceLevel === "student" && eligText.includes("intern")) ||
    (prefs.experienceLevel === "founder" && eligText.includes("founder"))
  ) {
    score += 6;
    reasons.push("Aligned with your education or career stage");
  }

  const matchPercentage = Math.max(15, Math.min(98, score));
  if (reasons.length === 0) {
    reasons.push("Discovered within your monitored radar categories.");
  }

  let recommendedNextAction = "Review the full requirements on the official source page.";
  if (opp.deadline) {
    const daysLeft = Math.ceil((new Date(opp.deadline).getTime() - Date.now()) / 86400_000);
    if (daysLeft >= 0 && daysLeft <= 7) {
      recommendedNextAction = `Deadline in ${daysLeft} day(s) — prioritize reviewing and starting your application.`;
    } else if (daysLeft > 7) {
      recommendedNextAction = `Save to Application Tracker and prepare materials ahead of the ${new Date(
        opp.deadline
      ).toLocaleDateString("en-US", { month: "short", day: "numeric" })} deadline.`;
    }
  } else if (missingRequirements.length > 0) {
    recommendedNextAction = `Check whether ${missingRequirements[0]} is required or preferred before applying.`;
  }

  return {
    matchPercentage,
    reasons,
    relevantSkills,
    missingRequirements: missingRequirements.slice(0, 6),
    recommendedNextAction,
  };
}
