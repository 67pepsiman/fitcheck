// =========================================================
// data.js — the app's "dictionary".
// Every choice you can pick (types, colors, styles, ...) lives here
// in one place. Other files read these lists instead of typing
// the words over and over. Add a color here and it shows up
// everywhere automatically.
// =========================================================

const TYPES = [
  { id: 'top',       label: 'Top',       plural: 'Tops' },
  { id: 'bottom',    label: 'Bottom',    plural: 'Bottoms' },
  { id: 'jacket',    label: 'Jacket',    plural: 'Jackets' },
  { id: 'shoes',     label: 'Shoes',     plural: 'Shoes' },
  { id: 'hat',       label: 'Hat',       plural: 'Hats' },
  { id: 'accessory', label: 'Accessory', plural: 'Accessories' },
];

// "kind" is how a stylist thinks about color:
//   neutral = goes with anything (black, white, grey, navy, beige, denim...)
//   muted   = soft color that plays nice with neutrals (olive, sage, burgundy)
//   bold    = loud color — max ONE per outfit (red, yellow, orange...)
// We'll use "kind" in Step 3 for the color rules.
const COLORS = [
  { id: 'black',    label: 'Black',      hex: '#1c1c1c', kind: 'neutral' },
  { id: 'white',    label: 'White',      hex: '#fafafa', kind: 'neutral' },
  { id: 'grey',     label: 'Grey',       hex: '#9e9e9e', kind: 'neutral' },
  { id: 'charcoal', label: 'Charcoal',   hex: '#45474a', kind: 'neutral' },
  { id: 'navy',     label: 'Navy',       hex: '#1f2a44', kind: 'neutral' },
  { id: 'beige',    label: 'Beige',      hex: '#d9c8ab', kind: 'neutral' },
  { id: 'cream',    label: 'Cream',      hex: '#f1e9d8', kind: 'neutral' },
  { id: 'khaki',    label: 'Khaki',      hex: '#b9a77f', kind: 'neutral' },
  { id: 'brown',    label: 'Brown',      hex: '#6b4a32', kind: 'neutral' },
  { id: 'denim',    label: 'Denim',      hex: '#3d5a80', kind: 'neutral' },
  { id: 'lightblue',label: 'Light blue', hex: '#a9c4e0', kind: 'muted' },
  { id: 'olive',    label: 'Olive',      hex: '#6b6b3a', kind: 'muted' },
  { id: 'sage',     label: 'Sage',       hex: '#a7b59a', kind: 'muted' },
  { id: 'burgundy', label: 'Burgundy',   hex: '#6d1f2c', kind: 'muted' },
  { id: 'forest',   label: 'Forest',     hex: '#2f4a38', kind: 'muted' },
  { id: 'red',      label: 'Red',        hex: '#d1312b', kind: 'bold' },
  { id: 'orange',   label: 'Orange',     hex: '#ea7a24', kind: 'bold' },
  { id: 'yellow',   label: 'Yellow',     hex: '#f2c230', kind: 'bold' },
  { id: 'green',    label: 'Green',      hex: '#2fa35b', kind: 'bold' },
  { id: 'blue',     label: 'Royal blue', hex: '#2453d6', kind: 'bold' },
  { id: 'pink',     label: 'Pink',       hex: '#ec8fb5', kind: 'bold' },
  { id: 'purple',   label: 'Purple',     hex: '#7a4bc2', kind: 'bold' },
];

const STYLES = [
  { id: 'smart',  label: 'Smart casual' },
  { id: 'street', label: 'Streetwear' },
  { id: 'clean',  label: 'Clean / minimal' },
];

const FITS = [
  { id: 'slim',    label: 'Slim' },
  { id: 'regular', label: 'Regular' },
  { id: 'baggy',   label: 'Baggy' },
];

const WARMTH = [
  { id: 'light',  label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'warm',   label: 'Warm' },
];

// Material isn't in your original list, but a real stylist needs it for the
// "mix textures" rule (denim + knit, cotton + nylon). It's optional.
const MATERIALS = [
  { id: 'cotton',  label: 'Cotton' },
  { id: 'denim',   label: 'Denim' },
  { id: 'knit',    label: 'Knit' },
  { id: 'fleece',  label: 'Fleece' },
  { id: 'nylon',   label: 'Nylon' },
  { id: 'wool',    label: 'Wool' },
  { id: 'leather', label: 'Leather' },
  { id: 'suede',   label: 'Suede' },
  { id: 'canvas',  label: 'Canvas' },
  { id: 'mesh',    label: 'Mesh / tech' },
];

const OCCASIONS = [
  { id: 'school',  label: 'School' },
  { id: 'friends', label: 'Friends' },
  { id: 'home',    label: 'Lounge' },
  { id: 'gym',     label: 'Gym' },
  { id: 'dressy',  label: 'Dressy' },
  { id: 'date',    label: 'Date' },
  { id: 'weather', label: 'Bad weather' },
];

// Shoes, hats and accessories don't really have a "fit"
const TYPES_WITHOUT_FIT = ['shoes', 'hat', 'accessory'];

// Small helper: find the full object for an id, e.g. findById(COLORS, 'navy')
function findById(list, id) {
  return list.find(x => x.id === id);
}

