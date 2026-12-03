export const categories=['Books','School Stationery','Office Supplies','Art & Craft','Notebooks','Pens'];
const groups=[['The Everyday Reader','Creative Thinking','A Book of Little Ideas','Stories for Curious Minds','The Reading Companion'],['Pastel Highlighter Set','Geometry Essentials','Everyday Pencil Kit','Study Sticky Notes','Canvas Pencil Pouch'],['Desk Organiser','Metal Stapler','Document Folder Set','Daily Task Pad','Paper Clip Collection'],['Watercolour Studio Set','Artist Brush Collection','Colour Pencil Set','Mixed Media Sketchbook','Craft Paper Collection'],['Sage Everyday Journal','Midnight Dotted Notebook','Linen Weekly Planner','Pocket Notes — Sand','Classic Ruled Notebook'],['Signature Fountain Pen','Smooth Gel Pen Set','Fine Line Fineliners','Everyday Ballpoint Trio','Calligraphy Starter Pen']];
const photos=['photo-1507842217343-583bb7270b66','photo-1455390582262-044cdead277a','photo-1497215728101-856f4ea42174','photo-1513364776144-60967b0f800f','photo-1531346878377-a5be20888e57','photo-1583485088034-697b5bc54ccd'];
const imagePaths = [
  ['everyday-reader', 'creative-thinking', 'little-ideas', 'curious-minds', 'reading-companion'],
  ['highlighters', 'geometry-sets', 'pencils', 'sticky-notes', 'pencil-pouch'],
  ['desk-organiser', 'stapler', 'folders', 'to-do-lists', 'paper-clips'],
  ['watercolours', 'brushes', 'colour-pencils', 'sketchbook', 'craft-paper'],
  ['journals', 'notebooks', 'planners', 'notepads', 'all-stationery'],
  ['fountain-pen', 'gel-pens', 'fineliners', 'ballpoints', 'calligraphy'],
];

export const legacyImage = (category) => `https://images.unsplash.com/${photos[categories.indexOf(category)]}?auto=format&fit=crop&w=800&q=85`;

export const products = groups.flatMap((names, group) => names.map((name, index) => ({
  name,
  description: `A sample ${name.toLowerCase()} from the PRINCE NX demo catalogue. Product images are illustrative.`,
  category: categories[group],
  brand: ['Prince Essentials', 'Paper & Co.', 'Studio NX'][index % 3],
  images: [`/images/products/${imagePaths[group][index]}.webp`],
  price: [79, 149, 249, 399, 599][index],
  mrp: [99, 199, 299, 499, 799][index],
  stock: index === 4 ? 7 : 30,
  variants: ['Standard', 'Gift wrap'],
  bestseller: index < 2,
  specifications: { Collection: 'Everyday essentials', Packaging: '1 set', Origin: 'Sample data' },
})));

