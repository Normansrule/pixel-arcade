/* Opens a Crate Workshop room (workshop/) in the arcade: the workshop stores the room in sessionStorage
   'pxd_workshop_play' = {id, code, name, by, rooms:[[rows]]} and goes to index.html#wsroom-<id>.
   The room runs as Crate Pusher with this.custom set, under its own id so each room keeps its own best score. */
(function(){
'use strict';
const A=window.A;if(!A||!A.games)return;
function room(){try{const d=JSON.parse(sessionStorage.getItem('pxd_workshop_play'));
 if(!d||!Array.isArray(d.rooms)||!d.rooms.length||!d.rooms.every(r=>Array.isArray(r)&&r.length>=3&&r.length<=31&&r.every(s=>typeof s==='string'&&s.length<=31&&/^[ #.$*@+]*$/.test(s))))return null;
 return d;}catch(e){return null;}}
function go(){const m=(location.hash||'').match(/^#wsroom-([a-z0-9]{1,12})$/);if(!m)return;const d=room(),base=A.games.find(g=>g.id==='crates');if(!d||!base||String(d.id)!==m[1])return;
 const name=String(d.name||'WORKSHOP ROOM').toUpperCase().replace(/[^A-Z0-9 '!?.&-]/g,'').slice(0,24)||'WORKSHOP ROOM',by=String(d.by||'').toUpperCase().replace(/[^A-Z0-9 '!?.&-]/g,'').slice(0,16);
 const g=Object.assign({},base,{id:'wsroom-'+m[1],base:'crateworkshop',name,how:(by?'A CRATE WORKSHOP ROOM BY '+by+'. ':'A CRATE WORKSHOP ROOM. ')+'PUSH EVERY CRATE ONTO A YELLOW BAY. A UNDOES, B RESETS.',custom:{rooms:d.rooms,name,by,id:m[1]}});
 A.open(g);}
go();addEventListener('hashchange',go);
})();
