// Release packaging substitutes the bundle digest to invalidate old caches.
const BASE=self.registration.scope;
const prefix='yayacottage:'+BASE+':';
const current=prefix+'v02-A94D071E504599';
const assets=['./','./manifest.webmanifest','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./maskable-512.png'];
const scripts=['style.css','game.js','room.js','rules.js','pet.js','items.js','icons.js'];
const paths=new Set([...assets,...scripts].map(path=>new URL(path,BASE).href));
const isGame=html=>html.includes('yayacottage.v1')||html.includes('src="game.js"');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(current);
 const page=await fetch(BASE,{cache:'reload'});
 const source=await page.clone().text();
 if(!page.ok||!isGame(source))throw Error('Game unavailable');
 if(source.includes('src="game.js"'))await cache.addAll(scripts.map(path=>new URL(path,BASE).href));
 await cache.put(BASE,page);
 await cache.addAll(assets.slice(1).map(path=>new Request(new URL(path,BASE),{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);url.search='';url.hash='';
 if(event.request.method!=='GET')return;
 if(url.href===BASE+'index.html')url.href=BASE;
 if(!paths.has(url.href))return;
 event.respondWith((async()=>{
   const cache=await caches.open(current);
   try{
     const response=await fetch(event.request);
     if(response.ok&&!response.redirected){
       if(url.href!==BASE||isGame(await response.clone().text())){
         await cache.put(url.href,response.clone());return response
       }
     }
     return await cache.match(url.href)||response
   }catch{return await cache.match(url.href)||Response.error()}
 })())
});
