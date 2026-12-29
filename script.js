/* ==========================================================================
   SCRIPT.JS — Portofolio Aqsya
   Isi:
   1. Ganti tema gelap/terang
   2. Simulasi sistem kendali orde dua (grafik PV mengejar setpoint)
   3. Slider & tarik grafik untuk mengubah setpoint
   4. Foto hero bergerak mengikuti mouse
   5. Kartu keahlian yang bisa dipilih
   6. Garis riwayat terisi saat di-scroll
   7. Elemen muncul saat di-scroll
   8. Garis dekorasi yang dihitung dengan rumus (jaring & kurva redam)
   ========================================================================== */

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

/* Kamus kecil untuk teks yang dibuat oleh script (lihat bagian 11 untuk cara kerjanya) */
const KAMUS = {
  id: { stabil: "Stabil", mengejar: "Mengejar setpoint", foto: "foto", fotoMenyusul: "Foto menyusul",
        tema: ["Ganti ke mode gelap", "Ganti ke mode terang"], judul: "Muhammad Nurul Aqsya | Student Portofolio" },
  en: { stabil: "Stable", mengejar: "Tracking setpoint", foto: "photo", fotoMenyusul: "Photo coming soon",
        tema: ["Switch to dark mode", "Switch to light mode"], judul: "Muhammad Nurul Aqsya | Student Portfolio" },
};
let bahasa = "id";
try { if (localStorage.getItem("bahasa") === "en") bahasa = "en"; } catch (e) {}
function teks(kunci) { return KAMUS[bahasa][kunci]; }

/* ---------- 1. Tema ---------- */
function perbaruiLabelTema() {
  const terang = root.classList.contains("terang");
  const label = KAMUS[bahasa].tema;
  $("tombolTema").setAttribute("aria-label", terang ? label[0] : label[1]);
}

$("tombolTema").addEventListener("click", () => {
  const terang = root.classList.toggle("terang");
  try { localStorage.setItem("tema", terang ? "terang" : "gelap"); } catch (e) {}
  perbaruiLabelTema();
});
perbaruiLabelTema();

/* ---------- 2. Simulasi sistem kendali ----------
   Sistem orde dua: frekuensi alami wn = 2,2 rad/s, rasio redaman zeta = 0,35.
   PV (process variable) bergerak menuju SP (setpoint) dengan sedikit overshoot. */
const sim = {
  wn: 2.2,
  zeta: 0.35,
  N: 260,        // jumlah titik yang digambar di grafik
  pv: 28,        // nilai awal PV (%)
  v: 0,          // kecepatan perubahan PV
  sp: 62,        // setpoint (%)
  buf: [],       // riwayat [pv, sp]
  disentuh: false,
};

function langkah(sp, dt) {
  sim.v += (sim.wn * sim.wn * (sp - sim.pv) - 2 * sim.zeta * sim.wn * sim.v) * dt;
  sim.pv += sim.v * dt;
  sim.buf.push([sim.pv, sp]);
  if (sim.buf.length > sim.N) sim.buf.shift();
}

// Ubah nilai % menjadi posisi vertikal di grafik (tinggi 220)
const keY = (nilai) => 205 - 1.9 * nilai;
const koma = (angka) => angka.toFixed(1).replace(".", ",");

function gambar() {
  const k = 1220 / (sim.N - 1);
  const jalur = (j) => sim.buf.map((b, i) => (i ? "L" : "M") + (i * k).toFixed(1) + " " + keY(b[j]).toFixed(1)).join("");
  const pv = jalur(0);

  $("kurvaPV").setAttribute("d", pv);
  $("kurvaGlow").setAttribute("d", pv);
  $("kurvaArea").setAttribute("d", pv + "V220H0Z");
  $("kurvaSP").setAttribute("d", jalur(1) + "H1440");

  // Panjang busur di sekitar foto mengikuti nilai PV
  $("busur").setAttribute("stroke-dasharray", Math.max(0.1, Math.min(100, sim.pv)).toFixed(1) + " 200");
  $("pena").style.top = keY(sim.pv).toFixed(1) + "px";

  const galat = sim.sp - sim.pv;
  const stabil = Math.abs(galat) < 1.5 && Math.abs(sim.v) < 4;
  $("teksGalat").textContent = Math.abs(galat) < 0.05 ? "0,0" : koma(galat).replace("-", "\u2212");
  $("teksStatus").textContent = teks(stabil ? "stabil" : "mengejar");
  $("titikStatus").style.background = stabil ? "var(--a1)" : "var(--a4)";
  $("teksPV").textContent = koma(sim.pv);
}

