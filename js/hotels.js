// হোটেল ও রিসোর্ট পেজ — ফিল্টার ও কার্ড
const bnNum = n => n.toLocaleString("bn-BD");
const $ = id => document.getElementById(id);

$("statHotels").textContent = bnNum(HOTELS.length);
$("statDistricts").textContent = bnNum(new Set(HOTELS.map(h => h.district)).size);
$("statResorts").textContent = bnNum(HOTELS.filter(h => h.type === "রিসোর্ট").length);

const divisions = [...new Set(HOTELS.map(h => h.division))];
$("divisionSelect").innerHTML = '<option value="">সব বিভাগ</option>' +
  divisions.map(d => `<option value="${d}">${d} বিভাগ</option>`).join("");

function fillDistricts() {
  const div = $("divisionSelect").value;
  const list = [...new Map(HOTELS.filter(h => !div || h.division === div)
    .map(h => [h.slug, h.district])).entries()];
  $("districtSelect").innerHTML = '<option value="">সব জেলা</option>' +
    list.map(([slug, name]) => `<option value="${slug}">${name}</option>`).join("");
}
fillDistricts();

// জেলা পেজ থেকে ?district=khulna লিংকে এলে সেই জেলা বেছে দেওয়া
const wanted = new URLSearchParams(location.search).get("district");
if (wanted && HOTELS.some(h => h.slug === wanted)) $("districtSelect").value = wanted;

function cardHTML(h) {
  const note = h.note && !h.note.startsWith(h.area.slice(0, 25)) ? h.note : "";
  const price = h.price
    ? `<p class="hotel-price">${h.price}<small>আনুমানিক ভাড়া, প্রতি রাত — ফোনে যাচাই করুন</small></p>`
    : `<p class="hotel-price">ভাড়া ফোনে যাচাই করুন</p>`;
  const call = h.tel
    ? `<a class="btn-call" href="tel:${h.tel}">📞 ${h.phone}</a>`
    : `<a class="btn-call" href="districts/${h.slug}.html">গাইডে দেখুন</a>`;
  return `<article class="hotel-card">
    <div class="hotel-card-top">
      <span class="hotel-emoji">${h.type === "রিসোর্ট" ? "🌿" : "🏨"}</span>
      <span class="hotel-type ${h.type === "রিসোর্ট" ? "resort" : ""}">${h.type}</span>
    </div>
    <div class="hotel-card-body">
      <h3>${h.name}</h3>
      <p class="hotel-place">📍 ${h.area ? h.area + ", " : ""}<a href="districts/${h.slug}.html">${h.district}</a> (${h.division} বিভাগ)</p>
      ${note ? `<p class="hotel-note-text">${note}</p>` : ""}
      ${price}
    </div>
    <div class="hotel-actions">${call}<a class="btn-guide" href="districts/${h.slug}.html">জেলা গাইড</a></div>
  </article>`;
}

function render() {
  const q = $("hotelSearch").value.trim();
  const div = $("divisionSelect").value;
  const slug = $("districtSelect").value;
  const type = $("typeSelect").value;
  const budget = $("budgetSelect").value;
  const sort = $("sortSelect").value;

  let list = HOTELS.filter(h =>
    (!q || (h.name + h.district + h.area + h.division).includes(q)) &&
    (!div || h.division === div) &&
    (!slug || h.slug === slug) &&
    (!type || h.type === type) &&
    (!budget || (h.priceMin !== null &&
      h.priceMin >= +budget.split("-")[0] && h.priceMin <= +budget.split("-")[1]))
  );
  if (sort === "priceAsc") list = [...list].sort((a, b) => (a.priceMin ?? 1e9) - (b.priceMin ?? 1e9));
  if (sort === "priceDesc") list = [...list].sort((a, b) => (b.priceMin ?? -1) - (a.priceMin ?? -1));

  $("hotelGrid").innerHTML = list.map(cardHTML).join("");
  $("hotelEmpty").hidden = list.length > 0;
  $("hotelCount").textContent = list.length === HOTELS.length
    ? `সব মিলিয়ে ${bnNum(list.length)}টি হোটেল ও রিসোর্ট`
    : `${bnNum(list.length)}টি হোটেল ও রিসোর্ট পাওয়া গেছে`;
}

$("divisionSelect").addEventListener("change", () => { fillDistricts(); render(); });
["hotelSearch", "districtSelect", "typeSelect", "budgetSelect", "sortSelect"]
  .forEach(id => $(id).addEventListener("input", render));
render();

// মোবাইল মেনু
const menuBtn = $("menuBtn"), mainNav = $("mainNav");
menuBtn.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
mainNav.addEventListener("click", e => { if (e.target.closest("a")) mainNav.classList.remove("open"); });
