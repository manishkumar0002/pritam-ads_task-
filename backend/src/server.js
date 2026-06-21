const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const bodyParser = require("body-parser");
const config = require("./config/env");
const leadAdsWebhook = require("./webhooks/leadAdsWebhook");
const leadService = require("./services/leadService");

// Validate configuration
config.validate();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Store active WebSocket connections
const clients = new Set();

// Middleware - Raw body for signature validation
app.use((req, res, next) => {
  let data = "";
  req.on("data", (chunk) => {
    data += chunk;
  });
  req.on("end", () => {
    req.rawBody = data;
    next();
  });
});

// Middleware - Parse JSON
app.use(bodyParser.json());

// CORS headers (optional)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, X-Hub-Signature-256");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
});

// ==================== WebSocket Setup ====================

wss.on("connection", (ws) => {
  console.log("[WebSocket] Client connected. Total clients:", clients.size + 1);
  clients.add(ws);

  // Send welcome message
  ws.send(
    JSON.stringify({
      type: "CONNECTION_ESTABLISHED",
      timestamp: new Date().toISOString(),
    }),
  );

  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message);
      console.log("[WebSocket] Message received:", data.type);
    } catch (error) {
      console.error("[WebSocket] Message parse error:", error.message);
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
    console.log("[WebSocket] Client disconnected. Total clients:", clients.size);
  });

  ws.on("error", (error) => {
    console.error("[WebSocket] Error:", error.message);
    clients.delete(ws);
  });
});

/**
 * Broadcast lead to all connected WebSocket clients
 * @param {object} leadData - Lead data to broadcast
 */
function broadcastLead(leadData) {
  if (clients.size === 0) {
    console.log("[Broadcast] No connected clients");
    return;
  }

  const message = JSON.stringify({
    type: "NEW_LEAD",
    data: leadData,
    timestamp: new Date().toISOString(),
  });

  let successCount = 0;
  let failureCount = 0;

  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message, (error) => {
        if (error) {
          console.error("[Broadcast] Send error:", error.message);
          failureCount++;
        } else {
          successCount++;
        }
      });
    }
  });

  console.log(`[Broadcast] Sent to ${successCount} clients, ${failureCount} failures`);
}

// ==================== Routes ====================

/**
 * Health check endpoint
 */
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    websocketClients: clients.size,
  });
});

/**
 * Meta webhook endpoint
 */
const webhookHandler = leadAdsWebhook.createWebhookHandler(broadcastLead);
app.post("/webhooks/lead-ads", webhookHandler);

/**
 * Get all leads
 */
app.get("/api/leads", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || "20");
    const offset = parseInt(req.query.offset || "0");

    const result = await leadService.getLeads(limit, offset);
    res.json(result);
  } catch (error) {
    console.error("[API] Error fetching leads:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * Get single lead by ID
 */
app.get("/api/leads/:leadId", async (req, res) => {
  try {
    const lead = await leadService.getLeadById(req.params.leadId);

    if (!lead) {
      return res.status(404).json({ error: "Lead not found" });
    }

    res.json(lead);
  } catch (error) {
    console.error("[API] Error fetching lead:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * Webhook verification endpoint (for Meta)
 */
app.get("/webhooks/lead-ads", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === config.webhookVerifyToken) {
      console.log("[Webhook] Verified webhook");
      res.status(200).send(challenge);
    } else {
      console.error("[Webhook] Invalid verification token");
      res.status(403).json({ error: "Forbidden" });
    }
  } else {
    console.warn("[Webhook] Missing mode or token");
    res.status(400).json({ error: "Bad request" });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error handler
app.use((error, req, res, next) => {
  console.error("[Error] Unhandled error:", error.message);
  res.status(500).json({ error: "Internal server error" });
});

// ==================== Server Start ====================

const PORT = config.port;
server.listen(PORT, () => {
  console.log("\n" + "=".repeat(60));
  console.log("🚀 Meta Lead Ads PoC Backend");
  console.log("=".repeat(60));
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`✅ WebSocket server ready at ws://localhost:${PORT}`);
  console.log(`✅ Health check: GET http://localhost:${PORT}/health`);
  console.log(`✅ Webhook: POST http://localhost:${PORT}/webhooks/lead-ads`);
  console.log(`✅ API: GET http://localhost:${PORT}/api/leads`);
  console.log("=".repeat(60) + "\n");
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, closing server...");
  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});

module.exports = app;
