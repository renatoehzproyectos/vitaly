const fs=require('fs');fs.mkdirSync('app/vendor',{recursive:true});
for(const[a,b]of[['@capacitor/core/dist/capacitor.js','capacitor.js'],['@capacitor-community/bluetooth-le/dist/plugin.js','ble.js'],['jsqr/dist/jsQR.js','jsQR.js']])fs.copyFileSync('node_modules/'+a,'app/vendor/'+b);
