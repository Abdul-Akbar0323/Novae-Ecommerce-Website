const fs = require('fs');
const path = require('path');

const cataloguePath = './NOVAE/backend/src/catalogue.json';
const imagesDir = './NOVAE/frontend/public/images/Products1';

const images = fs.readdirSync(imagesDir).map(f => `/images/Products1/${f}`);
const numImages = images.length;

const data = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));

data.products.forEach((product, i) => {
  product.images = [images[i % numImages]];
});

fs.writeFileSync(cataloguePath, JSON.stringify(data, null, 2));
console.log('Catalogue updated successfully.');
