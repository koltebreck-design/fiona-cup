// The checks for the Profile form and the sign-in boxes. Kept apart from the
// screens so they can be tested.

/** The colors a player can pick for their ring. No pink: that belongs to Fiona. */
/** Ring colors, in the groups the Profile picker shows them in. The first eight are the
 * originals; bold, metallic and gradient ones came later. */
export const COLOR_GROUPS = [
  { name: "Classic", colors: ["teal", "green", "mint", "sky", "violet", "orange", "gold", "silver"] },
  { name: "Bold", colors: ["pink", "chartreuse", "red"] },
  { name: "Metallic", colors: ["chrome", "gold-leaf", "bronze"] },
  { name: "Gradient", colors: ["aqua", "sunset", "aurora"] },
] as const;
export const PROFILE_COLORS = COLOR_GROUPS.flatMap((g) => g.colors);
export type ProfileColor = (typeof COLOR_GROUPS)[number]["colors"][number];

export const COLOR_NAMES: Record<ProfileColor, string> = {
  teal: "Teal",
  green: "Green",
  mint: "Mint",
  sky: "Sky",
  violet: "Violet",
  orange: "Orange",
  gold: "Gold",
  silver: "Silver",
  pink: "Pink",
  chartreuse: "Chartreuse",
  red: "Red",
  chrome: "Chrome",
  "gold-leaf": "Gold leaf",
  bronze: "Bronze",
  aqua: "Aqua",
  sunset: "Sunset",
  aurora: "Aurora",
};

export function isProfileColor(v: unknown): v is ProfileColor {
  return typeof v === "string" && (PROFILE_COLORS as readonly string[]).includes(v);
}

export type ProfileInput = {
  displayName: string;
  nickname: string | null;
  handicapIndex: number | null;
  color: ProfileColor;
};

export type ProfileCheck =
  | { ok: true; value: ProfileInput }
  | { ok: false; errors: Partial<Record<keyof ProfileInput, string>> };

/** Checks the Profile form. Handicap index: blank, or -10 to 54 (plus handicaps are below 0). */
export function checkProfile(raw: { displayName?: unknown; nickname?: unknown; handicapIndex?: unknown; color?: unknown }): ProfileCheck {
  const errors: Partial<Record<keyof ProfileInput, string>> = {};
  const displayName = String(raw.displayName ?? "").trim().replace(/\s+/g, " ");
  const nicknameRaw = String(raw.nickname ?? "").trim().replace(/\s+/g, " ");
  const hcpRaw = String(raw.handicapIndex ?? "").trim().replace(",", ".");

  if (!displayName) errors.displayName = "Add your name.";
  else if (displayName.length > 40) errors.displayName = "Keep it to 40 letters.";
  if (nicknameRaw.length > 24) errors.nickname = "Keep it to 24 letters.";

  let handicapIndex: number | null = null;
  if (hcpRaw) {
    // "+2.1" is how golfers write a plus handicap: stored as -2.1.
    const n = hcpRaw.startsWith("+") ? -Number(hcpRaw.slice(1)) : Number(hcpRaw);
    if (!Number.isFinite(n) || n < -10 || n > 54) errors.handicapIndex = "Use a number from +10 to 54.";
    else handicapIndex = Math.round(n * 10) / 10;
  }
  if (!isProfileColor(raw.color)) errors.color = "Pick a color.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { displayName, nickname: nicknameRaw || null, handicapIndex, color: raw.color as ProfileColor },
  };
}

/** Shows a handicap index the way golfers write it: 12.4, or +2.1 for a plus handicap. */
export function formatIndex(n: number | null): string {
  if (n === null) return "–";
  return n < 0 ? `+${(-n).toFixed(1)}` : n.toFixed(1);
}

/**
 * The handicap box with its + button: splits typed text like "+2.1" into the + and the number,
 * and joins them back. Phone number pads have no + key, so the + is a button of its own.
 * Only digits and one decimal point stay in the number ("," becomes ".").
 */
export function splitIndexText(text: string): { plus: boolean; digits: string } {
  const t = text.trim();
  return { plus: /^[+-]/.test(t), digits: cleanIndexDigits(t.replace(/^[+-]/, "")) };
}
export function cleanIndexDigits(text: string): string {
  const [whole, ...rest] = text.replace(",", ".").replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("")}` : whole;
}
/** "+" alone means the + is on and the number is still to come. */
export function joinIndexText(plus: boolean, digits: string): string {
  return plus ? `+${digits}` : digits;
}

export function cleanEmail(v: unknown): string | null {
  const email = String(v ?? "").trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** The code from the email: 6 to 10 digits (spaces are ignored). */
export function cleanCode(v: unknown): string | null {
  const code = String(v ?? "").replace(/\s+/g, "");
  return /^\d{6,10}$/.test(code) ? code : null;
}

/** Up to two letters for the circle when there's no photo: "Kolte Breck" → "KB". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0];
  return letters.toUpperCase();
}
