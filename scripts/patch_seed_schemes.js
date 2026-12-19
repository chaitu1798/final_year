const fs = require('fs');
const path = require('path');

const seedFilePath = path.join(__dirname, '..', 'server', 'src', 'data', 'seedSchemes.ts');
let content = fs.readFileSync(seedFilePath, 'utf8');

console.log('Seed file size:', content.length);

