// সরকারি ছুটি ২০২৬ — tools/build_holidays.py দিয়ে তৈরি, হাতে বদলাবেন না
window.HOLIDAYS_2026 = [{"date": "2026-02-04", "name": "শবে বরাত", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-02-21", "name": "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস", "type": "সাধারণ ছুটি", "moon": false, "note": ""}, {"date": "2026-03-17", "name": "শবে কদর", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-03-19", "name": "ঈদুল ফিতরের ছুটি (ঈদের আগে)", "type": "নির্বাহী আদেশ", "moon": true, "note": "ঈদুল ফিতর উপলক্ষে মোট ৫ দিনের ছুটির অংশ"}, {"date": "2026-03-20", "name": "জুমাতুল বিদা", "type": "সাধারণ ছুটি", "moon": true, "note": "একই দিনে ঈদুল ফিতরের আগের দিনের নির্বাহী ছুটিও পড়েছে"}, {"date": "2026-03-21", "name": "ঈদুল ফিতর", "type": "সাধারণ ছুটি", "moon": true, "note": ""}, {"date": "2026-03-22", "name": "ঈদুল ফিতরের ছুটি (ঈদের পরে)", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-03-23", "name": "ঈদুল ফিতরের ছুটি (ঈদের পরে)", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-03-26", "name": "স্বাধীনতা ও জাতীয় দিবস", "type": "সাধারণ ছুটি", "moon": false, "note": ""}, {"date": "2026-04-13", "name": "চৈত্র সংক্রান্তি", "type": "সাধারণ ছুটি", "moon": false, "note": "শুধু রাঙ্গামাটি, খাগড়াছড়ি ও বান্দরবান পার্বত্য জেলায়"}, {"date": "2026-04-14", "name": "পহেলা বৈশাখ (বাংলা নববর্ষ)", "type": "নির্বাহী আদেশ", "moon": false, "note": ""}, {"date": "2026-05-01", "name": "মে দিবস", "type": "সাধারণ ছুটি", "moon": false, "note": "একই দিনে বুদ্ধপূর্ণিমাও"}, {"date": "2026-05-01", "name": "বুদ্ধপূর্ণিমা (বৈশাখী পূর্ণিমা)", "type": "সাধারণ ছুটি", "moon": true, "note": "একই দিনে মে দিবসও"}, {"date": "2026-05-26", "name": "ঈদুল আজহার ছুটি (ঈদের আগে)", "type": "নির্বাহী আদেশ", "moon": true, "note": "ঈদুল আজহা উপলক্ষে মোট ৬ দিনের ছুটির অংশ"}, {"date": "2026-05-27", "name": "ঈদুল আজহার ছুটি (ঈদের আগে)", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-05-28", "name": "ঈদুল আজহা", "type": "সাধারণ ছুটি", "moon": true, "note": ""}, {"date": "2026-05-29", "name": "ঈদুল আজহার ছুটি (ঈদের পরে)", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-05-30", "name": "ঈদুল আজহার ছুটি (ঈদের পরে)", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-05-31", "name": "ঈদুল আজহার ছুটি (ঈদের পরে)", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-06-26", "name": "আশুরা", "type": "নির্বাহী আদেশ", "moon": true, "note": ""}, {"date": "2026-08-05", "name": "জুলাই গণ-অভ্যুত্থান দিবস", "type": "সাধারণ ছুটি", "moon": false, "note": ""}, {"date": "2026-08-26", "name": "ঈদে মিলাদুন্নবী (সা.)", "type": "সাধারণ ছুটি", "moon": true, "note": ""}, {"date": "2026-09-04", "name": "শ্রীকৃষ্ণের জন্মাষ্টমী", "type": "সাধারণ ছুটি", "moon": false, "note": ""}, {"date": "2026-10-20", "name": "দুর্গাপূজা (মহানবমী)", "type": "নির্বাহী আদেশ", "moon": false, "note": "দুর্গাপূজায় মোট ২ দিনের ছুটির অংশ"}, {"date": "2026-10-21", "name": "দুর্গাপূজা (বিজয়া দশমী)", "type": "সাধারণ ছুটি", "moon": false, "note": ""}, {"date": "2026-12-16", "name": "বিজয় দিবস", "type": "সাধারণ ছুটি", "moon": false, "note": ""}, {"date": "2026-12-25", "name": "যিশুখ্রিস্টের জন্মদিন (বড়দিন)", "type": "সাধারণ ছুটি", "moon": false, "note": ""}];

