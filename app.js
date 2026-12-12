const key = "exp_moslime_v2", fontKey = "exp_moslime_fs", locKey = "exp_moslime_loc", tasbihKey = "exp_moslime_tasbih", quranLastKey = "exp_moslime_q_last", muteKey = "exp_moslime_mutes";
const today = new Date().toLocaleDateString("en-CA");
const store = JSON.parse(localStorage.getItem(key) || "{}");
store[today] = store[today] || {};
const mutes = JSON.parse(localStorage.getItem(muteKey) || "{}");

let fontSize = Number(localStorage.getItem(fontKey)) || 20, items = [], currentCat = "morning", quranLoaded = false, qiblaAngle = 104;

document.querySelectorAll(".nav button").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".nav button").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.target).classList.add("active");
    if (btn.dataset.target === "sec-quran" && !quranLoaded) initQuran();
    if (btn.dataset.target === "sec-qibla") initQibla();
  };
});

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

function updateHeroAndPrayers() {
  const savedLoc = JSON.parse(localStorage.getItem(locKey) || '{"lat":35.371,"lng":1.317,"name":"تيارت"}');
  locName.textContent = savedLoc.name;

  const now = new Date();
  // --- بطاقة إشراقة اليوم المتجددة ---
const dailyWisdoms = [
  { text: "﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾", source: "سورة الرعد · آية 28" },
  { text: "«كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ»", source: "رواه البخاري ومسلم" },
  { text: "﴿ فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴾", source: "سورة الشرح · آية 5-6" },
  { text: "«مَنْ صَلَّى عَلَيَّ صَلَاةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا»", source: "رواه مسلم" },
  { text: "﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾", source: "سورة طه · آية 114" },
  { text: "«أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ»", source: "رواه البخاري ومسلم" },
  { text: "﴿ رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ﴾", source: "سورة البقرة · آية 201" }
];

(function initDailyWisdom() {
  const boxText = document.getElementById("dailyWisdomText");
  const boxSource = document.getElementById("dailyWisdomSource");
  const copyBtn = document.getElementById("copyWisdomBtn");
  if (!boxText) return;
  const dayIndex = Math.floor(Date.now() / 86400000) % dailyWisdoms.length;
  const item = dailyWisdoms[dayIndex];
  boxText.textContent = item.text;
  boxSource.textContent = item.source;
  copyBtn.onclick = () => {
    navigator.clipboard.writeText(`${item.text}\n(${item.source}) - تطبيق exp moslime`);
    copyBtn.textContent = "✅ تم النسخ";
    setTimeout(() => { copyBtn.textContent = "📋 نسخ"; }, 2000);
  };
})();

  liveClock.textContent = now.toLocaleTimeString("en-GB", { hour12: false });

  try {
    hijriDate.textContent = new Intl.DateTimeFormat("ar-SA-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(now);
    gregDate.textContent = new Intl.DateTimeFormat("ar-DZ", { weekday: "long", day: "numeric", month: "long" }).format(now);
  } catch {}

  const tz = -now.getTimezoneOffset() / 60;
  const times = getTimes(now, savedLoc.lat, savedLoc.lng, tz);
  const curH = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;

  const listData = [
    { key: "fajr", name: "الفجر", icon: "🌅" },
    { key: "sunrise", name: "الشروق", icon: "☀️" },
    { key: "dhuhr", name: "الظهر", icon: "🌞" },
    { key: "asr", name: "العصر", icon: "🌤️" },
    { key: "maghrib", name: "المغرب", icon: "🌇" },
    { key: "isha", name: "العشاء", icon: "🌙" }
  ];

  let nextItem = listData.find((p) => times[p.key] > curH);
  let diffH = nextItem ? (times[nextItem.key] - curH) : ((24 - curH) + times.fajr);
  if (!nextItem) nextItem = listData[0];

  nextLabel.textContent = `الصلاة القادمة (${nextItem.name}) بعد`;
  const totalSec = Math.max(0, Math.floor(diffH * 3600));
  const ch = Math.floor(totalSec / 3600), cm = Math.floor((totalSec % 3600) / 60), cs = totalSec % 60;
  countdown.textContent = `${String(ch).padStart(2, "0")}:${String(cm).padStart(2, "0")}:${String(cs).padStart(2, "0")}`;

  if (!prayersList.dataset.built || prayersList.dataset.next !== nextItem.key) {
    prayersList.dataset.built = "1";
    prayersList.dataset.next = nextItem.key;
    prayersList.innerHTML = listData.map((p) => `
      <div class="pill ${nextItem.key === p.key ? "active-next" : ""}">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="pill-icon">${p.icon}</div>
          <span class="pill-name">${p.name}</span>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <span class="pill-time">${fmtHours(times[p.key])}</span>
          <button class="bell-btn" data-bell="${p.key}">${mutes[p.key] ? "🔕" : "🔔"}</button>
        </div>
      </div>
    `).join("");

    prayersList.querySelectorAll(".bell-btn").forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.bell;
        mutes[k] = !mutes[k];
        localStorage.setItem(muteKey, JSON.stringify(mutes));
        b.textContent = mutes[k] ? "🔕" : "🔔";
      };
    });
  }
}
gpsBtn.onclick = () => {
  if (!navigator.geolocation) return alert("المتصفح لا يدعم تحديد الموقع");
  locName.textContent = "جاري التحديد...";
  navigator.geolocation.getCurrentPosition((pos) => {
    localStorage.setItem(locKey, JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: "موقعك (GPS)" }));
    prayersList.dataset.built = "";
    updateHeroAndPrayers();
  }, () => {
    alert("تعذر الوصول للموقع، تأكد من تفعيل GPS.");
    updateHeroAndPrayers();
  });
};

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
    card.innerHTML = `<p class="text">${item.text}</p><div class="meta">${item.source}${item.note ? ` · ${item.note}` : ""}</div><div style="display:flex;gap:8px"><button class="countBtn ${done ? "done" : ""}">${done ? "تم" : `${count} / ${item.target}`}</button><button class="ghost undoBtn" ${count === 0 ? "disabled" : ""}>-1</button></div>`;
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

