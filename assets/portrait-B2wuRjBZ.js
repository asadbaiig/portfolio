import{n as e,t}from"./index-C726_AM1.js";var n={x:150,y:560,w:700,h:875},r=n.w/n.h,i=4,a=`
attribute vec2 home; attribute vec4 tint; attribute vec3 rnd;
uniform vec2 size, mid, pointer;
uniform float tall, gap, dot1, open, formed, clock, push, clear;
varying vec4 vTint; varying float vSoft, vSolid;
const float RING = .36, PHOTO = .9; // the ring is also the edge of the portrait
void main() {
  vec2 spot = (home - .5) * vec2(${r.toFixed(4)}, 1.) * PHOTO;
  float reach = length(spot) / RING + (rnd.z - .5) * .05;
  bool dust = tint.a < .5 || reach > 1.; // grains outside the ring stay in orbit and frame the picture
  float lum = dot(tint.rgb, vec3(.299, .587, .114));

  // Circling: crowded and quick at the rim, sparse and slow further out.
  float far = 1. + (tint.a < .5 ? pow(rnd.x, 1.6) * 2.6 : pow(rnd.x, 2.6) * 1.1);
  float turn = rnd.y * 6.2832 + clock * .62 / pow(far, 1.5);
  float lean = mix(.2, 1., open);
  vec2 orbit = vec2(cos(turn), sin(turn) * lean) * RING * far;
  float c = cos(-.32 * (1. - open)), s = sin(-.32 * (1. - open));
  orbit = mat2(c, s, -s, c) * orbit;
  orbit.y += (rnd.z - .5) * .05 * far * (1. - open * .7);
  float glow = .16 + 1.1 * exp(-(far - 1.) * 4.);
  // The near side of the ring is brighter while it lies flat.
  glow *= 1. + sin(turn) * .45 * (1. - open);

  // Gathering: the face first, then outwards, each grain curving in from its orbit.
  float t = dust ? 0. : clamp(formed * 2.4 - .25 - rnd.z * .55 - length(spot - vec2(0., -.12)) * .8, 0., 1.);
  t = t * t * (3. - 2. * t);
  vec2 at = mix(orbit, spot, t);
  float bend = t * (1. - t) * 3.4;
  at = mat2(cos(bend), sin(bend), -sin(bend), cos(bend)) * at;

  at += vec2(sin(clock * .5 + rnd.y * 40.), cos(clock * .4 + rnd.z * 23.)) * t * .0007;

  // The pointer stirs the grains round itself.
  vec2 away = at - pointer;
  float near = push * exp(-dot(away, away) * 110.);
  at += (away * .3 + vec2(-away.y, away.x) * .4) * near;

  float fall = fract(clock * .1) * 2.4 - 1.2;
  float ray = t * exp(-pow((at.y + at.x * .35 - fall) * 7., 2.));
  vec3 warm = mix(vec3(1., .95, .87), tint.rgb, dust ? 0. : .12);
  vec3 lit = tint.rgb * (1.16 + ray * .4 + near * .5) + vec3(.05, .035, .015) * ray;
  vec2 px = mid + at * tall;
  vec2 ndc = vec2(px.x / size.x * 2. - 1., 1. - px.y / size.y * 2.);
  float shade = glow * (dust ? mix(1., .6, formed) : 1.);
  // Dust thins out behind the words.
  shade *= mix(1., smoothstep(-.35, .35, ndc.x), clear);
  vTint = vec4(mix(warm, lit, t), mix(min(shade, 1.), 1., t) * mix(smoothstep(-1., -.72, ndc.y), 1., clear));
  vSolid = t;

  float wide = mix(dot1 * (1.1 + rnd.z * .9), gap * (.5 + .95 * sqrt(lum)) * (1. + ray * .12), t);
  vSoft = 1.5 / max(wide, 1.5);
  gl_PointSize = wide + 1.;
  gl_Position = (wide < .45 || vTint.a < .02) ? vec4(2., 2., 2., 1.) : vec4(ndc, 0., 1.);
}`,o=`
precision mediump float;
varying vec4 vTint; varying float vSoft, vSolid;
void main() {
  float a = vTint.a * (1. - smoothstep(1. - vSoft, 1., length(gl_PointCoord - .5) * 2.));
  if (a < .01) discard;
  gl_FragColor = vec4(vTint.rgb * a, a * vSolid); // circling grains add up to a glow, settled ones cover each other
}`;async function s(s,c,l){let u=s.getContext(`webgl`,{alpha:!0,antialias:!1,premultipliedAlpha:!0});if(!u)throw Error(`No WebGL`);await c.decode();let d=await t(u,a,o),f=innerWidth<700,p=f?170:250,m=Math.round(p/r),h=p*m,g=h+(f?4e3:12e3);await new Promise(e=>setTimeout(e));let _=document.createElement(`canvas`);_.width=p,_.height=m;let v=_.getContext(`2d`,{willReadFrequently:!0});v.imageSmoothingQuality=`high`,v.drawImage(c,n.x,n.y,n.w,n.h,0,0,p,m);let y=v.getImageData(0,0,p,m).data,b=new Float32Array(g*6),x=new Uint8Array(b.buffer);for(let e=0;e<g;e++){e%8e3==7999&&await new Promise(e=>setTimeout(e));let t=e*48611%g,n=e*6;if(t<h){let e=t%p,r=t/p|0;b[n]=(e+.25+r%2/2)/p,b[n+1]=(r+.5)/m;let i=n*4+20,a=t*4;x[i]=y[a],x[i+1]=y[a+1],x[i+2]=y[a+2],x[i+3]=255}b[n+2]=Math.random(),b[n+3]=Math.random(),b[n+4]=Math.random()}u.bindBuffer(u.ARRAY_BUFFER,u.createBuffer()),u.bufferData(u.ARRAY_BUFFER,b,u.STATIC_DRAW),[[`home`,2,u.FLOAT,0],[`rnd`,3,u.FLOAT,8],[`tint`,4,u.UNSIGNED_BYTE,20]].forEach(([e,t,n,r])=>{let i=u.getAttribLocation(d,e);u.enableVertexAttribArray(i),u.vertexAttribPointer(i,t,n,n===u.UNSIGNED_BYTE,24,r)});let S=e(u,d,[`size`,`mid`,`pointer`,`tall`,`gap`,`dot1`,`open`,`formed`,`clock`,`push`,`clear`]);u.enable(u.BLEND),u.blendFunc(u.ONE,u.ONE_MINUS_SRC_ALPHA);let C=s.closest(`section`),w=0,T=0,E=0,D=+!!l,O=+!!l,k=!1,A=!l,j=0,M=1,N=0,P={x:0,y:0,tall:1,ratio:1},F={x:0,y:0},I={x:0,y:0,on:0},L=e=>{w=0;let t=e-T,n=Math.min(.05,Math.max(0,t/1e3));if(T=e,N=t>30&&t<400?N+1:Math.max(0,N-.5),N>12&&M>.3&&(M*=.7,N=0),A){E+=n;let e=C.getBoundingClientRect().top/innerHeight;O+=(Math.min(1,Math.max(0,1-e))-O)*Math.min(1,n*4),e>.9?D=0:(e<.1||D)&&(D=Math.min(1,D+n/i))}else D=1,O=1;j+=((A?I.on:0)-j)*Math.min(1,n*5),F.x+=(I.x-F.x)*Math.min(1,n*9),F.y+=(I.y-F.y)*Math.min(1,n*9);let r=P.tall*P.ratio;u.uniform2f(S.size,s.width,s.height),u.uniform2f(S.mid,P.x*P.ratio,P.y*P.ratio),u.uniform2f(S.pointer,F.x,F.y),u.uniform1f(S.tall,r),u.uniform1f(S.gap,r*.9/m/Math.sqrt(M)),u.uniform1f(S.dot1,Math.max(1,P.ratio)),u.uniform1f(S.open,O*O*(3-2*O)),u.uniform1f(S.formed,D),u.uniform1f(S.clock,E),u.uniform1f(S.push,j),u.uniform1f(S.clear,+!!P.side),u.clear(u.COLOR_BUFFER_BIT),u.drawArrays(u.POINTS,0,Math.round(g*M)),k&&A&&(w=requestAnimationFrame(L))},R=()=>{w||=(T=performance.now(),requestAnimationFrame(L))},z=()=>{let e=s.clientWidth,t=s.clientHeight,n=Math.min(devicePixelRatio,innerWidth<760?1.25:1.75);s.width=Math.round(e*n),s.height=Math.round(t*n),u.viewport(0,0,s.width,s.height);let i=innerWidth>900,a=i?72:0,o=i?Math.min(t-a,e*.6/r):t;P={side:i,ratio:n,tall:o,x:i?Math.min(e,e/2+700)-o*r/2:e/2,y:a+(t-a)/2},R()},B=e=>{if(e.pointerType!==`mouse`)return;let t=s.getBoundingClientRect();I.x=(e.clientX-t.left-P.x)/P.tall,I.y=(e.clientY-t.top-P.y)/P.tall,I.on=1},V=()=>{I.on=0},H=new ResizeObserver(z),U=new IntersectionObserver(e=>{k=e.at(-1).isIntersecting,k?R():(cancelAnimationFrame(w),w=0)});return H.observe(s),U.observe(s),C.addEventListener(`pointermove`,B),C.addEventListener(`pointerleave`,V),{move(e){A=e,R()},destroy(){cancelAnimationFrame(w),H.disconnect(),U.disconnect(),C.removeEventListener(`pointermove`,B),C.removeEventListener(`pointerleave`,V)}}}export{s as default};