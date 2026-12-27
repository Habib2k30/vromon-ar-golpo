#!/usr/bin/env python3
# সরকারি ছুটির পেজ (/public-holidays) + js/holidays.js (হোমপেজের ছোট সেকশনও এখান থেকে)
# তথ্য: জনপ্রশাসন মন্ত্রণালয়ের প্রজ্ঞাপন নং ০৫.০০.০০০০.০০০.১৭৫.০৮.০০০৮.২৫-১৭
# (৯ নভেম্বর ২০২৫) — সাধারণ ছুটি ১৪ দিন + নির্বাহী আদেশে ১৪ দিন = মোট ২৮ দিন।
# যাচাই: বাংলাদেশ ব্যাংকের DOS সার্কুলার লেটার ২০ (১৬ নভেম্বর ২০২৫, ওই প্রজ্ঞাপনের
# ভিত্তিতে) ও জাতীয় সংবাদমাধ্যমের তালিকার সঙ্গে মিলিয়ে নেওয়া। লেখা নিজস্ব।
# * চাঁদ দেখার ওপর নির্ভরশীল তারিখ বদলাতে পারে।
import html, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, SITE, ORG, header, footer, seo_tags, breadcrumb_ld

# (তারিখ, নাম, ধরন, চাঁদ-নির্ভর?, নোট)
HOLIDAYS = [
    ("2026-02-04", "শবে বরাত", "নির্বাহী আদেশ", True, ""),
    ("2026-02-21", "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস", "সাধারণ ছুটি", False, ""),
    ("2026-03-17", "শবে কদর", "নির্বাহী আদেশ", True, ""),
    ("2026-03-19", "ঈদুল ফিতরের ছুটি (ঈদের আগে)", "নির্বাহী আদেশ", True, "ঈদুল ফিতর উপলক্ষে মোট ৫ দিনের ছুটির অংশ"),
    ("2026-03-20", "জুমাতুল বিদা", "সাধারণ ছুটি", True, "একই দিনে ঈদুল ফিতরের আগের দিনের নির্বাহী ছুটিও পড়েছে"),
    ("2026-03-21", "ঈদুল ফিতর", "সাধারণ ছুটি", True, ""),
    ("2026-03-22", "ঈদুল ফিতরের ছুটি (ঈদের পরে)", "নির্বাহী আদেশ", True, ""),
    ("2026-03-23", "ঈদুল ফিতরের ছুটি (ঈদের পরে)", "নির্বাহী আদেশ", True, ""),
    ("2026-03-26", "স্বাধীনতা ও জাতীয় দিবস", "সাধারণ ছুটি", False, ""),
    ("2026-04-13", "চৈত্র সংক্রান্তি", "সাধারণ ছুটি", False, "শুধু রাঙ্গামাটি, খাগড়াছড়ি ও বান্দরবান পার্বত্য জেলায়"),
    ("2026-04-14", "পহেলা বৈশাখ (বাংলা নববর্ষ)", "নির্বাহী আদেশ", False, ""),
    ("2026-05-01", "মে দিবস", "সাধারণ ছুটি", False, "একই দিনে বুদ্ধপূর্ণিমাও"),
    ("2026-05-01", "বুদ্ধপূর্ণিমা (বৈশাখী পূর্ণিমা)", "সাধারণ ছুটি", True, "একই দিনে মে দিবসও"),
    ("2026-05-26", "ঈদুল আজহার ছুটি (ঈদের আগে)", "নির্বাহী আদেশ", True, "ঈদুল আজহা উপলক্ষে মোট ৬ দিনের ছুটির অংশ"),
    ("2026-05-27", "ঈদুল আজহার ছুটি (ঈদের আগে)", "নির্বাহী আদেশ", True, ""),
    ("2026-05-28", "ঈদুল আজহা", "সাধারণ ছুটি", True, ""),
    ("2026-05-29", "ঈদুল আজহার ছুটি (ঈদের পরে)", "নির্বাহী আদেশ", True, ""),
    ("2026-05-30", "ঈদুল আজহার ছুটি (ঈদের পরে)", "নির্বাহী আদেশ", True, ""),
    ("2026-05-31", "ঈদুল আজহার ছুটি (ঈদের পরে)", "নির্বাহী আদেশ", True, ""),
    ("2026-06-26", "আশুরা", "নির্বাহী আদেশ", True, ""),
    ("2026-08-05", "জুলাই গণ-অভ্যুত্থান দিবস", "সাধারণ ছুটি", False, ""),
    ("2026-08-26", "ঈদে মিলাদুন্নবী (সা.)", "সাধারণ ছুটি", True, ""),
    ("2026-09-04", "শ্রীকৃষ্ণের জন্মাষ্টমী", "সাধারণ ছুটি", False, ""),
    ("2026-10-20", "দুর্গাপূজা (মহানবমী)", "নির্বাহী আদেশ", False, "দুর্গাপূজায় মোট ২ দিনের ছুটির অংশ"),
    ("2026-10-21", "দুর্গাপূজা (বিজয়া দশমী)", "সাধারণ ছুটি", False, ""),
    ("2026-12-16", "বিজয় দিবস", "সাধারণ ছুটি", False, ""),
    ("2026-12-25", "যিশুখ্রিস্টের জন্মদিন (বড়দিন)", "সাধারণ ছুটি", False, ""),
]
# উপরের তালিকায় ২৭টি এন্ট্রি: ২০ মার্চের নির্বাহী ছুটিটি জুমাতুল বিদার নোটে ধরা
# হয়েছে, তাই এন্ট্রি ২৭ কিন্তু প্রজ্ঞাপনের হিসাব ১৪+১৪=২৮ দিন।
HOLIDAYS_2027 = [
    ('2027-01-24', 'শবে বরাত', 'নির্বাহী আদেশ', True, ''),
    ('2027-02-21', 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', 'সাধারণ ছুটি', False, ''),
    ('2027-03-05', 'জুমাতুল বিদা', 'সাধারণ ছুটি', True, ''),
    ('2027-03-07', 'শবে কদর', 'নির্বাহী আদেশ', True, ''),
    ('2027-03-08', 'ঈদুল ফিতরের ছুটি (ঈদের আগে)', 'নির্বাহী আদেশ', True, 'ঈদুল ফিতর উপলক্ষে মোট ৫ দিনের ছুটির অংশ'),
    ('2027-03-09', 'ঈদুল ফিতরের ছুটি (ঈদের আগে)', 'নির্বাহী আদেশ', True, ''),
    ('2027-03-10', 'ঈদুল ফিতর', 'সাধারণ ছুটি', True, ''),
    ('2027-03-11', 'ঈদুল ফিতরের ছুটি (ঈদের পরে)', 'নির্বাহী আদেশ', True, ''),
    ('2027-03-12', 'ঈদুল ফিতরের ছুটি (ঈদের পরে)', 'নির্বাহী আদেশ', True, ''),
    ('2027-03-26', 'স্বাধীনতা ও জাতীয় দিবস', 'সাধারণ ছুটি', False, ''),
    ('2027-04-13', 'চৈত্র সংক্রান্তি', 'সাধারণ ছুটি', False, 'শুধু রাঙ্গামাটি, খাগড়াছড়ি ও বান্দরবান পার্বত্য জেলায়'),
    ('2027-04-14', 'পহেলা বৈশাখ (বাংলা নববর্ষ)', 'নির্বাহী আদেশ', False, ''),
    ('2027-05-01', 'মে দিবস', 'সাধারণ ছুটি', False, ''),
    ('2027-05-15', 'ঈদুল আজহার ছুটি (ঈদের আগে)', 'নির্বাহী আদেশ', True, 'ঈদুল আজহা উপলক্ষে মোট ৬ দিনের ছুটির অংশ'),
    ('2027-05-16', 'ঈদুল আজহার ছুটি (ঈদের আগে)', 'নির্বাহী আদেশ', True, ''),
    ('2027-05-17', 'ঈদুল আজহা', 'সাধারণ ছুটি', True, ''),
    ('2027-05-18', 'ঈদুল আজহার ছুটি (ঈদের পরে)', 'নির্বাহী আদেশ', True, ''),
    ('2027-05-19', 'ঈদুল আজহার ছুটি (ঈদের পরে)', 'নির্বাহী আদেশ', True, ''),
    ('2027-05-20', 'ঈদুল আজহার ছুটি (ঈদের পরে)', 'নির্বাহী আদেশ', True, 'একই দিনে বুদ্ধপূর্ণিমাও'),
    ('2027-05-20', 'বুদ্ধপূর্ণিমা (বৈশাখী পূর্ণিমা)', 'সাধারণ ছুটি', True, 'একই দিনে ঈদুল আজহার নির্বাহী ছুটিও'),
    ('2027-06-16', 'আশুরা', 'নির্বাহী আদেশ', True, ''),
    ('2027-08-05', 'জুলাই গণ-অভ্যুত্থান দিবস', 'সাধারণ ছুটি', False, ''),
    ('2027-08-15', 'ঈদে মিলাদুন্নবী (সা.)', 'সাধারণ ছুটি', True, ''),
    ('2027-08-25', 'শ্রীকৃষ্ণের জন্মাষ্টমী', 'সাধারণ ছুটি', False, ''),
    ('2027-10-09', 'দুর্গাপূজা (মহানবমী)', 'নির্বাহী আদেশ', False, 'দুর্গাপূজায় মোট ২ দিনের ছুটির অংশ'),
    ('2027-10-10', 'দুর্গাপূজা (বিজয়া দশমী)', 'সাধারণ ছুটি', False, ''),
    ('2027-11-07', 'জাতীয় বিপ্লব ও সংহতি দিবস', 'সাধারণ ছুটি', False, ''),
    ('2027-12-16', 'বিজয় দিবস', 'সাধারণ ছুটি', False, ''),
    ('2027-12-25', 'যিশুখ্রিস্টের জন্মদিন (বড়দিন)', 'সাধারণ ছুটি', False, ''),
]
# ২০২৭: সাধারণ ১৫ (চৈত্র সংক্রান্তিসহ) + নির্বাহী ১৪ = ২৯ দিন; ২০ মে দুটি ছুটি একই দিনে।
# MOPA প্রজ্ঞাপন ৫ নভেম্বর ২০২৬, প্রথম আলোসহ জাতীয় সংবাদমাধ্যমের সঙ্গে মিলিয়ে যাচাই।
EN = {
 "শবে বরাত":"Shab-e-Barat", "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস":"Language Martyrs' Day",
 "শবে কদর":"Shab-e-Qadr", "ঈদুল ফিতরের ছুটি (ঈদের আগে)":"Eid-ul-Fitr Holiday",
 "জুমাতুল বিদা":"Jumatul Bidah", "ঈদুল ফিতর":"Eid-ul-Fitr",
 "ঈদুল ফিতরের ছুটি (ঈদের পরে)":"Eid-ul-Fitr Holiday",
 "স্বাধীনতা ও জাতীয় দিবস":"Independence Day", "চৈত্র সংক্রান্তি":"Chaitra Sankranti",
 "পহেলা বৈশাখ (বাংলা নববর্ষ)":"Bengali New Year", "মে দিবস":"May Day",
 "বুদ্ধপূর্ণিমা (বৈশাখী পূর্ণিমা)":"Buddha Purnima",
 "ঈদুল আজহার ছুটি (ঈদের আগে)":"Eid-ul-Adha Holiday", "ঈদুল আজহা":"Eid-ul-Adha",
 "ঈদুল আজহার ছুটি (ঈদের পরে)":"Eid-ul-Adha Holiday", "আশুরা":"Ashura",
 "জুলাই গণ-অভ্যুত্থান দিবস":"July Mass Uprising Day", "ঈদে মিলাদুন্নবী (সা.)":"Eid-e-Miladunnabi",
 "শ্রীকৃষ্ণের জন্মাষ্টমী":"Janmashtami", "দুর্গাপূজা (মহানবমী)":"Durga Puja (Mahanabami)",
 "দুর্গাপূজা (বিজয়া দশমী)":"Durga Puja (Bijoya Dashami)", "বিজয় দিবস":"Victory Day",
 "যিশুখ্রিস্টের জন্মদিন (বড়দিন)":"Christmas Day", "জাতীয় বিপ্লব ও সংহতি দিবস":"National Revolution and Solidarity Day",
}
CACHE = "20261220seodesc"

JS = r"""
// A4 calendar colour picker runs first and independently, so an error in the
// larger holiday-calendar code can never leave the colour buttons dead.
(function(){
"use strict";
function initCalendarColours(){
  var buttons=document.querySelectorAll("[data-cal-theme]");
  var img=document.getElementById("holCalPreview");
  var png=document.getElementById("holCalPng");
  var pdf=document.getElementById("holCalPdf");
  var name=document.getElementById("holCalThemeName");
  if(!buttons.length||!img||!png||!pdf)return;
  var base=(img.getAttribute("src")||"images/calendar-2027/holiday-calendar-2027-blue-thumb.jpg").replace(/[^\/]+$/,"");
  var english=(document.documentElement.lang||"").toLowerCase().indexOf("en")===0;
  // Preload every preview so the chosen colour appears immediately.
  buttons.forEach(function(b){
    var pre=new Image();
    pre.src=base+"holiday-calendar-2027-"+b.getAttribute("data-cal-theme")+"-thumb.jpg?v=20261226calcolor1";
  });
  document.addEventListener("click",function(event){
    var button=event.target.closest?event.target.closest("[data-cal-theme]"):null;
    if(!button)return;
    event.preventDefault();
    var theme=button.getAttribute("data-cal-theme");
    var label=button.getAttribute("data-cal-label")||theme;
    buttons.forEach(function(b){
      var on=b===button;
      b.classList.toggle("is-active",on);
      b.setAttribute("aria-pressed",on?"true":"false");
    });
    img.removeAttribute("srcset");
    img.loading="eager";
    img.src=base+"holiday-calendar-2027-"+theme+"-thumb.jpg?v=20261226calcolor1";
    img.alt=english?("2027 Bangladesh public holiday A4 calendar - "+label):("২০২৭ সালের সরকারি ছুটির A4 ক্যালেন্ডার — "+label+" রঙ");
    png.href=base+"holiday-calendar-2027-"+theme+".png";
    png.setAttribute("download","vromon-ar-golpo-holiday-calendar-2027-"+theme+".png");
    png.setAttribute("data-download-card","holiday-calendar-2027-"+theme+"-png");
    pdf.href=base+"holiday-calendar-2027-"+theme+".pdf";
    pdf.setAttribute("download","vromon-ar-golpo-holiday-calendar-2027-"+theme+".pdf");
    pdf.setAttribute("data-download-card","holiday-calendar-2027-"+theme+"-pdf");
    if(name)name.textContent=english?(label+" calendar selected"):(label+" রঙের ক্যালেন্ডার বেছে নিয়েছেন");
    var wrap=document.getElementById("holCalPreviewWrap");
    if(wrap)wrap.setAttribute("data-view-card","holiday-calendar-2027-"+theme);
    if(window.VRGAuth&&VRGAuth.markCardView)VRGAuth.markCardView("holiday-calendar-2027-"+theme);
  });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initCalendarColours);
else initCalendarColours();
})();
(function(){
"use strict";
var ALL=window.HOLIDAYS_ALL||[];var META=window.HOLIDAY_YEARS||{};
var HOL_IS_EN=document.documentElement.lang==="en"||/(^|\/)en(\/|$)/.test(location.pathname);
var BN="০১২৩৪৫৬৭৮৯",MONTHS=HOL_IS_EN?["January","February","March","April","May","June","July","August","September","October","November","December"]:["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"],
DAYS=HOL_IS_EN?["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]:["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];
function bn(n){return HOL_IS_EN?String(n):String(n).replace(/\d/g,function(d){return BN[d];});}
function holName(h){return HOL_IS_EN?(h.en||h.name):h.name;}
function holType(h){return HOL_IS_EN?(h.type==="সাধারণ ছুটি"?"General holiday":"Holiday by executive order"):h.type;}
function parse(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
function fmt(d){return bn(d.getDate())+" "+MONTHS[d.getMonth()]+" "+bn(d.getFullYear());}
function todayDhaka(){try{var parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),v={};parts.forEach(function(p){v[p.type]=p.value;});return new Date(+v.year,+v.month-1,+v.day);}catch(e){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());}}
var today=todayDhaka();
function diff(d){return Math.round((d-today)/86400000);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function isOff(d,set){var w=d.getDay();return w===5||w===6||set[d.toDateString()];}
// টানা ছুটির একই সংজ্ঞা হোমপেজ ও ছুটির পেজে: সরকারি ছুটি + শুক্র/শনি মিলিয়ে কমপক্ষে ৩ দিন
var LONG_BREAK_MIN_DAYS=3;
function longBreaks(includePast,list,year){var minLen=LONG_BREAK_MIN_DAYS;list=list||ALL;
  var set={};list.forEach(function(h){set[parse(h.date).toDateString()]=1;});
  var runs=[],start=null;
  var first=year?new Date(year,0,1):new Date(today.getFullYear()-1,11,1);
  var last=year?new Date(year+1,11,31):new Date(today.getTime()+800*86400000);
  for(var d=new Date(first);d<=last;d=new Date(d.getTime()+86400000)){
    if(isOff(d,set)){if(!start)start=new Date(d);}
    else{if(start){var end=new Date(d.getTime()-86400000),len=Math.round((end-start)/86400000)+1;
      var hasH=false,names=[];for(var j=0;j<len;j++){var dd=new Date(start.getTime()+j*86400000);if(set[dd.toDateString()])hasH=true;
        list.forEach(function(h){if(parse(h.date).toDateString()===dd.toDateString()&&names.indexOf(holName(h))<0)names.push(holName(h));});}
      if(len>=minLen&&(includePast||end>=today))runs.push({start:start,end:end,len:len,hasHoliday:hasH,names:names});start=null;}}}
  return runs;
}
// টিপস: টানা ছুটির ঠিক আগে/পরে ১ দিন ছুটি নিলে মোট কত দিন হয় (হিসাব করে)
function leaveTip(r){
  var set={};ALL.forEach(function(h){set[parse(h.date).toDateString()]=1;});
  function extend(dir){
    var leave=new Date((dir<0?r.start:r.end).getTime()+dir*86400000);
    if(leave<today||isOff(leave,set))return null;
    var added=1,d=new Date(leave.getTime()+dir*86400000);
    while(isOff(d,set)){added++;d=new Date(d.getTime()+dir*86400000);}
    return {date:leave,added:added,total:r.len+added};
  }
  var opts=[extend(-1),extend(1)].filter(function(x){return x&&x.added>=1&&x.added<=2;});
  opts.sort(function(a,b){return b.added-a.added;});
  return opts[0]||null;
}
function nextHolidays(n,list){var seen={},out=[];list=list||ALL;
  list.forEach(function(h){var d=parse(h.date);if(d>=today&&!seen[h.date+h.name]){seen[h.date+h.name]=1;out.push({h:h,d:d});}});
  return out.slice(0,n);}
function card(x,i){var dd=diff(x.d);
  return '<article class="holiday-card'+(i===0?" is-next":"")+(dd===0?" is-today":"")+'">'+
  (i===0?'<span class="holiday-next-tag">পরের ছুটি</span>':"")+
  '<div class="holiday-date"><span class="holiday-date-month">'+MONTHS[x.d.getMonth()]+'</span><strong>'+bn(x.d.getDate())+'</strong><span>'+bn(x.d.getFullYear())+'</span></div>'+
  '<div class="holiday-info"><h3>'+esc(holName(x.h))+(x.h.moon?' <span class="holiday-moon" title="চাঁদ দেখা সাপেক্ষে">🌙</span>':"")+'</h3>'+
  '<p>'+DAYS[x.d.getDay()]+' · '+esc(holType(x.h))+(x.h.note?' · '+esc(x.h.note):"")+'</p>'+
  '<p class="holiday-count"><span aria-hidden="true">◷</span> '+(dd===0?"🎉 আজই ছুটি!":dd===1?"আগামীকাল":"আর "+bn(dd)+" দিন বাকি")+'</p></div></article>';}
// হোমপেজ ছোট সেকশন
var home=document.getElementById("homeHolidays");
if(home){var nx=nextHolidays(3),lb=longBreaks().filter(function(r){return r.hasHoliday;})[0];
  home.innerHTML=(nx.length?nx.map(function(x,i){return card(x,i);}).join(""):'<p class="holiday-empty">তালিকাভুক্ত সরকারি ছুটি শেষ — নতুন বছরের তালিকা এলে এখানে আসবে।</p>')+
  (lb?'<div class="holiday-long"><span class="holiday-long-ico" aria-hidden="true">🧳</span><span><small>পরের টানা ছুটি · ৩ দিন বা তার বেশি</small><strong>'+fmt(lb.start)+' – '+fmt(lb.end)+'</strong></span><span class="holiday-long-days"><b>'+bn(lb.len)+'</b> দিন<small>সাপ্তাহিক ছুটিসহ</small></span></div>'
      :(nx.length?'<div class="holiday-long is-empty"><span class="holiday-long-ico" aria-hidden="true">🧳</span><span><small>টানা ছুটির খবর</small><strong>সামনে ৩ দিন বা তার বেশি টানা ছুটি নেই।</strong></span><a href="public-holidays">পুরো তালিকা →</a></div>':""));}
// ছুটির পেজ: হিরো পরিসংখ্যান + ঝুলন্ত ক্যালেন্ডার + টানা ছুটির টিকিট + বছরজুড়ে ক্যালেন্ডার
var page=document.getElementById("holidayCalendar");
if(page){
 var selectedYear=(function(){
   var y=today.getFullYear(), years=Object.keys(META).map(Number).sort(function(a,b){return a-b;});
   if(!years.length)return y;
   var lastThis=null;
   ALL.forEach(function(h){if(+h.date.slice(0,4)===y&&(!lastThis||h.date>lastThis))lastThis=h.date;});
   var pastLast=lastThis?today>parse(lastThis):today.getMonth()===11;
   if((pastLast||today.getMonth()===11)&&META[y+1])return y+1;
   if(META[y])return y;
   var future=years.filter(function(v){return v>y;});
   return future.length?future[0]:years[years.length-1];
 })();
 var yearBtns=document.querySelectorAll("[data-hol-year]");
 function renderYear(year){
  selectedYear=year;var H=ALL.filter(function(h){return +h.date.slice(0,4)===year;});
  var meta=META[year]||{total:H.length,general:0,executive:0};
  yearBtns.forEach(function(b){var on=+b.getAttribute("data-hol-year")===year;b.classList.toggle("is-active",on);b.setAttribute("aria-pressed",on?"true":"false");});
  var setT=function(id,v){var e=document.getElementById(id);if(e)e.textContent=v;};
  setT("holTitleYear",bn(year));setT("holCalendarTitle",bn(year)+" সালের ছুটির ক্যালেন্ডার");
  setT("holLead","কাজের ফাঁকে কবে একটু দূরে যাওয়া যায়, তার হিসাব এক পেজেই। সাধারণ ছুটি "+bn(meta.general)+" দিন ও নির্বাহী আদেশে "+bn(meta.executive)+" দিন মিলিয়ে মোট "+bn(meta.total)+" দিন — পরের ছুটি, টানা বিরতি আর পুরো বছরের ক্যালেন্ডার দেখে ভ্রমণের দিন ঠিক করুন।");
  setT("holStatTotalSmall","সাধারণ "+bn(meta.general)+" + নির্বাহী "+bn(meta.executive));
  var distinct={},remaining=0,weekendDates=0;
  H.forEach(function(h){var d=parse(h.date);
    if(!distinct[h.date]){distinct[h.date]=1;
      if(d>=today)remaining++;
      if(d.getDay()===5||d.getDay()===6)weekendDates++;}});
  var setText=function(id,v){var e=document.getElementById(id);if(e)e.textContent=v;};
  setText("holStatTotal",bn(meta.total));setText("holStatRemaining",bn(remaining));setText("holStatWeekend",bn(weekendDates));
  var n1=nextHolidays(1)[0],hang=document.getElementById("holidayHangCard");
  if(hang){hang.innerHTML=n1?
    '<div class="hol-hang-top"><span>পরের সরকারি ছুটি</span><strong>'+MONTHS[n1.d.getMonth()]+' '+bn(n1.d.getFullYear())+'</strong></div>'+
    '<div class="hol-hang-body"><span class="hol-hang-day">'+DAYS[n1.d.getDay()]+'</span><strong class="hol-hang-date">'+bn(n1.d.getDate())+'</strong>'+
    '<h2>'+esc(holName(n1.h))+(n1.h.moon?' <span title="চাঁদ দেখা সাপেক্ষে">🌙</span>':"")+'</h2>'+
    '<p>'+esc(holType(n1.h))+(n1.h.note?' · '+esc(n1.h.note):"")+'</p>'+
    '<span class="hol-count-pill">'+(diff(n1.d)===0?"🎉 আজই ছুটি!":diff(n1.d)===1?"আগামীকালই ছুটি":"আর "+bn(diff(n1.d))+" দিন বাকি")+'</span></div>'
    :'<div class="hol-hang-top"><span>সরকারি ছুটি</span><strong>'+bn(2026)+'</strong></div><div class="hol-hang-body"><strong class="hol-hang-date">✓</strong><h2>এ বছরের ছুটি শেষ</h2><p>নতুন বছরের সরকারি তালিকা এলে এখানে দেখা যাবে।</p></div>';}
  var lbEl=document.getElementById("holidayLongBreaks");
  if(lbEl){var runs=longBreaks(false,ALL).filter(function(r){return r.hasHoliday;}).slice(0,2);
    lbEl.innerHTML=runs.length?runs.map(function(r,i){
      var state=r.start<=today?"is-now":"is-next";
      var label=r.start<=today?"চলছে":(i===0?"পরের টানা ছুটি":"তার পরের টানা ছুটি");
      var tip=leaveTip(r);
      return '<article class="hol-ticket '+state+(i===0?' is-featured':'')+'">'+
      '<div class="hol-ticket-main"><span class="hol-ticket-kicker">🧳 টানা ছুটি · '+label+'</span>'+
      '<h3>'+esc(r.names.slice(0,2).join(" ও ")||"সরকারি ছুটি")+'</h3>'+
      '<p>'+fmt(r.start)+' – '+fmt(r.end)+'</p><small>সরকারি ছুটির সঙ্গে শুক্র-শনি মিলিয়ে হিসাব</small>'+
      (tip?'<p class="hol-ticket-tip">💡 <strong>টিপস:</strong> '+fmt(tip.date)+' ('+DAYS[tip.date.getDay()]+') <strong>১ দিন ছুটি</strong> নিলে টানা <strong>'+bn(tip.total)+' দিন</strong> হবে (+'+bn(tip.added)+' দিন)।</p>':"")+
      '</div>'+
      '<div class="hol-ticket-stub"><strong>'+bn(r.len)+'</strong><span>দিন<br>টানা</span></div></article>';}).join("")
      :'<p class="holiday-empty">সামনে ৩ দিন বা তার বেশি টানা ছুটি নেই।</p>';}
  function monthArt(m){
    // নিজস্ব SVG ছবি: প্রতি মাসে ঋতু/উৎসব অনুযায়ী দৃশ্য (সাদা-কমলা-কালো)
    var sky='<defs><linearGradient id="holSky'+m+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#edf5fe"/><stop offset=".6" stop-color="#d8e9fc"/><stop offset="1" stop-color="#afd2f9"/></linearGradient></defs><rect width="800" height="160" fill="url(#holSky'+m+')"/>';
    function sun(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+(r*1.9)+'" fill="#42a5f5" opacity=".16"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#42a5f5"/>';}
    function birds(x,y){return '<path d="M'+x+' '+y+' q7-7 14 0 q7-7 14 0M'+(x+44)+' '+(y+12)+' q6-6 12 0 q6-6 12 0" stroke="#292524" stroke-width="3" fill="none" stroke-linecap="round"/>';}
    function ground(c){return '<path d="M0 138 Q160 120 330 134 T800 130 V160 H0Z" fill="'+(c||"#1c1917")+'"/>';}
    function tree(x,s,blossom){var g='<path d="M'+x+' 140 V'+(140-52*s)+'M'+x+' '+(140-34*s)+' q'+(-26*s)+' '+(-6*s)+' '+(-34*s)+' '+(-26*s)+'M'+x+' '+(140-40*s)+' q'+(24*s)+' '+(-8*s)+' '+(32*s)+' '+(-28*s)+'" stroke="#292524" stroke-width="'+(7*s)+'" fill="none" stroke-linecap="round"/>';
      [[-34,-62],[0,-78],[34,-66],[-16,-52],[18,-50]].forEach(function(o,i){g+='<circle cx="'+(x+o[0]*s)+'" cy="'+(140+o[1]*s)+'" r="'+((i%2?15:19)*s)+'" fill="'+(blossom&&i%2?"#0d47a1":"#15263a")+'" opacity="'+(blossom&&i%2?.92:.9)+'"/>';});
      return g;}
    var scenes=[
    // জানুয়ারি: শীতের কুয়াশা, খেজুর গাছে রসের হাঁড়ি
    sun(648,42,24)+birds(120,34)+
    '<path d="M300 140 q6-58-16-92M284 48 q-42-20-74 2M284 48 q-18-34-52-38M284 48 q14-36 48-40M284 48 q42-16 70 8" stroke="#292524" stroke-width="9" fill="none" stroke-linecap="round"/>'+
    '<path d="M296 74 h34 l-6 30 h-22z" fill="#0a3a85"/><path d="M300 74 q13-14 26 0" stroke="#12437c" stroke-width="5" fill="none"/>'+
    '<path d="M470 140 q4-46-12-74M458 66 q-34-16-60 0M458 66 q12-30 40-34M458 66 q34-12 56 8" stroke="#44403c" stroke-width="7" fill="none" stroke-linecap="round"/>'+
    ground()+'<g fill="#fff" opacity=".55"><ellipse cx="200" cy="118" rx="230" ry="17"/><ellipse cx="590" cy="104" rx="260" ry="15"/><ellipse cx="400" cy="132" rx="330" ry="14"/></g>',
    // ফেব্রুয়ারি: শহীদ মিনার, লাল সূর্য, গাঁদা ফুল
    '<circle cx="400" cy="58" r="34" fill="#dc2626"/>'+birds(110,36)+birds(610,30)+
    '<path d="M318 140V64l20 76M362 140V34l22 106M408 140V26l22 114M454 140V58l18 82" fill="#292524"/>'+
    ground()+'<g>'+[150,205,260,540,595,650].map(function(x,i){return '<circle cx="'+x+'" cy="'+(146+(i%2)*6)+'" r="8" fill="'+(i%2?"#42a5f5":"#0d47a1")+'"/><circle cx="'+x+'" cy="'+(146+(i%2)*6)+'" r="3" fill="#eef5fe"/>';}).join("")+'</g>',
    // মার্চ: পতাকা, বসন্তের পলাশ
    sun(140,40,23)+birds(560,34)+tree(640,1.05,true)+tree(150,.8,true)+
    '<rect x="392" y="18" width="8" height="124" fill="#292524"/><path d="M400 22h118l-26 27 26 27H400z" fill="#0d47a1"/><circle cx="446" cy="49" r="16" fill="#fff"/>'+
    ground()+'<g fill="#0d47a1">'+[230,275,520,565].map(function(x){return '<circle cx="'+x+'" cy="148" r="6"/>';}).join("")+'</g>',
    // এপ্রিল: পহেলা বৈশাখের ঘুড়ি, আমের মুকুল, আলপনা
    sun(676,38,24)+
    '<path d="M330 22l58 52-58 52-58-52z" fill="#0d47a1"/><path d="M330 22v104M272 74h116" stroke="#eef5fe" stroke-width="4"/><path d="M330 126 q-24 16 2 24" stroke="#292524" stroke-width="3" fill="none"/>'+
    '<path d="M520 30l38 34-38 34-38-34z" fill="#42a5f5"/><path d="M520 98 q-16 14 0 22" stroke="#292524" stroke-width="3" fill="none"/>'+
    '<path d="M90 140 q10-54 52-78M142 62 q34-22 62-8" stroke="#292524" stroke-width="8" fill="none" stroke-linecap="round"/><g fill="#42a5f5">'+[[120,72],[152,54],[186,58],[104,94],[140,84]].map(function(o){return '<circle cx="'+o[0]+'" cy="'+o[1]+'" r="9"/>';}).join("")+'</g>'+
    ground()+'<path d="M250 150 q28-16 56 0 q28 16 56 0 q28-16 56 0" stroke="#42a5f5" stroke-width="5" fill="none" stroke-linecap="round"/>',
    // মে: বুদ্ধপূর্ণিমার চাঁদ, পদ্ম-প্রদীপ, গ্রীষ্মের ফল
    '<path d="M150 24a40 40 0 1 0 30 68 50 50 0 1 1-30-68" fill="#42a5f5"/>'+birds(560,36)+tree(640,1,false)+
    '<g fill="#0d47a1"><circle cx="606" cy="86" r="11"/><circle cx="648" cy="72" r="12"/><circle cx="682" cy="94" r="10"/></g>'+
    '<path d="M0 124q100-16 200 0t200 0 200 0 200 0v36H0z" fill="#292524"/>'+
    '<g>'+[250,400,540].map(function(x){return '<path d="M'+(x-34)+' 128 q34 20 68 0 q-14 18-34 18 q-20 0-34-18" fill="#0d47a1"/><circle cx="'+x+'" cy="122" r="7" fill="#42a5f5"/>';}).join("")+'</g>',
    // জুন: বর্ষার বৃষ্টি, কদম, ছাতা
    '<ellipse cx="300" cy="46" rx="150" ry="38" fill="#292524"/><ellipse cx="470" cy="36" rx="130" ry="34" fill="#44403c"/><ellipse cx="150" cy="58" rx="95" ry="28" fill="#57534e"/>'+
    '<g stroke="#0d47a1" stroke-width="6" stroke-linecap="round">'+[120,200,280,360,440,520,600].map(function(x,i){return '<path d="M'+x+' '+(86+(i%2)*10)+' l-14 34"/>';}).join("")+'</g>'+
    '<path d="M620 140v-44M562 100a58 40 0 0 1 116 0z" fill="#0a3a85"/><path d="M620 96v44q0 12-14 10" stroke="#292524" stroke-width="6" fill="none"/>'+
    tree(120,.75,false)+'<g fill="#42a5f5"><circle cx="92" cy="82" r="9"/><circle cx="128" cy="66" r="10"/><circle cx="154" cy="88" r="8"/></g>'+
    ground()+'<g stroke="#42a5f5" stroke-width="3" fill="none" opacity=".8"><ellipse cx="300" cy="148" rx="34" ry="5"/><ellipse cx="470" cy="152" rx="44" ry="5"/></g>',
    // জুলাই: হাওরের নৌকা, শাপলা
    sun(130,40,23)+birds(540,34)+
    '<path d="M0 104 Q120 62 240 96 T520 92 T800 100 V160 H0Z" fill="#44403c" opacity=".35"/>'+
    '<path d="M0 122q100-14 200 0t200 0 200 0 200 0v38H0z" fill="#1c1917"/>'+
    '<path d="M300 118q100 30 200 0l-30 24H332z" fill="#0a3a85"/><path d="M356 118v-34q44-30 88 0v34z" fill="#292524"/><rect x="388" y="94" width="24" height="24" rx="10" fill="#e1eefd"/>'+
    '<g>'+[150,620,700].map(function(x){return '<path d="M'+x+' 140 q10-18 22-6 q-4 14-22 6M'+x+' 140 q-14-14-24-2 q8 12 24 2" fill="#0d47a1"/><circle cx="'+x+'" cy="132" r="6" fill="#42a5f5"/>';}).join("")+'</g>',
    // আগস্ট: নদীতে পালতোলা নৌকা, মেঘ
    '<ellipse cx="170" cy="42" rx="105" ry="28" fill="#44403c"/><ellipse cx="640" cy="36" rx="90" ry="24" fill="#57534e"/>'+sun(430,44,22)+
    '<path d="M0 126q100-14 200 0t200 0 200 0 200 0v34H0z" fill="#1c1917"/>'+
    '<path d="M300 122q95 28 190 0l-28 22H330z" fill="#12437c"/><rect x="390" y="34" width="7" height="88" fill="#292524"/>'+
    '<path d="M397 38l74 76h-74z" fill="#fff"/><path d="M390 48l-58 66h58z" fill="#42a5f5"/>'+
    '<g stroke="#42a5f5" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M120 142h70M560 146h84M240 152h56"/></g>',
    // সেপ্টেম্বর: শরতের কাশফুল
    sun(660,40,24)+birds(130,34)+
    '<g stroke="#292524" stroke-width="5" stroke-linecap="round">'+[170,230,300,380,460,540].map(function(x,i){return '<path d="M'+x+' 142 q'+(i%2?14:-12)+' -52 '+(i%2?22:-20)+' -84"/>';}).join("")+'</g>'+
    '<g fill="#fff">'+[150,214,282,402,482,562].map(function(x,i){return '<ellipse cx="'+x+'" cy="'+(52+(i%2)*8)+'" rx="17" ry="34" transform="rotate('+(i%2?14:-14)+' '+x+' 60)"/>';}).join("")+'</g>'+
    ground()+'<path d="M0 146q200-12 400 0t400 0" stroke="#0d47a1" stroke-width="4" fill="none" opacity=".6"/>',
    // অক্টোবর: দুর্গাপূজার প্রদীপ, গাঁদার মালা, শরৎ
    sun(132,40,22)+
    '<path d="M300 140V70q100-58 200 0v70" fill="none" stroke="#292524" stroke-width="12"/><path d="M330 140V84q70-40 140 0v56" fill="none" stroke="#0a3a85" stroke-width="7"/>'+
    '<g>'+[320,365,410,455,490].map(function(x,i){return '<circle cx="'+x+'" cy="'+(58+Math.abs(i-2)*-8+16)+'" r="9" fill="'+(i%2?"#42a5f5":"#0d47a1")+'"/>';}).join("")+'</g>'+
    ground()+'<g>'+[170,250,550,630].map(function(x){return '<path d="M'+(x-30)+' 138 q30 18 60 0 q-12 14-30 14 q-18 0-30-14" fill="#12437c"/><path d="M'+x+' 112 q12 14 0 24 q-12-10 0-24" fill="#42a5f5"/>';}).join("")+'</g>',
    // নভেম্বর: নবান্ন, ধানের আঁটি, গোলা
    sun(650,42,25)+birds(120,34)+
    '<path d="M560 140V92h110v48z" fill="#292524"/><path d="M548 94l67-40 67 40z" fill="#0a3a85"/>'+
    '<g stroke="#1169ce" stroke-width="6" stroke-linecap="round">'+[220,262,304,346].map(function(x,i){return '<path d="M'+x+' 142 q'+(i-1.5)*10+' -56 '+(i-1.5)*22+' -88"/>';}).join("")+'</g>'+
    '<g fill="#42a5f5">'+[188,240,306,372].map(function(x){return '<ellipse cx="'+x+'" cy="52" rx="13" ry="26"/>';}).join("")+'</g>'+
    '<path d="M250 116h92l-10 18h-72z" fill="#12437c"/>'+ground(),
    // ডিসেম্বর: শীত, বিজয় দিবসের স্মৃতিসৌধ, বড়দিনের তারা
    sun(140,42,22)+birds(300,32)+
    '<path d="M330 140l34-104 18 104M388 140l16-104 36 104" fill="#292524"/>'+
    '<path d="M596 140l34-78 34 78zM606 104l24-52 24 52z" fill="#15263a"/><path d="M630 22l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z" fill="#42a5f5"/>'+
    '<g>'+[[618,96],[642,112],[626,126]].map(function(o){return '<circle cx="'+o[0]+'" cy="'+o[1]+'" r="5" fill="#0d47a1"/>';}).join("")+'</g>'+
    ground()+'<g fill="#fff" opacity=".5"><ellipse cx="230" cy="122" rx="240" ry="15"/><ellipse cx="600" cy="134" rx="260" ry="13"/></g>'];
    return '<div class="hol-month-art" aria-hidden="true"><svg viewBox="0 0 800 160" preserveAspectRatio="xMidYMid meet" focusable="false">'+sky+scenes[m]+'</svg></div>';
  }
  var byDate={};H.forEach(function(h){(byDate[h.date]=byDate[h.date]||[]).push(h);});
  // হাতে কলমে দাগ দেওয়ার মতো বৃত্ত: প্রতিটি তারিখে সামান্য আলাদা ঘূর্ণন/আকৃতি
  function handMark(day,m){
    var paths=[
      "M50 7 C72 5 93 18 94 42 C95 68 76 91 49 93 C24 95 6 78 7 51 C8 25 27 9 54 8 C66 7 78 12 86 20",
      "M47 8 C70 4 94 20 93 47 C92 73 71 94 45 92 C20 90 5 72 8 46 C11 21 29 8 52 9 C63 10 74 14 82 22",
      "M52 6 C76 8 95 24 92 50 C89 76 68 93 43 91 C19 89 6 70 9 44 C12 19 31 7 56 8 C68 8 80 14 88 23"];
    var rot=((day*37+m*13)%13)-6;
    return '<svg class="hol-hand-mark" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="transform:rotate('+rot+'deg)"><path d="'+paths[(day+m)%3]+'"/><path class="hol-hand-mark-2" d="'+paths[(day+m+1)%3]+'"/></svg>';
  }
  var weekHeads=["রবি","সোম","মঙ্গল","বুধ","বৃহস্পতি","শুক্র","শনি"],html="";
  for(var m=0;m<12;m++){
    var first=new Date(year,m,1),days=new Date(year,m+1,0).getDate(),items=H.filter(function(h){return parse(h.date).getMonth()===m;});
    var distinctDays={};items.forEach(function(h){distinctDays[h.date]=1;});var dayCount=Object.keys(distinctDays).length;
    var sticky="";
    if(today.getFullYear()===year&&today.getMonth()===m&&n1){var dd=diff(n1.d);
      sticky='<aside class="hol-sticky-note" aria-label="পরের সরকারি ছুটির কাউন্টডাউন"><span>📌 পরের ছুটি</span><strong>'+
        (dd===0?"আজই ছুটি!":dd===1?"আগামীকাল":bn(dd)+" দিন পরে")+'</strong><small>'+esc(holName(n1.h))+'<br>'+bn(n1.d.getDate())+' '+MONTHS[n1.d.getMonth()]+' '+bn(n1.d.getFullYear())+'</small></aside>';}
    html+='<section class="hol-month'+(today.getFullYear()===year&&today.getMonth()===m?' is-current':'')+'" aria-label="'+MONTHS[m]+' '+bn(year)+' ক্যালেন্ডার">'+
       '<div class="hol-spiral" aria-hidden="true">'+Array(14).join('<i></i>')+'</div>'+monthArt(m)+sticky+
      '<header><h3>'+MONTHS[m]+' <small>'+bn(year)+'</small></h3><span>'+(dayCount?bn(dayCount)+' দিন ছুটি':'ছুটি নেই')+'</span></header><div class="hol-month-body">'+
      '<div class="hol-week" aria-hidden="true">'+weekHeads.map(function(w,i){return '<span'+(i>=5?' class="is-weekend"':'')+'>'+w+'</span>';}).join("")+'</div><div class="hol-days">';
    for(var b=0;b<first.getDay();b++)html+='<span class="hol-day is-blank" aria-hidden="true"></span>';
    for(var day=1;day<=days;day++){var d=new Date(year,m,day),key=year+"-"+String(m+1).padStart(2,"0")+"-"+String(day).padStart(2,"0"),hs=byDate[key]||[];
      var cls="hol-day"+(d.getDay()>=5?" is-weekend":"")+(hs.length?" is-holiday":"")+(d.toDateString()===today.toDateString()?" is-today":"");
      var label=fmt(d)+", "+DAYS[d.getDay()]+(hs.length?": "+hs.map(function(h){return h.name;}).join(", "):"");
      html+='<span class="'+cls+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+(hs.length?handMark(day,m):"")+'<b>'+bn(day)+'</b></span>';}
    html+='</div><div class="hol-month-list">'+(items.length?items.map(function(h){var d=parse(h.date);
      return '<p><strong>'+bn(d.getDate())+' '+MONTHS[m]+'</strong><span>'+esc(h.name)+(h.moon?' 🌙':'')+(h.en?' <em>'+esc(h.en)+'</em>':'')+'<small>'+DAYS[d.getDay()]+' · '+esc(h.type)+(h.note?' · '+esc(h.note):'')+'</small></span></p>';}).join("")
      :'<p class="holiday-empty">এই মাসে সরকারি ছুটি নেই — শুক্র-শনিই ভরসা।</p>')+'</div></div></section>';}
  page.innerHTML='<div class="hol-cal-stage">'+html+'</div>';
  var stage=page.querySelector(".hol-cal-stage"),slides=stage.children;
  var idx=(today.getFullYear()===year?today.getMonth():0),animating=false;
  function label(){var lab=document.getElementById("holCalLabel");if(lab)lab.textContent=MONTHS[idx]+" "+bn(year)+" · "+bn(idx+1)+"/"+bn(12);}
  function layout(){
    for(var i=0;i<slides.length;i++){var on=i===idx;
      slides[i].classList.toggle("is-active",on);slides[i].classList.remove("is-under");
      slides[i].setAttribute("aria-hidden",on?"false":"true");}
    stage.style.height="";label();
  }
  function show(n,dir){
    var target=(n+12)%12;
    if(animating||target===idx)return;
    var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!dir||reduced){idx=target;layout();return;}
    animating=true;
    var outgoing=slides[idx],incoming=slides[target];
    // মাপ নেওয়ার জন্য আগত পাতাটা নিচে বসাই
    incoming.classList.add("is-under");incoming.setAttribute("aria-hidden","false");
    var hOut=outgoing.offsetHeight,hIn=incoming.offsetHeight;
    stage.style.height=Math.max(hOut,hIn)+"px";
    // উল্টানো পাতা: সামনে আসল পাতার কপি, পেছনে কাগজের উল্টো পিঠ
    var sheet=document.createElement("div");
    sheet.className="hol-flip-sheet "+(dir>0?"flip-next":"flip-prev");
    var front=document.createElement("div");front.className="hol-flip-face hol-flip-front";
    var clone=(dir>0?outgoing:incoming).cloneNode(true);
    clone.classList.remove("is-active","is-under");clone.removeAttribute("aria-hidden");
    front.appendChild(clone);
    var back=document.createElement("div");back.className="hol-flip-face hol-flip-back";
    back.innerHTML='<span class="hol-flip-back-month">'+MONTHS[dir>0?idx:target]+' '+bn(year)+'</span>';
    sheet.appendChild(front);sheet.appendChild(back);
    sheet.style.height=(dir>0?hOut:hIn)+"px";
    var shade=document.createElement("div");shade.className="hol-flip-shade "+(dir>0?"flip-next":"flip-prev");
    stage.appendChild(shade);stage.appendChild(sheet);
    if(dir>0){outgoing.classList.remove("is-active");outgoing.setAttribute("aria-hidden","true");}
    idx=target;label();
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      sheet.classList.add("is-flipping");shade.classList.add("is-flipping");
      stage.style.height=hIn+"px";
    });});
    var done=false;
    function finish(){if(done)return;done=true;
      sheet.remove();shade.remove();animating=false;layout();}
    sheet.addEventListener("animationend",finish);
    setTimeout(finish,1050);
  }
  var prev=document.getElementById("holCalPrev"),next=document.getElementById("holCalNext");
  if(prev)prev.addEventListener("click",function(){show(idx-1,-1);});
  if(next)next.addEventListener("click",function(){show(idx+1,1);});
  page.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")show(idx-1,-1);if(e.key==="ArrowRight")show(idx+1,1);});
  var tx=null,ty=null;
  page.addEventListener("touchstart",function(e){tx=e.changedTouches[0].clientX;ty=e.changedTouches[0].clientY;},{passive:true});
  page.addEventListener("touchend",function(e){if(tx===null)return;var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)show(idx+(dx<0?1:-1),dx<0?1:-1);tx=ty=null;},{passive:true});
  layout();
 }
 yearBtns.forEach(function(b){b.addEventListener("click",function(){renderYear(+b.getAttribute("data-hol-year"));});});
 renderYear(selectedYear);
}
// Colour picker is initialised independently at the top of this file.
})();
"""

SHORT = {
 "যিশুখ্রিস্টের জন্মদিন (বড়দিন)": "বড়দিন",
 "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস": "শহীদ দিবস",
 "স্বাধীনতা ও জাতীয় দিবস": "স্বাধীনতা দিবস",
 "পহেলা বৈশাখ (বাংলা নববর্ষ)": "পহেলা বৈশাখ",
 "বুদ্ধপূর্ণিমা (বৈশাখী পূর্ণিমা)": "বুদ্ধপূর্ণিমা",
 "শ্রীকৃষ্ণের জন্মাষ্টমী": "জন্মাষ্টমী",
 "জাতীয় বিপ্লব ও সংহতি দিবস": "জাতীয় বিপ্লব ও সংহতি দিবস",
 "ঈদুল ফিতরের ছুটি (ঈদের আগে)": "ঈদুল ফিতরের ছুটি",
 "ঈদুল ফিতরের ছুটি (ঈদের পরে)": "ঈদুল ফিতরের ছুটি",
 "ঈদুল আজহার ছুটি (ঈদের আগে)": "ঈদুল আজহার ছুটি",
 "ঈদুল আজহার ছুটি (ঈদের পরে)": "ঈদুল আজহার ছুটি",
}

def sync_tips_data():
    """টপবারের (js/tips.js) পরের-ছুটি তথ্য এই তালিকা থেকেই বসে।"""
    rows = [[d, SHORT.get(n, n), 1 if m else 0] for d, n, t, m, note in HOLIDAYS + HOLIDAYS_2027]
    block = ("// HOLIDAYS-DATA-START (tools/build_holidays.py দিয়ে তৈরি)\n"
             "  var HOLIDAYS = " + json.dumps(rows, ensure_ascii=False) + ";\n"
             "  // HOLIDAYS-DATA-END")
    path = ROOT / "js" / "tips.js"
    text = path.read_text(encoding="utf-8")
    text2 = re.sub(r"// HOLIDAYS-DATA-START.*?// HOLIDAYS-DATA-END", block, text, flags=re.S)
    if text2 == text and block not in text:
        raise SystemExit("tips.js-এ HOLIDAYS-DATA মার্কার পাওয়া যায়নি")
    path.write_text(text2, encoding="utf-8")


def main():
    sync_tips_data()
    data = [{"date": d, "name": n, "en": EN.get(n, ""), "type": t, "moon": m, "note": note}
            for d, n, t, m, note in HOLIDAYS + HOLIDAYS_2027]
    (ROOT / "js" / "holidays.js").write_text(
        "// সরকারি ছুটি ২০২৬–২০২৭ — tools/build_holidays.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.HOLIDAYS_ALL = " + json.dumps(data, ensure_ascii=False) + ";\n"
        "window.HOLIDAY_YEARS = " + json.dumps({"2026":{"total":28,"general":14,"executive":14},"2027":{"total":29,"general":15,"executive":14}}) + ";\n" + JS,
        encoding="utf-8")
    title = "সরকারি ছুটি ২০২৬ ও ২০২৭ — বাংলাদেশের ছুটির তালিকা ও টানা ছুটি"
    desc = ("২০২৬ ও ২০২৭ সালের সরকারি ছুটির পূর্ণ তালিকা — ২০২৬ সালে মোট ২৮ দিন, "
            "২০২৭ সালে সাধারণ ১৫ ও নির্বাহী আদেশে ১৪ মিলিয়ে ২৯ দিন। কাউন্টডাউন, ক্যালেন্ডার আর টানা ছুটির হিসাব।")
    url = SITE + "/public-holidays"
    jsonld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
         "url": url, "inLanguage": "bn", "publisher": ORG},
        breadcrumb_ld([("হোম", SITE + "/"), ("সরকারি ছুটি", url)]),
    ]
    main_html = f"""<section class="hol-page" id="public-holidays">
    <div class="container">
      <div class="hol-hero">
        <div class="hol-hero-copy">
          <p class="kicker">বাংলাদেশ · সরকারি ছুটির দিনপঞ্জি</p>
          <h1><span class="hol-title-mark">ছুটির তালিকা</span> <span class="hol-title-year" id="holTitleYear">২০২৬–২৭</span></h1>
          <div class="hol-year-toggle" role="group" aria-label="সাল পছন্দ করুন"><button type="button" data-hol-year="2026" aria-pressed="true">২০২৬</button><button type="button" data-hol-year="2027" aria-pressed="false">২০২৭</button></div>
          <p class="hol-lead" id="holLead">কাজের ফাঁকে কবে একটু দূরে যাওয়া যায়, তার হিসাব এক পেজেই। সাধারণ ছুটি ১৪ দিন ও নির্বাহী আদেশে ১৪ দিন মিলিয়ে মোট <strong>২৮ দিন</strong> — পরের ছুটি, টানা বিরতি আর পুরো বছরের ক্যালেন্ডার দেখে ভ্রমণের দিন ঠিক করুন।</p>
          <div class="hol-stats" aria-label="ছুটির পরিসংখ্যান">
            <div><strong id="holStatTotal">২৮</strong><span>মোট সরকারি ছুটি</span><small id="holStatTotalSmall">সাধারণ ১৪ + নির্বাহী ১৪</small></div>
            <div><strong id="holStatRemaining">—</strong><span>সামনে বাকি তারিখ</span><small>আজ থেকে হিসাব</small></div>
            <div><strong id="holStatWeekend">—</strong><span>শুক্র-শনিতে পড়েছে</span><small>সাপ্তাহিক ছুটির সঙ্গে মিলেছে</small></div>
          </div>
          <div class="hol-hero-actions">
            <a class="hol-btn hol-btn-primary" href="#holidayCalendarSection">📅 ক্যালেন্ডার দেখুন</a>
            <a class="hol-btn" href="#holidayLongSection">🧳 টানা ছুটি দেখুন</a>
            <a class="hol-btn" href="#holidayDownloadSection">🖨️ A4 ক্যালেন্ডার ডাউনলোড</a>
          </div>
        </div>
        <div class="hol-hang-wrap" aria-live="polite">
          <div class="hol-rings" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="hol-hang-card" id="holidayHangCard">
            <div class="hol-hang-top"><span>পরের সরকারি ছুটি</span><strong>হিসাব হচ্ছে…</strong></div>
            <div class="hol-hang-body"><span class="hol-hang-day">হিসাব হচ্ছে…</span><strong class="hol-hang-date">…</strong><h2>একটু অপেক্ষা করুন</h2></div>
          </div>
        </div>
      </div>

      <section class="hol-block" id="holidayLongSection" aria-labelledby="holLongTitle">
        <div class="hol-block-head">
          <div><p class="kicker">ভ্রমণের সুযোগ</p><h2 id="holLongTitle">টানা ছুটির টিকিট</h2></div>
          <p>সামনের <strong>২টি টানা ছুটি</strong> দেখানো হচ্ছে — সরকারি ছুটির সঙ্গে শুক্র-শনি মিলিয়ে <strong>৩ দিন বা তার বেশি</strong> বিরতি।</p>
        </div>
        <div class="hol-ticket-grid" id="holidayLongBreaks"><p class="holiday-empty">টানা ছুটির হিসাব হচ্ছে…</p></div>
      </section>

      <section class="hol-block" id="holidayCalendarSection" aria-labelledby="holCalendarTitle">
        <div class="hol-block-head">
          <div><p class="kicker">এক নজরে পুরো বছর</p><h2 id="holCalendarTitle">ছুটির ক্যালেন্ডার</h2></div>
          <div class="hol-legend" aria-label="ক্যালেন্ডারের চিহ্ন">
            <span><i class="is-holiday"></i>সরকারি ছুটি</span><span><i class="is-weekend"></i>শুক্র-শনি</span><span><i class="is-today"></i>আজ</span>
          </div>
        </div>
        <div class="hol-cal-controls"><button type="button" id="holCalPrev" aria-label="আগের মাস">‹ আগের মাস</button><strong id="holCalLabel" aria-live="polite"></strong><button type="button" id="holCalNext" aria-label="পরের মাস">পরের মাস ›</button></div>
        <div class="hol-calendar-grid" id="holidayCalendar" tabindex="0" aria-label="মাসের ক্যালেন্ডার, বামে ডানে সোয়াইপ করুন"><p class="holiday-empty">ক্যালেন্ডার তৈরি হচ্ছে…</p></div>
      </section>


      <section class="hol-block" id="holidayDownloadSection" aria-labelledby="holDownloadTitle" data-view-card="holiday-calendar-2027">
        <div class="hol-block-head">
          <div><p class="kicker">A4 প্রিন্ট · ফ্রি ডাউনলোড</p><h2 id="holDownloadTitle">২০২৭ সালের ছুটির ক্যালেন্ডার ডাউনলোড</h2></div>
          <p>১২ মাসের ক্যালেন্ডার এক পেজে — ছুটির দিনে লাল দাগ, নিচে ছুটির বিস্তারিত। <strong>পছন্দের রঙ</strong> বেছে PNG বা PDF ডাউনলোড করুন, বাসা/অফিসে প্রিন্ট করে টাঙিয়ে রাখুন।</p>
        </div>
        <div class="hol-dl">
          <figure class="hol-dl-preview" id="holCalPreviewWrap" data-view-card="holiday-calendar-2027-blue"><img id="holCalPreview" src="images/calendar-2027/holiday-calendar-2027-blue-thumb.jpg" alt="২০২৭ সালের সরকারি ছুটির A4 ক্যালেন্ডার — নীল রঙ" width="480" height="679" loading="lazy"></figure>
          <div class="hol-dl-side">
            <p class="hol-dl-label">🎨 রঙ পছন্দ করুন</p>
            <div class="hol-dl-themes" role="group" aria-label="ক্যালেন্ডারের রঙ পছন্দ করুন">
              <button type="button" data-cal-theme="blue" data-cal-label="নীল" class="is-active" aria-pressed="true"><i style="--sw:#0d47a1"></i>নীল</button>
              <button type="button" data-cal-theme="green" data-cal-label="সবুজ" aria-pressed="false"><i style="--sw:#00695c"></i>সবুজ</button>
              <button type="button" data-cal-theme="maroon" data-cal-label="মেরুন" aria-pressed="false"><i style="--sw:#880e4f"></i>মেরুন</button>
              <button type="button" data-cal-theme="purple" data-cal-label="বেগুনি" aria-pressed="false"><i style="--sw:#4527a0"></i>বেগুনি</button>
              <button type="button" data-cal-theme="bw" data-cal-label="সাদা-কালো" aria-pressed="false"><i style="--sw:linear-gradient(135deg,#111 50%,#fff 50%)"></i>সাদা-কালো</button>
            </div>
            <p class="hol-dl-chosen" id="holCalThemeName" aria-live="polite">নীল রঙের ক্যালেন্ডার বেছে নিয়েছেন</p>
            <div class="hol-dl-actions">
              <a class="hol-btn hol-btn-primary" id="holCalPng" href="images/calendar-2027/holiday-calendar-2027-blue.png" download="vromon-ar-golpo-holiday-calendar-2027-blue.png" data-download-card="holiday-calendar-2027-blue-png">⬇ PNG ডাউনলোড (A4)</a>
              <a class="hol-btn" id="holCalPdf" href="images/calendar-2027/holiday-calendar-2027-blue.pdf" download="vromon-ar-golpo-holiday-calendar-2027-blue.pdf" data-download-card="holiday-calendar-2027-blue-pdf">⬇ PDF ডাউনলোড (প্রিন্ট)</a>
            </div>
            <small class="hol-dl-note">A4 সাইজ, ৩০০ dpi — প্রিন্টে ঝাপসা হবে না। সাদা-কালোটা কম খরচে প্রিন্টের জন্য। * চাঁদ দেখা সাপেক্ষে কিছু তারিখ বদলাতে পারে।</small>
          </div>
        </div>
      </section>

      <div class="holiday-note">
        <p>🌙 চিহ্ন দেওয়া ছুটির তারিখ <strong>চাঁদ দেখার ওপর নির্ভরশীল</strong> — সরকারি ঘোষণায় তারিখ বদলাতে পারে। ভ্রমণ বা টিকিট বুকিংয়ের আগে সর্বশেষ সরকারি ঘোষণা যাচাই করে নিন। বিস্তারিত সূত্র <a href="credits#holiday-sources">ওপেন সোর্স ও কৃতজ্ঞতা</a> পেজে দেওয়া আছে।</p>
        <p><a href="popular">🔥 জনপ্রিয় গাইড →</a> · <a href="map">🗺️ মানচিত্রে জেলা খুঁজুন</a> · <a href="train">🚆 ট্রেনের তথ্য</a> · <a href="bus">🚌 বাস খুঁজুন</a></p>
      </div>
    </div>
  </section>"""
    page = f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="canonical" href="{url}">
{seo_tags(title, desc, url, "website", jsonld)}
<link rel="icon" type="image/png" href="images/avatar.png?v=20261220phonelogo">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&family=Galada&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.min.css?v={CACHE}">
</head><body>
{header("", "public-holidays")}
<main id="main" tabindex="-1">{main_html}</main>
{footer("")}
<script src="js/holidays.js?v={CACHE}" defer></script>
</body></html>"""
    (ROOT / "public-holidays.html").write_text(page, encoding="utf-8")
    print(f"public-holidays.html built: 2026 {len(HOLIDAYS)}/28, 2027 {len(HOLIDAYS_2027)}/29")

if __name__ == "__main__":
    main()
