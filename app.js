const key = "exp_moslime_v2", fontKey = "exp_moslime_fs", locKey = "exp_moslime_loc", tasbihKey = "exp_moslime_tasbih", quranLastKey = "exp_moslime_q_last";
const today = new Date().toLocaleDateString("en-CA");
const store = JSON.parse(localStorage.getItem(key) || "{}");
store[today] = store[today] || {};

let fontSize = Number(localStorage.getItem(fontKey)) || 20, items = [], currentCat = "morning", quranLoaded = false;

document.querySelectorAll(".nav button").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".nav button").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.target).classList.add("active");
    if (btn.dataset.target === "sec-prayers") calcPrayers();
    if (btn.dataset.target === "sec-quran" && !quranLoaded) initQuran();
  };
});

function applyFont() { document.documentElement.style.setProperty("--fs", `${fontSize}px`); localStorage.setItem(fontKey, String(fontSize)); }
function save() { localStorage.setItem(key, JSON.stringify(store)); }

function render() {
  const visible = items.filter((x) => x.cat === currentCat);
  const finished = visible.filter((x) => (store[today][x.id] || 0) >= x.target).length;
  progress.textContent = `أنجزت ${finished} من ${visible.length}`;
  list.innerHTML = "";
  for (const item of visible) {
    const count = store[today][item.id] || 0, done = count >= item.target;
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `<p class="text">${item.text}</p><div class="meta">${item.source}${item.note ? ` · ${item.note}` : ""}</div><div class="actions"><button class="countBtn ${done ? "done" : ""}">${done ? "تم" : `${count} / ${item.target}`}</button><button class="ghost undoBtn" ${count === 0 ? "disabled" : ""}>-1</button></div>`;
    card.querySelector(".countBtn").onclick = () => { if (done) return; store[today][item.id] = count + 1; if (navigator.vibrate) navigator.vibrate(15); save(); render(); };
    card.querySelector(".undoBtn").onclick = () => { if (count <= 0) return; store[today][item.id] = count - 1; save(); render(); };
    list.appendChild(card);
  }
}

document.querySelectorAll(".tabs button").forEach((btn) => {
  btn.onclick = () => { currentCat = btn.dataset.cat; document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b === btn)); render(); };
});

fontDown.onclick = qFontDown.onclick = () => { fontSize = Math.max(16, fontSize - 2); applyFont(); };
fontUp.onclick = qFontUp.onclick = () => { fontSize = Math.min(32, fontSize + 2); applyFont(); };
resetBtn.onclick = () => { store[today] = {}; save(); render(); };

exportBtn.onclick = () => {
  const blob = new Blob([JSON.stringify({ progress: store, lastSurah: localStorage.getItem(quranLastKey) || "1" }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `exp-moslime-${today}.json`; a.click();
};

importBtn.onclick = () => importFile.click();
importFile.onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    Object.assign(store, data.progress || data); store[today] = store[today] || {}; save();
    if (data.lastSurah) localStorage.setItem(quranLastKey, String(data.lastSurah));
    render();
  } catch {}
};

// --- منطق القرآن الكريم (مع تخزين محلي للعمل دون إنترنت) ---
async function initQuran() {
  quranLoaded = true;
  let surahs = JSON.parse(localStorage.getItem("exp_q_list") || "null");
  if (!surahs) {
    try {
      const res = await fetch("https://alquran.cloud");
      const json = await res.json();
      surahs = json.data;
      localStorage.setItem("exp_q_list", JSON.stringify(surahs));
    } catch {
      quranBox.textContent = "يرجى الاتصال بالإنترنت مرة واحدة لتحميل فهرس السور.";
      quranLoaded = false;
      return;
    }
  }
  surahSelect.innerHTML = surahs.map((s) => `<option value="${s.number}">${s.number}. ${s.name}</option>`).join("");
  const last = localStorage.getItem(quranLastKey) || "1";
  surahSelect.value = last;
  loadSurah(last);
}

async function loadSurah(num) {
  num = Number(num);
  if (num < 1 || num > 114) return;
  surahSelect.value = String(num);
  localStorage.setItem(quranLastKey, String(num));
  const cacheKey = `exp_q_s_${num}`;
  let data = JSON.parse(localStorage.getItem(cacheKey) || "null");

  if (!data) {
    quranBox.textContent = "جاري تحميل السورة...";
    try {
      const res = await fetch(`https://alquran.cloud{num}/quran-uthmani`);
      const json = await res.json();
      data = json.data;
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      quranBox.textContent = "هذه السورة غير محفوظة بعد؛ اتصل بالإنترنت لفتحها أول مرة.";
      return;
    }
  }

  surahMeta.textContent = `${data.revelationType === "Meccan" ? "مكية" : "مدنية"} · ${data.numberOfAyahs} آية`;
  const basmala = (num !== 1 && num !== 9) ? `<div style="text-align:center;color:var(--acc);margin-bottom:12px;font-weight:bold">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>` : "";
  const ayahsHtml = data.ayahs.map((a) => {
    let txt = a.text;
    if (num !== 1 && a.numberInSurah === 1) txt = txt.replace("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ", "");
    return `${txt} <span class="ayah-num">﴿${a.numberInSurah}﴾</span>`;
  }).join(" ");
  quranBox.innerHTML = basmala + ayahsHtml;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

surahSelect.onchange = () => loadSurah(surahSelect.value);
prevSurah.onclick = () => loadSurah(Number(surahSelect.value) - 1);
nextSurah.onclick = () => loadSurah(Number(surahSelect.value) + 1);

// --- منطق مواقيت الصلاة ---
function getTimes(date, lat, lng, tz) {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const jd = Math.floor(date.getTime() / 86400000) + 2440587.5;
  const d = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * d) % 360;
  const q = (280.459 + 0.98564736 * d) % 360;
  const L = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360;
  const e = 23.439 - 0.00000036 * d;
  const decl = Math.asin(Math.sin(e * rad) * Math.sin(L * rad)) * deg;
  const ra = Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) * deg / 15;
  const eqt = (q / 15) - ((ra + 24) % 24);
  const dhuhr = 12 + tz - (lng / 15) - eqt;
  const sunAngle = (a) => {
    const cosH = (Math.sin(a * rad) - Math.sin(lat * rad) * Math.sin(decl * rad)) / (Math.cos(lat * rad) * Math.cos(decl * rad));
    return Math.acos(Math.max(-1, Math.min(1, cosH))) * deg / 15;
  };
  const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * rad))) * deg;
  return {
    fajr: dhuhr - sunAngle(-18),
    sunrise: dhuhr - sunAngle(-0.833),
    dhuhr: dhuhr + (2 / 60),
    asr: dhuhr + sunAngle(asrAlt),
    maghrib: dhuhr + sunAngle(-0.833),
    isha: dhuhr + sunAngle(-17)
  };
}

