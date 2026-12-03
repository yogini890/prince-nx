import {Router} from 'express';
import {Product} from '../models/index.js';

// These are display aliases, not new database categories. Search-backed aliases
// are included only when the current public catalogue has matching products.
export const toolCollections=[
 {label:'Pens',term:'Pen',image:'/promo/pen.png'},
 {label:'Notebooks',term:'Notebook',image:'/promo/notebook.png'},
 {label:'Planners',term:'Planner',image:'/promo/planner.png'},
 {label:'Pencils',term:'Pencil',image:'/promo/pencils.png'},
 {label:'Erasers',term:'Eraser'},
 {label:'Sharpeners',term:'Sharpener'},
 {label:'Sticky Notes',term:'Sticky Notes',image:'/tools/sticky-notes.png'},
 {label:'Memo Pads',term:'Memo'},
 {label:'Calendars',term:'Calendar'},
 {label:'Highlighters',term:'Highlighter',image:'/tools/highlighters.png'},
 {label:'Rulers',term:'Ruler'},
 {label:'To-do Lists',term:'To-do'},
 {label:'Journals',term:'Journal',image:'/promo/notebook.png'},
 {label:'Bookmarks',term:'Bookmark'},
 {label:'Notepads',term:'Pad',image:'/tools/notepads.png'},
 {label:'Geometry Sets',term:'Geometry',image:'/tools/geometry.png'}
];
export const catalogRouter=Router();
catalogRouter.get('/collections',async(req,res,next)=>{try{
 const publicQuery={archived:false};
 const [categories,first]=await Promise.all([Product.distinct('category',publicQuery),Product.findOne(publicQuery).select('images').lean()]);
 if(!first)return res.json([]);
 const collections=await Promise.all(toolCollections.map(async entry=>{
   const category=categories.find(c=>c.toLowerCase()===entry.label.toLowerCase());
   const filter=category?{category}:{name:{$regex:entry.term,$options:'i'}};
   const product=await Product.findOne({...publicQuery,...filter}).select('images').lean();
   if(!product)return null;
   const query=new URLSearchParams(category?{category}:{search:entry.term});
   return {label:entry.label,href:'/shop?'+query.toString(),image:entry.image||product.images[0],kind:category?'category':'collection'};
 }));
 res.json([{label:'All Stationery',href:'/shop',image:'/promo/school-notebook.png',kind:'all'},...collections.filter(Boolean)]);
 }catch(error){next(error)}});
