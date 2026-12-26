function heavy(text){
 return text.replace(/[a-zA-Z0-9]/g,c=>{
 const n=c.charCodeAt(0);
 return String.fromCodePoint(n+(n>=97?0x1d5ee-97:n>=65?0x1d5d4-65:0x1d7ec-48));
 });
}
function format(html,mode){
 const wa=mode==='wa',bold=mode==='fb';
 const root=document.createElement('template');
 root.innerHTML=html;
 const tree=root.content;
 tree.querySelectorAll('button,script,style,svg,textarea,nav,iframe,object,form,[hidden],[aria-hidden=true],.sr-only,[data-testid*=citation],.katex-html,annotation').forEach(e=>e.remove());
 const clean=s=>s.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 const codes=[];
 function walk(e,depth=0,styles=''){
  if(e.nodeType===3)return e.data.replace(/[\s\u00a0]+/g,' ').replace(/[\u200b\ufeff]/g,'');
  if(e.nodeType!==1&&e.nodeType!==11)return '';
  const tag=e.localName;
  const kids=(s=styles,d=depth)=>Array.from(e.childNodes,x=>walk(x,d,s)).join('');
  if(tag==='br')return '\n';
  if(tag==='hr')return '\n\n';
  if(tag==='pre'){
   const v=(e.querySelector('code')||e).textContent.replace(/\n+$/,'');
   codes.push(wa?'\x60\x60\x60'+v+'\x60\x60\x60':v);
   return '\n\n\u0001'+(codes.length-1)+'\u0002\n\n';
  }
  if(tag==='code')return wa?'\x60'+e.textContent+'\x60':e.textContent;
  if(tag==='a'){
   const label=kids().trim(),url=e.getAttribute('href')||'';
   return /^https?:\/\//i.test(url)&&!label.includes(url)&&label!==url.replace(/^https?:\/\//,'').replace(/\/$/,'') ? (label?label+' — ':'')+url:label;
  }
  if(tag==='ol'||tag==='ul'){
   let i=Number(e.getAttribute('start')||1);
   return (depth?'\n':'\n\n')+Array.from(e.children).filter(li=>li.localName==='li').map(li=>{
    const prefix=tag==='ol'?(i++)+'. ':depth?'◦ ':'• ';
    const body=Array.from(li.childNodes,x=>walk(x,depth+1,styles)).join('').trim().replace(/[ \t]*\n(?:[ \t]*\n)+/g,'\n');
    return '  '.repeat(depth)+prefix+body;
   }).join('\n')+(depth?'\n':'\n\n');
  }
  if(tag==='table'){
   const rows=[...e.rows].map(row=>[...row.cells].map(cell=>clean(walk(cell))));
   const header=e.querySelector('th')?rows.shift():null;
   return '\n\n'+rows.map(row=>header?row.map((c,i)=>(header[i]?header[i]+': ':'')+c).join('\n'):row.join(' · ')).join('\n\n')+'\n\n';
  }
  const heading=/^h[1-6]$/.test(tag);
  const mark=heading||tag==='b'||tag==='strong'?'*':tag==='em'||tag==='i'?'_':tag==='del'||tag==='s'?'~':'';
  if(mark){
   let t=kids(styles+mark);
   if(!styles.includes(mark)&&t.trim()){
    if(wa)t=t.split('\n').map(l=>l.trim()?l.replace(/^(\s*)(.*?)(\s*)$/,(_,a,v,b)=>a+mark+v+mark+b):l).join('\n');
    else if(bold&&mark==='*')t=t.split(/(https?:\/\/\S+|\S+@\S+|[#@]\S+)/g).map((p,i)=>i%2?p:heavy(p)).join('');
   }
   return heading?'\n\n'+t+'\n\n':t;
  }
  const t=kids();
  if(tag==='blockquote')return '\n\n'+clean(t).split('\n').map(l=>'> '+l).join('\n')+'\n\n';
  if(tag==='p'||tag==='section'||tag==='article'||tag==='div')return '\n\n'+t.trim()+'\n\n';
  return t;
 }
 return clean(walk(tree)).replace(/\u0001(\d+)\u0002/g,(_,n)=>codes[n]??'');
}
