#!/bin/bash

# Test Meta webhook endpoint
# This script tests the webhook signature validation

set -e

BACKEND_URL=${1:-"http://localhost:3000"}
APP_SECRET=${2:-"test-secret"}

echo "🧪 Testing Meta Webhook Endpoint"
echo "================================"
echo ""
echo "Backend URL: $BACKEND_URL"
echo "App Secret:  $APP_SECRET"
echo ""

# Generate a valid signature
BODY='{"entry":[{"id":"123","changes":[{"field":"leadgen_id","value":{"leadgen_id":"test_lead_id"}}]}]}'
SIGNATURE=$(echo -n "$BODY" | openssl dgst -sha256 -hmac "$APP_SECRET" -r | awk '{print $1}')

echo "📤 Test 1: Valid Signature"
echo "Payload: $BODY"
echo "Signature: sha256=$SIGNATURE"
echo ""

RESPONSE=$(curl -s -X POST "$BACKEND_URL/webhooks/lead-ads" \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=$SIGNATURE" \
  -d "$BODY")

echo "Response: $RESPONSE"
echo ""

# Test with invalid signature
echo "📤 Test 2: Invalid Signature"
INVALID_SIGNATURE="sha256=invalid"
echo "Signature: $INVALID_SIGNATURE"
echo ""

RESPONSE=$(curl -s -w "\nHTTP Status: %{http_code}\n" -X POST "$BACKEND_URL/webhooks/lead-ads" \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: $INVALID_SIGNATURE" \
  -d "$BODY")

echo "Response: $RESPONSE"
echo ""

echo "✅ Webhook tests complete!"
