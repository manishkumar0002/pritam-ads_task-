const { verifySignature } = require("../src/webhooks/leadAdsWebhook");

describe("Webhook Signature Validation", () => {
  const appSecret = "test-secret";
  const testBody = '{"test":"data"}';

  test("should verify valid signature", () => {
    const crypto = require("crypto");
    const hash = crypto.createHmac("sha256", appSecret).update(testBody, "utf8").digest("hex");
    const signature = `sha256=${hash}`;

    const result = verifySignature(testBody, signature, appSecret);
    expect(result).toBe(true);
  });

  test("should reject invalid signature", () => {
    const invalidSignature = "sha256=invalid";
    const result = verifySignature(testBody, invalidSignature, appSecret);
    expect(result).toBe(false);
  });

  test("should reject missing signature", () => {
    const result = verifySignature(testBody, undefined, appSecret);
    expect(result).toBe(false);
  });

  test("should reject missing app secret", () => {
    const result = verifySignature(testBody, "sha256=test", undefined);
    expect(result).toBe(false);
  });
});
