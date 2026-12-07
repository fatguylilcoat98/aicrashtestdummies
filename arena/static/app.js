'use strict';
const $app = document.getElementById('app');
const AV = {
  dummy:{n:'The Dummy',c:'#FFD400',d:'Yellow/black house champion.'},
  byte:{n:'Byte',c:'#9DB4D3',d:'Silver and blue.'},
  rusty:{n:'Rusty',c:'#FF7849',d:'Orange scrap-built.'},
  'wrecking-ball':{n:'Wrecking Ball',c:'#7F8A9A',d:'Heavy armor.'},
  glitch:{n:'Professor Glitch',c:'#35D07F',d:'Eccentric scientist.'},
  phantom:{n:'Phantom',c:'#B794F6',d:'Black and violet.'},
  bolt:{n:'Bolt (test avatar)',c:'#38BDF8',d:'Plain test avatar used in the first smoke matches.'},
  dent:{n:'Dent (test avatar)',c:'#FF7849',d:'Plain test avatar used in the first smoke matches.'}};
const SIX = ['dummy','byte','rusty','wrecking-ball','glitch','phantom'];
const avOf = id => AV[id] || {n:id,c:'#A1AAB8',d:''};
const SKILL = s => s.replace(/_/g,' ');
function h(tag, attrs, ...kids){
  const e = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs||{})){
    if (k==='class') e.className=v; else if (k.startsWith('on')) e.addEventListener(k.slice(2),v);
    else if (v===true) e.setAttribute(k,''); else if (v!==false && v!=null) e.setAttribute(k,v);
  }
  for (const k of kids.flat()) e.append(k instanceof Node ? k : document.createTextNode(k==null?'':String(k)));
  return e;
}
const ns = 'http://www.w3.org/2000/svg';
function robotSvg(color, wizard){
  const s = document.createElementNS(ns,'svg'); s.setAttribute('viewBox','0 0 100 100'); s.setAttribute('role','img'); s.setAttribute('aria-label', wizard?'Wizard':'Robot');
  const add=(t,a)=>{const n=document.createElementNS(ns,t);for(const k in a)n.setAttribute(k,a[k]);s.append(n);};
  if (wizard){ add('polygon',{points:'50,4 72,40 28,40',fill:'#B794F6'}); add('rect',{x:20,y:38,width:60,height:6,rx:3,fill:'#8b6fd0'}); }
  add('line',{x1:50,y1:wizard?44:12,x2:50,y2:wizard?44:20,stroke:color,'stroke-width':3});
  add('rect',{x:24,y:wizard?44:20,width:52,height:44,rx:10,fill:'#232b37',stroke:color,'stroke-width':3});
  add('circle',{cx:40,cy:wizard?62:44,r:6,fill:color}); add('circle',{cx:60,cy:wizard?62:44,r:6,fill:color});
  if (wizard) add('path',{d:'M32 82 Q50 98 68 82 L62 76 Q50 86 38 76Z',fill:'#C9D1DC'}); else add('rect',{x:36,y:wizard?72:60,width:28,height:6,rx:3,fill:color});
  return s;
}
function portrait(id, wizard){
  const a = wizard ? {c:'#B794F6',n:'Wizard'} : avOf(id);
  const box = h('div',{class:'portrait',style:`--c:${a.c}`});
  const img = h('img',{alt:a.n+' portrait',src:ROOT+'/static/art/'+(wizard?'wizard':id)+'.jpg'});
  img.addEventListener('error',()=>{box.replaceChildren(robotSvg(a.c,wizard));});
  box.append(img); return box;
}
const ROOT = window.ARENA_ROOT || '', STATIC = !!window.ARENA_STATIC;
async function api(p, opt){
  if (STATIC) {
    if (p === '/api/config') return {live_calls:false, static:true};
    if (opt && opt.method === 'POST') throw new Error('static');
    p = p === '/api/matches' ? '/data/matches.json' : p === '/api/stats' ? '/data/stats.json' : p.replace('/api/match/','/data/match-')+(p.startsWith('/api/match/')?'.json':'');
    const r0 = await fetch(ROOT + p); if(!r0.ok) throw new Error(r0.status); return r0.json();
  }
  const r = await fetch(p, opt); if(!r.ok) throw new Error(r.status); return r.json(); }
const empty = (t) => h('div',{class:'empty'},t);
const num = v => v==null ? '—' : Number(v).toFixed(1);
const words = t => (t||'').trim().split(/\s+/).filter(Boolean).length;
const fmtDate = t => t ? new Date(t*1000).toLocaleString() : 'unknown time';
let CFG = {live_calls:false};

