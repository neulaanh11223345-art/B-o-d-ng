// Kiểm thử script Tự cập nhật máy chủ (tools/tu-cap-nhat/TuCapNhat.gs) với GitHub + Apps Script API giả lập
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../tools/tu-cap-nhat/TuCapNhat.gs', import.meta.url), 'utf8');
const RAW_CMMS = 'https://raw.githubusercontent.com/neulaanh11223345-art/B-o-d-ng/main/src/Code.gs';
const RAW_GC = 'https://raw.githubusercontent.com/neulaanh11223345-art/ghi-chu-tai-lieu/main/src/Code.gs';
const API = 'https://script.googleapis.com/v1/projects/';
const maCMMS = (v) => `/**\n * CREDIBLE CMMS — máy chủ TEST\n */\nvar PHIEN_BAN = '${v}';\nfunction doPost(e) {}\n`;
const maGC = (v) => `/**\n * GHI CHÚ & TRA CỨU TÀI LIỆU — máy chủ TEST\n */\nvar PHIEN_BAN = '${v}';\nfunction doPost(e) {}\n`;
const MANIFEST = '{"timeZone":"Asia/Ho_Chi_Minh","webapp":{"executeAs":"USER_DEPLOYING","access":"ANYONE_ANONYMOUS"}}';

