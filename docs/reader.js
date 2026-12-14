'use strict';
const $ = selector => document.querySelector(selector);
const icons = {
  book:'<path d="M12 6v15c-3-2.3-6.5-2.5-10-2V4c3.5-.8 7-.5 10 2 3-2.5 6.5-2.8 10-2v15c-3.5-.5-7-.3-10 2"/>',
  layers:'<path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M7.5 3v4m9-4v4"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  moon:'<path d="M21 13a9 9 0 1 1-10-10 7.4 7.4 0 0 0 10 10Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  link:'<path d="M14 4h6v6m0-6-9 9m-1-8H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.2"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2" stroke-width="2"/>',
  bookmarks:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>',
  translate:'<path d="M2 5h12M8 3v2M4 8c.6 2.5 3.3 5.6 6 7M12 5c-1 5-5 10-10 12M12 21l5-13 5 13M14 17h6"/>',
};
const icon = name => '<svg class="icon i-'+name+'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const plain = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const two = n => String(n).padStart(2,'0');
const fmt = (day, opts={month:'short',day:'numeric',year:'numeric'}) => new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{...opts,timeZone:'UTC'});
const longDate = day => fmt(day,{month:'long',day:'numeric',year:'numeric'});
const status = text => $('#status').textContent = text;
const focusContent = () => $('#content').focus({preventScroll:true});
$('.skip').onclick=e=>{e.preventDefault();$('#content').focus();};
const home = () => window.scrollTo({top:0,behavior:'instant'});
const memory = new Map();
function read(key,alt='') {
  if(memory.has(key))return memory.get(key);
  try { return localStorage.getItem('folio2:'+key)??alt; } catch { return alt; }
}
function write(key,value) {
  memory.set(key,value);
  try { localStorage.setItem('folio2:'+key,value); } catch { status('Progress will be kept for this visit only.'); }
}
let dates=[],day,idx=0,wordsPage=false,request=0,dual=false,filter='all',month='',size=Number(read('size','1'));
const content=$('#content'), side=$('#side'), cal=$('#calendar'), dateBtn=$('#show-calendar'), dialog=$('#lookup');
const url = (date,item=0,vocab=false) => '#/'+date+'/'+(vocab?'vocabulary':item+1);
const pageLink = (item=0,vocab=false) => url(day.date,item,vocab);
const done = i => read('read:'+day.date+':'+i)==='1';
const vocabKey = (i,j) => 'learn:'+day.date+':'+i+':'+j;
const learned = (i,j) => read(vocabKey(i,j))==='1';
const wordCount = article => article.paragraphs.flat().map(s=>s[0]).join(' ').split(/\s+/).length;
function theme(t) {
  document.documentElement.dataset.scheme=t;
  $('#theme').innerHTML=icon(t==='dark'?'sun':'moon');
  $('#theme').title=t==='dark'?'Light mode':'Dark mode';
  $('#theme').setAttribute('aria-label',$('#theme').title);
}
theme(read('theme','light'));
$('#theme').onclick=()=>{const next=document.documentElement.dataset.scheme==='light'?'dark':'light';write('theme',next);theme(next);};