// A starter closet so you can test the app right away.
// (You can delete these anytime and add your real clothes.)
const SAMPLE_CLOSET = [
  { name: 'White oxford shirt',   type: 'top',    color: 'white',    styles: ['smart','clean'],          fit: 'slim',    warmth: 'light',  material: 'cotton',  occasions: ['school','dressy','date'] },
  { name: 'Navy polo',            type: 'top',    color: 'navy',     styles: ['smart'],                  fit: 'regular', warmth: 'light',  material: 'cotton',  occasions: ['school','friends','date'] },
  { name: 'Black graphic tee',    type: 'top',    color: 'black',    styles: ['street'],                 fit: 'baggy',   warmth: 'light',  material: 'cotton',  occasions: ['school','friends','home'] },
  { name: 'Grey plain tee',       type: 'top',    color: 'grey',     styles: ['clean','street'],         fit: 'regular', warmth: 'light',  material: 'cotton',  occasions: ['school','friends','home','gym'] },
  { name: 'White plain tee',      type: 'top',    color: 'white',    styles: ['clean','street','smart'], fit: 'regular', warmth: 'light',  material: 'cotton',  occasions: ['school','friends','home','date'] },
  { name: 'Heather grey hoodie',  type: 'top',    color: 'grey',     styles: ['street','clean'],         fit: 'baggy',   warmth: 'medium', material: 'fleece',  occasions: ['school','friends','home','weather'] },
  { name: 'Cream knit sweater',   type: 'top',    color: 'cream',    styles: ['clean','smart'],          fit: 'regular', warmth: 'warm',   material: 'knit',    occasions: ['school','dressy','date'] },
  { name: 'Burgundy crewneck',    type: 'top',    color: 'burgundy', styles: ['smart','clean'],          fit: 'regular', warmth: 'medium', material: 'knit',    occasions: ['school','friends','date'] },
  { name: 'Khaki chinos',         type: 'bottom', color: 'khaki',    styles: ['smart','clean'],          fit: 'slim',    warmth: 'medium', material: 'cotton',  occasions: ['school','dressy','date'] },
  { name: 'Dark wash jeans',      type: 'bottom', color: 'denim',    styles: ['clean','smart','street'], fit: 'slim',    warmth: 'medium', material: 'denim',   occasions: ['school','friends','date'] },
  { name: 'Baggy light jeans',    type: 'bottom', color: 'lightblue',styles: ['street'],                 fit: 'baggy',   warmth: 'medium', material: 'denim',   occasions: ['school','friends'] },
  { name: 'Olive cargos',         type: 'bottom', color: 'olive',    styles: ['street'],                 fit: 'baggy',   warmth: 'medium', material: 'cotton',  occasions: ['school','friends','weather'] },
  { name: 'Black joggers',        type: 'bottom', color: 'black',    styles: ['street'],                 fit: 'regular', warmth: 'medium', material: 'fleece',  occasions: ['home','gym','friends'] },
  { name: 'Grey gym shorts',      type: 'bottom', color: 'grey',     styles: ['street'],                 fit: 'regular', warmth: 'light',  material: 'nylon',   occasions: ['gym','home'] },
  { name: 'Navy bomber',          type: 'jacket', color: 'navy',     styles: ['street','clean'],         fit: 'regular', warmth: 'medium', material: 'nylon',   occasions: ['school','friends','date'] },
  { name: 'Black puffer',         type: 'jacket', color: 'black',    styles: ['street','clean'],         fit: 'baggy',   warmth: 'warm',   material: 'nylon',   occasions: ['school','friends','weather'] },
  { name: 'Charcoal wool coat',   type: 'jacket', color: 'charcoal', styles: ['smart','clean'],          fit: 'regular', warmth: 'warm',   material: 'wool',    occasions: ['dressy','date','school'] },
  { name: 'White leather sneakers', type: 'shoes', color: 'white',   styles: ['clean','smart','street'], fit: 'regular', warmth: 'medium', material: 'leather', occasions: ['school','friends','date','dressy'] },
  { name: 'Brown loafers',        type: 'shoes',  color: 'brown',    styles: ['smart'],                  fit: 'regular', warmth: 'light',  material: 'leather', occasions: ['dressy','date'] },
  { name: 'Black running shoes',  type: 'shoes',  color: 'black',    styles: ['street'],                 fit: 'regular', warmth: 'light',  material: 'mesh',    occasions: ['gym','friends','home'] },
  { name: 'Waterproof boots',     type: 'shoes',  color: 'brown',    styles: ['street','clean'],         fit: 'regular', warmth: 'warm',   material: 'leather', occasions: ['weather','school'] },
  { name: 'Black cap',            type: 'hat',    color: 'black',    styles: ['street'],                 fit: 'regular', warmth: 'light',  material: 'cotton',  occasions: ['friends','school','gym'] },
  { name: 'Red beanie',           type: 'hat',    color: 'red',      styles: ['street'],                 fit: 'regular', warmth: 'warm',   material: 'knit',    occasions: ['weather','friends','school'] },
  { name: 'Silver watch',         type: 'accessory', color: 'grey',  styles: ['smart','clean'],          fit: 'regular', warmth: 'light',  material: null,      occasions: ['school','dressy','date'] },
];
