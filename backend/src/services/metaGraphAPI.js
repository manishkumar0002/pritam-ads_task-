const axios = require("axios");
const config = require("../config/env");

// Create axios instance for Graph API
const graphAPI = axios.create({
  baseURL: "https://graph.instagram.com/v18.0",
  timeout: 10000,
});

/**
 * Fetch lead data from Meta Graph API
 * @param {string} leadId - Lead ID from Meta
 * @returns {Promise<object>} Lead data with parsed fields
 */
async function fetchLead(leadId) {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  try {
    console.log("[GraphAPI] Fetching lead:", leadId);

    const response = await graphAPI.get(`/${leadId}`, {
      params: {
        access_token: config.instagramAccessToken,
      },
    });

    const leadData = response.data;

    // Parse field_data into flat object for easier storage
    const parsedData = {
      id: leadData.id,
      created_time: leadData.created_time,
      ad_id: leadData.ad_id,
      form_id: leadData.form_id,
      raw_data: leadData,
    };

    // Extract individual fields
    if (leadData.field_data && Array.isArray(leadData.field_data)) {
      leadData.field_data.forEach((field) => {
        parsedData[field.name] = field.value;
      });
    }

    console.log("[GraphAPI] Lead fetched successfully:", leadId);
    return parsedData;
  } catch (error) {
    console.error("[GraphAPI] Error fetching lead:", error.message);
    if (error.response?.data) {
      console.error("[GraphAPI] Response data:", error.response.data);
    }
    throw error;
  }
}

module.exports = {
  fetchLead,
};
