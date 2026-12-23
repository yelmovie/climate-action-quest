/** Runs in the page: true when a word of the element leaves the screen or the box of an ancestor that hides what sticks out.
 *  Pictures may stick out of their buttons, so scrollWidth says nothing here. Use: page.addInitScript(`window.cutText=${cutText}`). */
export function cutText(el){
 const words=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=document.createRange();
 while(words.nextNode()){
  const text=words.currentNode;if(!text.data.trim()||text.parentElement.closest('.st-hidden,.sr-only'))continue;
  range.selectNodeContents(text);
  for(const q of range.getClientRects()){
   if(!q.width)continue;if(q.left<-1||q.right>innerWidth+1||q.top<-1||q.bottom>innerHeight+1)return true;
   for(let p=text.parentElement;p&&p!==document.body;p=p.parentElement){if(getComputedStyle(p).overflow==='visible')continue;const b=p.getBoundingClientRect();if(q.left<b.left-2||q.right>b.right+2||q.top<b.top-3||q.bottom>b.bottom+3)return true;}
  }
 }
 return false;
}
