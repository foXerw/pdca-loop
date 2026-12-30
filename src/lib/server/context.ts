import 'server-only';

// The single account is provisioned by npm run setup. Identity lookup must
// never write data during page rendering or in parallel layout queries.
export async function getCurrentUserId(): Promise<string> {
  return 'single-user';
}