function aturSetpoint(nilai) {
  sim.sp = nilai;
  $("setpoint").value = nilai;
  $("teksSP").textContent = nilai + ",0";
  if (kurangiGerak.matches) diam();
}

// Isi awal grafik: PV naik dari 28% ke 62%
for (let i = 0; i < sim.N; i++) langkah(i < 84 ? 28 : 62, 0.033);
gambar();

// Versi tanpa animasi: langsung hitung sampai stabil
function diam() {
  sim.buf = []; sim.pv = 28; sim.v = 0;
  for (let i = 0; i < 400; i++) langkah(i < 224 ? 28 : sim.sp, 0.033);
  gambar();
  $("fotoGerak").style.transform = "none";
}

/* ---------- 3. Slider & tarik grafik ---------- */
$("setpoint").addEventListener("input", (e) => {
  sim.disentuh = true;
  aturSetpoint(Number(e.target.value));
});

function tarikGrafik(e) {
  if (e.pointerType !== "mouse" || !(e.buttons & 1)) return;
  const b = $("grafik").getBoundingClientRect();
  const nilai = (205 - (e.clientY - b.top) / b.height * 220) / 1.9;
  sim.disentuh = true;
  aturSetpoint(Math.round(Math.max(10, Math.min(90, nilai))));
}
$("grafik").addEventListener("pointerdown", tarikGrafik);
$("grafik").addEventListener("pointermove", tarikGrafik);

/* ---------- 4. Foto hero mengikuti mouse ---------- */
let mx = 0, my = 0, fx = 0, fy = 0;
$("atas").addEventListener("pointermove", (e) => {
  const b = e.currentTarget.getBoundingClientRect();
  mx = -((e.clientX - b.left) / b.width - 0.5) * 24;
  my = -((e.clientY - b.top) / b.height - 0.5) * 16;
});

/* Putaran animasi utama (±60 kali per detik) */
const urutanSP = [34, 74, 48, 80, 30, 62];   // setpoint otomatis selama belum disentuh
let terakhir = 0, akumulasi = 0, jam = 0, urut = 0, raf = 0;

function putaran(t) {
  raf = requestAnimationFrame(putaran);
  const dt = Math.min(0.1, (t - (terakhir || t)) / 1000);
  terakhir = t;
  akumulasi += dt;

  // Setiap 8 detik setpoint berganti sendiri, sampai pengunjung menyentuhnya
  if (!sim.disentuh && (jam += dt) > 8) {
    jam = 0;
    aturSetpoint(urutanSP[urut++ % urutanSP.length]);
  }

  let n = 0;
  while (akumulasi >= 0.033) { langkah(sim.sp, 0.033); akumulasi -= 0.033; n++; }
  if (n) gambar();

  fx += (mx - fx) * 0.06;
  fy += (my - fy) * 0.06;
  $("fotoGerak").style.transform = "translate3d(" + fx.toFixed(2) + "px," + fy.toFixed(2) + "px,0)";
}

function mulai() {
  cancelAnimationFrame(raf);
  terakhir = 0;
  if (kurangiGerak.matches) diam();
  else raf = requestAnimationFrame(putaran);
  isiRiwayat();
}
kurangiGerak.addEventListener("change", mulai);

/* ---------- 5. Kartu keahlian ---------- */
const kartuPilih = document.querySelectorAll(".pilih");
kartuPilih.forEach((kartu) => {
  kartu.addEventListener("click", () => {
    kartuPilih.forEach((k) => k.setAttribute("aria-pressed", k === kartu ? "true" : "false"));
  });
});

/* ---------- 6. Garis riwayat ---------- */
// Setiap daftar riwayat (organisasi & pendidikan) punya garis sendiri
function isiRiwayat() {
  document.querySelectorAll(".riwayat").forEach((daftar) => {
    const q = daftar.getBoundingClientRect();
    const p = (window.innerHeight * 0.72 - q.top) / q.height;
    daftar.querySelector(".riwayat-isi").style.transform =
      "scaleY(" + (kurangiGerak.matches ? 1 : Math.max(0, Math.min(1, p))) + ")";
  });
}
document.addEventListener("scroll", isiRiwayat, { passive: true });
window.addEventListener("resize", isiRiwayat);

