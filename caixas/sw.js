'use strict';
const CACHE='mv-studio-integracao-v11-grampel2';
const ASSETS=['./index.html','./construtor/','./construtor/index.html','./construtor/param.js','./construtor/param.css','./construtor/engine.js','./cloud-integration.js','./manifest.webmanifest','./style.css','./app.js','./advanced.js','./pro.css','./classic.html','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png','./icon-192-maskable.png','./icon-512-maskable.png','./install.js','./install.css',"./pdf-import.mjs","./vendor/pdfjs/pdf.min.mjs","./vendor/pdfjs/pdf.worker.min.mjs","./vendor/pdfjs/standard_fonts/FoxitDingbats.pfb","./vendor/pdfjs/standard_fonts/FoxitFixed.pfb","./vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb","./vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb","./vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb","./vendor/pdfjs/standard_fonts/FoxitSerif.pfb","./vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb","./vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb","./vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb","./vendor/pdfjs/standard_fonts/FoxitSymbol.pfb","./vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf","./vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf","./vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf","./vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf"];
const urls=ASSETS.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(const url of urls){
  const res=await fetch(url,{cache:'reload',credentials:'same-origin'});
  if(!res.ok||(res.redirected&&new URL(res.url).origin!==self.location.origin))throw Error('Não foi possível preparar '+url);
  const type=res.headers.get('content-type')||'';
  if(url.endsWith('index.html')&&!(await res.clone().text()).includes('Criar Caixas — Grampel'))throw Error('Página do editor indisponível');
  if(url.endsWith('manifest.json')&&!type.includes('json'))throw Error('Manifesto indisponível');
  if(url.endsWith('.css')&&!type.includes('text/css'))throw Error('Folha de estilo indisponível');
  if((url.endsWith('.js')||url.endsWith('.mjs'))&&type.includes('text/html'))throw Error('Resposta de autenticação no lugar do script');
  if(url.endsWith('.png')&&!type.includes('image/'))throw Error('Ícone indisponível');
  await cache.put(url,res);
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>(k.startsWith('mv-studio-')||k.startsWith('caixas-'))&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
 const u=new URL(req.url),scope=new URL(self.registration.scope);
 const path=u.pathname;
 const isIndex=path===scope.pathname||path===new URL('index.html',scope).pathname;
 const isClassic=path===new URL('classic.html',scope).pathname;
 if(req.mode==='navigate'&&(isIndex||isClassic)){
  e.respondWith(fetch(req).catch(async()=>{const cache=await caches.open(CACHE);return (await cache.match(new URL(isClassic?'classic.html':'index.html',scope).href))||Response.error()}));return;
 }
 if(urls.includes(u.href))e.respondWith(fetch(req).catch(async()=>{const cache=await caches.open(CACHE);return (await cache.match(u.href))||Response.error()}));
});
self.addEventListener('message',e=>{if(e.data?.type==='BETACACHE_STATUS'){e.waitUntil((async()=>{const cache=await caches.open(CACHE);const ok=(await Promise.all(urls.map(u=>cache.match(u)))).every(Boolean);e.ports[0]?.postMessage({ok,version:CACHE});})())}});
