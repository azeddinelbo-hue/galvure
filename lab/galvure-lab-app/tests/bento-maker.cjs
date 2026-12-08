/* Run: node tests/bento-maker.cjs */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/bento-maker.js'),'utf8'),w={};
new Function('window',src)(w);
const {partition,valid,rect,normalize}=w.GalvureBentoMaker;
let cases=0;
for(let cols=1;cols<=12;cols++)for(let rows=1;rows<=12;rows++)for(let count of [1,2,5,16,40,96])for(let seed of [0,12,123456]){
 const cards=partition(cols,rows,count,seed);
 const d={version:1,width:1080,height:1080,cols,rows,gap:16,padding:24,radius:24,background:'#111215',transparent:false,cards};
 assert.equal(valid(d),'');assert.equal(cards.length,Math.min(count,cols*rows));assert.equal(cards.reduce((n,c)=>n+c.w*c.h,0),cols*rows);
 assert.equal(valid(normalize(JSON.parse(JSON.stringify(d)))),'');
 for(const c of cards){const b=rect(d,c);assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=1080.0001&&b.y+b.h<=1080.0001)}
 cases++;
}
const d={version:1,width:1080,height:1080,cols:2,rows:2,gap:16,padding:24,radius:24,background:'#111215',transparent:false,cards:partition(2,2,2,0)};
assert.match(valid({...d,cards:[d.cards[0],{...d.cards[0]}]}),/overlap/);
assert.match(valid({...d,cards:[{...d.cards[0],x:2}]}),/beyond/);
assert.match(valid({...d,width:64,padding:32}),/gap or padding/);
assert.throws(()=>normalize({...d,cards:[{...d.cards[0],media:{kind:'image',src:'javascript:alert(1)'}}]}),/embedded media/);
console.log(cases+' layout and JSON round-trip cases passed; collision, bounds, geometry and media guards passed.');