// projects: { scriptId: { files, versions, deployments } } ; github: { url: [code, text] }
function chay(fn, { props, github, projects }) {
  const goi = [], trig = [], store = Object.assign({}, props);
  const res = (code, obj) => ({ getResponseCode: () => code, getContentText: () => (typeof obj === 'string' ? obj : JSON.stringify(obj)) });
  const UrlFetchApp = {
    fetch(url, o) {
      o = o || {};
      const m = (o.method || 'get').toUpperCase(), body = o.payload ? JSON.parse(o.payload) : null;
      goi.push([m, url.replace(/\?t=\d+$/, ''), body]);
      const g = Object.keys(github).find((u) => url.indexOf(u + '?t=') === 0);
      if (g) return res(github[g][0], github[g][1]);
      assert.equal(o.headers.Authorization, 'Bearer TOKEN-GIA', 'gọi API bằng quyền của script');
      const p = /projects\/([^/]+)\/(content|versions|deployments)(?:\/([^?]+))?/.exec(url);
      const pr = projects[p[1]];
      if (!pr) return res(404, { error: { message: 'Requested entity was not found.' } });
      if (pr.loi) return res(403, { error: { message: pr.loi } });
      if (p[2] === 'content' && m === 'GET') return res(200, { scriptId: p[1], files: pr.files.map((f) => Object.assign({ createTime: 'x', functionSet: {} }, f)) });
      if (p[2] === 'content' && m === 'PUT') { pr.files = body.files; return res(200, body); }
      if (p[2] === 'versions' && m === 'POST') { pr.versions.push(body); return res(200, { versionNumber: pr.versions.length }); }
      if (p[2] === 'deployments' && m === 'GET') return res(200, { deployments: pr.deployments });
      if (p[2] === 'deployments' && m === 'PUT') { const d = pr.deployments.find((x) => x.deploymentId === p[3]); d.deploymentConfig = body.deploymentConfig; return res(200, d); }
      throw new Error('không lường trước: ' + m + ' ' + url);
    }
  };
  const ctx = {
    UrlFetchApp,
    ScriptApp: {
      getOAuthToken: () => 'TOKEN-GIA',
      getProjectTriggers: () => trig.slice(),
      deleteTrigger: (t) => trig.splice(trig.indexOf(t), 1),
      newTrigger: (h) => ({ timeBased: () => ({ everyHours: (n) => ({ create: () => trig.push({ getHandlerFunction: () => h, n }) }) }) })
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in store ? store[k] : null), setProperty: (k, v) => { store[k] = v; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    Logger: { log: () => {} }
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  let kq, loi;
  try { kq = ctx[fn](); } catch (e) { loi = e; }
  return { kq, loi, goi, trig, store };
}
const duAn = (src, dep) => ({
  files: [{ name: 'appsscript', type: 'JSON', source: MANIFEST }, { name: 'Code', type: 'SERVER_JS', source: src }, { name: 'Phu', type: 'HTML', source: '<b>giữ</b>' }],
  versions: [],
  deployments: dep || [
    { deploymentId: 'HEAD-ID', deploymentConfig: { scriptId: 'x', manifestFileName: 'appsscript' }, entryPoints: [{ entryPointType: 'WEB_APP' }] },
    { deploymentId: 'WEB-1', deploymentConfig: { scriptId: 'x', versionNumber: 40, manifestFileName: 'appsscript', description: 'cũ' }, entryPoints: [{ entryPointType: 'WEB_APP' }] }
  ]
});

test('có bản mới: thay đúng tệp mã, giữ appsscript.json + tệp khác, tạo phiên bản, chuyển bản triển khai web (bỏ qua @HEAD)', () => {
  const projects = { 'ID-CMMS': duAn(maCMMS('2.89.0')), 'ID-GC': duAn(maGC('1.34.0')) };
  const r = chay('caiDat', { props: { CMMS_ID: 'ID-CMMS', GHICHU_ID: ' ID-GC ' }, github: { [RAW_CMMS]: [200, maCMMS('2.90.0')], [RAW_GC]: [200, maGC('1.34.0')] }, projects });
  assert.equal(r.loi, undefined, r.loi && r.loi.message);
  assert.match(r.kq, /App Bảo dưỡng: 2\.89\.0 → 2\.90\.0 \(phiên bản 1, 1 bản triển khai web\)/);
  assert.match(r.kq, /App Ghi chú & Tài liệu: đang là bản mới nhất 1\.34\.0/);
  const c = projects['ID-CMMS'];
  assert.deepEqual(c.files.map((f) => f.name), ['appsscript', 'Code', 'Phu']);
  assert.equal(c.files[0].source, MANIFEST, 'giữ nguyên cấu hình web app');
  assert.equal(c.files[1].source, maCMMS('2.90.0'));
  assert.equal(c.files[2].source, '<b>giữ</b>');
  assert.deepEqual(Object.keys(c.files[1]).sort(), ['name', 'source', 'type'], 'chỉ gửi các trường ghi được');
  assert.equal(c.deployments[0].deploymentConfig.versionNumber, undefined, '@HEAD không đụng tới');
  assert.deepEqual(c.deployments[1].deploymentConfig, { scriptId: 'ID-CMMS', versionNumber: 1, manifestFileName: 'appsscript', description: 'v2.90.0 (tự cập nhật)' });
  assert.equal(projects['ID-GC'].versions.length, 0, 'app đã mới nhất thì không tạo phiên bản');
  assert.equal(r.goi.filter(([m, u]) => m === 'PUT' && u === API + 'ID-GC/content').length, 0);
  assert.equal(r.trig.length, 1); assert.equal(r.trig[0].getHandlerFunction(), 'capNhat'); assert.equal(r.trig[0].n, 1);
  assert.match(r.store.LAN_CUOI, /2\.89\.0 → 2\.90\.0/);
  // Chạy caiDat lần nữa không nhân đôi lịch
  const r2 = chay('caiDat', { props: { CMMS_ID: 'ID-CMMS' }, github: { [RAW_CMMS]: [200, maCMMS('2.90.0')] }, projects });
  assert.equal(r2.trig.length, 1);
  assert.match(r2.kq, /đang là bản mới nhất 2\.90\.0/);
  assert.match(r2.kq, /chưa điền GHICHU_ID — bỏ qua/);
});

test('không bao giờ hạ cấp, không ghi đè khi tải hỏng, nhầm Script ID hay mã không đúng dạng', () => {
  const projects = { A: duAn(maCMMS('2.91.0')), B: duAn(maCMMS('2.89.0')) };
  // GitHub cũ hơn bản đang chạy → giữ nguyên
  let r = chay('capNhat', { props: { CMMS_ID: 'A' }, github: { [RAW_CMMS]: [200, maCMMS('2.90.0')] }, projects });
  assert.match(r.kq, /đang là bản mới nhất 2\.91\.0/);
  assert.equal(projects.A.versions.length, 0);
  // GHICHU_ID trỏ nhầm vào dự án Bảo dưỡng → báo lỗi, không ghi mã Ghi chú vào
  r = chay('capNhat', { props: { GHICHU_ID: 'B' }, github: { [RAW_GC]: [200, maGC('9.0.0')] }, projects });
  assert.match(r.loi.message, /GHICHU_ID đang trỏ vào dự án không phải App Ghi chú/);
  assert.equal(projects.B.files[1].source, maCMMS('2.89.0'));
  // GitHub lỗi / trả trang lỗi / mã thiếu doPost → không đụng vào máy chủ
  for (const gh of [[404, 'Not Found'], [200, '<html>rate limited</html>'], [200, "/* CREDIBLE CMMS */ var PHIEN_BAN = '3.0.0';"]]) {
    r = chay('capNhat', { props: { CMMS_ID: 'B' }, github: { [RAW_CMMS]: gh }, projects });
    assert.ok(r.loi, 'phải báo lỗi để Google gửi email');
    assert.equal(projects.B.files[1].source, maCMMS('2.89.0'));
  }
  assert.equal(r.goi.some(([m]) => m === 'PUT'), false);
});

test('lỗi API dễ hiểu: chưa bật Apps Script API cho dự án Google Cloud, chưa có bản triển khai web', () => {
  const projects = { C: Object.assign(duAn(maCMMS('2.89.0')), { loi: 'Apps Script API has not been used in project 123 before or it is disabled.' }) };
  let r = chay('capNhat', { props: { CMMS_ID: 'C' }, github: { [RAW_CMMS]: [200, maCMMS('2.90.0')] }, projects });
  assert.match(r.loi.message, /chưa bật Apps Script API \(bước 1 trong hướng dẫn\)/);
  const p2 = { D: duAn(maCMMS('2.89.0'), []) };
  r = chay('capNhatNgay', { props: { CMMS_ID: 'D' }, github: { [RAW_CMMS]: [200, maCMMS('2.90.0')] }, projects: p2 });
  assert.match(r.kq, /chưa có bản triển khai Ứng dụng web nào/);
  assert.equal(p2.D.versions.length, 1);
});

test('so phiên bản theo số, không theo chữ (2.100.0 > 2.99.0)', () => {
  const projects = { E: duAn(maCMMS('2.99.0')) };
  const r = chay('capNhat', { props: { CMMS_ID: 'E' }, github: { [RAW_CMMS]: [200, maCMMS('2.100.0')] }, projects });
  assert.match(r.kq, /2\.99\.0 → 2\.100\.0/);
});
