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

/* ---------- 1. Tema ---------- */
function perbaruiLabelTema() {
  const terang = root.classList.contains("terang");
  $("tombolTema").setAttribute("aria-label", terang ? "Ganti ke mode gelap" : "Ganti ke mode terang");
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
  $("teksStatus").textContent = stabil ? "Stabil" : "Mengejar setpoint";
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

/* ---------- Jalankan ---------- */
$("tahun").textContent = new Date().getFullYear();
mulai();
