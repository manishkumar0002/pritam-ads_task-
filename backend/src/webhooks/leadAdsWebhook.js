const crypto = require("crypto");
const config = require("../config/env");
const metaGraphAPI = require("../services/metaGraphAPI");
const leadService = require("../services/leadService");

/**
 * Verify Meta webhook signature
 * @param {string} body - Raw request body
 * @param {string} signature - X-Hub-Signature-256 header
 * @param {string} appSecret - Meta App Secret
 * @returns {boolean}
 */
function verifySignature(body, signature, appSecret) {
  if (!signature || !appSecret) {
    return false;
  }

  try {
    const hash = crypto.createHmac("sha256", appSecret).update(body, "utf8").digest("hex");

    return `sha256=${hash}` === signature;
  } catch (error) {
    console.error("[Webhook] Signature error:", error.message);
    return false;
  }
}

/**
 * Create webhook handler factory
 * @param {function} broadcastFunction - Function to broadcast to WebSocket clients
 * @returns {function} Express middleware
 */
function createWebhookHandler(broadcastFunction) {
  return async (req, res) => {
    try {
      const signature = req.headers["x-hub-signature-256"];
      const rawBody = JSON.stringify(req.body);

      // Log the webhook received
      console.log("[Webhook] Received webhook event");

      // Validate signature
      if (!verifySignature(rawBody, signature, config.metaAppSecret)) {
        console.error("[Webhook] Invalid signature");
        await leadService.logWebhookAudit(null, false, req.body);
        return res.status(403).json({ error: "Forbidden" });
      }

      // Extract lead_id from webhook payload
      const leadId = req.body.entry?.[0]?.changes?.[0]?.value?.leadgen_id;
      if (!leadId) {
        console.warn("[Webhook] No lead_id in webhook payload");
        await leadService.logWebhookAudit(null, true, req.body);
        return res.status(400).json({ error: "Bad request - missing lead_id" });
      }

      console.log("[Webhook] Processing lead:", leadId);

      // Return 200 immediately (async processing)
      res.status(200).json({ success: true });

      // Process lead asynchronously
      try {
        // Fetch full lead data from Graph API
        const leadData = await metaGraphAPI.fetchLead(leadId);

        // Store in database
        const createdLead = await leadService.createLead(leadData);

        // Log audit
        await leadService.logWebhookAudit(leadId, true, req.body);

        // Broadcast to React Native via WebSocket if lead is new
        if (createdLead) {
          broadcastFunction({
            id: createdLead.id,
            lead_id: createdLead.lead_id,
            full_name: createdLead.full_name,
            email: createdLead.email,
            phone_number: createdLead.phone_number,
            created_at: createdLead.created_at,
          });

          console.log("[Webhook] Lead processed and broadcast:", leadId);
        } else {
          console.log("[Webhook] Lead already processed:", leadId);
        }
      } catch (error) {
        console.error("[Webhook] Error processing lead:", error.message);
        await leadService.logWebhookAudit(leadId, true, req.body);
        // Don't throw - webhook already returned 200
      }
    } catch (error) {
      console.error("[Webhook] Unexpected error:", error.message);
      if (!res.headersSent) {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  };
}

module.exports = {
  createWebhookHandler,
  verifySignature,
};
