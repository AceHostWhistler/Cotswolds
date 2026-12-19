/**
 * The private minimum-spend booking link: /private-booking/<key>. The key lives only in the
 * MIN_SPEND_LINK_KEY environment variable (the repository is public, so never in code).
 */
export function offerKeyValid(key: unknown): boolean {
  const expected = process.env.MIN_SPEND_LINK_KEY;
  return typeof key === 'string' && !!expected && expected.length >= 12 && key === expected;
}
