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
function longBreaks(){var minLen=LONG_BREAK_MIN_DAYS;
  var set={};H.forEach(function(h){set[parse(h.date).toDateString()]=1;});
  var runs=[],start=null;
  for(var i=0;i<370;i++){var d=new Date(2026,0,1+i);
    if(isOff(d,set)){if(!start)start=d;}
    else{if(start){var end=new Date(d-86400000),len=Math.round((end-start)/86400000)+1;
      var hasH=false;for(var j=0;j<len;j++){if(set[new Date(start.getTime()+j*86400000).toDateString()])hasH=true;}if(len>=minLen&&end>=today)runs.push({start:start,end:end,len:len,hasHoliday:hasH});start=null;}}}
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
// ছুটির পেজ: মাসভিত্তিক কার্ড + টানা ছুটি
var page=document.getElementById("holidayMonths");
if(page){var html="";
  for(var m=0;m<12;m++){var items=H.filter(function(h){return parse(h.date).getMonth()===m;});
    html+='<section class="holiday-month"><h2>'+MONTHS[m]+' '+bn(2026)+'</h2>'+
    (items.length?items.map(function(h){return card({h:h,d:parse(h.date)});}).join(""):'<p class="holiday-empty">এই মাসে সরকারি ছুটি নেই।</p>')+'</section>';}
  page.innerHTML=html;
  var lbEl=document.getElementById("holidayLongBreaks");
  if(lbEl){var runs=longBreaks().filter(function(r){return r.hasHoliday;});
    lbEl.innerHTML=runs.length?runs.map(function(r){
      return '<li><strong>'+fmt(r.start)+' – '+fmt(r.end)+'</strong> · টানা '+bn(r.len)+' দিন'+(r.start<=today&&r.end>=today?' <span class="holiday-now">চলছে</span>':"")+'</li>';}).join("")
      :'<li>সামনে ৩ দিন বা তার বেশি টানা ছুটি নেই।</li>';}
  var nxEl=document.getElementById("holidayNext");
  if(nxEl){var n1=nextHolidays(1)[0];
    nxEl.innerHTML=n1?('পরের ছুটি: <strong>'+esc(n1.h.name)+'</strong> — '+fmt(n1.d)+' ('+DAYS[n1.d.getDay()]+'), '+(diff(n1.d)===0?"আজই!":"আর "+bn(diff(n1.d))+" দিন বাকি"))
      :"২০২৬ সালের সরকারি ছুটি শেষ।";}
}
})();
