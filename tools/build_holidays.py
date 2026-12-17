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
CACHE = "20261217cy"

JS = r"""
(function(){
"use strict";
var ALL=window.HOLIDAYS_ALL||[];var META=window.HOLIDAY_YEARS||{};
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
function longBreaks(includePast,list,year){var minLen=LONG_BREAK_MIN_DAYS;list=list||ALL;
  var set={};list.forEach(function(h){set[parse(h.date).toDateString()]=1;});
  var runs=[],start=null;
  var first=year?new Date(year,0,1):new Date(today.getFullYear()-1,11,1);
  var last=year?new Date(year+1,11,31):new Date(today.getTime()+800*86400000);
  for(var d=new Date(first);d<=last;d=new Date(d.getTime()+86400000)){
    if(isOff(d,set)){if(!start)start=new Date(d);}
    else{if(start){var end=new Date(d.getTime()-86400000),len=Math.round((end-start)/86400000)+1;
      var hasH=false,names=[];for(var j=0;j<len;j++){var dd=new Date(start.getTime()+j*86400000);if(set[dd.toDateString()])hasH=true;
        list.forEach(function(h){if(parse(h.date).toDateString()===dd.toDateString()&&names.indexOf(h.name)<0)names.push(h.name);});}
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
  '<div class="holiday-info"><h3>'+esc(x.h.name)+(x.h.moon?' <span class="holiday-moon" title="চাঁদ দেখা সাপেক্ষে">🌙</span>':"")+'</h3>'+
  '<p>'+DAYS[x.d.getDay()]+' · '+esc(x.h.type)+(x.h.note?' · '+esc(x.h.note):"")+'</p>'+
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
 var selectedYear=(META[today.getFullYear()]?today.getFullYear():2026);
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
    '<h2>'+esc(n1.h.name)+(n1.h.moon?' <span title="চাঁদ দেখা সাপেক্ষে">🌙</span>':"")+'</h2>'+
    '<p>'+esc(n1.h.type)+(n1.h.note?' · '+esc(n1.h.note):"")+'</p>'+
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
    var sky='<defs><linearGradient id="holSky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7ed"/><stop offset=".55" stop-color="#ffedd5"/><stop offset="1" stop-color="#fed7aa"/></linearGradient></defs><rect width="800" height="160" fill="url(#holSky)"/><circle cx="690" cy="38" r="25" fill="#ffb703"/><circle cx="690" cy="38" r="42" fill="#ffb703" opacity=".18"/><path d="M0 142 Q130 112 260 136 T520 134 T800 128 V160 H0Z" fill="#292524" opacity=".12"/><path d="M28 126 q42-22 84 0M688 126 q42-22 84 0" stroke="#e85d04" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13" fill="none"/>';
    var scenes=[
    '<path d="M0 118 Q90 62 180 112 T400 104 V150 H0Z" fill="#1c1917"/><path d="M42 118l24-58 24 58M292 116l28-70 28 70" stroke="#e85d04" stroke-width="9" fill="none"/>',
    '<path d="M0 128h400v22H0z" fill="#1c1917"/><path d="M150 128V48l18 80M190 128V28l20 100M232 128V55l16 73" fill="#292524"/><circle cx="200" cy="42" r="17" fill="#e85d04"/>',
    '<path d="M0 126h400v24H0z" fill="#1c1917"/><rect x="178" y="24" width="8" height="104" fill="#292524"/><path d="M186 28h92l-22 24 22 24h-92z" fill="#e85d04"/><circle cx="220" cy="52" r="14" fill="#fff"/>',
    '<circle cx="92" cy="48" r="28" fill="#e85d04"/><path d="M92 76q28 34-8 58M250 30l48 48-48 48-48-48z" fill="#ffb703"/><path d="M0 132q100-28 200 0t200 0v18H0z" fill="#1c1917"/>',
    '<path d="M92 28a42 42 0 1 0 34 72 52 52 0 1 1-34-72" fill="#ffb703"/><path d="M210 128V76q48-48 96 0v52z" fill="#1c1917"/><rect x="250" y="94" width="16" height="34" rx="8" fill="#fff1df"/>',
    '<ellipse cx="150" cy="52" rx="76" ry="34" fill="#292524"/><ellipse cx="238" cy="42" rx="62" ry="30" fill="#44403c"/><path d="M92 92l-14 34M160 92l-14 34M228 92l-14 34M296 92l-14 34" stroke="#e85d04" stroke-width="7" stroke-linecap="round"/><path d="M0 140q100-20 200 0t200 0v10H0z" fill="#1c1917"/>',
    '<path d="M0 112q50-18 100 0t100 0 100 0 100 0v38H0z" fill="#1c1917"/><path d="M120 104q80 28 160 0l-24 22H146z" fill="#e85d04"/><rect x="196" y="42" width="7" height="62" fill="#292524"/><path d="M203 46l62 48h-62z" fill="#fff"/>',
    '<circle cx="200" cy="72" r="38" fill="#e85d04"/><path d="M200 8v24M200 112v24M136 72h24M240 72h24M155 27l17 17M228 100l17 17M245 27l-17 17M172 100l-17 17" stroke="#ffb703" stroke-width="9" stroke-linecap="round"/><path d="M0 136h400v14H0z" fill="#1c1917"/>',
    '<path d="M200 132q-74-64-34-112 44 42 34 112M200 132q74-64 34-112-44 42-34 112M200 132V28" stroke="#1c1917" stroke-width="10" fill="none"/><circle cx="200" cy="54" r="18" fill="#e85d04"/><path d="M0 138h400v12H0z" fill="#292524"/>',
    '<path d="M92 108q36 30 72 0l-12 24H104zM236 108q36 30 72 0l-12 24h-48z" fill="#1c1917"/><path d="M128 64q20 28 0 44-20-16 0-44M272 64q20 28 0 44-20-16 0-44" fill="#e85d04"/><circle cx="128" cy="92" r="8" fill="#ffb703"/><circle cx="272" cy="92" r="8" fill="#ffb703"/>',
    '<path d="M0 124q100-34 200-8t200-4v38H0z" fill="#1c1917"/><path d="M96 122V58M96 58q42 8 34 44M96 82q-38-2-34 34M304 122V48M304 48q42 8 34 44M304 76q-38-2-34 34" stroke="#e85d04" stroke-width="8" fill="none"/>',
    '<path d="M0 130h400v20H0z" fill="#1c1917"/><path d="M150 130l28-92 16 92M206 130l16-92 28 92" fill="#292524"/><path d="M318 130l28-76 28 76z" fill="#e85d04"/><circle cx="346" cy="42" r="9" fill="#ffb703"/>'];
    return '<div class="hol-month-art" aria-hidden="true"><svg viewBox="0 0 800 160" preserveAspectRatio="xMidYMid meet" focusable="false">'+sky+'<g transform="translate(200 5)">'+scenes[m]+'</g></svg></div>';
  }
  var byDate={};H.forEach(function(h){(byDate[h.date]=byDate[h.date]||[]).push(h);});
  var weekHeads=["রবি","সোম","মঙ্গল","বুধ","বৃহস্পতি","শুক্র","শনি"],html="";
  for(var m=0;m<12;m++){
    var first=new Date(year,m,1),days=new Date(year,m+1,0).getDate(),items=H.filter(function(h){return parse(h.date).getMonth()===m;});
    var distinctDays={};items.forEach(function(h){distinctDays[h.date]=1;});var dayCount=Object.keys(distinctDays).length;
    var sticky="";
    if(today.getFullYear()===year&&today.getMonth()===m&&n1){var dd=diff(n1.d);
      sticky='<aside class="hol-sticky-note" aria-label="পরের সরকারি ছুটির কাউন্টডাউন"><span>📌 পরের ছুটি</span><strong>'+
        (dd===0?"আজই ছুটি!":dd===1?"আগামীকাল":bn(dd)+" দিন পরে")+'</strong><small>'+esc(n1.h.name)+'<br>'+bn(n1.d.getDate())+' '+MONTHS[n1.d.getMonth()]+' '+bn(n1.d.getFullYear())+'</small></aside>';}
    html+='<section class="hol-month'+(today.getFullYear()===year&&today.getMonth()===m?' is-current':'')+'" aria-label="'+MONTHS[m]+' '+bn(year)+' ক্যালেন্ডার">'+
       '<div class="hol-spiral" aria-hidden="true">'+Array(14).join('<i></i>')+'</div>'+monthArt(m)+sticky+
      '<header><h3>'+MONTHS[m]+' <small>'+bn(year)+'</small></h3><span>'+(dayCount?bn(dayCount)+' দিন ছুটি':'ছুটি নেই')+'</span></header><div class="hol-month-body">'+
      '<div class="hol-week" aria-hidden="true">'+weekHeads.map(function(w,i){return '<span'+(i>=5?' class="is-weekend"':'')+'>'+w+'</span>';}).join("")+'</div><div class="hol-days">';
    for(var b=0;b<first.getDay();b++)html+='<span class="hol-day is-blank" aria-hidden="true"></span>';
    for(var day=1;day<=days;day++){var d=new Date(year,m,day),key=year+"-"+String(m+1).padStart(2,"0")+"-"+String(day).padStart(2,"0"),hs=byDate[key]||[];
      var cls="hol-day"+(d.getDay()>=5?" is-weekend":"")+(hs.length?" is-holiday":"")+(d.toDateString()===today.toDateString()?" is-today":"");
      var label=fmt(d)+", "+DAYS[d.getDay()]+(hs.length?": "+hs.map(function(h){return h.name;}).join(", "):"");
      html+='<span class="'+cls+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+bn(day)+(hs.length?'<i aria-hidden="true"></i>':"")+'</span>';}
    html+='</div><div class="hol-month-list">'+(items.length?items.map(function(h){var d=parse(h.date);
      return '<p><strong>'+bn(d.getDate())+' '+MONTHS[m]+'</strong><span>'+esc(h.name)+(h.moon?' 🌙':'')+(h.en?' <em>'+esc(h.en)+'</em>':'')+'<small>'+DAYS[d.getDay()]+' · '+esc(h.type)+(h.note?' · '+esc(h.note):'')+'</small></span></p>';}).join("")
      :'<p class="holiday-empty">এই মাসে সরকারি ছুটি নেই — শুক্র-শনিই ভরসা।</p>')+'</div></div></section>';}
  page.innerHTML='<div class="hol-cal-track">'+html+'</div>';
  var track=page.querySelector(".hol-cal-track"),slides=track.children;
  var idx=(today.getFullYear()===year?today.getMonth():0),animating=false;
  function show(n,dir){
    idx=(n+12)%12;
    if(dir&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!animating){
      animating=true;track.classList.remove("flip-next","flip-prev");void track.offsetWidth;
      track.classList.add(dir>0?"flip-next":"flip-prev");
      setTimeout(function(){track.classList.remove("flip-next","flip-prev");animating=false;},520);
    }
    track.style.transform="translateX(-"+(idx*100)+"%)";
    for(var i=0;i<slides.length;i++)slides[i].setAttribute("aria-hidden",i===idx?"false":"true");
    var lab=document.getElementById("holCalLabel");if(lab)lab.textContent=MONTHS[idx]+" "+bn(year)+" · "+bn(idx+1)+"/"+bn(12);
  }
  var prev=document.getElementById("holCalPrev"),next=document.getElementById("holCalNext");
  if(prev)prev.addEventListener("click",function(){show(idx-1,-1);});
  if(next)next.addEventListener("click",function(){show(idx+1,1);});
  page.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")show(idx-1,-1);if(e.key==="ArrowRight")show(idx+1,1);});
  var tx=null,ty=null;
  page.addEventListener("touchstart",function(e){tx=e.changedTouches[0].clientX;ty=e.changedTouches[0].clientY;},{passive:true});
  page.addEventListener("touchend",function(e){if(tx===null)return;var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)show(idx+(dx<0?1:-1),dx<0?1:-1);tx=ty=null;},{passive:true});
  show(idx,0);
 }
 yearBtns.forEach(function(b){b.addEventListener("click",function(){renderYear(+b.getAttribute("data-hol-year"));});});
 renderYear(selectedYear);
}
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
          <h1><span class="hol-title-mark">ছুটির তালিকা</span> <span class="hol-title-year" id="holTitleYear">২০২৬</span></h1>
          <div class="hol-year-toggle" role="group" aria-label="সাল বেছে নিন"><button type="button" data-hol-year="2026" aria-pressed="true">২০২৬</button><button type="button" data-hol-year="2027" aria-pressed="false">২০২৭</button></div>
          <p class="hol-lead" id="holLead">কাজের ফাঁকে কবে একটু দূরে যাওয়া যায়, তার হিসাব এক পেজেই। সাধারণ ছুটি ১৪ দিন ও নির্বাহী আদেশে ১৪ দিন মিলিয়ে মোট <strong>২৮ দিন</strong> — পরের ছুটি, টানা বিরতি আর পুরো বছরের ক্যালেন্ডার দেখে ভ্রমণের দিন ঠিক করুন।</p>
          <div class="hol-stats" aria-label="ছুটির পরিসংখ্যান">
            <div><strong id="holStatTotal">২৮</strong><span>মোট সরকারি ছুটি</span><small id="holStatTotalSmall">সাধারণ ১৪ + নির্বাহী ১৪</small></div>
            <div><strong id="holStatRemaining">—</strong><span>সামনে বাকি তারিখ</span><small>আজ থেকে হিসাব</small></div>
            <div><strong id="holStatWeekend">—</strong><span>শুক্র-শনিতে পড়েছে</span><small>সাপ্তাহিক ছুটির সঙ্গে মিলেছে</small></div>
          </div>
          <div class="hol-hero-actions">
            <a class="hol-btn hol-btn-primary" href="#holidayCalendarSection">📅 ক্যালেন্ডার দেখুন</a>
            <a class="hol-btn" href="#holidayLongSection">🧳 টানা ছুটি দেখুন</a>
          </div>
        </div>
        <div class="hol-hang-wrap" aria-live="polite">
          <div class="hol-rings" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="hol-hang-card" id="holidayHangCard">
            <div class="hol-hang-top"><span>পরের সরকারি ছুটি</span><strong>২০২৬</strong></div>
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
          <div><p class="kicker">এক নজরে পুরো বছর</p><h2 id="holCalendarTitle">২০২৬ সালের ছুটির ক্যালেন্ডার</h2></div>
          <div class="hol-legend" aria-label="ক্যালেন্ডারের চিহ্ন">
            <span><i class="is-holiday"></i>সরকারি ছুটি</span><span><i class="is-weekend"></i>শুক্র-শনি</span><span><i class="is-today"></i>আজ</span>
          </div>
        </div>
        <div class="hol-cal-controls"><button type="button" id="holCalPrev" aria-label="আগের মাস">‹ আগের মাস</button><strong id="holCalLabel" aria-live="polite"></strong><button type="button" id="holCalNext" aria-label="পরের মাস">পরের মাস ›</button></div>
        <div class="hol-calendar-grid" id="holidayCalendar" tabindex="0" aria-label="মাসের ক্যালেন্ডার, বামে ডানে সোয়াইপ করুন"><p class="holiday-empty">ক্যালেন্ডার তৈরি হচ্ছে…</p></div>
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
<link rel="icon" href="images/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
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
