/* PIXEL ARCADE engine · Profile and scores: localStorage profile, tokens, high scores, GitHub-issue leaderboard. */
(function(){
'use strict';
const A=window.A,E=A._e,{W,H,K}=A;
E.getHS=getHS;E.setHS=setHS;E.getLast=getLast;E.setLast=setLast;
/* ---------- profile (GitHub username, local), tokens, leaderboard via GitHub issues ---------- */
const REPO='Normansrule/pixel-arcade';
A.profile=(()=>{const z={user:'',tokens:0,played:0,wins:0};let p=null;try{p=JSON.parse(localStorage.getItem('pxd_profile'));}catch(e){}if(!p||typeof p!=='object')return z;// stored data is checked too: a damaged or edited profile must not break the hub
 const n=v=>Number.isFinite(v)&&v>=0?Math.floor(v):0;return{user:typeof p.user==='string'?p.user.replace(/[^A-Za-z0-9-]/g,'').slice(0,39):'',tokens:n(p.tokens),played:n(p.played),wins:n(p.wins)};})();
A.saveProfile=()=>{try{localStorage.setItem('pxd_profile',JSON.stringify(A.profile));}catch(e){}A.renderProfile&&A.renderProfile();};
A.setUser=u=>{A.profile.user=String(u||'').trim().replace(/^@/,'').replace(/[^A-Za-z0-9-]/g,'').slice(0,39);A.saveProfile();};// GitHub usernames: letters, digits, dashes
const hsKey=()=>'pxd_hs_'+(A.profile.user?A.profile.user.toLowerCase()+'_':'')+E.cur.id;
A.award=g=>{const p=A.profile;p.played++;let t=5;const win=/WIN|CLEAR|COMPLETE|VICTORY|1ST|SOLVED|PERFECT|CHECKOUT|ACE|DEFENDED|ALIGNED|GALLERY|FLOODED|SUMMIT|FLOW|HOME|CHAMP|ROYAL/.test(g.over)||(/PLAYER 1 WINS/.test(g.over)&&A.cpu);if(win){p.wins++;t+=A.cpu?[10,20,35][A.lvl]:15;}if(!E.cur.vs&&g.score>0)t+=Math.min(20,Math.floor(Math.log2(g.score+1)));p.tokens+=t;g.tok=t;A.saveProfile();};
A.level=()=>Math.floor(Math.sqrt(A.profile.tokens/40))+1;
A.submitScore=(g)=>{const u=A.profile.user;const title=`[score] ${E.cur.id} ${g.score}`;const body=`Game: ${E.cur.name}\nScore: ${g.score}\nMode: ${E.cur.vs?(A.cpu?'vs CPU '+['easy','normal','hard'][A.lvl]:'2 players'):'solo'}\nResult: ${g.over}\n\nPosted from Pixel Arcade${u?' as @'+u:''}. Do not edit the title.`;window.open('https://github.com/'+REPO+'/issues/new?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body),'_blank');};
A.leaderboard=async id=>{const r=await fetch('https://api.github.com/search/issues?q='+encodeURIComponent('repo:'+REPO+' in:title "[score] '+id+' "')+'&per_page=50');if(!r.ok)throw new Error('GitHub API '+r.status);const j=await r.json();const rows=[];for(const it of j.items||[]){const m=/^\[score\]\s+(\S+)\s+(-?\d+)/.exec(it.title);if(!m||m[1]!==id)continue;const u=it.user||{};if(!/^[A-Za-z0-9-]{1,39}$/.test(u.login||'')||!/^https:\/\/github\.com\//.test(it.html_url||'')||!Number.isFinite(+m[2]))continue;rows.push({user:u.login,avatar:/^https:\/\/avatars\.githubusercontent\.com\//.test(u.avatar_url||'')?u.avatar_url:'',score:+m[2],url:it.html_url,date:String(it.created_at||'').slice(0,10)});}const low=!!E.cur&&E.cur.low;rows.sort((a,b)=>low?a.score-b.score:b.score-a.score);const seen=new Set();return rows.filter(r=>!seen.has(r.user)&&seen.add(r.user)).slice(0,10);};
function getHS(){try{const v=localStorage.getItem(hsKey());return v===null?null:+v;}catch(e){return null;}}
function setHS(v){try{localStorage.setItem(hsKey(),v);}catch(e){}}
// the previous round's score, shown on the results card next to the best
function getLast(){try{const v=localStorage.getItem(hsKey().replace('pxd_hs_','pxd_last_'));return v===null||!isFinite(+v)?null:+v;}catch(e){return null;}}
function setLast(v){try{localStorage.setItem(hsKey().replace('pxd_hs_','pxd_last_'),v);}catch(e){}}
})();
