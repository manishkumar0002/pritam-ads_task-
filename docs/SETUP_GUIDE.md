# Setup Guide - Complete Walkthrough

This guide walks you through setting up the entire project from scratch.

## Prerequisites Checklist

Before you start, make sure you have:

```bash
# Check Node.js version (need 18+)
node --version
# Expected: v18.x.x or higher

# Check npm version
npm --version
# Expected: v9.x.x or higher

# Check PostgreSQL (if installing locally)
postgres --version
# Expected: PostgreSQL 12 or higher
```

If you don't have these, install them first.

---

## Step 1: Clone Repository

```bash
# Navigate to where you want the project
cd ~/Desktop/projects

# Clone the repository
git clone https://github.com/yourusername/meta-lead-ads-poc.git
cd meta-lead-ads-poc

# Verify directory structure
ls -la
# Should see: backend/ mobile/ docs/ README.md etc.
```

---

## Step 2: Setup Backend Server

### 2.1 Install Dependencies

```bash
cd backend

# Install npm packages
npm install

# Verify installation
npm list | head -20
```

**Expected Packages:**

- express
- pg (PostgreSQL client)
- ws (WebSocket)
- dotenv (environment variables)
- axios (HTTP client)

### 2.2 Configure Environment Variables

```bash
# Copy template to create your .env file
cp .env.example .env

# Edit the file with your credentials
nano .env
# or use your favorite editor: code .env, vim .env, etc.
```

**What to fill in:**

```env
# Get these from Facebook Developers dashboard
META_APP_ID=your_app_id_here
META_APP_SECRET=your_app_secret_here
INSTAGRAM_ACCESS_TOKEN=your_access_token_here
WEBHOOK_VERIFY_TOKEN=your_random_token_here

# Database (if running PostgreSQL locally)
DATABASE_URL=postgresql://postgres:password@localhost:5432/meta_leads
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=password
DB_NAME=meta_leads

# Server
PORT=3000
NODE_ENV=development
```

### 2.3 Setup Database

#### Option A: Docker (Recommended for PoC)

```bash
# From backend directory, start PostgreSQL
docker-compose up -d postgres

# Wait for database to be ready (30 seconds)
sleep 30

# Initialize schema (creates tables)
npm run db:init

# Verify database connection
psql postgresql://postgres:password@localhost:5432/meta_leads -c "SELECT * FROM leads;"
```

#### Option B: Local PostgreSQL

```bash
# If you have PostgreSQL installed locally
# Create database
createdb meta_leads

# Create tables
psql meta_leads -f src/database/schema.sql

# Verify
psql meta_leads -c "\dt"  # List tables
```

#### Option C: AWS RDS

```bash
# In AWS Console: RDS → Create Database → PostgreSQL
# Copy the connection string, update .env
DATABASE_URL=postgresql://admin:password@your-db.xxx.rds.amazonaws.com:5432/meta_leads

# Connect and initialize
psql $DATABASE_URL -f src/database/schema.sql
```

### 2.4 Start Backend Server

```bash
# Development mode (with hot reload)
npm run dev

# OR production mode
npm start
```

**Expected Output:**

```
============================================================
🚀 Meta Lead Ads PoC Backend
============================================================
✅ Server running on port 3000
✅ WebSocket server ready at ws://localhost:3000
✅ Health check: GET http://localhost:3000/health
✅ Webhook: POST http://localhost:3000/webhooks/lead-ads
✅ API: GET http://localhost:3000/api/leads
============================================================
```

### 2.5 Test Backend (Separate Terminal)

```bash
# Test health endpoint
curl http://localhost:3000/health

# Expected response:
# {"status":"ok","timestamp":"...","websocketClients":0}

# Test leads endpoint
curl http://localhost:3000/api/leads

# Expected response:
# {"leads":[],"total":0,"hasMore":false}
```

✅ **Backend is working!**

---

## Step 3: Setup Mobile App

### 3.1 Install Dependencies

```bash
# From project root, navigate to mobile
cd ../mobile

# Install packages
npm install

# This may take 2-3 minutes
```

**Note:** If you get errors about native modules:

- On macOS: `xcode-select --install`
- On Windows: Install Visual Studio Build Tools
- On Linux: `sudo apt-get install build-essential`

### 3.2 Configure Environment

```bash
# Copy template
cp .env.example .env

# Edit if needed (default localhost should work)
nano .env
```

**File Content:**