/* ---------- 7. Muncul saat di-scroll ---------- */
const pengamat = new IntersectionObserver((daftar) => {
  daftar.forEach((d) => {
    if (!d.isIntersecting) return;
    pengamat.unobserve(d.target);
    if (!kurangiGerak.matches) {
      d.target.animate(
        [{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }],
        { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
    }
  });
}, { threshold: 0.05 });
document.querySelectorAll("[data-muncul]").forEach((el) => pengamat.observe(el));

/* ---------- 8. Garis dekorasi ---------- */
// Jaring: 22 gelombang sinus yang saling bertumpuk di hero
let jaring = "";
for (let j = 0; j < 22; j++) {
  for (let i = 0; i <= 60; i++) {
    const x = i / 60, q = j / 21;
    const y = 330 + 120 * Math.sin(x * 6.2 + q * 1.7) * (0.35 + q * 0.75) + 150 * (q - 0.5) * Math.cos(x * 4.1 - 0.6);
    jaring += (i ? "L" : "M") + (x * 1440).toFixed(0) + " " + y.toFixed(1);
  }
}
$("jaringPath").setAttribute("d", jaring);

// Kurva redam di footer: respons step sistem yang sama, dari bawah menuju setpoint
let redam = "M0 178", y = 0, v = 0;
for (let i = 1; i <= 407; i++) {
  v += (sim.wn * sim.wn * (1 - y) - 2 * sim.zeta * sim.wn * v) * 0.025;
  y += v * 0.025;
  redam += "L" + i * 3 + " " + (178 - 78 * y).toFixed(1);
}
document.querySelectorAll(".kurva-redam").forEach((p) => p.setAttribute("d", redam + "H1440"));


/* ---------- 9. Jendela detail proyek ----------
   Kartu hanya menampilkan foto pertama & judul.
   Saat dipencet: muncul galeri 2 foto (dibuka di foto kedua) + deskripsi. */
const modal = $("modalProyek");
const geser = $("galeriGeser");
const titik = $("galeriTitik");
let fokusSebelum = null;
let jumlahFoto = 0;

function posisiFoto() {
  return geser.clientWidth ? Math.round(geser.scrollLeft / geser.clientWidth) : 0;
}
function ke(index, halus = true) {
  geser.scrollTo({ left: index * geser.clientWidth, behavior: halus ? "smooth" : "auto" });
}
function perbaruiGaleri() {
  const i = posisiFoto();
  titik.querySelectorAll("button").forEach((b, n) => b.setAttribute("aria-current", n === i ? "true" : "false"));
  $("galeriKiri").disabled = i <= 0;
  $("galeriKanan").disabled = i >= jumlahFoto - 1;
}

// Fungsi umum: dipakai kartu proyek & tombol sertifikat
function bukaDetail({ foto, judul, labelHTML = "", labelStyle = "", deskripsi = "", lebar = false, slotKelas = "slot-biru", mulai = 0 }) {
  jumlahFoto = foto.length;
  const kotak = modal.querySelector(".modal-kotak");
  kotak.classList.toggle("lebar", lebar);

  geser.innerHTML = foto.length
    ? foto.map((src, n) => `<img src="${src}" alt="${judul} (${teks("foto")} ${n + 1})">`).join("")
    : `<div class="slot ${slotKelas}"><span>${teks("fotoMenyusul")}</span></div>`;
  titik.innerHTML = foto.length > 1
    ? foto.map((_, n) => `<button type="button" aria-label="${teks("foto")} ${n + 1}"></button>`).join("")
    : "";
  titik.querySelectorAll("button").forEach((b, n) => b.addEventListener("click", () => ke(n)));
  $("galeriKiri").hidden = $("galeriKanan").hidden = foto.length < 2;

  $("modalLabel").innerHTML = labelHTML;
  $("modalLabel").style.cssText = labelStyle;
  $("modalLabel").hidden = !labelHTML;
  $("modalJudul").textContent = judul;
  $("modalDeskripsi").textContent = deskripsi;

  fokusSebelum = document.activeElement;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  ke(Math.min(mulai, Math.max(0, foto.length - 1)), false);
  perbaruiGaleri();
  requestAnimationFrame(() => modal.classList.add("buka"));
  modal.querySelector(".modal-tutup").focus();
}

function bukaProyek(kartu) {
  const foto = kartu.dataset.foto ? kartu.dataset.foto.split(",") : [];
  const label = kartu.querySelector(".label");
  bukaDetail({
    foto,
    judul: kartu.querySelector("h3").textContent,
    labelHTML: label.innerHTML,
    labelStyle: label.style.cssText,
    deskripsi: kartu.querySelector(".proj-deskripsi").textContent,
    slotKelas: kartu.querySelector(".slot").classList[1],
    mulai: 1                                  // langsung tampilkan foto kedua
  });
}

// Tombol "Lihat sertifikat" di bagian Prestasi
document.querySelectorAll(".tombol-sertifikat").forEach((tombol) => {
  tombol.addEventListener("click", () => {
    const en = bahasa === "en";
    bukaDetail({
      foto: [tombol.dataset.foto],
      judul: en ? tombol.dataset.judulEn : tombol.dataset.judul,
      deskripsi: en ? tombol.dataset.ketEn : tombol.dataset.ket,
      lebar: true
    });
  });
});

function tutupProyek() {
  if (modal.hidden) return;
  modal.classList.remove("buka");
  document.body.style.overflow = "";
  setTimeout(() => {
    modal.hidden = true; geser.innerHTML = "";
    modal.querySelector(".modal-kotak").classList.remove("lebar");
  }, kurangiGerak.matches ? 0 : 280);
  if (fokusSebelum) fokusSebelum.focus();
}

document.querySelectorAll(".proj").forEach((kartu) => {
  kartu.addEventListener("click", () => bukaProyek(kartu));
  kartu.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bukaProyek(kartu); }
  });
});
modal.querySelectorAll("[data-tutup]").forEach((el) => el.addEventListener("click", tutupProyek));
$("galeriKiri").addEventListener("click", () => ke(posisiFoto() - 1));
$("galeriKanan").addEventListener("click", () => ke(posisiFoto() + 1));
geser.addEventListener("scroll", perbaruiGaleri, { passive: true });
document.addEventListener("keydown", (e) => {
  if (modal.hidden) return;
  if (e.key === "Escape") tutupProyek();
  if (e.key === "ArrowLeft") ke(posisiFoto() - 1);
  if (e.key === "ArrowRight") ke(posisiFoto() + 1);
});


