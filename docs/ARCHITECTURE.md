# Architecture & System Design

## System Overview

This PoC demonstrates a complete real-time lead delivery system from Meta to a mobile app.

```
┌─────────────────────────────────────────────────────────────┐
│                  META LEAD ADS PLATFORM                      │
│             (User submits form on Meta/Instagram)             │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ HTTP POST (Webhook)
                           ▼
        ┌──────────────────────────────────┐
        │  Your Backend Service            │
        │  (Node.js + Express + WebSocket) │
        │  ┌────────────────────────────┐  │
        │  │ 1. Validate Signature      │  │
        │  │    (HMAC-SHA256)           │  │
        │  │ 2. Fetch Lead Data         │  │
        │  │    (Graph API)             │  │
        │  │ 3. Store in Database       │  │
        │  │    (PostgreSQL)            │  │
        │  │ 4. Broadcast to Clients    │  │
        │  │    (WebSocket)             │  │
        │  └────────────────────────────┘  │
        └────────┬──────────────┬──────────┘
                 │              │
        ┌────────▼──────┐   ┌───▼──────────────┐
        │  PostgreSQL   │   │  WebSocket       │
        │   Database    │   │  Server Instance │
        │               │   │  (in-memory)     │
        │  Leads Table  │   │                  │
        └───────────────┘   └────────┬─────────┘
                                    │
                                    │ Real-time: sub-100ms
                                    │
                   ┌────────────────┴─────────────┐
                   │                              │
         ┌─────────▼────────────┐  ┌─────────────▼──────┐
         │  Mobile Device #1    │  │  Mobile Device #2  │
         │  (React Native)      │  │  (React Native)    │
         │  ┌──────────────┐    │  │  ┌──────────────┐  │
         │  │ WebSocket    │    │  │  │ WebSocket    │  │
         │  │ Listener     │    │  │  │ Listener     │  │
         │  │              │    │  │  │              │  │
         │  │ Leads Screen │    │  │  │ Leads Screen │  │
         │  │ (Updated     │    │  │  │ (Updated     │  │
         │  │  instantly)  │    │  │  │  instantly)  │  │
         │  └──────────────┘    │  │  └──────────────┘  │
         └──────────────────────┘  └────────────────────┘
```

## Data Flow

### 1. Webhook Reception

**When:** User submits lead on Meta platform
**What:** Meta sends HTTP POST to your webhook

```
POST /webhooks/lead-ads HTTP/1.1
Host: your-backend.com
X-Hub-Signature-256: sha256=abcd1234...
Content-Type: application/json

{
  "entry": [{
    "id": "page_id_123",
    "changes": [{
      "field": "leadgen_id",
      "value": {
        "leadgen_id": "lead_id_12345"
      }
    }]
  }]
}
```

### 2. Signature Validation

**Why:** Prevent fake leads from being injected

```javascript
// Meta signs with: HMAC-SHA256(body, app_secret)
const hash = crypto
  .createHmac("sha256", APP_SECRET)
  .update(rawBody)
  .digest("hex");

const expectedSignature = `sha256=${hash}`;
const isValid = expectedSignature === headerSignature;
```

**Security:** If signature invalid → 403 Forbidden

### 3. Graph API Fetch

**What:** Get complete lead data from Meta

```
GET https://graph.instagram.com/v18.0/{leadgen_id}
?access_token=...

Response:
{
  "id": "lead_id_12345",
  "created_time": "2026-06-21T10:30:00+0000",
  "field_data": [
    { "name": "full_name", "value": "John Doe" },
    { "name": "email", "value": "john@example.com" },
    { "name": "phone_number", "value": "+1234567890" }
  ]
}
```

### 4. Database Storage

**Table:** `leads`

```sql
INSERT INTO leads (
  lead_id,
  full_name,
  email,
  phone_number,
  raw_data,
  created_at
) VALUES (
  'lead_id_12345',
  'John Doe',
  'john@example.com',
  '+1234567890',
  '{"id":"lead_id_12345",...}',
  NOW()
)
```

**Why JSONB?**