(function(){
"use strict";
var H=window.HOLIDAYS_2026||[];
var BN="০১২৩৪৫৬৭৮৯",MONTHS=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"],
DAYS=["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];
function bn(n){return String(n).replace(/\d/g,function(d){return BN[d];});}
function parse(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
function fmt(d){return bn(d.getDate())+" "+MONTHS[d.getMonth()]+" "+bn(d.getFullYear());}
function todayDhaka(){try{var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return parse(p);}catch(e){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());}}
var today=todayDhaka();
function diff(d){return Math.round((d-today)/86400000);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function isOff(d,set){var w=d.getDay();return w===5||w===6||set[d.toDateString()];}
// টানা ছুটির একই সংজ্ঞা হোমপেজ ও ছুটির পেজে: সরকারি ছুটি + শুক্র/শনি মিলিয়ে কমপক্ষে ৩ দিন
var LONG_BREAK_MIN_DAYS=3;
function longBreaks(includePast){var minLen=LONG_BREAK_MIN_DAYS;
  var set={};H.forEach(function(h){set[parse(h.date).toDateString()]=1;});
  var runs=[],start=null;
  for(var i=0;i<370;i++){var d=new Date(2026,0,1+i);
    if(isOff(d,set)){if(!start)start=d;}
    else{if(start){var end=new Date(d-86400000),len=Math.round((end-start)/86400000)+1;
      var hasH=false,names=[];for(var j=0;j<len;j++){var dd=new Date(start.getTime()+j*86400000);if(set[dd.toDateString()])hasH=true;
        H.forEach(function(h){if(parse(h.date).toDateString()===dd.toDateString()&&names.indexOf(h.name)<0)names.push(h.name);});}
      if(len>=minLen&&(includePast||end>=today))runs.push({start:start,end:end,len:len,hasHoliday:hasH,names:names});start=null;}}}
  return runs;
}
function nextHolidays(n){var seen={},out=[];
  H.forEach(function(h){var d=parse(h.date);if(d>=today&&!seen[h.date+h.name]){seen[h.date+h.name]=1;out.push({h:h,d:d});}});
  return out.slice(0,n);}
function card(x){var dd=diff(x.d);
  return '<article class="holiday-card'+(dd===0?" is-today":"")+'"><div class="holiday-date"><strong>'+bn(x.d.getDate())+'</strong><span>'+MONTHS[x.d.getMonth()]+'</span></div>'+
  '<div class="holiday-info"><h3>'+esc(x.h.name)+(x.h.moon?' <span class="holiday-moon" title="চাঁদ দেখা সাপেক্ষে">🌙</span>':"")+'</h3>'+
  '<p>'+DAYS[x.d.getDay()]+' · '+esc(x.h.type)+(x.h.note?' · '+esc(x.h.note):"")+'</p>'+
  '<p class="holiday-count">'+(dd===0?"🎉 আজই ছুটি!":dd===1?"আগামীকাল":"আর "+bn(dd)+" দিন বাকি")+'</p></div></article>';}
// হোমপেজ ছোট সেকশন
var home=document.getElementById("homeHolidays");
if(home){var nx=nextHolidays(3),lb=longBreaks().filter(function(r){return r.hasHoliday;})[0];
  home.innerHTML=(nx.length?nx.map(card).join(""):'<p class="holiday-empty">২০২৬ সালের সরকারি ছুটি শেষ — নতুন বছরের তালিকা এলে এখানে আসবে।</p>')+
  (lb?'<p class="holiday-long">🧳 পরের টানা ছুটি (৩ দিন বা তার বেশি): <strong>'+fmt(lb.start)+' – '+fmt(lb.end)+'</strong> ('+bn(lb.len)+' দিন, সাপ্তাহিক ছুটিসহ)</p>'
      :(nx.length?'<p class="holiday-long">🧳 সামনে ৩ দিন বা তার বেশি টানা ছুটি নেই।</p>':""));}
// ছুটির পেজ: হিরো পরিসংখ্যান + ঝুলন্ত ক্যালেন্ডার + টানা ছুটির টিকিট + বছরজুড়ে ক্যালেন্ডার
var page=document.getElementById("holidayCalendar");
if(page){
  var distinct={},remaining=0,weekendDates=0;
  H.forEach(function(h){var d=parse(h.date);
    if(!distinct[h.date]){distinct[h.date]=1;
      if(d>=today)remaining++;
      if(d.getDay()===5||d.getDay()===6)weekendDates++;}});
  var setText=function(id,v){var e=document.getElementById(id);if(e)e.textContent=v;};
  setText("holStatTotal",bn(28));setText("holStatRemaining",bn(remaining));setText("holStatWeekend",bn(weekendDates));
  var n1=nextHolidays(1)[0],hang=document.getElementById("holidayHangCard");
  if(hang){hang.innerHTML=n1?
    '<div class="hol-hang-top"><span>পরের সরকারি ছুটি</span><strong>'+MONTHS[n1.d.getMonth()]+' '+bn(2026)+'</strong></div>'+
    '<div class="hol-hang-body"><span class="hol-hang-day">'+DAYS[n1.d.getDay()]+'</span><strong class="hol-hang-date">'+bn(n1.d.getDate())+'</strong>'+
    '<h2>'+esc(n1.h.name)+(n1.h.moon?' <span title="চাঁদ দেখা সাপেক্ষে">🌙</span>':"")+'</h2>'+
    '<p>'+esc(n1.h.type)+(n1.h.note?' · '+esc(n1.h.note):"")+'</p>'+
    '<span class="hol-count-pill">'+(diff(n1.d)===0?"🎉 আজই ছুটি!":diff(n1.d)===1?"আগামীকালই ছুটি":"আর "+bn(diff(n1.d))+" দিন বাকি")+'</span></div>'
    :'<div class="hol-hang-top"><span>সরকারি ছুটি</span><strong>'+bn(2026)+'</strong></div><div class="hol-hang-body"><strong class="hol-hang-date">✓</strong><h2>এ বছরের ছুটি শেষ</h2><p>নতুন বছরের সরকারি তালিকা এলে এখানে দেখা যাবে।</p></div>';}
  var lbEl=document.getElementById("holidayLongBreaks");
  if(lbEl){var runs=longBreaks(true).filter(function(r){return r.hasHoliday;});
    var nextRun=runs.filter(function(r){return r.end>=today;})[0];
    lbEl.innerHTML=runs.length?runs.map(function(r){
      var state=r.end<today?"is-past":(r.start<=today?"is-now":"is-next");
      var label=r.end<today?"পেরিয়ে গেছে":(r.start<=today?"চলছে":"সামনে আছে");
      return '<article class="hol-ticket '+state+(r===nextRun?' is-featured':'')+'">'+
      '<div class="hol-ticket-main"><span class="hol-ticket-kicker">🧳 টানা ছুটি · '+label+'</span>'+
      '<h3>'+esc(r.names.slice(0,2).join(" ও ")||"সরকারি ছুটি")+'</h3>'+
      '<p>'+fmt(r.start)+' – '+fmt(r.end)+'</p><small>সরকারি ছুটির সঙ্গে শুক্র-শনি মিলিয়ে হিসাব</small></div>'+
      '<div class="hol-ticket-stub"><strong>'+bn(r.len)+'</strong><span>দিন<br>টানা</span></div></article>';}).join("")
      :'<p class="holiday-empty">এ বছর ৩ দিন বা তার বেশি টানা ছুটি নেই।</p>';}
  var byDate={};H.forEach(function(h){(byDate[h.date]=byDate[h.date]||[]).push(h);});
  var weekHeads=["রবি","সোম","মঙ্গল","বুধ","বৃহস্পতি","শুক্র","শনি"],html="";
  for(var m=0;m<12;m++){
    var first=new Date(2026,m,1),days=new Date(2026,m+1,0).getDate(),items=H.filter(function(h){return parse(h.date).getMonth()===m;});
    html+='<section class="hol-month'+(today.getFullYear()===2026&&today.getMonth()===m?' is-current':'')+'" aria-label="'+MONTHS[m]+' '+bn(2026)+' ক্যালেন্ডার">'+
      '<header><h3>'+MONTHS[m]+'</h3><span>'+(items.length?bn(items.length)+'টি ছুটির এন্ট্রি':'ছুটি নেই')+'</span></header>'+
      '<div class="hol-week" aria-hidden="true">'+weekHeads.map(function(w,i){return '<span'+(i>=5?' class="is-weekend"':'')+'>'+w+'</span>';}).join("")+'</div><div class="hol-days">';
    for(var b=0;b<first.getDay();b++)html+='<span class="hol-day is-blank" aria-hidden="true"></span>';
    for(var day=1;day<=days;day++){var d=new Date(2026,m,day),key="2026-"+String(m+1).padStart(2,"0")+"-"+String(day).padStart(2,"0"),hs=byDate[key]||[];
      var cls="hol-day"+(d.getDay()>=5?" is-weekend":"")+(hs.length?" is-holiday":"")+(d.toDateString()===today.toDateString()?" is-today":"");
      var label=fmt(d)+", "+DAYS[d.getDay()]+(hs.length?": "+hs.map(function(h){return h.name;}).join(", "):"");
      html+='<span class="'+cls+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+bn(day)+(hs.length?'<i aria-hidden="true"></i>':"")+'</span>';}
    html+='</div><div class="hol-month-list">'+(items.length?items.map(function(h){var d=parse(h.date);
      return '<p><strong>'+bn(d.getDate())+' '+MONTHS[m]+'</strong><span>'+esc(h.name)+(h.moon?' 🌙':'')+'<small>'+DAYS[d.getDay()]+' · '+esc(h.type)+(h.note?' · '+esc(h.note):'')+'</small></span></p>';}).join("")
      :'<p class="holiday-empty">এই মাসে সরকারি ছুটি নেই — শুক্র-শনিই ভরসা।</p>')+'</div></section>';}
  page.innerHTML=html;
}
})();
