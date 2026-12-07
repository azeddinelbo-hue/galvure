/* Playwright loader: uses the 'playwright' package if present, else playwright-core from PW_PATH with the installed Chrome. */
let pw;try{pw=require('playwright')}catch(e){pw=require(process.env.PW_PATH||'playwright-core')}
const exe=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
module.exports={launch:(o={})=>pw.chromium.launch(Object.assign({executablePath:require('fs').existsSync(exe)?exe:undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']},o)),
  url:f=>'file:///'+require('path').resolve(f).replace(/\\/g,'/')};
