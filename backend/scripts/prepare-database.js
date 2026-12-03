import 'dotenv/config';
import mongoose from 'mongoose';
import {connectDatabase} from '../src/config/database.js';
import {Cart,Order,Product,Setting,User,Wishlist} from '../src/models/index.js';
// Explicit one-time index creation against the configured database; no drops or
// syncIndexes calls. Duplicate data causes an error for manual review.
try{await connectDatabase();for(const model of [Product,User,Cart,Wishlist,Order,Setting])await model.createIndexes();console.log('Database indexes ready. No collections or records removed.');}finally{await mongoose.disconnect()}