```env
BACKEND_URL=http://localhost:3000
WEBSOCKET_URL=ws://localhost:3000
```

### 3.3 Start Mobile App (Expo)

```bash
# Start Expo development server
npm start

# You'll see options:
# ✔ Expo DevTools is running at http://localhost:19002
# ✔ Metro bundler is running at localhost:8081
#
# Press w│ open web
# Press a│ open Android
# Press i│ open iOS
# Press r│ reload app
# Press m│ toggle menu
```

### 3.4 Run on Device/Emulator

#### For iOS (Simulator)

```bash
# In Expo menu, press 'i'
# OR run directly
npm run ios

# Simulator should open with app loaded
# Leads screen will show "No leads yet"
# Status should show "🟡 Connecting..." initially
```

#### For Android (Emulator)

```bash
# First, start your Android emulator or connect device

# In Expo menu, press 'a'
# OR run directly
npm run android

# App will build and load on emulator
```

#### For iOS (Physical Device)

```bash
# Install Expo Go app from App Store on your iPhone

# In Expo menu, press 'i'
# Scan QR code with Camera app
# Tap notification to open in Expo Go

# App will run on your phone
```

✅ **Mobile app is running!**

---

## Step 4: Get Meta Credentials

### 4.1 Create Meta App

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click "My Apps" → "Create App"
3. Choose "Business" → "Next"
4. Fill in details:
   - **App Name:** Meta Lead Ads PoC
   - **App Contact Email:** your-email@example.com
   - **App Purpose:** Personal project
5. Click "Create App"

### 4.2 Add Instagram Product

1. In your app, click "Add Product"
2. Find "Instagram" → "Set Up"
3. Choose "Instagram Graph API"
4. Accept terms → "Complete Setup"

### 4.3 Get Access Token

1. Go to "Tools" → "Graph API Explorer"
2. Select your app (dropdown top-left)
3. Select "Instagram" (dropdown top-right)
4. Click "Get Access Token"
5. Choose your Instagram account
6. Confirm permissions
7. Copy the token (long string)

### 4.4 Get App Secret

1. Go to "Settings" → "Basic"
2. Find "App Secret" (may need to click "Show")
3. Copy the secret

### 4.5 Update Backend .env

```bash
# Navigate back to backend
cd backend

# Edit .env
nano .env

# Update these fields:
META_APP_ID=your_app_id_here          # From Basic settings
META_APP_SECRET=your_app_secret_here  # From Basic settings
INSTAGRAM_ACCESS_TOKEN=your_token...  # From Graph API Explorer

# Save and restart backend (Ctrl+C then npm run dev)
```

---

## Step 5: Setup Lead Gen Form (on Meta)

### 5.1 Create Lead Gen Form