function fmtHours(h) {
  h = (h + 24) % 24;
  const hrs = Math.floor(h), mins = Math.round((h - hrs) * 60);
  return `${String(mins === 60 ? (hrs + 1) % 24 : hrs).padStart(2, "0")}:${String(mins === 60 ? 0 : mins).padStart(2, "0")}`;
}

function calcPrayers() {
  const savedLoc = JSON.parse(localStorage.getItem(locKey) || '{"lat":35.371,"lng":1.317,"name":"تيارت، الجزائر"}');
  locName.textContent = savedLoc.name;
  const now = new Date();
  try { hijriDate.textContent = new Intl.DateTimeFormat("ar-SA-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(now); } catch {}
  const tz = -now.getTimezoneOffset() / 60;
  const times = getTimes(now, savedLoc.lat, savedLoc.lng, tz);
  const curH = now.getHours() + now.getMinutes() / 60;
  const names = { fajr: "الفجر", sunrise: "الشروق", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" };
  let nextKey = Object.keys(names).find((k) => times[k] > curH) || "fajr";
  nextPrayerBox.textContent = `الصلاة القادمة: ${names[nextKey]} (${fmtHours(times[nextKey])})`;
  prayersList.innerHTML = Object.keys(names).map((k) => `<div class="prayer-row ${nextKey === k ? "prayer-next" : ""}"><span>${names[k]}</span><span>${fmtHours(times[k])}</span></div>`).join("");
}

gpsBtn.onclick = () => {
  if (!navigator.geolocation) return alert("المتصفح لا يدعم تحديد الموقع");
  gpsBtn.textContent = "جاري التحديد...";
  navigator.geolocation.getCurrentPosition((pos) => {
    localStorage.setItem(locKey, JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: "موقعك الحالي (GPS)" }));
    gpsBtn.textContent = "📍 تحديث الموقع"; calcPrayers();
  }, () => { gpsBtn.textContent = "📍 تحديد موقعي"; alert("تعذر الوصول للموقع، تأكد من تفعيل GPS."); });
};

let tasbihCount = Number(localStorage.getItem(tasbihKey)) || 0;
tasbihBtn.textContent = tasbihCount;
tasbihBtn.onclick = () => { tasbihCount++; tasbihBtn.textContent = tasbihCount; localStorage.setItem(tasbihKey, String(tasbihCount)); if (navigator.vibrate) navigator.vibrate(20); };
tasbihReset.onclick = () => { tasbihCount = 0; tasbihBtn.textContent = "0"; localStorage.setItem(tasbihKey, "0"); };

applyFont();
fetch("adhkar.json").then((r) => r.json()).then((data) => { items = data; render(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
