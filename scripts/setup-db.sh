#!/bin/bash

# Setup script for Meta Lead Ads PoC
# This script initializes the PostgreSQL database

set -e

echo "🚀 Setting up Meta Lead Ads PoC..."

# Check if psql is available
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL client (psql) not found. Please install PostgreSQL."
    exit 1
fi

# Database configuration
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_USER=${DB_USER:-postgres}
DB_NAME=${DB_NAME:-meta_leads}

echo "📦 Database Configuration:"
echo "   Host: $DB_HOST"
echo "   Port: $DB_PORT"
echo "   User: $DB_USER"
echo "   Database: $DB_NAME"

# Create database if it doesn't exist
echo "📝 Creating database..."
createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME" 2>/dev/null || echo "   Database already exists"

# Run schema
echo "🏗️  Creating tables..."
psql \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  -f src/database/schema.sql

echo ""
echo "✅ Database setup complete!"
echo ""
echo "📊 Verify setup:"
echo "   psql postgresql://$DB_USER@$DB_HOST:$DB_PORT/$DB_NAME"
echo "   \\dt  # List tables"
echo ""
