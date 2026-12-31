// Live views, drawn with plain WebGL2 and canvas. Each function stands alone (no imports, no outside names),
// so page.js can paste its source into a single offline HTML file.

/** A corner of a room with two lamps. The shadows are real: the walls look the solid up in each lamp's depth map. */
export function sculptureView(canvas, opts = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: !!opts.keep }); if (!gl) throw new Error('WebGL2 is not available');
  const col = Object.assign({ back: [1, 0.74, 0.16], left: [0.36, 0.71, 0.95], floor: [1, 0.49, 0.38], stone: [0.98, 0.96, 0.93], dark: [0.13, 0.13, 0.27] }, opts.colors);
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;precision highp sampler2D;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'n'); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  // lamp space: the same light cones the solver used, squeezed into a square
  const lampFn = 'uniform float L,zc,R;vec3 lampF(vec3 q){float t=L>0.?L/(L+q.y):1.;return vec3(q.x*t/R,(q.z*t-zc)/R,q.y/R);}vec3 lampS(vec3 q){float t=L>0.?L/(L-q.x):1.;return vec3(q.y*t/R,(q.z*t-zc)/R,-q.x/R);}vec3 turn(vec3 q,float a){return vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z);}';
  const depth = make(`in vec3 p;uniform float yaw,side;${lampFn}void main(){vec3 q=turn(p,yaw);gl_Position=vec4(side>.5?lampS(q):lampF(q),1.);}`, 'void main(){}');
  const shade = 'uniform sampler2D mF,mS;float cover(sampler2D m,vec2 c,float z,float r,float seed){float s=0.;for(int i=0;i<24;i++){float a=float(i)*2.39996+seed,d=sqrt((float(i)+.5)/24.)*r;vec2 u=c*.5+.5+vec2(cos(a),sin(a))*d;s+=u.x<0.||u.y<0.||u.x>1.||u.y>1.?0.:step(texture(m,u).r,z*.5+.5);}return s/24.;}float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}';
  const solid = make(`in vec3 p;in vec3 n;uniform mat4 M;uniform float yaw;out vec3 w,k;${lampFn}void main(){w=turn(p,yaw);k=turn(n,yaw);gl_Position=M*vec4(w,1.);}`,
    `in vec3 w,k;out vec4 o;uniform vec3 stone,cB,cL,cF;${lampFn}${shade}void main(){vec3 n=normalize(k);vec3 a=lampF(w+n*.5),b=lampS(w+n*.5);float r=hash(gl_FragCoord.xy)*6.28,lF=max(0.,-n.y)*(1.-cover(mF,a.xy,a.z-.012,.004,r)),lS=max(0.,n.x)*(1.-cover(mS,b.xy,b.z-.012,.004,r));vec3 amb=mix(cF*.34,vec3(.40,.41,.50),n.z*.5+.5)+cB*.13*max(0.,n.y)+cL*.13*max(0.,-n.x);vec3 c=stone*(amb+lF*vec3(.66,.60,.52)+lS*vec3(.44,.45,.50));o=vec4(pow(c,vec3(.92)),1.);}`);
  const room = make('in vec3 p;uniform mat4 M;out vec3 w;void main(){w=p;gl_Position=M*vec4(p,1.);}',
    `in vec3 w;out vec4 o;uniform vec3 cB,cL,cF,dark;uniform float D,H,z0,foot;${lampFn}${shade}void main(){float r=hash(gl_FragCoord.xy)*6.28,m=L>0.?(L+D)/L:1.;vec3 c;if(w.y>D-.01){vec2 u=vec2(w.x/m,w.z/m-zc)/R;float s=cover(mF,u,.998,.0045,r),g=exp(-dot(u,u)*.55);c=mix(cB*(.80+.24*g),mix(cB,dark,.80),s);c*=1.-.20*exp(-(w.x+D)/H*3.4)-.14*exp(-(w.z-z0)/H*4.);}else if(w.x<-D+.01){vec2 u=vec2(w.y/m,w.z/m-zc)/R;float s=cover(mS,u,.998,.0045,r),g=exp(-dot(u,u)*.55);c=mix(cL*(.80+.24*g),mix(cL,dark,.80),s);c*=1.-.20*exp(-(D-w.y)/H*3.4)-.14*exp(-(w.z-z0)/H*4.);}else{float d=length(w.xy)/foot;c=cF*(.96-.36*smoothstep(1.7,.55,d));c*=1.-.16*exp(-(D-w.y)/H*3.)-.16*exp(-(w.x+D)/H*3.);}o=vec4(c,1.);}`);
  const S = 1536, maps = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { t, f }; });
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), nb = gl.createBuffer(), ib = gl.createBuffer(), rv = gl.createVertexArray(), rb = gl.createBuffer();
  let count = 0, I = null, yaw = 0, D = 100, R = 60, foot = 30, z0 = -3, dead = false, dirty = true, tilt = 0;
  const api = {
    get yaw() { return yaw; }, set yaw(v) { yaw = v; dirty = true; }, get tilt() { return tilt; }, set tilt(v) { tilt = v; dirty = true; },
    setMesh({ positions: p, indices: t }, info) {
      const n = new Float32Array(p.length); for (let i = 0; i < t.length; i += 3) { const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
      gl.bindVertexArray(vao); [[vb, p, 0], [nb, n, 1]].forEach(([b, d, k]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t, gl.STATIC_DRAW); count = t.length;
      I = info; const half = Math.max(info.width, info.depth) / 2; z0 = -info.base || -0.01; foot = half * 1.05; D = Math.max(half * 2.2, info.height * 1.4); R = Math.hypot(half * 1.5, info.height * 0.6) * 1.15;
      const E = D * 9, a = -D, b = D, c = z0, d = E, q = [[a, b, c], [E, b, c], [E, b, d], [a, b, c], [E, b, d], [a, b, d], [a, -E, c], [a, b, c], [a, b, d], [a, -E, c], [a, b, d], [a, -E, d], [a, -E, c], [E, -E, c], [E, b, c], [a, -E, c], [E, b, c], [a, b, c]].flat();
      gl.bindVertexArray(rv); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); dirty = true;
    },
    draw() {
      if (!I) return; const w = canvas.width, h = canvas.height, lamp = (u) => { gl.uniform1f(u.L, I.lamp || 0); gl.uniform1f(u.zc, I.height / 2); gl.uniform1f(u.R, R); };
      gl.enable(gl.DEPTH_TEST); gl.useProgram(depth.p); lamp(depth.u); gl.uniform1f(depth.u.yaw, yaw); gl.bindVertexArray(vao); gl.viewport(0, 0, S, S); maps.forEach((m, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(depth.u.side, i); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(...col.back, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const asp = w / h, az = -Math.PI / 4 + tilt * 0.35, el = 0.36, fov = 0.44, zoom = opts.zoom || 1, span = (D + foot) * 0.98 * zoom, dist = Math.max(span / Math.tan(fov / 2) / Math.min(asp, 1.7), span * 0.80 / Math.tan(fov / 2)), at = [-D * 0.36, D * 0.36, I.height * 0.55 + span * (opts.sky || 0)];
      const e = [at[0] + dist * Math.cos(el) * Math.cos(az), at[1] + dist * Math.cos(el) * Math.sin(az), at[2] + dist * Math.sin(el)], f = [0, 1, 2].map((i) => (at[i] - e[i]) / dist), sl = Math.hypot(f[1], f[0]), s = [f[1] / sl, -f[0] / sl, 0], u = [s[1] * f[2], -s[0] * f[2], s[0] * f[1] - s[1] * f[0]], k = 1 / Math.tan(fov / 2), n = dist * 0.1, r = dist * 12, dt = (v) => v[0] * e[0] + v[1] * e[1] + v[2] * e[2], A = k / asp, B = (r + n) / (n - r), C = 2 * r * n / (n - r);
      const M = [A * s[0], k * u[0], -B * f[0], f[0], A * s[1], k * u[1], -B * f[1], f[1], A * s[2], k * u[2], -B * f[2], f[2], -A * dt(s), -k * dt(u), B * dt(f) + C, -dt(f)];
      for (const [g, v, m] of [[room, rv, 18], [solid, vao, 0]]) {
        gl.useProgram(g.p); lamp(g.u); gl.uniformMatrix4fv(g.u.M, false, M); maps.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(i ? g.u.mS : g.u.mF, i); }); gl.uniform3fv(g.u.cB, col.back); gl.uniform3fv(g.u.cL, col.left); gl.uniform3fv(g.u.cF, col.floor);
        if (m) { gl.uniform3fv(g.u.dark, col.dark); gl.uniform1f(g.u.D, D); gl.uniform1f(g.u.H, I.height); gl.uniform1f(g.u.z0, z0); gl.uniform1f(g.u.foot, foot); } else { gl.uniform3fv(g.u.stone, col.stone); gl.uniform1f(g.u.yaw, yaw); }
        gl.bindVertexArray(v); if (m) gl.drawArrays(gl.TRIANGLES, 0, m); else gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      }
      dirty = false;
    },
    destroy() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  if (opts.manual) return api;
  // Turning: it rests at the one angle that works, wanders off, and comes back. Your hand always wins.
  let hold = null, idle = 0, last = 0, rest = opts.rest ?? 2.2, t = 0; const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; api.auto = !calm;
  const near = () => Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
  canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, yaw }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (hold) { yaw = hold.yaw + (e.clientX - hold.x) * 0.0085; dirty = true; } });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { hold = null; idle = 0; t = 0; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.12, ArrowRight: 0.12 }[e.key]; if (d) { yaw += d; idle = 0; t = 0; dirty = true; e.preventDefault(); } if (e.key === 'Home' || e.key === 'Enter') { yaw = near(); dirty = true; } });
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; dirty = true; } };
  const loop = (now) => {
    if (dead) return; if (api.paused) { requestAnimationFrame(loop); return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; fit();
    if (!hold && I) { idle += dt; const gap = yaw - near(); if (Math.abs(gap) < 0.22 && Math.abs(gap) > 1e-4 && idle < 1.2) { yaw -= gap * Math.min(1, dt * 7); dirty = true; } else if (api.auto && idle > (Math.abs(gap) < 0.01 ? rest : 1.6)) { if (Math.abs(gap) < 0.01) { t = 0; } t += dt; const v = 1.15 * Math.min(1, t * 1.6) * Math.min(1, 0.12 + Math.abs(gap) * 1.6), was = gap; yaw += v * dt; dirty = true; if (was < 0 && yaw - near() >= 0 && was > -1) { yaw = near(); idle = 0; t = 0; } } }
    if (dirty) api.draw(); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop); return api;
}

