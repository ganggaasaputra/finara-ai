import { emailConfigured } from "@/lib/email";
import { mobileRoute, reply } from "@/lib/mobile-api";
import { hasPin } from "@/lib/pin-lock";
import { profileValues } from "@/lib/profile";

// Isi layar Profil.
//   GET /api/mobile/account

export const GET = mobileRoute(async ({ user, db }) => {
  const [avatar, profile, preference, pinCreated] = await Promise.all([
    db.avatar.findUnique({ where: { userId: user.id }, select: { image: true } }),
    db.profile.findUnique({ where: { userId: user.id } }),
    db.reminderPref.findUnique({ where: { userId: user.id }, select: { emailBills: true, budgetAlerts: true } }),
    hasPin(user.id),
  ]);
  return reply({
    name: user.name,
    email: user.email,
    avatar: avatar?.image ?? null,
    /** null bila data dirinya belum pernah diisi. */
    profile: profile && profileValues(profile),
    preferences: { emailBills: preference?.emailBills ?? false, budgetAlerts: preference?.budgetAlerts ?? true, emailAvailable: emailConfigured() },
    hasPin: pinCreated,
  });
});
