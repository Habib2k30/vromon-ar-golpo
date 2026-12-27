// জনপ্রিয় ও সর্বশেষ গাইডের তালিকা — হোমপেজ ও জনপ্রিয় গাইড পেজে ব্যবহার হয়
const popularGuides = [
  { place: "কক্সবাজার", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Cox%27s%20Bazar%20beach%20%283991311%29.jpg?width=640", credit: "ছবি: Md Faysal Ahmed, CC0", emoji: "🏖️", title: "কক্সবাজার ভ্রমণ গাইড: বিশ্বের দীর্ঘতম সমুদ্র সৈকত", desc: "সৈকত, মেরিন ড্রাইভ, হিমছড়ি আর ইনানী — যাতায়াত ও খরচসহ পূর্ণাঙ্গ গাইড।", tags: ["সমুদ্র", "২–৩ দিন"], grad: "linear-gradient(150deg,#1a1a1a,#333333)", url: "districts/coxs-bazar" },
  { place: "শ্রীমঙ্গল", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Tea%20gardens%20in%20Sreemangal%2011.jpg?width=640", credit: "ছবি: Kritzolina, CC BY-SA 4.0", emoji: "🍵", title: "শ্রীমঙ্গল ভ্রমণ গাইড: চা বাগান ও লাউয়াছড়া", desc: "চায়ের রাজধানীতে চা বাগান, লাউয়াছড়া জাতীয় উদ্যান আর সাত রঙের চা।", tags: ["চা বাগান", "প্রকৃতি"], grad: "linear-gradient(150deg,#12437c,#0a3a85)", url: "districts/moulvibazar" },
  { place: "সুন্দরবন", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Sundarban%20Landscape%20during%20monsoon%2017.jpg?width=640", credit: "ছবি: Kingshuk Mondal, CC BY 4.0", emoji: "🐅", title: "সুন্দরবন ভ্রমণ গাইড: ম্যানগ্রোভ বনের অভিযান", desc: "খুলনা থেকে লঞ্চে সুন্দরবন — রুট, খরচ আর সতর্কতাসহ বিস্তারিত তথ্য।", tags: ["বন", "অভিযান"], grad: "linear-gradient(150deg,#262626,#404040)", url: "districts/khulna" },
  { place: "কুয়াকাটা", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Sunset%21_Their_best_moment_together.jpg?width=640", credit: "ছবি: S.H. Tanim, CC BY 2.0", emoji: "🌅", title: "কুয়াকাটা ভ্রমণ গাইড: সূর্যোদয় ও সূর্যাস্ত একসাথে", desc: "সাগরকন্যা কুয়াকাটায় একই সৈকতে সূর্যোদয়-সূর্যাস্ত, যাতায়াত ও খরচের হিসাব।", tags: ["সমুদ্র", "৳৩,৯০০–৬,৬০০"], grad: "linear-gradient(150deg,#08306e,#0d47a1)", url: "posts/kuakata-travel-guide" },
  { place: "বান্দরবান", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Nilgiri%20Hill%20Resort%2C%20Nilgiri%2C%20Bandarban%20%289812%29.jpg?width=640", credit: "ছবি: মোহীন রিয়াদ, CC BY-SA 4.0", emoji: "⛰️", title: "বান্দরবান ভ্রমণ গাইড: মেঘের পাহাড়ে", desc: "নীলগিরি, নীলাচল আর মেঘলা — পাহাড়ি পথ, থাকা-খাওয়া ও খরচের গাইড।", tags: ["পাহাড়", "মেঘ"], grad: "linear-gradient(150deg,#171717,#2e2e2e)", url: "districts/bandarban" },
  { place: "সিলেট", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Jaflong%20Sylhet.jpg?width=640", credit: "ছবি: Abdul Momin, CC BY-SA 4.0", emoji: "💧", title: "সিলেট ভ্রমণ গাইড: জাফলং, রাতারগুল ও বিছনাকান্দি", desc: "স্বচ্ছ পানির জাফলং, জলাবন রাতারগুল — একদিনের পরিকল্পনাসহ গাইড।", tags: ["ঝরনা", "হাওর"], grad: "linear-gradient(150deg,#0b4382,#1169ce)", url: "districts/sylhet" }
];

const latestGuides = [
  { place: "খুলনা", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Rupsha_bridge.jpg?width=640", credit: "ছবি: Balaram Mahalder, CC BY-SA 4.0", emoji: "🌉", title: "খুলনা ভ্রমণ গাইড: রূপসা সেতু ও বিভাগীয় জাদুঘর", desc: "শহীদ হাদিস পার্ক, গল্লামারি স্মৃতিসৌধসহ ২ দিন ১ রাতের খরচের হিসাব।", tags: ["নতুন", "৳৩,৪০০–৬,৬০০"], grad: "linear-gradient(150deg,#1f2937,#374151)", url: "posts/khulna-travel-guide" },
  { place: "কুয়াকাটা", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Sunset%21_Their_best_moment_together.jpg?width=640", credit: "ছবি: S.H. Tanim, CC BY 2.0", emoji: "🌅", title: "কুয়াকাটা ভ্রমণ গাইড: সাগরকন্যার গল্প", desc: "সৈকত, মিশ্রিপাড়া মন্দির আর রাখাইন পল্লী — যাতায়াত ও খরচসহ।", tags: ["সমুদ্র", "৳৩,৯০০–৬,৬০০"], grad: "linear-gradient(150deg,#12437c,#0e59af)", url: "posts/kuakata-travel-guide" },
  { place: "ঝিনাইদহ", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Jor_Bangla_Mosque.jpg?width=640", credit: "ছবি: Moon Taha Noor Jui, CC BY-SA 4.0", emoji: "🏛️", title: "ঝিনাইদহ ভ্রমণ গাইড: বারো বাজারের ইতিহাস", desc: "প্রাচীন বারো বাজার ও ঐতিহাসিক স্থানগুলো ঘুরে দেখার পূর্ণাঙ্গ গাইড।", tags: ["ইতিহাস", "৳৩,৭০০–৭,১০০"], grad: "linear-gradient(150deg,#1a1a1a,#333333)", url: "posts/jhenaidah-travel-guide" }
];

const GUIDE_EN = {
  "কক্সবাজার ভ্রমণ গাইড: বিশ্বের দীর্ঘতম সমুদ্র সৈকত": ["Cox's Bazar", "Cox's Bazar Travel Guide: The World's Longest Sea Beach", "The beach, Marine Drive, Himchhari and Inani — a complete guide with transport and costs.", ["Sea", "2–3 days"]],
  "শ্রীমঙ্গল ভ্রমণ গাইড: চা বাগান ও লাউয়াছড়া": ["Sreemangal", "Sreemangal Travel Guide: Tea Gardens and Lawachara", "Tea gardens, Lawachara National Park and seven-layer tea in the tea capital.", ["Tea gardens", "Nature"]],
  "সুন্দরবন ভ্রমণ গাইড: ম্যানগ্রোভ বনের অভিযান": ["Sundarbans", "Sundarbans Travel Guide: Into the Mangrove Forest", "To the Sundarbans by launch from Khulna — routes, costs and safety notes in detail.", ["Forest", "Adventure"]],
  "কুয়াকাটা ভ্রমণ গাইড: সূর্যোদয় ও সূর্যাস্ত একসাথে": ["Kuakata", "Kuakata Travel Guide: Sunrise and Sunset Together", "Sunrise and sunset on the same beach at Kuakata, with transport and cost estimates.", ["Sea", "Tk 3,900–6,600"]],
  "বান্দরবান ভ্রমণ গাইড: মেঘের পাহাড়ে": ["Bandarban", "Bandarban Travel Guide: Hills in the Clouds", "Nilgiri, Nilachal and Meghla — hill roads, stays, food and costs.", ["Hills", "Clouds"]],
  "সিলেট ভ্রমণ গাইড: জাফলং, রাতারগুল ও বিছনাকান্দি": ["Sylhet", "Sylhet Travel Guide: Jaflong, Ratargul and Bichanakandi", "Clear-water Jaflong and the Ratargul swamp forest — with a one-day plan.", ["Waterfalls", "Haor"]],
  "খুলনা ভ্রমণ গাইড: রূপসা সেতু ও বিভাগীয় জাদুঘর": ["Khulna", "Khulna Travel Guide: Rupsha Bridge and the Divisional Museum", "Shaheed Hadis Park and the Gallamari Memorial, with a 2-day, 1-night cost estimate.", ["New", "Tk 3,400–6,600"]],
  "কুয়াকাটা ভ্রমণ গাইড: সাগরকন্যার গল্প": ["Kuakata", "Kuakata Travel Guide: Daughter of the Sea", "The beach, Mishripara temple and the Rakhine village — with transport and costs.", ["Sea", "Tk 3,900–6,600"]],
  "ঝিনাইদহ ভ্রমণ গাইড: বারো বাজারের ইতিহাস": ["Jhenaidah", "Jhenaidah Travel Guide: The History of Barobazar", "A complete guide to ancient Barobazar and other historic places.", ["History", "Tk 3,700–7,100"]]
};
const GUIDE_IS_EN = document.documentElement.lang === "en" || /(^|\/)en(\/|$)/.test(location.pathname);

const guideCardHTML = g => { const e = GUIDE_IS_EN ? GUIDE_EN[g.title] : null; const place = e ? e[0] : g.place; const title = e ? e[1] : g.title; const desc = e ? e[2] : g.desc; const tags = e ? e[3] : g.tags; return `

  <article class="guide-card">
    <a class="guide-thumb" style="background:${g.grad}" href="${g.url}">
      ${g.img ? `<img src="${g.img}" alt="${place}" width="640" height="360" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
      <span class="emoji">${g.emoji}</span><span class="place">${place}</span>
    </a>
    <div class="guide-body">
      <h3>${title}</h3><p>${desc}</p>
      <div class="guide-meta">${tags.map(t => `<span class="chip">${t}</span>`).join("")}</div>
      <a class="guide-link" href="${g.url}">${GUIDE_IS_EN ? "Read the guide →" : "গাইড পড়ুন →"}</a>
    </div>
  </article>`; };

// এলোমেলো সাজানো (প্রতিবার নতুন ক্রম)
const shuffleGuides = arr => { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