/** The printed page on a table with a mirror cylinder that can be lowered onto it. Every pixel is a traced ray. */
export function mirrorView(canvas, page, plan, opts = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: !!opts.keep }); if (!gl) throw new Error('WebGL2 is not available');
  const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `out vec4 o;uniform sampler2D pg;uniform vec2 res,off,size;uniform vec3 eye,at,table,wall,ink;uniform float r,tall,lift,fov;
  vec3 floorAt(vec2 q,float d){vec2 u=(q+off)/size;vec2 g=(abs(q+off-size*.5)-size*.5);float e=max(g.x,g.y);vec3 c=e<0.?textureGrad(pg,vec2(u.x,1.-u.y),dFdx(u),dFdy(u)).rgb*vec3(1.,.995,.98):table*(.90+.10*smoothstep(0.,9.,e));float sd=length(q-vec2(2.,3.)*(1.+lift*.05))-r;c*=1.-.40*smoothstep(14.+lift*.5,-6.,sd)*exp(-lift*.02);return c;}
  vec3 ray(vec3 a,vec3 d,bool mir){float ka=dot(d.xy,d.xy),kb=dot(a.xy,d.xy),kc=dot(a.xy,a.xy)-r*r,q=kb*kb-ka*kc,tf=d.z<0.?-a.z/d.z:1e9;if(mir&&q>0.){float t=(-kb-sqrt(q))/ka;vec3 h=a+d*t;if(t>0.&&h.z>lift&&h.z<lift+tall){vec3 n=vec3(h.xy/r,0.),e=reflect(d,n);float fr=.90+.08*pow(1.-abs(dot(d,n)),3.);vec3 c;if(e.z<0.){float s=-h.z/e.z;c=floorAt(h.xy+e.xy*s,s);}else{float g=atan(e.x,-e.y);c=mix(wall*1.05,vec3(1.),smoothstep(.10,.0,abs(g-.75)))*mix(.75,1.05,e.z);}return c*fr*vec3(.97,.985,1.);}float tt=(lift+tall-a.z)/d.z;vec3 k=a+d*tt;if(d.z<0.&&tt>0.&&length(k.xy)<r){float w=length(k.xy)/r;return mix(vec3(.80,.83,.88),vec3(.93,.95,.98),smoothstep(-r,r,k.x+k.y))*(w>.93?.82:1.);}}
  return tf<1e8?floorAt((a+d*tf).xy,tf):wall;}
  void main(){vec3 f=normalize(at-eye),s=normalize(cross(f,vec3(0,0,1))),u=cross(s,f);vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 j=vec2(i&1,i>>1)*.5-.25,q=(gl_FragCoord.xy+j-.5*res)/res.y*2.*tan(fov*.5);c+=ray(eye,normalize(f+s*q.x+u*q.y),true);}o=vec4(c/4.,1.);}`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); const U = (n) => gl.getUniformLocation(p, n), tex = gl.createTexture();
  let P, dirty = true, lift = opts.lift ?? 150, goal = lift, az = 0, el = 0, dead = false, hold = null, last = 0;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const api = {
    set(source, q) { P = q; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (source.d) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, source.w, source.h, 0, gl.RGB, gl.UNSIGNED_BYTE, source.d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); dirty = true; },
    get lift() { return lift; }, set lift(v) { lift = goal = v; dirty = true; }, get down() { return goal === 0; }, drop(on) { goal = on ? 0 : 150; if (calm) lift = goal; dirty = true; }, home() { az = el = 0; dirty = true; }, look(a, b) { az = a; el = b; dirty = true; },
    draw() {
      const w = canvas.width, h = canvas.height, D = Math.hypot(P.away, P.up), e0 = Math.atan2(P.up, P.away) + el, a = -Math.PI / 2 + az, far = D * Math.max(1, 1.02 * 0.75 / (w / h)); gl.viewport(0, 0, w, h);
      gl.uniform2f(U('res'), w, h); gl.uniform2f(U('off'), P.cx, P.paperH - P.cy); gl.uniform2f(U('size'), P.paperW, P.paperH); gl.uniform3f(U('eye'), D * Math.cos(e0) * Math.cos(a), D * Math.cos(e0) * Math.sin(a), D * Math.sin(e0)); gl.uniform3f(U('at'), 0, -22, 0); gl.uniform3fv(U('table'), opts.table || [0.36, 0.71, 0.95]); gl.uniform3fv(U('wall'), opts.wall || [1, 0.74, 0.16]); gl.uniform1f(U('r'), P.radius); gl.uniform1f(U('tall'), opts.tall || 100); gl.uniform1f(U('lift'), lift); gl.uniform1f(U('fov'), 0.47 * Math.min(1.35, Math.max(1, 0.82 / (w / h)))); gl.drawArrays(gl.TRIANGLES, 0, 3); dirty = false;
    },
    destroy() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  api.set(page, plan); if (opts.manual) return api;
  canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, y: e.clientY, az, el }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (hold) { az = hold.az - (e.clientX - hold.x) * 0.006; el = Math.max(-0.5, Math.min(0.72, hold.el + (e.clientY - hold.y) * 0.004)); dirty = true; } }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { hold = null; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: 0.08, ArrowRight: -0.08 }[e.key]; if (d) { az += d; dirty = true; e.preventDefault(); } });
  const loop = (now) => { if (dead) return; if (api.paused) { requestAnimationFrame(loop); return; } const dt = Math.min(0.05, (now - last) / 1000), d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); last = now; if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; dirty = true; } if (lift !== goal) { lift += (goal - lift) * Math.min(1, dt * 6); if (Math.abs(goal - lift) < 0.3) lift = goal; dirty = true; } if (dirty) api.draw(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop); return api;
}

