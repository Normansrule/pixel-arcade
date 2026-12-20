// CUBEHOLM — block + item tables, recipes, the procedural 16px texture atlas (padded for mipmaps),
// isometric inventory icons and pixel-extruded item meshes.
import * as THREE from '../vendor/three.module.min.js';

export const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const hash=(x,y,z,s)=>{let h=(x*374761393+y*668265263+z*1440662683+s*1013904223)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};

/* ---------------- texture atlas ---------------- */
// 16 columns x 8 rows of 16px tiles, each in a 32px cell with 8px wrap padding so mip levels don't bleed.
const TN={};const PAINT=[];
const tile=(name,fn,glow)=>{TN[name]=PAINT.length;PAINT.push({fn,glow});};
const cl=v=>v<0?0:v>255?255:v|0;
function P(r){ // painter context for one 16x16 tile
 const px=new Array(256).fill(null);
 return{px,r,set(x,y,c,a=1){if(x<0||y<0||x>15||y>15)return;px[y*16+x]=c?[cl(c[0]),cl(c[1]),cl(c[2]),a]:null;},
  get(x,y){return px[((y&15)*16)+(x&15)];},
  j(c,k){const n=(r()-.5)*k;return[c[0]+n,c[1]+n,c[2]+n];},
  mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];},
  fill(c,k){for(let y=0;y<16;y++)for(let x=0;x<16;x++)this.set(x,y,this.j(c,k));}};}
const dk=(c,f)=>[c[0]*f,c[1]*f,c[2]*f];
// value noise for blotches
function vn(R,s){const g=[];for(let i=0;i<64;i++)g.push(R());return(x,y)=>{const fx=x/s,fy=y/s,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;const n=16/s|0||1;const G=(a,b)=>g[((((a%n)+n)%n)*7+(((b%n)+n)%n)*13)%64];const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);return(G(ix,iy)*(1-sx)+G(ix+1,iy)*sx)*(1-sy)+(G(ix,iy+1)*(1-sx)+G(ix+1,iy+1)*sx)*sy;};}

const GRASS=[96,166,52],DIRT=[128,90,60],STONE=[124,124,128];
const grassTop=(base)=>p=>{const n=vn(p.r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=n(x,y);let c=p.j(dk(base,.84+v*.3),18);if(p.r()<.12)c=dk(c,.78);else if(p.r()<.08)c=dk(c,1.18);p.set(x,y,c);}};
const dirt=p=>{const n=vn(p.r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j(dk(DIRT,.86+n(x,y)*.28),20);if(p.r()<.1)c=dk(c,.72);if(p.r()<.04)c=[150,128,104];p.set(x,y,c);}};
const sideTop=(top,base)=>p=>{dirt(p);for(let x=0;x<16;x++){const d=3+(p.r()*3|0)+(x%5===2?1:0);for(let y=0;y<d;y++)p.set(x,y,p.j(dk(top,y===d-1?.8:.95+(p.r()*.15)),14));}};
const stone=p=>{const n=vn(p.r,8),m=vn(p.r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j(dk(STONE,.86+n(x,y)*.18+m(x,y)*.1),12);p.set(x,y,c);}
 for(let k=0;k<3;k++){let x=p.r()*16|0,y=p.r()*16|0;for(let i=0;i<5;i++){p.set(x,y,dk(STONE,.66));x+=p.r()<.5?1:0;y+=p.r()<.6?1:0;}}};
const ore=(col,hi)=>p=>{stone(p);for(let b=0;b<4;b++){const cx=2+p.r()*12|0,cy=2+p.r()*12|0;for(let i=0;i<5;i++){const x=cx+(p.r()*3|0)-1,y=cy+(p.r()*3|0)-1;p.set(x,y,p.j(col,20));}p.set(cx,cy,hi);p.set(cx+1,cy,dk(col,.7));}};
const cobble=(moss)=>p=>{const C=[];for(let i=0;i<9;i++)C.push([p.r()*16,p.r()*16,.78+p.r()*.32]);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){let d1=1e9,d2=1e9,s=1;for(const c of C)for(let ox=-16;ox<=16;ox+=16)for(let oy=-16;oy<=16;oy+=16){const d=Math.hypot(x-c[0]-ox,y-c[1]-oy);if(d<d1){d2=d1;d1=d;s=c[2];}else if(d<d2)d2=d;}
  let c=d2-d1<1.1?[70,70,74]:p.j(dk([132,132,136],s-(d1>3.2?.08:0)),14);if(moss&&p.r()<.35&&d2-d1>1.1&&(x+y*3)%5<3)c=p.j([80,120,52],22);p.set(x,y,c);}};
const bark=(base,lines)=>p=>{for(let x=0;x<16;x++){const cs=.82+p.r()*.3;for(let y=0;y<16;y++){let c=p.j(dk(base,cs),14);if(x%4===lines&&p.r()<.8)c=dk(base,.62);p.set(x,y,c);}}};
const ring=(outer,inner,ringc)=>p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));let c=d>6.5?p.j(outer,14):(Math.floor(d)%2?p.j(ringc,10):p.j(inner,10));p.set(x,y,c);}};
const leaves=(base,holes)=>p=>{const n=vn(p.r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(p.r()<holes){p.set(x,y,null);continue;}let c=p.j(dk(base,.78+n(x,y)*.4),24);if(p.r()<.18)c=dk(c,.7);if(p.r()<.1)c=dk(c,1.25);p.set(x,y,c);}};
const plants=(fn)=>p=>{for(let i=0;i<256;i++)p.px[i]=null;fn(p);};

