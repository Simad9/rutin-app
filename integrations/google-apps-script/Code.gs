/**
 * Rutin <-> Google Sheets "Kalkulator Tabungan" + backup Google Drive.
 *
 * Dipanggil HANYA oleh Supabase Edge Function (sync-sheet, weekly-backup),
 * bukan dari browser. Setiap permintaan wajib membawa token yang sama dengan
 * Script Property RUTIN_TOKEN.
 *
 * Pasang:
 * 1. Buka spreadsheet Kalkulator Tabungan > Extensions > Apps Script.
 * 2. Tempel file ini sebagai Code.gs, simpan.
 * 3. Project Settings > Script Properties > tambah:
 *      RUTIN_TOKEN       = token acak panjang (sama dengan secret APPS_SCRIPT_TOKEN di Supabase)
 *      BACKUP_FOLDER_ID  = (opsional) id folder Drive. Kalau kosong, folder
 *                          "Rutin Backup" dicari/dibuat di My Drive.
 * 4. Deploy > New deployment > Web app.
 *      Execute as: Me.  Who has access: Anyone.
 *    Salin URL /exec, simpan sebagai secret APPS_SCRIPT_URL di Supabase.
 *    "Anyone" aman karena tanpa token yang benar, semua permintaan ditolak.
 * 5. Setiap mengubah kode ini: Deploy > Manage deployments > Edit > Version: New version.
 *    (URL tetap sama.)
 *
 * Tata letak tab "Data App" (dan "Arsip YYYY-MM"). Sel TETAP, aman dirujuk rumus:
 *   A1:E1  tanggal | kategori | pos | nominal | teks_asli   (baris item mulai A2)
 *   G1:H1  ringkasan | nilai                                (G2:H25, urutan di bawah)
 *   J1:K1  hari | makan                                     (J2:K32 = tanggal 1-31)
 *
 *   H2 bulan           H8  terpakai_50     H14 terpakai_10
 *   H3 budget          H9  sisa_50         H15 sisa_10
 *   H4 persen_50       H10 alokasi_40      H16 tidak_dihitung
 *   H5 persen_40       H11 terpakai_40     H17 total_terpakai
 *   H6 persen_10       H12 sisa_40         H18 sisa
 *   H7 alokasi_50      H13 alokasi_10      H19 diperbarui
 *
 *   Baris tambahan (v1.9), di bawah H19:
 *   H20 estimasi_pengeluaran          H23 uang_aman
 *   H21 sisa_budget_setelah_estimasi  H24 setelah_uang_aman
 *   H22 total_bank                    H25 sisa_bank_setelah_estimasi
 *
 *   Item bertanda Overload ikut pos 40 (kolom pos = "40").
 *
 * Contoh rumus di sheet Tabungan:
 *   total makan bulan ini : =SUMIFS('Data App'!D:D, 'Data App'!B:B, "makan")
 *   sisa pos 40%          : ='Data App'!H12
 *   makan tanggal 5       : ='Data App'!K6
 */

/**
 * Jalankan SEKALI dari editor (pilih "setupAuth" lalu Run) untuk memberi izin
 * Sheets + Drive. Tanpa ini, backup gagal: "You do not have permission to call DriveApp".
 */
