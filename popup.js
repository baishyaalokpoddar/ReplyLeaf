'use strict';
const $=id=>document.getElementById(id), names={wa:'WhatsApp',fb:'Facebook',plain:'Plain text'};
let mode='wa', saved=[], replies=[], active;
const say=t=>$('status').textContent=t;
function count(){$('count').textContent=Array.from($('draft').value).length+' characters'}
function show(m){
 mode=m;
 for(const k in names)$(k).setAttribute('aria-pressed',String(m===k));
 $('draft').value=active[m];count();
 $('hint').textContent={wa:'Single *marks* tell WhatsApp to show bold. Paste the text with the marks included.',fb:'Bold uses special letters for English and digits. Choose Plain text for standard, accessible lettering.',plain:'Keeps bullets, links and line breaks without bold styling.'}[m];
 $('copy').textContent=m==='plain'?'Copy plain text':'Copy for '+names[m];
}
function load(i){active=replies[i];$('source').value=i;show(mode);say('')}
function add(r,title){$('source').add(new Option(title,replies.length));replies.push(r)}
function shelf(open){
 $('shelf').hidden=!open;$('editor').hidden=open;
 $('library').textContent=open?'← Back':'Saved ('+saved.length+')';say('');
 if(open){$('search').value='';draw()}
}
async function persist(next){
 try{await chrome.storage.local.set({saved:next});saved=next;return true}
 catch{say('Storage unavailable or full. Export a backup and clear old replies.');return false}
}
function draw(){
 const list=$('list');list.replaceChildren();
 for(const r of saved){
  if(!Object.keys(names).some(k=>r[k].toLowerCase().includes($('search').value.toLowerCase())))continue;
  const row=document.createElement('div'),open=document.createElement('button'),del=document.createElement('button'),time=document.createElement('small');
  row.className='entry';open.textContent=r[r.mode].trim().split('\n')[0];time.textContent=names[r.mode]+' · '+new Date(r.date).toLocaleString();open.append(time);
  open.onclick=()=>{add({...r},'Saved · '+r[r.mode].slice(0,36));mode=r.mode;load(replies.length-1);shelf(false)};
  del.textContent='Delete';del.onclick=async()=>{if(del.textContent==='Delete'){del.textContent='Confirm';return}if(await persist(saved.filter(x=>x!==r)))draw()};
  row.append(open,del);list.append(row);
 }
 if(!list.children.length)list.textContent=saved.length?'No matches.':'Choose Save reply to keep a response here.';
}
$('library').onclick=()=>shelf($('shelf').hidden);
$('search').oninput=draw;
$('draft').oninput=()=>{active[mode]=$('draft').value;count();say('')};
$('source').onchange=()=>load(Number($('source').value));
for(const k in names)$(k).onclick=()=>{show(k);say('');chrome.storage.local.set({mode:k})};
$('copy').onclick=async()=>{
 const text=$('draft').value;
 if(!text.trim())return say('Choose a reply or enter text first.');
 try{await navigator.clipboard.writeText(text);say('Copied. Paste with Ctrl + V or ⌘ + V.')}
 catch{$('draft').select();say('Press Ctrl + C or ⌘ + C to copy the selected text.')}
};
$('save').onclick=async()=>{
 if(!active[mode].trim())return say('Enter text first.');
 const entry={...active,mode,date:Date.now()};
 if(await persist([entry,...saved.filter(x=>!Object.keys(names).every(k=>x[k]===entry[k]))])){
  $('library').textContent='Saved ('+saved.length+')';say('Saved on this device. Each format keeps its own edits.');
 }
};
$('backup').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:'application/json'}));a.download='ReplyLeaf-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
$('restore').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return;$('file').value='';
 try{
  if(f.size>11000000)throw Error();
  const rows=JSON.parse(await f.text());
  if(!Array.isArray(rows)||!rows.every(x=>Object.hasOwn(names,x.mode)&&Number.isFinite(x.date)&&Object.keys(names).every(k=>typeof x[k]==='string')))throw Error();
  const next=new Map(saved.map(r=>[JSON.stringify([r.wa,r.fb,r.plain]),r]));
  for(const {wa,fb,plain,mode,date} of rows)next.set(JSON.stringify([wa,fb,plain]),{wa,fb,plain,mode,date});
  if(await persist([...next.values()].sort((a,b)=>b.date-a.date))){draw();say('Backup imported.')}
 }catch{say('Choose a valid ReplyLeaf backup up to 11 MB.')}
};
async function init(){
 const prefs=await chrome.storage.local.get(['mode','saved']);
 saved=prefs.saved||[];if(Object.hasOwn(names,prefs.mode))mode=prefs.mode;shelf(false);
 try{
  const [t]=await chrome.tabs.query({active:true,currentWindow:true});
  if(['chatgpt.com','chat.openai.com','www.chatgpt.com'].includes(new URL(t.url).hostname)){
   const [{result}]=await chrome.scripting.executeScript({target:{tabId:t.id},files:['capture.js']});
   let n=0;
   for(const {html,label} of result){
    const r={wa:format(html,'wa'),fb:format(html,'fb'),plain:format(html,'plain')};
    if(!r.plain)continue;
    add(r,(label||(++n===1?'Latest reply':'Earlier reply '+(n-1)))+' · '+r.plain.replace(/\s+/g,' ').slice(0,38));
   }
  }
 }catch(e){console.warn(e)}
 add({wa:'',fb:'',plain:''},'New blank draft');load(0);
 if(replies.length===1)say('Open a finished ChatGPT reply or choose Saved.');
}
init();
