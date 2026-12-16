// জনপ্রিয় ও সর্বশেষ গাইডের তালিকা — হোমপেজ ও জনপ্রিয় গাইড পেজে ব্যবহার হয়
const popularGuides = [
  { place: "কক্সবাজার", emoji: "🏖️", title: "কক্সবাজার ভ্রমণ গাইড: বিশ্বের দীর্ঘতম সমুদ্র সৈকত", desc: "সৈকত, মেরিন ড্রাইভ, হিমছড়ি আর ইনানী — যাতায়াত ও খরচসহ পূর্ণাঙ্গ গাইড।", tags: ["সমুদ্র", "২–৩ দিন"], grad: "linear-gradient(150deg,#1a1a1a,#333333)", url: "districts/coxs-bazar" },
  { place: "শ্রীমঙ্গল", emoji: "🍵", title: "শ্রীমঙ্গল ভ্রমণ গাইড: চা বাগান ও লাউয়াছড়া", desc: "চায়ের রাজধানীতে চা বাগান, লাউয়াছড়া জাতীয় উদ্যান আর সাত রঙের চা।", tags: ["চা বাগান", "প্রকৃতি"], grad: "linear-gradient(150deg,#7c2d12,#c2410c)", url: "districts/moulvibazar" },
  { place: "সুন্দরবন", emoji: "🐅", title: "সুন্দরবন ভ্রমণ গাইড: ম্যানগ্রোভ বনের অভিযান", desc: "খুলনা থেকে লঞ্চে সুন্দরবন — রুট, খরচ আর সতর্কতাসহ বিস্তারিত তথ্য।", tags: ["বন", "অভিযান"], grad: "linear-gradient(150deg,#262626,#404040)", url: "districts/khulna" },
  { place: "কুয়াকাটা", emoji: "🌅", title: "কুয়াকাটা ভ্রমণ গাইড: সূর্যোদয় ও সূর্যাস্ত একসাথে", desc: "সাগরকন্যা কুয়াকাটায় একই সৈকতে সূর্যোদয়-সূর্যাস্ত, যাতায়াত ও খরচের হিসাব।", tags: ["সমুদ্র", "৳৩,৯০০–৬,৬০০"], grad: "linear-gradient(150deg,#9a3412,#ea580c)", url: "posts/kuakata-travel-guide" },
  { place: "বান্দরবান", emoji: "⛰️", title: "বান্দরবান ভ্রমণ গাইড: মেঘের পাহাড়ে", desc: "নীলগিরি, নীলাচল আর মেঘলা — পাহাড়ি পথ, থাকা-খাওয়া ও খরচের গাইড।", tags: ["পাহাড়", "মেঘ"], grad: "linear-gradient(150deg,#171717,#2e2e2e)", url: "districts/bandarban" },
  { place: "সিলেট", emoji: "💧", title: "সিলেট ভ্রমণ গাইড: জাফলং, রাতারগুল ও বিছনাকান্দি", desc: "স্বচ্ছ পানির জাফলং, জলাবন রাতারগুল — একদিনের পরিকল্পনাসহ গাইড।", tags: ["ঝরনা", "হাওর"], grad: "linear-gradient(150deg,#83350a,#d97706)", url: "districts/sylhet" }
];

const latestGuides = [
  { place: "খুলনা", emoji: "🌉", title: "খুলনা ভ্রমণ গাইড: রূপসা সেতু ও বিভাগীয় জাদুঘর", desc: "শহীদ হাদিস পার্ক, গল্লামারি স্মৃতিসৌধসহ ২ দিন ১ রাতের খরচের হিসাব।", tags: ["নতুন", "৳৩,৪০০–৬,৬০০"], grad: "linear-gradient(150deg,#1f2937,#374151)", url: "posts/khulna-travel-guide" },
  { place: "কুয়াকাটা", emoji: "🌅", title: "কুয়াকাটা ভ্রমণ গাইড: সাগরকন্যার গল্প", desc: "সৈকত, মিশ্রিপাড়া মন্দির আর রাখাইন পল্লী — যাতায়াত ও খরচসহ।", tags: ["সমুদ্র", "৳৩,৯০০–৬,৬০০"], grad: "linear-gradient(150deg,#7c2d12,#b45309)", url: "posts/kuakata-travel-guide" },
  { place: "ঝিনাইদহ", emoji: "🏛️", title: "ঝিনাইদহ ভ্রমণ গাইড: বারো বাজারের ইতিহাস", desc: "প্রাচীন বারো বাজার ও ঐতিহাসিক স্থানগুলো ঘুরে দেখার পূর্ণাঙ্গ গাইড।", tags: ["ইতিহাস", "৳৩,৭০০–৭,১০০"], grad: "linear-gradient(150deg,#1a1a1a,#333333)", url: "posts/jhenaidah-travel-guide" }
];

const guideCardHTML = g => `

  <article class="guide-card">
    <a class="guide-thumb" style="background:${g.grad}" href="${g.url}">
      <span class="emoji">${g.emoji}</span><span class="place">${g.place}</span>
    </a>
    <div class="guide-body">
      <h3>${g.title}</h3><p>${g.desc}</p>
      <div class="guide-meta">${g.tags.map(t => `<span class="chip">${t}</span>`).join("")}</div>
      <a class="guide-link" href="${g.url}">গাইড পড়ুন →</a>
    </div>
  </article>`;
