/* ভাইরাল কার্ড মোড — গল্প/কাপল/বছর/উৎসব/জনপ্রিয়/ম্যাপ/স্ট্যাম্প/সূর্যাস্ত/বাজেট/ব্যাজ/র‍্যাংক
   লোগো ও vromonargolpo.com লক — ইউজার বদলাতে/মুছতে পারবে না, বাকি সব এডিটযোগ্য।
   সেভ করলে হিস্ট্রি অ্যাকাউন্টে থাকে (লগইন থাকলে Firestore, না থাকলে এই ডিভাইসে)। */
(function(){
"use strict";
var cv=document.getElementById('pcCanvas'); if(!cv) return;
var ctx=cv.getContext('2d');
var BRAND='vromonargolpo.com';
var BN='০১২৩৪৫৬৭৮৯';
function bn(n){return String(n).replace(/\d/g,function(d){return BN[d];});}
var MONTHS=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
function $(id){return document.getElementById(id);}
function val(id,d){var e=$(id);return e&&e.value.trim()?e.value.trim():(d||'');}
function dateObj(){var v=val('pcDate');var d=v?new Date(v+'T12:00:00'):new Date();return isNaN(d)?new Date():d;}
function dateBn(){var d=dateObj();return bn(d.getDate())+' '+MONTHS[d.getMonth()]+' '+bn(d.getFullYear());}
function monthYearBn(){var d=dateObj();return MONTHS[d.getMonth()]+' '+bn(d.getFullYear());}
var BASE=/\/en\//.test(location.pathname)?'../':'';
var IS_EN=document.documentElement.lang==='en';
var logo=new Image(); logo.src=BASE+(document.documentElement.lang==='en'?'images/logo-english-transparent.png':'images/logo-transparent.png');
var logoWhite=null;
logo.onload=function(){try{var c=document.createElement('canvas');c.width=logo.naturalWidth;c.height=logo.naturalHeight;var x=c.getContext('2d');x.drawImage(logo,0,0);var im=x.getImageData(0,0,c.width,c.height),p=im.data;for(var i=0;i<p.length;i+=4){if(p[i+3]>10&&p[i]<60&&p[i+1]<60&&p[i+2]<60){p[i]=p[i+1]=p[i+2]=255;}}x.putImageData(im,0,0);logoWhite=c;}catch(e){} draw();};
var userImg=null;
var fileEl=$('pcFile');
if(fileEl)fileEl.addEventListener('change',function(){var f=fileEl.files&&fileEl.files[0];if(!f)return;var u=URL.createObjectURL(f);var im=new Image();im.onload=function(){userImg=im;draw();};im.src=u;});
var sample=new Image(); sample.src=BASE+'images/home-cover.jpg'; sample.onload=function(){draw();};

var MODES=[
 ['poster','🖼️ পোস্টার কার্ড'],['story','✍️ গল্প কার্ড'],['couple','💑 কাপল/বন্ধু'],
 ['year','📅 আমার ভ্রমণ বছর'],['festival','🎉 উৎসব থিম'],['popular','📍 জনপ্রিয় জায়গা'],
 ['map','🗺️ জেলা চেক-ইন ম্যাপ'],['stamp','🛂 পাসপোর্ট স্ট্যাম্প'],['sun','🌅 সূর্যোদয়/সূর্যাস্ত'],
 ['budget','💰 বাজেট চ্যালেঞ্জ'],['badge','🏅 ৬৪ জেলা ব্যাজ'],['rank','🏆 বন্ধুদের র‍্যাংক']];
var mode='poster', festival='eid', stampSel=0, sunKind='sunset';
var POPULAR=[['কক্সবাজার','কক্সবাজার, বাংলাদেশ'],['সেন্ট মার্টিন','সেন্ট মার্টিন, কক্সবাজার'],['বান্দরবান','বান্দরবান, বাংলাদেশ'],['সুন্দরবন','সুন্দরবন, খুলনা'],['শ্রীমঙ্গল','শ্রীমঙ্গল, মৌলভীবাজার'],['রাঙামাটি','রাঙামাটি, বাংলাদেশ'],['কুয়াকাটা','কুয়াকাটা, পটুয়াখালী'],['সিলেট','সিলেট, বাংলাদেশ'],['রাঙামাটি শহর','রাঙামাটি, বাংলাদেশ'],['টাঙ্গুয়ার হাওর','সুনামগঞ্জ, বাংলাদেশ'],['জাফলং','সিলেট, বাংলাদেশ'],['ঢাকা','ঢাকা, বাংলাদেশ']];
var STAMPS=[['কক্সবাজার','COX’S BAZAR','🌊','#0d47a1'],['সেন্ট মার্টিন','SAINT MARTIN','🌴','#00838f'],['সুন্দরবন','SUNDARBANS','⛵','#2e7d32'],['কুয়াকাটা','KUAKATA','🌅','#e65100'],['শ্রীমঙ্গল','SREEMANGAL','🍃','#33691e'],['জাফলং','JAFLONG','🏔️','#1565c0'],['বিছানাকান্দি','BICHANAKANDI','💧','#0277bd'],['টাঙ্গুয়ার হাওর','TANGUAR HAOR','🛶','#00695c'],['রাঙামাটি','RANGAMATI','⛰️','#4527a0'],['কাপ্তাই লেক','KAPTAI LAKE','🚤','#283593'],['লালবাগ কেল্লা','LALBAGH FORT','🏰','#6a1b9a'],['আহসান মঞ্জিল','AHSAN MANZIL','🏛️','#ad1457'],['ষাট গম্বুজ','SIXTY DOME','🕌','#4e342e'],['পাহাড়পুর','PAHARPUR','🧱','#bf360c'],['মহাস্থানগড়','MAHASTHANGARH','🏺','#5d4037'],['কান্তজিউ মন্দির','KANTANAGAR','🛕','#c62828'],['হার্ডিঞ্জ ব্রিজ','HARDINGE BRIDGE','🌉','#37474f'],['উত্তরা গণভবন','UTTARA GANABHABAN','🏯','#006064'],['পতেঙ্গা','PATENGA','⚓','#01579b'],['নিঝুম দ্বীপ','NIJHUM DWIP','🦌','#1b5e20']];
var FEST={eid:{t:'ঈদ মোবারক',c1:'#004d40',c2:'#00796b',a:'#ffd54f',i:'🌙'},boishakh:{t:'শুভ নববর্ষ',c1:'#7f0000',c2:'#c62828',a:'#ffb74d',i:'🌼'},winter:{t:'শীতের ছুটি',c1:'#0d2a54',c2:'#1565c0',a:'#b3e5fc',i:'❄️'}};

/* ---- UI ---- */
var form=document.querySelector('.pc-form');
var sec=document.createElement('div');sec.className='pc-sec';sec.id='vcSec';
sec.innerHTML='<div class="pc-sec-head"><span class="pc-step">★</span><div><h2>কার্ডের ধরন বেছে নিন</h2><p>পোস্টার ছাড়াও গল্প, স্ট্যাম্প, ম্যাপ, ব্যাজসহ সব ভাইরাল মোড।</p></div></div>'+
'<div class="pc-chips" id="vcModes" role="group" aria-label="কার্ডের ধরন"></div>'+
'<div id="vcExtra" style="margin-top:16px"></div>'+
'<div class="pc-field" style="margin-top:16px"><span class="pc-label">💾 আমার কার্ড হিস্ট্রি</span><p class="pc-hint" id="vcHistNote">কার্ড ডাউনলোড/শেয়ার করলেই হিস্ট্রিতে সেভ হবে। লগইন থাকলে অ্যাকাউন্টে থাকবে।</p><div class="pc-chips" id="vcHistory"></div></div>';
if(form)form.insertBefore(sec,form.firstChild);
var modesEl=$('vcModes');
MODES.forEach(function(m){var b=document.createElement('button');b.type='button';b.className='pc-chip'+(m[0]==='poster'?' on':'');b.textContent=m[1];b.dataset.mode=m[0];
 b.onclick=function(){mode=m[0];modesEl.querySelectorAll('.pc-chip').forEach(function(x){x.classList.toggle('on',x===b);});renderExtra();draw();};modesEl.appendChild(b);});
function field(label,id,ph,v){return '<label>'+label+'<input type="text" id="'+id+'" placeholder="'+ph+'" value="'+(v||'')+'" maxlength="80"></label>';}
function renderExtra(){
 var e=$('vcExtra'),h='';
 if(mode==='couple')h=field('সঙ্গীর নাম','vcPartner','যেমন: প্রিয়জন','প্রিয়জন');
 if(mode==='year')h=field('বছর','vcYear','যেমন: ২০২৬',bn(new Date().getFullYear()))+field('জায়গার তালিকা (কমা দিয়ে)','vcPlaces','কক্সবাজার, সিলেট, সুন্দরবন','')+'<p class="pc-hint">খালি রাখলে অ্যাকাউন্টের ঘোরা জেলা থেকে আসবে।</p>';
 if(mode==='festival')h='<div class="pc-field"><span class="pc-label">উৎসব</span><div class="pc-chips" id="vcFest">'+[['eid','🌙 ঈদ'],['boishakh','🌼 পহেলা বৈশাখ'],['winter','❄️ শীতের ছুটি']].map(function(f){return '<button type="button" class="pc-chip'+(festival===f[0]?' on':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>';}).join('')+'</div></div>';
 if(mode==='popular')h='<div class="pc-field"><span class="pc-label">এক ক্লিকে জায়গা বেছে নিন</span><p class="pc-hint">⚠️ সাজেক ভ্যালি বর্তমানে পর্যটকদের জন্য বন্ধ এবং বান্দরবানের কিছু এলাকায় নিষেধাজ্ঞা আছে — যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ দেখুন।</p><div class="pc-chips" id="vcPop">'+POPULAR.map(function(p,i){return '<button type="button" class="pc-chip" data-i="'+i+'">📍 '+p[0]+'</button>';}).join('')+'</div></div>';
 if(mode==='stamp')h='<div class="pc-field"><span class="pc-label">স্ট্যাম্পের জায়গা (২০টা + নিজের লেখা জায়গাও হবে)</span><div class="pc-chips" id="vcStamps">'+STAMPS.map(function(s,i){return '<button type="button" class="pc-chip'+(stampSel===i?' on':'')+'" data-i="'+i+'">'+s[2]+' '+s[0]+'</button>';}).join('')+'</div><p class="pc-hint">স্ট্যাম্পে যাওয়ার মাস ও সাল থাকবে — তারিখ বদলালে মাস-সাল বদলাবে।</p></div>';
 if(mode==='sun')h='<div class="pc-field"><span class="pc-label">কোনটা?</span><div class="pc-chips" id="vcSun"><button type="button" class="pc-chip'+(sunKind==='sunrise'?' on':'')+'" data-s="sunrise">🌄 সূর্যোদয়</button><button type="button" class="pc-chip'+(sunKind==='sunset'?' on':'')+'" data-s="sunset">🌇 সূর্যাস্ত</button></div></div>';
 if(mode==='budget')h=field('মোট খরচ (টাকা)','vcBudgetTotal','যেমন: ৫০০০','৫০০০')+field('যাতায়াত / থাকা / খাওয়া','vcBudgetParts','২০০০ / ১৫০০ / ১৫০০','২০০০ / ১৫০০ / ১৫০০');
 if(mode==='rank')h=field('আপনার পয়েন্ট','vcPoints','যেমন: ৪৮০','')+'<p class="pc-hint">খালি রাখলে কুইজের মোট স্কোর থেকে আসবে (লগইন থাকলে)।</p>';
 if(mode==='map'||mode==='badge')h='<p class="pc-hint">ঘোরা জেলা অ্যাকাউন্ট/প্রোফাইল থেকে আসবে — প্রোফাইলে জেলা টিক দিলে এখানে রঙ হবে।</p>';
 e.innerHTML=h;
 e.querySelectorAll('input').forEach(function(i){i.addEventListener('input',draw);});
 var f=$('vcFest');if(f)f.querySelectorAll('button').forEach(function(b){b.onclick=function(){festival=b.dataset.f;renderExtra();draw();};});
 var p=$('vcPop');if(p)p.querySelectorAll('button').forEach(function(b){b.onclick=function(){var x=POPULAR[+b.dataset.i];$('pcTitle').value=x[0];$('pcLoc').value=x[1];$('pcTitle').dispatchEvent(new Event('input',{bubbles:true}));draw();};});
 var st=$('vcStamps');if(st)st.querySelectorAll('button').forEach(function(b){b.onclick=function(){stampSel=+b.dataset.i;$('pcTitle').value=STAMPS[stampSel][0];renderExtra();draw();};});
 var sn=$('vcSun');if(sn)sn.querySelectorAll('button').forEach(function(b){b.onclick=function(){sunKind=b.dataset.s;renderExtra();draw();};});
}

/* ---- history (account) ---- */
var HKEY='vrg-card-history';
function localHist(){try{return JSON.parse(localStorage.getItem(HKEY)||'[]');}catch(e){return[];}}
function showHist(list){var el=$('vcHistory');if(!el)return;el.innerHTML=list.length?list.slice(0,12).map(function(x){return '<span class="pc-chip" style="cursor:default">'+x.icon+' '+x.title+' · '+x.when+'</span>';}).join(''):'<span class="pc-hint">এখনো কোনো কার্ড সেভ হয়নি।</span>';}
function saveHist(){
 var m=MODES.filter(function(x){return x[0]===mode;})[0];
 var item={mode:mode,icon:m?m[1].split(' ')[0]:'🖼️',title:val('pcTitle','কার্ড'),loc:val('pcLoc'),when:monthYearBn(),at:Date.now()};
 var list=[item].concat(localHist()).slice(0,100);
 try{localStorage.setItem(HKEY,JSON.stringify(list));}catch(e){}
 showHist(list);
 if(window.VRGAuth&&window.VRGAuth.user&&window.VRGAuth.user()&&window.VRGAuth.saveCardHistory){
   window.VRGAuth.saveCardHistory(list).then(function(ok){var n=$('vcHistNote');if(n)n.textContent=ok?'✅ হিস্ট্রি আপনার অ্যাকাউন্টে সেভ হয়েছে।':'হিস্ট্রি এই ডিভাইসে সেভ হয়েছে (অ্যাকাউন্টে সেভ হয়নি)।';});
 }
}
['pcDownload','pcShare','pcFb'].forEach(function(id){var b=$(id);if(b)b.addEventListener('click',function(){setTimeout(saveHist,50);});});
function loadHist(){
 showHist(localHist());
 var tries=0;var t=setInterval(function(){tries++;
  if(window.VRGAuth&&window.VRGAuth.onUser){clearInterval(t);
   window.VRGAuth.onUser(function(u){if(u&&window.VRGAuth.loadCardHistory)window.VRGAuth.loadCardHistory().then(function(list){
     if(list&&list.length){try{localStorage.setItem(HKEY,JSON.stringify(list));}catch(e){}showHist(list);
       var n=$('vcHistNote');if(n)n.textContent='✅ অ্যাকাউন্টের হিস্ট্রি দেখাচ্ছে — সেভ করলে এখানেই থাকবে।';}
     else if(localHist().length&&window.VRGAuth.saveCardHistory)window.VRGAuth.saveCardHistory(localHist());
   });});
  } else if(tries>40)clearInterval(t);
 },300);
}

/* ---- drawing helpers ---- */
function visited(){try{return JSON.parse(localStorage.getItem('vrg-visited-districts')||'[]');}catch(e){return[];}}
function visitedNames(){var v=visited(),D=window.BD_DISTRICTS||[];return D.filter(function(d){return v.indexOf(d.slug)>-1;});}
function bgPhoto(W,H,dark){
 var im=userImg||sample;
 if(im&&im.naturalWidth){var s=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;ctx.drawImage(im,(W-w)/2,(H-h)/2,w,h);}
 else{var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1565c0');g.addColorStop(1,'#071426');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
 if(dark!==false){var g2=ctx.createLinearGradient(0,H*0.35,0,H);g2.addColorStop(0,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,.88)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);}
}
function topBar(W,white){
 ctx.save();ctx.textAlign='left';ctx.fillStyle=white?'#fff':'#0b2547';ctx.font='700 34px "Hind Siliguri",sans-serif';
 ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=white?10:0;ctx.fillText(dateBn(),44,72);ctx.restore();
 var lg=white&&logoWhite?logoWhite:logo;
 if(lg&&(lg.naturalWidth||lg.width)){var lh=86,lw=lh*(lg.naturalWidth||lg.width)/(lg.naturalHeight||lg.height);ctx.drawImage(lg,W-40-lw,22,lw,lh);}
}
function brand(W,H,white){ctx.save();ctx.textAlign='center';ctx.fillStyle=white?'#dcecfb':'#0d47a1';ctx.font='800 36px "Hind Siliguri",sans-serif';ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=white?10:0;ctx.fillText(BRAND,W/2,H-42);ctx.restore();}
function text(t,x,y,size,weight,color,align,serif){ctx.save();ctx.textAlign=align||'center';ctx.fillStyle=color||'#fff';ctx.font=(weight||700)+' '+size+'px '+(serif?'"Noto Serif Bengali",serif':'"Hind Siliguri",sans-serif');ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=12;ctx.fillText(t,x,y);ctx.restore();}
function wrap(t,x,y,size,maxW,lh,color,serif){ctx.save();ctx.font='600 '+size+'px '+(serif?'"Noto Serif Bengali",serif':'"Hind Siliguri",sans-serif');var words=String(t).split(/\s+/),line='',yy=y;ctx.textAlign='center';ctx.fillStyle=color||'#fff';ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=10;
 words.forEach(function(w){var test=line?line+' '+w:w;if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,yy);yy+=lh;line=w;}else line=test;});
 if(line)ctx.fillText(line,x,yy);ctx.restore();return yy;}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function bottomText(W,H,extra){
 var y=H-150-(extra||0);
 text('📍 '+val('pcLoc','বাংলাদেশ'),W/2,y,58,800,'#fff');
 if(val('pcAuthor'))text('ছবি: '+val('pcAuthor'),W/2,y+52,34,600,'#dcecfb');
 brand(W,H,true);
}
function drawMap(x,y,w,visitedSlugs,fill,empty){
 var D=window.BD_DISTRICTS||[],P=window.BD_PATHS||{};if(!D.length||!window.Path2D)return;
 var s=w/460;ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 D.forEach(function(d){if(!P[d.slug])return;var p=new Path2D(P[d.slug]);ctx.fillStyle=visitedSlugs.indexOf(d.slug)>-1?fill:empty;ctx.fill(p);ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.1/s*1.4;ctx.stroke(p);});
 ctx.restore();
}
function draw(){
 if(mode==='poster'||mode==='popular')return; /* আসল পোস্টার ড্র চলবে */
 var W=cv.width,H=cv.height;ctx.clearRect(0,0,W,H);
 var title=val('pcTitle','কক্সবাজার'),quote=val('pcQuote','সমুদ্রের ঢেউয়ে একটা দিন, সারাজীবনের স্মৃতি');
 if(mode==='story'){
  var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#071426');g.addColorStop(1,'#0d47a1');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,255,255,.5)';for(var i=0;i<70;i++){ctx.beginPath();ctx.arc((i*173)%W,(i*311)%H,2.2,0,7);ctx.fill();}
  topBar(W,true);text('❝',W/2,H*0.30,120,700,'#ffb74d','center',true);
  wrap(quote,W/2,H*0.42,58,W-180,84,'#fff',true);
  text('— '+val('pcAuthor','ইমন'),W/2,H*0.68,40,700,'#ffd180');
  bottomText(W,H,40);
 }else if(mode==='couple'){
  bgPhoto(W,H);ctx.strokeStyle='#ffd54f';ctx.lineWidth=10;ctx.strokeRect(34,34,W-68,H-68);
  ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeRect(56,56,W-112,H-112);
  topBar(W,true);
  ctx.save();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(W/2,H*0.52,58,0,7);ctx.fill();ctx.restore();
  text('❤️',W/2,H*0.52+24,62,700,'#c62828');
  text(val('pcAuthor','ইমন')+' + '+val('vcPartner','প্রিয়জন'),W/2,H-330,76,800,'#fff','center',true);
  wrap(quote,W/2,H-262,40,W-220,56,'#ffe0b2');
  bottomText(W,H,60);
 }else if(mode==='year'){
  bgPhoto(W,H);topBar(W,true);
  var vn=visitedNames(),places=val('vcPlaces')?val('vcPlaces').split(',').map(function(s){return s.trim();}).filter(Boolean):vn.map(function(d){return d.name;});
  var divs={};vn.forEach(function(d){divs[d.div]=1;});
  text('আমার ভ্রমণ বছর',W/2,210,64,800,'#ffd180','center',true);
  text(val('vcYear',bn(new Date().getFullYear())),W/2,330,130,800,'#fff','center',true);
  var stats=[[bn(places.length||vn.length),'জায়গা'],[bn(vn.length),'জেলা'],[bn(Object.keys(divs).length),'বিভাগ']];
  stats.forEach(function(s,i){var x=90+i*((W-180)/3);ctx.save();ctx.fillStyle='rgba(255,255,255,.16)';rr(x,H-470,(W-220)/3,150,24);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.5)';ctx.stroke();ctx.restore();
   text(s[0],x+(W-220)/6,H-385,64,800,'#fff');text(s[1],x+(W-220)/6,H-335,34,600,'#dcecfb');});
  wrap(places.slice(0,10).join(' · ')||'প্রোফাইলে ঘোরা জেলা টিক দিন',W/2,H-255,40,W-160,58,'#fff');
  text(val('pcAuthor','ইমন'),W/2,H-150,40,700,'#ffd180');brand(W,H,true);
 }else if(mode==='festival'){
  var f=FEST[festival];bgPhoto(W,H,false);
  var g3=ctx.createLinearGradient(0,0,0,H);g3.addColorStop(0,f.c1+'cc');g3.addColorStop(.55,'rgba(0,0,0,.15)');g3.addColorStop(1,f.c1+'f2');ctx.fillStyle=g3;ctx.fillRect(0,0,W,H);
  topBar(W,true);text(f.i,W/2,250,110,700,'#fff');
  text(f.t,W/2,390,96,800,f.a,'center',true);
  wrap(quote,W/2,480,44,W-200,64,'#fff');
  text(title,W/2,H-330,72,800,'#fff','center',true);
  bottomText(W,H,60);
 }else if(mode==='map'){
  ctx.fillStyle='#eef5fe';ctx.fillRect(0,0,W,H);topBar(W,false);
  text('আমার জেলা চেক-ইন',W/2,190,66,800,'#0b2547','center',true);
  var v=visited();var mw=Math.min(W-260,(H-560)*460/652);drawMap((W-mw)/2,240,mw,v,'#ff8f00','#bbdefb');
  var by=H-250;ctx.save();ctx.fillStyle='#dbe7f5';rr(120,by,W-240,34,17);ctx.fill();ctx.fillStyle='#ff8f00';rr(120,by,(W-240)*Math.min(v.length,64)/64,34,17);ctx.fill();ctx.restore();
  text(bn(v.length)+' / ৬৪ জেলা ঘোরা হয়েছে',W/2,by+92,48,800,'#0d47a1');
  text(val('pcAuthor','ইমন'),W/2,by+150,36,600,'#335');brand(W,H,false);
 }else if(mode==='stamp'){
  ctx.fillStyle='#fdf6e3';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(13,71,161,.08)';for(var j=0;j<W;j+=46){ctx.beginPath();ctx.moveTo(j,0);ctx.lineTo(j,H);ctx.stroke();}
  topBar(W,false);text(IS_EN?'My Travel Passport':'আমার ট্রাভেল পাসপোর্ট',W/2,200,62,800,'#0b2547','center',true);
  var sel=STAMPS[stampSel],custom=title&&title!==sel[0];
  function stamp(cx,cy,r,s,rot,main){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=.92;ctx.strokeStyle=s[3];ctx.fillStyle=s[3];ctx.lineWidth=main?9:6;
   ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*.78,0,7);ctx.lineWidth=3;ctx.stroke();
   ctx.textAlign='center';ctx.font=(r*.52)+'px sans-serif';ctx.fillText(s[2],0,-r*.12);
   ctx.font='800 '+(r*.30)+'px "Hind Siliguri",sans-serif';ctx.fillText(s[0],0,r*.30);
   ctx.font='700 '+(r*.17)+'px sans-serif';ctx.fillText(s[1],0,r*.52);
   ctx.font='800 '+(r*.24)+'px "Hind Siliguri",sans-serif';ctx.fillText(monthYearBn(),0,r*.78);
   ctx.restore();
  }
  stamp(W/2,H*0.46,300,custom?[title,title.toUpperCase(),'📍','#0d47a1']:sel,-0.06,true);
  var others=STAMPS.filter(function(s,i){return i!==stampSel;}).slice(0,4);
  others.forEach(function(s,i){stamp(190+(i%2)*(W-380),H*0.78+Math.floor(i/2)*0,120,s,i%2?0.1:-0.1,false);});
  text(val('pcAuthor','ইমন')+' · '+bn(localHist().length)+'টা কার্ডের হিস্ট্রি',W/2,H-140,38,700,'#335');brand(W,H,false);
 }else if(mode==='sun'){
  bgPhoto(W,H);topBar(W,true);
  text(sunKind==='sunrise'?'🌄 সূর্যোদয়':'🌇 সূর্যাস্ত',W/2,230,72,800,'#ffd180','center',true);
  text(title,W/2,H-360,88,800,'#fff','center',true);
  wrap(quote,W/2,H-285,42,W-200,60,'#ffe0b2');
  bottomText(W,H,60);
 }else if(mode==='budget'){
  bgPhoto(W,H);topBar(W,true);
  text('💰 বাজেট চ্যালেঞ্জ',W/2,220,70,800,'#ffd180','center',true);
  text(title,W/2,330,76,800,'#fff','center',true);
  var parts=val('vcBudgetParts','২০০০ / ১৫০০ / ১৫০০').split('/').map(function(s){return s.trim();});
  var labels=['🚌 যাতায়াত','🏨 থাকা','🍛 খাওয়া'],cols=['#42a5f5','#ffb74d','#81c784'];
  var nums=parts.map(function(s){return parseInt(s.replace(/[০-৯]/g,function(d){return BN.indexOf(d);}).replace(/\D/g,''),10)||0;});
  var mx=Math.max.apply(null,nums.concat([1]));
  labels.forEach(function(l,i){var y=H-560+i*110;text(l,130,y,42,700,'#fff','left');text('৳'+(parts[i]||'০'),W-130,y,42,800,'#ffd180','right');
   ctx.save();ctx.fillStyle='rgba(255,255,255,.25)';rr(130,y+22,W-260,26,13);ctx.fill();ctx.fillStyle=cols[i];rr(130,y+22,(W-260)*(nums[i]||0)/mx,26,13);ctx.fill();ctx.restore();});
  text('মোট মাত্র ৳'+val('vcBudgetTotal','৫০০০'),W/2,H-190,64,800,'#fff','center',true);
  bottomText(W,H,10);
 }else if(mode==='badge'){
  var g4=ctx.createLinearGradient(0,0,W,H);g4.addColorStop(0,'#071426');g4.addColorStop(1,'#0d47a1');ctx.fillStyle=g4;ctx.fillRect(0,0,W,H);
  topBar(W,true);
  var v2=visited(),done=v2.length>=64;
  ctx.save();ctx.translate(W/2,H*0.42);ctx.strokeStyle='#ffd54f';ctx.lineWidth=8;ctx.beginPath();
  for(var k=0;k<6;k++){var a=Math.PI/3*k-Math.PI/2;var px=Math.cos(a)*330,py=Math.sin(a)*330;k?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fill();ctx.restore();
  drawMap(W/2-150,H*0.42-215,300,v2,'#ffb74d','rgba(187,222,251,.35)');
  text(bn(v2.length),W/2,H*0.42+300,120,800,'#ffd54f','center',true);
  text(done?(IS_EN?'All 64 districts complete! 🏆':'৬৪ জেলা সম্পূর্ণ! 🏆'):(IS_EN?'On the way to 64 districts':'৬৪ জেলার পথে'),W/2,H-330,64,800,'#fff','center',true);
  text(bn(v2.length)+' / ৬৪ জেলা · '+bn(Math.round(v2.length/64*100))+'% সম্পূর্ণ',W/2,H-250,44,700,'#dcecfb');
  text(val('pcAuthor','ইমন'),W/2,H-165,40,700,'#ffd180');brand(W,H,true);
 }else if(mode==='rank'){
  var g5=ctx.createLinearGradient(0,0,0,H);g5.addColorStop(0,'#0d47a1');g5.addColorStop(1,'#071426');ctx.fillStyle=g5;ctx.fillRect(0,0,W,H);
  topBar(W,true);text('🏆',W/2,300,140,700,'#fff');
  text('ভ্রমণ র‍্যাংক কার্ড',W/2,430,70,800,'#ffd180','center',true);
  text(val('pcAuthor','ইমন'),W/2,560,84,800,'#fff','center',true);
  var pts=val('vcPoints');
  text(pts?bn(pts)+' পয়েন্ট':bn(visited().length)+' জেলা ঘোরা',W/2,690,64,800,'#fff');
  wrap('বন্ধুদের চ্যালেঞ্জ করছি — কে বেশি জেলা ঘুরেছে?',W/2,800,44,W-200,64,'#dcecfb');
  bottomText(W,H,40);
 }
}
/* আসল ড্র-এর পরে আমাদের মোড আবার আঁকা */
document.addEventListener('input',function(){if(mode!=='poster'&&mode!=='popular')setTimeout(draw,30);},true);
document.addEventListener('click',function(e){if(mode!=='poster'&&mode!=='popular'&&e.target.closest&&e.target.closest('.pc-chip,.pc-swatch'))setTimeout(draw,60);},true);
renderExtra();loadHist();
window.ViralCards={draw:draw,getMode:function(){return mode;}};
})();
