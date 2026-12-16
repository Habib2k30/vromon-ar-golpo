// ভ্রমণ আর গল্প — হোমপেজের JavaScript
const bn = n => Math.round(n).toLocaleString("bn-BD");

const divisions = [
  { name: "ঢাকা", slug: "dhaka", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Ahsan%20Manzil-Front%20View.jpg?width=640", credit: "ছবি: Mahbub Hossain Shaheed, CC BY-SA 4.0", emoji: "🏙️", tagline: "রাজধানী ও আশপাশের ঐতিহ্য", color: "linear-gradient(150deg,#1a1a1a,#333333)" },
  { name: "চট্টগ্রাম", slug: "chattogram", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Cox%27s%20Bazar%20beach%20%283991311%29.jpg?width=640", credit: "ছবি: Md Faysal Ahmed, CC0", emoji: "🏖️", tagline: "সমুদ্র, পাহাড় আর দ্বীপ", color: "linear-gradient(150deg,#7c2d12,#c2410c)" },
  { name: "খুলনা", slug: "khulna", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Sundarban%20Landscape%20during%20monsoon%2017.jpg?width=640", credit: "ছবি: Kingshuk Mondal, CC BY 4.0", emoji: "🐅", tagline: "সুন্দরবন ও নদীর দেশ", color: "linear-gradient(150deg,#262626,#404040)" },
  { name: "রাজশাহী", slug: "rajshahi", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Shiva%20temple%20at%20Puthia%2C%20Rajshahi.JPG?width=640", credit: "ছবি: Tanweer Morshed, CC BY-SA 4.0", emoji: "🥭", tagline: "আম, রেশম আর প্রাচীন নগরী", color: "linear-gradient(150deg,#9a3412,#ea580c)" },
  { name: "বরিশাল", slug: "barishal", img: "https://commons.wikimedia.org/wiki/Special:FilePath/%E0%A6%B8%E0%A6%A8%E0%A7%8D%E0%A6%A7%E0%A7%8D%E0%A6%AF%E0%A6%BE%20%E0%A6%A8%E0%A6%A6%E0%A7%80%E0%A6%B0%20%E0%A6%B8%E0%A7%82%E0%A6%B0%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B8%E0%A7%8D%E0%A6%A4.JPG?width=640", credit: "ছবি: Nazmulhuqrussell, CC BY-SA 4.0", emoji: "⛵", tagline: "নদী-খালের ভেনিস", color: "linear-gradient(150deg,#171717,#2e2e2e)" },
  { name: "সিলেট", slug: "sylhet", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Tea%20gardens%20in%20Sreemangal%2011.jpg?width=640", credit: "ছবি: Kritzolina, CC BY-SA 4.0", emoji: "🍵", tagline: "চা বাগান ও হাওরের দেশ", color: "linear-gradient(150deg,#83350a,#d97706)" },
  { name: "রংপুর", slug: "rangpur", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Tajhat_Jamidar_Palace.jpg?width=640", credit: "", emoji: "🌾", tagline: "উত্তরের শান্ত জনপদ", color: "linear-gradient(150deg,#1f2937,#374151)" },
  { name: "ময়মনসিংহ", slug: "mymensingh", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Birishiri_Durgapur_Netrokona.jpg?width=640", credit: "", emoji: "🏞️", tagline: "ব্রহ্মপুত্র ও গারো পাহাড়", color: "linear-gradient(150deg,#7c2d12,#b45309)" }
];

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

// --- Division cards ---
document.getElementById("divisionGrid").innerHTML = divisions.map(d => `
  <a class="division-card" style="background:${d.color}" href="divisions/${d.slug}">
    ${d.img ? `<img class="division-photo" src="${d.img}" alt="${d.name} বিভাগ" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
    <span class="emoji">${d.emoji}</span>
    <h3>${d.name} বিভাগ</h3>
    <p>${d.tagline}</p>
    <p class="count">${bn(districts[d.name].length)}টি জেলার গাইড ও সব পোস্ট →</p>
  </a>`).join("");

// --- Guide cards (guideCardHTML: js/guides-data.js) ---
document.getElementById("popularGrid").innerHTML = shuffleGuides(popularGuides).map(guideCardHTML).join("");
document.getElementById("latestGrid").innerHTML = latestGuides.map(guideCardHTML).join("");

// জেলা গ্রিড হোমপেজে নেই (ব্যবহারকারীর নির্দেশ); বিভাগ কার্ড -> divisions/<slug>

// --- Search ---
const searchIndex = [
  ...Object.entries(districts).flatMap(([div, names]) => names.map(name => ({ name, sub: div + " বিভাগের জেলা গাইড", url: districtUrl(name) })))
];
const input = document.getElementById("searchInput");
const results = document.getElementById("searchResults");

function showResults(q) {
  q = q.trim();
  if (!q) { results.hidden = true; return; }
  const found = searchIndex.filter(i => i.name.includes(q)).slice(0, 7);
  results.innerHTML = found.length
    ? found.map(i => `<a href="${i.url}"><span>📍 ${i.name}</span><small>${i.sub}</small></a>`).join("")
    : `<p class="none">“${q}” নামে কিছু পাওয়া যায়নি। জেলার নাম দিয়ে খুঁজে দেখুন।</p>`;
  results.hidden = false;
}
input.addEventListener("input", () => showResults(input.value));
document.addEventListener("click", e => { if (!e.target.closest(".hero-search")) results.hidden = true; });
document.getElementById("heroSearch").addEventListener("submit", e => {
  e.preventDefault();
  const first = results.querySelector("a");
  if (first) window.location.href = first.href;
  else showResults(input.value);
});
document.querySelectorAll("[data-search]").forEach(btn =>
  btn.addEventListener("click", () => { input.value = btn.dataset.search; showResults(input.value); input.focus(); }));



// --- Hero: এলোমেলো ছবি বদল + টাইপিং অ্যানিমেশন ---
(function(){
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const photos = [
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Cox%27s%20Bazar%20beach%20%283991311%29.jpg?width=1080","কক্সবাজার সমুদ্র সৈকত — ছবি: Md Faysal Ahmed, CC0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Tea%20gardens%20in%20Sreemangal%2011.jpg?width=1080","শ্রীমঙ্গলের চা বাগান — ছবি: Kritzolina, CC BY-SA 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Sundarban%20Landscape%20during%20monsoon%2017.jpg?width=1080","সুন্দরবন — ছবি: Kingshuk Mondal, CC BY 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Nilgiri%20Hill%20Resort%2C%20Nilgiri%2C%20Bandarban%20%289812%29.jpg?width=1080","নীলগিরি, বান্দরবান — ছবি: মোহীন রিয়াদ, CC BY-SA 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Jaflong%20Sylhet.jpg?width=1080","জাফলং, সিলেট — ছবি: Abdul Momin, CC BY-SA 4.0"],
    ["https://commons.wikimedia.org/wiki/Special:FilePath/Sunset!_Their_best_moment_together.jpg?width=1080","কুয়াকাটায় সূর্যাস্ত"]
  ];
  const layers=[document.getElementById("heroPhotoA"),document.getElementById("heroPhotoB")];
  if(layers[0]){layers[0].fetchPriority="high";layers[0].decoding="async";} if(layers[1])layers[1].decoding="async";
  const credit=document.getElementById("heroCredit");
  if(layers[0]){
    let cur=Math.floor(Math.random()*photos.length), front=0;
    const show=(i,layer)=>{layer.src=photos[i][0];layer.alt=photos[i][1].split(" — ")[0];};
    show(cur,layers[0]); layers[0].classList.add("on");
    if(credit) credit.textContent=photos[cur][1].split(" — ")[0];
    if(!reduced && layers[1]) setInterval(()=>{
      let next; do{next=Math.floor(Math.random()*photos.length);}while(next===cur);
      cur=next; const back=layers[1-front];
      back.onload=()=>{back.classList.add("on");layers[front].classList.remove("on");front=1-front;
        if(credit) credit.textContent=photos[cur][1].split(" — ")[0];};
      show(cur,back);
    },6000);
  }
  // টাইপিং — বাংলা গ্রাফিম ধরে
  const h1=document.getElementById("heroTitle");
  if(h1 && !reduced){
    const parts=[...h1.querySelectorAll("[data-type]")];
    const texts=parts.map(el=>el.textContent);
    const seg = (window.Intl && Intl.Segmenter) ? new Intl.Segmenter("bn",{granularity:"grapheme"}) : null;
    const graphemes=t=> seg?[...seg.segment(t)].map(x=>x.segment):[...t];
    parts.forEach(el=>el.textContent="");
    h1.classList.add("typing");
    let pi=0;
    const typePart=()=>{
      if(pi>=parts.length){h1.classList.add("typed");return;}
      const g=graphemes(texts[pi]); let i=0;
      const tick=()=>{ parts[pi].textContent=g.slice(0,++i).join("");
        if(i<g.length) setTimeout(tick,55); else {pi++; setTimeout(typePart,260);} };
      tick();
    };
    setTimeout(typePart,250);
  }
})();
