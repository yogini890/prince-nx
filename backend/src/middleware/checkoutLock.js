// Prevent overlapping checkouts for one customer in this single-process demo.
// Persistent unique order keys additionally prevent duplicate retries across restarts.
const active=new Set();
export function checkoutLock(req,res,next){const id=req.user.id;if(active.has(id))return res.status(409).json({message:'Checkout is already processing. Please wait and retry.'});active.add(id);const release=()=>active.delete(id);res.once('finish',release);res.once('close',release);next();}
