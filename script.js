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
const playlistButtons = [...document.querySelectorAll('.playlist-tabs button[data-status]')];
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
  songs=result.data.slice(1).map(row=>({name:(row[0]||'').trim(),artist:(row[1]||'').trim()||'未知歌手',language:(row[2]||'').trim()||'其他',status:(row[3]||'').trim()==='練習中'?'練習中':'歌單'})).filter(s=>s.name);
 }catch(error){console.error(error);failed=true;}finally{loading=false;renderSongs();}
}
function getFilteredSongs(){
 const keyword=searchInput.value.trim().toLowerCase();
 const rows=songs.filter(s=>(currentPlaylist==='收藏'?favorites.has(songKey(s)):s.status===currentPlaylist)&&(currentLanguage==='全部'||s.language===currentLanguage)&&(!selectedArtist||s.artist===selectedArtist)&&(s.name.toLowerCase().includes(keyword)||s.artist.toLowerCase().includes(keyword)));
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
 rows.forEach((song,index)=>{const row=songList.insertRow();row.style.animationDelay=`${Math.min(index,8)*35}ms`;row.insertCell().append(songButton(song));const button=document.createElement('button');button.type='button';button.className='artist-link';button.textContent=song.artist;button.addEventListener('click',()=>selectArtist(song.artist));row.insertCell().append(button);});
}
function make(tag,cls,value){const el=document.createElement(tag);el.className=cls;if(value!==undefined)el.textContent=value;return el;}
function renderArtists(rows){
 artistView.replaceChildren();if(!rows.length){artistView.append(make('div','empty-message',emptyText()));return;}
 const groups=new Map();rows.forEach(s=>{if(!groups.has(s.artist))groups.set(s.artist,[]);groups.get(s.artist).push(s);});
 [...groups.keys()].sort(compare).forEach((artist,index)=>{
  const items=groups.get(artist),group=make('div','artist-group'),header=make('button','artist-header');header.type='button';group.style.animationDelay=`${Math.min(index,8)*35}ms`;
  const arrow=make('span','artist-arrow','▿');arrow.setAttribute('aria-hidden','true');header.append(make('span','artist-name',artist),make('span','artist-count',`${items.length} 首`),arrow);
  const content=make('div','artist-content'),container=make('div','artist-songs');content.id=`artist-content-${index}`;header.setAttribute('aria-controls',content.id);items.forEach(s=>{const item=make('div','artist-song');item.append(songButton(s));container.append(item);});content.append(container);
  function setOpen(open){group.classList.toggle('open',open);header.setAttribute('aria-expanded',String(open));content.setAttribute('aria-hidden',String(!open));}
  setOpen(expandedArtists.get(artist)??(searchInput.value.trim()!==''||selectedArtist===artist));
  header.addEventListener('click',()=>{const open=!group.classList.contains('open');expandedArtists.set(artist,open);setOpen(open);});group.append(header,content);artistView.append(group);
 });
}
$('clear-artist').addEventListener('click',()=>{selectedArtist=null;searchInput.value='';resetLanguage();expandedArtists.clear();renderSongs();});
searchInput.addEventListener('input',()=>{expandedArtists.clear();renderSongs();});
filterButtons.forEach(b=>b.addEventListener('click',()=>{currentLanguage=b.dataset.lang;activate(filterButtons,x=>x===b);renderSongs();}));
playlistButtons.forEach(b=>b.addEventListener('click',()=>{currentPlaylist=b.dataset.status;activate(playlistButtons,x=>x===b);$('songs-panel').hidden=['點歌清單','許願池','匿名信箱'].includes(currentPlaylist);$('wish-panel').hidden=currentPlaylist!=='許願池';$('letter-panel').hidden=currentPlaylist!=='匿名信箱';if(currentPlaylist==='匿名信箱'){$('queue-panel').hidden=true;refreshLetters();return;}if(currentPlaylist==='許願池'){$('queue-panel').hidden=true;refreshWishes();return;}$('queue-panel').hidden=currentPlaylist!=='點歌清單';if(currentPlaylist==='點歌清單'){refreshQueue();return;}selectedArtist=null;expandedArtists.clear();resetLanguage();renderSongs();}));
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
// 觀眾端：收藏及隨機選歌（僅本機瀏覽器）
const songKey=s=>JSON.stringify([s.name,s.artist,s.language]);
let favorites=new Set();try{const saved=JSON.parse(localStorage.getItem('chiya-favorites-v1')||'[]');if(Array.isArray(saved))favorites=new Set(saved.filter(x=>typeof x==='string'));}catch(e){}
const dialog=$('song-dialog');let chosen=null;
function songButton(song){const b=make('button','song-link',song.name);b.type='button';if(favorites.has(songKey(song))){const heart=make('span','favorite-mark',' ♡');heart.setAttribute('aria-label','已收藏');b.append(heart);}b.addEventListener('click',()=>openSong(song,false));return b;}
function updateFavorite(){const saved=favorites.has(songKey(chosen));$('favorite-song').textContent=saved?'♥ 取消收藏':'♡ 加入收藏';$('favorite-song').setAttribute('aria-pressed',String(saved));}
function openSong(song,random){if(requestBusy)return;chosen=song;$('request-form').hidden=true;$('request-message').value='';updateRequestUI();$('dialog-title').textContent=song.name;$('dialog-artist').textContent=song.artist+' · '+song.language+' · '+song.status;$('dialog-message').textContent='';$('reroll-song').hidden=!random;updateFavorite();if(!dialog.open)dialog.showModal();}
function randomSong(){const rows=getFilteredSongs();if(!rows.length){$('song-count').textContent=loading?'歌單讀取中...':'目前沒有可抽選的歌曲';return;}const alternatives=rows.filter(s=>!chosen||songKey(s)!==songKey(chosen));const pool=alternatives.length?alternatives:rows;openSong(pool[Math.floor(Math.random()*pool.length)],true);}
$('random-song').addEventListener('click',randomSong);$('reroll-song').addEventListener('click',randomSong);$('dialog-close').addEventListener('click',()=>dialog.close());
$('favorite-song').addEventListener('click',()=>{if(!chosen)return;const key=songKey(chosen);if(favorites.has(key))favorites.delete(key);else favorites.add(key);let persisted=true;try{localStorage.setItem('chiya-favorites-v1',JSON.stringify([...favorites]));}catch(e){persisted=false;}updateFavorite();renderSongs();$('dialog-message').textContent=persisted?'收藏已更新':'收藏僅暫存在本次頁面，瀏覽器無法儲存。';});
$('copy-song').addEventListener('click',async()=>{if(!chosen)return;try{await navigator.clipboard.writeText(chosen.name+' — '+chosen.artist);$('dialog-message').textContent='已複製';}catch(e){$('dialog-message').textContent='無法自動複製，請手動選取歌名及歌手。';}});
// 點歌系統：僅在送出時建立匿名身分
const db=window.supabase?.createClient('https://fnilpygzcxcrenkcuufj.supabase.co','sb_publishable_Vmt-Tn0AoLTbFR-UsoLLgQ_EvWfn7sO');
let requestSettings=null,requestBusy=false;
function updateRequestUI(){
 const allowed=!!requestSettings?.is_open && !!chosen && (chosen.status!=='練習中'||requestSettings.allow_practice_songs);
 $('request-song').disabled=!allowed||requestBusy;
 $('request-song').textContent=!requestSettings?'點歌狀態未取得':!requestSettings.is_open?'現在不開放點歌唷':chosen?.status==='練習中'&&!requestSettings.allow_practice_songs?'練習中歌曲暫不開放點歌':'♫ 我要點歌';
 $('request-submit').disabled=!allowed||requestBusy;
 $('request-nickname').required=requestSettings?.allow_anonymous===false;
 $('request-message-label').hidden=requestSettings?.allow_messages===false;
}
async function refreshRequestSettings(){
 try{if(!db)throw Error('連線元件未載入');const {data,error}=await db.from('request_settings').select('is_open,max_per_user,max_queue,allow_anonymous,allow_messages,allow_practice_songs').eq('id',1).single();if(error)throw error;requestSettings=data;$('request-status').textContent=data.is_open?`● 開放點歌 · 每人 ${data.max_per_user} 首`:'○ 現在不開放點歌唷';}catch(e){requestSettings=null;$('request-status').textContent='點歌狀態無法取得，請稍後再試';console.error(e);}updateRequestUI();
}
$('request-song').addEventListener('click',()=>{$('request-form').hidden=false;$('request-nickname').focus();});
dialog.addEventListener('cancel',e=>{if(requestBusy)e.preventDefault();});
$('request-form').addEventListener('submit',async e=>{
 e.preventDefault();if(requestBusy||!chosen||!requestSettings?.is_open)return;
 const song=chosen;requestBusy=true;updateRequestUI();$('dialog-close').disabled=true;$('reroll-song').disabled=true;$('dialog-message').textContent='正在送出…';
 try{const session=await db.auth.getSession();if(session.error)throw session.error;if(!session.data.session){const {error}=await db.auth.signInAnonymously();if(error)throw error;}
 const {error}=await db.rpc('submit_song_request',{p_song_title:song.name,p_artist:song.artist,p_nickname:$('request-nickname').value,p_message:requestSettings.allow_messages?$('request-message').value:''});if(error)throw error;
 $('request-form').hidden=true;$('request-message').value='';$('dialog-message').textContent='點歌成功！';
 }catch(e){$('dialog-message').textContent='點歌未完成：'+(e.message||'請稍後再試');}finally{requestBusy=false;$('dialog-close').disabled=false;$('reroll-song').disabled=false;updateRequestUI();refreshRequestSettings();}
});
refreshRequestSettings();setInterval(()=>{if(!document.hidden&&!requestBusy)refreshRequestSettings();},15000);
loadSongs();