async function initQuran() {
  quranLoaded = true;
  let surahs = JSON.parse(localStorage.getItem("exp_q_list") || "null");
  if (!surahs) {
    try {
      const apiBase = ["https://", "api.", "alquran", ".cloud", "/v1"].join("");
      const res = await fetch(apiBase + "/surah");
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
  const last = Number(localStorage.getItem(quranLastKey)) || 1;
  surahSelect.value = String(last);
  loadSurah(last);
}

async function loadSurah(num) {
  localStorage.setItem(quranLastKey, String(num));
  quranBox.textContent = "جاري تحميل الآيات...";
  const cacheKey = `exp_q_s_${num}`;
  let data = JSON.parse(localStorage.getItem(cacheKey) || "null");
  if (!data) {
    try {
      const apiBase = ["https://", "api.", "alquran", ".cloud", "/v1"].join("");
      const res = await fetch(apiBase + "/surah/" + num + "/quran-uthmani");
      const json = await res.json();
      data = json.data;
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      quranBox.textContent = "تعذر تحميل السورة، تأكد من الاتصال بالإنترنت.";
      return;
    }
  }
  surahMeta.textContent = `${data.revelationType === "Meccan" ? "مكية" : "مدنية"} · عدد آياتها: ${data.numberOfAyahs}`;
  quranBox.innerHTML = data.ayahs.map((a) => `${a.text} <span class="ayah-num">﴿${a.numberInSurah}﴾</span>`).join(" ");
}


surahSelect.onchange = () => loadSurah(Number(surahSelect.value));
prevSurah.onclick = () => { const n = Math.max(1, Number(surahSelect.value) - 1); surahSelect.value = String(n); loadSurah(n); };
nextSurah.onclick = () => { const n = Math.min(114, Number(surahSelect.value) + 1); surahSelect.value = String(n); loadSurah(n); };

let tasbihCount = Number(localStorage.getItem(tasbihKey)) || 0;
tasbihBtn.textContent = String(tasbihCount);
tasbihBtn.onclick = () => {
  tasbihCount++;
  tasbihBtn.textContent = String(tasbihCount);
  localStorage.setItem(tasbihKey, String(tasbihCount));
  if (navigator.vibrate) navigator.vibrate(15);
};
tasbihReset.onclick = () => {
  tasbihCount = 0;
  tasbihBtn.textContent = "0";
  localStorage.setItem(tasbihKey, "0");
};

function initQibla() {
  const savedLoc = JSON.parse(localStorage.getItem(locKey) || '{"lat":35.371,"lng":1.317}');
  const rad = Math.PI / 180;
  const lat1 = savedLoc.lat * rad, lon1 = savedLoc.lng * rad;
  const lat2 = 21.4225 * rad, lon2 = 39.8262 * rad;
  const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
  qiblaAngle = Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360);
  qiblaDeg.textContent = `زاوية القبلة: ${qiblaAngle}°`;
  qiblaArrow.style.transform = `rotate(${qiblaAngle}deg)`;

  window.addEventListener("deviceorientationabsolute", (e) => {
    if (e.alpha !== null) {
      const heading = 360 - e.alpha;
      qiblaArrow.style.transform = `rotate(${qiblaAngle - heading}deg)`;
    }
  });
}

applyFont();
updateHeroAndPrayers();
setInterval(updateHeroAndPrayers, 1000);

fetch("adhkar.json")
  .then((r) => r.json())
  .then((data) => { items = data; render(); })
  .catch(() => { list.innerHTML = '<div class="card">تعذر تحميل الأذكار</div>'; });

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