/* ---------- 10. Latar jalur sirkuit ----------
   Digambar ulang menyesuaikan ukuran halaman.
   Lapisan: jalur tepi (samar) + pulsa sinyal + jaringan tersembunyi yang
   hanya terlihat di sekitar kursor. Semua di belakang konten & tidak bisa diklik. */
const latar = $("latarSirkuit");
const areaUtama = document.querySelector(".utama");

function acak(benih) {               // angka acak yang selalu sama setiap dibuka
  return () => {
    benih |= 0; benih = (benih + 0x6D2B79F5) | 0;
    let t = Math.imul(benih ^ (benih >>> 15), 1 | benih);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gambarSirkuit() {
  const W = areaUtama.clientWidth, H = areaUtama.scrollHeight;
  const r = acak(7);
  const tepi = [], titikTepi = [];
  // jalur dari tepi kanan & kiri, bergantian setiap ±420 px
  for (let y0 = 140, sisi = 1; y0 < H - 160; y0 += 420, sisi = -sisi) {
    const n = 4 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      let x = sisi > 0 ? W : 0, y = y0 + k * 34;
      const a = 90 + k * 22 + r() * 60, b = 30, c = 50 + r() * 90;
      let d = `M${x} ${y}`;
      x -= sisi * a; d += `L${x} ${y}`;
      x -= sisi * b; y += b; d += `L${x} ${y}`;
      x -= sisi * c; d += `L${x} ${y}`;
      tepi.push(d); titikTepi.push([x, y]);
    }
  }
  // jaringan tersembunyi di seluruh halaman (muncul saat disinari kursor)
  const G = 40, jumlah = Math.round((W * H) / 26000), tersembunyi = [], titikSembunyi = [];
  for (let i = 0; i < jumlah; i++) {
    let x = Math.floor(r() * (W / G)) * G, y = Math.floor(r() * (H / G)) * G;
    let d = `M${x} ${y}`, mendatar = r() < 0.6;
    const dx = r() < 0.5 ? -1 : 1, dy = r() < 0.5 ? -1 : 1;
    for (let s = 0, n = 2 + Math.floor(r() * 3); s < n; s++) {
      const L = (2 + Math.floor(r() * 5)) * G;
      if (mendatar) x += dx * L; else y += dy * L;
      d += `L${x} ${y}`;
      x += dx * G; y += dy * G; d += `L${x} ${y}`;
      mendatar = !mendatar;
    }
    tersembunyi.push(d); titikSembunyi.push([x, y]);
  }

  const atur = (svg, isi) => {
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("fill", "none"); svg.setAttribute("stroke-linejoin", "round");
    svg.innerHTML = isi;
  };
  const jalur = (arr) => arr.map((d) => `<path d="${d}"/>`).join("");
  const bulat = (arr, r0) => arr.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r0}"/>`).join("");
  atur($("sirkuitDasar"), `<g stroke-width="1.5">${jalur(tepi)}</g><g stroke-width="1.5">${bulat(titikTepi, 4.5)}</g>`);
  atur($("sirkuitPulsa"), jalur(tepi));
  atur($("sirkuitTersembunyi"), `<g stroke-width="1.4">${jalur(tersembunyi)}${bulat(titikSembunyi, 4)}</g>`);
  atur($("sirkuitTerang"), `<g stroke-width="1.8">${jalur(tepi)}</g>`);
}

