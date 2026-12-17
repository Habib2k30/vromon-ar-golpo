#!/usr/bin/env python3
# সরকারি ছুটির পেজ (/public-holidays) + js/holidays.js (হোমপেজের ছোট সেকশনও এখান থেকে)
# তথ্য: জনপ্রশাসন মন্ত্রণালয়ের প্রজ্ঞাপন নং ০৫.০০.০০০০.০০০.১৭৫.০৮.০০০৮.২৫-১৭
# (৯ নভেম্বর ২০২৫) — সাধারণ ছুটি ১৪ দিন + নির্বাহী আদেশে ১৪ দিন = মোট ২৮ দিন।
# যাচাই: বাংলাদেশ ব্যাংকের DOS সার্কুলার লেটার ২০ (১৬ নভেম্বর ২০২৫, ওই প্রজ্ঞাপনের
# ভিত্তিতে) ও জাতীয় সংবাদমাধ্যমের তালিকার সঙ্গে মিলিয়ে নেওয়া। লেখা নিজস্ব।
# * চাঁদ দেখার ওপর নির্ভরশীল তারিখ বদলাতে পারে।
import html, json, pathlib, sys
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
SOURCE_URL = "https://www.bb.org.bd/mediaroom/circulars/dos/nov162025dosl20e.pdf"
CACHE = "20261217cl"

JS = r"""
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
"""

def main():
    data = [{"date": d, "name": n, "type": t, "moon": m, "note": note}
            for d, n, t, m, note in HOLIDAYS]
    (ROOT / "js" / "holidays.js").write_text(
        "// সরকারি ছুটি ২০২৬ — tools/build_holidays.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.HOLIDAYS_2026 = " + json.dumps(data, ensure_ascii=False) + ";\n" + JS,
        encoding="utf-8")
    title = "সরকারি ছুটি ২০২৬ — বাংলাদেশের ছুটির তালিকা ও টানা ছুটি"
    desc = ("২০২৬ সালের সরকারি ছুটির পূর্ণ তালিকা — সাধারণ ছুটি ১৪ দিন ও নির্বাহী আদেশে "
            "১৪ দিন, মোট ২৮ দিন। পরের ছুটির কাউন্টডাউন, মাসভিত্তিক তালিকা আর টানা ছুটির হিসাব।")
    url = SITE + "/public-holidays"
    jsonld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
         "url": url, "inLanguage": "bn", "publisher": ORG},
        breadcrumb_ld([("হোম", SITE + "/"), ("সরকারি ছুটি", url)]),
    ]
    main_html = f"""<section class="section map-page" id="public-holidays">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">ছুটির তালিকা ২০২৬</p>
          <h1>🏖️ সরকারি ছুটি ২০২৬</h1>
          <p class="section-sub">সাধারণ ছুটি ১৪ দিন + নির্বাহী আদেশে ১৪ দিন = মোট <strong>২৮ দিন</strong>। ঈদুল ফিতরে ৫ দিন, ঈদুল আজহায় ৬ দিন, দুর্গাপূজায় ২ দিন। ভ্রমণের প্ল্যান করতে টানা ছুটিগুলো দেখে নিন।</p>
        </div>
        <a class="text-link" href="popular">জনপ্রিয় গাইড →</a>
      </div>
      <p class="holiday-next" id="holidayNext" aria-live="polite">পরের ছুটি হিসাব হচ্ছে…</p>
      <div class="holiday-longbox">
        <h2>🧳 সামনের টানা ছুটি (৩ দিন বা তার বেশি, সাপ্তাহিক ছুটিসহ)</h2>
        <ul id="holidayLongBreaks"><li>হিসাব হচ্ছে…</li></ul>
      </div>
      <div id="holidayMonths"></div>
      <div class="holiday-note">
        <p>🌙 চিহ্ন দেওয়া ছুটির তারিখ <strong>চাঁদ দেখার ওপর নির্ভরশীল</strong> — সরকারি ঘোষণায় তারিখ বদলাতে পারে। যেসব প্রতিষ্ঠানের ছুটি নিজস্ব আইনে চলে, তাদের ক্ষেত্রে নিজস্ব নিয়ম প্রযোজ্য হতে পারে। ভ্রমণ বা টিকিট বুকিংয়ের আগে সর্বশেষ সরকারি ঘোষণা যাচাই করে নিন।</p>
        <p>সূত্র: জনপ্রশাসন মন্ত্রণালয়ের প্রজ্ঞাপন নং ০৫.০০.০০০০.০০০.১৭৫.০৮.০০০৮.২৫-১৭ (৯ নভেম্বর ২০২৫); ওই প্রজ্ঞাপনের ভিত্তিতে <a href="{SOURCE_URL}" target="_blank" rel="noopener">বাংলাদেশ ব্যাংকের ছুটির সার্কুলার (PDF)</a>। ঐচ্ছিক ছুটি এই তালিকায় নেই।</p>
        <p><a href="map">🗺️ মানচিত্রে জেলা খুঁজুন →</a> · <a href="train">🚆 ট্রেনের তথ্য</a> · <a href="bus">🚌 বাস খুঁজুন</a></p>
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
    print(f"public-holidays.html built: {len(HOLIDAYS)} entries (28 gazetted days)")

if __name__ == "__main__":
    main()
