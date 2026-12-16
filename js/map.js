// ভ্রমণ আর গল্প — হোমপেজের বাংলাদেশ ম্যাপ
// ম্যাপের আউটলাইন নিজে আঁকা সরলীকৃত রূপ (কোনো বাইরের ম্যাপ/ছবি ব্যবহার হয়নি)।
(function () {
  var svg = document.getElementById("bdMap");
  var panel = document.getElementById("mapPanel");
  if (!svg || !panel) return;

  // জেলা সদরের আনুমানিক স্থানাঙ্ক (lat/lng)
  var DISTRICTS = [
  {name:"ঢাকা",slug:"dhaka",div:"ঢাকা",lat:23.81,lng:90.41},
  {name:"গাজীপুর",slug:"gazipur",div:"ঢাকা",lat:23.99,lng:90.42},
  {name:"নারায়ণগঞ্জ",slug:"narayanganj",div:"ঢাকা",lat:23.62,lng:90.50},
  {name:"টাঙ্গাইল",slug:"tangail",div:"ঢাকা",lat:24.25,lng:89.92},
  {name:"কিশোরগঞ্জ",slug:"kishoreganj",div:"ঢাকা",lat:24.43,lng:90.78},
  {name:"মানিকগঞ্জ",slug:"manikganj",div:"ঢাকা",lat:23.86,lng:90.00},
  {name:"মুন্সীগঞ্জ",slug:"munshiganj",div:"ঢাকা",lat:23.54,lng:90.53},
  {name:"নরসিংদী",slug:"narsingdi",div:"ঢাকা",lat:23.92,lng:90.72},
  {name:"ফরিদপুর",slug:"faridpur",div:"ঢাকা",lat:23.61,lng:89.84},
  {name:"গোপালগঞ্জ",slug:"gopalganj",div:"ঢাকা",lat:23.01,lng:89.83},
  {name:"মাদারীপুর",slug:"madaripur",div:"ঢাকা",lat:23.16,lng:90.21},
  {name:"রাজবাড়ী",slug:"rajbari",div:"ঢাকা",lat:23.76,lng:89.65},
  {name:"শরীয়তপুর",slug:"shariatpur",div:"ঢাকা",lat:23.22,lng:90.43},
  {name:"চট্টগ্রাম",slug:"chattogram",div:"চট্টগ্রাম",lat:22.36,lng:91.78},
  {name:"কক্সবাজার",slug:"coxs-bazar",div:"চট্টগ্রাম",lat:21.43,lng:92.01},
  {name:"বান্দরবান",slug:"bandarban",div:"চট্টগ্রাম",lat:22.20,lng:92.22},
  {name:"রাঙ্গামাটি",slug:"rangamati",div:"চট্টগ্রাম",lat:22.63,lng:92.20},
  {name:"খাগড়াছড়ি",slug:"khagrachhari",div:"চট্টগ্রাম",lat:23.12,lng:91.98},
  {name:"কুমিল্লা",slug:"cumilla",div:"চট্টগ্রাম",lat:23.46,lng:91.18},
  {name:"চাঁদপুর",slug:"chandpur",div:"চট্টগ্রাম",lat:23.23,lng:90.66},
  {name:"ব্রাহ্মণবাড়িয়া",slug:"brahmanbaria",div:"চট্টগ্রাম",lat:23.96,lng:91.11},
  {name:"ফেনী",slug:"feni",div:"চট্টগ্রাম",lat:23.02,lng:91.40},
  {name:"নোয়াখালী",slug:"noakhali",div:"চট্টগ্রাম",lat:22.87,lng:91.10},
  {name:"লক্ষ্মীপুর",slug:"lakshmipur",div:"চট্টগ্রাম",lat:22.94,lng:90.84},
  {name:"খুলনা",slug:"khulna",div:"খুলনা",lat:22.85,lng:89.54},
  {name:"যশোর",slug:"jashore",div:"খুলনা",lat:23.17,lng:89.21},
  {name:"কুষ্টিয়া",slug:"kushtia",div:"খুলনা",lat:23.91,lng:89.12},
  {name:"সাতক্ষীরা",slug:"satkhira",div:"খুলনা",lat:22.72,lng:89.07},
  {name:"বাগেরহাট",slug:"bagerhat",div:"খুলনা",lat:22.65,lng:89.79},
  {name:"ঝিনাইদহ",slug:"jhenaidah",div:"খুলনা",lat:23.55,lng:89.17},
  {name:"মাগুরা",slug:"magura",div:"খুলনা",lat:23.49,lng:89.42},
  {name:"নড়াইল",slug:"narail",div:"খুলনা",lat:23.17,lng:89.51},
  {name:"চুয়াডাঙ্গা",slug:"chuadanga",div:"খুলনা",lat:23.64,lng:88.84},
  {name:"মেহেরপুর",slug:"meherpur",div:"খুলনা",lat:23.76,lng:88.63},
  {name:"রাজশাহী",slug:"rajshahi",div:"রাজশাহী",lat:24.37,lng:88.60},
  {name:"বগুড়া",slug:"bogura",div:"রাজশাহী",lat:24.85,lng:89.37},
  {name:"পাবনা",slug:"pabna",div:"রাজশাহী",lat:24.01,lng:89.24},
  {name:"সিরাজগঞ্জ",slug:"sirajganj",div:"রাজশাহী",lat:24.45,lng:89.71},
  {name:"নওগাঁ",slug:"naogaon",div:"রাজশাহী",lat:24.80,lng:88.93},
  {name:"নাটোর",slug:"natore",div:"রাজশাহী",lat:24.42,lng:89.00},
  {name:"চাঁপাইনবাবগঞ্জ",slug:"chapainawabganj",div:"রাজশাহী",lat:24.60,lng:88.27},
  {name:"জয়পুরহাট",slug:"joypurhat",div:"রাজশাহী",lat:25.10,lng:89.02},
  {name:"বরিশাল",slug:"barishal",div:"বরিশাল",lat:22.70,lng:90.36},
  {name:"পটুয়াখালী",slug:"patuakhali",div:"বরিশাল",lat:22.36,lng:90.33},
  {name:"ভোলা",slug:"bhola",div:"বরিশাল",lat:22.69,lng:90.65},
  {name:"বরগুনা",slug:"barguna",div:"বরিশাল",lat:22.15,lng:90.13},
  {name:"পিরোজপুর",slug:"pirojpur",div:"বরিশাল",lat:22.58,lng:89.97},
  {name:"ঝালকাঠি",slug:"jhalokathi",div:"বরিশাল",lat:22.64,lng:90.20},
  {name:"সিলেট",slug:"sylhet",div:"সিলেট",lat:24.90,lng:91.87},
  {name:"মৌলভীবাজার",slug:"moulvibazar",div:"সিলেট",lat:24.48,lng:91.78},
  {name:"হবিগঞ্জ",slug:"habiganj",div:"সিলেট",lat:24.38,lng:91.42},
  {name:"সুনামগঞ্জ",slug:"sunamganj",div:"সিলেট",lat:25.07,lng:91.40},
  {name:"রংপুর",slug:"rangpur",div:"রংপুর",lat:25.74,lng:89.24},
  {name:"দিনাজপুর",slug:"dinajpur",div:"রংপুর",lat:25.63,lng:88.63},
  {name:"কুড়িগ্রাম",slug:"kurigram",div:"রংপুর",lat:25.81,lng:89.64},
  {name:"গাইবান্ধা",slug:"gaibandha",div:"রংপুর",lat:25.33,lng:89.54},
  {name:"লালমনিরহাট",slug:"lalmonirhat",div:"রংপুর",lat:25.91,lng:89.45},
  {name:"নীলফামারী",slug:"nilphamari",div:"রংপুর",lat:25.93,lng:88.86},
  {name:"পঞ্চগড়",slug:"panchagarh",div:"রংপুর",lat:26.34,lng:88.55},
  {name:"ঠাকুরগাঁও",slug:"thakurgaon",div:"রংপুর",lat:26.03,lng:88.47},
  {name:"ময়মনসিংহ",slug:"mymensingh",div:"ময়মনসিংহ",lat:24.75,lng:90.41},
  {name:"জামালপুর",slug:"jamalpur",div:"ময়মনসিংহ",lat:24.92,lng:89.94},
  {name:"নেত্রকোণা",slug:"netrokona",div:"ময়মনসিংহ",lat:24.88,lng:90.73},
  {name:"শেরপুর",slug:"sherpur",div:"ময়মনসিংহ",lat:25.02,lng:90.02}
  ];

  // যেসব জেলার হোটেল তালিকা আছে (js/hotels-data.js থেকে যাচাই করা)
  var HOTEL_SLUGS = ["bandarban","barishal","bhola","bogura","brahmanbaria","chandpur",
    "chapainawabganj","chattogram","chuadanga","cumilla","dhaka","feni","gazipur","habiganj",
    "jamalpur","jhenaidah","khagrachhari","khulna","kushtia","lakshmipur","madaripur","magura",
    "meherpur","moulvibazar","mymensingh","narail","natore","noakhali","pabna","patuakhali",
    "rajshahi","rangamati","rangpur","satkhira","sherpur","sirajganj"];

  // জেলাভিত্তিক পোস্ট (posts/ ফোল্ডারের আসল পোস্ট)
  var POSTS = {
    khulna: [{ title: "খুলনা ভ্রমণ গাইড", url: "posts/khulna-travel-guide.html" }],
    patuakhali: [{ title: "কুয়াকাটা ভ্রমণ গাইড", url: "posts/kuakata-travel-guide.html" }],
    jhenaidah: [{ title: "ঝিনাইদহ ভ্রমণ গাইড", url: "posts/jhenaidah-travel-guide.html" }],
    bogura: [{ title: "বগুড়া ভ্রমণ গাইড", url: "posts/bogura-travel-guide.html" }],
    narayanganj: [{ title: "সোনারগাঁও ভ্রমণ গাইড", url: "posts/sonargaon-travel-guide.html" }]
  };

  // সরলীকৃত বাংলাদেশ আউটলাইন — নিজে বসানো সীমান্ত বিন্দু (lng, lat), ঘড়ির কাঁটার দিকে
  var OUTLINE = [
    [88.35,26.45],[88.55,26.63],[88.95,26.60],[89.35,26.50],[89.75,26.42],[90.05,26.25],
    [90.10,25.85],[89.95,25.55],[90.15,25.30],[90.55,25.28],[90.85,25.15],[91.25,25.22],
    [91.70,25.18],[92.10,25.20],[92.42,25.02],[92.40,24.65],[92.22,24.25],[92.05,23.95],
    [91.75,23.85],[91.55,23.55],[91.48,23.15],[91.60,22.90],[91.85,22.75],[92.15,23.05],
    [92.38,22.95],[92.55,22.45],[92.62,21.95],[92.45,21.45],[92.32,20.80],[92.18,20.72],
    [92.02,21.15],[91.92,21.65],[91.80,22.10],[91.55,22.45],[91.15,22.62],[90.95,22.45],
    [90.82,22.15],[90.68,21.88],[90.35,21.82],[90.00,21.78],[89.65,21.72],[89.25,21.75],
    [88.95,21.88],[88.85,22.30],[88.82,22.75],[88.88,23.15],[88.72,23.55],[88.55,23.90],
    [88.35,24.25],[88.12,24.55],[88.30,24.85],[88.45,25.15],[88.32,25.55],[88.25,25.95],
    [88.28,26.25]
  ];

  // lat/lng -> SVG viewBox (0 0 440 622) প্রজেকশন
  var LNG0 = 88.0, LNG1 = 92.75, LAT0 = 20.55, LAT1 = 26.75, W = 440, H = 622;
  function X(lng) { return ((lng - LNG0) / (LNG1 - LNG0) * W).toFixed(1); }
  function Y(lat) { return ((LAT1 - lat) / (LAT1 - LAT0) * H).toFixed(1); }

  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // দেশের আউটলাইন
  var d = OUTLINE.map(function (p, i) {
    return (i ? "L" : "M") + X(p[0]) + "," + Y(p[1]);
  }).join(" ") + " Z";
  svg.appendChild(el("path", { d: d, "class": "map-land" }));

  var selected = null;
  function showDistrict(dist, pin) {
    if (selected) selected.classList.remove("active");
    selected = pin;
    pin.classList.add("active");
    var posts = POSTS[dist.slug] || [];
    var html = '<p class="kicker">' + dist.div + ' বিভাগ</p>' +
      '<h3>' + dist.name + ' জেলা</h3>' +
      '<p class="map-panel-text">' + dist.name + ' জেলার দর্শনীয় স্থান, যাতায়াত, থাকা-খাওয়া আর খরচের হিসাবসহ পূর্ণাঙ্গ গাইড পড়ুন।</p>';
    if (posts.length) {
      html += '<p class="map-posts-title">এই জেলার পোস্ট</p><ul class="map-posts">' +
        posts.map(function (p) {
          return '<li><a href="' + p.url + '">' + p.title + ' →</a></li>';
        }).join("") + '</ul>';
    }
    html += '<div class="map-panel-btns">' +
      '<a class="btn btn-primary" href="districts/' + dist.slug + '.html">জেলা গাইড পড়ুন →</a>';
    if (HOTEL_SLUGS.indexOf(dist.slug) !== -1) {
      html += '<a class="btn btn-outline" href="hotels.html?district=' + dist.slug + '">হোটেল ও রিসোর্ট</a>';
    }
    html += '</div>';
    panel.innerHTML = html;
  }

  DISTRICTS.forEach(function (dist) {
    var g = el("g", {
      "class": "map-pin", tabindex: "0", role: "button",
      "aria-label": dist.name + " জেলা (" + dist.div + " বিভাগ)"
    });
    var title = el("title", {});
    title.textContent = dist.name;
    g.appendChild(title);
    // মোবাইলে সহজে ট্যাপ করার জন্য বড় অদৃশ্য হিট এরিয়া
    g.appendChild(el("circle", { cx: X(dist.lng), cy: Y(dist.lat), r: 15, "class": "pin-hit" }));
    g.appendChild(el("circle", { cx: X(dist.lng), cy: Y(dist.lat), r: 4.6, "class": "pin-dot" }));
    var label = el("text", {
      x: X(dist.lng), y: (Y(dist.lat) - 11), "class": "pin-label", "text-anchor": "middle"
    });
    label.textContent = dist.name;
    g.appendChild(label);
    g.addEventListener("click", function () { showDistrict(dist, g); });
    g.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showDistrict(dist, g); }
    });
    svg.appendChild(g);
  });
})();
