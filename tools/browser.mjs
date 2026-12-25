import {existsSync} from 'node:fs';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';

export async function withBrowser(fn,extraArgs=[]){
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
  await server.listen();
  const url=server.resolvedUrls.local[0];
  let browser;
  try{
    const executablePath=process.env.CHROME_PATH || (existsSync('/usr/lib/chromium/chromium')&&existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
    browser=await chromium.launch({headless:true,executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',...extraArgs]});
    await fn(browser,url);
  }finally{
    if(browser)await browser.close();
    await server.close();
  }
}
export async function load(page,url){
  await page.goto(url,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.cutawayLab?.ready===true||Boolean(window.cutawayLab?.error),{},{timeout:30000});
  const error=await page.evaluate(()=>window.cutawayLab.error);if(error)throw new Error(error);
}
