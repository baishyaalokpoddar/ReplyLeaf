function capture(){
 const replies=[...document.querySelectorAll('[data-message-author-role="assistant"]')].filter(e=>e.getClientRects().length && !e.closest('[hidden],[aria-hidden=true]'));
 const selected=getSelection();
 const items=[];
 for(const reply of replies.reverse()){
  const blocks=[...reply.querySelectorAll('.markdown,[data-message-content]')].filter(b=>b.getClientRects().length&&!b.parentElement.closest('.markdown,[data-message-content]')&&!b.closest('details'));
  const roots=blocks.length?blocks:[reply];
  const html=roots.map(r=>r.outerHTML).join('');
  if(!roots.some(r=>r.textContent.trim()))continue;
  if(selected?.rangeCount&&!selected.isCollapsed&&reply.contains(selected.anchorNode)&&reply.contains(selected.focusNode)){
    const range=selected.getRangeAt(0),div=document.createElement('div');
    div.append(range.cloneContents());
    let p=range.commonAncestorContainer;
    if(p.nodeType===3)p=p.parentElement;
    for(;p&&p!==reply;p=p.parentElement)if(p.matches('strong,b,i,em,h1,h2,h3,h4,h5,h6,del,s,code')){
      const wrap=document.createElement(p.localName);wrap.append(...div.childNodes);div.append(wrap);
    }
    items.unshift({html:div.innerHTML,label:'Selected text'});
  }
  if(items.filter(i=>!i.label).length<25)items.push({html});
 }
 return items;
}
capture();
