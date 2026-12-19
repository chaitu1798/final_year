import dotenv from 'dotenv';
dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function requireProdEnv(name: string, value: string | undefined, disallowPatterns: RegExp[] = []): string | undefined {
  if (!isProd) return value;
  if (!value || !value.trim()) {
    throw new Error(`FATAL: ${name} environment variable must be set when NODE_ENV=production.`);
  }
  for (const pattern of disallowPatterns) {
    if (pattern.test(value.trim())) {
      throw new Error(`FATAL: ${name} cannot use a localhost, wildcard, or default placeholder value in production.`);
    }
  }
  return value.trim();
}

const jwtSecret =
  requireProdEnv('JWT_SECRET', process.env.JWT_SECRET, [/change_me/i, /dev_secret/i]) ||
  'dev_secret_key_change_in_production_9812489124';

const mongoUri =
  requireProdEnv('MONGODB_URI', process.env.MONGODB_URI, [/localhost/i, /127\.0\.0\.1/]) ||
  'mongodb://localhost:27017/yojana_sahayak';

const corsOrigin =
  requireProdEnv('CORS_ORIGIN', process.env.CORS_ORIGIN, [/\*/, /localhost/i, /127\.0\.0\.1/]) ||
  'http://localhost:5173';

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongoUri,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  ollamaModel: process.env.OLLAMA_MODEL || '',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  corsOrigin,
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
};
