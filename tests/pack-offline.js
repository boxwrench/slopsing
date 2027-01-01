// Packs the engine and dictionary into js/offline.js, which is only loaded when index.html is
// opened straight from a folder. Run this after changing chimera.wasm or words.txt.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),root=path.join(__dirname,'..');
const z=f=>zlib.gzipSync(fs.readFileSync(path.join(root,f)),{level:9}).toString('base64');
fs.writeFileSync(path.join(root,'js/offline.js'),`// Made by tests/pack-offline.js. Do not edit.\nwindow.OFFLINE={"chimera.wasm":"${z('chimera.wasm')}","words.txt":"${z('words.txt')}"};\n`);