- Flexible schema (new fields from Meta don't require migration)
- Query nested data efficiently
- Store raw Meta response for debugging

### 5. WebSocket Broadcast

**Mechanism:** Server-Sent Message to All Connected Clients

```javascript
// In-memory client list maintained by ws library
const clients = new Set();

// On new lead, broadcast to all:
clients.forEach((client) => {
  if (client.readyState === WebSocket.OPEN) {
    client.send(
      JSON.stringify({
        type: "NEW_LEAD",
        data: leadData,
        timestamp: new Date(),
      }),
    );
  }
});
```

### 6. Mobile App Update

**React Native:**

1. Receives WebSocket message
2. Updates state (setLeads)
3. UI re-renders with new lead
4. **NO manual refresh needed**

## Why WebSocket?

### Comparison with Alternatives

| Feature            | WebSocket | Firebase   | Polling  | Long-Poll |
| ------------------ | --------- | ---------- | -------- | --------- |
| **Latency**        | <100ms    | 500ms+     | 5-30s    | 2-5s      |
| **Overhead**       | Low       | Medium     | High     | Medium    |
| **Device Battery** | Good      | Good       | Bad      | Fair      |
| **Complexity**     | Low       | Medium     | Very Low | Medium    |
| **Cost**           | Free      | Pay per GB | Free     | Free      |
| **Scalability**    | Good      | Automatic  | Fair     | Fair      |

**Our Choice: WebSocket**

- ✅ Fastest (sub-100ms)
- ✅ Simplest (native Node.js support)
- ✅ Zero external dependencies
- ✅ Perfect for PoC demo

## Error Handling & Recovery

### Webhook Errors

```
Invalid Signature
  → 403 Forbidden
  → Log to audit_log
  → Alert operations

Missing Lead ID
  → 400 Bad Request
  → Return error immediately

Graph API Timeout
  → 202 Accepted (async processing)
  → Implement retry queue with exponential backoff
  → Alert if max retries exceeded

Database Insert Fails
  → 202 Accepted (don't lose webhook)
  → Log error + alert
  → Continue processing next webhook
```

### WebSocket Errors

```
Client Disconnects
  → Auto-reconnect with exponential backoff
  → Attempt 1: 1 second
  → Attempt 2: 2 seconds
  → Attempt 3: 4 seconds
  → Attempt 4: 8 seconds
  → Max: 30 seconds

Send Fails
  → Log error
  → Remove client from list
  → Continue with other clients

Connection Refused
  → Exponential backoff
  → Show "Connecting..." UI state
  → Auto-resume when server back online
```

## Database Design

### Leads Table

```sql
CREATE TABLE leads (
  id SERIAL PRIMARY KEY,                    -- Auto-increment ID
  lead_id VARCHAR(255) UNIQUE NOT NULL,     -- Meta lead ID (unique constraint)
  ad_id VARCHAR(255),                       -- Which ad this came from
  form_id VARCHAR(255),                     -- Which form
  full_name VARCHAR(255),                   -- Common fields
  email VARCHAR(255),
  phone_number VARCHAR(20),
  raw_data JSONB,                           -- Flexible: any data from Meta
  processed_at TIMESTAMP,                   -- When we processed it
  created_at TIMESTAMP DEFAULT NOW(),       -- When Meta created it
  updated_at TIMESTAMP DEFAULT NOW()        -- When we last modified it
);

-- Indexes for query performance
CREATE INDEX idx_leads_created_at ON leads(created_at DESC);  -- For listing recent leads
CREATE INDEX idx_leads_email ON leads(email);                 -- For finding by email
CREATE INDEX idx_leads_lead_id ON leads(lead_id);             -- For direct lookup
```

### Webhook Audit Log

```sql
CREATE TABLE webhook_audit_log (
  id SERIAL PRIMARY KEY,
  lead_id VARCHAR(255),
  signature_valid BOOLEAN,              -- Was signature valid?
  payload JSONB,                        -- Full webhook payload
  received_at TIMESTAMP DEFAULT NOW()   -- When received
);

CREATE INDEX idx_webhook_audit_received_at ON webhook_audit_log(received_at DESC);
```

**Why audit log?**

- Debugging: "Did we receive this webhook?"
- Compliance: "What leads came in when?"
- Recovery: Can re-process if needed

## Scalability Considerations

### Current Setup (PoC)

- ✅ Single Node.js instance
- ✅ One PostgreSQL database
- ✅ In-memory WebSocket clients

**Can handle:**

- Up to 5,000 concurrent WebSocket connections
- ~10,000 leads per day
- Sub-100ms latency

### Production Scale (Future)

**Changes needed for 100k+ leads/day:**

1. **Multiple Backend Instances**
   - Load balancer (nginx/AWS ALB)
   - Shared Redis for client tracking
   - Sticky sessions or Redis pub/sub for broadcasting

2. **Database Optimization**
   - Connection pooling (PgBouncer)
   - Read replicas for analytics
   - Archival tables for old leads

3. **Monitoring**
   - Prometheus metrics
   - ELK stack logging
   - PagerDuty alerts

4. **Caching**
   - Redis for recent leads
   - CDN for static assets

## API Contract

### Webhook Input

```javascript
{
  "entry": [{
    "id": "string",          // Page ID
    "changes": [{
      "field": "leadgen_id",
      "value": {
        "leadgen_id": "string"  // Lead ID to fetch
      }
    }]
  }]
}
```

### Lead Object (REST API)

```javascript
{
  "id": 1,                                    // Database ID
  "lead_id": "12345",                         // Meta lead ID
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone_number": "+1234567890",
  "created_at": "2026-06-21T10:30:00Z",
  "updated_at": "2026-06-21T10:30:00Z"
}
```

### WebSocket Message

```javascript
{
  "type": "NEW_LEAD",                         // Message type
  "data": { /* Lead object above */ },
  "timestamp": "2026-06-21T10:30:00Z"
}
```

## Configuration

**Backend Environment Variables** (`.env`)

```
# Meta
META_APP_ID=...
META_APP_SECRET=...                  # Used for signature validation
INSTAGRAM_ACCESS_TOKEN=...           # Used for Graph API calls
WEBHOOK_VERIFY_TOKEN=...             # Used for webhook verification

# Database
DATABASE_URL=postgresql://...
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=...
DB_NAME=meta_leads

# Server
PORT=3000
NODE_ENV=development
```

## Testing Strategy

### Unit Tests

- Signature validation (correct/incorrect signatures)
- Lead parsing (with/without optional fields)
- Database operations (insert/duplicate handling)

### Integration Tests

- End-to-end webhook → database → broadcast
- Error scenarios (API timeout, DB failure)
- WebSocket connection lifecycle

### Manual Testing

- Meta Testing Tool (submit test leads)
- Webhook URL validation (use ngrok for local)
- Real device testing (physical mobile phone)

## Deployment Architecture

### Development

```
Local Machine
├─ Node.js server (npm run dev)
├─ PostgreSQL (local)
└─ React Native (Expo)
```

### Staging

```
EC2 Instance
├─ Docker Container (backend)
├─ RDS PostgreSQL
└─ Mobile app test build
```

### Production

```
AWS Architecture
├─ ALB (Load Balancer)
├─ Auto Scaling Group (backend)
├─ RDS PostgreSQL (Multi-AZ)
├─ CloudFront (CDN)
├─ CloudWatch (Monitoring)
└─ Mobile app (App Store/Play Store)
```

## Security Model

### Webhook Security

- ✅ HMAC-SHA256 signature validation
- ✅ IP whitelisting (optional: Meta IPs)
- ✅ Encrypted in transit (HTTPS)
- ✅ Rate limiting (future enhancement)

### Database Security

- ✅ Connection pooling (prevent connection exhaustion)
- ✅ Parameterized queries (prevent SQL injection)
- ✅ Network isolation (RDS in private subnet)
- ✅ Encryption at rest (RDS encryption enabled)

### API Security

- ✅ CORS configured
- ✅ Input validation on all endpoints
- ✅ Error messages don't leak system details
- ✅ Logging sensitive operations

## Monitoring & Observability

### Key Metrics

```
Webhooks:
  - Rate (leads/second)
  - Latency (webhook → response)
  - Error rate (signature failures, Graph API errors)

Database:
  - Query latency (p50, p95, p99)
  - Connection pool utilization
  - Slow query logging

WebSocket:
  - Connected clients
  - Message delivery latency
  - Disconnection rate

Application:
  - Request latency (p50, p95, p99)
  - Error rate
  - CPU/Memory utilization
```

### Logging

**Structured Logging Example:**

```json
{
  "timestamp": "2026-06-21T10:30:00Z",
  "level": "INFO",
  "service": "backend",
  "component": "webhook",
  "event": "lead_processed",
  "lead_id": "12345",
  "duration_ms": 245,
  "client_count": 42
}
```

---

This architecture is designed for:

- ✅ Fast iteration (PoC)
- ✅ Clear system boundaries
- ✅ Easy debugging
- ✅ Smooth scaling
