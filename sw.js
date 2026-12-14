/* Tire Check – Service Worker: เก็บแอปไว้ในเครื่องเพื่อเปิดใช้แบบออฟไลน์
   แก้ไฟล์ index.html แล้ว อัปโหลดทับ → เปิดแอปตอนมีเน็ตครั้งหนึ่ง ครั้งถัดไปจะเป็นเวอร์ชันใหม่
   (ถ้าเปลี่ยนไฟล์อื่น เช่นไอคอน ให้เพิ่มเลข V ด้านล่าง) */
'use strict';
const V='tirecheck-v1';
const CORE=['./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tirecheck-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  if(r.mode==='navigate'){
    /* เปิดจากแคชทันที (ออฟไลน์ได้) แล้วแอบอัปเดตเวอร์ชันใหม่ไว้ใช้ครั้งหน้า */
    e.respondWith((async()=>{
      const c=await caches.open(V),hit=await c.match('./index.html');
      const net=fetch('./index.html',{cache:'no-cache'}).then(res=>{if(res&&res.ok)c.put('./index.html',res.clone());return res;}).catch(()=>null);
      if(hit){e.waitUntil(net);return hit;}
      return (await net)||new Response('ออฟไลน์อยู่ และยังไม่เคยเปิดแอปนี้ตอนมีอินเทอร์เน็ต',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{
    if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}
    return res;
  })));
});
