// Google 試算表
const sheetURL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQYHEQ1dTm5YIVbNVzl6IuVMGLdrEo_1zGx4Gmn9D3a2rW_3hPzSrWY4RpkIh8pdvypH8er0u5nUPsw/pub?output=csv';
let songs = [], currentLanguage = '全部', currentPlaylist = '歌單', currentView = 'list';
let selectedArtist = null, sortColumn = null, sortDirection = 1;
let loading = true, failed = false;
const expandedArtists = new Map();
const $ = id => document.getElementById(id);
const songList = $('song-list'), songCount = $('song-count'), searchInput = $('search');
const listView = $('list-view'), artistView = $('artist-view'), artistFilter = $('artist-filter');
const filterButtons = [...document.querySelectorAll('.filters button')];
const playlistButtons = [...document.querySelectorAll('.playlist-tabs button')];
const viewButtons = [...document.querySelectorAll('.view-switch button')];
const sortButtons = [...document.querySelectorAll('.sort-button')];
const compare = (a,b) => a.localeCompare(b,'zh-Hant',{numeric:true,sensitivity:'base'});
function activate(buttons, predicate){buttons.forEach(b=>{const active=predicate(b);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
function resetLanguage(){currentLanguage='全部';activate(filterButtons,b=>b.dataset.lang===currentLanguage);}
function restartAnimation(el){el.style.animation='none';void el.offsetWidth;el.style.animation='';}
async function loadSongs(){
 try{
  const response=await fetch(sheetURL);if(!response.ok)throw new Error('無法讀取試算表');
  const result=Papa.parse(await response.text(),{header:false,skipEmptyLines:'greedy'});
  songs=result.data.slice(1).map(row=>({name:(row[0]||'').trim(),artist:(row[1]||'').trim()||'未知演唱者',language:(row[2]||'').trim()||'其他',status:(row[3]||'').trim()==='練習中'?'練習中':'歌單'})).filter(s=>s.name);
 }catch(error){console.error(error);failed=true;}finally{loading=false;renderSongs();}
}
function getFilteredSongs(){
 const keyword=searchInput.value.trim().toLowerCase();
 const rows=songs.filter(s=>s.status===currentPlaylist&&(currentLanguage==='全部'||s.language===currentLanguage)&&(!selectedArtist||s.artist===selectedArtist)&&(s.name.toLowerCase().includes(keyword)||s.artist.toLowerCase().includes(keyword)));
 if(sortColumn)rows.sort((a,b)=>compare(a[sortColumn],b[sortColumn])*sortDirection);return rows;
}
function emptyText(){return loading?'歌單讀取中...':failed?'歌單讀取失敗，請稍後再試。':'目前沒有符合的歌曲';}
function renderSongs(){
 const rows=getFilteredSongs();artistFilter.hidden=selectedArtist===null;
 if(selectedArtist!==null){$('selected-artist-name').textContent=selectedArtist;$('selected-artist-count').textContent=`共 ${rows.length} 首歌曲`;}
 listView.hidden=currentView!=='list';artistView.hidden=currentView!=='artist';
 if(currentView==='list')renderList(rows);else renderArtists(rows);
 songCount.textContent=loading||failed?emptyText():`共 ${rows.length} 首歌曲`;restartAnimation(songCount);
}
function selectArtist(artist){selectedArtist=artist;searchInput.value='';resetLanguage();expandedArtists.clear();renderSongs();restartAnimation(artistFilter);}
function renderList(rows){
 songList.replaceChildren();
 if(!rows.length){const cell=songList.insertRow().insertCell();cell.colSpan=2;cell.className='empty-message';cell.textContent=emptyText();return;}
 rows.forEach((song,index)=>{const row=songList.insertRow();row.style.animationDelay=`${Math.min(index,8)*35}ms`;row.insertCell().textContent=song.name;const button=document.createElement('button');button.type='button';button.className='artist-link';button.textContent=song.artist;button.addEventListener('click',()=>selectArtist(song.artist));row.insertCell().append(button);});
}
function make(tag,cls,value){const el=document.createElement(tag);el.className=cls;if(value!==undefined)el.textContent=value;return el;}
function renderArtists(rows){
 artistView.replaceChildren();if(!rows.length){artistView.append(make('div','empty-message',emptyText()));return;}
 const groups=new Map();rows.forEach(s=>{if(!groups.has(s.artist))groups.set(s.artist,[]);groups.get(s.artist).push(s);});
 [...groups.keys()].sort(compare).forEach((artist,index)=>{
  const items=groups.get(artist),group=make('div','artist-group'),header=make('button','artist-header');header.type='button';group.style.animationDelay=`${Math.min(index,8)*35}ms`;
  const arrow=make('span','artist-arrow','▿');arrow.setAttribute('aria-hidden','true');header.append(make('span','artist-name',artist),make('span','artist-count',`${items.length} 首`),arrow);
  const content=make('div','artist-content'),container=make('div','artist-songs');content.id=`artist-content-${index}`;header.setAttribute('aria-controls',content.id);items.forEach(s=>container.append(make('div','artist-song',s.name)));content.append(container);
  function setOpen(open){group.classList.toggle('open',open);header.setAttribute('aria-expanded',String(open));content.setAttribute('aria-hidden',String(!open));}
  setOpen(expandedArtists.get(artist)??(searchInput.value.trim()!==''||selectedArtist===artist));
  header.addEventListener('click',()=>{const open=!group.classList.contains('open');expandedArtists.set(artist,open);setOpen(open);});group.append(header,content);artistView.append(group);
 });
}
$('clear-artist').addEventListener('click',()=>{selectedArtist=null;searchInput.value='';resetLanguage();expandedArtists.clear();renderSongs();});
searchInput.addEventListener('input',()=>{expandedArtists.clear();renderSongs();});
filterButtons.forEach(b=>b.addEventListener('click',()=>{currentLanguage=b.dataset.lang;activate(filterButtons,x=>x===b);renderSongs();}));
playlistButtons.forEach(b=>b.addEventListener('click',()=>{currentPlaylist=b.dataset.status;activate(playlistButtons,x=>x===b);selectedArtist=null;expandedArtists.clear();resetLanguage();renderSongs();}));
viewButtons.forEach(b=>b.addEventListener('click',()=>{if(currentView===b.dataset.view)return;currentView=b.dataset.view;activate(viewButtons,x=>x===b);renderSongs();const target=currentView==='list'?listView:artistView;target.classList.remove('view-enter');void target.offsetWidth;target.classList.add('view-enter');}));
sortButtons.forEach(b=>b.addEventListener('click',()=>{const col=b.dataset.sort;if(sortColumn===col)sortDirection*=-1;else{sortColumn=col;sortDirection=1;}sortButtons.forEach(x=>{const active=x.dataset.sort===sortColumn;x.classList.toggle('active',active);x.querySelector('.sort-arrow').textContent=active&&sortDirection===1?'▴':'▾';x.closest('th').setAttribute('aria-sort',active?(sortDirection===1?'ascending':'descending'):'none');});renderSongs();}));
activate(filterButtons,b=>b.dataset.lang===currentLanguage);activate(playlistButtons,b=>b.dataset.status===currentPlaylist);activate(viewButtons,b=>b.dataset.view===currentView);
// 深淺色模式
const systemTheme=matchMedia('(prefers-color-scheme: dark)');let savedTheme=null;try{savedTheme=localStorage.getItem('chiya-theme');}catch(e){}
function applyTheme(theme){const dark=theme==='dark';document.documentElement.dataset.theme=dark?'dark':'light';document.body.classList.toggle('dark-mode',dark);$('theme-icon').textContent=dark?'☀':'☾';$('theme-toggle').setAttribute('aria-label',dark?'切換淺色模式':'切換深色模式');$('theme-toggle').setAttribute('aria-pressed',String(dark));$('theme-toggle').title=dark?'切換淺色模式':'切換深色模式';}
applyTheme(savedTheme==='dark'||savedTheme==='light'?savedTheme:systemTheme.matches?'dark':'light');
$('theme-toggle').addEventListener('click',()=>{savedTheme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(savedTheme);try{localStorage.setItem('chiya-theme',savedTheme);}catch(e){}});
systemTheme.addEventListener('change',e=>{if(!savedTheme)applyTheme(e.matches?'dark':'light');});
// 返回頂端
const backToTop=$('back-to-top');function updateBackToTop(){backToTop.classList.toggle('show',window.scrollY>300);}
window.addEventListener('scroll',updateBackToTop,{passive:true});backToTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));updateBackToTop();
loadSongs();
