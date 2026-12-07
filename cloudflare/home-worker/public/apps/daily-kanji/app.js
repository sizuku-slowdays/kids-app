const root=document.getElementById('main'),status=document.getElementById('status'),tabs=document.getElementById('tabs');
// Resolve from the app directory so HOME mounting cannot add /wagaya twice.
const appDirectory=new URL('./',location.href),apiBase=new URL('../../api/daily-kanji',appDirectory).pathname,loginURL=new URL('../../login',appDirectory).pathname;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const ruby=(word,reading)=>{const n=el('ruby',word);n.append(el('rt',reading));return n;};
const button=(text,run,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=run;return b;};
const label=(word,reading)=>ruby(word,reading);
const fetchJSON=async(url,options)=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});if(r.status===401||(r.redirected&&new URL(r.url).pathname===loginURL)){location.replace(loginURL);throw Error('HOMEにログインしてください');}if(!(r.headers.get('Content-Type')||'').includes('application/json'))throw Error('データを読みこめませんでした。HOMEからもう一度ひらいてください。');const d=await r.json();if(!r.ok)throw Error(d.error||'保存できませんでした。もう一度ためしてください');return d;};
let data,catalog,byChar,view='today',index=0,group='',bookGrade='all',bookState='all',bookSearch='',bookPage=0,animationToken=0;
const strokeCache=new Map();
const gradeName=g=>g<=6?'小学'+g+'年生':'中学'+(g-6)+'年生';
const childGradeName=g=>g<=6?g+'ねんせい':'ちゅうがく'+(g-6)+'ねんせい';
async function api(path='',method='GET',body){return fetchJSON(apiBase+path+(group?'?household='+encodeURIComponent(group):''),{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});}
async function load(){status.textContent='よみこみ中…';try{data=await api();group=data.household_id;status.textContent='';if(data.guardian&&view==='today')view='family';index=Math.max(0,data.today?.characters.findIndex(c=>!data.today.confirmed.includes(c))||0);await render();}catch(e){status.textContent=e.message;}}
function setupTabs(){tabs.replaceChildren();for(const [key,text,read]of [['today','今日','きょう'],['book','図鑑','ずかん'],...(data.guardian?[['family','保護者','ほごしゃ']]:[])]){const b=button('',()=>{view=key;animationToken++;render().catch(e=>status.textContent=e.message);},view===key?'active':'');b.append(label(text,read));tabs.append(b);}}
async function render(){setupTabs();root.replaceChildren();animationToken++;if(view==='family')return family();if(view==='book')return book();return today();}
function noProfile(){const box=el('section',undefined,'panel');box.append(el('h2','がくねんを せっていしてね'),el('p','おうちの人のHOMEから、このアプリをひらいて、あなたのがくねんをせっていしてもらおう。'));root.append(box);}
async function card(entry,container){
 const token=++animationToken,box=el('section',undefined,'panel');box.append(el('p',entry.grade+'ねんせいでならう かんじ','muted'));
 const stage=el('div',entry.character,'kanji-stage fallback'),progress=el('p','','stroke-status');stage.setAttribute('aria-label',entry.character+'の書き順');
 const replay=button('もういちど 書きじゅんを見る',()=>play(),'replay');replay.disabled=true;box.append(stage,progress,replay);
 const reading=el('div');for(const [title,values]of [['おんよみ',entry.on],['くんよみ',entry.kun]]){const row=el('div',undefined,'reading');row.append(el('small',title),el('span',values.length?values.join(' ・ '):'—'));reading.append(row);}box.append(reading);
 box.append(el('p','いみ','muted'));const meaning=el('p',undefined,'meaning');meaning.append(ruby(entry.meaning,entry.meaning_reading));box.append(meaning);
 box.append(el('p','つかいかた','muted'));const example=el('p',undefined,'example');example.append(ruby(entry.example,entry.example_reading));box.append(example);container.append(box);
 let paths=[];async function play(){const turn=++animationToken;for(const p of paths){p.getAnimations().forEach(a=>a.cancel());p.style.strokeDashoffset=p.getTotalLength();}if(!paths.length)return;replay.disabled=true;try{for(let i=0;i<paths.length;i++){if(turn!==animationToken)return;progress.textContent=(i+1)+' / '+paths.length+' かく';const p=paths[i],len=p.getTotalLength();if(matchMedia('(prefers-reduced-motion: reduce)').matches)p.style.strokeDashoffset=0;else{const a=p.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:650,fill:'forwards',easing:'ease-out'});await a.finished;}}if(turn===animationToken)progress.textContent=paths.length+'かく。できあがり！';}catch{}finally{replay.disabled=false;}}
 try{
  if(!strokeCache.has(entry.grade))strokeCache.set(entry.grade,fetchJSON('strokes-'+entry.grade+'.json').catch(e=>{strokeCache.delete(entry.grade);throw e;}));
  const map=await strokeCache.get(entry.grade);if(token!==animationToken)return box;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 109 109');svg.setAttribute('role','img');svg.setAttribute('aria-label',entry.character);
  for(const ghost of [true,false]){for(const d of map[entry.character]||[]){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',ghost?'#dbe9e0':'#284a43');p.setAttribute('stroke-width','3');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.append(p);if(!ghost)paths.push(p);}}
  if(!paths.length)throw Error('書き順データがありません');stage.classList.remove('fallback');stage.replaceChildren(svg);for(const p of paths){const length=p.getTotalLength();p.style.strokeDasharray=String(length);p.style.strokeDashoffset=String(length);}await play();
 }catch(e){progress.textContent='書きじゅんを読みこめません。もう一度ひらいてね。';replay.disabled=true;}
 return box;
}
async function today(){
 if(!data.profile)return noProfile();if(!data.today){root.append(el('p','子どものHOMEでひらくと、今日の3文字が出ます。'));return;}
 const t=data.today,steps=el('div',undefined,'steps');t.characters.forEach((c,i)=>steps.append(button(t.confirmed.includes(c)?'✓ '+(i+1):String(i+1),()=>{index=i;render().catch(e=>status.textContent=e.message);},' '+(i===index?'active':t.confirmed.includes(c)?'done':''))));root.append(steps);
 root.append(el('p',childGradeName(data.profile.current_grade)+' / 1〜'+data.range_upper+'ねんせいの'+data.pool_size+'もじから','muted'));
 if(t.confirmed.length===3){const win=el('section',undefined,'panel congrats');win.append(el('div','🌱 ✨ 🌸','mascot'));const h=el('h2');h.append(ruby('今日','きょう'),'の',ruby('漢字','かんじ'),'クリア！');win.append(h,el('p','3つ、たしかめたね。きょうはここまででOK！'),button('ずかんを見る',()=>{view='book';render();}));root.append(win);}
 const c=t.characters[index],entry=byChar.get(c);if(!entry){status.textContent='教材を読み直してください';return;}
 // Append actions before awaiting animation, so learning never waits for it.
 const holder=el('div');root.append(holder);const actions=el('div',undefined,'actions');root.append(actions);
 actions.append(button('←',()=>{index=(index+2)%3;render();}));const confirm=button(t.confirmed.includes(c)?'おぼえた ✓':'覚えた！',async()=>{confirm.disabled=true;status.textContent='ほぞん中…';try{data=await api('/confirm','POST',{day:data.day,character:c});status.textContent='ほぞんできたよ！';if(data.today.confirmed.length<3)index=data.today.characters.findIndex(x=>!data.today.confirmed.includes(x));await render();}catch(e){status.textContent=e.message;confirm.disabled=false;}},'primary');confirm.replaceChildren(t.confirmed.includes(c)?el('span','おぼえた ✓'):ruby('覚えた！','おぼえた'));confirm.disabled=t.confirmed.includes(c);actions.append(confirm,button('→',()=>{index=(index+1)%3;render();}));await card(entry,holder);
}
function book(){
 if(!data.profile)return noProfile();const learned=new Map(data.mastery.map(r=>[r.character,r]));const box=el('section',undefined,'panel');const title=el('h2');title.append(ruby('漢字','かんじ'),'ずかん');box.append(title,el('p',learned.size+'文字を おぼえたよ 🌱','muted'));
 const filters=el('div',undefined,'filters'),select=el('select');select.setAttribute('aria-label','学年');for(const g of ['all',1,2,3,4,5,6])select.add(new Option(g==='all'?'すべての学年':g+'年生',g));select.value=bookGrade;select.onchange=()=>{bookGrade=select.value;bookPage=0;render();};const state=el('select');state.setAttribute('aria-label','覚えた漢字');for(const [v,n]of [['all','ぜんぶ'],['learned','おぼえた'],['new','これから']])state.add(new Option(n,v));state.value=bookState;state.onchange=()=>{bookState=state.value;bookPage=0;render();};const search=el('input');search.type='search';search.placeholder='漢字・よみで さがす';search.setAttribute('aria-label','漢字・読みで検索');search.value=bookSearch;search.oninput=()=>{bookSearch=search.value;bookPage=0;paint();};filters.append(select,state,search);box.append(filters);const grid=el('div',undefined,'book-grid'),pager=el('div',undefined,'pager');box.append(grid,pager);root.append(box);
 function paint(){const entries=catalog.entries.filter(x=>(bookGrade==='all'||x.grade===Number(bookGrade))&&(bookState==='all'||bookState==='learned'&&learned.has(x.character)||bookState==='new'&&!learned.has(x.character))&&(!bookSearch||[x.character,...x.on,...x.kun,x.example_reading].some(v=>v.includes(bookSearch))));grid.replaceChildren();pager.replaceChildren();const pages=Math.max(1,Math.ceil(entries.length/60));bookPage=Math.min(bookPage,pages-1);for(const x of entries.slice(bookPage*60,(bookPage+1)*60)){const b=button(x.character,async()=>{document.getElementById('detail-content').replaceChildren();document.getElementById('detail').showModal();const container=document.getElementById('detail-content'),known=learned.get(x.character);if(known){container.append(el('p',known.first_learned_day+'に おぼえたよ','muted'));if(!data.guardian)api('/review','POST',{character:x.character}).catch(e=>status.textContent=e.message);}await card(x,container);},learned.has(x.character)?'learned':'');b.setAttribute('aria-label',x.character+' '+(learned.has(x.character)?'覚えた':'これから'));b.append(el('small',learned.has(x.character)?'✓':'これから'));grid.append(b);}if(!entries.length)grid.append(el('p','みつからなかったよ'));const prev=button('まえ',()=>{bookPage--;paint();});prev.disabled=bookPage===0;const next=button('つぎ',()=>{bookPage++;paint();});next.disabled=bookPage===pages-1;pager.append(prev,el('p',(bookPage+1)+' / '+pages),next);}
 paint();
}
async function family(){
 const result=await api('/family');if(view!=='family'||result.household_id!==group)return;const box=el('section',undefined,'panel');box.append(el('h2','姉妹の学習記録'),el('p',result.day,'muted'));
 const groups=el('select');groups.setAttribute('aria-label','家庭');result.groups.forEach(g=>groups.add(new Option(g.name,g.id)));groups.value=group;groups.onchange=()=>{group=groups.value;load();};box.append(groups,el('p',result.school_year+'年度。自動進級は毎年4月1日から。今日の3文字は、学年を変えてもその日は変わりません。','muted'));
 if(!result.children.length)box.append(el('p','HOMEで子どものアカウントを紐づけてから設定してください。'));
 for(const c of result.children){const row=el('section',undefined,'family-row');row.append(el('h2',c.display_name),el('p',c.mastered+'文字 / 今日 '+(c.today?.confirmed.length||0)+' / 3','muted'));const form=el('form'),grade=el('select');grade.setAttribute('aria-label',c.display_name+'の学年');for(let g=1;g<=9;g++)grade.add(new Option(gradeName(g),g));grade.value=c.profile?.current_grade||2;const auto=el('input');auto.type='checkbox';auto.checked=c.profile?!!c.profile.auto_advance:true;const autoLabel=el('label','毎年4月に自動進級');autoLabel.prepend(auto);const submit=el('button','学年を保存','primary');submit.type='submit';form.append(grade,autoLabel,submit);form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{await api('/profile','PUT',{user_id:c.user_id,grade:Number(grade.value),auto_advance:auto.checked});status.textContent='学年を保存しました';await load();}catch(err){status.textContent=err.message;submit.disabled=false;}};const todayTitle=el('h3','今日の3文字');row.append(todayTitle);
 if(c.today){
  const chars=el('div',undefined,'book-grid');
  for(const char of c.today.characters){
   const done=c.today.confirmed.includes(char);
   const tile=el('div',undefined,'reading');
   tile.append(el('strong',char),el('small',done?'覚えた ✓':'これから'));
   chars.append(tile);
  }
  row.append(chars);
 }else row.append(el('p','学年を設定すると、今日の3文字が表示されます。','muted'));
 const learned=el('details');
 learned.append(el('summary','覚えた漢字（'+c.mastered+'文字）'));
 if(c.mastery.length){
  const list=el('ul');
  for(const item of c.mastery)list.append(el('li',item.character+'　'+item.first_learned_day+' に覚えた'));
  learned.append(list);
 }else learned.append(el('p','まだ「覚えた」の記録はありません。','muted'));
 const settings=el('details');settings.append(el('summary','学年設定'),form);settings.open=!c.profile;
 row.append(learned,settings);if(c.history.length){const d=el('details'),list=el('div',undefined,'history');d.append(el('summary','最近の学習を見る'));for(const h of c.history)list.append(el('p',h.study_day+'　'+h.character+'　'+(h.kind==='review'?'復習':'今日の確認')));d.append(list);row.append(d);}box.append(row);}root.append(box);
}
document.getElementById('close').onclick=()=>document.getElementById('detail').close();document.getElementById('detail').addEventListener('close',()=>animationToken++);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
let lastDay='';setInterval(()=>{if(!data||document.hidden)return;const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10);if(data.day!==day&&lastDay!==day){lastDay=day;load();}},30000);
try{catalog=await fetchJSON('catalog.json');byChar=new Map(catalog.entries.map(x=>[x.character,x]));await load();}catch(e){status.textContent=e.message;root.replaceChildren(button('もう一度よみこむ',()=>location.reload()));}
