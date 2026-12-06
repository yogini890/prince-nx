export const storageKind=process.env.DEMO_MODE==='true'?'memory':'mongodb';
const models=await import(storageKind==='memory'?'./memory-models.js':'./mongoose-models.js');
export const {Product,User,Cart,Wishlist,Order,Setting}=models;
export const isStorageReady=()=>storageKind==='memory'?models.memoryReady():false;