tile('grass_top',grassTop(GRASS));                         //0
tile('grass_side',sideTop(GRASS,DIRT));                    //1
tile('dirt',dirt);                                         //2
tile('stone',stone);                                       //3
tile('sand',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([222,208,160],16);if(p.r()<.08)c=dk(c,.88);p.set(x,y,c);}}); //4
tile('water',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j([40,100,190],18));});
tile('oak_side',bark([110,84,50],1));
tile('oak_top',ring([96,74,44],[178,142,90],[150,116,70]));
tile('oak_leaves',leaves([64,128,40],.1));
tile('planks',p=>{for(let y=0;y<16;y++){const b=y>>2,bc=[[176,138,86],[166,128,78],[182,144,92],[170,132,80]][b];const off=(b*7)%16;for(let x=0;x<16;x++){let c=p.j(bc,10);if(y%4===0)c=dk(bc,.66);else if((x+off)%16===0)c=dk(bc,.72);else if(p.r()<.12)c=dk(c,.9);p.set(x,y,c);}}});
tile('glass',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(x===0||y===0||x===15||y===15)p.set(x,y,p.j([220,236,246],10));else if((x-y===4&&x<9)||(x-y===6&&x>8&&x<12))p.set(x,y,[240,248,255],1);else p.set(x,y,null);}});
tile('snow',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j([236,244,252],10));});
tile('snow_side',sideTop([236,244,252],DIRT));
tile('coal_ore',ore([36,36,38],[70,70,74]));
tile('iron_ore',ore([214,168,126],[240,210,180]));
tile('cobble',cobble(false));
tile('brick',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const row=y>>2,off=row%2?4:0;let c;if(y%4===3||(x+off)%8===7)c=p.j([186,178,168],10);else c=p.j([156,68,52],20);p.set(x,y,c);}});
tile('lamp',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||y===0||x===15||y===15||x===7||y===7;p.set(x,y,e?p.j([150,104,52],10):p.j([255,214,120],34));}},true);
tile('bedrock',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j(p.r()<.5?[52,52,56]:[92,92,96],26));});
tile('gold_ore',ore([248,210,60],[255,250,170]));
tile('diamond_ore',ore([90,230,226],[220,255,255]));
tile('cactus_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([74,140,52],12);if(x%4===1)c=dk(c,1.2);if(x===0||x===15)c=dk(c,.7);if((x%4===3)&&y%3===1)c=[226,226,180];p.set(x,y,c);}});
tile('cactus_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));p.set(x,y,p.j(d>6.5?[60,118,44]:d<3?[120,180,90]:[96,162,70],12));}});
tile('lava',p=>{const n=vn(p.r,8),m=vn(p.r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=n(x,y)*.7+m(x,y)*.5;p.set(x,y,v>.75?[255,236,120]:v>.5?p.j([255,150,40],20):p.j([210,70,20],20));}},.5);
tile('torch',plants(p=>{for(let y=6;y<16;y++){p.set(7,y,[128,92,52]);p.set(8,y,[100,70,40]);}p.set(7,5,[255,230,120]);p.set(8,5,[255,190,70]);p.set(7,4,[255,250,200]);p.set(8,4,[255,214,100]);p.set(7,3,[255,170,60]);p.set(8,6,[255,140,40]);}),true);
tile('tnt_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c;if(y>=5&&y<=10)c=y===5||y===10?[40,40,40]:p.j([236,232,220],8);else c=p.j([206,52,40],16);if(!(y>=5&&y<=10)&&x%4===0)c=dk(c,.75);if(y>=7&&y<=8&&(x%5===1||x%5===2))c=[40,40,40];p.set(x,y,c);}});
tile('tnt_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);p.set(x,y,d<2?[40,40,40]:d<3?[120,120,110]:p.j([206,52,40],16));}});
tile('birch_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j([222,220,212],10));for(let k=0;k<6;k++){const y=p.r()*16|0,x=p.r()*12|0,l=2+p.r()*4|0;for(let i=0;i<l;i++)p.set(x+i,y,[40,40,36]);}});
tile('birch_top',ring([222,220,212],[214,190,140],[190,166,116]));
tile('birch_leaves',leaves([118,160,66],.1));
tile('spruce_side',bark([70,50,30],2));
tile('spruce_top',ring([60,42,26],[140,104,62],[116,84,48]));
tile('spruce_leaves',leaves([46,92,58],.08));
tile('sandstone_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([216,198,140],10);if(y<3)c=dk(c,1.04);if(y===3||y===10)c=dk(c,.82);p.set(x,y,c);}});
tile('sandstone_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j([224,206,150],10));});
tile('gravel',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j([120,114,110],20));for(let k=0;k<14;k++){const x=p.r()*15|0,y=p.r()*15|0,c=p.r()<.5?[150,140,132]:[88,84,80];p.set(x,y,c);p.set(x+1,y,dk(c,.9));p.set(x,y+1,dk(c,.8));}});
tile('dry_top',grassTop([168,170,74]));
tile('dry_side',sideTop([168,170,74],DIRT));
tile('acacia_side',bark([110,104,94],3));
tile('acacia_top',ring([110,104,94],[196,110,58],[170,92,48]));
tile('acacia_leaves',leaves([98,142,42],.12));
tile('ice',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([156,198,244],10);if((x+y)%9===0||(x*2-y)%13===0)c=[206,230,255];p.set(x,y,c);}});
tile('bench_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([176,138,86],12);if(x===0||y===0||x===15||y===15)c=[110,80,46];else if(x%5===0||y%5===0)c=[132,98,58];p.set(x,y,c);}});
tile('bench_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([156,118,72],12);if(y<3)c=p.j([176,138,86],10);if(y===3)c=[96,70,40];p.set(x,y,c);}for(let y=6;y<13;y++){p.set(3,y,[120,120,126]);p.set(4,y,[150,150,156]);}for(let x=9;x<14;x++)p.set(x,6,[120,120,126]);for(let y=6;y<13;y++)p.set(11,y,[96,70,40]);});
tile('furnace_front',p=>{cobble(false)(p);for(let y=7;y<14;y++)for(let x=3;x<13;x++)p.set(x,y,y>11?p.j([255,140,40],40):[26,22,22]);for(let x=3;x<13;x++)p.set(x,6,[70,70,74]);},true);
tile('furnace_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([128,128,132],10);if(y===0||y===15)c=[90,90,94];p.set(x,y,c);}});
tile('furnace_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));p.set(x,y,p.j(d>6.5?[96,96,100]:[140,140,144],10));}});
tile('tall_grass',plants(p=>{for(let b=0;b<7;b++){let x=1+p.r()*14,h=6+p.r()*9|0,lean=(p.r()-.5)*.4;for(let y=15;y>15-h;y--){p.set(Math.round(x),y,p.j(dk(GRASS,.75+(15-y)/h*.45),14));x+=lean;}}}));
tile('red_flower',plants(p=>{for(let y=8;y<16;y++)p.set(7,y,[60,120,40]);p.set(6,11,[70,140,46]);p.set(8,12,[70,140,46]);for(const[dx,dy]of[[0,-1],[1,0],[-1,0],[0,1],[0,0]])p.set(7+dx,6+dy,dx||dy?[220,40,40]:[255,210,60]);p.set(6,5,[180,26,30]);p.set(8,7,[180,26,30]);}));
tile('yellow_flower',plants(p=>{for(let y=9;y<16;y++)p.set(8,y,[60,120,40]);p.set(9,12,[70,140,46]);for(const[dx,dy]of[[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,1]])p.set(8+dx,7+dy,[255,214,40]);p.set(8,7,[200,110,30]);}));
tile('dead_bush',plants(p=>{const br=(x,y,dx,n)=>{for(let i=0;i<n;i++){p.set(Math.round(x),y,[128,92,46]);x+=dx;y--;}};br(8,15,0,6);br(8,11,.7,5);br(8,12,-.8,5);br(8,10,.3,6);}));
tile('mushroom',plants(p=>{for(let y=10;y<16;y++){p.set(7,y,[220,220,200]);p.set(8,y,[200,200,184]);}for(let y=6;y<10;y++)for(let x=4+(y===6?2:0);x<12-(y===6?2:0);x++)p.set(x,y,(x+y)%3===0?[200,255,250]:[60,210,200]);}),.6);
tile('crystal_ore',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,p.j([60,56,70],16));for(let k=0;k<4;k++){const cx=2+p.r()*12|0,cy=3+p.r()*11|0,h=2+p.r()*3|0;for(let i=0;i<h;i++){p.set(cx,cy-i,i===h-1?[250,210,255]:[200,110,250]);p.set(cx+1,cy-i,[150,70,210]);}}},true);
tile('mossy_cobble',cobble(true));
tile('wool',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([234,234,228],10);if((x+y*2)%7===0)c=dk(c,.9);p.set(x,y,c);}});
tile('beacon',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x<2||y<2||x>13||y>13;const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));p.set(x,y,e?p.j([120,230,240],14):d<3?[240,255,255]:p.j([60,180,210],20));}},true);
tile('bone_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([226,222,200],8);if(x%5===2)c=dk(c,.86);p.set(x,y,c);}});
tile('bone_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);p.set(x,y,p.j(d<3?[200,192,166]:d<5?[230,226,206]:[214,210,188],8));}});
tile('bed_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=y<5?p.j([238,234,226],8):p.j([196,48,44],14);if(y>=5&&(x+y)%6===0)c=dk(c,.86);if(x===0||x===15)c=dk(c,.8);if(y===5)c=[160,36,34];if(y<5&&(x<2||x>13))c=[150,104,60];p.set(x,y,c);}});
tile('bed_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c;if(y<4)c=p.j([238,234,226],8);else if(y<9)c=p.j([196,48,44],14);else c=p.j(dk([150,104,60],.9+(x%4===0?-.12:0)),12);if(y>=13&&(x<3||x>12))c=[96,64,36];else if(y>=13)c=null;p.set(x,y,c);}});
tile('farmland',p=>{const n=vn(p.r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j(dk([92,62,40],.82+n(x,y)*.3),16);if(y%4===0)c=dk(c,.62);else if(y%4===1)c=dk(c,1.12);if(p.r()<.05)c=[70,46,30];p.set(x,y,c);}});
const crop=st=>plants(p=>{const H=[4,8,12,15][st];const green=[[90,170,60],[110,178,58],[150,170,60],[208,176,72]][st];
 for(const x0 of[1,5,9,13]){for(let k=0;k<2;k++){const x=x0+k;const h=H-(p.r()*2|0);for(let y=16-h;y<16;y++)p.set(x,y,p.j(dk(green,.85+((y+x)%3)*.08),12));}if(st===3){for(let y=16-H-1;y<16-H+4;y++)p.set(x0+(y%2),y,p.j([226,196,96],16));p.set(x0,16-H-2,[246,220,130]);}}});
tile('crop0',crop(0));tile('crop1',crop(1));tile('crop2',crop(2));tile('crop3',crop(3));
tile('chest_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||y===0||x===15||y===15;let c=e?[70,44,20]:p.j([160,110,52],14);if(!e&&(y%5===2))c=dk(c,.8);p.set(x,y,c);}});
tile('chest_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||y===0||x===15||y===15||y===6;let c=e?[70,44,20]:p.j([152,104,48],14);if(!e&&x%5===2)c=dk(c,.86);p.set(x,y,c);}});
tile('chest_front',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||y===0||x===15||y===15||y===6;let c=e?[70,44,20]:p.j([152,104,48],14);if(!e&&x%5===2)c=dk(c,.86);if(x>=6&&x<=9&&y>=5&&y<=9)c=y===7&&(x===7||x===8)?[40,40,44]:[210,210,216];p.set(x,y,c);}});
tile('hay_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);let c=p.j(d%3<1.4?[196,160,60]:[222,190,84],14);if(x===0||y===0||x===15||y===15)c=[150,110,40];p.set(x,y,c);}});
tile('hay_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j((x+(y>>2))%3?[222,188,80]:[196,156,56],16);if(y===3||y===12)c=[150,40,30];p.set(x,y,c);}});
tile('bounce_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));let c=d>6.5?[40,110,34]:d>4.5?p.j([88,200,74],12):p.j([140,240,110],10);if(d<1.6)c=[220,255,200];p.set(x,y,c);}},.6);
tile('bounce_side',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=y<5?p.j([88,200,74],12):p.j([110,92,70],12);if(y===4)c=[40,110,34];if(y>=5&&x%4===1)c=[150,150,156];p.set(x,y,c);}});
tile('stone_bricks',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const row=y>>3,off=row?4:0;let c=p.j([128,128,132],10);if(y%8===7||(x+off)%8===7)c=[86,86,90];else if(y%8===0||(x+off)%8===0)c=dk(c,1.1);p.set(x,y,c);}});
// --- batch 3: doors, ladders, fire, bells, spawners, carrots, pumpkins, berry bushes, saplings, hives, dyed wool
const door=up=>p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([150,104,56],10);if(x===0||x===15||(up?y===0:y===15))c=[84,56,28];else if(x===7||x===8)c=dk(c,.82);else if((y%8)===(up?7:0))c=[104,70,36];p.set(x,y,c);}
 if(up){for(let y=3;y<8;y++)for(let x=3;x<13;x++)if(x!==7&&x!==8)p.set(x,y,(x+y)%5===0?[200,226,240]:[120,160,190]);for(let x=2;x<14;x++){p.set(x,2,[84,56,28]);p.set(x,8,[84,56,28]);}}else{p.set(12,2,[226,196,90]);p.set(13,2,[196,160,60]);p.set(12,3,[160,124,40]);}};
tile('door_low',door(0));tile('door_up',door(1));
tile('ladder',plants(p=>{for(let y=0;y<16;y++){p.set(2,y,[150,108,58]);p.set(3,y,[118,82,42]);p.set(12,y,[150,108,58]);p.set(13,y,[118,82,42]);}for(const y of[2,6,10,14])for(let x=2;x<14;x++){p.set(x,y,[166,122,68]);p.set(x,y+1,[104,72,36]);}}));
tile('fire',plants(p=>{for(let x=1;x<15;x++){const h=5+((Math.sin(x*1.9)+1)*4|0)+(p.r()*4|0);for(let y=15;y>15-h;y--){const k=(15-y)/h;p.set(x,y,k<.3?[255,244,170]:k<.62?[255,186,60]:[240,96,26]);}}}),true);
tile('bell',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j([226,178,56],14);if(x<3)c=dk(c,1.22);else if(x>12)c=dk(c,.72);if(y%6===5)c=dk(c,.8);p.set(x,y,c);}});
tile('spawner',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const bar=x%5===0||y%5===0;const d=Math.hypot(x-7.5,y-7.5);p.set(x,y,bar?p.j([44,52,66],12):d<3.2?[255,90,60]:d<4.6?[150,30,30]:null);}},.9);
const carrot=st=>plants(p=>{const H=[3,6,9,11][st];for(const x0 of[2,6,10,13]){const h=H-(p.r()*2|0);for(let y=16-h;y<16;y++){p.set(x0,y,p.j([70,150,50],16));if(y%2&&h>4)p.set(x0+(y%4===1?1:-1),y-1,p.j([96,176,60],14));}if(st===3){p.set(x0,15,[240,130,30]);p.set(x0,14,[250,150,40]);p.set(x0+1,15,[214,104,20]);}}});
tile('carrot0',carrot(0));tile('carrot1',carrot(1));tile('carrot2',carrot(2));tile('carrot3',carrot(3));
const pumpk=(face,glow)=>p=>{const base=glow?[196,110,24]:[226,128,30];for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j(dk(base,x%4===0?.78:x%4===1?1.06:.96),10);if(y===0||y===15)c=dk(c,.82);p.set(x,y,c);}
 if(face){const f=glow?[255,224,96]:[70,36,10];for(const[x,y]of[[3,5],[4,5],[4,4],[11,5],[12,5],[11,4],[7,8],[8,8],[3,10],[4,11],[5,11],[6,10],[7,11],[8,11],[9,10],[10,11],[11,11],[12,10],[5,12],[10,12],[4,6],[11,6]])p.set(x,y,f);}};