/** Frames cut into strips, with a striped film on top that slides by itself or under your hand. */
export function stripesView(canvas, frames, opts = {}) {
  const g = canvas.getContext('2d'), ink = opts.ink || '#1F2142', paper = opts.paper || '#FFFFFF'; let list = frames, x = 0, on = true, dead = false, hold = null, last = 0, art, film, dots, dirty = true;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const build = () => {
    const n = list.length, W = canvas.width, H = canvas.height, f0 = list[0], k = Math.min(W / f0.w, H / f0.h) * 0.94, w = Math.round(f0.w * k), h = Math.round(f0.h * k), ox = (W - w) >> 1, oy = (H - h) >> 1; dots = Math.max(2, Math.round(W / (opts.strips || 46) / n)); art = document.createElement('canvas'); art.width = W; art.height = H; const a = art.getContext('2d'), im = a.createImageData(W, H), c = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const f = list[Math.floor((X + ox) / dots) % n], q = ((y + oy) * W + X + ox) * 4; if (f.d[Math.min(f.h - 1, Math.floor((y + 0.5) / k)) * f.w + Math.min(f.w - 1, Math.floor((X + 0.5) / k))]) { im.data[q] = c[0]; im.data[q + 1] = c[1]; im.data[q + 2] = c[2]; im.data[q + 3] = 255; } } a.putImageData(im, 0, 0);
    film = document.createElement('canvas'); film.width = W + dots * n * 2; film.height = 1; const b = film.getContext('2d'); b.fillStyle = opts.film || '#1F2142'; for (let X = 0; X < film.width; X += dots * n) b.fillRect(X + dots, 0, dots * (n - 1), 1); dirty = true;
  };
  const api = {
    set(f) { list = f; if (canvas.width > 2) build(); }, get film() { return on; }, set film(v) { on = v; dirty = true; }, get at() { return x; }, set at(v) { x = v; dirty = true; }, auto: !calm, speed: opts.speed || 8, get dots() { return dots; }, build,
    draw() { const W = canvas.width, H = canvas.height, wide = dots * list.length; g.fillStyle = paper; g.fillRect(0, 0, W, H); g.drawImage(art, 0, 0); if (on) { g.imageSmoothingEnabled = false; g.drawImage(film, (((Math.round(x * dots) % wide) + wide) % wide) - wide, 0, film.width, H); } dirty = false; },
    destroy() { dead = true; },
  };
  if (opts.manual) return api;
  canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, at: x }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (hold) { x = hold.at + (e.clientX - hold.x) * (canvas.width / canvas.clientWidth) / dots; dirty = true; } }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { hold = null; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { x += d; dirty = true; e.preventDefault(); } });
  const loop = (now) => { if (dead) return; if (api.paused) { requestAnimationFrame(loop); return; } const dt = Math.min(0.05, (now - last) / 1000), d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); last = now; if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; build(); } if (api.auto && !hold && on) { x += dt * api.speed; dirty = true; } if (dirty && art) api.draw(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop); return api;
}
