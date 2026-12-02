// Writes data/products.json from the PRODUCTS array in js/data.js,
// so the catalog's fetch() and the file:// fallback share one source.
// Usage: node scripts/export-products.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'js/data.js'), 'utf8');
const context = {};
vm.runInNewContext(`${source}\nthis.PRODUCTS = PRODUCTS;`, context);

fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data/products.json'), `${JSON.stringify(context.PRODUCTS, null, 2)}\n`);
console.log(`data/products.json: ${context.PRODUCTS.length} products`);
