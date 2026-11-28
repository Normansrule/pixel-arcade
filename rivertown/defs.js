// RIVERTOWN — what can be built: zones, services, utilities, parks and landmarks, with costs and effects.
export const EMPTY=0,ROAD=1,RES=2,COM=3,IND=4,BLD=5;
export const ZONES={2:{k:'r',name:'Homes',col:'#7ed6a0'},3:{k:'c',name:'Shops',col:'#7cc4f0'},4:{k:'i',name:'Industry',col:'#f2c35a'}};
// residents / jobs per building level (index = level 0..5)
export const POP_R=[0,5,12,26,48,85],JOB_C=[0,4,9,18,32,55],JOB_I=[0,7,14,24,38,56];
export const COST={road:10,bridge:60,zone:5,doze:5,tree:1,fire:250};
// cov: which coverage field the building feeds; power/water: capacity; unlock: population needed
export const SERV={
 wind:    {name:'Wind Turbine',cat:'util',cost:500, up:8,  size:1,power:45,  blurb:'Clean power for ~20 homes'},
 coal:    {name:'Power Plant', cat:'util',cost:3000,up:80, size:2,power:520, poll:2.2,blurb:'Lots of power, lots of smog'},
 solar:   {name:'Solar Farm',  cat:'util',cost:2400,up:25, size:2,power:240, unlock:1200,blurb:'Quiet, clean power'},
 water:   {name:'Water Tower', cat:'util',cost:700, up:15, size:1,water:300,  blurb:'Water lets towns grow past level 2'},
 pump:    {name:'Water Works', cat:'util',cost:2600,up:45, size:2,water:1500, unlock:1500,blurb:'Water for a big city'},
 school:  {name:'School',      cat:'serv',cost:1400,up:70, size:2,radius:9, cov:'edu',   blurb:'Education: smarter, richer districts'},
 clinic:  {name:'Hospital',    cat:'serv',cost:2200,up:110,size:2,radius:10,cov:'health',blurb:'Health: happier citizens'},
 police:  {name:'Police',      cat:'serv',cost:1100,up:60, size:2,radius:9, cov:'police',blurb:'Cuts crime, lifts land value'},
 fire:    {name:'Fire Station',cat:'serv',cost:1100,up:60, size:2,radius:9, cov:'fire',  blurb:'Puts out fires in range'},
 park:    {name:'Park',        cat:'park',cost:120, up:3,  size:1,radius:4, cov:'park',  blurb:'Trees and benches, +land value'},
 plaza:   {name:'Fountain',    cat:'park',cost:300, up:5,  size:1,radius:4, cov:'park',  blurb:'Paved square, shops love it'},
 bigpark: {name:'Grand Park',  cat:'park',cost:900, up:14, size:2,radius:7, cov:'park',  unlock:500,blurb:'Big green lung, +happiness'},
 wheel:   {name:'Ferris Wheel',cat:'lm',  cost:4000,up:50, size:2,radius:10,cov:'park',  unlock:600, lm:1,happy:4,tour:250,blurb:'Landmark: tourists and joy'},
 stadium: {name:'Stadium',     cat:'lm',  cost:7500,up:100,size:3,radius:11,cov:'park',  unlock:1500,lm:1,happy:5,tour:450,blurb:'Landmark: match days fill shops'},
 uni:     {name:'University',  cat:'lm',  cost:9000,up:140,size:3,radius:16,cov:'edu',   unlock:2800,lm:1,happy:3,tour:300,blurb:'Landmark: education city-wide'},
 tower:   {name:'Sky Tower',   cat:'lm',  cost:14000,up:120,size:2,radius:13,cov:'park', unlock:4500,lm:1,happy:6,tour:700,blurb:'Landmark: the skyline icon'},
};
export const LM_IDS=Object.keys(SERV).filter(k=>SERV[k].lm);
export const COVS=['edu','health','police','fire','park'];
