// ===== 1. Mode gelap / terang =====
const tombolTema = document.getElementById("tombolTema");

// Pasang tema yang terakhir dipilih (kalau ada)
let tema = "light";
try {
  tema = localStorage.getItem("tema") || "light";
} catch (e) {}
document.documentElement.setAttribute("data-theme", tema);
tombolTema.textContent = tema === "dark" ? "☀️" : "🌙";

tombolTema.addEventListener("click", function () {
  tema = tema === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", tema);
  tombolTema.textContent = tema === "dark" ? "☀️" : "🌙";
  try {
    localStorage.setItem("tema", tema); // diingat untuk kunjungan berikutnya
  } catch (e) {}
});

// ===== 2. Menu HP =====
const tombolMenu = document.getElementById("tombolMenu");
const menu = document.getElementById("menu");

tombolMenu.addEventListener("click", function () {
  menu.classList.toggle("terbuka");
});

// Tutup menu setelah salah satu link diklik
menu.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", function () {
    menu.classList.remove("terbuka");
  });
});

// ===== 3. Tahun otomatis di footer =====
document.getElementById("tahun").textContent = new Date().getFullYear();