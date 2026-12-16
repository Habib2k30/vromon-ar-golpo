// ভ্রমণ আর গল্প — হোমপেজের JavaScript
const BLOG = "https://vromonrgolpo.blogspot.com";
const bn = n => Math.round(n).toLocaleString("bn-BD");

const divisions = [
  { name: "ঢাকা", emoji: "🏙️", tagline: "রাজধানী ও আশপাশের ঐতিহ্য", color: "linear-gradient(145deg,#0e5c43,#12805c)" },
  { name: "চট্টগ্রাম", emoji: "🏖️", tagline: "সমুদ্র, পাহাড় আর দ্বীপ", color: "linear-gradient(145deg,#0b5e7a,#1293b8)" },
  { name: "খুলনা", emoji: "🐅", tagline: "সুন্দরবন ও নদীর দেশ", color: "linear-gradient(145deg,#14532d,#22a06b)" },
  { name: "রাজশাহী", emoji: "🥭", tagline: "আম, রেশম আর প্রাচীন নগরী", color: "linear-gradient(145deg,#b45309,#f59e0b)" },
  { name: "বরিশাল", emoji: "⛵", tagline: "নদী-খালের ভেনিস", color: "linear-gradient(145deg,#155e75,#0891b2)" },
  { name: "সিলেট", emoji: "🍵", tagline: "চা বাগান ও হাওরের দেশ", color: "linear-gradient(145deg,#166534,#4ade80)" },
  { name: "রংপুর", emoji: "🌾", tagline: "উত্তরের শান্ত জনপদ", color: "linear-gradient(145deg,#7c4a12,#d97706)" },
  { name: "ময়মনসিংহ", emoji: "🏞️", tagline: "ব্রহ্মপুত্র ও গারো পাহাড়", color: "linear-gradient(145deg,#365314,#65a30d)" }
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
const districtUrl = name => `districts/${slugMap[name]}.html`;

const popularGuides = [
  { place: "কক্সবাজার", emoji: "🏖️", title: "কক্সবাজার ভ্রমণ গাইড: বিশ্বের দীর্ঘতম সমুদ্র সৈকত", desc: "সৈকত, মেরিন ড্রাইভ, হিমছড়ি আর ইনানী — যাতায়াত ও খরচসহ পূর্ণাঙ্গ গাইড।", tags: ["সমুদ্র", "২–৩ দিন"], grad: "linear-gradient(150deg,#0b5e7a,#17a2c6)", url: BLOG + "/search?q=" + encodeURIComponent("কক্সবাজার") },
  { place: "শ্রীমঙ্গল", emoji: "🍵", title: "শ্রীমঙ্গল ভ্রমণ গাইড: চা বাগান ও লাউয়াছড়া", desc: "চায়ের রাজধানীতে চা বাগান, লাউয়াছড়া জাতীয় উদ্যান আর সাত রঙের চা।", tags: ["চা বাগান", "প্রকৃতি"], grad: "linear-gradient(150deg,#166534,#4ade80)", url: BLOG + "/2026/12/sreemangal-travel-guide.html" },
  { place: "সুন্দরবন", emoji: "🐅", title: "সুন্দরবন ভ্রমণ গাইড: ম্যানগ্রোভ বনের অভিযান", desc: "খুলনা থেকে লঞ্চে সুন্দরবন — রুট, খরচ আর সতর্কতাসহ বিস্তারিত তথ্য।", tags: ["বন", "অভিযান"], grad: "linear-gradient(150deg,#14532d,#22a06b)", url: BLOG + "/search?q=" + encodeURIComponent("সুন্দরবন") },
  { place: "কুয়াকাটা", emoji: "🌅", title: "কুয়াকাটা ভ্রমণ গাইড: সূর্যোদয় ও সূর্যাস্ত একসাথে", desc: "সাগরকন্যা কুয়াকাটায় একই সৈকতে সূর্যোদয়-সূর্যাস্ত, যাতায়াত ও খরচের হিসাব।", tags: ["সমুদ্র", "৳৩,৯০০–৬,৬০০"], grad: "linear-gradient(150deg,#9a3412,#fb923c)", url: BLOG + "/2026/12/kuakata-travel-guide.html" },
  { place: "বান্দরবান", emoji: "⛰️", title: "বান্দরবান ভ্রমণ গাইড: মেঘের পাহাড়ে", desc: "নীলগিরি, নীলাচল আর মেঘলা — পাহাড়ি পথ, থাকা-খাওয়া ও খরচের গাইড।", tags: ["পাহাড়", "মেঘ"], grad: "linear-gradient(150deg,#365314,#84cc16)", url: BLOG + "/search?q=" + encodeURIComponent("বান্দরবান") },
  { place: "সিলেট", emoji: "💧", title: "সিলেট ভ্রমণ গাইড: জাফলং, রাতারগুল ও বিছনাকান্দি", desc: "স্বচ্ছ পানির জাফলং, জলাবন রাতারগুল — একদিনের পরিকল্পনাসহ গাইড।", tags: ["ঝরনা", "হাওর"], grad: "linear-gradient(150deg,#155e75,#22d3ee)", url: BLOG + "/search?q=" + encodeURIComponent("সিলেট") }
];

const latestGuides = [
  { place: "খুলনা", emoji: "🌉", title: "খুলনা ভ্রমণ গাইড: রূপসা সেতু ও বিভাগীয় জাদুঘর", desc: "শহীদ হাদিস পার্ক, গল্লামারি স্মৃতিসৌধসহ ২ দিন ১ রাতের খরচের হিসাব।", tags: ["নতুন", "৳৩,৪০০–৬,৬০০"], grad: "linear-gradient(150deg,#0e5c43,#2fbf8f)", url: BLOG + "/2026/12/khulna-travel-guide.html" },
  { place: "কুয়াকাটা", emoji: "🌅", title: "কুয়াকাটা ভ্রমণ গাইড: সাগরকন্যার গল্প", desc: "সৈকত, মিশ্রিপাড়া মন্দির আর রাখাইন পল্লী — যাতায়াত ও খরচসহ।", tags: ["সমুদ্র", "৳৩,৯০০–৬,৬০০"], grad: "linear-gradient(150deg,#9a3412,#fb923c)", url: BLOG + "/2026/12/kuakata-travel-guide.html" },
  { place: "ঝিনাইদহ", emoji: "🏛️", title: "ঝিনাইদহ ভ্রমণ গাইড: বারো বাজারের ইতিহাস", desc: "প্রাচীন বারো বাজার ও ঐতিহাসিক স্থানগুলো ঘুরে দেখার পূর্ণাঙ্গ গাইড।", tags: ["ইতিহাস", "৳৩,৭০০–৭,১০০"], grad: "linear-gradient(150deg,#7c4a12,#f0b429)", url: BLOG + "/2026/12/jhenaidah-travel-guide.html" }
];

// --- Division cards ---
document.getElementById("divisionGrid").innerHTML = divisions.map(d => `
  <a class="division-card" style="background:${d.color}" href="#districts" data-division="${d.name}">
    <span class="emoji">${d.emoji}</span>
    <h3>${d.name} বিভাগ</h3>
    <p>${d.tagline}</p>
    <p class="count">${bn(districts[d.name].length)}টি জেলার গাইড →</p>
  </a>`).join("");

// --- Guide cards ---
const cardHTML = g => `
  <article class="guide-card">
    <a class="guide-thumb" style="background:${g.grad}" href="${g.url}" target="_blank" rel="noopener">
      <span class="emoji">${g.emoji}</span><span class="place">${g.place}</span>
    </a>
    <div class="guide-body">
      <h3>${g.title}</h3><p>${g.desc}</p>
      <div class="guide-meta">${g.tags.map(t => `<span class="chip">${t}</span>`).join("")}</div>
      <a class="guide-link" href="${g.url}" target="_blank" rel="noopener">গাইড পড়ুন →</a>
    </div>
  </article>`;
document.getElementById("popularGrid").innerHTML = popularGuides.map(cardHTML).join("");
document.getElementById("latestGrid").innerHTML = latestGuides.map(cardHTML).join("");

// --- District grid + filter ---
const districtGrid = document.getElementById("districtGrid");
const filterRow = document.getElementById("divisionFilter");
let activeDivision = "সব";

function renderDistricts() {
  const list = Object.entries(districts)
    .filter(([div]) => activeDivision === "সব" || div === activeDivision)
    .flatMap(([div, names]) => names.map(name => ({ name, div })));
  districtGrid.innerHTML = list.map(d => `
    <a class="district-card" href="${districtUrl(d.name)}">
      <span class="pin">📍</span>
      <span><strong>${d.name}</strong><small>${d.div} বিভাগ</small></span>
      <span class="arrow">→</span>
    </a>`).join("");
  document.getElementById("districtEmpty").hidden = list.length > 0;
}
filterRow.innerHTML = ["সব", ...divisions.map(d => d.name)].map(name =>
  `<button class="${name === "সব" ? "active" : ""}" data-filter="${name}">${name === "সব" ? "সব বিভাগ" : name}</button>`).join("");
filterRow.addEventListener("click", e => {
  const btn = e.target.closest("button[data-filter]"); if (!btn) return;
  activeDivision = btn.dataset.filter;
  filterRow.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
  renderDistricts();
});
document.getElementById("divisionGrid").addEventListener("click", e => {
  const card = e.target.closest("[data-division]"); if (!card) return;
  activeDivision = card.dataset.division;
  filterRow.querySelectorAll("button").forEach(b => b.classList.toggle("active", b.dataset.filter === activeDivision));
  renderDistricts();
});
renderDistricts();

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

// --- Mobile menu ---
const menuBtn = document.getElementById("menuBtn");
const mainNav = document.getElementById("mainNav");
menuBtn.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
mainNav.addEventListener("click", e => { if (e.target.closest("a")) mainNav.classList.remove("open"); });

// --- Budget calculator ---
const calcIds = ["calcPeople", "calcDays", "calcPerDay", "calcTransport"];
function updateCalc() {
  const [people, days, perDay, transport] = calcIds.map(id => Math.max(0, +document.getElementById(id).value || 0));
  const total = people * days * perDay + transport;
  document.getElementById("calcTotal").textContent = "৳" + bn(total);
  document.getElementById("calcPerPerson").textContent = people > 0 ? `জনপ্রতি ৳${bn(total / people)}` : "";
}
calcIds.forEach(id => document.getElementById(id).addEventListener("input", updateCalc));
document.getElementById("calcForm").addEventListener("submit", e => e.preventDefault());
updateCalc();