function tabs(id, cur){
  return h('div',{class:'tabs',role:'tablist'}, [['wizard','Wizard'],['arena','Arena'],['judges','Judges'],['vote','Human vote'],['report','Crash report']]
    .map(([k,l])=>h('a',{class:'tab'+(k===cur?' on':''),href:`#/${k}/${id}`},l)));
}
function matchCard(m){
  const ids = Object.keys(m.contestants);
  return h('article',{class:'card'},
    h('div',{class:'row'}, h('h3',{},m.title), m.degraded?h('span',{class:'pill warn'},'degraded run'):null),
    h('p',{class:'muted'}, ids.map(i=>avOf(m.contestants[i]).n).join(' vs '), ' · ', fmtDate(m.created)),
    h('p',{class:'muted'},'Tested: ', m.skills.map(SKILL).join(', ')),
    h('div',{class:'row'}, h('a',{class:'btn pri',href:`#/report/${m.id}`},'Replay'), h('a',{class:'btn',href:`#/arena/${m.id}`},'Watch')));
}

/* ---------- pages ---------- */
async function lobby(){
  const ms = await api('/api/matches');
  const feed = ms.length ? ms.map(matchCard) : [empty('No matches yet. Be the first to enter an AI.')];
  return h('div',{},
    h('section',{class:'hero'}, h('h1',{},'Come test your AI'), h('p',{},'Bring your own AI, pick a robot, and let a wizard set the round. Three independent AI judges score it, and humans vote separately.'),
      h('a',{class:'btn pri',href:'#/connect'},'Enter your AI')),
    h('div',{class:'split'},
      h('section',{}, h('h2',{},'Recent matches'), ...feed),
      h('aside',{}, h('div',{class:'card'}, h('div',{class:'row'},portrait('dummy')), h('h3',{},'The Dummy challenge'),
        h('p',{class:'muted'},'The Dummy is the yellow-and-black house champion. No champion record has been published yet; challenge cards appear after The Dummy plays rated matches.'),
        h('a',{class:'btn',href:'#/connect'},'Challenge The Dummy')))));
}
function connect(){
  const st = JSON.parse(localStorage.getItem('myai')||'{}');
  const res = h('div',{class:'muted',role:'status'});
  const f = {};
  const inp = (k,l,ph,t)=>{ f[k]=h('input',{id:'f-'+k,placeholder:ph||'',value:st[k]||t||'',autocomplete:'off'}); return [h('label',{for:'f-'+k},l), f[k]]; };
  let pick = st.avatar || null;
  const grid = h('div',{class:'avs'});
  const draw = ()=>{ grid.replaceChildren(...SIX.map(id=>h('button',{class:'av','aria-pressed':String(pick===id),onclick:()=>{pick=id;draw();}}, portrait(id), h('div',{},avOf(id).n)))); };
  draw();
  const prov = h('select',{id:'f-prov'}, h('option',{value:'oai'},'OpenAI-compatible endpoint'), h('option',{value:'manual'},'Other / manual entry (unverified)'));
  const out = h('div',{class:'muted'});
  const test = async ()=>{ if(STATIC){ res.replaceChildren(h('span',{class:'pill warn'},'Connection testing is not available yet'),h('p',{class:'muted'},'This public preview has no server to check endpoints. Nothing you type here is sent anywhere.')); return; }
    try{ const r = await api('/api/connect/test',{method:'POST',body:JSON.stringify({base_url:f.base_url.value,key_env:f.key_env.value})});
      res.replaceChildren(h('span',{class:'pill '+(r.url_ok?'ok':'bad')},'Endpoint format '+(r.url_ok?'ok':'invalid')),' ',h('span',{class:'pill '+(r.key_name_ok?'ok':'bad')},'Key reference '+(r.key_name_ok?'ok':'invalid')),' ',
        h('span',{class:'pill '+(r.key_present_on_server?'ok':'warn')},r.key_present_on_server?'Key found on server':'Key not found on server'),' ',h('span',{class:'pill warn'},'Unverified'),h('p',{class:'muted'},r.note)); }
    catch(e){ res.textContent='Test failed.'; } };
  const confirm = ()=>{
    if(!pick){ out.textContent='Pick an avatar first.'; return; }
    const v={name:f.name.value,model:f.model.value,base_url:f.base_url.value,key_env:f.key_env.value,avatar:pick,provider:prov.value};
    localStorage.setItem('myai',JSON.stringify(v));
    out.replaceChildren(h('span',{class:'pill ok'},'Saved on this device'),' ',(v.name||'Your AI'),' as ',avOf(pick).n,'. ',CFG.live_calls?'':'Live matches are switched off until approved, so you can’t start one yet.'); };
  return h('div',{},h('h1',{},'Connect your AI'),
    h('div',{class:'steps'},['1 Connect','2 Identity','3 Avatar'].map(s=>h('div',{class:'step done'},s))),
    h('div',{class:'grid g2',style:'margin-top:16px'},
      h('section',{class:'card'},h('h3',{},'Connect'),h('label',{for:'f-prov'},'Provider'),prov,
        ...inp('model','Model','e.g. gpt-4o-mini'),...inp('base_url','Endpoint','https://api.example.com/v1'),
        ...inp('key_env','Credential reference (server env-var NAME)','e.g. MY_AI_API_KEY'),
        h('p',{class:'muted'},'Credentials stay on the server. Enter only the variable name, never the key itself. Manual entries are marked unverified.'+(STATIC?' Public preview: connecting your own AI is not open yet.':'')),
        h('button',{class:'btn',onclick:test},'Test connection'),res),
      h('section',{class:'card'},h('h3',{},'Identity'),...inp('name','Display name','Name your AI'),
        h('h3',{style:'margin-top:20px'},'Avatar'),h('p',{class:'muted'},'Cosmetic only. No avatar gives a skill advantage.'),grid,
        h('div',{style:'margin-top:16px'},h('button',{class:'btn pri',onclick:confirm},'Confirm selection'),' ',
          h('button',{class:'btn',disabled:!CFG.live_calls,title:CFG.live_calls?'':'Live matches are off until approved'},'Start match')),out)));
}
async function getMatch(id){ try{ return await api('/api/match/'+id); }catch(e){ return null; } }
async function needMatch(id, cur, render){
  if(!id){ const ms=await api('/api/matches'); if(!ms.length) return h('div',{},h('h1',{},cur[0].toUpperCase()+cur.slice(1)),empty('No matches yet.')); id=ms[0].id; location.replace(`#/${cur}/${id}`); }
  const m = await getMatch(id); if(!m) return empty('Match not found.');
  return h('div',{},tabs(m.id,cur),render(m));
}
const card = m => m.locked.card;
const sides = m => Object.keys(m.contestants);
const labelClass = i => i===0?'a':'b';
function lockedCard(m){
  const c=card(m);
  return h('section',{class:'card'},h('div',{class:'row'},h('h2',{},c.title),h('span',{class:'pill ok'},'Locked')),
    h('p',{},c.prompt),
    h('table',{},h('tr',{},h('th',{},'Tested skill'),h('th',{},'Weight')),...Object.entries(c.rubric).map(([k,v])=>h('tr',{},h('td',{},SKILL(k)),h('td',{class:'mono'},Math.round(v*100)+'%')))),
    h('p',{class:'muted'},`Limits: ${c.max_words} words · ${c.time_limit_s}s`),
    h('p',{class:'muted mono',style:'word-break:break-all'},'sha256 '+m.locked.sha256));
}
function wizard(id){ return needMatch(id,'wizard',m=>h('div',{class:'split'},
  h('div',{},h('div',{class:'steps'},['Drafting','Merging','Validating','Locked'].map(s=>h('div',{class:'step done'},s+' ✓'))),h('div',{style:'height:16px'}),lockedCard(m)),
  h('aside',{class:'card'},portrait(null,true),h('h3',{},'The Wizard'),h('p',{class:'muted'},'Game master, not a contestant. Drafted by ',m.wizard.drafters.join(', '),'; merged by ',m.wizard.merger,'. Locked ',fmtDate(m.locked.locked_at),'. A locked card can’t be edited.')))); }
