/**
 * Client-safe phone number normalization utility.
 * Canonicalizes Indian phone numbers to E.164 format (+91XXXXXXXXXX).
 *
 * Handles all common input variations:
 *   "9327544328"      → "+919327544328"
 *   "+919327544328"   → "+919327544328"
 *   "09327544328"     → "+919327544328"
 *   "919327544328"    → "+919327544328"
 *   "+91 93275 44328" → "+919327544328"
 */
export function normalizePhoneInput(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return '';

    // Strip everything except digits and leading +
    const cleaned = trimmed.replace(/[^+0-9]/g, '');
    if (!cleaned) return '';

    // If already has + prefix
    if (cleaned.startsWith('+')) {
        const digitsAfterPlus = cleaned.slice(1);
        // +91XXXXXXXXXX → canonical E.164
        if (digitsAfterPlus.length === 12 && digitsAfterPlus.startsWith('91')) {
            return `+${digitsAfterPlus}`;
        }
        // Other country code, return cleaned
        return cleaned;
    }

    // Pure digits from here
    const digits = cleaned;

    // 10 digits → bare Indian number (e.g. "9327544328")
    if (digits.length === 10) {
        return `+91${digits}`;
    }

    // 11 digits starting with 0 → Indian trunk prefix (e.g. "09327544328")
    if (digits.length === 11 && digits.startsWith('0')) {
        return `+91${digits.slice(1)}`;
    }

    // 12 digits starting with 91 → missing + (e.g. "919327544328")
    if (digits.length === 12 && digits.startsWith('91')) {
        return `+${digits}`;
    }

    // Fallback: return cleaned
    return cleaned;
}
