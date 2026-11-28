// RIVERTOWN — small shared helpers: seeded random, value noise, maths.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export function rng(s){s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
export function hash2(x,y,s=0){let h=(x*374761393+y*668265263+s*982451653)|0;h=(h^(h>>>13))*1274126177|0;h=h^(h>>>16);return (h>>>0)/4294967296;}
export function noise2(x,y,s=0){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hash2(xi,yi,s),b=hash2(xi+1,yi,s),c=hash2(xi,yi+1,s),d=hash2(xi+1,yi+1,s);return lerp(lerp(a,b,u),lerp(c,d,u),v);}
export function fbm(x,y,s=0,o=4){let a=0,f=1,w=.5,t=0;for(let i=0;i<o;i++){a+=noise2(x*f,y*f,s+i*17)*w;t+=w;f*=2;w*=.5;}return a/t;}
export const fmt=n=>{n=Math.round(n);const s=Math.abs(n).toLocaleString('en-US');return n<0?'-'+s:s;};
export const money=n=>(n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US');
export const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