// 公開佇列：只讀取已授權欄位，不公開留言或身分 ID
let queueLoading=false, queueCancelling=false;
async function refreshQueue(){
 if(queueLoading||queueCancelling||$('queue-panel').hidden)return;
 queueLoading=true;$('queue-status').textContent=$('request-status').textContent;
 try{
  if(!db)throw Error('連線元件未載入');
  const result=await db.from('song_requests').select('id,song_title,artist,nickname,status,queue_order').in('status',['pending','singing','deferred']).order('queue_order');
  if(result.error)throw result.error;
  const session=await db.auth.getSession();
  let mine=new Set();
  if(session.data.session){const own=await db.rpc('my_pending_requests');if(own.error)throw own.error;mine=new Set(own.data.map(r=>r.id));}
  const rows=result.data, singing=rows.filter(r=>r.status==='singing'), waiting=rows.filter(r=>r.status!=='singing');
  $('now-singing').replaceChildren();$('queue-list').replaceChildren();
  function card(r,index){const el=make('div','queue-card');if(index!==null)el.append(make('span','queue-number',r.status==='deferred'?'暫緩':String(index+1).padStart(2,'0')));const info=make('div','queue-info');info.append(make('strong','',r.song_title),make('span','queue-meta',r.artist+' · 點歌人：'+r.nickname));el.append(info);if(r.status==='pending'&&mine.has(r.id)){const b=make('button','queue-cancel','取消點歌');b.type='button';b.onclick=()=>cancelRequest(r.id,b);el.append(b);}return el;}
  singing.forEach(r=>$('now-singing').append(card(r,null)));if(!singing.length)$('now-singing').append(make('p','queue-empty','目前沒有正在演唱的歌曲'));
  let position=0;waiting.forEach(r=>$('queue-list').append(card(r,r.status==='pending'?position++:0)));if(!waiting.length)$('queue-list').append(make('p','queue-empty','目前沒有等待中的歌曲'));
  $('queue-count').textContent=`共 ${waiting.length} 首`;
 }catch(e){$('queue-feedback').textContent='清單讀取失敗，請重新整理。';console.error(e);}finally{queueLoading=false;}
}
async function cancelRequest(id,b){if(queueCancelling||!confirm('確定取消這首點歌？'))return;queueCancelling=true;b.disabled=true;try{const {data,error}=await db.rpc('cancel_song_request',{p_id:id});if(error)throw error;$('queue-feedback').textContent=data?'已取消點歌':'歌曲已不在等待中，無法取消。';}catch(e){$('queue-feedback').textContent='取消失敗，請稍後再試。';}finally{queueCancelling=false;b.disabled=false;refreshQueue();}}
$('queue-refresh').onclick=()=>{refreshRequestSettings();refreshQueue();};
setInterval(()=>{if(!document.hidden){$('queue-status').textContent=$('request-status').textContent;refreshQueue();}},5000);