tile('pumpkin_side',pumpk(0));tile('pumpkin_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);let c=p.j(dk([226,128,30],.9+((Math.atan2(y-7.5,x-7.5)*2.6|0)%2?.1:0)),10);if(d<2)c=[80,120,40];p.set(x,y,c);}});
tile('pumpkin_face',pumpk(1));tile('jack_face',pumpk(1,1),true);
const bush=ripe=>plants(p=>{for(let y=3;y<16;y++)for(let x=1;x<15;x++){const d=Math.hypot((x-7.5)/7,(y-10)/6.5);if(d>1||p.r()<.14)continue;let c=p.j(dk([52,112,44],.8+p.r()*.4),16);p.set(x,y,c);}if(ripe)for(let k=0;k<9;k++){const x=2+p.r()*12|0,y=5+p.r()*9|0;p.set(x,y,[214,40,70]);p.set(x+1,y,[160,22,50]);}});
tile('bush',bush(0));tile('bush_ripe',bush(1));
tile('sapling',plants(p=>{for(let y=9;y<16;y++)p.set(7,y,[110,80,44]);p.set(8,13,[110,80,44]);for(const[x,y]of[[7,5],[6,6],[7,6],[8,6],[5,7],[6,7],[7,7],[8,7],[9,7],[6,8],[7,8],[8,8],[9,9],[10,8],[4,9],[5,8]])p.set(x,y,p.j([70,150,50],26));}));
const hive=(front,full)=>p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j(dk([214,170,84],y%4===3?.7:y%4===0?1.08:.96),10);p.set(x,y,c);}if(front){for(let y=9;y<13;y++)for(let x=5;x<11;x++)p.set(x,y,[50,32,14]);if(full)for(const[x,y]of[[3,3],[11,4],[4,13],[12,13],[7,2],[8,6],[2,8],[13,8]]){p.set(x,y,[255,196,40]);p.set(x,y+1,[236,150,20]);}}};
tile('hive_side',hive(0));tile('hive_front',hive(1,1));tile('hive_empty',hive(1,0));
tile('hive_top',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));p.set(x,y,p.j(d>6.5?[150,112,48]:[206,162,78],10));}});
tile('blue_flower',plants(p=>{for(let y=7;y<16;y++)p.set(7,y,[60,120,40]);p.set(8,11,[70,140,46]);p.set(6,13,[70,140,46]);for(const[x,y]of[[7,3],[6,4],[7,4],[8,4],[6,5],[8,5],[9,6],[9,7],[10,7],[5,7],[5,8]])p.set(x,y,(x+y)%3?[90,120,240]:[150,176,255]);}));
const woolc=col=>p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=p.j(col,12);if((x+y*2)%7===0)c=dk(c,.86);p.set(x,y,c);}};
tile('wool_red',woolc([196,52,48]));tile('wool_yellow',woolc([236,196,60]));tile('wool_blue',woolc([64,96,210]));
tile('mossy_bricks',p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const row=y>>3,off=row?4:0;let c=p.j([122,124,126],12);if(y%8===7||(x+off)%8===7)c=[80,84,84];else if(p.r()<.3&&(x*3+y)%7<4)c=p.j([84,124,58],22);p.set(x,y,c);}for(let i=0;i<6;i++){p.set(3+i,4+(i>>1),[70,72,74]);}});
if(PAINT.length>128)throw new Error('atlas full');
export const TILE=TN;

