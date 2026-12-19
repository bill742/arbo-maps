/**
 * Where privacy and data-protection enquiries go.
 *
 * If it is not configured the notice omits its contact section rather than
 * rendering a dead link — but a deployment that collects anything should set
 * it, since the UK GDPR requires a route for people to exercise their rights.
 */
export const privacyContactEmail = process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "";
