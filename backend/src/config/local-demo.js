import { MongoMemoryServer } from 'mongodb-memory-server';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function startDemoDatabase() {
  const uri = /^mongodb:\/\/127\.0\.0\.1:(\d+)\/[\w-]+$/.exec(process.env.MONGODB_URI ?? '');
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_SEED !== 'true' || !uri) {
    throw new Error('Local demo startup requires ALLOW_DEMO_SEED=true and a local mongodb://127.0.0.1:PORT/DATABASE URI.');
  }
  const dbPath = resolve('.demo-mongo');
  await mkdir(dbPath, { recursive: true });
  return MongoMemoryServer.create({
    instance: { port: Number(uri[1]), portGeneration: false, dbPath, storageEngine: 'wiredTiger' },
  });
}
