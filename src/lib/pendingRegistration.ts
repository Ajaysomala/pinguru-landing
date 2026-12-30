// Password chosen on the register step, held only in memory until the
// email OTP is verified. The backend saves the password at verification
// time (not at registration), so the verify request must carry it.
//
// Deliberately NOT localStorage/sessionStorage, NOT the URL and NOT
// router/history state: a page refresh, a new tab or a shared link loses
// it, and the verify screen then asks the user to enter it again. That
// is the safe failure mode for a credential.
let pending: { email: string; password: string } | null = null;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function setPendingRegistrationPassword(email: string, password: string): void {
  pending = { email: normalizeEmail(email), password };
}

/** Returns the in-memory password only when it belongs to this email. */
export function getPendingRegistrationPassword(email: string): string {
  if (!pending || pending.email !== normalizeEmail(email)) return '';
  return pending.password;
}

export function clearPendingRegistrationPassword(): void {
  pending = null;
}
