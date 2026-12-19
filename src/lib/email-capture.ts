/**
 * Configuration for the optional "join the waiting list" email capture.
 *
 * Only the configuration exists so far: the form, its server actions and the
 * confirmation route were removed when this project was scaffolded from
 * NextStarter, and will be rebuilt when the waiting list is added. `/privacy`
 * already reads this flag to decide whether to describe sign-ups, so with any
 * value below missing it evaluates false and the notice says there are no
 * forms.
 *
 * Sign-up is double opt-in. Submitting the form only sends a confirmation
 * email; the address becomes a Resend Contact in one Segment when its owner
 * clicks through. Nothing is stored before then, so there is no database to
 * run.
 *
 * Every value here is server-only on purpose: nothing may reach the client
 * bundle. Read them from server components and server actions only.
 */

/** Resend API key with access to Contacts and Emails. */
export const resendApiKey = process.env.RESEND_API_KEY || "";

/** The Resend Segment that confirmed contacts are added to. */
export const resendSegmentId = process.env.RESEND_SEGMENT_ID || "";

/**
 * Sender for the confirmation email, on a domain verified in Resend, e.g.
 * `Arbo Maps <updates@example.com>`.
 */
export const resendFrom = process.env.RESEND_FROM || "";

/**
 * Secret that encrypts the confirmation link's token. Anyone holding it could
 * mint links that add arbitrary addresses, so it gets a minimum length.
 */
export const emailConfirmSecret = process.env.EMAIL_CONFIRM_SECRET || "";

/**
 * Whether the email capture is live on this deployment.
 *
 * Fails closed: missing any value switches the whole surface off rather than
 * showing a form that cannot send its confirmation email.
 */
export const isEmailCaptureEnabled =
  resendApiKey.length > 0 &&
  resendSegmentId.length > 0 &&
  resendFrom.length > 0 &&
  emailConfirmSecret.length >= 32;
