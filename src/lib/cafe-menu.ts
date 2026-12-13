// Transcribed from the venue's Sip & Bite menu. Coffee hot/cold variants have separate prices.
export const INITIAL_CAFE_MENU: {name:string;category:string;price:number;diet:'veg'|'egg'|'nonveg'}[] = [
 ...[['Bombay Masala',80],['Spinach & Corn Cheese',100],['Veggie Cheese Grill',110],['Paneer Tikka',130]].map(([name,price])=>({name:String(name),price:Number(price),category:'Sandwiches',diet:'veg' as const})),
 {name:'Veg Aloo Tikki',price:60,category:'Burgers',diet:'veg'}, {name:'Peri Peri Chicken',price:100,category:'Burgers',diet:'nonveg'},
 {name:'Veg Delight Aloo',price:100,category:'Wraps',diet:'veg'}, {name:'Tandoori Paneer',price:130,category:'Wraps',diet:'veg'}, {name:'Grilled Chicken',price:150,category:'Wraps',diet:'nonveg'},
 ...[['White Sauce',120],['Red Sauce',120],['Mix Sauce',140]].map(([name,price])=>({name:String(name),price:Number(price),category:'Pasta',diet:'veg' as const})),
 ...[['Plain Maggi',50],['Veg Maggi',70],['Bun Makhan',60],['French Fries',80],['Peri Peri Cheese Fries',100]].map(([name,price])=>({name:String(name),price:Number(price),category:'Quick bites',diet:'veg' as const})),
 ...[['Plain Masala Omelette',80],['Veggie Omelette',100],['Bread Omelette',110],['Cheese Bread Omelette',120]].map(([name,price])=>({name:String(name),price:Number(price),category:'Quick bites',diet:'egg' as const})),
 {name:'Plain Chai',price:25,category:'Coffee & tea',diet:'veg'}, {name:'Adrak Elachi Chai',price:35,category:'Coffee & tea',diet:'veg'},
 ...[['Cappuccino',50,120],['Irish Coffee',60,130],['Hazelnut Coffee',70,140],['Coffee Mocha',70,140]].flatMap(([name,hot,cold])=>[{name:`${name} · Hot`,price:Number(hot),category:'Coffee & tea',diet:'veg' as const},{name:`${name} · Cold`,price:Number(cold),category:'Coffee & tea',diet:'veg' as const}]),
 ...[['Lemon Iced Tea',90],['Peach Iced Tea',100],['Mint Mojito',90],['Nibhu Masala',90],['Kacha Aam',100],['Watermelon Mojito',100],['Banana Shake',80],['Mango Shake',100],['Strawberry Shake',110],['Blueberry Shake',120],['Chocolate Oreo Shake',120],['Kit Kat Chocolate Shake',120]].map(([name,price])=>({name:String(name),price:Number(price),category:'Shakes & mocktails',diet:'veg' as const})),
];