async function load(path) {
  const res=await fetch('./'+path,{cache:'no-cache'});
  if(!res.ok)throw new Error('Could not load edition.');
  return res.json();
}
function renderCalendar(){
  const months=[...new Set(dates.map(d=>d.slice(0,7)))];
  const first=month+'-01', offset=new Date(first+'T12:00:00Z').getUTCDay();
  const last=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
  const opts=months.map(m=>'<option value="'+m+'" '+(m===month?'selected':'')+'>'+fmt(m+'-01',{year:'numeric',month:'long'})+'</option>').join('');
  let html='<div class="month"><select id="month" aria-label="Edition month">'+opts+'</select>'+icon('chevron')+'</div><div class="cal-grid">';
  for(const label of ['Su','Mo','Tu','We','Th','Fr','Sa'])html+='<b>'+label+'</b>';
  html+='<span></span>'.repeat(offset);
  for(let i=1;i<=last;i++) {
    const id=month+'-'+two(i);
    html+=dates.includes(id)?'<a href="'+url(id,0,wordsPage)+'" aria-label="'+longDate(id)+'" '+(id===day.date?'aria-current="date"':'')+'>'+i+'</a>':'<span>'+i+'</span>';
  }
  cal.innerHTML=html+'</div><a class="latest" href="'+url(dates[0],0,wordsPage)+'">Latest edition</a>';
  $('#month').onchange=e=>{month=e.target.value;renderCalendar();$('#month').focus();};
}
function closeCalendar() { cal.hidden=true; dateBtn.setAttribute('aria-expanded','false'); }
dateBtn.onclick=()=>{
  if(!day)return;
  if(!cal.hidden){closeCalendar();return;}
  month=day.date.slice(0,7); renderCalendar();
  dateBtn.setAttribute('aria-expanded','true');cal.hidden=false;
  (cal.querySelector('[aria-current]')||$('#month')).focus();
};
cal.onclick=e=>{if(e.target.closest('a')) {closeCalendar();dateBtn.focus();}};
document.addEventListener('click',e=>{if(!e.target.closest('.calendar-wrap'))closeCalendar();if(!e.target.closest('.font-menu'))closeFont();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!cal.hidden){ closeCalendar();dateBtn.focus(); }
    if($('#fonts')&&!$('#fonts').hidden){closeFont();$('#font-toggle').focus();}
  }
});
$('.calendar-wrap').onfocusout=e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))closeCalendar();};
function renderSide() {
  const completed=day.articles.filter((_,i)=>done(i)).length;
  const total=day.articles.length;
  const allWords=day.articles.flatMap(a=>a.words).length;
  const count=wordsPage?day.articles.reduce((s,a,i)=>s+a.words.filter((_,j)=>learned(i,j)).length,0):completed;
  const max=wordsPage?allWords:total;
  const sidebarRows=day.articles.map((a,i)=>{
    const active=wordsPage?filter===String(i):idx===i;
    const tag=wordsPage?'button':'a';
    const attrs=wordsPage?'type="button" data-filter="'+i+'"':'href="'+pageLink(i)+'"';
    const n=wordsPage?a.words.filter((_,j)=>learned(i,j)).length:0;
    return '<'+tag+' '+attrs+' class="entry" '+(active?'aria-current="true"':'')+'><span class="num">'+
      ((wordsPage?n===a.words.length:done(i))?icon('check'):two(i+1))+'</span><span class="summary"><strong>'+plain(a.title)+'</strong><small>'+
      (wordsPage?n+' / '+a.words.length+' learned':plain(a.source))+'</small></span></'+tag+'>';
  }).join('');
  const heading=wordsPage?'Word list':'Daily brief';
  side.innerHTML='<div class="side-top"><h2>'+heading+'</h2><span>'+count+' of '+max+(wordsPage?' learned':' read')+'</span></div>'+
    '<progress aria-label="'+(wordsPage?'Words learned':'Articles read')+'" value="'+count+'" max="'+max+'"></progress>'+
    '<div class="entries">'+(wordsPage?'<button class="allwords" data-filter="all" '+(filter==='all'?'aria-current="true"':'')+'>'+icon('layers')+'All '+max+' words</button>':'')+sidebarRows+'</div>'+
    (wordsPage?'':'<div class="mobile-index" aria-label="Article selector"><span>'+icon('book')+'Articles</span>'+day.articles.map((_,i)=>'<a href="'+pageLink(i)+'" '+(idx===i?'aria-current="page"':'')+' aria-label="Article '+(i+1)+(done(i)?', read':'')+'" class="'+(done(i)?'done':'')+'">'+(i+1)+'</a>').join('')+'</div>');
}
side.onclick=e=>{
  const target=e.target.closest('[data-filter]');
  if(target){filter=target.dataset.filter;$('#filter').value=filter;showWords();renderSide();home();focusContent();}
  if(e.target.closest('a')?.hash===location.hash) home();
};
function setSize(){
  document.documentElement.style.setProperty('--text-size',['1.05rem','1.2rem','1.38rem','1.56rem'][size]||'1.2rem');
  if($('#shrink')) {$('#shrink').disabled=size===0;$('#grow').disabled=size===3;}
}
function closeFont(){
  if($('#fonts')){$('#fonts').hidden=true;$('#font-toggle').setAttribute('aria-expanded','false');}
}
function setDual(yes) {
  dual=yes; $('#article').classList.toggle('dual',yes);
  $('#en').setAttribute('aria-pressed',String(!yes));
  $('#both').setAttribute('aria-pressed',String(yes));
  status(yes?'English with Traditional Chinese translation':'English only');
}
function formatSentence(sentence,words,seen) {
  const lower=sentence.toLowerCase();
  const matches=[];
  words.forEach(([term],j)=>{
    if(seen.has(j))return;
    const start=lower.indexOf(term.toLowerCase());
    if(start>=0) matches.push({start,end:start+term.length,j});
  });
  matches.sort((a,b)=>a.start-b.start||b.end-a.end);
  let pos=0,html='';
  for(const {start,end,j} of matches){
    if(start<pos)continue;
    html+=plain(sentence.slice(pos,start))+'<button class="term" data-term="'+j+'" aria-haspopup="dialog">'+plain(sentence.slice(start,end))+'</button>';
    seen.add(j);pos=end;
  }
  return html+plain(sentence.slice(pos));
}
function readLabel(){
  $('#mark-read').setAttribute('aria-pressed',String(done(idx)));
  $('#mark-read').innerHTML=icon('check')+(done(idx)?'Read':'Mark as read');
}
function articleView() {
  const a=day.articles[idx],seen=new Set(),length=wordCount(a),last=idx===day.articles.length-1;
  const text=a.paragraphs.map(p=>'<p>'+p.map(([en,zh])=>'<span class="sentence">'+formatSentence(en,a.words,seen)+'<span class="zh" lang="zh-Hant">'+plain(zh)+'</span></span>').join(' ')+'</p>').join('');
  const source=new URL(a.url);
  if(source.protocol!=='https:') throw new Error('Source link unavailable');
  content.innerHTML='<article id="article">'+
    '<canvas id="landscape" width="1200" height="250" aria-hidden="true"></canvas>'+
    '<div class="tools"><div class="kicker"><span>'+plain(a.topic)+'</span><span class="duration">'+icon('clock')+Math.ceil(length/150)+' min read</span></div>'+
    '<div class="controls"><div class="switch" role="group" aria-label="Reading language"><button id="en">English</button><button id="both" lang="zh-Hant">中英對照</button></div>'+
    '<div class="font-menu"><button id="font-toggle" aria-label="Text size" title="Text size" aria-expanded="false" aria-controls="fonts">Aa</button>'+
    '<div id="fonts" hidden><button id="shrink" aria-label="Decrease text size">A−</button><button id="grow" aria-label="Increase text size">A+</button></div></div></div></div>'+
    '<h1>'+plain(a.title)+'</h1><div class="zh title-zh" lang="zh-Hant">'+plain(a.zhTitle)+'</div>'+
    '<div class="meta"><a target="_blank" rel="noopener noreferrer" href="'+plain(a.url)+'">'+plain(a.source)+' '+icon('link')+'</a><time datetime="'+a.published+'">'+fmt(a.published)+'</time></div>'+
    (a.archiveNote?'<p class="archive-note">'+plain(a.archiveNote)+'</p>':'')+
    '<div class="body">'+text+'</div><div class="end"><button id="mark-read"></button><a class="primary" href="'+(last?pageLink(0,true):pageLink(idx+1))+'">'+(last?'Review vocabulary':'Next article')+'</a></div>'+
    '<div class="foot">'+(idx>0?'<a href="'+pageLink(idx-1)+'">Previous article</a>':'<span></span>')+'<a href="'+pageLink(0,true)+'">Daily vocabulary</a></div></article>';
  window.drawLandscape($('#landscape'),idx);
  setDual(false);setSize();readLabel();
  $('#en').onclick=()=>setDual(false);$('#both').onclick=()=>setDual(true);
  $('#mark-read').onclick=()=>{write('read:'+day.date+':'+idx,done(idx)?'0':'1');readLabel();renderSide();};
  $('#font-toggle').onclick=e=>{const panel=$('#fonts');panel.hidden=!panel.hidden;e.currentTarget.setAttribute('aria-expanded',String(!panel.hidden));};
  for(const [id,n] of [['#shrink',-1],['#grow',1]]) $(id).onclick=()=>{size=Math.min(3,Math.max(0,size+n));write('size',String(size));setSize();};
}
function example(article,term){
  return article.paragraphs.flat().find(([en])=>en.toLowerCase().includes(term.toLowerCase()));
}
function highlight(sentence,term){
  const start=sentence.toLowerCase().indexOf(term.toLowerCase());
  if(start<0)return plain(sentence);
  const end=start+term.length;
  return plain(sentence.slice(0,start))+'<mark>'+plain(sentence.slice(start,end))+'</mark>'+plain(sentence.slice(end));
}
function learnButton(i,j) {
  const is=learned(i,j);
  return '<button class="learn" data-i="'+i+'" data-j="'+j+'" aria-pressed="'+is+'" aria-label="Learned '+plain(day.articles[i].words[j][0])+'">'+icon('check')+'<span>'+(is?'Learned':'Mark learned')+'</span></button>';
}
function wordDetails(i,j,modal=false) {
  const article=day.articles[i];
  const [term,pos,def,zh]=article.words[j];
  const [sentence,translation]=example(article,term);
  return '<div class="word-head"><div><h3 '+(modal?'id="term"':'')+'>'+plain(term)+'</h3><em>'+plain(pos)+'</em></div>'+
    (modal?'<button class="square" id="close" aria-label="Close">'+icon('close')+'</button>':learnButton(i,j))+'</div>'+
    '<p class="def"><b lang="zh-Hant">'+plain(zh)+'</b> '+plain(def)+'</p>'+
    '<div class="example">'+highlight(sentence,term)+'<details><summary lang="zh-Hant">例句翻譯</summary><p lang="zh-Hant">'+plain(translation)+'</p></details></div>'+
    (modal?'<div class="end">'+learnButton(i,j)+'<a href="'+pageLink(0,true)+'" class="primary">Vocabulary</a></div>':'');
}
function toggleLearn(el) {
  const i=+el.dataset.i,j=+el.dataset.j;
  write(vocabKey(i,j),learned(i,j)?'0':'1');
  el.setAttribute('aria-pressed',String(learned(i,j)));
  el.querySelector('span').textContent=learned(i,j)?'Learned':'Mark learned';
  if(wordsPage){renderSide();if($('#pending').checked)showWords();else updateCount();}
}
dialog.onclick=e=>{
  const el=e.target.closest('.learn');
  if(el)toggleLearn(el);
  if(e.target.closest('#close')||e.target.closest('a')||e.target===dialog)dialog.close();
};
content.onclick=e=>{
  const word=e.target.closest('[data-term]'),btn=e.target.closest('.learn');
  if(word){
    dialog.innerHTML='<div class="lookup-inner">'+wordDetails(idx,+word.dataset.term,true)+'</div>';dialog.showModal();
  }
  if(btn)toggleLearn(btn);
};
function updateCount(){
  const n=content.querySelectorAll('.word').length;
  const mastered=content.querySelectorAll('.word .learn[aria-pressed="true"]').length;
  $('#word-count').textContent=n+' word'+(n===1?'':'s')+' · '+mastered+' learned';
}
function showWords() {
  const query=$('#search').value.trim().toLowerCase(),pending=$('#pending').checked;
  let html='';
  day.articles.forEach((article,i)=>{
    if(filter!=='all'&&Number(filter)!==i)return;
    let items='';
    article.words.forEach((word,j)=>{
      if((pending&&learned(i,j))||!word.join(' ').toLowerCase().includes(query))return;
      items+='<div class="word">'+wordDetails(i,j)+'</div>';
    });
    if(items)html+='<section class="group"><h2><a href="'+pageLink(i)+'"><span>'+two(i+1)+'</span> '+plain(article.title)+'</a></h2>'+items+'</section>';
  });
  $('#results').innerHTML=html||'<div class="empty"><p>No words match these filters.</p><button class="primary" id="reset-filters">Show all words</button></div>';
  if($('#reset-filters'))$('#reset-filters').onclick=()=>{filter='all';renderSide();vocabView();};
  updateCount();
}
function vocabView() {
  content.innerHTML='<section class="vocabulary"><div class="kicker"><span>'+longDate(day.date)+'</span></div>'+
    '<h1>Daily vocabulary</h1><div class="searchbar"><label class="search">'+icon('search')+'<input id="search" type="search" aria-label="Search words or meanings" placeholder="Search words"></label>'+
    '<label class="pending"><input type="checkbox" id="pending">Still learning</label></div>'+
    '<div class="filters"><span id="word-count" aria-live="polite"></span><div class="select-wrap"><select id="filter" aria-label="Filter by article"><option value="all">All articles</option>'+
    day.articles.map((a,i)=>'<option value="'+i+'">Article '+(i+1)+'</option>').join('')+'</select>'+icon('chevron')+'</div></div><div id="results"></div></section>';
  $('#search').oninput=showWords;$('#pending').onchange=showWords;
  $('#filter').onchange=e=>{filter=e.target.value;renderSide();showWords();};showWords();
}
async function render() {
  const token=++request;
  dialog.close();closeCalendar();
  try {
    if(!dates.length)dates=await load('dates.json');
    const [,requested,part]=location.hash.split('/');
    const date=dates.includes(requested)?requested:dates[0];
    if(!date)throw new Error('Archive empty');
    const next=day?.date===date?day:await load('days/'+date+'.json');
    if(token!==request)return;
    const changed=day?.date!==date;
    day=next; wordsPage=part==='vocabulary';filter='all';
    if(!wordsPage)idx=Number.isInteger(+part)&&+part>0&&+part<=day.articles.length?+part-1:0;
    else if(changed)idx=0;
    $('#date-label').textContent=fmt(date);
    dateBtn.setAttribute('aria-label','Choose edition, '+longDate(date));
    $('#reading').href=pageLink(idx);$('#vocabulary').href=pageLink(0,true);
    for (const [id,active] of [['#reading',!wordsPage],['#vocabulary',wordsPage]]) {
      if(active)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');
    }
    if(location.hash!==pageLink(idx,wordsPage))history.replaceState(null,'',pageLink(idx,wordsPage));
    document.title=(wordsPage?'Vocabulary':day.articles[idx].title)+' · '+fmt(date)+' · Folio';
    $('#layout').classList.toggle('is-vocab',wordsPage);
    renderSide();
    if(wordsPage)vocabView();else articleView();
    if(day.shortfall)content.insertAdjacentHTML('afterbegin','<p class="notice">'+plain(day.shortfall)+'</p>');
    if(requested&&!dates.includes(requested))content.insertAdjacentHTML('afterbegin','<p class="notice">That edition is unavailable. Showing '+longDate(date)+'.</p>');
    if(token>1)focusContent();home();
  } catch(error) {
    if(token!==request)return;
    content.innerHTML='<div class="empty" role="alert"><p>This edition could not be opened.</p><button class="primary" id="retry">Try again</button></div>';
    $('#retry').onclick=()=>{dates=[];day=null;render();};
  }
}
window.addEventListener('hashchange',render);
render();
