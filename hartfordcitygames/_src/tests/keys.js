const fs=require('fs');const window={};eval(fs.readFileSync('src/i18n.js','utf8').replace('var I18N','global.I18N'));
const src=(fs.readFileSync('src/app.js','utf8')+fs.readFileSync('src/index.html','utf8')).replace(/' \+\s*'/g,'');
for(const[n,o]of[['D',I18N.D],['B',I18N.B]])for(const k in o)if(!src.includes(k))console.log(n,'not in source:',k);
