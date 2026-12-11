"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const CATEGORY_OPTIONS = [
  { slug: "business-opportunities", label: "Business Opportunities" },
  { slug: "scholarships", label: "Scholarships" },
  { slug: "jobs-internships", label: "Jobs & Internships" },
  { slug: "startup-ideas", label: "Startup Ideas" },
  { slug: "grants-competitions", label: "Grants & Competitions" },
  { slug: "market-gaps", label: "Market Gaps" },
];

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Profile
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  // Preferences
  const [educationLevel, setEducationLevel] = useState("bachelors");
  const [experienceLevel, setExperienceLevel] = useState("intermediate");
  const [skillsText, setSkillsText] = useState("");
  const [interestsText, setInterestsText] = useState("");
  const [locationsText, setLocationsText] = useState("");
  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [fundingType, setFundingType] = useState("any");
  const [inAppAlerts, setInAppAlerts] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [deadlineReminders, setDeadlineReminders] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [meRes, prefRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/preferences"),
        ]);
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.user) {
            setFullName(meData.user.fullName || "");
            setEmail(meData.user.email || "");
          }
        }
        if (prefRes.ok) {
          const prefData = await prefRes.json();
          const p = prefData.preferences;
          if (p) {
            setEducationLevel(p.educationLevel || "bachelors");
            setExperienceLevel(p.experienceLevel || "intermediate");
            setSkillsText((p.skills || []).join(", "));
            setInterestsText((p.interests || []).join(", "));
            setLocationsText((p.preferredLocations || []).join(", "));
            setPreferredCategories(p.preferredCategories || []);
            setRemoteOnly(Boolean(p.jobPreferences?.remoteOnly));
            setFundingType(p.scholarshipPreferences?.fundingType || "any");
            setInAppAlerts(p.notificationSettings?.inApp ?? true);
            setEmailAlerts(p.notificationSettings?.email ?? false);
            setDeadlineReminders(p.notificationSettings?.deadlineReminders ?? true);
          }
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  function toggleCategory(slug: string) {
    setPreferredCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update profile.");
        return;
      }
      setMessage("Profile updated successfully.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    setMessage(null);
    setError(null);
    try {
      const splitList = (s: string) =>
        s
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);

      const res = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          educationLevel,
          experienceLevel,
          skills: splitList(skillsText),
          interests: splitList(interestsText),
          preferredCategories,
          preferredLocations: splitList(locationsText),
          jobPreferences: {
            remoteOnly,
            employmentTypes: ["full-time", "internship"],
            minCompensation: "",
          },
          scholarshipPreferences: {
            fundingType,
            targetRegions: splitList(locationsText),
          },
          notificationSettings: {
            inApp: inAppAlerts,
            email: emailAlerts,
            deadlineReminders,
            digestFrequency: "daily",
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save preferences.");
        return;
      }
      setMessage("Matching preferences saved. Opportunity rankings have been updated.");
    } finally {
      setSavingPrefs(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-zinc-400 gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
        Loading profile and preferences...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Profile &amp; Matching Preferences
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Customize your background and target criteria so AI Opportunity Radar ranks the highest
          relevance opportunities for you.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Account Profile */}
      <Card className="p-6 bg-[#18181B]">
        <form onSubmit={saveProfile} className="space-y-4">
          <h2 className="text-base font-semibold text-white">Account Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-xs text-zinc-300">
                Full name
              </label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs text-zinc-300">
                Email address
              </label>
              <Input id="email" value={email} disabled className="opacity-60" />
            </div>
          </div>
          <Button type="submit" size="sm" variant="secondary" disabled={savingProfile}>
            <Save className="h-3.5 w-3.5" />
            {savingProfile ? "Saving..." : "Update Profile"}
          </Button>
        </form>
      </Card>

      {/* Personalized Matching Preferences */}
      <Card className="p-6 bg-[#18181B]">
        <form onSubmit={savePreferences} className="space-y-6">
          <h2 className="text-base font-semibold text-white">
            Personalized Discovery &amp; Notification Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="education" className="text-xs text-zinc-300">
                Education level
              </label>
              <select
                id="education"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="h-10 w-full rounded-xl bg-[#111115] border border-white/10 px-3 text-sm text-zinc-200"
              >
                <option value="high_school">High School</option>
                <option value="bachelors">Bachelor&apos;s</option>
                <option value="masters">Master&apos;s</option>
                <option value="phd">PhD / Research</option>
                <option value="bootcamp">Bootcamp</option>
                <option value="self_taught">Self-Taught</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="experience" className="text-xs text-zinc-300">
                Experience level
              </label>
              <select
                id="experience"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="h-10 w-full rounded-xl bg-[#111115] border border-white/10 px-3 text-sm text-zinc-200"
              >
                <option value="student">Student / Intern</option>
                <option value="entry">Entry Level</option>
                <option value="intermediate">Intermediate</option>
                <option value="senior">Senior / Staff</option>
                <option value="executive">Executive</option>
                <option value="founder">Founder / Builder</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="funding" className="text-xs text-zinc-300">
                Scholarship funding
              </label>
              <select
                id="funding"
                value={fundingType}
                onChange={(e) => setFundingType(e.target.value)}
                className="h-10 w-full rounded-xl bg-[#111115] border border-white/10 px-3 text-sm text-zinc-200"
              >
                <option value="any">Any funding</option>
                <option value="full">Fully funded</option>
                <option value="partial">Partial award</option>
                <option value="fellowship">Research fellowship</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="skills" className="text-xs text-zinc-300">
              Skills (comma-separated)
            </label>
            <Input
              id="skills"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="TypeScript, Python, React, Machine Learning, Grant Writing"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="interests" className="text-xs text-zinc-300">
                Interests &amp; domains (comma-separated)
              </label>
              <Input
                id="interests"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="AI, Climate, Developer Tools, Biotech"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="locations" className="text-xs text-zinc-300">
                Preferred locations (comma-separated)
              </label>
              <Input
                id="locations"
                value={locationsText}
                onChange={(e) => setLocationsText(e.target.value)}
                placeholder="Remote, Global, Europe, United States"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-zinc-300">Preferred Opportunity Categories</div>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((cat) => {
                const active = preferredCategories.includes(cat.slug);
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => toggleCategory(cat.slug)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#6366F1]/20 border-[#6366F1]/50 text-indigo-200"
                        : "bg-[#111115] border-white/[0.08] text-zinc-400 hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.07] text-xs">
            <label className="flex items-center gap-2.5 text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="rounded border-zinc-700 bg-[#111115]"
              />
              Prefer remote-friendly roles &amp; opportunities
            </label>
            <label className="flex items-center gap-2.5 text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inAppAlerts}
                onChange={(e) => setInAppAlerts(e.target.checked)}
                className="rounded border-zinc-700 bg-[#111115]"
              />
              Enable in-app discovery alerts
            </label>
            <label className="flex items-center gap-2.5 text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={deadlineReminders}
                onChange={(e) => setDeadlineReminders(e.target.checked)}
                className="rounded border-zinc-700 bg-[#111115]"
              />
              Enable approaching deadline reminders (7 days)
            </label>
            <label className="flex items-center gap-2.5 text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="rounded border-zinc-700 bg-[#111115]"
              />
              Send email alerts (when SMTP/Resend is configured)
            </label>
          </div>

          <Button type="submit" disabled={savingPrefs}>
            <Save className="h-4 w-4" />
            {savingPrefs ? "Saving Preferences..." : "Save Matching Preferences"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
