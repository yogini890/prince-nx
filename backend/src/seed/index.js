import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { assertDemoSeedEnabled, seedDemo } from './seed-demo.js';

assertDemoSeedEnabled();
try {
  await connectDatabase();
  await seedDemo();
} finally {
  await mongoose.disconnect();
}
