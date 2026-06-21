# Assumptions & Constraints

## Project Scope Assumptions

### What We Assume is Available

**Meta Platform Setup**

- ✅ Meta Developer Account with App created
- ✅ Facebook/Instagram Page linked to app
- ✅ Lead Gen Form created in Ads Manager
- ✅ Form actively publishing (can accept leads)
- ✅ Page-level access token with `leads` permission

**Infrastructure**

- ✅ PostgreSQL database (local or RDS)
- ✅ Internet connection (for webhook delivery)
- ✅ Domain with HTTPS certificate (for production webhook)
- ✅ AWS account (for deployment, EC2 + RDS)

**Development Environment**

- ✅ Node.js 18+
- ✅ npm or yarn
- ✅ Git
- ✅ macOS/Linux/Windows (with WSL2)

### What We Don't Assume

**User Authentication**
❌ Mobile app doesn't require login
❌ Webhooks not authenticated (only signature-verified)
❌ No role-based access control

**Data Persistence**
❌ Mobile app doesn't cache leads offline
❌ All leads must come from webhook (can't backfill history easily)

**Advanced Features**
❌ Lead export to CRM
❌ Analytics dashboard
❌ Multi-user collaboration
❌ Lead status tracking (follow-ups, conversions)

---

## Technical Assumptions

### Backend Architecture

**Node.js Server**

- Single server instance during PoC
- In-memory WebSocket client storage (resets on restart)
- Async webhook processing (don't wait for Graph API)
- No message queue (single instance only)

**Database**

- PostgreSQL 12+ (tested on 12, 13, 14, 15)
- Local or RDS connectivity
- No connection encryption needed for RDS (uses SSL by default)
- No row-level security policies

**WebSocket**

- Native ws library (not socket.io)
- No fallback for non-WebSocket browsers
- Clients must support modern WebSocket protocol
- No persistence (reconnect = re-subscribe)

### Mobile App

**React Native Version**

- React Native 0.72+ (tested on 0.72, 0.73)
- Expo setup (not bare React Native)
- iOS 14+ and Android 11+ support

**Device Capabilities**

- Network connectivity (WiFi or cellular)
- Modern WebSocket support
- ~50MB free storage for build
- Average device processing (no heavy computation)

**User Behavior**

- App is already running/open
- No "push notification" when offline
- Connection can drop and auto-reconnect
- User manually refresh if UI doesn't update

### Meta Integration

**Webhook Delivery**

- Meta retries webhook 3 times on failure
- We must return 200 OK within 20 seconds
- We assume webhook is called once per lead (no duplicates in system)
- Lead data from Graph API matches webhook lifetime

**Graph API**

- Access token valid for 60+ days
- Rate limiting: 200 calls per 1 hour per user
- Latency: 200-500ms per request
- No guaranteed ordering (can arrive out-of-sequence)

**Lead Data**

- Not all fields present in every lead
- Phone number format varies (international)
- Custom fields may be added (stored in raw_data JSONB)

---

## Security Assumptions

### What We Assume Secure

✅ **Environment Variables**

- Secret values only in `.env` (not in code)
- .env files are .gitignored
- Secrets are rotated regularly

✅ **Webhook Endpoint**

- Only reachable via HTTPS in production
- Signature validation prevents forgery
- Rate limiting prevents brute force (not implemented in PoC)

✅ **Database**

- No direct internet access
- Private subnet (if on RDS)
- Parameterized queries prevent SQL injection

✅ **Mobile App**

- Assumes untrusted network (could be public WiFi)
- Assumes app distribution through official stores
- No certificate pinning (certificate rotation only)

### Security NOT Implemented (Out of Scope)

❌ **API Authentication**

- No auth tokens for mobile app
- Backend endpoints open to anyone with URL
- No rate limiting per user

❌ **Database Security**

- No column-level encryption
- No audit trails for data access
- No automated backups (during PoC)

❌ **Compliance**

- GDPR: No explicit consent management
- PII: Not encrypted at rest
- Retention: No automatic purge of old leads

---

## Data Assumptions

### Lead Data Quality

**Assume:**

- ✅ Email is valid format (but may be fake)
- ✅ Phone is numeric (international)
- ✅ Names may contain unicode (é, ñ, 中文)
- ✅ Some fields may be empty
- ✅ Timestamps in ISO 8601 format

**Don't Assume:**

- ❌ All fields present
- ❌ Email is actually owned by person
- ❌ Phone is actually reachable
- ❌ Name is unique
- ❌ Data is de-duplicated

### Data Volume

**During PoC:**

- 1-100 leads per day
- ~500 database rows max

**Expected in Production:**

- 1,000-10,000 leads per day
- Database growth: ~300-500 rows per day

### Data Retention

**Assumption:**

- Keep all leads indefinitely (no purge policy)
- This works for PoC
- Production: implement archival strategy after 1-2 years

---

## Network Assumptions

### Connectivity

**Assume:**

- ✅ Backend server always online (no maintenance)
- ✅ Internet connection stable (no flaky networks)
- ✅ Webhook delivery within 5 minutes of lead submission
- ✅ WebSocket messages arrive in order

**Don't Assume:**

- ❌ Mobile device always has connectivity
- ❌ Network is fast (<100ms latency)
- ❌ Device battery lasts forever

### Latency

**Expected Latency**

- Webhook reception: <100ms
- Graph API call: 200-500ms
- Database insert: <10ms
- WebSocket delivery: <100ms
- **Total time (lead to app):** ~400-600ms

### Bandwidth

**Per Lead:**

- Webhook payload: ~500 bytes
- Graph API response: ~1KB
- WebSocket message: ~1KB
- **Total per lead: ~2.5KB**

**Scale:**

- 10,000 leads/day = ~25MB of data
- Negligible bandwidth cost

---

## Browser/Device Assumptions

### Mobile Device

**Minimum Requirements:**

- RAM: 2GB+
- Storage: 100MB free
- OS: iOS 14+ / Android 11+
- Network: 3G+ (WiFi preferred)

**App Behavior:**

- ~30-50MB app size after build
- ~5-10MB RAM usage when running
- ~2-5% CPU during idle
- ~10% battery drain per 8 hours

### Network Conditions

**Best Case (Demo):**

- WiFi connection
- Stable 10+ Mbps speed
- <50ms latency to server
- **Real-time delivery: <500ms**

**Typical Case (Mobile):**

- 4G/LTE connection
- 5-10 Mbps speed
- 50-150ms latency to server
- **Real-time delivery: 1-2 seconds**

**Worst Case (Edge):**

- 3G connection
- 1-2 Mbps speed
- 150-300ms latency to server
- **Real-time delivery: 5-10 seconds**
- Connection may drop/reconnect

---

## Operational Assumptions

### Maintenance & Uptime

**Assume:**

- ✅ Server will be restarted occasionally
- ✅ Database backups happen regularly
- ✅ Logs are monitored (manually during PoC)
- ✅ Secrets are kept confidential

**Don't Assume:**

- ❌ Automatic failover
- ❌ Zero-downtime deployments
- ❌ Automatic scaling
- ❌ 99.9% SLA

### Monitoring

**During PoC:**

- Manual log review
- No alerting system
- No metrics collection

**Production (Future):**

- CloudWatch metrics
- Email alerts for errors
- Periodic health checks

### Disaster Recovery

**Current State:**

- No backup strategy
- Single database instance
- No failover

**Assumption:** Losing 1 day of leads is acceptable for PoC

---

## Team Assumptions

### Development Team

**Assume:**

- 1-2 developers working on this
- Backend knowledge required
- Mobile development is new
- ~1 week timeframe to deliver

**Don't Assume:**

- DevOps expertise
- Kubernetes knowledge
- CI/CD pipeline experience

### Knowledge Requirements

| Component  | Required Knowledge                            |
| ---------- | --------------------------------------------- |
| Backend    | Node.js, Express, REST APIs, WebSocket basics |
| Database   | Basic SQL, indexed queries, JSONB             |
| Mobile     | React basics, React Native basics             |
| Deployment | Docker basics, AWS EC2, RDS                   |
| Meta API   | Read API documentation                        |

---

## Time & Resource Assumptions

### Development Timeline

**Assumed Available Time:**

- 7 days total
- ~6-8 hours/day = 42-56 hours
- No interruptions/meetings
- Sequential development (not parallel)

### Resource Availability

**Free/Low-Cost Tiers:**

- ✅ Meta free API tier
- ✅ AWS free tier (12 months)
- ✅ PostgreSQL (free, open-source)
- ✅ Node.js (free)
- ✅ React Native (free)

### Costs for PoC

**One-time:**

- Domain: $0-15/year
- SSL certificate: $0 (Let's Encrypt)

**Monthly (if on AWS):**

- EC2 micro: $0-5 (free tier 1 year)
- RDS micro: $0-15 (free tier first 750 hours)
- Data transfer: $0 (within AWS region)

---

## Testing Assumptions

### Testing Strategy

**During PoC:**

- Manual testing only
- No automated integration tests
- Meta Testing Tool for webhook validation

**Assumption:**

- Code quality matters for demo
- Functionality > comprehensive test coverage
- One critical bug discovery allowed (acceptable)

### User Acceptance

**Assume:**

- Reviewer has:
  - Meta Developer Account access
  - Ability to submit test leads
  - ~30 minutes to evaluate
  - Modern mobile device

---

## Documentation Assumptions

**What's Documented:**

- ✅ Setup instructions (step-by-step)
- ✅ Architecture decisions (why choices made)
- ✅ Deployment guide (AWS EC2)
- ✅ API contract (request/response format)

**What's Not Documented:**

- ❌ Advanced performance tuning
- ❌ Production scaling strategies
- ❌ Cost optimization
- ❌ Compliance requirements

---

## Failure Scenarios

### What We Handle

**Network Issues:**

- Webhook timeout → retry (Meta handles)
- WebSocket drop → auto-reconnect
- Graph API timeout → log and alert

**Data Issues:**

- Duplicate lead → ignored (unique constraint)
- Malformed data → logged, processing continues
- Missing fields → defaults used

**System Issues:**

- Server restart → clients reconnect
- Database down → 503 error, alert
- Low memory → process crash (expected)

### What We DON'T Handle

**Catastrophic Failures:**

- Database corruption → manual recovery
- Webhook endpoint DNS failure → manual investigation
- Complete server loss → redeploy from backup

---

## Future Assumptions (Not in Current PoC)

**Scaling Beyond PoC:**

❌ Currently Assumed:

- Single server
- In-memory storage
- No message queue
- No caching layer

✅ Will Need:

- Horizontal scaling (multiple servers)
- Redis for shared state
- Message queue for webhooks
- CDN for static assets
- Read replicas for analytics

---

## Sign-Off

This document outlines all assumptions made during this PoC. If any assumption proves false during development or deployment:

1. Document the issue
2. Update this file
3. Implement a workaround or fix
4. Note impact on timeline

**Key Assumption to Verify First:**

- ✅ Meta Developer Account is active
- ✅ Lead Gen Form is publishing
- ✅ Access token has correct permissions
