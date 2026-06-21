const crypto = require("crypto");
const config = require("../config/env");

/**
 * Verify Meta webhook signature
 * @param {string} body - Raw request body (must be unparsed JSON string)
 * @param {string} signature - X-Hub-Signature-256 header value
 * @param {string} appSecret - Meta App Secret
 * @returns {boolean} true if signature is valid
 */
function verifySignature(body, signature, appSecret) {
  if (!signature || !appSecret) {
    console.warn("[Signature] Missing signature or app secret");
    return false;
  }

  try {
    const hash = crypto.createHmac("sha256", appSecret).update(body, "utf8").digest("hex");

    const expectedSignature = `sha256=${hash}`;
    const isValid = expectedSignature === signature;

    if (!isValid) {
      console.error("[Signature] Signature mismatch");
      console.error("[Signature] Expected:", expectedSignature);
      console.error("[Signature] Received:", signature);
    }

    return isValid;
  } catch (error) {
    console.error("[Signature] Verification error:", error.message);
    return false;
  }
}

/**
 * Express middleware to validate Meta webhook signature
 */
function validateSignatureMiddleware(req, res, next) {
  const signature = req.headers["x-hub-signature-256"];
  const body = req.rawBody || JSON.stringify(req.body);

  if (!verifySignature(body, signature, config.metaAppSecret)) {
    console.error("[Middleware] Invalid webhook signature");
    return res.status(403).json({ error: "Invalid signature" });
  }

  next();
}

module.exports = {
  verifySignature,
  validateSignatureMiddleware,
};
