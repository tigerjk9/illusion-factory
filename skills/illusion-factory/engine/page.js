// One offline HTML file that shows the finished piece. The view code and the data are pasted in.
import { sculptureView, mirrorView, stripesView } from './views.js';
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength), safe = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const shell = (title, hint, body, script) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(title)}</title>
<style>*{box-sizing:border-box}html,body{height:100%;margin:0}body{display:grid;grid-template-rows:1fr auto;background:#1F2142;color:#fff;font:600 16px/1.5 system-ui,sans-serif}canvas{width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;outline-offset:-4px}main{min-height:0}footer{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:12px 18px;flex-wrap:wrap}button{font:inherit;min-height:44px;padding:0 18px;border:0;border-radius:6px;background:#FFC12E;color:#1F2142;cursor:pointer}</style></head>
<body><main><canvas id="c" tabindex="0" aria-label="${safe(hint)}"></canvas></main><footer><span>${safe(hint)}</span>${body}</footer>
<script type="module">const raw=(s)=>Uint8Array.from(atob(s),(c)=>c.charCodeAt(0)),c=document.getElementById('c');${script}</script></body></html>
`;
/** mesh and info come from sculpt(). A coarser mesh keeps the file small. */
export function sculpturePage(title, { positions, indices, info }) {
  return shell(title, 'Drag to turn it. The shadows only make sense from one angle.', '<button id="b">Bring the shadows back</button>', `${sculptureView}
const v=sculptureView(c);v.setMesh({positions:new Float32Array(raw('${b64(bytes(positions))}').buffer),indices:new Uint32Array(raw('${b64(bytes(indices))}').buffer)},${JSON.stringify(info)});document.getElementById('b').onclick=()=>{v.yaw=0;v.auto=false};`);
}
export function mirrorPage(title, png, plan) {
  return shell(title, 'Drag to look from another side.', '<button id="b">Lift the mirror</button>', `${mirrorView}
const im=await createImageBitmap(new Blob([raw('${b64(png)}')],{type:'image/png'}));const v=mirrorView(c,im,${JSON.stringify(plan)}),b=document.getElementById('b');v.drop(true);b.onclick=()=>{v.drop(!v.down);v.home();b.textContent=v.down?'Lift the mirror':'Put the mirror down'};`);
}
export function stripesPage(title, frames) {
  const pack = frames.map((f) => { const o = new Uint8Array(Math.ceil(f.d.length / 8)); f.d.forEach((v, i) => { if (v) o[i >> 3] |= 1 << (i & 7); }); return `'${b64(o)}'`; });
  return shell(title, 'Drag the film sideways.', '<button id="b">Take the film off</button>', `${stripesView}
const f=[${pack}].map((s)=>{const u=raw(s),d=new Uint8Array(${frames[0].d.length});for(let i=0;i<d.length;i++)d[i]=u[i>>3]>>(i&7)&1;return{w:${frames[0].w},h:${frames[0].h},d}});const v=stripesView(c,f),b=document.getElementById('b');b.onclick=()=>{v.film=!v.film;b.textContent=v.film?'Take the film off':'Put the film on'};`);
}
