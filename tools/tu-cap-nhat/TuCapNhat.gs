/**
 * TỰ CẬP NHẬT MÁY CHỦ · 服务器自动更新 — cho app Bảo dưỡng (CMMS) và app Ghi chú & Tài liệu (máy in).
 *
 * Mỗi giờ script này lấy Code.gs mới nhất trên GitHub (nhánh main). Nếu số PHIEN_BAN mới hơn bản đang chạy thì:
 *   1. thay mã trong dự án Apps Script của app (giữ nguyên appsscript.json và các tệp khác),
 *   2. tạo phiên bản mới,
 *   3. chuyển các bản triển khai Ứng dụng web sang phiên bản đó — link /exec giữ nguyên, không phải dán mã, không phải
 *      bấm Quản lý triển khai nữa.
 * Không lưu mật khẩu hay mã bí mật nào: script dùng quyền của chính tài khoản Google đang chạy nó.
 * Script ID của hai app ghi trong Thuộc tính tập lệnh (Script Properties), không nằm trong mã.
 *
 * Cài một lần: xem tools/tu-cap-nhat/HUONG-DAN.md (dán tệp này + appsscript.json, điền 2 Script ID, chạy caiDat).
 */
var NGUON = [
  { khoa: 'CMMS_ID', ten: 'App Bảo dưỡng', dau: 'CREDIBLE CMMS',
    url: 'https://raw.githubusercontent.com/neulaanh11223345-art/B-o-d-ng/main/src/Code.gs' },
  { khoa: 'GHICHU_ID', ten: 'App Ghi chú & Tài liệu', dau: 'GHI CHÚ & TRA CỨU TÀI LIỆU',
    url: 'https://raw.githubusercontent.com/neulaanh11223345-art/ghi-chu-tai-lieu/main/src/Code.gs' }
];
var API = 'https://script.googleapis.com/v1/projects/';

// Chạy MỘT lần sau khi dán mã: tạo lịch tự kiểm tra mỗi giờ rồi cập nhật ngay
function caiDat() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'capNhat') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('capNhat').timeBased().everyHours(1).create();
  Logger.log('Đã cài: mỗi giờ tự kiểm tra bản mới trên GitHub.');
  return capNhat();
}

// Muốn cập nhật ngay (không chờ tới giờ): chọn hàm này → Chạy
function capNhatNgay() { return capNhat(); }

// Xem kết quả lần chạy gần nhất
function xemLanCuoi() {
  var s = PropertiesService.getScriptProperties().getProperty('LAN_CUOI') || 'Chưa chạy lần nào';
  Logger.log(s);
  return s;
}

function capNhat() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return 'Đang có một lần cập nhật khác chạy';
  try {
    var pr = PropertiesService.getScriptProperties(), dong = [], loi = [];
    NGUON.forEach(function (n) {
      var id = String(pr.getProperty(n.khoa) || '').trim();
      if (!id) { dong.push(n.ten + ': chưa điền ' + n.khoa + ' — bỏ qua'); return; }
      try { dong.push(n.ten + ': ' + capNhatMot(id, n)); } catch (e) { loi.push(n.ten + ': LỖI — ' + ((e && e.message) || e)); }
    });
    var kq = dong.concat(loi).join('\n');
    pr.setProperty('LAN_CUOI', new Date().toISOString() + '\n' + kq);
    Logger.log(kq);
    // Báo lỗi ra ngoài: lịch chạy tự động bị lỗi thì Google gửi email cho chủ script
    if (loi.length) throw new Error(loi.join('\n'));
    return kq;
  } finally {
    lock.releaseLock();
  }
}

function capNhatMot(id, n) {
  var r = UrlFetchApp.fetch(n.url + '?t=' + new Date().getTime(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('không tải được mã từ GitHub (HTTP ' + r.getResponseCode() + ')');
  var moi = r.getContentText('UTF-8'), vMoi = phienBan(moi);
  // Chỉ nhận mã đúng của app này, đầy đủ (có doPost) — tải hỏng / nhầm tệp thì không đụng vào máy chủ
  if (!vMoi || moi.indexOf(n.dau) < 0 || moi.indexOf('function doPost(') < 0) throw new Error('mã tải về không đúng dạng — không cập nhật');

  var nd = goi('get', API + id + '/content');
  var files = nd.files || [], f = null;
  files.forEach(function (x) { if (!f && x.type === 'SERVER_JS' && phienBan(x.source)) f = x; });
  if (!f) throw new Error('trong dự án không có tệp mã nào có dòng "var PHIEN_BAN" — kiểm tra lại ' + n.khoa);
  // Nhầm Script ID của app kia → dừng, không ghi đè
  if (String(f.source).indexOf(n.dau) < 0) throw new Error(n.khoa + ' đang trỏ vào dự án không phải ' + n.ten + ' — kiểm tra lại Script ID');
  var vCu = phienBan(f.source);
  if (soSanh(vMoi, vCu) <= 0) return 'đang là bản mới nhất ' + vCu;

  f.source = moi;
  goi('put', API + id + '/content', { files: files.map(function (x) { return { name: x.name, type: x.type, source: x.source }; }) });
  var ver = goi('post', API + id + '/versions', { description: 'v' + vMoi + ' — tự cập nhật từ GitHub' }).versionNumber;
  // Bản triển khai Ứng dụng web có số phiên bản (bỏ qua bản @HEAD để thử)
  var ds = (goi('get', API + id + '/deployments?pageSize=50').deployments || []).filter(function (d) {
    return d.deploymentConfig && d.deploymentConfig.versionNumber &&
      (d.entryPoints || []).some(function (e) { return e.entryPointType === 'WEB_APP'; });
  });
  ds.forEach(function (d) {
    goi('put', API + id + '/deployments/' + d.deploymentId, { deploymentConfig: {
      scriptId: id, versionNumber: ver, manifestFileName: d.deploymentConfig.manifestFileName || 'appsscript',
      description: 'v' + vMoi + ' (tự cập nhật)' } });
  });
  if (!ds.length) return vCu + ' → ' + vMoi + ' (đã thay mã và tạo phiên bản ' + ver + ', nhưng chưa có bản triển khai Ứng dụng web nào để chuyển)';
  return vCu + ' → ' + vMoi + ' (phiên bản ' + ver + ', ' + ds.length + ' bản triển khai web)';
}

function goi(cach, url, body) {
  var o = { method: cach, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(url, o), c = r.getResponseCode(), t = r.getContentText();
  if (c >= 200 && c < 300) return t ? JSON.parse(t) : {};
  var m = t;
  try { m = JSON.parse(t).error.message; } catch (e) { /* giữ nguyên chữ */ }
  if (/has not been used|is disabled|SERVICE_DISABLED/i.test(m)) m = 'dự án Google Cloud gắn với script này chưa bật Apps Script API (bước 1 trong hướng dẫn). ' + m;
  else if (/User has not enabled the Apps Script API/i.test(m)) m = 'chưa bật Apps Script API ở script.google.com/home/usersettings. ' + m;
  throw new Error('Apps Script API ' + c + ': ' + String(m).slice(0, 400));
}

function phienBan(src) {
  var m = /var\s+PHIEN_BAN\s*=\s*['"](\d+(?:\.\d+)*)['"]/.exec(String(src || ''));
  return m ? m[1] : '';
}

function soSanh(a, b) {
  var x = String(a).split('.'), y = String(b).split('.');
  for (var i = 0; i < Math.max(x.length, y.length); i++) {
    var d = (+x[i] || 0) - (+y[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}
