/* GALVURE Lab starter projects (declarative). Add one = add a line, then:
   node ../galvure-lab/build-templates.js . galvure-lab-app.html
   look = any library id (halftone look, gg-*, bp-*, foil-*, shape-*); title = optional text element; key = [top-level setting, from, to, seconds] */
module.exports=[
 {name:'Classic halftone',category:'Halftone',look:'classic'},
 {name:'Pulse dots',category:'Halftone',look:'classic',key:['dots',40,120,2]},
 {name:'Mosaic pop',category:'Pixel and mosaic',look:'mosaic'},
 {name:'ASCII poster',category:'Type and code',look:'asciibloom',title:'POSTER'},
 {name:'Surveillance cam',category:'Tracking HUD',look:'surveil',title:'CAM 01'},
 {name:'Glitch title',category:'Glitch and dissolve',look:'rgbsplit',title:'GLITCH'},
 {name:'Deep Red mesh',category:'Gradients',look:'gg-p1'},
 {name:'Borealis',category:'Gradients',look:'gg-p15',title:'AURORA'},
 {name:'Blueprint',category:'Line art',look:'bp-blueprint'},
 {name:'Neon coral lines',category:'Line art',look:'bp-neon'},
 {name:'Gold foil card',category:'3D',look:'foil-gold',design:{
   background:'#272624', settings:{title:'Studio member',sub:'MEMBER NO. 001',objsize:.82,yaw:-12,pitch:5,swayamt:.18}}},
 {name:'Holographic disc',category:'3D',look:'shape-disc',design:{
   background:'#10192D', settings:{tpl:'seal',shape:'disc',mat:'holo',sub:'LIMITED EDITION  •  01 / 50',objsize:.77,yaw:10,pitch:4,swayamt:.25,rainbow:1400,tint:0,where:3}}},
 {name:'Two-ink print',category:'Riso',look:'rs-5'},
 {name:'Studio construction',category:'Construction',look:'cg-studio'},
 {name:'Lime end card',category:'End cards',look:'io-lime',design:{
   background:'#101213', finishedPreview:true, settings:{handle:'@galvure',sub:'Follow for studio updates',layout:'side',iconSize:.23,textSize:.105,subSize:.52,gap:.075,lead:0,hold:2,cursor:false}}},
 {name:'Mercury lettering',category:'3D chrome',look:'lc-mercury',design:{
   background:'#111316', settings:{line1:'GALVURE',track:.07,objsize:1.13,damt:.45,sway:.18,bloom:.25}}},
 {name:'Chrome interface icons',category:'3D icons',look:'ci-interface',design:{
   background:'#354150', settings:{layout:'row',gap:.22,size:1,yaw:-5,pitch:4,shadow:.25,floatAmp:0,swayYaw:0,tiltVar:0,sparkN:0}}},
 {name:'Phone artwork',category:'3D mockups',look:'ms-phone'}
];