let wishBusy=false,wishLoading=false;
async function wishSession(){if(!db)throw Error('連線元件未載入');const r=await db.auth.getSession();if(r.error)throw r.error;if(!r.data.session){const a=await db.auth.signInAnonymously();if(a.error)throw a.error;}}
async function refreshWishes(){if(wishLoading||wishBusy||$('wish-panel').hidden)return;wishLoading=true;try{const {data,error}=await db.rpc('list_wishes');if(error)throw error;const rows=data.sort((a,b)=>($('wish-sort').value==='popular'?Number(b.hearts)-Number(a.hearts):0)||b.created_at.localeCompare(a.created_at));const list=$('wish-list');list.replaceChildren();if(!rows.length)list.append(make('p','queue-empty','目前還沒有願望'));for(const r of rows){const card=make('div','queue-card'),info=make('div','queue-info');info.append(make('strong','',r.song_title),make('span','queue-meta',r.artist+' · '+({pending:'等待中',considering:'考慮中',practicing:'練習中',added:'已加入歌單'}[r.status]||r.status)));const b=make('button','queue-cancel',(r.mine?'♥':'♡')+' '+r.hearts);b.disabled=r.mine;b.setAttribute('aria-label','共同許願 '+r.song_title);b.onclick=async()=>{if(wishBusy)return;wishBusy=true;b.disabled=true;try{await wishSession();const {error}=await db.rpc('support_wish',{p_id:r.id});if(error)throw error;$('wish-feedback').textContent='共同許願成功！';}catch(e){$('wish-feedback').textContent=e.message||'操作失敗';}finally{wishBusy=false;b.disabled=false;refreshWishes();}};card.append(info,b);list.append(card);}}catch(e){$('wish-feedback').textContent='許願清單讀取失敗，請稍後再試。';}finally{wishLoading=false;}}
$('wish-form').onsubmit=async e=>{e.preventDefault();if(wishBusy)return;const title=$('wish-title').value.trim(),artist=$('wish-artist').value.trim();if(loading||failed){$('wish-feedback').textContent='請等待歌單正常載入再許願';return;}if(songs.some(s=>s.name.toLowerCase()===title.toLowerCase()&&s.artist.toLowerCase()===artist.toLowerCase())){$('wish-feedback').textContent='這首歌已經在歌單或練習清單中囉！';return;}wishBusy=true;const b=e.target.querySelector('button');b.disabled=true;try{await wishSession();const {error}=await db.rpc('submit_wish',{p_title:title,p_artist:artist,p_nickname:$('wish-name').value,p_link:$('wish-link').value,p_reason:$('wish-reason').value});if(error)throw error;e.target.reset();$('wish-feedback').textContent='許願成功！';}catch(e){$('wish-feedback').textContent=e.message||'許願失敗';}finally{wishBusy=false;b.disabled=false;refreshWishes();}};
$('wish-sort').onchange=refreshWishes;setInterval(()=>{if(!document.hidden)refreshWishes();},15000);

