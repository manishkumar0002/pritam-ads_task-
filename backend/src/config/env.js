require("dotenv").config();

module.exports = {
  // Meta Configuration
  metaAppId: process.env.META_APP_ID,
  metaAppSecret: process.env.META_APP_SECRET,
  instagramAccessToken: process.env.INSTAGRAM_ACCESS_TOKEN,
  webhookVerifyToken: process.env.WEBHOOK_VERIFY_TOKEN,

  // Database Configuration
  database: {
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "meta_leads",
    pool: {
      min: 2,
      max: 10,
    },
  },

  // Server Configuration
  port: parseInt(process.env.PORT || "3000"),
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigin: (process.env.CORS_ORIGIN || "http://localhost:19000").split(","),

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",

  // Validation
  validate() {
    const required = ["metaAppSecret", "instagramAccessToken"];

    for (const key of required) {
      if (!this[key]) {
        console.warn(`⚠️  Warning: ${key} is not set`);
      }
    }
  },
};
