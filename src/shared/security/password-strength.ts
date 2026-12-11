export interface PasswordScore {
  score: number;
  label: "Very Weak" | "Weak" | "Good" | "Strong" | "Very Strong";
  colorClass: string;
  feedback: string;
}

/** Scores password strength for local presentation and reports. */
export function evaluatePasswordStrength(password?: string): PasswordScore {
  if (!password) {
    return { score: 0, label: "Very Weak", colorClass: "bg-red-500", feedback: "Enter a password" };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 0.5;
  if (/[0-9]/.test(password)) score += 0.5;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const finalScore = Math.min(4, Math.floor(score));
  switch (finalScore) {
    case 0:
      return { score: 0, label: "Very Weak", colorClass: "bg-red-600", feedback: "Too short or predictable" };
    case 1:
      return { score: 1, label: "Weak", colorClass: "bg-orange-500", feedback: "Weak password. Add length and symbols" };
    case 2:
      return { score: 2, label: "Good", colorClass: "bg-yellow-500", feedback: "Good password" };
    case 3:
      return { score: 3, label: "Strong", colorClass: "bg-emerald-600", feedback: "Strong password" };
    default:
      return { score: 4, label: "Very Strong", colorClass: "bg-green-600", feedback: "Excellent entropy" };
  }
}
