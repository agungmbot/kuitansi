(function () {
  "use strict";

  const C = window.KUITANSI_CONFIG;
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];
  const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const HARI_PENDEK = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const MAKS_MALAM = 90;
  const KEY_NOMOR = "kuitansi.nomorTerakhir";

  const $ = (id) => document.getElementById(id);

  // ---------- Utilitas ----------
  const pad = (n) => String(n).padStart(2, "0");
  function parseTgl(s) {
    if (!s) return null;
    const [y, m, d] = s.split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }
  const isoTgl = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const tglPanjang = (d) => d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear();
  const tglDenganHari = (d) => HARI[d.getDay()] + ", " + tglPanjang(d);
  const tambahHari = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  function rupiah(n) {
    const neg = n < 0;
    const s = "Rp" + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return neg ? "-" + s : s;
  }
  function angka(str) {
    const digits = String(str || "").replace(/\D/g, "");
    return digits ? Number(digits) : null;
  }
  function formatRibuan(str) {
    const n = angka(str);
    return n === null ? "" : n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  // 088801124055 -> 0888-0112-4055 ; 08157114356 -> 0815-711-4356 ; +62... -> 0...
  function formatPonsel(str) {
    let d = String(str || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.startsWith("62")) d = "0" + d.slice(2);
    else if (d.startsWith("8")) d = "0" + d;
    if (d.length <= 4) return d;
    const head = d.slice(0, 4);
    const rest = d.slice(4);
    if (rest.length <= 4) return head + "-" + rest;
    const half = Math.floor(rest.length / 2);
    return head + "-" + rest.slice(0, half) + "-" + rest.slice(half);
  }

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* abaikan */ } }

  // ---------- State ----------
  let jenisDiskon = "rp";
  const pilihanManual = {}; // iso -> "weekday" | "weekend" | "khusus"

  // ---------- Harga default (dicentang "Default", disimpan per perangkat) ----------
  const KEY_HARGA = "kuitansi.hargaDefault";
  const TARIF = [
    { kunci: "weekday", input: "hargaWeekday", cek: "defWeekday", standar: () => C.hargaWeekday },
    { kunci: "weekend", input: "hargaWeekend", cek: "defWeekend", standar: () => C.hargaWeekend },
    { kunci: "khusus", input: "hargaKhusus", cek: "defKhusus", standar: () => C.hargaKhusus || C.hargaWeekend },
  ];
  function bacaDefault() {
    try { return JSON.parse(lsGet(KEY_HARGA)) || {}; } catch (e) { return {}; }
  }
  function simpanDefault(obj) {
    if (Object.keys(obj).length) lsSet(KEY_HARGA, JSON.stringify(obj));
    else { try { localStorage.removeItem(KEY_HARGA); } catch (e) { /* abaikan */ } }
  }
  const hargaAwal = (t) => bacaDefault()[t.kunci] || t.standar();
  function isiHargaAwal() {
    const def = bacaDefault();
    TARIF.forEach((t) => {
      $(t.input).value = formatRibuan(def[t.kunci] || t.standar());
      $(t.cek).checked = !!def[t.kunci];
    });
  }
  // Saat dicentang (atau harganya diubah ketika tercentang) harga itu disimpan sebagai default
  function perbaruiDefault(t) {
    const def = bacaDefault();
    const n = angka($(t.input).value);
    if ($(t.cek).checked) { if (n) def[t.kunci] = n; else if (!def[t.kunci]) def[t.kunci] = t.standar(); }
    else delete def[t.kunci];
    simpanDefault(def);
  }

  // ---------- Malam menginap ----------
  const tarifReguler = (d) => (C.hariWeekend.includes(d.getDay()) ? "weekend" : "weekday");
  function daftarMalam() {
    const ci = parseTgl($("checkin").value);
    const co = parseTgl($("checkout").value);
    if (!ci || !co || co <= ci) return [];
    const hasil = [];
    for (let d = ci, i = 0; d < co && i < MAKS_MALAM; d = tambahHari(d, 1), i++) {
      const iso = isoTgl(d);
      const namaLibur = C.hariLibur && C.hariLibur[iso];
      const reguler = tarifReguler(d);
      const tarif = pilihanManual[iso] || (namaLibur ? "khusus" : reguler);
      hasil.push({
        tgl: d, iso, tarif, reguler,
        libur: tarif === "khusus",
        namaLibur: tarif === "khusus" ? (namaLibur || "Hari khusus") : "",
      });
    }
    return hasil;
  }

  function renderMalam(malam) {
    const box = $("nightsBox");
    const wrap = $("nights");
    box.hidden = malam.length === 0;
    wrap.innerHTML = "";
    malam.forEach((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "night " + (m.libur ? "libur" : m.tarif);
      const ket = m.libur ? m.namaLibur : (m.tarif === "weekend" ? "Weekend" : "Weekday");
      b.innerHTML = "<strong>" + HARI_PENDEK[m.tgl.getDay()] + " " + m.tgl.getDate() + " " +
        BULAN_PENDEK[m.tgl.getMonth()] + "</strong><small></small>";
      b.querySelector("small").textContent = ket;
      b.title = m.libur ? "Klik untuk kembali ke tarif " + m.reguler : "Klik untuk jadikan hari khusus";
      b.addEventListener("click", () => {
        pilihanManual[m.iso] = m.tarif === "khusus" ? m.reguler : "khusus";
        update();
      });
      wrap.appendChild(b);
    });
  }

  // ---------- Item tambahan ----------
  function tambahItem(desc, harga) {
    const row = document.createElement("div");
    row.className = "item-row";
    row.innerHTML =
      '<input type="text" class="item-desc" placeholder="Nama item, misal: Sewa genset">' +
      '<input type="text" class="item-harga money" inputmode="numeric" placeholder="Harga">' +
      '<button type="button" class="btn-icon" title="Hapus item" aria-label="Hapus item">×</button>';
    row.querySelector(".item-desc").value = desc || "";
    row.querySelector(".item-harga").value = harga ? formatRibuan(harga) : "";
    row.querySelector(".btn-icon").addEventListener("click", () => { row.remove(); update(); });
    $("items").appendChild(row);
    return row;
  }

  function daftarItem() {
    return Array.from(document.querySelectorAll(".item-row"))
      .map((r) => ({
        desc: r.querySelector(".item-desc").value.trim(),
        harga: angka(r.querySelector(".item-harga").value),
      }))
      .filter((it) => it.desc || it.harga);
  }

  // ---------- Hitung ----------
  function hitung() {
    const tglTerbit = parseTgl($("tglTerbit").value);
    const nomorAngka = angka($("nomor").value);
    const nomor = nomorAngka && tglTerbit
      ? pad(nomorAngka) + "/" + C.kodeNomor + "/" + pad(tglTerbit.getMonth() + 1) + "/" + tglTerbit.getFullYear()
      : "";

    const harga = {};
    TARIF.forEach((t) => { harga[t.kunci] = angka($(t.input).value) || hargaAwal(t); });

    const malam = daftarMalam();
    const jumlah = (jenis) => malam.filter((m) => m.tarif === jenis).length;

    // Rincian tarif kamar (weekday, weekend, hari khusus) — digabung dalam satu baris "Biaya sewa akomodasi"
    const tarifKamar = [];
    [["weekday", "weekday"], ["weekend", "weekend"], ["khusus", "hari khusus"]].forEach(([jenis, nama]) => {
      const n = jumlah(jenis);
      if (n) tarifKamar.push({ ket: n + " malam " + nama, satuan: harga[jenis], total: n * harga[jenis] });
    });

    const baris = [];
    if (tarifKamar.length) {
      baris.push({
        desc: "Biaya sewa akomodasi",
        qty: tarifKamar.map((t) => t.ket + "\n@" + rupiah(t.satuan)).join("\n"),
        total: tarifKamar.reduce((s, t) => s + t.total, 0),
      });
    }

    const items = daftarItem();
    items.forEach((it) => baris.push({ desc: it.desc || "Item tambahan", qty: "1", total: it.harga || 0 }));

    const subtotal = baris.reduce((s, b) => s + b.total, 0);

    let diskon = 0, labelDiskon = "";
    const nilaiDiskon = jenisDiskon === "pct"
      ? parseFloat(String($("diskon").value).replace(",", ".")) || 0
      : angka($("diskon").value) || 0;
    if (nilaiDiskon > 0) {
      if (jenisDiskon === "pct") {
        const pct = Math.min(nilaiDiskon, 100);
        diskon = Math.round(subtotal * pct / 100);
        labelDiskon = "Diskon (" + String(pct).replace(".", ",") + "%)";
      } else {
        diskon = Math.min(nilaiDiskon, subtotal);
        labelDiskon = "Diskon";
      }
    }

    return {
      nomor, nomorAngka, tglTerbit,
      nama: $("nama").value.trim().replace(/\s+/g, " "),
      ponsel: formatPonsel($("ponsel").value),
      checkin: parseTgl($("checkin").value),
      checkout: parseTgl($("checkout").value),
      malam, tarifKamar, baris, items, subtotal, diskon, labelDiskon,
      total: subtotal - diskon,
    };
  }

  function validasi(d) {
    const err = [];
    const tandai = (id, salah) => $(id).classList.toggle("invalid", salah);
    tandai("nomor", !d.nomorAngka); if (!d.nomorAngka) err.push("Nomor kuitansi belum diisi.");
    tandai("tglTerbit", !d.tglTerbit); if (!d.tglTerbit) err.push("Tanggal terbit belum diisi.");
    tandai("nama", !d.nama); if (!d.nama) err.push("Nama tamu belum diisi.");
    const ponselOk = d.ponsel.replace(/\D/g, "").length >= 9;
    tandai("ponsel", !ponselOk); if (!ponselOk) err.push("Nomor ponsel tamu belum lengkap.");
    tandai("checkin", !d.checkin); if (!d.checkin) err.push("Tanggal check-in belum diisi.");
    const coSalah = !d.checkout || (d.checkin && d.checkout <= d.checkin);
    tandai("checkout", coSalah);
    if (!d.checkout) err.push("Tanggal check-out belum diisi.");
    else if (d.checkin && d.checkout <= d.checkin) err.push("Check-out harus setelah check-in.");
    if (d.malam.length >= MAKS_MALAM) err.push("Maksimal " + MAKS_MALAM + " malam per kuitansi.");
    d.items.forEach((it) => {
      if (!it.desc) err.push("Ada item tambahan tanpa nama.");
      if (!it.harga) err.push("Item \"" + (it.desc || "tanpa nama") + "\" belum ada harganya.");
    });
    return err;
  }

  // ---------- Tampilan ringkasan ----------
  let sudahCobaSimpan = false;

  function update() {
    const d = hitung();
    $("nomorLengkap").textContent = d.nomor || "–";
    $("ponselFormat").textContent = d.ponsel || "–";
    renderMalam(d.malam);

    const ci = $("checkin").value;
    if (ci) $("checkout").min = isoTgl(tambahHari(parseTgl(ci), 1));

    $("sumNo").textContent = (d.nomor ? "No. " + d.nomor : "Nomor belum diisi") +
      (d.malam.length ? " · " + d.malam.length + " malam" : "");

    const rows = $("sumRows");
    rows.innerHTML = "";
    const tambahBaris = (kiri, kanan, cls) => {
      const r = document.createElement("div");
      r.className = "sum-row" + (cls ? " " + cls : "");
      const a = document.createElement("span"); a.textContent = kiri;
      const b = document.createElement("span"); b.textContent = kanan;
      r.append(a, b); rows.appendChild(r);
    };
    if (!d.baris.length) {
      rows.innerHTML = '<div class="empty">Isi tanggal check-in dan check-out untuk menghitung biaya.</div>';
    } else {
      d.tarifKamar.forEach((t) => tambahBaris(t.ket + " × " + rupiah(t.satuan), rupiah(t.total)));
      d.items.forEach((it) => tambahBaris(it.desc || "Item tambahan", rupiah(it.harga || 0)));
      if (d.diskon) {
        tambahBaris("Subtotal", rupiah(d.subtotal));
        tambahBaris(d.labelDiskon, "-" + rupiah(d.diskon), "disc");
      }
    }
    $("sumTotal").textContent = rupiah(d.total);
    $("mbTotal").textContent = rupiah(d.total);

    const err = sudahCobaSimpan ? validasi(d) : [];
    $("mbInfo").textContent = err.length
      ? err.length + " isian belum lengkap"
      : "Total" + (d.malam.length ? " · " + d.malam.length + " malam" : "");
    $("mbInfo").style.color = err.length ? "#ffb4a8" : "";
    $("errors").innerHTML = "";
    err.forEach((e) => { const li = document.createElement("li"); li.textContent = e; $("errors").appendChild(li); });
    if (!sudahCobaSimpan) document.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
    return d;
  }

  // ---------- PDF ----------
  const WARNA = {
    judul: [52, 73, 94],
    teks: [40, 44, 48],
    abu: [245, 246, 247],
    garis: [226, 229, 232],
    link: [26, 115, 232],
  };

  function buatPdf(d) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const L = 14, R = 196, W = R - L, BAWAH = 280;
    let y = 24;

    const font = (gaya, size, warna) => {
      doc.setFont("helvetica", gaya);
      doc.setFontSize(size);
      doc.setTextColor.apply(doc, warna || WARNA.teks);
    };
    const pastikanRuang = (h) => { if (y + h > BAWAH) { doc.addPage(); y = 20; } };

    // Kepala: logo + judul
    doc.addImage(window.LOGO_DATA_URL, "JPEG", L, y, 27, 27);
    font("bold", 24, WARNA.judul);
    doc.text("KUITANSI", L + 29, y + 26.2);
    y += 38;

    const heading = (teks) => {
      pastikanRuang(16);
      font("bold", 13, WARNA.judul);
      doc.text(teks, L, y);
      y += 6;
    };
    const butir = (label, nilai, opsi) => {
      pastikanRuang(6);
      doc.setFillColor(30, 30, 30);
      doc.circle(L + 5, y - 1.2, 0.75, "F");
      font("bold", 10.5);
      const x = L + 9;
      doc.text(label, x, y);
      const lebarLabel = doc.getTextWidth(label) + 1.6;
      font("normal", 10.5);
      doc.text(nilai, x + lebarLabel, y);
      if (opsi && opsi.link) {
        // Tautan (mis. "peta lokasi") ditulis setelah teks nilai
        const xLink = x + lebarLabel + (nilai ? doc.getTextWidth(nilai) + 2.5 : 0);
        font("normal", 10.5, WARNA.link);
        doc.textWithLink(opsi.link.teks, xLink, y, { url: opsi.link.url });
        doc.setDrawColor.apply(doc, WARNA.link);
        doc.setLineWidth(0.2);
        doc.line(xLink, y + 0.7, xLink + doc.getTextWidth(opsi.link.teks), y + 0.7);
      }
      y += 5;
    };

    // Tabel generik
    const tabel = (kolom, baris) => {
      const padX = 4, tinggiBaris = 4.8;
      const xKolom = [];
      kolom.reduce((x, k) => { xKolom.push(x); return x + k.w; }, L);
      const teksSel = (teks, i, yBaseline, gaya, warna) => {
        font(gaya, 10.5, warna);
        const k = kolom[i];
        const baris2 = doc.splitTextToSize(String(teks), k.w - padX * 2);
        baris2.forEach((t, j) => {
          const yy = yBaseline + j * tinggiBaris;
          if (k.align === "right") doc.text(t, xKolom[i] + k.w - padX, yy, { align: "right" });
          else doc.text(t, xKolom[i] + padX, yy);
        });
        return baris2.length;
      };
      // header
      pastikanRuang(12);
      doc.setFillColor.apply(doc, WARNA.abu);
      doc.rect(L, y, W, 10, "F");
      kolom.forEach((k, i) => teksSel(k.judul, i, y + 6.4, "bold", WARNA.judul));
      doc.setDrawColor.apply(doc, WARNA.garis);
      doc.setLineWidth(0.3);
      doc.line(L, y, R, y);
      doc.line(L, y + 10, R, y + 10);
      y += 10;
      // isi
      baris.forEach((sel) => {
        // hitung tinggi baris
        let maks = 1;
        sel.forEach((s, i) => {
          font(s.bold ? "bold" : "normal", 10.5);
          maks = Math.max(maks, doc.splitTextToSize(String(s.teks), kolom[i].w - padX * 2).length);
        });
        const h = Math.max(10.5, maks * tinggiBaris + 6);
        pastikanRuang(h);
        const yTeks = y + (h - (maks - 1) * tinggiBaris) / 2 + 1.3;
        sel.forEach((s, i) => {
          const n = doc.splitTextToSize(String(s.teks), kolom[i].w - padX * 2).length;
          const geser = kolom[i].align === "right" ? ((maks - n) * tinggiBaris) / 2 : 0;
          teksSel(s.teks, i, yTeks + geser, s.bold ? "bold" : "normal");
        });
        y += h;
        doc.setDrawColor.apply(doc, WARNA.garis);
        doc.line(L, y, R, y);
      });
    };

    // Informasi Dokumen
    heading("Informasi Dokumen");
    butir("Nomor:", d.nomor);
    butir("Tanggal Terbit:", tglPanjang(d.tglTerbit));
    y += 4;

    // Pihak Terkait
    heading("Pihak Terkait");
    const k3 = [{ judul: "Peran", w: W / 3 }, { judul: "Nama Lengkap", w: W / 3 }, { judul: "Informasi Kontak", w: W / 3 }];
    tabel(k3, [
      [{ teks: "Tuan Rumah (Host)", bold: true }, { teks: C.tuanRumah.nama }, { teks: C.tuanRumah.ponsel }],
      [{ teks: "Tamu (Guest)", bold: true }, { teks: d.nama }, { teks: d.ponsel }],
    ]);
    y += 8;

    // Detail Reservasi
    heading("Detail Reservasi");
    butir("Nama Properti:", C.properti.nama);
    butir("Lokasi Properti:", C.properti.alamat || "", {
      link: { teks: C.properti.teksLink, url: C.properti.linkMaps },
    });
    butir("Tanggal Check-in:", tglDenganHari(d.checkin));
    butir("Tanggal Check-out:", tglDenganHari(d.checkout));
    butir("Total Durasi:", d.malam.length + " malam");
    const libur = d.malam.filter((m) => m.libur);
    if (libur.length) {
      butir("Hari Khusus:", libur.map((m) =>
        HARI[m.tgl.getDay()] + " " + m.tgl.getDate() + " " + BULAN[m.tgl.getMonth()] +
        (m.namaLibur && m.namaLibur !== "Hari khusus" ? " (" + m.namaLibur + ")" : "")).join(", "));
    }
    y += 4;

    // Rincian Biaya
    heading("Rincian Biaya");
    const kB = [
      { judul: "Deskripsi Item", w: W / 3 },
      { judul: "Kuantitas", w: W / 3 },
      { judul: "Total", w: W / 3, align: "right" },
    ];
    tabel(kB, d.baris.map((b) => [
      { teks: b.desc },
      { teks: b.qty },
      { teks: rupiah(b.total) },
    ]));

    // Subtotal & diskon
    y += 4;
    const barisRingkas = (label, nilai, gaya) => {
      pastikanRuang(9);
      font(gaya || "normal", 10.5);
      doc.text(label, L + W / 3 + 4, y + 5.5);
      doc.text(nilai, R - 4, y + 5.5, { align: "right" });
      y += 8;
    };
    if (d.diskon) {
      barisRingkas("Subtotal", rupiah(d.subtotal));
      barisRingkas(d.labelDiskon, "-" + rupiah(d.diskon));
      y += 2;
    } else {
      y += 6;
    }

    // Jumlah total
    pastikanRuang(14);
    doc.setFillColor.apply(doc, WARNA.abu);
    doc.rect(L, y, W, 11, "F");
    doc.setDrawColor.apply(doc, WARNA.garis);
    doc.line(L, y + 11, R, y + 11);
    font("bold", 11, WARNA.judul);
    doc.text("JUMLAH TOTAL PEMBAYARAN", L + 4, y + 7.2);
    doc.text(rupiah(d.total), R - 4, y + 7.2, { align: "right" });
    y += 11;

    // Tanda tangan
    y += 20;
    pastikanRuang(14);
    font("bold", 10.5);
    doc.text("Hormat Saya,", L, y);
    font("normal", 10.5);
    doc.text(C.tuanRumah.nama, L, y + 5);

    doc.setProperties({ title: "Kuitansi " + d.nomor + " - " + d.nama, author: C.tuanRumah.nama });
    return doc;
  }

  function namaFile(d) {
    const depan = (d.nama.split(" ")[0] || "tamu").replace(/[\\/:*?"<>|]/g, "");
    return "kuitansi - " + depan + ".pdf";
  }

  function siapkan() {
    sudahCobaSimpan = true;
    const d = update();
    const err = validasi(d);
    if (err.length) {
      $("toast").textContent = "";
      const pertama = document.querySelector(".invalid");
      if (pertama) pertama.focus();
      return null;
    }
    if (!window.jspdf) {
      alert("Pustaka PDF belum termuat. Pastikan ada koneksi internet, lalu muat ulang halaman.");
      return null;
    }
    return d;
  }

  // ---------- Event ----------
  function init() {
    const hariIni = new Date();
    $("tglTerbit").value = isoTgl(hariIni);
    isiHargaAwal();
    TARIF.forEach((t) => {
      $(t.cek).addEventListener("change", () => perbaruiDefault(t));
      $(t.input).addEventListener("input", () => { if ($(t.cek).checked) perbaruiDefault(t); });
    });

    const terakhir = Number(lsGet(KEY_NOMOR));
    if (terakhir) {
      $("nomor").value = terakhir + 1;
      $("nomorTerakhir").textContent = " (terakhir dibuat: " + pad(terakhir) + ")";
    }

    document.addEventListener("input", (e) => {
      if (e.target.classList.contains("money")) e.target.value = formatRibuan(e.target.value);
      if (e.target.id === "diskon" && jenisDiskon === "rp") e.target.value = formatRibuan(e.target.value);
      update();
    });
    document.addEventListener("change", update);

    $("checkin").addEventListener("change", () => {
      const ci = parseTgl($("checkin").value);
      const co = parseTgl($("checkout").value);
      if (ci && (!co || co <= ci)) $("checkout").value = isoTgl(tambahHari(ci, 1));
      update();
    });

    $("addItem").addEventListener("click", () => { tambahItem().querySelector(".item-desc").focus(); update(); });

    document.querySelectorAll(".seg button").forEach((b) => b.addEventListener("click", () => {
      jenisDiskon = b.dataset.type;
      document.querySelectorAll(".seg button").forEach((x) => x.classList.toggle("on", x === b));
      $("diskon").value = "";
      $("diskon").placeholder = jenisDiskon === "pct" ? "contoh: 10" : "kosongkan bila tidak ada";
      $("diskon").inputMode = jenisDiskon === "pct" ? "decimal" : "numeric";
      update();
    }));

    $("btnSimpan").addEventListener("click", () => {
      const d = siapkan();
      if (!d) return;
      const doc = buatPdf(d);
      doc.save(namaFile(d));
      lsSet(KEY_NOMOR, String(d.nomorAngka));
      $("nomorTerakhir").textContent = " (terakhir dibuat: " + pad(d.nomorAngka) + ")";
      $("toast").textContent = "✓ Tersimpan: " + namaFile(d);
      $("mbInfo").textContent = "✓ Tersimpan";
    });

    $("btnSimpanMobile").addEventListener("click", () => $("btnSimpan").click());

    $("btnPreview").addEventListener("click", () => {
      const d = siapkan();
      if (!d) return;
      const url = buatPdf(d).output("bloburl");
      window.open(url, "_blank");
    });

    $("btnReset").addEventListener("click", () => {
      if (!confirm("Kosongkan semua isian form?")) return;
      ["nama", "ponsel", "checkin", "checkout", "diskon"].forEach((id) => { $(id).value = ""; });
      isiHargaAwal();
      $("items").innerHTML = "";
      Object.keys(pilihanManual).forEach((k) => delete pilihanManual[k]);
      const t = Number(lsGet(KEY_NOMOR));
      $("nomor").value = t ? t + 1 : "";
      $("tglTerbit").value = isoTgl(new Date());
      sudahCobaSimpan = false;
      $("toast").textContent = "";
      update();
    });

    update();
  }

  // Untuk pengujian dari konsol
  window.__kuitansi = { hitung, buatPdf, formatPonsel, namaFile };

  init();
})();
