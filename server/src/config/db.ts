import mongoose from 'mongoose';
import { config } from './env';

let isConnected = false;

export async function connectDB(): Promise<void> {
  if (isConnected) return;

  try {
    // Attempt connection with 2.5s timeout
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    console.log(`[Database] Connected successfully to MongoDB at ${config.mongoUri}`);
  } catch (err) {
    console.warn(`[Database] External MongoDB connection failed (${(err as Error).message}).`);
    console.log(`[Database] Initializing high-speed in-memory MongoDB server for development/testing...`);
    
    try {
      // Dynamic import to avoid hard bundling requirements
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const inMemoryUri = mongod.getUri();
      await mongoose.connect(inMemoryUri);
      isConnected = true;
      console.log(`[Database] In-memory MongoDB initialized and connected at ${inMemoryUri}`);
    } catch (memErr) {
      console.error(`[Database] In-memory MongoDB failed to start:`, memErr);
      throw memErr;
    }
  }
}

export async function disconnectDB(): Promise<void> {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
  console.log('[Database] Disconnected from MongoDB');
}

