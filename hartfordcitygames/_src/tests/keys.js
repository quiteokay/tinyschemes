// Texts in src/lang that no longer appear in the code (some are put together from pieces, so look before deleting): node tests/keys.js
const fs=require('fs'),R=f=>fs.readFileSync(f,'utf8');const src=['src/app.js','src/index.html','server/src/index.js','tram/index.html','party/index.html',...['core','xw','stack','says','scene','spot'].map(x=>'party/'+x+'.js')].map(R).join('\n').replace(/' \+\s*'/g,'');
for(const k in JSON.parse(R('src/lang/de.json')))if(!/[{@]/.test(k)&&!src.includes(k))console.log('not in the code:',k);
