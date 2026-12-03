import mongoose from 'mongoose';
export async function connectDatabase(){
  if(!process.env.MONGODB_URI)throw new Error('Set MONGODB_URI to a MongoDB connection URI.');
  try{await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000,maxPoolSize:10})}
  catch{throw new Error('Could not connect to MongoDB. Check the Atlas URI, database user and Network Access allowlist.');}
}
