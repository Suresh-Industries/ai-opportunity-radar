import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  avatarUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
});

export const preferencesSchema = z.object({
  educationLevel: z.enum(["high_school", "bachelors", "masters", "phd", "bootcamp", "self_taught"]),
  experienceLevel: z.enum(["student", "entry", "intermediate", "senior", "executive", "founder"]),
  skills: z.array(z.string().trim().min(1).max(40)).max(40),
  interests: z.array(z.string().trim().min(1).max(50)).max(30),
  preferredCategories: z.array(z.string().trim().min(1).max(40)).max(10),
  preferredLocations: z.array(z.string().trim().min(1).max(60)).max(20),
  jobPreferences: z.object({
    remoteOnly: z.boolean().default(false),
    employmentTypes: z.array(z.string()).default(["full-time", "internship"]),
    minCompensation: z.string().max(60).optional().default(""),
  }),
  scholarshipPreferences: z.object({
    fundingType: z.enum(["any", "full", "partial", "fellowship"]).default("any"),
    targetRegions: z.array(z.string()).default([]),
  }),
  notificationSettings: z.object({
    inApp: z.boolean().default(true),
    email: z.boolean().default(false),
    deadlineReminders: z.boolean().default(true),
    digestFrequency: z.enum(["immediate", "daily", "weekly"]).default("daily"),
  }),
});

export const noteSchema = z.object({
  opportunityId: z.string().trim().min(1),
  content: z.string().trim().min(1, "Note cannot be empty").max(4000),
});

export const APPLICATION_STATUSES = [
  "Interested",
  "Planning to Apply",
  "Applied",
  "Shortlisted",
  "Rejected",
  "Completed",
] as const;

export const applicationUpdateSchema = z.object({
  opportunityId: z.string().trim().min(1),
  status: z.enum(APPLICATION_STATUSES),
  reminderAt: z.string().datetime().nullable().optional().or(z.literal("")),
  notes: z.string().max(2000).nullable().optional(),
});

export const sourceUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  endpointUrl: z.string().trim().url().optional(),
  rateLimitRpm: z.number().int().min(1).max(120).optional(),
  isEnabled: z.boolean().optional(),
  respectsRobots: z.boolean().optional(),
});

export const createSourceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  sourceType: z.enum(["api", "rss", "atom"]),
  categorySlug: z.string().trim().min(2).max(60),
  endpointUrl: z.string().trim().url(),
  rateLimitRpm: z.number().int().min(1).max(120).default(20),
  respectsRobots: z.boolean().default(true),
  isEnabled: z.boolean().default(true),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(["user", "admin"]).optional(),
  isActive: z.boolean().optional(),
});

export const adminOpportunityUpdateSchema = z.object({
  status: z.enum(["active", "archived", "expired"]).optional(),
  isDuplicate: z.boolean().optional(),
  categorySlug: z.string().trim().min(2).max(60).optional(),
});
