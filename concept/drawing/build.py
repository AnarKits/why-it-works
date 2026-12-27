import os
D=os.path.dirname(os.path.abspath(__file__))+'/'
src=open(D+'page.html').read()
def cut(a,b,new):
    global src
    i=src.index(a); j=src.index(b,i); src=src[:i]+new+src[j:]
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(a[:70],src.count(a)); src=src.replace(a,b)
rep("KEY='wiw-concept-3'","KEY='wiw-concept-5'")
rep("let st={have:[]},kind=","let st={have:[],lv:65},kind=")
rep("if(Array.isArray(s.have))st.have=s.have}","if(Array.isArray(s.have))st.have=s.have;if([41,52,65].includes(s.lv))st.lv=s.lv}")
cut("const T=(id,min)=>","const GL={",'/*DATA*/\n'+open(D+'f_defs.js').read())
cut("function comet(){","const monarch=()=>",open(D+'f_comet.js').read())
rep("['It gives you','a skill of its own, Holyflame Link. Use it on a minion to link the two of you']","['It gives you',`a skill of its own, ${w('Holyflame Link')}. Use it on a minion to link the two of you`]")
rep("""<span class="name"><i class="g gem"></i>${x[0]}</span><span class="sub">${x[2]}</span>""","""<span class="name"><i class="g gem"></i>${WORDS[x[0]]?w(x[0]):x[0]}</span><span class="sub">${x[2]}</span>""")
rep("<p><strong>We show the way there.</strong> poe.ninja shows what people ended up with. We show what to do next, and why.</p>","<p><strong>You can check us.</strong> Open a step to see the sum behind its number. Tap a name to read it in the game’s own words.</p>\n <p><strong>We show the way there.</strong> poe.ninja shows what people ended up with. We show what to do next, and why.</p>")
rep("app.innerHTML=h==='comet'?comet():h==='monarch'?monarch():h==='how'?how():h.startsWith('later/')?later(x):home();wire();save();","unpop();app.innerHTML=h==='comet'?comet():h==='monarch'?monarch():h==='how'?how():h.startsWith('later/')?later(x):home();wire();treeFix();save();")
rep(" if('items' in d){kind='Unique items';find='';return}",""" if('items' in d){kind='Unique items';find='';return}
 if(d.w){pop(b);return}
 if(d.lv){st.lv=+d.lv;draw();app.querySelector(`[data-lv="${st.lv}"]`).focus({preventScroll:true});return}
 if(d.tz){const f=d.tz==='in'?.7:1.4;if(d.tz==='fit'){tv=null;tsel=null}else tv={x:tv.x+tv.w*(1-f)/2,y:tv.y+tv.h*(1-f)/2,w:tv.w*f,h:tv.h*f};treeFix();return}
 if('tstep' in d){const k=+d.tstep;tv=fit(TREE.p[k][1],620);tsel=TREE.p[k][1][0];treeFix();if(!b.closest('.tsteps'))document.getElementById('s-treebox').scrollIntoView({block:'center'});popNode(tsel);return}""")
rep("addEventListener('hashchange',()=>{open=null;draw(true)});draw();","addEventListener('hashchange',()=>{open=null;draw(true)});addEventListener('resize',treeFix);\n"+open(D+'f_tail.js').read()+"draw();")
rep("the other names are there to browse.","the other names are there to browse. Tap a dotted name to read it in the game’s own words.")
out=src.replace('/*DATA*/',open(D+'data.js').read())
open(D+'index.html','w').write(out); print('built',len(out))
