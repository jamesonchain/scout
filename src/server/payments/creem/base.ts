/** Live API, or Creem's test API for a test key (creem_test_…), which only ever runs locally. */
export function creemApiBase(apiKey: string): string {
  return apiKey.startsWith("creem_test_") ? "https://test-api.creem.io/v1" : "https://api.creem.io/v1";
}