let letterBusy=false,letterOpen=false;
async function refreshLetters(){
 if($('letter-panel').hidden||letterBusy)return;
 try{const {data,error}=await db.from('letter_settings').select('is_open').eq('id',1).single();if(error)throw error;letterOpen=data.is_open;$('letter-status').textContent=letterOpen?'目前開放收信':'信箱爆滿啦(;ﾟ∀ﾟ)收不了信了哇';}catch(e){letterOpen=false;$('letter-status').textContent='收信狀態讀取失敗，請稍後再試。';}finally{$('letter-send').disabled=!letterOpen||letterBusy;}
}
$('letter-body').addEventListener('input',()=>{$('letter-count').textContent=$('letter-body').value.length+' / 1000';});
$('letter-form').onsubmit=async e=>{e.preventDefault();if(letterBusy||!letterOpen)return;const body=$('letter-body').value.trim();if(!body){$('letter-feedback').textContent='請填寫信件內容';return;}letterBusy=true;$('letter-send').disabled=true;$('letter-feedback').textContent='寄送中…';try{await wishSession();const {error}=await db.rpc('submit_letter',{p_nickname:$('letter-name').value,p_body:body});if(error)throw error;e.target.reset();$('letter-count').textContent='0 / 1000';$('letter-feedback').textContent='寄信成功！謝謝你的來信。';}catch(e){$('letter-feedback').textContent=e.message||'寄信失敗，請稍後再試。';}finally{letterBusy=false;$('letter-send').disabled=!letterOpen;refreshLetters();}};
setInterval(()=>{if(!document.hidden)refreshLetters();},15000);

// Drawer navigation
(()=>{const drawer=document.getElementById('drawer'), toggle=document.getElementById('drawer-toggle'), shade=document.getElementById('drawer-shade'), close=document.getElementById('drawer-close');
function setDrawer(open){drawer.classList.toggle('open',open);drawer.inert=!open;shade.hidden=!open;toggle.setAttribute('aria-expanded',String(open));document.body.classList.toggle('drawer-open',open);if(open)close.focus();else toggle.focus({preventScroll:true});}
toggle.addEventListener('click',()=>setDrawer(!drawer.classList.contains('open')));close.addEventListener('click',()=>setDrawer(false));shade.addEventListener('click',()=>setDrawer(false));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer.classList.contains('open'))setDrawer(false);});
drawer.querySelectorAll('.expand-group').forEach(b=>b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));b.textContent=open?'▵':'▿';document.getElementById(b.getAttribute('aria-controls')).hidden=!open;}));
playlistButtons.forEach(b=>b.addEventListener('click',()=>{setDrawer(false);window.scrollTo(0,0);}));drawer.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>{const target=b.dataset.jump;drawer.querySelector('[data-status="'+(target==='wish-heading'?'許願池':'點歌清單')+'"]').click();requestAnimationFrame(()=>document.getElementById(target).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));}));})();