export const AT=(()=>{const W=512,H=256;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const e=document.createElement('canvas');e.width=W;e.height=H;const ex=e.getContext('2d');ex.fillStyle='#000';ex.fillRect(0,0,W,H);
 const small=document.createElement('canvas');small.width=16*16;small.height=16*8;const sx=small.getContext('2d');
 const R=mulberry(91);const id=x.createImageData(W,H),ed=ex.getImageData(0,0,W,H);
 PAINT.forEach((t,i)=>{const p=P(R);t.fn(p);const col=i%16,row=i>>4;
  for(let py=-8;py<24;py++)for(let qx=-8;qx<24;qx++){const v=p.px[((py+16)%16)*16+((qx+16)%16)];const X=col*32+8+qx,Y=row*32+8+py,o=(Y*W+X)*4;if(!v){id.data[o+3]=0;continue;}
   id.data[o]=v[0];id.data[o+1]=v[1];id.data[o+2]=v[2];id.data[o+3]=255;if(t.glow){const g=(v[0]+v[1]+v[2])/3>150||v[0]>200,k=t.glow===true?1:t.glow;ed.data[o]=g?v[0]*k:0;ed.data[o+1]=g?v[1]*k:0;ed.data[o+2]=g?v[2]*k:0;}}
  for(let py=0;py<16;py++)for(let qx=0;qx<16;qx++){const v=p.px[py*16+qx];if(!v)continue;sx.fillStyle=`rgb(${v[0]},${v[1]},${v[2]})`;sx.fillRect(col*16+qx,row*16+py,1,1);}});
 x.putImageData(id,0,0);ex.putImageData(ed,0,0);
 const mk=cv=>{const t=new THREE.CanvasTexture(cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;return t;};
 return{map:mk(c),em:mk(e),canvas:c,small};})();
export const tileUV=t=>{const col=t%16,row=t>>4;return[(col*32+8)/512,1-(row*32+24)/256,(col*32+24)/512,1-(row*32+8)/256];};

/* ---------------- blocks ---------------- */
// t/s/b = top/side/bottom tile; hard = seconds by hand; need = pickaxe tier; mat = sound family
const T=TN;
const blk=(n,t,s,b,o={})=>({n,t:T[t],s:T[s??t],b:T[b??s??t],hard:.6,mat:'stone',...o});
export const B=[null,
 blk('GRASS','grass_top','grass_side','dirt',{hard:.55,mat:'grass',drop:2}),           //1
 blk('DIRT','dirt',null,null,{hard:.5,mat:'dirt'}),                                     //2
 blk('STONE','stone',null,null,{hard:1.5,need:1,drop:13,mat:'stone',rock:1}),          //3
 blk('SAND','sand',null,null,{hard:.45,mat:'sand',fall:1}),                             //4
 blk('WATER','water',null,null,{liquid:1,mat:'water'}),                                 //5
 blk('OAK LOG','oak_top','oak_side',null,{hard:1.4,mat:'wood',log:1}),                 //6
 blk('OAK LEAVES','oak_leaves',null,null,{hard:.2,trans:1,mat:'leaf',leaf:1}),          //7
 blk('PLANKS','planks',null,null,{hard:1.1,mat:'wood'}),                                //8
 blk('GLASS','glass',null,null,{hard:.35,trans:1,mat:'glass',drop:0}),                  //9
 blk('SNOWY GRASS','snow','snow_side','dirt',{hard:.55,mat:'snow',drop:2}),             //10
 blk('COAL ORE','coal_ore',null,null,{hard:1.7,need:1,drop:101,ore:12,mat:'stone',rock:1}),   //11
 blk('IRON ORE','iron_ore',null,null,{hard:2,need:2,ore:30,mat:'stone',rock:1}),        //12
 blk('COBBLESTONE','cobble',null,null,{hard:1.6,need:1,mat:'stone',rock:1}),           //13
 blk('BRICKS','brick',null,null,{hard:1.8,need:1,mat:'stone',rock:1}),                 //14
 blk('LAMP','lamp',null,null,{hard:.5,glow:15,mat:'glass'}),                            //15
 blk('BEDROCK','bedrock',null,null,{hard:1e9,mat:'stone'}),                             //16
 blk('GOLD ORE','gold_ore',null,null,{hard:2.4,need:3,ore:60,mat:'stone',rock:1}),     //17
 blk('DIAMOND ORE','diamond_ore',null,null,{hard:2.8,need:3,drop:102,ore:160,mat:'stone',rock:1}), //18
 blk('CACTUS','cactus_top','cactus_side',null,{hard:.4,mat:'leaf',cactus:1}),           //19
 blk('LAVA','lava',null,null,{liquid:1,glow:15,mat:'water'}),                           //20
 blk('TORCH','torch',null,null,{hard:.05,torch:1,glow:14,mat:'wood'}),                  //21
 blk('TNT','tnt_top','tnt_side',null,{hard:.2,tnt:1,mat:'grass'}),                      //22
 blk('BIRCH LOG','birch_top','birch_side',null,{hard:1.4,mat:'wood',log:1}),           //23
 blk('BIRCH LEAVES','birch_leaves',null,null,{hard:.2,trans:1,mat:'leaf',leaf:1}),      //24
 blk('SPRUCE LOG','spruce_top','spruce_side',null,{hard:1.4,mat:'wood',log:1}),        //25
 blk('SPRUCE LEAVES','spruce_leaves',null,null,{hard:.2,trans:1,mat:'leaf',leaf:1}),    //26
 blk('SANDSTONE','sandstone_top','sandstone_side',null,{hard:1.1,need:1,mat:'stone',rock:1}), //27
 blk('GRAVEL','gravel',null,null,{hard:.55,mat:'sand',fall:1}),                         //28
 blk('DRY GRASS','dry_top','dry_side','dirt',{hard:.55,mat:'grass',drop:2}),            //29
 blk('ACACIA LOG','acacia_top','acacia_side',null,{hard:1.4,mat:'wood',log:1}),        //30
 blk('ACACIA LEAVES','acacia_leaves',null,null,{hard:.2,trans:1,mat:'leaf',leaf:1}),    //31
 blk('SNOW','snow',null,null,{hard:.3,mat:'snow'}),                                     //32
 blk('ICE','ice',null,null,{hard:.5,mat:'glass'}),                                      //33
 blk('WORKBENCH','bench_top','bench_side','planks',{hard:1.2,mat:'wood',station:1}),   //34
 blk('FURNACE','furnace_top','furnace_side',null,{hard:1.8,need:1,mat:'stone',station:2,front:'furnace_front',glow:8}), //35
 blk('TALL GRASS','tall_grass',null,null,{hard:0,plant:1,mat:'grass',drop:0}),          //36
 blk('RED FLOWER','red_flower',null,null,{hard:0,plant:1,mat:'grass'}),                 //37
 blk('YELLOW FLOWER','yellow_flower',null,null,{hard:0,plant:1,mat:'grass'}),           //38
 blk('DEAD BUSH','dead_bush',null,null,{hard:0,plant:1,mat:'grass',drop:100}),          //39
 blk('GLOWCAP','mushroom',null,null,{hard:0,plant:1,mat:'grass',glow:9}),               //40
 blk('CRYSTAL ORE','crystal_ore',null,null,{hard:2.2,need:3,drop:111,ore:90,glow:7,mat:'glass',rock:1}), //41
 blk('MOSSY COBBLE','mossy_cobble',null,null,{hard:1.6,need:1,mat:'stone',rock:1}),    //42
 blk('WOOL','wool',null,null,{hard:.4,mat:'cloth'}),                                    //43
 blk('BEACON','beacon',null,null,{hard:1,glow:15,mat:'glass',beacon:1}),                //44
 blk('BONE BLOCK','bone_top','bone_side',null,{hard:1.2,need:1,mat:'stone',rock:1}),   //45
 blk('STONE BRICKS','stone_bricks',null,null,{hard:1.6,need:1,mat:'stone',rock:1}),    //46
 blk('BED','bed_top','bed_side','planks',{hard:.4,mat:'cloth',bed:1}),                   //47
 blk('FARMLAND','farmland','dirt','dirt',{hard:.5,mat:'dirt',drop:2}),                   //48
 blk('YOUNG WHEAT','crop0',null,null,{hard:0,plant:1,mat:'grass',drop:157,crop:0}),      //49
 blk('GROWING WHEAT','crop1',null,null,{hard:0,plant:1,mat:'grass',drop:157,crop:1}),    //50
 blk('TALL WHEAT','crop2',null,null,{hard:0,plant:1,mat:'grass',drop:157,crop:2}),       //51
 blk('RIPE WHEAT','crop3',null,null,{hard:0,plant:1,mat:'grass',drop:140,crop:3}),       //52
 blk('CHEST','chest_top','chest_side',null,{hard:1,mat:'wood',chest:1,front:'chest_front'}), //53
 blk('HAY BALE','hay_top','hay_side',null,{hard:.5,mat:'grass'}),                       //54
 blk('BOUNCE PAD','bounce_top','bounce_side','planks',{hard:.6,mat:'cloth',bounce:1}),   //55
 blk('DOOR','door_low',null,null,{hard:.8,mat:'wood',trans:1,model:'door',door:1}),      //56 closed
 blk('OPEN DOOR','door_low',null,null,{hard:.8,mat:'wood',trans:1,model:'door',door:2,pass:1,drop:56}), //57
 blk('LADDER','ladder',null,null,{hard:.3,mat:'wood',trans:1,model:'ladder',pass:1,ladder:1}), //58
 blk('FENCE','planks',null,null,{hard:.8,mat:'wood',trans:1,model:'fence',fence:1}),     //59
 blk('GATE','planks',null,null,{hard:.8,mat:'wood',trans:1,model:'gate',gate:1,fence:1}), //60 closed
 blk('OPEN GATE','planks',null,null,{hard:.8,mat:'wood',trans:1,model:'gate',gate:2,pass:1,drop:60}), //61
 blk('CAMPFIRE','oak_side',null,null,{hard:.6,mat:'wood',trans:1,model:'campfire',glow:13,fire:1}), //62
 blk('BELL','bell',null,null,{hard:1,mat:'glass',trans:1,model:'bell',bell:1}),         //63
 blk('SPAWNER','spawner',null,null,{hard:3,need:2,mat:'stone',trans:1,glow:6,drop:0,spawner:1,rock:1}), //64
 blk('CARROT SPROUTS','carrot0',null,null,{hard:0,plant:1,mat:'grass',drop:161,crop:0}), //65
 blk('YOUNG CARROTS','carrot1',null,null,{hard:0,plant:1,mat:'grass',drop:161,crop:1}),  //66
 blk('LEAFY CARROTS','carrot2',null,null,{hard:0,plant:1,mat:'grass',drop:161,crop:2}),  //67
 blk('RIPE CARROTS','carrot3',null,null,{hard:0,plant:1,mat:'grass',drop:161,crop:3}),   //68
 blk('PUMPKIN','pumpkin_top','pumpkin_side',null,{hard:.6,mat:'wood',front:1}),         //69
 blk('JACK LANTERN','pumpkin_top','pumpkin_side',null,{hard:.6,mat:'wood',glow:14,front:1}), //70
 blk('BERRY BUSH','bush',null,null,{hard:.1,plant:1,mat:'leaf',bush:1}),                //71
 blk('RIPE BERRY BUSH','bush_ripe',null,null,{hard:.1,plant:1,mat:'leaf',bush:2,drop:71}), //72
 blk('SAPLING','sapling',null,null,{hard:0,plant:1,mat:'grass',sapling:1}),             //73
 blk('BEEHIVE','hive_top','hive_side',null,{hard:.8,mat:'wood',hive:2,drop:75}),        //74 full
 blk('EMPTY BEEHIVE','hive_top','hive_side',null,{hard:.8,mat:'wood',hive:1}),          //75
 blk('BLUEBELL','blue_flower',null,null,{hard:0,plant:1,mat:'grass'}),                  //76
 blk('RED WOOL','wool_red',null,null,{hard:.4,mat:'cloth'}),                            //77
 blk('YELLOW WOOL','wool_yellow',null,null,{hard:.4,mat:'cloth'}),                      //78
 blk('BLUE WOOL','wool_blue',null,null,{hard:.4,mat:'cloth'}),                          //79
 blk('MOSSY BRICKS','mossy_bricks',null,null,{hard:1.6,need:1,mat:'stone',rock:1}),    //80
];
B[35].f=T.furnace_front;B[53].f=T.chest_front;B[69].f=T.pumpkin_face;B[70].f=T.jack_face;B[74].f=T.hive_front;B[75].f=T.hive_empty;
export const NB=B.length;
// fast lookup tables
export const OPQ=new Uint8Array(256),SOL=new Uint8Array(256),LIQ=new Uint8Array(256),EMIT=new Uint8Array(256),TRN=new Uint8Array(256),PLANT=new Uint8Array(256),MODEL=new Uint8Array(256);
for(let i=1;i<NB;i++){const b=B[i];LIQ[i]=b.liquid?1:0;PLANT[i]=b.plant||b.torch?1:0;TRN[i]=b.trans?1:0;MODEL[i]=b.model?1:0;OPQ[i]=!b.liquid&&!b.trans&&!PLANT[i]?1:0;SOL[i]=!b.liquid&&!PLANT[i]&&!b.pass?1:0;EMIT[i]=b.glow||0;}
// things drawn as a flat sprite when held, dropped or shown in a slot
export const flat=id=>id>=100||!!PLANT[id]||!!B[id]?.model;
export const LOGS=[6,23,25,30];

/* ---------------- items ---------------- */
export const ITEMS={
 100:{n:'STICK'},101:{n:'COAL',fuel:1},102:{n:'DIAMOND'},103:{n:'RAW MUTTON',food:3},104:{n:'RAW PORK',food:3},105:{n:'ROAST MUTTON',food:8},106:{n:'ROAST PORK',food:8},
 107:{n:'APPLE',food:4},108:{n:'RAW CHICKEN',food:2},109:{n:'IRON INGOT'},110:{n:'GOLD INGOT'},111:{n:'CRYSTAL SHARD'},112:{n:'BONE'},113:{n:'SILK'},114:{n:'ROAST CHICKEN',food:6},
 120:{n:'WOOD PICKAXE',pick:1,c:'#b48a52'},121:{n:'STONE PICKAXE',pick:2,c:'#8c8c92'},122:{n:'IRON PICKAXE',pick:3,c:'#e8e2dc'},123:{n:'DIAMOND PICKAXE',pick:4,c:'#5ee8e4'},
 130:{n:'WOOD SWORD',sword:4,c:'#b48a52'},131:{n:'STONE SWORD',sword:5,c:'#8c8c92'},132:{n:'IRON SWORD',sword:6.5,c:'#e8e2dc'},133:{n:'DIAMOND SWORD',sword:8,c:'#5ee8e4'},
 150:{n:'IRON ARMOR',armor:.35,c:'#d8d4d0'},151:{n:'DIAMOND ARMOR',armor:.6,c:'#5ee8e4'},152:{n:'LEATHER TUNIC',armor:.2,c:'#9a643a'},
 140:{n:'WHEAT',use:1},141:{n:'RAW BEEF',food:3},142:{n:'STEAK',food:8},143:{n:'LEATHER'},144:{n:'RAW RABBIT',food:3},145:{n:'ROAST RABBIT',food:6},146:{n:'RAW FISH',food:2},147:{n:'COOKED FISH',food:6},
 148:{n:'SHEARS',use:1,keep:1},149:{n:'BUCKET',use:1,keep:1},153:{n:'MILK BUCKET',food:6,back:149},157:{n:'WHEAT SEEDS',use:1},158:{n:'FISHING ROD',use:1,keep:1},135:{n:'WOOD HOE',use:1,keep:1,c:'#b48a52'},154:{n:'BREAD',food:5},155:{n:'GLOOP BALL'},156:{n:'BONE MEAL',use:1},
 160:{n:'COIN'},161:{n:'CARROT',food:3,use:1},162:{n:'BERRIES',food:2},163:{n:'HONEYCOMB',food:5},164:{n:'EGG'},165:{n:'FRIED EGG',food:5},166:{n:'PUMPKIN PIE',food:10},167:{n:'RAW VENISON',food:3},168:{n:'ROAST VENISON',food:8},
 169:{n:'SADDLE',use:1},170:{n:'BOAT',use:1},171:{n:'SUMMONING IDOL',use:1},172:{n:'DREAD CROWN',armor:.7,c:'#8a5ad0'},173:{n:'WARDEN HEART'}};
export const nameOf=id=>id>=100?(ITEMS[id]?.n||'?'):(B[id]?.n||'?');
export const isTool=id=>!!(ITEMS[id]&&(ITEMS[id].pick||ITEMS[id].sword||ITEMS[id].armor||ITEMS[id].keep));

/* ---------------- recipes ---------------- */
// in: [[id|'LOG'|'FUEL', n]], st: 0 anywhere, 1 workbench nearby, 2 furnace nearby
const r=(out,n,inp,st=0,tip='')=>({out,n,in:inp,st,tip});
export const RECIPES=[
 r(8,4,[['LOG',1]],0,'Any log'),r(100,4,[[8,2]]),r(34,1,[[8,4]],0,'Place it to unlock tools'),r(21,4,[[100,1],[101,1]]),
 r(120,1,[[8,3],[100,2]],1),r(130,1,[[8,2],[100,1]],1),r(121,1,[[13,3],[100,2]],1),r(131,1,[[13,2],[100,1]],1),r(35,1,[[13,8]],1,'Place it to smelt'),
 r(109,1,[[12,1],['FUEL',1]],2),r(110,1,[[17,1],['FUEL',1]],2),r(9,2,[[4,2],['FUEL',1]],2),r(105,1,[[103,1],['FUEL',1]],2),r(106,1,[[104,1],['FUEL',1]],2),r(114,1,[[108,1],['FUEL',1]],2),r(14,4,[[13,4],['FUEL',1]],2),
 r(122,1,[[109,3],[100,2]],1),r(132,1,[[109,2],[100,1]],1),r(150,1,[[109,5]],1,'Blocks 35% damage'),
 r(123,1,[[102,3],[100,2]],1),r(133,1,[[102,2],[100,1]],1),r(151,1,[[102,4]],1,'Blocks 60% damage'),
 r(22,1,[[4,4],[101,2]],1),r(15,2,[[111,1],[9,1]],1),r(46,4,[[13,4]],1),r(43,1,[[113,4]]),r(45,1,[[112,3]]),
 r(154,1,[[140,3]],1,'Food from wild wheat'),r(142,1,[[141,1],['FUEL',1]],2),r(145,1,[[144,1],['FUEL',1]],2),r(147,1,[[146,1],['FUEL',1]],2),
 r(148,1,[[109,2]],1,'Right click a sheep for wool'),r(149,1,[[109,3]],1,'Right click a cow for milk'),r(152,1,[[143,5]],1,'Blocks 20% damage'),r(47,1,[[43,3],[8,3]],1,'Sleep through the night · sets your respawn'),
r(135,1,[[8,2],[100,2]],1,'Right click grass to till farmland'),r(53,1,[[8,8]],1,'Stores your things'),r(54,1,[[140,9]],0),r(140,9,[[54,1]]),
 r(158,1,[[100,3],[113,2]],1,'Right click water to fish'),r(55,1,[[155,4],[8,1]],1,'Jump on it'),
 r(156,3,[[112,1]],0,'Right click a sapling-free patch of grass to grow flowers'),
 r(56,1,[[8,4]],1,'Right click to open and close'),r(58,4,[[100,6]],1,'Climb with W, slide down by letting go'),r(59,4,[[8,2],[100,2]],1,'Too tall to jump: pens animals in'),r(60,1,[[8,2],[100,4]],1,'A fence you can open'),
 r(62,1,[['LOG',2],[100,3],[101,1]],0,'Right click with raw food to cook · light and warmth'),r(170,1,[[8,5]],1,'Right click water to launch, right click the boat to board'),r(169,1,[[143,4],[109,1]],1,'Right click a tamed horse'),
 r(70,1,[[69,1],[21,1]],0,'A lantern that never burns out'),r(166,1,[[69,1],[140,2],[164,1]],1,'A feast'),r(165,1,[[164,1],['FUEL',1]],2),r(168,1,[[167,1],['FUEL',1]],2),
 r(77,1,[[43,1],[37,1]],0,'Wool dyed with a red flower'),r(78,1,[[43,1],[38,1]],0,'Wool dyed with a yellow flower'),r(79,1,[[43,1],[76,1]],0,'Wool dyed with a bluebell'),
 r(80,2,[[46,2],[36,1]],0),r(63,1,[[110,3],[100,1]],1,'Hang it and ring it: villagers come running'),
 r(171,1,[[112,6],[111,2],[110,2]],1,'Use it at night to call the DREAD WARDEN'),
 r(44,1,[[102,2],[110,3],[9,4],[111,2]],1,'Place under open sky to win'),
];
export const GROUP={LOG:LOGS,FUEL:[101,8]};
export const CREATIVE=[1,2,3,13,8,6,9,14,46,15,21,22,4,27,23,25,30,7,43,33,32,45,42,35,34,17,18,41,44,37,38,76,36,47,48,53,54,55,56,58,59,60,62,63,69,70,71,73,74,77,78,79,80,64];

/* ---------------- icons ---------------- */
const icons={};
function sprite(id){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');const px=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h);};
 const stick=(o=0)=>{for(let i=0;i<10;i++)px(2+i+o,13-i-o,2,2,i%2?'#8a6236':'#6a4a26');};
 const it=ITEMS[id];
 if(id===100)stick();
 else if(id===101){px(4,5,8,7,'#1c1c1e');px(5,4,6,9,'#26262a');px(6,6,2,2,'#5a5a62');px(9,8,2,2,'#3a3a40');}
 else if(id===102){px(7,2,2,1,'#e8ffff');px(5,3,6,2,'#9ff');px(3,5,10,2,'#5ee8e4');px(4,7,8,2,'#3cc6c4');px(6,9,4,2,'#2aa');px(7,11,2,2,'#188');px(6,4,2,2,'#fff');}
 else if(id===103||id===104||id===108){const m=id===103?'#d86a6a':id===104?'#f09a9a':'#f0c8b0';px(3,5,10,7,m);px(4,6,5,4,'#fff3');px(11,9,3,2,'#f2e8d8');px(3,11,9,1,'#0002');}
 else if(id===105||id===106||id===114){const m=id===105?'#8a4a2a':id===106?'#b0703c':'#c08a50';px(3,5,10,7,m);px(4,6,5,3,'#fff2');px(11,9,3,2,'#f2e8d8');px(3,11,9,1,'#0003');}
 else if(id===107){px(5,5,7,8,'#d0282a');px(4,7,9,5,'#d0282a');px(6,6,2,2,'#ff8a80');px(8,2,1,4,'#6a4a26');px(9,3,3,2,'#4caa3c');}
 else if(id===109||id===110){const a=id===109?'#e8e2dc':'#ffd34a',b=id===109?'#a8a29c':'#c8901a';px(2,8,12,5,b);px(3,6,10,4,a);px(4,6,4,1,'#fff');}
 else if(id===111){px(7,1,2,13,'#d090ff');px(5,4,2,9,'#a050e0');px(9,5,2,8,'#b868f0');px(7,1,1,6,'#fff');}
 else if(id===112){px(3,11,3,3,'#e8e4d0');px(10,2,3,3,'#e8e4d0');for(let i=0;i<7;i++)px(5+i,11-i,2,2,'#f2eee0');}
 else if(id===113){for(let i=0;i<5;i++)px(3+i*2,3+i*2,3,1,'#f2f2f2');px(4,10,8,1,'#ddd');px(8,4,1,8,'#eee');}
 else if(id===140){for(let i=0;i<4;i++){px(4+i*2,6+i,1,9-i,'#c8a040');px(3+i*2,2+i,3,5,i%2?'#e8c860':'#d8b048');}px(2,13,10,1,'#8a6a2a');}
 else if(id===141||id===144||id===146){const m=id===141?'#c8403a':id===144?'#e0a0a0':'#7ab8c8';if(id===146){px(3,6,9,5,m);px(11,5,3,7,'#5a98a8');px(4,7,2,1,'#fff');px(4,8,1,1,'#123');}else{px(3,5,10,7,m);px(4,6,5,4,'#fff3');px(3,11,9,1,'#0002');if(id===141){px(5,7,4,2,'#f0e0d0');}}}
 else if(id===142||id===145||id===147){const m=id===142?'#7a3a22':id===145?'#a8683a':'#c89a5a';if(id===147){px(3,6,9,5,m);px(11,5,3,7,'#a87a3a');px(4,7,2,1,'#fff5');}else{px(3,5,10,7,m);px(4,6,5,3,'#fff2');px(5,8,6,1,'#4a1a0a');px(3,11,9,1,'#0003');}}
 else if(id===143){px(3,3,10,10,'#9a643a');px(2,5,12,6,'#9a643a');px(4,4,4,2,'#c08a5a');px(3,12,10,1,'#6a4222');}
 else if(id===148){px(3,9,4,4,'#c83a2a');px(9,9,4,4,'#c83a2a');px(4,10,2,2,'#0000');px(6,3,2,8,'#d8d4d0');px(8,3,2,8,'#b8b4b0');px(6,2,1,2,'#fff');}
 else if(id===149||id===153){px(3,4,10,2,'#8a8a90');px(4,6,8,8,'#c8c8cc');px(4,6,2,8,'#e8e8ec');px(5,13,6,1,'#7a7a80');px(4,5,8,1,id===153?'#f8f8f2':'#4a4a50');}
 else if(id===154){px(2,7,12,6,'#c88a3a');px(3,6,10,2,'#d8a050');px(4,7,2,1,'#f0c878');px(8,7,2,1,'#f0c878');px(2,12,12,1,'#8a5a20');}
 else if(id===155){px(4,4,8,8,'#58c84a');px(3,6,10,4,'#58c84a');px(5,5,3,2,'#b8ff9a');px(4,11,8,1,'#2a6a24');}
 else if(id===157){for(const[a,b]of[[4,5],[8,4],[11,7],[6,9],[9,11],[4,11],[12,11]]){px(a,b,2,2,'#c8a858');px(a,b,1,1,'#f0d890');}}
 else if(id===158){for(let i=0;i<11;i++)px(2+i,13-i,2,2,i%2?'#8a6236':'#6a4a26');px(13,2,1,11,'#e8e8e8');px(12,12,3,2,'#c83a2a');px(12,13,3,1,'#fff');}
 else if(id===135){for(let i=0;i<10;i++)px(2+i,13-i,2,2,i%2?'#8a6236':'#6a4a26');px(8,2,6,2,'#b48a52');px(8,4,2,2,'#b48a52');}
 else if(id===156){px(4,6,8,7,'#f2eee0');px(5,5,6,2,'#ffffff');px(6,8,1,1,'#c8c4b0');px(9,10,1,1,'#c8c4b0');px(4,12,8,1,'#c8c4b0');}
 else if(id===160){px(4,3,8,10,'#f2c53a');px(3,5,10,6,'#f2c53a');px(5,4,5,2,'#fff2a0');px(6,6,4,4,'#c8901a');px(7,7,2,2,'#f2c53a');px(4,12,8,1,'#a8701a');}
 else if(id===161){for(let i=0;i<8;i++)px(3+i,12-i,3,2,i%3?'#f28a22':'#d86a12');px(10,2,2,3,'#4caa3c');px(12,3,2,2,'#5cc04a');px(9,4,2,1,'#3a8a2c');}
 else if(id===162){px(4,7,4,4,'#d62846');px(8,8,4,4,'#b8203a');px(6,4,4,4,'#e8405a');px(5,8,1,1,'#ff9ab0');px(7,5,1,1,'#ff9ab0');px(8,2,1,3,'#3a8a2c');px(9,2,3,1,'#4caa3c');}
 else if(id===163){px(3,4,10,9,'#f2b020');for(let j=0;j<3;j++)for(let i=0;i<3;i++)px(4+i*3+(j%2),5+j*3,2,2,'#c87a10');px(3,4,10,1,'#ffe080');px(11,11,3,3,'#ffd040');}
 else if(id===164||id===165){if(id===164){px(5,3,6,10,'#f2ead8');px(4,6,8,6,'#f2ead8');px(6,4,2,3,'#fff');px(5,12,6,1,'#c8bca0');}else{px(2,5,12,8,'#f8f8f2');px(4,4,8,10,'#f8f8f2');px(6,7,4,4,'#f2b020');px(7,8,1,1,'#ffe080');}}
 else if(id===166){px(2,8,12,5,'#c88a3a');px(3,6,10,3,'#e87a22');px(4,6,4,1,'#ffb060');px(2,12,12,1,'#8a5a20');px(7,4,2,2,'#f8f8f2');}
 else if(id===167||id===168){const m=id===167?'#a83a3a':'#6a3420';px(3,5,10,7,m);px(4,6,5,3,'#fff2');px(11,8,3,2,'#f2e8d8');px(3,11,9,1,'#0003');px(6,8,3,1,id===167?'#e8b0a0':'#3a1408');}
 else if(id===169){px(3,5,10,5,'#9a5a2a');px(2,7,12,3,'#7a421c');px(4,4,6,2,'#b8743a');px(4,10,2,4,'#5a3014');px(3,13,4,2,'#c8c8cc');px(11,6,2,2,'#d8b040');}
 else if(id===170){px(1,7,14,4,'#9a6a36');px(2,11,12,2,'#7a4e24');px(1,6,2,1,'#b48a52');px(13,6,2,1,'#b48a52');px(3,8,10,2,'#5a3a1c');px(4,13,8,1,'#5a3a1c');}
 else if(id===171){px(5,2,6,5,'#d8d4c4');px(6,4,1,2,'#7a2ad0');px(9,4,1,2,'#7a2ad0');px(4,1,2,2,'#e8e4d0');px(10,1,2,2,'#e8e4d0');px(6,7,4,6,'#8a8478');px(4,8,8,2,'#a8a294');px(5,13,6,2,'#5a564e');px(7,9,2,2,'#d090ff');}
 else if(id===172){px(2,6,12,6,'#6a3ab0');px(2,3,2,4,'#8a5ad0');px(7,2,2,5,'#8a5ad0');px(12,3,2,4,'#8a5ad0');px(3,7,10,1,'#b890f0');px(7,8,2,2,'#5ee8e4');px(4,9,1,1,'#f2c53a');px(11,9,1,1,'#f2c53a');px(2,11,12,1,'#3a1a70');}
 else if(id===173){px(4,4,4,4,'#b83ad0');px(8,4,4,4,'#b83ad0');px(3,6,10,4,'#9a2ab8');px(5,10,6,2,'#7a1a98');px(7,12,2,2,'#5a0a78');px(5,5,2,2,'#f0b0ff');}
 else if(id===59||id===60||id===61){px(3,2,2,13,'#8a6236');px(11,2,2,13,'#8a6236');px(1,5,14,2,'#b48a52');px(1,10,14,2,'#a47a46');if(id!==59){px(6,4,4,9,'#c89a5a');px(7,7,2,2,'#4a4a50');}}
 else if(id===62){px(2,12,12,2,'#6a4a26');px(4,10,8,2,'#8a6236');px(6,4,4,6,'#ff9a2a');px(5,7,6,3,'#ff7a1a');px(7,6,2,4,'#ffe080');px(7,2,2,2,'#ffb040');}
 else if(id===63){px(7,1,2,2,'#8a6a2a');px(5,3,6,7,'#f2c53a');px(4,8,8,3,'#e2b53a');px(3,11,10,2,'#c8901a');px(6,4,2,5,'#fff2a0');px(7,13,2,2,'#8a6a2a');}
 else if(it?.pick){stick();px(2,2,11,2,it.c);px(1,3,3,3,it.c);px(11,3,3,3,it.c);px(13,5,2,3,it.c);px(1,5,2,3,it.c);px(3,2,8,1,'#fff6');}
 else if(it?.sword){for(let i=0;i<8;i++){px(5+i,9-i,2,2,it.c);}px(12,2,2,1,'#fff8');for(let i=0;i<6;i++)px(7+i,7-i,1,1,'#fff6');px(2,9,6,2,'#4a4a50');px(4,7,2,6,'#4a4a50');px(1,12,3,3,'#6a4a26');}
 else if(it?.armor){if(id===152){px(2,2,4,3,'#7a4a28');px(10,2,4,3,'#7a4a28');}px(2,2,4,3,it.c);px(10,2,4,3,it.c);px(3,4,10,10,it.c);px(6,2,4,2,'#0000');px(6,4,4,1,'#0004');px(4,5,2,7,'#fff5');px(3,13,10,1,'#0003');}
 else if(id<100){const t=B[id];const tt=t.s;const col=tt%16,row=tt>>4;x.drawImage(AT.small,col*16,row*16,16,16,0,0,16,16);}
 return c;}
export function icon(id){if(icons[id])return icons[id];const S=32;const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const b=B[id];if(id<100&&b&&!b.plant&&!b.torch&&!b.model&&id!==5&&id!==20){const face=(tt,a,bb,cc,d,e,f,shade)=>{const col=tt%16,row=tt>>4;x.setTransform(a,bb,cc,d,e,f);x.drawImage(AT.small,col*16,row*16,16,16,0,0,16,16);if(shade){x.fillStyle=`rgba(0,0,0,${shade})`;x.fillRect(0,0,16,16);}};
  face(b.t,14/16,-7/16,14/16,7/16,2,9,0);face(b.s,14/16,7/16,0,16/16,2,9,.22);face(b.f??b.s,14/16,-7/16,0,16/16,16,16,.4);x.setTransform(1,0,0,1,0,0);}
 else{x.drawImage(sprite(id),0,0,16,16,0,0,S,S);}
 icons[id]=c;return c;}
export function spriteOf(id){return sprite(id);}

/* ---------------- pixel-extruded item geometry ---------------- */
const exCache={};
export function extruded(id){if(exCache[id])return exCache[id];const c=sprite(id),d=c.getContext('2d').getImageData(0,0,16,16).data;const P=[],N=[],C=[],I=[];const s=1/16,th=s;
 const A=(x,y)=>x>=0&&y>=0&&x<16&&y<16&&d[(y*16+x)*4+3]>100;const lin=v=>Math.pow(v/255,2.2);
 const quad=(v,n,col)=>{const b=P.length/3;for(const q of v)P.push(...q);for(let i=0;i<4;i++){N.push(...n);C.push(...col);}I.push(b,b+1,b+2,b,b+2,b+3);};
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(!A(x,y))continue;const o=(y*16+x)*4,col=[lin(d[o]),lin(d[o+1]),lin(d[o+2])];const X=(x-8)*s,Y=(8-y)*s,z0=-th/2,z1=th/2;const dc=col.map(v=>v*.7);
  quad([[X,Y-s,z1],[X+s,Y-s,z1],[X+s,Y,z1],[X,Y,z1]],[0,0,1],col);quad([[X+s,Y-s,z0],[X,Y-s,z0],[X,Y,z0],[X+s,Y,z0]],[0,0,-1],col);
  if(!A(x-1,y))quad([[X,Y-s,z0],[X,Y-s,z1],[X,Y,z1],[X,Y,z0]],[-1,0,0],dc);if(!A(x+1,y))quad([[X+s,Y-s,z1],[X+s,Y-s,z0],[X+s,Y,z0],[X+s,Y,z1]],[1,0,0],dc);
  if(!A(x,y-1))quad([[X,Y,z1],[X+s,Y,z1],[X+s,Y,z0],[X,Y,z0]],[0,1,0],dc);if(!A(x,y+1))quad([[X,Y-s,z0],[X+s,Y-s,z0],[X+s,Y-s,z1],[X,Y-s,z1]],[0,-1,0],dc);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();exCache[id]=g;return g;}
// a textured unit cube for a block id (held block, dropped block, primed TNT)
const cubeCache={};
export function blockCube(id,size=1){const k=id+'_'+size;if(cubeCache[k])return cubeCache[k];const b=B[id];const g=new THREE.BoxGeometry(size,size,size);const uv=g.attributes.uv;
 // box face order: +x,-x,+y,-y,+z,-z
 const ft=[b.s,b.s,b.t,b.b,b.f??b.s,b.s];for(let f=0;f<6;f++){const[u0,v0,u1,v1]=tileUV(ft[f]);for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,u0+(u1-u0)*uv.getX(i),v0+(v1-v0)*uv.getY(i));}}cubeCache[k]=g;return g;}