let ukuranTerakhir = "";
function cekUkuran() {
  const u = areaUtama.clientWidth + "x" + areaUtama.scrollHeight;
  if (u !== ukuranTerakhir) { ukuranTerakhir = u; gambarSirkuit(); }
}
window.addEventListener("resize", cekUkuran);
window.addEventListener("load", cekUkuran);
new ResizeObserver(cekUkuran).observe(areaUtama);

// Senter mengikuti kursor (diperbarui paling banyak sekali per frame)
let posisi = null, menunggu = false;
areaUtama.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const b = areaUtama.getBoundingClientRect();
  posisi = [e.clientX - b.left, e.clientY - b.top];
  if (!menunggu) {
    menunggu = true;
    requestAnimationFrame(() => {
      menunggu = false;
      latar.style.setProperty("--mx", posisi[0] + "px");
      latar.style.setProperty("--my", posisi[1] + "px");
      latar.classList.add("aktif");
    });
  }
}, { passive: true });
areaUtama.addEventListener("pointerleave", () => latar.classList.remove("aktif"));

/* ---------- 11. Bahasa ID / EN ----------
   Teks Indonesia ada di HTML; terjemahan Inggris ada di atribut data-en.
   Pilihan bahasa diingat untuk kunjungan berikutnya. */


function terapkanBahasa(baru, simpan) {
  bahasa = baru;
  document.documentElement.lang = baru;
  document.title = teks("judul");
  document.querySelectorAll("[data-en]").forEach((el) => {
    if (el.dataset.id === undefined) el.dataset.id = el.textContent;
    el.textContent = baru === "en" ? el.dataset.en : el.dataset.id;
  });
  document.querySelectorAll("[data-en-aria]").forEach((el) => {
    if (el.dataset.idAria === undefined) el.dataset.idAria = el.getAttribute("aria-label");
    el.setAttribute("aria-label", baru === "en" ? el.dataset.enAria : el.dataset.idAria);
  });
  document.querySelectorAll(".pilih-bahasa button").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.lang === baru ? "true" : "false"));
  perbaruiLabelTema();
  gambar();
  if (simpan) { try { localStorage.setItem("bahasa", baru); } catch (e) {} }
}
document.querySelectorAll(".pilih-bahasa button").forEach((b) =>
  b.addEventListener("click", () => terapkanBahasa(b.dataset.lang, true)));

/* ---------- Jalankan ---------- */
$("tahun").textContent = new Date().getFullYear();
terapkanBahasa(bahasa, false);
cekUkuran();
mulai();