1. Go to [Meta Ads Manager](https://adsmanager.facebook.com/)
2. Navigate to "Assets" → "Lead Forms"
3. Click "Create New Form"
4. Name it: "PoC Lead Form"
5. Select your Page
6. Add fields:
   - Full Name (required)
   - Email (required)
   - Phone (optional)
7. Save form

### 5.2 Create Ad Campaign

1. Create new campaign with objective "Lead Generation"
2. Target your location/audience
3. Choose your Lead Gen Form
4. Create ad and publish

### 5.3 Or: Use Lead Gen Form Directly

1. Go to your Page → "Lead Forms" section
2. Click on your form
3. Publish to allow direct submissions

---

## Step 6: Setup Webhook (for Development)

### 6.1 Get Public URL (ngrok)

For development, make your localhost accessible to Meta:

```bash
# Install ngrok (if not already installed)
brew install ngrok  # macOS
# or visit https://ngrok.com/download

# In a new terminal, expose your backend
ngrok http 3000

# You'll see:
# Forwarding https://abc123.ngrok.io -> http://localhost:3000
# Copy the HTTPS URL
```

### 6.2 Configure Webhook in Meta

1. Go to your App → "Settings" → "Webhooks"
2. Click "Add Webhook"
3. Fill in:
   - **Callback URL:** `https://abc123.ngrok.io/webhooks/lead-ads`
   - **Verify Token:** Use the same value from your `.env` `WEBHOOK_VERIFY_TOKEN`
4. Select "Lead" from "Webhook Fields"
5. Click "Verify and Save"

Meta will POST to your ngrok URL, which tunnels to your localhost backend.

---

## Step 7: Test End-to-End

### 7.1 Verify Everything is Running

**Terminal 1 (Backend):**

```bash
cd backend
npm run dev
# Should show "Server running on port 3000"
```

**Terminal 2 (Mobile):**

```bash
cd mobile
npm start
# Should show Expo menu
```

**Terminal 3 (ngrok):**

```bash
ngrok http 3000
# Should show forwarding URL
```

**Terminal 4 (Development):**
All ready for testing

### 7.2 Submit Test Lead via Meta

1. Go to [Meta Ads Manager](https://adsmanager.facebook.com/)
2. Find your ad → "View Form"
3. Fill in test lead information:
   - Full Name: John Doe
   - Email: john@example.com
   - Phone: +1234567890
4. Click "Submit"

### 7.3 Watch Real-time Delivery

**In Backend Terminal:**

```
[Webhook] Received lead: lead_id_12345
[GraphAPI] Fetching lead: lead_id_12345
[LeadService] Lead created: lead_id_12345
[Broadcast] Sent to 1 clients
```

**In Mobile App:**

- Watch the Leads screen
- New lead appears instantly (no refresh needed)
- Status shows "🟢 Connected"

✅ **End-to-end test successful!**

---

## Step 8: Deploy to Production (Optional)

See [DEPLOYMENT.md](DEPLOYMENT.md) for full AWS deployment guide.

Quick version:

```bash
# Build Docker image
docker build -t meta-lead-ads-backend ./backend

# Push to Docker registry (or use AWS ECR)
docker push yourregistry/meta-lead-ads-backend

# Deploy to EC2
# ... (see DEPLOYMENT.md)
```

---

## Troubleshooting

### Issue: "Cannot find module 'express'"

```bash
# Make sure you ran npm install
cd backend
npm install
npm list express  # Should show express@4.18.2
```

### Issue: "PostgreSQL connection refused"

```bash
# If using Docker:
docker-compose up -d postgres
sleep 30  # Wait for database to start

# If using local:
psql -U postgres -d meta_leads -c "SELECT 1"  # Test connection

# Check DATABASE_URL in .env matches your setup
```

### Issue: "Webhook signature validation fails"

```bash
# 1. Verify META_APP_SECRET in .env is correct (from Meta dashboard)
# 2. Restart backend after changing .env
# 3. Test with curl:
npm test  # Run unit tests
```

### Issue: Mobile app shows "🟡 Connecting..."

```bash
# 1. Check backend is running:
curl http://localhost:3000/health

# 2. Check firewall allows port 3000:
lsof -i :3000  # See what's using port 3000

# 3. On mobile, update Settings screen with correct IP:
# If on different machine, use your machine's IP instead of localhost
# Run: ipconfig getifaddr en0  # macOS
# Or: ip addr show          # Linux
```

### Issue: "No leads appearing in app"

```bash
# 1. Verify webhook is configured:
# Check logs in backend terminal for "[Webhook]" messages

# 2. Test webhook manually:
curl -X POST http://localhost:3000/webhooks/lead-ads \
  -H "X-Hub-Signature-256: sha256=..." \
  -H "Content-Type: application/json" \
  -d '{"entry":[{"changes":[{"value":{"leadgen_id":"123"}}]}]}'

# 3. Check database has lead:
psql meta_leads -c "SELECT * FROM leads;"
```

### Issue: WebSocket connection drops frequently

```bash
# 1. Check network connectivity:
ping google.com

# 2. Increase timeout values in src/server.js
# (if on slow network)

# 3. Check backend logs for errors:
# Look for "[WebSocket] Error" messages
```

---

## Summary

You now have:

✅ Backend running on `http://localhost:3000`
✅ Mobile app running on simulator/device
✅ PostgreSQL database initialized
✅ WebSocket real-time connection working
✅ Meta webhook configured
✅ End-to-end lead delivery tested

Next steps:

1. [Configure audio responses](../README.md)
2. [Record Loom videos](../README.md)
3. [Deploy to AWS](DEPLOYMENT.md)

## Quick Reference

```bash
# Start all services (from project root)

# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Mobile
cd mobile && npm start

# Terminal 3: ngrok tunnel
ngrok http 3000

# Then:
# - Press 'i' in Terminal 2 for iOS
# - Or scan QR in Terminal 2 for physical device
```

---

**Need Help?**

- Check [README.md](../README.md) for architecture overview
- See [ARCHITECTURE.md](ARCHITECTURE.md) for system design
- Look at [ASSUMPTIONS.md](ASSUMPTIONS.md) for constraints