function setupAuth() {
  SpreadsheetApp.getActiveSpreadsheet().getName();
  Logger.log('Folder backup: ' + backupFolder_().getName());
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var expected = PropertiesService.getScriptProperties().getProperty('RUTIN_TOKEN');
    if (!expected || req.token !== expected) return reply_({ ok: false, error: 'unauthorized' });

    if (req.action === 'write_month') return reply_(writeMonth_(req));
    if (req.action === 'backup') return reply_(backup_(req));
    if (req.action === 'ping') return reply_({ ok: true });
    return reply_({ ok: false, error: 'unknown action' });
  } catch (err) {
    // Jangan kembalikan isi data, cukup pesan error.
    return reply_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/** Tulis satu bulan ke tab tujuan. Isi lama dihapus dulu, jadi aman dipanggil ulang. */
function writeMonth_(req) {
  if (!/^(Data App|Arsip \d{4}-\d{2})$/.test(req.sheet)) {
    return { ok: false, error: 'nama tab tidak valid' };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(req.sheet) || ss.insertSheet(req.sheet);
    sh.clearContents();

    var header = [['tanggal', 'kategori', 'pos', 'nominal', 'teks_asli']];
    sh.getRange(1, 1, 1, 5).setValues(header);
    if (req.rows.length > 0) {
      // Kolom tanggal ditulis sebagai teks supaya tidak diubah format lokal.
      sh.getRange(2, 1, req.rows.length, 1).setNumberFormat('@');
      sh.getRange(2, 1, req.rows.length, 5).setValues(req.rows);
    }

    sh.getRange(1, 7, 1, 2).setValues([['ringkasan', 'nilai']]);
    sh.getRange(2, 8, req.summary.length, 1).setNumberFormat('@');
    sh.getRange(2, 7, req.summary.length, 2).setValues(req.summary);
    // Angka tetap angka (kecuali bulan dan waktu diperbarui).
    for (var i = 0; i < req.summary.length; i++) {
      if (typeof req.summary[i][1] === 'number') {
        sh.getRange(2 + i, 8).setNumberFormat('#,##0.##').setValue(req.summary[i][1]);
      }
    }

    sh.getRange(1, 10, 1, 2).setValues([['hari', 'makan']]);
    var meals = [];
    for (var d = 0; d < 31; d++) meals.push([d + 1, req.meals[d] || 0]);
    sh.getRange(2, 10, 31, 2).setValues(meals);

    arrangeRutinSheets_(ss);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Tab milik Rutin selalu di paling kanan (setelah tab lain seperti "Investasi"):
 * "Data App" dulu, lalu "Arsip YYYY-MM" dari yang terbaru. Hanya dipindah kalau
 * posisinya belum benar. Tab lain tidak disentuh.
 */
function arrangeRutinSheets_(ss) {
  var isRutin = function (name) {
    return name === 'Data App' || /^Arsip \d{4}-\d{2}$/.test(name);
  };
  var rutin = ss.getSheets().filter(function (sh) {
    return isRutin(sh.getName());
  });
  rutin.sort(function (a, b) {
    if (a.getName() === 'Data App') return -1;
    if (b.getName() === 'Data App') return 1;
    return a.getName() < b.getName() ? 1 : -1;
  });
  var total = ss.getNumSheets();
  var first = total - rutin.length + 1;
  var ok = rutin.every(function (sh, i) {
    return sh.getIndex() === first + i;
  });
  if (ok) return;
  // Pindahkan satu per satu ke posisi terakhir, sesuai urutan: hasil akhirnya urut di kanan.
  var active = ss.getActiveSheet();
  for (var i = 0; i < rutin.length; i++) {
    ss.setActiveSheet(rutin[i]);
    ss.moveActiveSheet(total);
  }
  if (active) ss.setActiveSheet(active);
}

/** Simpan file backup JSON ke Drive, lalu sisakan `keep` file terbaru. */
function backup_(req) {
  if (!/^rutin-backup-\d{4}-\d{2}-\d{2}\.json$/.test(req.filename)) {
    return { ok: false, error: 'nama file tidak valid' };
  }
  var folder = backupFolder_();

  // File dengan nama sama (dipanggil ulang di hari yang sama) diganti.
  var same = folder.getFilesByName(req.filename);
  while (same.hasNext()) same.next().setTrashed(true);
  folder.createFile(req.filename, req.content, 'application/json');

  var keep = req.keep || 8;
  var files = [];
  var it = folder.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (/^rutin-backup-/.test(f.getName())) files.push(f);
  }
  files.sort(function (a, b) {
    return b.getName() < a.getName() ? -1 : 1;
  });
  for (var i = keep; i < files.length; i++) files[i].setTrashed(true);
  return { ok: true, kept: Math.min(files.length, keep) };
}

function backupFolder_() {
  var id = PropertiesService.getScriptProperties().getProperty('BACKUP_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var found = DriveApp.getFoldersByName('Rutin Backup');
  return found.hasNext() ? found.next() : DriveApp.createFolder('Rutin Backup');
}
