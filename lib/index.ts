import subaddress from '@bredele/subaddress';

type AllowPredicate = (email: string) => boolean | Promise<boolean>;
type AllowCriteria = string[] | AllowPredicate;

/**
 * Determines if an email should be allowed to keep its subaddress
 */

async function shouldAllow(
  email: string,
  allowCriteria: AllowCriteria
): Promise<boolean> {
  // Handle function-based criteria
  if (typeof allowCriteria === 'function') {
    try {
      return await allowCriteria(email);
    } catch {
      return false;
    }
  } else if (Array.isArray(allowCriteria)) {
    if (allowCriteria.includes(email)) return true;

    const domain = email.slice(email.lastIndexOf('@') + 1);
    const baseEmail = subaddress(email);

    // Check in order of specificity: exact email > base email > domain
    return allowCriteria.includes(baseEmail) || allowCriteria.includes(domain);
  }
  return false;
}

/**
 * Conditionally allows email subaddressing based on allow criteria.
 *
 * @param allowCriteria - Array of allowed domains/emails or a predicate function
 * @returns The original email if allowed, or the email with subaddress stripped
 */

export default async function allowSubaddress(
  email: string,
  allowCriteria: AllowCriteria
): Promise<string> {
  const allowed = await shouldAllow(email, allowCriteria);
  return allowed ? email : subaddress(email);
}
