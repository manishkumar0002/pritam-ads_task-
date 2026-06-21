const db = require("../database/connection");

/**
 * Create a new lead in the database
 * @param {object} leadData - Lead data from Meta Graph API
 * @returns {Promise<object>} Created lead record
 */
async function createLead(leadData) {
  try {
    const query = `
      INSERT INTO leads (
        lead_id, ad_id, form_id, full_name, email, phone_number, raw_data
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (lead_id) DO NOTHING
      RETURNING *;
    `;

    const result = await db.query(query, [
      leadData.id,
      leadData.ad_id || null,
      leadData.form_id || null,
      leadData.full_name || null,
      leadData.email || null,
      leadData.phone_number || null,
      JSON.stringify(leadData.raw_data),
    ]);

    if (result.rows.length === 0) {
      console.warn("[LeadService] Lead already exists:", leadData.id);
      return null;
    }

    console.log("[LeadService] Lead created:", leadData.id);
    return result.rows[0];
  } catch (error) {
    console.error("[LeadService] Error creating lead:", error.message);
    throw error;
  }
}

/**
 * Get paginated list of leads
 * @param {number} limit - Number of records to fetch
 * @param {number} offset - Offset for pagination
 * @returns {Promise<object>} Leads, total count, and hasMore flag
 */
async function getLeads(limit = 20, offset = 0) {
  try {
    const result = await db.query(
      "SELECT id, lead_id, full_name, email, phone_number, created_at FROM leads ORDER BY created_at DESC LIMIT $1 OFFSET $2",
      [limit, offset],
    );

    const countResult = await db.query("SELECT COUNT(*) as count FROM leads");
    const total = parseInt(countResult.rows[0].count);

    return {
      leads: result.rows,
      total,
      hasMore: offset + limit < total,
    };
  } catch (error) {
    console.error("[LeadService] Error fetching leads:", error.message);
    throw error;
  }
}

/**
 * Get a single lead by ID
 * @param {string} leadId - Lead ID
 * @returns {Promise<object>} Lead data
 */
async function getLeadById(leadId) {
  try {
    const result = await db.query("SELECT * FROM leads WHERE lead_id = $1", [leadId]);

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error("[LeadService] Error fetching lead:", error.message);
    throw error;
  }
}

/**
 * Log webhook audit entry
 * @param {string} leadId - Lead ID
 * @param {boolean} signatureValid - Whether signature was valid
 * @param {object} payload - Webhook payload
 * @returns {Promise<void>}
 */
async function logWebhookAudit(leadId, signatureValid, payload) {
  try {
    await db.query("INSERT INTO webhook_audit_log (lead_id, signature_valid, payload) VALUES ($1, $2, $3)", [
      leadId,
      signatureValid,
      JSON.stringify(payload),
    ]);
  } catch (error) {
    console.error("[LeadService] Error logging webhook audit:", error.message);
    // Don't throw - this is non-critical
  }
}

module.exports = {
  createLead,
  getLeads,
  getLeadById,
  logWebhookAudit,
};