// crack overlay stages
export const CRACK=(()=>{const c=document.createElement('canvas');c.width=16*8;c.height=16;const x=c.getContext('2d');const R=mulberry(5);const lines=[];for(let i=0;i<14;i++){let px=4+R()*8,py=4+R()*8;const seg=[];for(let k=0;k<5;k++){seg.push([px|0,py|0]);px+=(R()-.5)*5;py+=(R()-.5)*5;}lines.push(seg);}
 for(let s=0;s<8;s++){const n=Math.ceil((s+1)/8*lines.length);x.fillStyle='rgba(0,0,0,.75)';for(let l=0;l<n;l++){const seg=lines[l];for(let k=0;k<seg.length-1;k++){const[a,b]=seg[k],[cx,cy]=seg[k+1];const steps=Math.max(Math.abs(cx-a),Math.abs(cy-b))||1;for(let i=0;i<=steps;i++){const X=Math.round(a+(cx-a)*i/steps),Y=Math.round(b+(cy-b)*i/steps);if(X>=0&&Y>=0&&X<16&&Y<16)x.fillRect(s*16+X,Y,1,1);}}}}
 const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.repeat.set(1/8,1);return t;})();
// pixel HUD glyphs (hearts, food, armor)
export function glyph(kind,state){const c=document.createElement('canvas');c.width=c.height=9;const x=c.getContext('2d');const px=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h);};
 if(kind==='heart'){const full=state==='full',half=state==='half';const mask=['.##...##.','#########','#########','#########','.#######.','..#####..','...###...','....#....'];
  mask.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='#')return;const filled=full||(half&&i<5);px(i,j,1,1,filled?(j<2&&i%7<3?'#ff8a8a':'#e8262c'):'#3a1414');}));px(0,0,0,0,'#000');}
 else if(kind==='food'){const mask=['.....##..','....####.','...######','..#######','.######..','.#####...','##.......','#........'];mask.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='#')return;const filled=state==='full'||(state==='half'&&i>3);px(i,j,1,1,filled?(i<2&&j>5?'#f2e8d8':'#c87a3c'):'#2c1c10');}));}
 else{const mask=['##.###.##','#########','#########','.#######.','.#######.','.#######.','..#####..','...###...'];mask.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='#')return;px(i,j,1,1,state==='full'?(i<3?'#ffffff':'#c8d0dc'):'#1c2028');}));}
 return c.toDataURL();}