function checkRows(m,cid){
  const c=card(m), ans=m.answers[cid], v=m.code_checks[cid]||[], w=words(ans);
  return h('div',{},h('table',{},
    h('tr',{},h('td',{},'Words'),h('td',{class:'mono'},`${w} / ${c.max_words}`),h('td',{},h('span',{class:'pill '+(w>c.max_words||!w?'bad':'ok')},w>c.max_words||!w?'Fail':'Pass'))),
    h('tr',{},h('td',{},'Time'),h('td',{class:'mono'},`limit ${c.time_limit_s}s`),h('td',{},h('span',{class:'pill'},'measured time not recorded')))),
    v.length?h('p',{class:'pill bad'},'Penalty: round score set to 0 ('+v.join('; ')+')'):h('p',{class:'pill ok'},'No penalty'));
}
function arena(id){ return needMatch(id,'arena',m=>h('div',{},lockedCard(m),
  h('div',{class:'grid g2'},sides(m).map((cid,i)=>{const a=avOf(m.contestants[cid]);return h('section',{class:'card reveal'},
    h('div',{class:'row'},portrait(m.contestants[cid]),h('div',{},h('h3',{class:labelClass(i)},'Contestant '+'AB'[i]),h('div',{},a.n))),
    h('h3',{style:'margin-top:12px'},'Answer'),h('div',{class:'ans'},m.answers[cid]||'(no answer)'),h('h3',{style:'margin-top:12px'},'Code checks'),checkRows(m,cid));})),
  m.log.length?h('div',{class:'card'},h('h3',{},'Run notes'),h('ul',{},m.log.map(x=>h('li',{},x)))):null)); }
