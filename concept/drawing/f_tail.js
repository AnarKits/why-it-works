let popKey=null,popBy=null;
function unpop(back){const d=document.getElementById('pop');if(d){d.remove();if(back&&popBy&&popBy.isConnected)popBy.focus({preventScroll:true})}popKey=popBy=null}
function showPop(key,html,label,r,by){unpop();if(!html)return;const d=document.createElement('div');d.id='pop';d.setAttribute('role','dialog');d.setAttribute('aria-label',label+', in the game’s own words');d.innerHTML=`<button class="x" data-x aria-label="Close">×</button>${html}`;document.body.append(d);
 const W=d.offsetWidth,H=d.offsetHeight,vw=document.documentElement.clientWidth;let x=Math.min(Math.max(12,(r.left+r.right)/2-W/2),vw-W-12),y=r.bottom+8;if(by)x=Math.min(Math.max(12,r.left),vw-W-12);if(y+H>innerHeight-8&&r.top-H-8>0)y=r.top-H-8;d.style.left=x+scrollX+'px';d.style.top=y+scrollY+'px';popKey=key;popBy=by||null;d.querySelector('.x').focus({preventScroll:true})}
function pop(b){if(popKey===b){unpop();return}showPop(b,card(b.dataset.w),b.dataset.w,b.getBoundingClientRect(),b)}
function popNode(i){showPop('n'+i,nodeCard(i),TREE.n[i][3],nodeRect(i),null)}
document.addEventListener('click',e=>{if(!document.getElementById('pop'))return;if(e.target.closest('[data-x]'))unpop(true);else if(!e.target.closest('#pop,[data-w],#tsvg,[data-tstep]'))unpop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')unpop(true)});
// the tree: drag with a mouse, tap or click a passive to read it
const tk=s=>Math.min(s.clientWidth/tv.w,s.clientHeight/tv.h);
let drag=null,justDragged=false;
app.addEventListener('pointerdown',e=>{const s=e.target.closest('#tsvg');if(!s||e.pointerType!=='mouse'||e.button)return;drag={x:e.clientX,y:e.clientY,vx:tv.x,vy:tv.y,moved:false};s.setPointerCapture(e.pointerId)});
app.addEventListener('pointermove',e=>{if(!drag)return;const s=document.getElementById('tsvg'),k=tk(s),dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)+Math.abs(dy)>4){drag.moved=true;s.classList.add('drag');unpop()}if(drag.moved){tv.x=drag.vx-dx/k;tv.y=drag.vy-dy/k;treeFix()}});
const dragEnd=()=>{if(!drag)return;const s=document.getElementById('tsvg');s&&s.classList.remove('drag');const m=drag.moved;drag=null;if(m){justDragged=true;setTimeout(()=>{justDragged=false},0)}};
app.addEventListener('pointerup',dragEnd);app.addEventListener('pointercancel',dragEnd);
app.addEventListener('click',e=>{const s=e.target.closest('#tsvg');if(!s||justDragged)return;const m=s.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()),lim=26/tk(s);let best=null,bd=lim*lim;
 TREE.n.forEach((x,i)=>{const d=(x[0]-p.x)**2+(x[1]-p.y)**2;if(d<bd){bd=d;best=i}});tsel=best;ring();if(best===null)unpop();else popNode(best)});
window.TREE_PEEK=k=>TREE.n[TREE.p[k][1][0]];
