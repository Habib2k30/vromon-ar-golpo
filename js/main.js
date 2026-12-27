// ভ্রমণ আর গল্প — হোমপেজের JavaScript
const IS_EN = document.documentElement.lang === "en" || location.pathname.indexOf("/en/") !== -1;
const bn = n => Math.round(n).toLocaleString(IS_EN ? "en-US" : "bn-BD");

const divisions = [
  { name: "ঢাকা", slug: "dhaka", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Ahsan%20Manzil-Front%20View.jpg?width=640", credit: "ছবি: Mahbub Hossain Shaheed, CC BY-SA 4.0", emoji: "🏙️", tagline: "রাজধানী ও আশপাশের ঐতিহ্য", color: "linear-gradient(150deg,#1a1a1a,#333333)" },
  { name: "চট্টগ্রাম", slug: "chattogram", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Cox%27s%20Bazar%20beach%20%283991311%29.jpg?width=640", credit: "ছবি: Md Faysal Ahmed, CC0", emoji: "🏖️", tagline: "সমুদ্র, পাহাড় আর দ্বীপ", color: "linear-gradient(150deg,#12437c,#0a3a85)" },
  { name: "খুলনা", slug: "khulna", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Sundarban%20Landscape%20during%20monsoon%2017.jpg?width=640", credit: "ছবি: Kingshuk Mondal, CC BY 4.0", emoji: "🐅", tagline: "সুন্দরবন ও নদীর দেশ", color: "linear-gradient(150deg,#262626,#404040)" },
  { name: "রাজশাহী", slug: "rajshahi", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Shiva%20temple%20at%20Puthia%2C%20Rajshahi.JPG?width=640", credit: "ছবি: Tanweer Morshed, CC BY-SA 4.0", emoji: "🥭", tagline: "আম, রেশম আর প্রাচীন নগরী", color: "linear-gradient(150deg,#08306e,#0d47a1)" },
  { name: "বরিশাল", slug: "barishal", img: "https://commons.wikimedia.org/wiki/Special:FilePath/%E0%A6%B8%E0%A6%A8%E0%A7%8D%E0%A6%A7%E0%A7%8D%E0%A6%AF%E0%A6%BE%20%E0%A6%A8%E0%A6%A6%E0%A7%80%E0%A6%B0%20%E0%A6%B8%E0%A7%82%E0%A6%B0%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B8%E0%A7%8D%E0%A6%A4.JPG?width=640", credit: "ছবি: Nazmulhuqrussell, CC BY-SA 4.0", emoji: "⛵", tagline: "নদী-খালের ভেনিস", color: "linear-gradient(150deg,#171717,#2e2e2e)" },
  { name: "সিলেট", slug: "sylhet", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Tea%20gardens%20in%20Sreemangal%2011.jpg?width=640", credit: "ছবি: Kritzolina, CC BY-SA 4.0", emoji: "🍵", tagline: "চা বাগান ও হাওরের দেশ", color: "linear-gradient(150deg,#0b4382,#1169ce)" },
  { name: "রংপুর", slug: "rangpur", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Tajhat_Jamidar_Palace.jpg?width=640", credit: "ছবি: Davidbstanley, CC BY-SA 4.0", emoji: "🌾", tagline: "উত্তরের শান্ত জনপদ", color: "linear-gradient(150deg,#1f2937,#374151)" },
  { name: "ময়মনসিংহ", slug: "mymensingh", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Birishiri_Durgapur_Netrokona.jpg?width=640", credit: "ছবি: Habibullah Anan, CC BY-SA 4.0", emoji: "🏞️", tagline: "ব্রহ্মপুত্র ও গারো পাহাড়", color: "linear-gradient(150deg,#12437c,#0e59af)" }
];

const DIV_EN = {
  "ঢাকা": ["Dhaka", "The capital and its heritage"],
  "চট্টগ্রাম": ["Chattogram", "Sea, hills and islands"],
  "খুলনা": ["Khulna", "The Sundarbans and rivers"],
  "রাজশাহী": ["Rajshahi", "Mangoes, silk and ancient cities"],
  "বরিশাল": ["Barishal", "A land of rivers and canals"],
  "সিলেট": ["Sylhet", "Tea gardens and haors"],
  "রংপুর": ["Rangpur", "Quiet towns of the north"],
  "ময়মনসিংহ": ["Mymensingh", "The Brahmaputra and Garo Hills"]
};
const DISTRICT_EN = {"ঢাকা":"Dhaka","গাজীপুর":"Gazipur","নারায়ণগঞ্জ":"Narayanganj","টাঙ্গাইল":"Tangail","কিশোরগঞ্জ":"Kishoreganj","মানিকগঞ্জ":"Manikganj","মুন্সীগঞ্জ":"Munshiganj","নরসিংদী":"Narsingdi","ফরিদপুর":"Faridpur","গোপালগঞ্জ":"Gopalganj","মাদারীপুর":"Madaripur","রাজবাড়ী":"Rajbari","শরীয়তপুর":"Shariatpur","চট্টগ্রাম":"Chattogram","কক্সবাজার":"Cox's Bazar","বান্দরবান":"Bandarban","রাঙ্গামাটি":"Rangamati","খাগড়াছড়ি":"Khagrachhari","কুমিল্লা":"Cumilla","চাঁদপুর":"Chandpur","ব্রাহ্মণবাড়িয়া":"Brahmanbaria","ফেনী":"Feni","নোয়াখালী":"Noakhali","লক্ষ্মীপুর":"Lakshmipur","খুলনা":"Khulna","যশোর":"Jashore","কুষ্টিয়া":"Kushtia","সাতক্ষীরা":"Satkhira","বাগেরহাট":"Bagerhat","ঝিনাইদহ":"Jhenaidah","মাগুরা":"Magura","নড়াইল":"Narail","চুয়াডাঙ্গা":"Chuadanga","মেহেরপুর":"Meherpur","রাজশাহী":"Rajshahi","বগুড়া":"Bogura","পাবনা":"Pabna","সিরাজগঞ্জ":"Sirajganj","নওগাঁ":"Naogaon","নাটোর":"Natore","চাঁপাইনবাবগঞ্জ":"Chapainawabganj","জয়পুরহাট":"Joypurhat","বরিশাল":"Barishal","পটুয়াখালী":"Patuakhali","ভোলা":"Bhola","বরগুনা":"Barguna","পিরোজপুর":"Pirojpur","ঝালকাঠি":"Jhalokathi","সিলেট":"Sylhet","মৌলভীবাজার":"Moulvibazar","হবিগঞ্জ":"Habiganj","সুনামগঞ্জ":"Sunamganj","রংপুর":"Rangpur","দিনাজপুর":"Dinajpur","কুড়িগ্রাম":"Kurigram","গাইবান্ধা":"Gaibandha","লালমনিরহাট":"Lalmonirhat","নীলফামারী":"Nilphamari","পঞ্চগড়":"Panchagarh","ঠাকুরগাঁও":"Thakurgaon","ময়মনসিংহ":"Mymensingh","জামালপুর":"Jamalpur","নেত্রকোণা":"Netrokona","শেরপুর":"Sherpur"};

const districts = {
  "ঢাকা": ["ঢাকা","গাজীপুর","নারায়ণগঞ্জ","টাঙ্গাইল","কিশোরগঞ্জ","মানিকগঞ্জ","মুন্সীগঞ্জ","নরসিংদী","ফরিদপুর","গোপালগঞ্জ","মাদারীপুর","রাজবাড়ী","শরীয়তপুর"],
  "চট্টগ্রাম": ["চট্টগ্রাম","কক্সবাজার","বান্দরবান","রাঙ্গামাটি","খাগড়াছড়ি","কুমিল্লা","চাঁদপুর","ব্রাহ্মণবাড়িয়া","ফেনী","নোয়াখালী","লক্ষ্মীপুর"],
  "খুলনা": ["খুলনা","যশোর","কুষ্টিয়া","সাতক্ষীরা","বাগেরহাট","ঝিনাইদহ","মাগুরা","নড়াইল","চুয়াডাঙ্গা","মেহেরপুর"],
  "রাজশাহী": ["রাজশাহী","বগুড়া","পাবনা","সিরাজগঞ্জ","নওগাঁ","নাটোর","চাঁপাইনবাবগঞ্জ","জয়পুরহাট"],
  "বরিশাল": ["বরিশাল","পটুয়াখালী","ভোলা","বরগুনা","পিরোজপুর","ঝালকাঠি"],
  "সিলেট": ["সিলেট","মৌলভীবাজার","হবিগঞ্জ","সুনামগঞ্জ"],
  "রংপুর": ["রংপুর","দিনাজপুর","কুড়িগ্রাম","গাইবান্ধা","লালমনিরহাট","নীলফামারী","পঞ্চগড়","ঠাকুরগাঁও"],
  "ময়মনসিংহ": ["ময়মনসিংহ","জামালপুর","নেত্রকোণা","শেরপুর"]
};

const slugMap = {
  "ঢাকা": "dhaka",
  "গাজীপুর": "gazipur",
  "নারায়ণগঞ্জ": "narayanganj",
  "টাঙ্গাইল": "tangail",
  "কিশোরগঞ্জ": "kishoreganj",
  "মানিকগঞ্জ": "manikganj",
  "মুন্সীগঞ্জ": "munshiganj",
  "নরসিংদী": "narsingdi",
  "ফরিদপুর": "faridpur",
  "গোপালগঞ্জ": "gopalganj",
  "মাদারীপুর": "madaripur",
  "রাজবাড়ী": "rajbari",
  "শরীয়তপুর": "shariatpur",
  "চট্টগ্রাম": "chattogram",
  "কক্সবাজার": "coxs-bazar",
  "বান্দরবান": "bandarban",
  "রাঙ্গামাটি": "rangamati",
  "খাগড়াছড়ি": "khagrachhari",
  "কুমিল্লা": "cumilla",
  "চাঁদপুর": "chandpur",
  "ব্রাহ্মণবাড়িয়া": "brahmanbaria",
  "ফেনী": "feni",
  "নোয়াখালী": "noakhali",
  "লক্ষ্মীপুর": "lakshmipur",
  "খুলনা": "khulna",
  "যশোর": "jashore",
  "কুষ্টিয়া": "kushtia",
  "সাতক্ষীরা": "satkhira",
  "বাগেরহাট": "bagerhat",
  "ঝিনাইদহ": "jhenaidah",
  "মাগুরা": "magura",
  "নড়াইল": "narail",
  "চুয়াডাঙ্গা": "chuadanga",
  "মেহেরপুর": "meherpur",
  "রাজশাহী": "rajshahi",
  "বগুড়া": "bogura",
  "পাবনা": "pabna",
  "সিরাজগঞ্জ": "sirajganj",
  "নওগাঁ": "naogaon",
  "নাটোর": "natore",
  "চাঁপাইনবাবগঞ্জ": "chapainawabganj",
  "জয়পুরহাট": "joypurhat",
  "বরিশাল": "barishal",
  "পটুয়াখালী": "patuakhali",
  "ভোলা": "bhola",
  "বরগুনা": "barguna",
  "পিরোজপুর": "pirojpur",
  "ঝালকাঠি": "jhalokathi",
  "সিলেট": "sylhet",
  "মৌলভীবাজার": "moulvibazar",
  "হবিগঞ্জ": "habiganj",
  "সুনামগঞ্জ": "sunamganj",
  "রংপুর": "rangpur",
  "দিনাজপুর": "dinajpur",
  "কুড়িগ্রাম": "kurigram",
  "গাইবান্ধা": "gaibandha",
  "লালমনিরহাট": "lalmonirhat",
  "নীলফামারী": "nilphamari",
  "পঞ্চগড়": "panchagarh",
  "ঠাকুরগাঁও": "thakurgaon",
  "ময়মনসিংহ": "mymensingh",
  "জামালপুর": "jamalpur",
  "নেত্রকোণা": "netrokona",
  "শেরপুর": "sherpur"
};
const districtUrl = name => `districts/${slugMap[name]}`;

// গাইডের তালিকা js/guides-data.js-এ আছে

// --- Division cards: বড় কার্ড + সরু কার্ড (জনপ্রিয় সেকশনের ধরন, নিজের সাজ) ---
const divisionGridEl = document.getElementById("divisionGrid");
if (divisionGridEl) {
  const total = bn(divisions.length).padStart(2, IS_EN ? "0" : "০");
  divisionGridEl.innerHTML = divisions.map((d, i) => `
  <article class="pop-card div-card${i === 0 ? " open" : ""}" tabindex="0" aria-label="${IS_EN ? DIV_EN[d.name][0] + " Division" : d.name + " বিভাগ"}" style="background:${d.color}">
    ${d.img ? `<img class="pop-photo" src="${d.img}" alt="${IS_EN ? DIV_EN[d.name][0] + " Division" : d.name + " বিভাগ"}" width="640" height="520" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
    <span class="pop-shade" aria-hidden="true"></span>
    <span class="pop-num" aria-hidden="true">${bn(i + 1).padStart(2, IS_EN ? "0" : "০")}/${total}</span>
    <span class="pop-vertical" aria-hidden="true">${IS_EN ? DIV_EN[d.name][0] + " Division" : d.name + " বিভাগ"}</span>
    <div class="pop-body">
      <span class="pop-place">${d.emoji} ${bn(districts[d.name].length)}${IS_EN ? " districts" : "টি জেলা"}</span>
      <h3>${IS_EN ? DIV_EN[d.name][0] + " Division" : d.name + " বিভাগ"}</h3>
      <p>${IS_EN ? DIV_EN[d.name][1] : d.tagline}</p>
      <div class="pop-meta">${districts[d.name].slice(0, 5).map(x => `<span>${IS_EN ? (DISTRICT_EN[x] || x) : x}</span>`).join("")}${districts[d.name].length > 5 ? `<span>+${bn(districts[d.name].length - 5)}</span>` : ""}</div>
      <a class="pop-link" href="divisions/${d.slug}">${IS_EN ? "Guides and all posts for " + bn(districts[d.name].length) + " districts →" : bn(districts[d.name].length) + "টি জেলার গাইড ও সব পোস্ট →"}</a>
    </div>
  </article>`).join("");
  const divCards = [...divisionGridEl.querySelectorAll(".div-card")];
  const openDiv = i => divCards.forEach((c, j) => c.classList.toggle("open", j === i));
  divCards.forEach((card, i) => {
    card.addEventListener("mouseenter", () => { if (matchMedia("(hover:hover)").matches) openDiv(i); });
    card.addEventListener("focus", () => openDiv(i));
    card.addEventListener("click", e => {
      if (!card.classList.contains("open")) { e.preventDefault(); openDiv(i); }
    });
  });
}

// --- Guide cards (guideCardHTML: js/guides-data.js) ---
// নিচের গ্রিডগুলো viewport-এর কাছে এলে (বা idle সময়ে) render —
// প্রথম paint-এর কাজ কমে; search index/map এখানে লোড হয় না
// (search.js focus-এই index আনে, map আলাদা পেজে)।
(function () {
  const renderGuides = () => {
    const pop = document.getElementById("popularGrid");
    const lat = document.getElementById("latestGrid");
    if (pop && !pop.children.length && typeof popularGuides !== "undefined")
      pop.innerHTML = popularGuides.map(guideCardHTML).join("");
    if (lat && !lat.children.length && typeof latestGuides !== "undefined")
      lat.innerHTML = latestGuides.map(guideCardHTML).join("");
    // দেরিতে render হওয়া কার্ড js/animations.js reveal অ্যানিমেশনে দেখাবে
  };
  const anchor = document.getElementById("popularGrid") || document.getElementById("latestGrid");
  if (!anchor) return;
  let done = false;
  const once = () => { if (!done) { done = true; renderGuides(); } };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); once(); }
    }, { rootMargin: "600px 0px" });
    io.observe(anchor);
  }
  // স্ক্রল না করলেও idle সময়ে DOM-এ থাকবে (find/SEO/anchor-এর জন্য)
  if (window.requestIdleCallback) requestIdleCallback(once, { timeout: 2500 });
  else setTimeout(once, 1500);
})();

// জেলা গ্রিড হোমপেজে নেই (ব্যবহারকারীর নির্দেশ); বিভাগ কার্ড -> divisions/<slug>

// --- Search: js/search.js (ফুল-টেক্সট) ---

// --- Hero: এলোমেলো ছবি বদল + টাইপিং অ্যানিমেশন ---
(function(){
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const photos = [
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Cox%27s%20Bazar%20beach%20%283991311%29.jpg?width=WIDTH",IS_EN ? "Cox's Bazar beach — Photo: Md Faysal Ahmed, CC0" : "কক্সবাজার সমুদ্র সৈকত — ছবি: Md Faysal Ahmed, CC0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Tea%20gardens%20in%20Sreemangal%2011.jpg?width=WIDTH",IS_EN ? "Tea gardens in Sreemangal — Photo: Kritzolina, CC BY-SA 4.0" : "শ্রীমঙ্গলের চা বাগান — ছবি: Kritzolina, CC BY-SA 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Sundarban%20Landscape%20during%20monsoon%2017.jpg?width=WIDTH",IS_EN ? "The Sundarbans — Photo: Kingshuk Mondal, CC BY 4.0" : "সুন্দরবন — ছবি: Kingshuk Mondal, CC BY 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Nilgiri%20Hill%20Resort%2C%20Nilgiri%2C%20Bandarban%20%289812%29.jpg?width=WIDTH",IS_EN ? "Nilgiri, Bandarban — Photo: Mohin Riyad, CC BY-SA 4.0" : "নীলগিরি, বান্দরবান — ছবি: মোহীন রিয়াদ, CC BY-SA 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Jaflong%20Sylhet.jpg?width=WIDTH",IS_EN ? "Jaflong, Sylhet — Photo: Abdul Momin, CC BY-SA 4.0" : "জাফলং, সিলেট — ছবি: Abdul Momin, CC BY-SA 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Sunset!_Their_best_moment_together.jpg?width=WIDTH",IS_EN ? "Sunset at Kuakata" : "কুয়াকাটায় সূর্যাস্ত"]
  ];
  const layers=[document.getElementById("heroPhotoA"),document.getElementById("heroPhotoB")];
  if(layers[0]){layers[0].fetchPriority="high";layers[0].decoding="async";} if(layers[1])layers[1].decoding="async";
  const credit=document.getElementById("heroCredit");
  if(layers[0]){
    let cur=-1, front=0; // শুরুতে লোকাল home-cover-ই LCP ছবি; বদল ৬ সেকেন্ড পর থেকে
    const _conn=navigator.connection||{};const _saveData=!!_conn.saveData||/2g/.test(_conn.effectiveType||"");const show=(i,layer)=>{layer.src=photos[i][0].replace("WIDTH",String(innerWidth<=768?640:Math.min(1080,Math.max(640,Math.round(innerWidth*(devicePixelRatio||1))))));layer.alt=photos[i][1].split(" — ")[0];};
    layers[0].classList.add("on");
    let heroVisible = true;
    if("IntersectionObserver" in window && layers[0].parentElement){
      new IntersectionObserver(es=>{ heroVisible = es[0].isIntersecting; }).observe(layers[0].parentElement);
    }
    if(!reduced && !_saveData && layers[1]) setInterval(()=>{
      if(!heroVisible || document.hidden) return; // অফস্ক্রিনে ছবি লোড নয়
      let next; do{next=Math.floor(Math.random()*photos.length);}while(next===cur);
      cur=next; const back=layers[1-front];
      back.onload=()=>{back.classList.add("on");layers[front].classList.remove("on");front=1-front;
        if(credit) credit.textContent=photos[cur][1].split(" — ")[0];};
      show(cur,back);
    },innerWidth<=768?9000:6000);
  }
  // টাইপিং — বাংলা গ্রাফিম ধরে, ঘুরে ঘুরে বদলায় (ইউজার স্পষ্টভাবে চেয়েছেন,
  // তাই prefers-reduced-motion থাকলেও চলবে — ফুটারের বাসের মতোই)
  const h1=document.getElementById("heroTitle");
  if(h1){
    const parts=[...h1.querySelectorAll("[data-type]")];
    const seg = (window.Intl && Intl.Segmenter) ? new Intl.Segmenter(IS_EN ? "en" : "bn",{granularity:"grapheme"}) : null;
    const graphemes=t=> seg?[...seg.segment(t)].map(x=>x.segment):[...t];
    const firstLine = parts[0] ? parts[0].textContent : (IS_EN ? "Where shall we travel next?" : "কোথায় ঘুরতে যাবেন?");
    const phrases = IS_EN ? [
      "Let the story begin here.",
      "Stories from all 64 districts, in one place.",
      "The road calls, stories follow.",
      "Travel stories from Bangladesh and beyond."
    ] : [
      "গল্পটা শুরু হোক এখান থেকে।",
      "৬৪ জেলার গল্প এক জায়গায়।",
      "পথ ডাকে, গল্প বলে।",
      "বাংলাদেশ ও বিশ্বভ্রমণের গল্প।"
    ];
    if(parts[0]) parts[0].textContent="";
    if(parts[1]) parts[1].textContent="";
    h1.classList.add("typing");
    h1.setAttribute("aria-label", firstLine + " " + phrases[0]);
    if(parts[0]) parts[0].setAttribute("aria-hidden","true");
    if(parts[1]) parts[1].setAttribute("aria-hidden","true");
    const typeInto=(el,text,speed,done)=>{
      const g=graphemes(text); let i=0;
      const tick=()=>{ el.textContent=g.slice(0,++i).join("");
        if(i<g.length) setTimeout(tick,speed); else done(); };
      tick();
    };
    const eraseFrom=(el,speed,done)=>{
      const g=graphemes(el.textContent); let i=g.length;
      const tick=()=>{ el.textContent=g.slice(0,--i).join("");
        if(i>0) setTimeout(tick,speed); else done(); };
      tick();
    };
    let phraseIdx=0;
    const cyclePhrase=()=>{
      if(!parts[1]) return;
      typeInto(parts[1], phrases[phraseIdx], 62, ()=>{
        setTimeout(()=>{
          eraseFrom(parts[1], 30, ()=>{
            phraseIdx=(phraseIdx+1)%phrases.length;
            setTimeout(cyclePhrase, 350);
          });
        }, 2400);
      });
    };
    setTimeout(()=>{
      if(parts[0]) typeInto(parts[0], firstLine, 62, ()=>setTimeout(cyclePhrase,300));
      else cyclePhrase();
    }, 250);
  }
})();

// --- স্ক্রলে reveal অ্যানিমেশন (হোমপেজ সেকশন ও কার্ড) ---
(function(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if(!("IntersectionObserver" in window)) return;
  const io=new IntersectionObserver(es=>{
    es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
  },{threshold:.12,rootMargin:"0px 0px -40px 0px"});
  const watch=el=>{ if(el && !el.classList.contains("reveal")){ el.classList.add("reveal"); io.observe(el); } };
  document.querySelectorAll(".section-head").forEach(watch);
  const grids=["divisionGrid","monthlyGrid","popularGrid","latestGrid"];
  const watchCards=()=>grids.forEach(id=>{
    const g=document.getElementById(id);
    if(g) [...g.children].forEach(watch);
  });
  watchCards();
  // মাস বদলালে নতুন কার্ড আসে — সেগুলোও reveal হবে
  // মাসিক/নতুন কার্ড js/animations.js-এর MutationObserver ধরবে
})();

// --- হিরো স্ট্যাটস: সংখ্যা গুনে ওঠা (৬৪ / ৮ / পোস্ট / হোটেল) ---
(function(){
  const nums=[...document.querySelectorAll(".hero-stats strong[data-count]")];
  if(!nums.length) return;
  // অ্যানিমেশন কমানো থাকলে বা IntersectionObserver না থাকলে
  // HTML-এ লেখা আসল সংখ্যাই থেকে যাবে — কিছু বদলানো হবে না।
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if(!("IntersectionObserver" in window)) return;
  const DURATION=1500;
  const easeOutCubic=t=>1-Math.pow(1-t,3);
  const animate=el=>{
    const target=parseInt(el.dataset.count,10);
    if(!isFinite(target)||target<=0) return;
    const finalText=el.textContent;
    el.classList.add("counting");
    let start=null;
    const step=now=>{
      if(start===null) start=now;
      const t=Math.min((now-start)/DURATION,1);
      el.textContent=bn(target*easeOutCubic(t));
      if(t<1) requestAnimationFrame(step);
      else { el.textContent=finalText; el.classList.remove("counting"); el.classList.add("counted"); }
    };
    el.textContent=bn(0);
    requestAnimationFrame(step);
  };
  // একবারই চলবে: দেখা গেলেই শুরু, তারপর আর নয়
  const io=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(!e.isIntersecting) return;
      io.unobserve(e.target);
      const i=nums.indexOf(e.target);
      setTimeout(()=>animate(e.target),Math.max(i,0)*120);
    });
  },{threshold:.4});
  nums.forEach(el=>io.observe(el));
})();

// --- টিকিট সার্চ কার্ডে আজকের তারিখ (Asia/Dhaka, বাংলায়) ---
(function(){
  var el=document.querySelector("[data-ticket-date]");
  if(!el) return;
  try{
    el.textContent=new Intl.DateTimeFormat(document.documentElement.lang==="en"?"en-GB":"bn-BD",{timeZone:"Asia/Dhaka",day:"numeric",month:"long",year:"numeric"}).format(new Date());
  }catch(e){ el.textContent=""; }
})();

// --- সার্চ বাক্সের placeholder-এ টাইপিং অ্যানিমেশন (ব্যবহারকারীর চাওয়া) ---
// বাক্যগুলো টাইপ হয়ে আসে, একটু থাকে, মুছে পরেরটা আসে — ঘুরে ঘুরে।
// ফোকাস/লেখা থাকলে থামে (স্থির placeholder দেখায়), খালি হলে আবার চলে।
// prefers-reduced-motion থাকলে স্থির placeholder-ই থাকবে।
(function(){
  var input=document.getElementById("searchInput");
  if(!input) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var STATIC=input.getAttribute("placeholder")||(document.documentElement.lang==="en"?"Where do you want to go?":"কোথায় যেতে চান?");
  var IS_EN=document.documentElement.lang==="en"||location.pathname.indexOf("/en/")!==-1;
  var phrases=IS_EN?[
    "Where do you want to go?",
    "Which district do you want to visit?",
    "What are you looking for?",
    "Looking for a hotel?",
    "Looking for a bus counter number?",
    "Looking for train times?",
    "Find it all on Vromon Ar Golpo"
  ]:[
    "কোথায় যেতে চান?",
    "কোন জেলায় যেতে চান?",
    "কী খুঁজতে চান?",
    "হোটেল খুঁজছেন?",
    "বাসের কাউন্টার নম্বর খুঁজছেন?",
    "ট্রেনের সময়সূচি খুঁজছেন?",
    "সব পাবেন ভ্রমণ আর গল্পে"
  ];
  var seg=(window.Intl&&Intl.Segmenter)?new Intl.Segmenter(IS_EN?"en":"bn",{granularity:"grapheme"}):null;
  var graphemes=function(t){return seg?Array.from(seg.segment(t),function(x){return x.segment;}):Array.from(t);};
  var parts=phrases.map(graphemes);
  var phrase=0, chars=parts[0].length, deleting=true, timer=null, visible=true;
  function canRun(){
    return visible && !document.hidden &&
      document.activeElement!==input && !input.value;
  }
  function stop(){
    if(timer){clearTimeout(timer);timer=null;}
    input.setAttribute("placeholder",STATIC);
  }
  function schedule(ms){
    if(timer) clearTimeout(timer);
    timer=setTimeout(step,ms);
  }
  function step(){
    timer=null;
    if(!canRun()){ stop(); return; }
    var g=parts[phrase];
    if(deleting){
      chars--;
      input.setAttribute("placeholder",g.slice(0,chars).join(""));
      if(chars<=0){
        deleting=false;
        phrase=(phrase+1)%phrases.length;
        schedule(420);
      }else schedule(34);
    }else{
      chars++;
      input.setAttribute("placeholder",g.slice(0,chars).join(""));
      if(chars>=g.length){
        deleting=true;
        schedule(1900);
      }else schedule(78);
    }
  }
  function resume(){
    if(canRun() && !timer) schedule(500);
  }
  input.addEventListener("focus",stop);
  input.addEventListener("input",function(){ if(input.value) stop(); });
  input.addEventListener("blur",resume);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden) stop(); else resume();
  });
  if("IntersectionObserver" in window){
    new IntersectionObserver(function(es){
      visible=es[0].isIntersecting;
      if(visible) resume(); else stop();
    }).observe(input);
  }
  // প্রথম বাক্যটা HTML-এই আছে — একটু দেখিয়ে তারপর মোছা শুরু
  if(canRun()) schedule(1900);
})();


// --- জনপ্রিয় সেকশন লাইক অনুযায়ী (lazy: সেকশন কাছে এলে + idle) ---
(function(){
  const grid=document.getElementById("popularGrid");
  if(!grid||typeof popularGuides==="undefined")return;
  let done=false;
  const slugOf=u=>String(u||"").replace(/^(posts|districts)\//,"");
  const apply=()=>{
    if(done)return;done=true;
    const go=()=>{
      if(!window.VRGAuth||!VRGAuth.loadTopLiked)return;
      VRGAuth.loadTopLiked(12).then(top=>{
        if(!top.length)return; // লাইক না থাকলে আগের জনপ্রিয়ই থাকবে
        const bySlug={};popularGuides.forEach(g=>{bySlug[slugOf(g.url)]=g;});
        const ranked=top.map(x=>bySlug[x.slug]).filter(Boolean);
        if(!ranked.length)return;
        const rest=popularGuides.filter(g=>ranked.indexOf(g)===-1);
        grid.innerHTML=ranked.concat(rest).slice(0,popularGuides.length).map(guideCardHTML).join("");
      }).catch(()=>{});
    };
    let tries=0;const wait=()=>{if(window.VRGAuth&&VRGAuth.loadTopLiked)go();
      else if(++tries<40)setTimeout(wait,300);};wait();
  };
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();
      if(window.requestIdleCallback)requestIdleCallback(apply,{timeout:2000});else setTimeout(apply,800);}},
      {rootMargin:"400px 0px"});
    io.observe(grid);
  }
})();