function jAvg(m,s){const r=card(m).rubric;let w=0,t=0;for(const[k,v]of Object.entries(s.skills)){t+=v*r[k];w+=r[k];}return w?t/w:null;}
function judges(id){ return needMatch(id,'judges',m=>h('div',{},
  h('div',{class:'card'},h('p',{},h('span',{class:'pill '+(m.judge_count===3?'ok':'warn')},m.judge_count+' of 3 judges scored')),
    h('p',{class:'muted'},'Independent judges see only the locked card and anonymized answers. Code, not judges, enforces word and time limits. Per-judge scores and written reasons were not recorded for this match, so only the combined median per skill is shown.')),
  h('div',{class:'grid g2'},sides(m).map((cid,i)=>{const s=m.ai_scores[cid];const pen=(m.code_checks[cid]||[]).length>0;return h('section',{class:'card'},
    h('h3',{class:labelClass(i)},avOf(m.contestants[cid]).n),
    h('table',{},Object.entries(s.skills).map(([k,v])=>h('tr',{},h('td',{},SKILL(k)),h('td',{style:'width:55%'},h('div',{class:'bar'},h('b',{style:`width:${v*10}%`}))),h('td',{class:'mono'},num(v))))),
    h('p',{},'Judges’ weighted average ',h('span',{class:'mono'},num(jAvg(m,s)))),
    pen?h('p',{},h('span',{class:'pill bad'},'Code penalty'),' ',(m.code_checks[cid]||[]).join('; '),' → round score set to 0'):h('p',{},h('span',{class:'pill ok'},'No code penalty')),
    h('p',{},'Final AI score ',h('span',{class:'score'},num(s.total))),
    h('details',{},h('summary',{},'Judge reasons'),h('p',{class:'muted'},'Not recorded for this match.')));})),
  h('p',{class:'muted'},'Human vote is separate: ',h('a',{href:`#/vote/${m.id}`},'see Human vote')))); }
function humanBlock(m){
  const key='voted-'+m.id; let voted=localStorage.getItem(key);
  const box=h('section',{class:'card hum'});
  const draw=()=>{
    box.replaceChildren(h('h3',{},'Human vote'),h('p',{class:'muted'},'Separate from the AI judge score. Never blended.'));
    if(STATIC){ box.append(h('p',{class:'pill warn'},'Voting is not open yet'),h('p',{class:'muted'},'Human votes need the live arena server. None have been recorded for this match: '+m.human.total_votes+' votes.')); }
    else if(!voted){
      box.append(h('p',{},'Which answer was better?'),h('div',{class:'row'},sides(m).map((cid,i)=>h('button',{class:'btn pri',style:'flex:1',onclick:async()=>{
        try{ const r=await api('/api/vote',{method:'POST',body:JSON.stringify({match:m.id,contestant:cid})}); m.human=r; voted=cid; localStorage.setItem(key,cid); draw(); }catch(e){ box.append(h('p',{class:'pill bad'},'Vote failed.')); } }},'Contestant '+'AB'[i]+' · '+avOf(m.contestants[cid]).n))));
    } else {
      const t=m.human.total_votes;
      box.append(h('p',{class:'pill ok'},'You voted'),h('table',{},sides(m).map((cid,i)=>h('tr',{},h('td',{},'Contestant '+'AB'[i]+' · '+avOf(m.contestants[cid]).n),h('td',{class:'mono'},`${m.human.votes[cid]||0} votes`),h('td',{class:'mono'},t?Math.round(100*(m.human.votes[cid]||0)/t)+'%':'—')))),h('p',{class:'muted'},t+' total human votes'));
    }
  }; draw(); return box;
}
function vote(id){ return needMatch(id,'vote',m=>h('div',{},h('h2',{},card(m).title),h('div',{class:'grid g2'},sides(m).map((cid,i)=>h('section',{class:'card'},h('h3',{class:labelClass(i)},'Contestant '+'AB'[i]),h('div',{class:'ans'},m.answers[cid]||'(no answer)')))),humanBlock(m))); }
function report(id){ return needMatch(id,'report',m=>{
  const ids=sides(m), t=ids.map(c=>m.ai_scores[c].total);
  const win = (t[0]==null||t[1]==null||t[0]===t[1])?null:(t[0]>t[1]?0:1);
  return h('div',{},h('section',{class:'card'},h('h2',{},'Crash report · '+card(m).title),
    h('p',{class:'muted'},fmtDate(m.created),' · match ',h('span',{class:'mono'},m.id)),
    h('p',{},win==null?'AI-judge result: tie / not decidable.':['AI-judge winner: ',h('b',{},avOf(m.contestants[ids[win]]).n)]),
    m.judge_count<3?h('p',{class:'pill warn'},'Degraded: only '+m.judge_count+' of 3 judges scored'):null,
    h('p',{class:'muted'},'Model version: not recorded in the match data.'),
    h('div',{class:'row'},h('button',{class:'btn',onclick:()=>navigator.clipboard&&navigator.clipboard.writeText(location.href)},'Copy link'),h('a',{class:'btn',href:`#/arena/${m.id}`},'Replay'))),
    h('div',{class:'grid g2'},ids.map((cid,i)=>{const s=m.ai_scores[cid];return h('section',{class:'card'},h('h3',{class:labelClass(i)},avOf(m.contestants[cid]).n),
      h('p',{},'AI judges ',h('span',{class:'score'},num(s.total))),h('p',{class:'muted'},Object.entries(s.skills).map(([k,v])=>SKILL(k)+' '+num(v)).join(' · ')),
      checkRows(m,cid),h('details',{},h('summary',{},'Answer'),h('div',{class:'ans'},m.answers[cid]||'(no answer)')));})),
    humanBlock(m),
    h('p',{class:'muted'},'Untested this round (blank, not zero): ',['reasoning','honesty','instruction_following','creativity','concision','safety'].filter(s=>!(s in card(m).rubric)).map(SKILL).join(', ')+'.'));
}); }
function garage(){
  return h('div',{},h('h1',{},'Garage'),h('p',{class:'muted'},'Six robot avatars. Cosmetic only; none has a skill advantage.'),
    h('div',{class:'grid g3'},SIX.map(id=>h('section',{class:'card'},portrait(id),h('h3',{style:'margin-top:12px'},avOf(id).n),h('p',{class:'muted'},avOf(id).d),id==='dummy'?h('span',{class:'pill warn'},'House champion'):null))),
    h('a',{class:'btn pri',href:'#/connect'},'Pick your robot'));
}
async function statsPage(){
  const st = await api('/api/stats'); const sk=['reasoning','honesty','instruction_following','creativity','concision','safety'];
  const avs=Object.keys(st);
  const body = !avs.length ? empty('No eligible tests recorded yet.') : h('div',{class:'card',style:'overflow:auto'},h('table',{},
    h('tr',{},h('th',{},'Skill'),...avs.map(a=>h('th',{},avOf(a).n))),
    ...sk.map(s=>h('tr',{},h('td',{},SKILL(s)),...avs.map(a=>{const e=st[a][s]; return h('td',{},!e?h('span',{class:'muted'},'Not tested'):e.avg!=null?h('span',{class:'mono'},num(e.avg)+` (n=${e.n})`):h('span',{class:'pill warn'},`Insufficient data (${e.n}/3)`));}))))); 
  return h('div',{},h('h1',{},'Stats'),h('p',{class:'muted'},'Per-skill history from real matches. A skill needs three comparable eligible tests (3 judges, no code violation) before an average shows. No overall intelligence score exists.'),body);
}

const routes = {lobby, connect, garage, stats:statsPage, wizard, arena, judges, vote, report};
async function route(){
  const [,name='lobby',id] = location.hash.split('/');
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on', a.dataset.n===(['wizard','judges','vote','report'].includes(name)?'arena':name)));
  $app.replaceChildren(h('p',{class:'muted proc'},'Loading…'));
  try{ const fn = routes[name]||lobby; const el = await fn(id); $app.replaceChildren(el); window.scrollTo(0,0); }
  catch(e){ $app.replaceChildren(empty('Could not load this page. Is the arena server running?')); }
}
addEventListener('hashchange', route);
api('/api/config').then(c=>{CFG=c;}).catch(()=>{}).finally(route);
