// Kiểm thử máy chủ (Code.gs) — chạy: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBackend } from './harness.mjs';
import { readFileSync } from 'node:fs';
const PHIEN_BAN = JSON.parse(readFileSync(new URL('../src/config.json', import.meta.url), 'utf8')).version;

const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const err = (r, code) => { assert.equal(r.ok, false, 'phải lỗi ' + code); assert.equal(r.code, code, JSON.stringify(r)); return r; };

// Một máy chủ trống + một công tơ hạ áp E01 hệ số 2
function setup(extra) {
  const b = loadBackend({ now: '2026-10-05T03:00:00Z' });
  b.ctx.PropertiesService.getScriptProperties().setProperty('NHAP_EXCEL', 'test'); // không nhập sổ điện Excel mẫu
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333'), ad = b.login('NV001', '111111');
  const m = ok(b.call('saveMeter', Object.assign({ ten: 'Tủ tổng 1', heSo: 2, loai: 'ha' }, extra || {}), ql)).congTo;
  return Object.assign(b, { ql, kt, ad, ma: m.ma });
}
const ghi = (b, tk, ky, v, more) => b.call('saveReading', Object.assign({ ma: b.ma, ky, giaTri: { '1.8.0': v } }, more || {}), tk);
const csOf = (b, ky, ma) => ok(b.call('data', {}, b.ql)).chiSo.find((x) => x.ky === ky && x.ma === (ma || b.ma));

test('đăng nhập bằng mã nhân viên + PIN; PIN không còn bị lộ khi trùng', () => {
  const b = loadBackend();
  const ad = b.login('nv001', '111111');
  err(b.call('login', { maNV: 'NV001', pin: '222222' }), 'PIN_SAI');
  // Chỉ nhập PIN (cách cũ) vẫn được khi PIN là của đúng một người
  ok(b.call('login', { pin: '333333' }));
  // Đặt trùng PIN không còn báo PIN_TRUNG
  const u = ok(b.call('saveUser', { ten: 'Thợ mới', vaiTro: 'kythuat', pin: '333333' }, ad)).user;
  assert.match(u.maNV, /^NV\d{3}$/);
  err(b.call('login', { pin: '333333' }), 'CAN_MA_NV');
  ok(b.call('login', { maNV: u.maNV, pin: '333333' }));
  err(b.call('saveUser', { ten: 'Trùng mã', vaiTro: 'kythuat', pin: '444444', maNV: u.maNV }, ad), 'MA_NV_TRUNG');
  // Đổi PIN sang PIN của người khác cũng không báo trùng
  const kt = b.login('NV003', '333333');
  ok(b.call('changePin', { cu: '333333', moi: '111111' }, kt));
  // Sai 5 lần theo mã nhân viên thì khoá
  for (let i = 0; i < 5; i++) b.call('login', { maNV: 'NV002', pin: '000000' });
  err(b.call('login', { maNV: 'NV002', pin: '222222' }), 'KHOA');
});

test('lưu cả chỉ số và tiêu thụ kỳ; kỳ đầu tháng lấy số cuối tháng trước; tổng tháng = tổng 3 kỳ', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-10T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-10', 1100));
  b.setNow('2026-10-20T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-20', 1190));
  b.setNow('2026-10-31T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-31', 1300));
  const k1 = csOf(b, '2026-10-10').tieuThu['1.8.0'];
  assert.deepEqual([k1.cs0, k1.ky0, k1.raw, k1.tt, k1.ngay, k1.gop], [1000, '2026-09-30', 100, 200, 10, 0]);
  const k3 = csOf(b, '2026-10-31').tieuThu['1.8.0'];
  assert.deepEqual([k3.cs0, k3.tt, k3.ngay], [1190, 220, 11]);
  const thang = ['2026-10-10', '2026-10-20', '2026-10-31'].reduce((a, k) => a + csOf(b, k).tieuThu['1.8.0'].tt, 0);
  assert.equal(thang, (1300 - 1000) * 2);          // không cộng chỉ số tuyệt đối
  // Cột đọc trực tiếp trên sheet
  const row = b.ctx.docTho('ChiSo').find((r) => r[1] === '2026-10-20' && r[2] === b.ma);
  const H = b.ctx.BANG.ChiSo;
  assert.equal(row[H.indexOf('KyTruoc')], '2026-10-10');
  assert.equal(row[H.indexOf('CSTruoc')], 1100);
  assert.equal(row[H.indexOf('TieuThuKy')], 180);
});

test('kỳ trước bị thiếu: tính gộp và đánh dấu số kỳ thiếu; ghi bù thì kỳ sau tự tính lại', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-20T03:00:00Z');
  ok(ghi(b, b.kt, '2026-10-20', 1200));
  let t = csOf(b, '2026-10-20').tieuThu['1.8.0'];
  assert.deepEqual([t.gop, t.ngay, t.tt], [1, 20, 400]);
  const r = ok(ghi(b, b.ql, '2026-10-10', 1080));
  assert.equal(r.dsChiSo.length, 1, 'kỳ 20/10 được tính lại và gửi về app');
  t = csOf(b, '2026-10-20').tieuThu['1.8.0'];
  assert.deepEqual([t.gop, t.cs0, t.tt], [0, 1080, 240]);
});

test('chỉ số giảm: chặn, bắt chọn ngoại lệ + lý do; kỹ thuật thì chờ duyệt, Quản lý duyệt', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-10T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-10', 1100));
  b.setNow('2026-10-20T03:00:00Z');
  const e = err(ghi(b, b.kt, '2026-10-20', 30), 'GIAM');
  assert.deepEqual(e.data, { ma: ['1.8.0'], truoc: { '1.8.0': 1100 } });
  err(ghi(b, b.kt, '2026-10-20', 30, { ngoaiLe: { giam: { loai: 'THAY_CT', lyDo: '' } } }), 'CAN_LY_DO');
  err(ghi(b, b.kt, '2026-10-20', 30, { ngoaiLe: { giam: { loai: 'THAY_CT', lyDo: 'Thay công tơ', csCuCuoi: { '1.8.0': 1090 }, csMoiDau: { '1.8.0': 0 } } } }), 'THAY_CT_SAI');
  const x = ok(ghi(b, b.kt, '2026-10-20', 30, { ngoaiLe: { giam: { loai: 'THAY_CT', lyDo: 'Thay công tơ', csCuCuoi: { '1.8.0': 1120 }, csMoiDau: { '1.8.0': 0 } } } })).chiSo;
  assert.equal(x.trangThai, 'CHO_DUYET');
  assert.equal(x.tieuThu['1.8.0'].tt, ((1120 - 1100) + 30) * 2);
  assert.equal(x.tieuThu['1.8.0'].cach, 'THAY_CT');
  err(b.call('approveReading', { id: x.id }, b.kt), 'KHONG_QUYEN');
  err(b.call('approveReading', { id: x.id, duyet: false }, b.ql), 'CAN_LY_DO');
  const d = ok(b.call('approveReading', { id: x.id }, b.ql)).chiSo;
  assert.equal(d.trangThai, 'OK');
  assert.equal(d.ngoaiLe.duyet.kq, 'DUYET');
  // Kỳ sau tính từ số công tơ mới
  b.setNow('2026-10-31T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-31', 130));
  assert.equal(csOf(b, '2026-10-31').tieuThu['1.8.0'].tt, 200);
  // Quản lý ghi ngoại lệ thì tự duyệt (vẫn phải có lý do), ghi nhật ký
  const nk = ok(b.call('audit', {}, b.ql)).ds.map((a) => a.hanhDong);
  assert.ok(nk.includes('NGOAI_LE_CHO_DUYET') && nk.includes('DUYET_NGOAI_LE'));
});

test('quay vòng công tơ dùng số chữ số; ngoại lệ "khác" thành mốc mới, không tính tiêu thụ', () => {
  const b = setup({ soChuSo: 4, heSo: 1 });
  ok(ghi(b, b.ql, '2026-09-30', 9990));
  b.setNow('2026-10-10T03:00:00Z');
  err(b.call('saveMeter', { ma: 'E99', ten: 'x', heSo: 1 }, b.ql), 'KHONG_CO_CT');
  const x = ok(ghi(b, b.ql, '2026-10-10', 15, { ngoaiLe: { giam: { loai: 'QUAY_VONG', lyDo: 'Về 0' } } })).chiSo;
  assert.equal(x.trangThai, 'OK');
  assert.equal(x.tieuThu['1.8.0'].tt, 25);
  b.setNow('2026-10-20T03:00:00Z');
  const y = ok(ghi(b, b.ql, '2026-10-20', 5, { ngoaiLe: { giam: { loai: 'KHAC', lyDo: 'Điện lực thay đồng hồ, không có số cũ' } } })).chiSo;
  assert.equal(y.tieuThu['1.8.0'].tt, null);
  assert.equal(y.tieuThu['1.8.0'].cach, 'MOC');
});

test('tiêu thụ bất thường so với bình quân ngày: bắt xác nhận, lưu cờ bất thường', () => {
  const b = setup({ heSo: 1 });
  const ky = ['2026-08-31', '2026-09-10', '2026-09-20', '2026-09-30'];
  b.setNow('2026-09-30T03:00:00Z');
  [1000, 1100, 1200, 1300].forEach((v, i) => ok(ghi(b, b.ql, ky[i], v)));
  b.setNow('2026-10-10T03:00:00Z');
  const e = err(ghi(b, b.kt, '2026-10-10', 1500), 'BAT_THUONG');
  assert.equal(e.data.huong, 'CAO');
  assert.equal(e.data.pct, 100);
  const x = ok(ghi(b, b.kt, '2026-10-10', 1500, { xacNhanBatThuong: true, ngoaiLe: { batThuongLyDo: 'Chạy thêm ca' } })).chiSo;
  assert.equal(x.trangThai, 'OK');
  assert.deepEqual([x.ngoaiLe.batThuong.huong, x.ngoaiLe.batThuong.lyDo], ['CAO', 'Chạy thêm ca']);
  // Ngưỡng riêng của công tơ
  ok(b.call('saveMeter', { ma: b.ma, ten: 'Tủ tổng 1', heSo: 1, loai: 'ha', nguongTang: 300 }, b.ql));
  b.setNow('2026-10-20T03:00:00Z');
  ok(ghi(b, b.kt, '2026-10-20', 1700));
});

test('xác nhận tiêu thụ bất thường: chỉ Quản lý, xác nhận cả loạt, bỏ xác nhận được', () => {
  const b = setup({ heSo: 1 });
  const ky = ['2026-08-31', '2026-09-10', '2026-09-20', '2026-09-30'];
  b.setNow('2026-09-30T03:00:00Z');
  [1000, 1100, 1200, 1300].forEach((v, i) => ok(ghi(b, b.ql, ky[i], v)));
  b.setNow('2026-10-10T03:00:00Z');
  const x = ok(ghi(b, b.kt, '2026-10-10', 1500, { xacNhanBatThuong: true, ngoaiLe: { batThuongLyDo: 'Máy dừng kỳ trước' } })).chiSo;
  assert.ok(x.ngoaiLe.batThuong, 'có cờ bất thường');
  assert.equal(x.ngoaiLe.batThuong.duyet, undefined, 'chưa ai xác nhận');
  // Kỹ thuật không xác nhận được
  err(b.call('confirmAbnormal', { ids: [x.id] }, b.kt), 'KHONG_QUYEN');
  // Quản lý xác nhận: số liệu giữ nguyên, chỉ thêm dấu đã xác nhận
  const r = ok(b.call('confirmAbnormal', { ids: [x.id], ghiChu: 'Chuyền VKY10 dừng cả kỳ trước' }, b.ql));
  assert.equal(r.n, 1);
  const d = r.dsChiSo[0].ngoaiLe.batThuong.duyet;
  assert.deepEqual([d.nguoi, d.ghiChu], ['Quản lý', 'Chuyền VKY10 dừng cả kỳ trước']);
  assert.equal(r.dsChiSo[0].giaTri['1.8.0'], 1500, 'số liệu không đổi');
  assert.equal(r.dsChiSo[0].ngoaiLe.batThuong.lyDo, 'Máy dừng kỳ trước', 'giữ lý do người ghi nhập');
  // Xác nhận lại lần nữa thì báo không có gì để xác nhận
  err(b.call('confirmAbnormal', { ids: [x.id] }, b.ql), 'KHONG_CO');
  err(b.call('confirmAbnormal', { ids: [] }, b.ql), 'THIEU_CHON');
  // Bỏ xác nhận: cảnh báo hiện lại
  const r2 = ok(b.call('confirmAbnormal', { ids: [x.id], bo: true }, b.ql));
  assert.equal(r2.dsChiSo[0].ngoaiLe.batThuong.duyet, undefined);
  assert.ok(r2.dsChiSo[0].ngoaiLe.batThuong, 'vẫn là bản ghi bất thường');
  // Xác nhận cả loạt: mã lạ và bản ghi không bất thường thì bỏ qua, không làm hỏng cả lượt
  b.setNow('2026-10-20T03:00:00Z');
  const y = ok(ghi(b, b.kt, '2026-10-20', 1600)).chiSo;
  assert.ok(!(y.ngoaiLe && y.ngoaiLe.batThuong), 'kỳ này trong ngưỡng, không bất thường');
  const r3 = ok(b.call('confirmAbnormal', { ids: [x.id, y.id, 'CS_KHONG_CO'] }, b.ql));
  assert.deepEqual([r3.n, r3.dsChiSo.map((v) => v.id)], [1, [x.id]]);
  // Nhật ký ghi lại ai xác nhận
  const nk = ok(b.call('audit', { bang: 'ChiSo' }, b.ql)).ds;
  assert.ok(nk.some((v) => v.hanhDong === 'XAC_NHAN_BT'), 'có dòng nhật ký xác nhận');
  assert.ok(nk.some((v) => v.hanhDong === 'BO_XAC_NHAN_BT'), 'có dòng nhật ký bỏ xác nhận');
});

test('khoá kỳ: kỹ thuật không sửa được; Quản lý sửa phải có lý do; có nhật ký trước/sau', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-10T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-10', 1100));
  err(b.call('lockPeriod', { ky: '2026-10-10' }, b.kt), 'KHONG_QUYEN');
  ok(b.call('lockPeriod', { ky: '2026-10-10' }, b.ql));
  err(ghi(b, b.kt, '2026-10-10', 1110), 'KY_DA_KHOA');
  err(ghi(b, b.ql, '2026-10-10', 1110), 'CAN_LY_DO');
  ok(ghi(b, b.ql, '2026-10-10', 1110, { lyDoSua: 'Ghi nhầm số' }));
  const nk = ok(b.call('audit', { bang: 'ChiSo' }, b.ql)).ds.find((a) => a.hanhDong === 'SUA_SAU_KHOA');
  assert.equal(nk.truoc.giaTri['1.8.0'], 1100);
  assert.equal(nk.sau.giaTri['1.8.0'], 1110);
  assert.equal(nk.lyDo, 'Ghi nhầm số');
  // Kỳ 30/9 cũng đã khoá (khoá đến 10/10)
  err(b.call('deleteReading', { id: csOf(b, '2026-09-30').id }, b.ql), 'CAN_LY_DO');
  // Mở lại kỳ
  err(b.call('unlockPeriod', { ky: '2026-10-10' }, b.ql), 'CAN_LY_DO');
  const k = ok(b.call('unlockPeriod', { ky: '2026-10-10', lyDo: 'Bổ sung số' }, b.ql)).khoaKy;
  assert.equal(k.den, '2026-09-30');
  ok(ghi(b, b.kt, '2026-10-10', 1120));
  // Khoá khi còn thiếu công tơ: báo, xác nhận thì vẫn khoá
  ok(b.call('saveMeter', { ten: 'Nhánh A', heSo: 1, loai: 'nhanh' }, b.ql));
  const e = err(b.call('lockPeriod', { ky: '2026-10-10' }, b.ql), 'CON_THIEU');
  assert.equal(e.data.thieu.length, 1);
  ok(b.call('lockPeriod', { ky: '2026-10-10', boQuaThieu: true }, b.ql));
});

test('xung đột phiên bản và gửi lại không tạo trùng', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-10T03:00:00Z');
  const a = ok(b.call('saveReading', { ma: b.ma, ky: '2026-10-10', giaTri: { '1.8.0': 1100 }, goc: '' }, b.kt, 'op-1')).chiSo;
  const dup = ok(b.call('saveReading', { ma: b.ma, ky: '2026-10-10', giaTri: { '1.8.0': 1100 }, goc: '' }, b.kt, 'op-1'));
  assert.equal(dup.dup, true);
  assert.equal(ok(b.call('data', {}, b.ql)).chiSo.filter((x) => x.ky === '2026-10-10').length, 1);
  // Quản lý sửa trong lúc máy kỹ thuật còn bản cũ chưa gửi
  ok(b.call('saveReading', { ma: b.ma, ky: '2026-10-10', giaTri: { '1.8.0': 1105 }, goc: a.ver }, b.ql));
  const e = err(b.call('saveReading', { ma: b.ma, ky: '2026-10-10', giaTri: { '1.8.0': 1101 }, goc: a.ver }, b.kt, 'op-2'), 'XUNG_DOT');
  assert.equal(e.data.chiSo.giaTri['1.8.0'], 1105);
  // Người ghi chọn "giữ bản của tôi" thì ghi đè được số của chính mình
  ok(b.call('saveReading', { ma: b.ma, ky: '2026-10-10', giaTri: { '1.8.0': 1101 }, goc: a.ver, ghiDe: true }, b.kt));
  // Kỹ thuật khác không được ghi đè số người khác đã ghi
  ok(b.call('saveUser', { ten: 'Thợ 2', vaiTro: 'kythuat', pin: '555555', maNV: 'NV010' }, b.ad));
  const kt2 = b.login('NV010', '555555');
  err(b.call('saveReading', { ma: b.ma, ky: '2026-10-10', giaTri: { '1.8.0': 1102 }, ghiDe: true }, kt2), 'DA_GHI');
});

test('xoá chỉ số thì kỳ sau tự tính lại', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-10T03:00:00Z'); const x = ok(ghi(b, b.kt, '2026-10-10', 1100)).chiSo;
  b.setNow('2026-10-20T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-20', 1200));
  const r = ok(b.call('deleteReading', { id: x.id }, b.ql));
  assert.equal(r.dsChiSo[0].tieuThu['1.8.0'].tt, 400);
  assert.equal(r.dsChiSo[0].tieuThu['1.8.0'].gop, 1);
});

test('đổi hệ số nhân: mặc định giữ hệ số cũ cho các kỳ đã ghi; chọn áp dụng thì tính lại kỳ chưa khoá', () => {
  const b = setup();
  ok(ghi(b, b.kt, '2026-09-30', 1000));
  b.setNow('2026-10-10T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-10', 1100));
  b.setNow('2026-10-20T03:00:00Z'); ok(ghi(b, b.kt, '2026-10-20', 1200));
  ok(b.call('lockPeriod', { ky: '2026-10-10' }, b.ql));
  ok(b.call('saveMeter', { ma: b.ma, ten: 'Tủ tổng 1', heSo: 3, loai: 'ha' }, b.ql));
  assert.equal(csOf(b, '2026-10-20').tieuThu['1.8.0'].tt, 200);
  const r = ok(b.call('saveMeter', { ma: b.ma, ten: 'Tủ tổng 1', heSo: 4, loai: 'ha', apDungHeSoMoi: true }, b.ql));
  assert.equal(r.dsChiSo.length, 1);
  assert.equal(csOf(b, '2026-10-20').tieuThu['1.8.0'].tt, 400);
  assert.equal(csOf(b, '2026-10-10').tieuThu['1.8.0'].tt, 200, 'kỳ đã khoá giữ nguyên');
});

test('công tơ cấp trên không tạo vòng; đồng hồ nước', () => {
  const b = setup();
  const a = ok(b.call('saveMeter', { ten: 'Nhánh xưởng', heSo: 1, loai: 'nhanh' }, b.ql)).congTo;
  const c = ok(b.call('saveMeter', { ten: 'Máy nén 1', heSo: 1, loai: 'nhanh', cha: a.ma }, b.ql)).congTo;
  assert.equal(c.cha, a.ma);
  err(b.call('saveMeter', { ma: a.ma, ten: 'Nhánh xưởng', heSo: 1, loai: 'nhanh', cha: c.ma }, b.ql), 'CHA_SAI');
  const n = ok(b.call('saveMeter', { ten: 'Nước cấp', heSo: 1, loai: 'nuoc' }, b.ql)).congTo;
  assert.equal(n.loai, 'nuoc');
});

test('ảnh công tơ lưu riêng tư, đọc lại qua máy chủ; ảnh bắt buộc', () => {
  const b = setup({ batBuocAnh: true });
  err(ghi(b, b.kt, '2026-09-30', 1000), 'CAN_ANH');
  const png = 'data:image/jpeg;base64,' + Buffer.alloc(300, 7).toString('base64');
  const x = ok(ghi(b, b.kt, '2026-09-30', 1000, { anh: [{ data: png }] })).chiSo;
  assert.equal(x.anh.length, 1);
  const f = ok(b.call('photo', { id: x.anh[0].id }, b.kt));
  assert.ok(f.data.startsWith('data:image/jpeg;base64,'));
  assert.equal(b.ctx.DriveApp.__files[x.anh[0].id].shared, false);
  err(b.call('photo', { id: 'khongcofile123' }, b.kt), 'KHONG_CO');
});

test('dữ liệu mẫu: nâng cấp tính tiêu thụ cho mọi kỳ cũ, tổng tháng khớp chênh lệch chỉ số', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const tk = b.login('NV002', '222222');
  const d = ok(b.call('data', {}, tk));
  assert.equal(d.phienBan, PHIEN_BAN, 'phiên bản máy chủ khớp src/config.json');
  const ct = d.congTo.find((c) => c.ten.startsWith('Tủ điện tổng số 1'));
  const rows = d.chiSo.filter((x) => x.ma === ct.ma).sort((a, c) => (a.ky > c.ky ? 1 : -1));
  assert.ok(rows.length > 10);
  assert.ok(rows.slice(1).every((x) => x.tieuThu && x.tieuThu['1.8.0']), 'mọi kỳ sau kỳ đầu đều có tiêu thụ');
  // Tháng 8: tổng 3 kỳ = (số 31/8 − số 31/7) × hệ số
  const v = (k) => rows.find((x) => x.ky === k).giaTri['1.8.0'];
  const aug = rows.filter((x) => x.ky.startsWith('2026-08')).reduce((a, x) => a + x.tieuThu['1.8.0'].tt, 0);
  assert.equal(Math.round(aug), Math.round((v('2026-08-31') - v('2026-07-31')) * ct.heSo));
  // Gọi lại không tính lại nữa
  assert.equal(b.ctx.nangCapLanDau(), null);
});

test('kho: tồn tối thiểu từ file ERP hoặc đặt trong app; liên kết mã ERP có nhật ký', () => {
  const b = loadBackend();
  const ql = b.login('NV002', '222222');
  ok(b.call('importKho', { file: 'erp.xlsx', soDong: 2, ds: [
    { ma: '605010022', ten: 'Vòng bi 6009-2Z', qc: '6009-2Z', dv: '个', ton: 45, tonMin: 10, vt: [['Kho 1', 'AA21', 20], ['Kho 1', 'AB21', 25]] },
    { ma: '605010099', ten: 'Dây curoa A42', qc: 'A42', dv: '条', ton: 0, vt: [] }] }, ql));
  let kho = ok(b.call('catalog', {}, ql)).ds;
  assert.equal(kho.find((x) => x.ma === '605010022').tonMin, 10);
  ok(b.call('saveKho', { ma: '605010099', tonMin: 2 }, ql));
  err(b.call('saveKho', { ma: '605010099', ten: 'Đổi tên' }, ql), 'KHO_ERP');
  kho = ok(b.call('catalog', {}, ql)).ds;
  assert.equal(kho.find((x) => x.ma === '605010099').tonMin, 2);
  const m = ok(b.call('data', {}, ql)).may[0];
  ok(b.call('saveLists', { ma: m.ma, linhKien: [{ id: 'LK01', ten: 'Vòng bi', quyCach: '', dv: 'cái', sl: 2, viTriMay: 'Motor chính', mucDo: 'cao' }] }, ql));
  const lk = ok(b.call('saveLists', { ma: m.ma, linhKien: [{ id: 'LK01', ten: 'Vòng bi', dv: 'cái', sl: 2, maKho: '605010022', viTriMay: 'Motor chính', mucDo: 'cao' }] }, ql)).may.linhKien[0];
  assert.deepEqual([lk.maKho, lk.viTriMay, lk.mucDo], ['605010022', 'Motor chính', 'cao']);
  const nk = ok(b.call('audit', {}, ql)).ds.map((a) => a.hanhDong);
  assert.ok(nk.includes('DOI_MA_ERP') || nk.includes('LIEN_KET_ERP'), nk.join(','));
});

// ===================== Sửa chữa =====================
function setupSC() {
  const b = loadBackend({ now: '2026-10-05T03:00:00Z' });      // 10:00 giờ Việt Nam
  b.ctx.PropertiesService.getScriptProperties().setProperty('NHAP_EXCEL', 'test');
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333'), ad = b.login('NV001', '111111');
  // uKT: id của tài khoản kỹ thuật — ghi sửa chữa nay bắt buộc có người làm
  const uKT = (b.call('data', {}, ql).data.nhanVien.find((n) => n.maNV === 'NV003') || {}).id;
  return Object.assign(b, { ql, kt, ad, uKT });
}
test('xác nhận bảo dưỡng vẫn gắn linh kiện vào máy và kho như trước (sau khi tách hàm dùng chung)', () => {
  const b = setupSC();
  ok(b.call('saveLists', { ma: 'M001', linhKien: [{ id: 'LK01', ten: 'Lọc gió', dv: 'cái', sl: 1 }] }, b.ql));
  const r = ok(b.call('confirm', { ma: 'M001', ngay: '2026-10-05', nguoi: 'A', chiTiet: { lk: [
    { id: 'zzz', ten: 'lọc gió', sl: 1 }, { id: 'LKN1', ten: 'Dây curoa A42', dv: 'sợi', sl: 1 }] } }, b.kt));
  assert.deepEqual(r.ban.chiTiet.lk.map((k) => k.id), ['LK01', 'LKN1']);       // trùng tên → dùng mã sẵn có
  assert.deepEqual(r.may.linhKien.map((k) => k.ten), ['Lọc gió', 'Dây curoa A42']);
  assert.match(r.may.linhKien[1].ghiChu, /bảo dưỡng/);
  assert.ok(r.kho && r.kho.ds.some((k) => k.ten === 'Dây curoa A42'), 'linh kiện mới được thêm vào kho');
});

// ===================== Công việc =====================
const viec = (b, tk, more, opId) => b.call('saveTask', Object.assign({ tieuDe: 'Thay đèn xưởng 2', loai: 'SUA' }, more || {}), tk, opId);
const buocCV = (b, tk, id, bc, more, opId) => b.call('updateTask', Object.assign({ id, buoc: bc }, more || {}), tk, opId);

test('công việc: chỉ Quản lý ghi việc; giao nhiều việc; làm → xong → kiểm tra; quyền; gửi lại không trùng', () => {
  const b = setupSC();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const kt = nv.find((n) => n.maNV === 'NV003'), ad = nv.find((n) => n.maNV === 'NV001');
  // Kỹ thuật không ghi việc được nữa, kể cả ghi cho chính mình
  err(viec(b, b.kt, { tieuDe: 'Thử ghi việc' }), 'KHONG_QUYEN');
  err(viec(b, b.kt, { tieuDe: 'Thử ghi việc', uidLam: kt.id }), 'KHONG_QUYEN');
  // Quản lý ghi việc chưa chọn người làm thì vào Chờ giao
  const a = ok(viec(b, b.ql, { id: 'CVTEST0001', han: '2026-10-06' }, 'o1')).congViec;
  assert.deepEqual([a.id, a.so, a.trangThai, a.canKiemTra, a.nguoiTao], ['CVTEST0001', 1, 'CHO_GIAO', true, 'Quản lý']);
  assert.equal(ok(viec(b, b.ql, { id: 'CVTEST0001' }, 'o1')).dup, true);
  const c = ok(viec(b, b.ql, { tieuDe: 'Vệ sinh khu máy nén', loai: 'VS' })).congViec;
  assert.deepEqual([c.trangThai, c.canKiemTra], ['CHO_GIAO', false]);
  err(viec(b, b.ql, { tieuDe: ' ' }), 'CAN_TIEU_DE');
  err(b.call('assignTasks', { ids: [a.id, c.id], uidLam: kt.id }, b.kt), 'KHONG_QUYEN');
  err(b.call('assignTasks', { ids: [a.id], uidLam: 'U999' }, b.ql), 'KHONG_CO_NV');
  const g = ok(b.call('assignTasks', { ids: [a.id, c.id], uidLam: kt.id, uidPhu: [ad.id, kt.id] }, b.ql, 'o2')).dsCongViec;
  assert.deepEqual(g.map((x) => [x.trangThai, x.nguoiLam, x.uidPhu.join()]), [['DA_GIAO', 'Kỹ thuật', ad.id], ['DA_GIAO', 'Kỹ thuật', ad.id]]);
  assert.equal(ok(b.call('assignTasks', { ids: [a.id, c.id], uidLam: kt.id }, b.ql, 'o2')).dup, true);
  // Người không được giao không làm được
  const ql2 = b.login('NV002', '222222');
  ok(buocCV(b, b.kt, a.id, 'batdau'));
  err(buocCV(b, b.kt, a.id, 'hoan'), 'CAN_LY_DO');
  ok(buocCV(b, b.kt, a.id, 'hoan', { ghiChu: 'Chờ bóng đèn' }));
  err(buocCV(b, b.kt, a.id, 'xong', { ketQua: '' }), 'CAN_KET_QUA');
  const x = ok(buocCV(b, b.kt, a.id, 'xong', { ketQua: 'Đã thay 4 bóng', linhKien: [{ ten: 'Bóng LED 1m2', dv: 'cái', sl: 4 }] }, 'o3'));
  assert.equal(x.congViec.trangThai, 'XONG');
  assert.ok(x.kho.ds.some((k) => k.ten === 'Bóng LED 1m2'), 'linh kiện dùng cho việc không gắn máy vẫn vào kho');
  err(buocCV(b, b.kt, a.id, 'kiemtra'), 'KHONG_QUYEN');
  ok(buocCV(b, ql2, a.id, 'tralai', { ghiChu: 'Còn 1 bóng chập chờn' }));
  ok(buocCV(b, b.kt, a.id, 'xong', { ketQua: 'Thay thêm 1 bóng' }));
  const d = ok(buocCV(b, b.ql, a.id, 'kiemtra')).congViec;
  assert.deepEqual([d.trangThai, d.nguoiKiemTra], ['DONG', 'Quản lý']);
  assert.deepEqual(d.nhatKy.map((n) => n.b), ['tao', 'giao', 'batdau', 'hoan', 'xong', 'tralai', 'xong', 'kiemtra']);
  // Việc vệ sinh không cần kiểm tra: xong là đóng
  assert.equal(ok(buocCV(b, b.kt, c.id, 'xong', { ketQua: 'Sạch' })).congViec.trangThai, 'DONG');
  // Quản lý ghi kèm người làm → đã giao luôn; huỷ cần lý do; người tạo tự huỷ việc chưa giao
  const e = ok(viec(b, b.ql, { tieuDe: 'Lắp quạt', loai: 'LAP', uidLam: kt.id })).congViec;
  assert.equal(e.trangThai, 'DA_GIAO');
  err(buocCV(b, b.ql, e.id, 'huy'), 'CAN_LY_DO');
  ok(buocCV(b, b.ql, e.id, 'huy', { ghiChu: 'Không cần nữa' }));
  const f = ok(viec(b, b.ql, { tieuDe: 'Ghi nhầm' })).congViec;
  ok(buocCV(b, b.ql, f.id, 'huy'));
  // Sửa việc cũng chỉ Quản lý
  err(viec(b, b.kt, { id: e.id, tieuDe: 'x' }), 'KHONG_QUYEN');
  err(viec(b, b.ql, { id: e.id, tieuDe: 'x' }), 'SAI_TRANG_THAI');
  const data = ok(b.call('data', {}, b.kt));
  assert.ok(data.congViec.some((v) => v.id === a.id && v.trangThai === 'DONG'));
});

test('công việc: giao bảo dưỡng thì xác nhận bảo dưỡng đóng luôn việc; việc sửa chữa lưu nguyên nhân và giờ dừng; kỹ thuật tự ghi việc mình làm', () => {
  const b = setupSC();
  const kt = ok(b.call('data', {}, b.ql)).nhanVien.find((n) => n.maNV === 'NV003');
  const v = ok(viec(b, b.ql, { tieuDe: 'Bảo dưỡng M001', loai: 'BD', ma: 'M001', uidLam: kt.id, han: '2026-10-05' })).congViec;
  const r = ok(b.call('confirm', { ma: 'M001', ngay: '2026-10-05', nguoi: 'Quản lý' }, b.ql));
  assert.deepEqual(r.dsCongViec.map((x) => [x.id, x.trangThai]), [[v.id, 'DONG']]);
  // Quản lý ghi việc sửa và giao thẳng cho kỹ thuật
  const s1 = ok(viec(b, b.ql, { tieuDe: 'Motor M002 không chạy', loai: 'SUA', ma: 'M002', uidLam: kt.id })).congViec;
  assert.deepEqual([s1.trangThai, s1.uidLam], ['DA_GIAO', kt.id]);
  const x = ok(buocCV(b, b.kt, s1.id, 'xong', { ketQua: 'Thay contactor', nguyenNhan: 'Lỗi điện', gioDung: 1.5 })).congViec;
  assert.deepEqual([x.trangThai, x.nguyenNhan, x.phutDung], ['XONG', 'Lỗi điện', 90]);
  const H = b.ctx.BANG.CongViec, row = b.ctx.docTho('CongViec').find((rr) => rr[0] === s1.id);
  assert.equal(row[H.indexOf('PhutDung')], 90);
  ok(buocCV(b, b.ql, s1.id, 'kiemtra'));
});

test('việc lặp lại: sinh việc đúng ngày, giao sẵn người làm, không sinh trùng, bật lại không sinh bù', () => {
  const b = setupSC();                                   // 2026-10-05 là Thứ Hai
  const kt = ok(b.call('data', {}, b.ql)).nhanVien.find((n) => n.maNV === 'NV003');
  err(b.call('saveRecurring', { tieuDe: 'Kiểm tra bình chữa cháy', kieu: 'tuan', ngay: '' }, b.ql), 'CAN_NGAY_LAP');
  err(b.call('saveRecurring', { tieuDe: 'x', kieu: 'ngay' }, b.kt), 'KHONG_QUYEN');
  const r = ok(b.call('saveRecurring', { tieuDe: 'Kiểm tra bình chữa cháy', loai: 'KHAC', kieu: 'tuan', ngay: '1', uidLam: kt.id }, b.ql));
  assert.deepEqual(r.dsCongViec.map((x) => [x.han, x.trangThai, x.nguoiLam]), [['2026-10-05', 'DA_GIAO', 'Kỹ thuật']]);
  ok(b.call('saveRecurring', { tieuDe: 'Vệ sinh nhà ăn', loai: 'VS', kieu: 'ngay' }, b.ql));
  b.setNow('2026-10-08T03:00:00Z');                      // Thứ Năm: tải dữ liệu thì bù Thứ Ba, Tư, Năm
  let d = ok(b.call('data', {}, b.ql));
  const vs = d.congViec.filter((x) => x.tieuDe === 'Vệ sinh nhà ăn').map((x) => x.han).sort();
  assert.deepEqual(vs, ['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08']);
  d = ok(b.call('data', {}, b.ql));
  assert.equal(d.congViec.filter((x) => x.tieuDe === 'Vệ sinh nhà ăn').length, 4, 'tải lại không sinh trùng');
  b.setNow('2026-10-12T03:00:00Z');                      // Thứ Hai tuần sau
  d = ok(b.call('data', {}, b.ql));
  assert.deepEqual(d.congViec.filter((x) => x.tieuDe === 'Kiểm tra bình chữa cháy').map((x) => x.han).sort(), ['2026-10-05', '2026-10-12']);
  // Tắt rồi bật lại sau 5 ngày: không sinh bù những ngày đã tắt
  const vl = d.viecLap.find((x) => x.tieuDe === 'Vệ sinh nhà ăn');
  ok(b.call('saveRecurring', Object.assign({}, vl, { hoatDong: false }), b.ql));
  b.setNow('2026-10-17T03:00:00Z');
  ok(b.call('saveRecurring', Object.assign({}, vl, { hoatDong: true }), b.ql));
  d = ok(b.call('data', {}, b.ql));
  const sau = d.congViec.filter((x) => x.tieuDe === 'Vệ sinh nhà ăn' && x.han > '2026-10-12').map((x) => x.han);
  assert.deepEqual(sau, ['2026-10-17']);
  // Hai việc lặp lại tạo liên tiếp phải khác mã: trùng mã thì việc của mẫu sau không được sinh ra
  const vls = ok(b.call('data', {}, b.ql)).viecLap;
  assert.equal(new Set(vls.map((v) => v.id)).size, vls.length, 'mã việc lặp lại không được trùng');
  // Tháng: ngày 31 ở tháng 30 ngày rơi vào ngày cuối tháng
  assert.equal(b.ctx.ngayKhop({ kieu: 'thang', ngay: '31' }, '2026-11-30'), true);
  // Nhắc hằng ngày có mục việc quá hạn
  const t = b.ctx.tomTat('2026-10-17', 3);
  assert.ok(t.cvQua.length > 0);
});

// ===================== Tự dịch Việt ↔ Trung =====================
test('tự dịch: dịch khi lưu (Việt → Trung, Trung → Việt), tách "Việt · 中文", sửa tay không bị dịch đè, kết quả / nguyên nhân / lý do cũng dịch', () => {
  const b = setupSC();
  b.ctx.__dichMau.push(['Thay đèn xưởng 2', '更换二车间灯'], ['Đèn xưởng 2 bị cháy', '二车间灯烧坏了'], ['Thay phớt máy bơm', '更换水泵密封圈'],
    ['Đã thay 4 bóng', '已更换4个灯泡'], ['Lỗi điện', '电气故障'], ['Chờ bóng đèn', '等灯泡'], ['Thay đèn xưởng 3', '更换三车间灯']);
  const a = ok(viec(b, b.ql, { tieuDe: 'Thay đèn xưởng 2', moTa: 'Đèn xưởng 2 bị cháy', loai: 'SUA' })).congViec;
  assert.deepEqual([a.tieuDe, a.tieuDeDich, a.moTaDich], ['Thay đèn xưởng 2', '更换二车间灯', '二车间灯烧坏了']);
  // Người Trung gõ tiếng Trung → dịch sang tiếng Việt
  const z = ok(viec(b, b.ql, { tieuDe: '更换水泵密封圈' })).congViec;
  assert.deepEqual([z.tieuDe, z.tieuDeDich], ['更换水泵密封圈', 'Thay phớt máy bơm']);
  // Gõ sẵn hai thứ tiếng → tách đôi, không gọi Google
  let goi = b.ctx.__dich.goi;
  const h = ok(viec(b, b.ql, { tieuDe: 'Lắp quạt · 安装风扇' })).congViec;
  assert.deepEqual([h.tieuDe, h.tieuDeDich, b.ctx.__dich.goi], ['Lắp quạt', '安装风扇', goi]);
  // Chỉ có mã / số → không dịch
  assert.equal(ok(viec(b, b.ql, { tieuDe: 'M001 - 2026' })).congViec.tieuDeDich, '');
  // Chữ lẫn hai thứ tiếng (tên máy tiếng Trung) không tự dịch; app gửi kèm bản dịch điền sẵn thì dùng
  goi = b.ctx.__dich.goi;
  assert.equal(ok(viec(b, b.ql, { tieuDe: 'Bảo dưỡng 喷印机 VKY01', loai: 'BD' })).congViec.tieuDeDich, '');
  const bd = ok(viec(b, b.ql, { tieuDe: 'Bảo dưỡng 喷印机 VKY01', tieuDeDich: '保养 喷印机 VKY01', loai: 'BD' })).congViec;
  assert.deepEqual([bd.tieuDe, bd.tieuDeDich, b.ctx.__dich.goi], ['Bảo dưỡng 喷印机 VKY01', '保养 喷印机 VKY01', goi]);
  // Sửa hạn, không đổi chữ → giữ bản dịch, không gọi Google lại
  goi = b.ctx.__dich.goi;
  const sua = (more) => ok(viec(b, b.ql, Object.assign({ id: a.id, tieuDe: 'Thay đèn xưởng 2', moTa: 'Đèn xưởng 2 bị cháy', loai: 'SUA' }, more))).congViec;
  assert.equal(sua({ han: '2026-10-07' }).tieuDeDich, '更换二车间灯');
  assert.equal(b.ctx.__dich.goi, goi);
  // Sửa tay bản dịch → dùng bản sửa tay; lần sửa sau không bị dịch đè
  assert.equal(sua({ tieuDeDich: '更换2号车间照明灯' }).tieuDeDich, '更换2号车间照明灯');
  assert.equal(sua({ han: '2026-10-08' }).tieuDeDich, '更换2号车间照明灯');
  // Gửi bản dịch rỗng = nhờ dịch lại; đổi chữ gốc → dịch lại
  assert.equal(sua({ tieuDeDich: '' }).tieuDeDich, '更换二车间灯');
  assert.equal(sua({ tieuDe: 'Thay đèn xưởng 3' }).tieuDeDich, '更换三车间灯');
  // Lý do tạm hoãn, kết quả, nguyên nhân được dịch
  const kt = ok(b.call('data', {}, b.ql)).nhanVien.find((n) => n.maNV === 'NV003');
  ok(b.call('assignTasks', { ids: [a.id], uidLam: kt.id }, b.ql));
  const hn = ok(buocCV(b, b.kt, a.id, 'hoan', { ghiChu: 'Chờ bóng đèn' })).congViec;
  assert.equal(hn.nhatKy[hn.nhatKy.length - 1].gcDich, '等灯泡');
  const xg = ok(buocCV(b, b.kt, a.id, 'xong', { ketQua: 'Đã thay 4 bóng', nguyenNhan: 'Lỗi điện' })).congViec;
  assert.deepEqual([xg.ketQuaDich, xg.nguyenNhanDich], ['已更换4个灯泡', '电气故障']);
  // Đọc được bản dịch trực tiếp trên sheet
  const H = b.ctx.BANG.CongViec, row = b.ctx.docTho('CongViec').find((r) => r[0] === a.id);
  assert.deepEqual([row[H.indexOf('TieuDeDich')], row[H.indexOf('KetQuaDich')]], ['更换三车间灯', '已更换4个灯泡']);
  // Tin Telegram giao việc có cả hai thứ tiếng
  ok(b.call('notifySave', { tgToken: '123:abc', tgChat: '-100123', tgBat: true }, b.ad));
  b.ctx.__net.log.length = 0;
  ok(viec(b, b.ql, { tieuDe: 'Thay phớt máy bơm', uidLam: kt.id }));
  assert.match(String(b.ctx.__net.log.find((l) => /sendMessage/.test(l.url)).opt.payload), /Thay phớt máy bơm · 更换水泵密封圈/);
});

test('báo tin WeChat Work: chỉ nhận webhook robot nhóm, gửi Markdown, chạy song song với Telegram', () => {
  const b = setupSC();
  const WW = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=abc123def456';
  const kt = ok(b.call('data', {}, b.ql)).nhanVien.find((n) => n.maNV === 'NV003');

  // Địa chỉ lạ thì không nhận (không cho gửi dữ liệu nhà máy đi chỗ khác)
  err(b.call('notifySave', { wwUrl: 'https://vidu.com/hook?key=abc123def456' }, b.ad), 'WW_URL_SAI');
  err(b.call('notifySave', { wwUrl: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send' }, b.ad), 'WW_URL_SAI');
  // Bật mà chưa có địa chỉ cũng không cho lưu
  err(b.call('notifySave', { wwBat: true }, b.ad), 'WW_CHUA_DU');

  const c = ok(b.call('notifySave', { wwUrl: WW, wwTen: 'Tổ bảo trì 维修组', wwBat: true }, b.ad));
  assert.equal(c.wwBat, true);
  assert.equal(c.wwCo, true);
  assert.equal(c.wwTen, 'Tổ bảo trì 维修组');
  assert.equal(c.wwUrl, undefined, 'không trả địa chỉ đầy đủ về app');

  // Giao việc: tin vào nhóm WeChat Work, đổi thẻ HTML sang Markdown
  b.ctx.__net.log.length = 0;
  ok(viec(b, b.ql, { tieuDe: 'Thay phớt máy bơm', uidLam: kt.id }));
  const g = b.ctx.__net.log.find((l) => /qyapi\.weixin\.qq\.com/.test(l.url));
  assert.ok(g, 'có gửi vào WeChat Work');
  const body = JSON.parse(g.opt.payload);
  assert.equal(body.msgtype, 'markdown');
  assert.match(body.markdown.content, /\*\*GIAO VIỆC · 派工\*\*/, 'thẻ <b> đổi thành Markdown');
  assert.doesNotMatch(body.markdown.content, /<b>|<\/b>|&amp;/, 'không còn thẻ HTML');

  // Bật cả hai kênh thì cả hai cùng nhận
  ok(b.call('notifySave', { tgToken: '123:abc', tgChat: '-100123', tgBat: true }, b.ad));
  b.ctx.__net.log.length = 0;
  ok(viec(b, b.ql, { tieuDe: 'Tra dầu băng tải', uidLam: kt.id }));
  assert.equal(b.ctx.__net.log.filter((l) => /sendMessage/.test(l.url)).length, 1);
  assert.equal(b.ctx.__net.log.filter((l) => /qyapi\.weixin\.qq\.com/.test(l.url)).length, 1);

  // Gửi thử báo trạng thái từng kênh
  const thu = ok(b.call('notifyTest', {}, b.ad));
  assert.equal(thu.ww, 'ok');
  assert.equal(thu.tg, 'ok');

  // WeChat Work báo lỗi thì ghi lại, không làm hỏng việc đang lưu
  b.ctx.__net.reply = (url) => (/qyapi/.test(url) ? { code: 200, body: { errcode: 93000, errmsg: 'invalid webhook url' } } : null);
  const v = ok(viec(b, b.ql, { tieuDe: 'Siết bu lông', uidLam: kt.id }));
  assert.equal(v.congViec.uidLam, kt.id, 'việc vẫn lưu bình thường');
  assert.match(ok(b.call('notifyGet', {}, b.ad)).loi.loi, /93000/);
  b.ctx.__net.reply = null;

  // Xoá địa chỉ thì tắt kênh
  const c2 = ok(b.call('notifySave', { xoaWw: true }, b.ad));
  assert.equal(c2.wwCo, false);
  assert.equal(c2.wwBat, false);
});

test('tự dịch: Google lỗi / hết hạn mức thì việc vẫn lưu, 1 giờ sau tự dịch bù; việc lặp lại dịch một lần ở mẫu', () => {
  const b = setupSC();
  b.ctx.__dichMau.push(['Kiểm tra bình chữa cháy', '检查灭火器'], ['Vệ sinh nhà ăn', '清洁食堂']);
  b.ctx.__dich.loi = true;
  const l = ok(viec(b, b.ql, { tieuDe: 'Kiểm tra bình chữa cháy' })).congViec;
  assert.deepEqual([l.trangThai, l.tieuDeDich], ['CHO_GIAO', '']);
  assert.ok(b.ctx.PropertiesService.getScriptProperties().getProperty('DICH_THIEU'), 'đánh dấu còn thiếu bản dịch');
  b.ctx.__dich.loi = false;
  let d = ok(b.call('data', {}, b.ql));
  assert.equal(d.congViec.find((v) => v.id === l.id).tieuDeDich, '', 'chưa đủ 1 giờ thì chưa dịch bù');
  b.setNow('2026-10-05T04:30:00Z');
  d = ok(b.call('data', {}, b.ql));
  assert.equal(d.congViec.find((v) => v.id === l.id).tieuDeDich, '检查灭火器');
  assert.equal(b.ctx.PropertiesService.getScriptProperties().getProperty('DICH_THIEU'), null, 'dịch xong thì bỏ dấu');
  // Việc lặp lại: dịch ở mẫu một lần, việc sinh ra mỗi ngày dùng lại bản dịch
  const goi = b.ctx.__dich.goi;
  const r = ok(b.call('saveRecurring', { tieuDe: 'Vệ sinh nhà ăn', loai: 'VS', kieu: 'ngay' }, b.ql));
  assert.equal(r.viecLap.tieuDeDich, '清洁食堂');
  assert.equal(r.dsCongViec[0].tieuDeDich, '清洁食堂');
  b.setNow('2026-10-07T03:00:00Z');
  d = ok(b.call('data', {}, b.ql));
  assert.ok(d.congViec.filter((v) => v.lapLai === r.viecLap.id).every((v) => v.tieuDeDich === '清洁食堂'));
  assert.equal(b.ctx.__dich.goi, goi + 1, 'chỉ gọi Google một lần cho mẫu');
  // Xác nhận bảo dưỡng đóng việc bảo dưỡng: kết quả có sẵn hai thứ tiếng
  const kt = d.nhanVien.find((n) => n.maNV === 'NV003');
  ok(viec(b, b.ql, { tieuDe: 'Bảo dưỡng M001', loai: 'BD', ma: 'M001', uidLam: kt.id }));
  const c = ok(b.call('confirm', { ma: 'M001', ngay: '2026-10-07', nguoi: 'Kỹ thuật' }, b.kt)).dsCongViec[0];
  assert.match(c.ketQuaDich, /已确认保养 07\/10\/2026/);
});
test('tự dịch: nâng cấp từ bản cũ thì việc đã ghi trước đó cũng được dịch dần', () => {
  const b = setupSC();
  b.ctx.__dichMau.push(['Thay bóng đèn kho', '更换仓库灯泡']);
  ok(b.call('data', {}, b.ql));
  const id = ok(viec(b, b.ql, { tieuDe: 'Thay bóng đèn kho' })).congViec.id;
  const x = b.ctx.docCongViec().find((v) => v.id === id);
  x.tieuDeDich = ''; b.ctx.suaDong('CongViec', x._r, b.ctx.cvThanhDong(x));    // như việc ghi ở bản 2.3, chưa có cột dịch
  const pr = b.ctx.PropertiesService.getScriptProperties();
  pr.setProperty('NANG_CAP', '2.3.0');
  const d = ok(b.call('data', {}, b.ql));
  assert.equal(d.congViec.find((v) => v.id === id).tieuDeDich, '更换仓库灯泡');
  assert.equal(pr.getProperty('DICH_THIEU'), null, 'dịch hết thì bỏ dấu');
});
test('nhập dữ liệu cũ: tạo tài khoản theo bảng phân công, nhập việc đúng người / hạn / trạng thái, chạy lại không trùng; số điện có đến kỳ 10/10', () => {
  const b = setupSC();
  const kq = b.ctx.nhapDuLieuCu();
  assert.match(kq, /Đã nhập 73 việc, 3 việc sửa chữa, tạo 7 tài khoản/);
  const d = ok(b.call('data', {}, b.ql));
  const nv = (ten) => d.nhanVien.find((n) => n.ten === ten);
  assert.equal(nv('Lê Minh Tiến').maNV, 'V25252');
  assert.equal(nv('Bùi Văn Chung').vaiTro, 'quanly');
  assert.ok(nv('吴建杰') && nv('Nguyễn Tuấn').maNV.startsWith('NV'));
  const cu = d.congViec.filter((x) => /^CVCU/.test(x.id));
  assert.equal(cu.length, 73);
  const dem = (tt) => cu.filter((x) => x.trangThai === tt).length;
  assert.deepEqual([dem('DONG'), dem('DANG_LAM'), dem('TAM_HOAN')], [59, 7, 7]);
  const v1 = cu.find((x) => x.id === 'CVCU001');
  assert.equal(v1.nguoiLam, 'Bùi Văn Vân');
  assert.deepEqual(v1.uidPhu, [nv('Lê Minh Tiến').id]);
  assert.equal(v1.han, '2026-07-25');
  // Tên việc viết sẵn hai thứ tiếng (xuống dòng) được tách đôi
  const v40 = cu.find((x) => x.id === 'CVCU040');
  assert.match(v40.tieuDe, /^Thay cảm biến đếm/); assert.match(v40.tieuDeDich, /^更换 VKY18/);
  const sc = d.congViec.filter((x) => /^CVSC/.test(x.id));
  assert.equal(sc.length, 3);
  assert.deepEqual([sc[1].nguoiLam, sc[1].phutDung, sc[1].nguoiKiemTra, sc[1].linhKien[0].quyCach], ['Đỗ Văn Hồng', 20, 'Bùi Văn Chung', '32A 3P']);
  // Người mới đăng nhập được bằng mã NV + PIN in ở nhật ký
  // Chạy lại: không tạo trùng
  assert.match(b.ctx.nhapDuLieuCu(), /Đã nhập 0 việc, 0 việc sửa chữa, tạo 0 tài khoản/);
  // Số điện: có kỳ 10/10/2026
  b.ctx.PropertiesService.getScriptProperties().deleteProperty('NHAP_EXCEL');
  b.ctx.nhapSoDienExcel(true);
  const d2 = ok(b.call('data', {}, b.ql));
  assert.ok(d2.chiSo.some((x) => x.ky === '2026-10-10'), 'có số điện kỳ 10/10');
});
test('chuyền sản xuất: nâng cấp tạo 16 chuyền từ sổ cái, xếp máy in phun vào đúng chuyền; đổi chuyền của máy; sửa thông tin chuyền', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  let d = ok(b.call('data', {}, ql));
  assert.equal(d.chuyen.length, 16);
  const v16 = d.chuyen.find((c) => c.ma === 'VKY16');
  assert.equal(v16.maTaiSan, 'VKYC4(16)');
  assert.match(v16.ngaySX, /05\/2023/);
  const may = (ten) => d.may.find((m) => m.ten === ten);
  assert.equal(may('喷印机 VKY01').chuyen, 'VKY01');
  assert.equal(may('喷印机 VKY16').chuyen, 'VKY16');
  assert.equal(may('Máy hút bụi VKY01').chuyen, 'VKY01', 'máy hút bụi cũng vào chuyền cùng số');
  assert.equal(may('Máy hút bụi VKY17').chuyen, 'VKY17');
  assert.equal(may('打包机Máy đóng bao 01').chuyen, '', 'máy khác không tự xếp');
  // Đổi chuyền của một máy; mã chuyền sai thì báo lỗi
  const hb = may('Máy hút bụi VKY02');
  const sua = (more) => b.call('saveMachine', Object.assign({ ma: hb.ma, ten: hb.ten, nhom: hb.nhom, chuKy: hb.chuKy, hanKeTiep: hb.hanKeTiep }, more), ql);
  assert.equal(ok(sua({ chuyen: 'VKY03' })).may.chuyen, 'VKY03');
  assert.equal(ok(sua({ chuyen: '' })).may.chuyen, '', 'bỏ khỏi chuyền');
  err(sua({ chuyen: 'VKY99' }), 'KHONG_CO_CHUYEN');
  // Sửa thông tin chuyền: Quản lý được, kỹ thuật không
  assert.equal(ok(b.call('saveLine', { ma: 'VKY01', ghiChu: 'Thay dao cắt 10/2026' }, ql)).chuyen.ghiChu, 'Thay dao cắt 10/2026');
  err(b.call('saveLine', { ma: 'VKY01', ghiChu: 'x' }, kt), 'KHONG_QUYEN');
  // Chạy lại không tạo trùng, không đè máy đã xếp
  b.ctx.napChuyen();
  d = ok(b.call('data', {}, ql));
  assert.equal(d.chuyen.length, 16);
  assert.equal(d.chuyen.find((c) => c.ma === 'VKY01').ghiChu, 'Thay dao cắt 10/2026');
});
test('ghi sửa chữa: lưu luôn thành việc đã xong, 3 mục nhiều dòng có tiếng Trung, ngày lùi được, kỹ thuật tự ghi là người xử lý', () => {
  const b = setupSC();
  b.ctx.__dichMau.push(['SAT260 thay cuộn thì in lệch', 'SAT260换料印花跑位'], ['Sức căng quá lớn\nVạch màu lệch', '张力过紧\n色标偏差'], ['Chỉnh sức căng', '调整张力']);
  const d0 = ok(b.call('data', {}, b.ql)), hong = d0.nhanVien.find((n) => n.maNV === 'NV003');
  const r = ok(b.call('saveRepair', { moTa: 'SAT260 thay cuộn thì in lệch', nguyenNhan: 'Sức căng quá lớn\nVạch màu lệch', ketQua: 'Chỉnh sức căng',
    ma: 'M001', ngay: '2026-10-03', uidLam: hong.id, gioDung: 1.5, linhKien: 'Lọc mực\nGioăng' }, b.ql, 'op-sc-1')).congViec;
  assert.deepEqual([r.trangThai, r.loai, r.canKiemTra, r.han, r.lucXong.slice(0, 10), r.phutDung, r.nguoiLam], ['DONG', 'SUA', false, '2026-10-03', '2026-10-03', 90, 'Kỹ thuật']);
  assert.deepEqual([r.tieuDeDich, r.nguyenNhan, r.nguyenNhanDich, r.ketQuaDich], ['SAT260换料印花跑位', 'Sức căng quá lớn\nVạch màu lệch', '张力过紧\n色标偏差', '调整张力']);
  assert.deepEqual(r.linhKien.map((k) => k.ten), ['Lọc mực', 'Gioăng']);
  // Gửi lại cùng opId không tạo trùng
  assert.equal(ok(b.call('saveRepair', { moTa: 'x', ketQua: 'y', nguyenNhan: 'z', ma: 'M001', uidLam: b.uKT }, b.ql, 'op-sc-1')).congViec.id, r.id);
  // Kỹ thuật tự ghi: mặc định là người xử lý; thiếu mô tả / kết quả thì báo lỗi; ngày tương lai bị chặn
  const k = ok(b.call('saveRepair', { moTa: 'Máy kêu to', ketQua: 'Siết bu lông', nguyenNhan: 'Bu lông lỏng', ma: 'M001' }, b.kt)).congViec;
  assert.deepEqual([k.trangThai, k.nguoiLam], ['DONG', 'Kỹ thuật']);
  // Năm mục bắt buộc: mô tả, kết quả, nguyên nhân, thiết bị, người làm.
  // Chặn ở máy chủ nữa vì bản ghi lưu lúc mất mạng không đi qua phần kiểm tra của app.
  const sc5 = { moTa: 'x', ketQua: 'y', nguyenNhan: 'z', ma: 'M001' };
  const bo = (k) => { const o = Object.assign({}, sc5); delete o[k]; return o; };
  err(b.call('saveRepair', bo('moTa'), b.kt), 'CAN_MO_TA');
  err(b.call('saveRepair', bo('ketQua'), b.kt), 'CAN_KET_QUA');
  err(b.call('saveRepair', bo('nguyenNhan'), b.kt), 'CAN_NGUYEN_NHAN');
  err(b.call('saveRepair', bo('ma'), b.kt), 'CAN_MAY');
  err(b.call('saveRepair', sc5, b.ql), 'CAN_NGUOI_LAM', 'Quản lý ghi hộ thì phải chọn người làm');
  ok(b.call('saveRepair', sc5, b.kt));
  err(b.call('saveRepair', Object.assign({ ngay: '2026-12-01' }, sc5), b.kt), 'NGAY_SAI');
});

test('ghi sửa chữa: linh kiện thay có mã kho và số lượng; kho đã có thì thêm vào danh sách của máy, gõ tay thì không', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  const d0 = ok(b.call('data', {}, ql));
  const kho = ok(b.call('catalog', {}, ql));
  const coSan = (kho.kho && kho.kho.ds ? kho.kho.ds : kho.ds || []).filter((x) => x.ten && !x.an)[0];
  assert.ok(coSan, 'kho mẫu có linh kiện');
  const truoc = d0.may.find((m) => m.ma === 'M038').linhKien.length;
  const r = ok(b.call('saveRepair', {
    moTa: 'Máy nén khí rò dầu', ketQua: 'Thay gioăng', nguyenNhan: 'Gioăng chai cứng',
    uidLam: d0.nhanVien.find((n) => n.maNV === 'NV003').id, ma: 'M038', ngay: '2026-10-14',
    linhKien: [
      { id: 'LKNEW1', ten: coSan.ten, quyCach: coSan.qc || '', dv: coSan.dv || '', sl: 2, loai: 'THAY', maKho: coSan.ma },
      { id: 'LKNEW2', ten: 'Gioăng chế bằng tay ngoài kho', quyCach: '', dv: 'cái', sl: 1, loai: 'THAY' }
    ]
  }, ql)).congViec;
  // Bản ghi giữ đủ cả hai, có số lượng
  assert.deepEqual(r.linhKien.map((k) => k.sl), [2, 1]);
  assert.equal(r.linhKien[0].maKho, coSan.ma, 'linh kiện chọn từ kho giữ mã kho');
  // Danh sách linh kiện của máy: chỉ nhận thứ kho đã có
  const may = ok(b.call('data', {}, ql)).may.find((m) => m.ma === 'M038');
  const ten = may.linhKien.map((k) => k.ten);
  assert.equal(may.linhKien.length, truoc + 1, 'chỉ thêm một linh kiện vào danh sách của máy');
  assert.ok(ten.includes(coSan.ten), 'linh kiện có sẵn trong kho được thêm vào máy');
  assert.ok(!ten.includes('Gioăng chế bằng tay ngoài kho'), 'linh kiện gõ tay kho chưa có thì không thêm vào máy');
  // Dạng chữ nhiều dòng của bản cũ vẫn nhận được (bản ghi ngoại tuyến từ app cũ)
  const cu = ok(b.call('saveRepair', { moTa: 'x', ketQua: 'y', nguyenNhan: 'z',
    uidLam: d0.nhanVien.find((n) => n.maNV === 'NV003').id, ma: 'M038', linhKien: 'Lọc mực\nGioăng' }, ql)).congViec;
  assert.deepEqual(cu.linhKien.map((k) => k.ten), ['Lọc mực', 'Gioăng']);
});

test('mã hiển thị: tự đặt cho chuyền và máy, không trùng, đổi lại hoặc xoá được; mã hệ thống giữ nguyên', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  let d = ok(b.call('data', {}, ql));
  const ch = ok(b.call('saveLine', { ma: 'VKY01', maHT: 'H2506' }, ql)).chuyen;
  assert.equal(ch.ma, 'VKY01'); assert.equal(ch.maHT, 'H2506');
  const m = d.may.find((x) => x.ten === '喷印机 VKY16');
  const sua = (maHT, x = m) => b.call('saveMachine', { ma: x.ma, ten: x.ten, nhom: x.nhom, chuKy: x.chuKy, hanKeTiep: x.hanKeTiep, maHT }, ql);
  assert.equal(ok(sua('QTN-16')).may.maHT, 'QTN-16');
  const khac = d.may.find((x) => x.ma !== m.ma);
  err(sua('h2506', khac), 'MA_HT_TRUNG');
  err(sua('qtn-16', khac), 'MA_HT_TRUNG');
  err(sua(m.ma, khac), 'MA_HT_TRUNG');
  err(b.call('saveLine', { ma: 'VKY02', maHT: 'QTN-16' }, ql), 'MA_HT_TRUNG');
  err(sua('<b>', khac), 'MA_HT_SAI');
  assert.equal(ok(sua('QTN-16')).may.maHT, 'QTN-16', 'lưu lại chính mã của mình không báo trùng');
  d = ok(b.call('data', {}, ql));
  const m2 = d.may.find((x) => x.ma === m.ma);
  assert.equal(m2.maHT, 'QTN-16'); assert.equal(m2.chuyen, 'VKY16');
  assert.equal(d.chuyen.find((c) => c.ma === 'VKY01').maHT, 'H2506');
  // Sửa máy mà không gửi maHT (app cũ) thì giữ nguyên
  assert.equal(ok(b.call('saveMachine', { ma: m.ma, ten: m.ten, nhom: m.nhom, chuKy: m.chuKy, hanKeTiep: m.hanKeTiep }, ql)).may.maHT, 'QTN-16');
  assert.equal(ok(sua('')).may.maHT, '', 'xoá mã hiển thị');
});

test('mã máy kiểu mới: chữ loại + 2 số chuyền + 3 số thứ tự; bảng chữ loại không đổi mã đã có; máy mới tự lấy mã', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  let d = ok(b.call('data', {}, ql));
  const HB = 'Máy hút bụi · 吸尘器', BN = 'Bơm nước · 水泵';
  const hb = d.may.filter((x) => x.nhom === HB);
  assert.ok(hb.length >= 3);
  err(b.call('saveMaLoai', { maLoai: { [HB]: 'H' } }, kt), 'KHONG_QUYEN');
  err(b.call('saveMaLoai', { maLoai: { [HB]: '01' } }, ql), 'MA_LOAI_SAI');
  err(b.call('saveMaLoai', { maLoai: { [HB]: 'HH' } }, ql), 'MA_LOAI_SAI');
  err(b.call('saveMaLoai', { maLoai: { [HB]: '01' }, gan: [{ ma: hb[0].ma, maHT: 'M01001' }] }, ql), 'MA_LOAI_SAI', 'app cũ gửi kế hoạch đổi mã: từ chối');
  const r = ok(b.call('saveMaLoai', { maLoai: { [HB]: 'h', [BN]: 'W' } }, ql));
  assert.equal(r.doiMa, 0);
  assert.deepEqual(r.caiDat.maLoai, { [HB]: 'H', [BN]: 'W' });
  d = ok(b.call('data', {}, ql));
  hb.forEach((m) => { const x = d.may.find((y) => y.ma === m.ma); assert.equal(x.maHT, m.maHT, 'mã đã có không đổi'); });
  assert.deepEqual(d.caiDat.maLoai, { [HB]: 'H', [BN]: 'W' }, 'app nhận bảng chữ loại');
  // Máy mới thêm bằng form: chữ loại + số chuyền + số kế tiếp; mã hiển thị để trống (gõ tay theo quy cách công ty)
  const add = (x) => ok(b.call('saveMachine', Object.assign({ chuKy: 30, hanKeTiep: '2026-11-01' }, x), ql)).may;
  const a1 = add({ ten: 'Máy hút bụi VKY01 mới', nhom: HB, chuyen: 'VKY01' });
  assert.equal(a1.ma, 'H01001'); assert.equal(a1.maHT, '');
  assert.equal(add({ ten: 'Máy hút bụi VKY01 mới 2', nhom: HB, chuyen: 'VKY01' }).ma, 'H01002');
  assert.equal(add({ ten: 'Máy hút bụi lẻ', nhom: HB }).ma, 'H00001', 'không thuộc chuyền: 00');
  assert.equal(add({ ten: 'Máy xếp hàng thử', nhom: HB, chuyen: 'VKY02', chuMa: 'x' }).ma, 'X02001', 'chữ đầu mã gõ ở form');
  assert.equal(add({ ten: 'Máy chữ sai', nhom: HB, chuMa: '1' }).ma, 'H00002', 'chữ sai thì lấy chữ của loại');
  // Nhập từ file: hai máy mới loại Bơm nước → W00001, W00002
  const nh = ok(b.call('importMachines', { rows: [{ ten: 'Bơm A', nhom: BN }, { ten: 'Bơm B', nhom: BN }] }, ql));
  assert.equal(nh.them, 2);
  assert.deepEqual(nh.dsMay.filter((x) => x.ten === 'Bơm A' || x.ten === 'Bơm B').map((x) => x.ma).sort(), ['W00001', 'W00002']);
  // Loại chưa có chữ và chưa máy nào mã kiểu mới: chữ M
  assert.equal(add({ ten: 'Máy lạ', nhom: 'Loại chưa có mã', chuKy: 0 }).ma, 'M00001');
  // Máy đã xoá vẫn giữ số: máy sau không lấy lại số đó
  ok(b.call('deleteMachines', { ma: ['H00002'] }, ql));
  assert.equal(add({ ten: 'Máy hút bụi lẻ 3', nhom: HB }).ma, 'H00003');
});

test('sửa chữa / nghiệm thu ghi được quạt nào trong bản ghi quạt gió gộp của chuyền (DvMay)', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  const ct = (n) => Array.from({ length: n }, (_, i) => ({ cot: [['Tên', 'Quạt số ' + (i + 1)], ['Công suất (kW)', String(10 + i)]] }));
  const nh = ok(b.call('importMachines', { rows: [{ ten: 'Quạt gió chuyền VKY01 (3 quạt)', nhom: 'Quạt gió · 风机', chuyen: 'VKY01', chiTiet: ct(3) }] }, ql));
  const q = nh.dsMay.find((x) => x.ten.indexOf('Quạt gió chuyền VKY01') === 0);
  const kt = b.login('NV003', '333333');
  const r = ok(b.call('saveRepair', { moTa: 'Quạt kêu to', nguyenNhan: 'Mòn vòng bi', ketQua: 'Thay vòng bi', ma: q.ma, dvMay: 'Quạt số 2', linhKien: [] }, kt));
  assert.equal(r.congViec.dvMay, 'Quạt số 2');
  assert.equal(r.congViec.ma, q.ma, 'bản ghi sửa chữa gắn đúng bản ghi quạt gió, không quy về chuyền');
  const d = ok(b.call('data', {}, ql));
  assert.equal(d.congViec.find((x) => x.id === r.congViec.id).dvMay, 'Quạt số 2', 'đọc lại còn nguyên');
  const nt = ok(b.call('saveAccept', { ma: q.ma, tenTB: 'Quạt gió chuyền VKY01 · Quạt số 3', dvMay: 'Quạt số 3', truoc: { chung: {}, muc: {}, ky: {} } }, ql));
  assert.equal(nt.nghiemThu.dvMay, 'Quạt số 3');
  // Sửa biên bản mà app cũ không gửi dvMay thì giữ nguyên
  const nt2 = ok(b.call('saveAccept', { id: nt.nghiemThu.id, ma: q.ma, tenTB: 'Quạt gió chuyền VKY01 · Quạt số 3' }, ql));
  assert.equal(nt2.nghiemThu.dvMay, 'Quạt số 3');
});

test('thêm / sửa / chuyển chuyền / bỏ một quạt ngay trong app: vẫn gộp theo chuyền, mã giữ nguyên, lịch sử đi theo quạt', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const G = 'Quạt gió · 风机';
  const ct = (n, kw) => Array.from({ length: n }, (_, i) => ({ cot: [['Tên', 'Quạt số ' + (i + 1)], ['Công suất (kW)', String(kw)]] }));
  ok(b.call('importMachines', { rows: [
    { ten: 'Quạt gió chuyền VKY01 (2 quạt)', nhom: G, chuyen: 'VKY01', chiTiet: ct(2, 15), thongSo: [['Số quạt', '2'], ['Tổng công suất', '30']] },
    { ten: 'Quạt gió chưa gắn chuyền (1 quạt)', nhom: G, chiTiet: ct(1, 11) }] }, ql));
  ok(b.call('unitCodes', { nhom: G, maLoai: 'Q' }, ql));
  let d = ok(b.call('data', {}, ql));
  const v1 = d.may.find((x) => x.chuyen === 'VKY01' && x.nhom === G), dp = d.may.find((x) => x.ten.indexOf('chưa gắn') > 0);
  const dvTen = (m) => m.chiTiet.map((c) => c.cot.find((k) => k[0] === 'Tên')[1]);
  const dvMa = (m) => m.chiTiet.map((c) => (c.cot.find((k) => k[0] === 'Mã máy') || [])[1]);
  assert.deepEqual(dvMa(v1), ['Q01001', 'Q01002']); assert.deepEqual(dvMa(dp), ['Q00001']);

  // Kỹ thuật không được thêm
  err(b.call('saveUnit', { nhom: G, chuyen: 'VKY01', cot: [] }, kt), 'KHONG_QUYEN');
  // Thêm quạt vào VKY01: tên tự đặt số kế tiếp, mã kế tiếp, tên bản ghi và thông số cập nhật
  let r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY01', cot: [['Công suất (kW)', '22'], ['Mã máy', 'GIA']] }, ql));
  assert.deepEqual(r.donVi, { ma: v1.ma, i: 2, maDV: 'Q01003', ten: 'Quạt số 3' });
  let m = r.dsMay.find((x) => x.ma === v1.ma);
  assert.equal(m.ten, 'Quạt gió chuyền VKY01 (3 quạt)');
  assert.deepEqual(m.thongSo, [['Số quạt', '3'], ['Tổng công suất', '52']]);
  assert.equal(m.chiTiet[2].cot.filter((k) => k[0] === 'Mã máy').length, 1, 'không nhận mã gõ tay trong thông số');
  err(b.call('saveUnit', { nhom: G, chuyen: 'VKY01', ten: 'quạt số 1', cot: [] }, ql), 'TEN_TRUNG_DV');
  err(b.call('saveUnit', { nhom: G, chuyen: 'KHONGCO', cot: [] }, ql), 'KHONG_CO_CHUYEN');

  // Chuyền chưa có quạt: tự tạo bản ghi gộp, không bảo dưỡng
  r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY02', ten: 'Quạt hút bụi số 1', cot: [['Công suất (kW)', '30']] }, ql));
  const v2 = r.dsMay[0];
  assert.equal(v2.ten, 'Quạt gió · 风机 chuyền VKY02 (1 quạt)'); assert.equal(v2.chuyen, 'VKY02'); assert.equal(v2.chuKy, 0); assert.equal(v2.hoatDong, true);
  assert.equal(v2.ma, 'Q02000', 'bản ghi gộp của chuyền mới lấy số 000'); assert.equal(r.donVi.maDV, 'Q02001');

  // Quạt dự phòng có lịch sử sửa → lắp lên VKY01: mã giữ, lịch sử đi theo, bản ghi dự phòng rỗng thì ngừng theo dõi
  const sc = ok(b.call('saveRepair', { moTa: 'Kêu', nguyenNhan: 'Vòng bi', ketQua: 'Thay', ma: dp.ma, dvMay: 'Quạt số 1', linhKien: [] }, kt)).congViec;
  const nt = ok(b.call('saveAccept', { ma: dp.ma, tenTB: 'Quạt dự phòng', dvMay: 'Quạt số 1', truoc: { chung: { tenTB: 'x' }, muc: {}, ky: {} } }, ql)).nghiemThu;
  err(b.call('saveUnit', { ma: dp.ma, i: 0, xoa: true }, ql), 'CON_LICH_SU');
  r = ok(b.call('saveUnit', { ma: dp.ma, i: 0, chuyen: 'VKY01', cot: [['Công suất (kW)', '11']] }, ql));
  assert.deepEqual(r.donVi, { ma: v1.ma, i: 3, maDV: 'Q00001', ten: 'Quạt số 4' }, 'đổi chuyền: mã giữ nguyên để tem QR đã dán vẫn đúng');
  assert.equal(r.dsMay.find((x) => x.ma === dp.ma).hoatDong, false);
  assert.equal(r.dsMay.find((x) => x.ma === dp.ma).ten, 'Quạt gió chưa gắn chuyền (0 quạt)');
  assert.equal(r.dsMay.find((x) => x.ma === v1.ma).ten, 'Quạt gió chuyền VKY01 (4 quạt)');
  assert.deepEqual([r.dsCongViec[0].id, r.dsCongViec[0].ma, r.dsCongViec[0].dvMay], [sc.id, v1.ma, 'Quạt số 4'], 'lịch sử sửa chữa đi theo quạt');
  assert.deepEqual([r.dsNghiemThu[0].id, r.dsNghiemThu[0].ma, r.dsNghiemThu[0].dvMay], [nt.id, v1.ma, 'Quạt số 4']);
  // Tháo xuống dự phòng lại: bản ghi dự phòng cũ hoạt động lại
  r = ok(b.call('saveUnit', { ma: v1.ma, i: 3, chuyen: '', ten: 'Quạt số 1', cot: [] }, ql));
  assert.equal(r.donVi.ma, dp.ma); assert.equal(r.donVi.maDV, 'Q00001');
  assert.equal(r.dsMay.find((x) => x.ma === dp.ma).hoatDong, true);
  // Sửa tên tại chỗ: lịch sử đổi tên theo
  r = ok(b.call('saveUnit', { ma: dp.ma, i: 0, chuyen: '', ten: 'Quạt DP 1', cot: [] }, ql));
  assert.equal(r.dsCongViec[0].dvMay, 'Quạt DP 1');
  // Bỏ quạt thêm nhầm (chưa có lịch sử)
  r = ok(b.call('saveUnit', { ma: v1.ma, i: 2, xoa: true }, ql));
  m = r.dsMay[0];
  assert.deepEqual(dvTen(m), ['Quạt số 1', 'Quạt số 2']); assert.equal(m.ten, 'Quạt gió chuyền VKY01 (2 quạt)');
  // Không có mã nào trùng
  d = ok(b.call('data', {}, ql));
  const tatCa = d.may.flatMap((x) => (x.chiTiet || []).map((c) => (c.cot.find((k) => k[0] === 'Mã máy') || [])[1]).filter(Boolean));
  assert.equal(new Set(tatCa).size, tatCa.length);
});

test('thêm / chuyển máy theo chuyền dùng được cho mọi nhóm có bản ghi gộp (vd máy keo); dịch tên hàng cho phiếu đặt mua', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const G = 'Máy keo · 热熔胶机';
  ok(b.call('importMachines', { rows: [{ ten: 'Máy keo chuyền VKY01 (2 máy)', nhom: G, chuyen: 'VKY01',
    chiTiet: [{ cot: [['Tên', 'Máy keo số 1'], ['Model', 'TEST-A']] }, { cot: [['Tên', 'Máy keo số 2'], ['Model', 'TEST-A']] }], thongSo: [['Số máy', '2']] }] }, ql));
  err(b.call('saveUnit', { chuyen: 'VKY01', cot: [] }, ql), 'KHONG_CO');
  let r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY01', cot: [['Model', 'TEST-B']] }, ql));
  assert.equal(r.donVi.ten, 'Máy keo số 3', 'tên theo kiểu đang dùng trong loại');
  assert.equal(r.dsMay[0].ten, 'Máy keo chuyền VKY01 (3 máy)');
  assert.deepEqual(r.dsMay[0].thongSo, [['Số máy', '3']]);
  r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY02', cot: [] }, ql));
  assert.equal(r.dsMay[0].ten, 'Máy keo · 热熔胶机 chuyền VKY02 (1 máy)', 'chuyền mới: bản ghi gộp tự tạo, đếm bằng "máy"');
  assert.equal(r.donVi.ten, 'Máy keo số 1');
  // Dịch tên hàng chưa có mã (phiếu đặt mua): mọi tài khoản đăng nhập
  b.ctx.__dichMau.push(['Cảm biến quang', '光电传感器']);
  assert.deepEqual(ok(b.call('translate', { ds: ['Cảm biến quang', ''] }, kt)).dich, ['光电传感器', '']);
});

test('điểm danh: Quản lý ghi nghỉ phép / không phép / ốm / đi muộn; chỉ lưu ngoại lệ; nhân viên xem được, không sửa được', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const d0 = ok(b.call('data', {}, ql)), uid = d0.nhanVien.find((x) => x.maNV === 'NV004').id, uid2 = d0.nhanVien.find((x) => x.maNV === 'NV005').id;
  err(b.call('attendanceSet', { ngay: '2026-11-25', tt: { [uid]: 'P' } }, kt), 'KHONG_QUYEN');
  err(b.call('attendanceSet', { ngay: '2026-13-40', tt: {} }, ql), 'NGAY_SAI');
  // Ngày thường: X là mặc định nên không lưu; mã lạ / người lạ bị bỏ
  let r = ok(b.call('attendanceSet', { ngay: '2026-11-25', tt: { [uid]: 'p', [uid2]: 'M', U999: 'P', [ql.id || 'x']: 'ZZ', NV003: 'X' } }, ql)).diemDanh;
  assert.deepEqual(r.tt, { [uid]: 'P', [uid2]: 'M' });
  // Về sớm (VS, v2.112): ngày thường nhận như Đi muộn, chữ thường cũng nhận
  assert.deepEqual(ok(b.call('attendanceSet', { ngay: '2026-11-23', tt: { [uid]: 'vs', [uid2]: 'VS' } }, ql)).diemDanh.tt, { [uid]: 'VS', [uid2]: 'VS' }, 'ngày thường nhận về sớm');
  assert.equal(r.ngay, '2026-11-25');
  // Chủ nhật: mặc định nghỉ tuần, đi làm thì ghi X; TC (tăng ca Chủ nhật) chỉ nhận ngày Chủ nhật
  r = ok(b.call('attendanceSet', { ngay: '2026-11-22', tt: { [uid]: 'X', [uid2]: 'TC' } }, ql)).diemDanh;
  assert.deepEqual(r.tt, { [uid]: 'X', [uid2]: 'TC' });
  assert.deepEqual(ok(b.call('attendanceSet', { ngay: '2026-11-24', tt: { [uid2]: 'TC' } }, ql)).diemDanh.tt, {}, 'ngày thường không nhận TC');
  // Nghỉ lễ (L, v2.77): ngày thường nhận; Chủ nhật đã là ngày nghỉ nên không nhận
  assert.deepEqual(ok(b.call('attendanceSet', { ngay: '2026-11-24', tt: { [uid]: 'l', [uid2]: 'L' } }, ql)).diemDanh.tt, { [uid]: 'L', [uid2]: 'L' }, 'ngày thường nhận nghỉ lễ');
  assert.deepEqual(ok(b.call('attendanceSet', { ngay: '2026-11-22', tt: { [uid]: 'X', [uid2]: 'L' } }, ql)).diemDanh.tt, { [uid]: 'X' }, 'Chủ nhật không nhận nghỉ lễ');
  // Sửa lại cùng ngày: thay cả ngày (một dòng)
  ok(b.call('attendanceSet', { ngay: '2026-11-25', tt: { [uid]: 'KP' } }, ql));
  const dk = ok(b.call('data', {}, kt)).diemDanh;
  assert.deepEqual(dk.filter((x) => x.ngay === '2026-11-25').map((x) => x.tt), [{ [uid]: 'KP' }], 'nhân viên xem được, mỗi ngày một dòng');
  assert.equal(dk.length, 4);
});

test('danh sách điểm danh theo tên: Quản lý lập, giữ ID, nối tài khoản; điểm danh khoá theo người trong danh sách', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const d0 = ok(b.call('data', {}, ql)), tk = d0.nhanVien.find((x) => x.maNV === 'NV005').id;
  err(b.call('attendancePeople', { ds: [{ ten: 'TEST A' }] }, kt), 'KHONG_QUYEN');
  let r = ok(b.call('attendancePeople', { ds: [{ ten: '  TEST   A ', uid: tk, maThe: 'V1' }, { ten: '', uid: tk }, { ten: '测试', uid: 'U-KHONG-CO' }, { id: 'DDCU1', ten: 'TEST C' }],
    boPhan: 'TEST Bảo trì', boPhanZh: '维修' }, ql)).caiDat;
  assert.deepEqual(r.ddNguoi.map((x) => [x.ten, x.uid]), [['TEST A', tk], ['测试', ''], ['TEST C', '']], 'bỏ dòng không tên, tài khoản lạ thì không nối');
  assert.equal(r.ddNguoi[2].id, 'DDCU1', 'giữ ID cũ');
  assert.ok(r.ddNguoi.every((x) => /^DD/.test(x.id)) && new Set(r.ddNguoi.map((x) => x.id)).size === 3, 'ID riêng từng người');
  assert.deepEqual([r.ddBoPhan, r.ddBoPhanZh], ['TEST Bảo trì', '维修']);
  const id = r.ddNguoi[0].id;
  assert.deepEqual(ok(b.call('attendanceSet', { ngay: '2026-11-25', tt: { [id]: 'O', DDKHONGCO: 'P' } }, ql)).diemDanh.tt, { [id]: 'O' }, 'nhận người trong danh sách');
  const dk = ok(b.call('data', {}, kt));
  assert.deepEqual(dk.caiDat.ddNguoi.map((x) => x.ten), ['TEST A', '测试', 'TEST C'], 'nhân viên nhận danh sách để xem');
});

test('danh sách điểm danh: người nghỉ việc (tài khoản đã khoá, hoặc trùng tên tài khoản đã khoá / người trực đã nghỉ) được đánh dấu nghi', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), ad = b.login('NV001', '111111');
  const nv = ok(b.call('data', {}, ql)).nhanVien, a = nv.find((x) => x.maNV === 'NV005'), c = nv.find((x) => x.maNV === 'NV006');
  ok(b.call('saveUser', { id: a.id, ten: a.ten, vaiTro: a.vaiTro, maNV: a.maNV, hoatDong: false }, ad));
  const nt = ok(b.call('data', {}, ql)).nguoiTruc.map((x) => Object.assign({}, x));
  nt[0].hoatDong = false;
  ok(b.call('shiftPeople', { ds: nt.concat([{ ten: 'TEST CON LAM', nhom: 'SX' }]) }, ql));
  const r = ok(b.call('attendancePeople', { ds: [{ ten: 'TEST KHOA', uid: a.id }, { ten: 'TEST CON', uid: c.id }, { ten: a.ten.toUpperCase() },
    { ten: nt[0].ten }, { ten: 'TEST CON LAM' }] }, ql)).caiDat.ddNguoi;
  assert.deepEqual(r.map((x) => !!x.nghi), [true, false, true, true, false], 'trả về ngay khi lưu');
  assert.equal(r[0].uid, a.id, 'vẫn giữ nối với tài khoản đã khoá');
  const d = ok(b.call('data', {}, ql)).caiDat.ddNguoi;
  assert.deepEqual(d.map((x) => !!x.nghi), [true, false, true, true, false], 'tải dữ liệu cũng có');
  assert.equal(r[0].nghiTu, '2026-11-26', 'ghi ngày nghỉ');
  assert.equal(r[1].nghiTu, undefined);
  // Sửa ngày nghỉ ở Danh sách điểm danh thì giữ ngày đã sửa
  const sua = d.map((x) => Object.assign({}, x)); sua[0].nghiTu = '2026-11-20';
  assert.equal(ok(b.call('attendancePeople', { ds: sua }, ql)).caiDat.ddNguoi[0].nghiTu, '2026-11-20');
  assert.equal(ok(b.call('data', {}, ql)).caiDat.ddNguoi[0].nghiTu, '2026-11-20', 'lưu lại');
  ok(b.call('saveUser', { id: a.id, ten: a.ten, vaiTro: a.vaiTro, maNV: a.maNV, hoatDong: true }, ad));
  const d2 = ok(b.call('data', {}, ql)).caiDat.ddNguoi[0];
  assert.deepEqual([!!d2.nghi, d2.nghiTu], [false, undefined], 'mở lại tài khoản thì hiện lại');
});

test('khoá tài khoản thì ghi ngày nghỉ ngay cho người nối trong danh sách điểm danh', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), ad = b.login('NV001', '111111');
  const a = ok(b.call('data', {}, ql)).nhanVien.find((x) => x.maNV === 'NV004');
  ok(b.call('attendancePeople', { ds: [{ ten: 'TEST X', uid: a.id }] }, ql));
  b.setNow('2026-11-28T03:00:00Z');
  ok(b.call('saveUser', { id: a.id, ten: a.ten, vaiTro: a.vaiTro, maNV: a.maNV, hoatDong: false }, ad));
  const cd = JSON.parse(b.ctx.PropertiesService.getScriptProperties().getProperty('CAI_DAT'));
  assert.equal(cd.ddNguoi[0].nghiTu, '2026-11-28', 'đã lưu ngày nghỉ đúng hôm khoá');
  assert.equal(cd.ddNguoi[0].nghi, undefined, 'không lưu cờ nghi');
});

test('chuyền đang sản xuất sản phẩm nào: chỉ tài khoản xem được sản phẩm mới chọn; lưu ID (không lộ mã), giữ khi sửa chuyền', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const sp = ok(b.call('saveProduct', { ma: 'TEST-SP-CH', chuyen: 'VKY01', thongSo: [['Keo · 胶', 'TEST', 'TEST']] }, ql)).sanPham;
  err(b.call('setLineProduct', { ma: 'VKY01', spId: sp.id }, kt), 'KHONG_QUYEN');
  err(b.call('setLineProduct', { ma: 'VKY01', spId: 'SP-KHONG-CO' }, ql), 'KHONG_CO');
  err(b.call('setLineProduct', { ma: 'KHONGCO', spId: sp.id }, ql), 'KHONG_CO_CHUYEN');
  let c = ok(b.call('setLineProduct', { ma: 'vky01', spId: sp.id }, ql)).chuyen;
  assert.equal(c.spDang, sp.id, 'lưu ID sản phẩm');
  assert.match(c.spTu, /^2026-11-26 \d\d:\d\d:\d\d · /, 'ghi lúc chọn và người chọn');
  // Sửa thông tin chuyền không làm mất sản phẩm đang chạy
  ok(b.call('saveLine', { ma: 'VKY01', ghiChu: 'TEST' }, ql));
  const dKt = ok(b.call('data', {}, kt));
  assert.equal(dKt.chuyen.find((x) => x.ma === 'VKY01').spDang, sp.id, 'chuyền giữ sản phẩm đang chạy');
  assert.equal((dKt.sanPham || []).length, 0, 'tài khoản không có quyền không nhận mã / thông số sản phẩm');
  c = ok(b.call('setLineProduct', { ma: 'VKY01', spId: '' }, ql)).chuyen;
  assert.deepEqual([c.spDang, c.spTu], ['', ''], 'bỏ chọn');
});

test('máy chỉnh lệch: cái đầu tiên thêm vào chuyền cũng tự có mã riêng (in QR); đặt chữ loại thì theo chữ đó', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  const G = 'Máy chỉnh lệch · 纠偏器';
  let r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY01', cot: [['Model (型号)', 'TEST-CL']] }, ql));
  assert.equal(r.donVi.maDV, 'M01001', 'chưa đặt chữ loại: chữ M + số chuyền');
  assert.equal(r.dsMay[0].ma, 'M01000', 'bản ghi gộp của chuyền lấy số 000');
  assert.equal(r.donVi.ten, 'Chỉnh lệch số 1', 'máy chỉnh lệch đặt tên "Chỉnh lệch số n"');
  const ml = Object.assign({}, ok(b.call('data', {}, ql)).caiDat.maLoai || {}, { [G]: 'J' });
  ok(b.call('saveMaLoai', { maLoai: ml }, ql));
  r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY02', ten: 'Chỉnh lệch số 1', cot: [] }, ql));
  assert.equal(r.donVi.maDV, 'J02001', 'đặt chữ loại rồi: cái đầu tiên của chuyền mới theo chữ đó');
  r = ok(b.call('saveUnit', { nhom: G, chuyen: 'VKY02', cot: [] }, ql));
  assert.equal(r.donVi.maDV, 'J02002');
  assert.equal(r.donVi.ten, 'Chỉnh lệch số 2', 'tên theo kiểu đang dùng của loại');
});

test('phiếu đặt mua: lưu thành phiếu có số vào danh sách dùng chung, đổi trạng thái, xoá; kỹ thuật không lập được', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const hang = [{ ma: '', ten: 'Cảm biến quang', tenZh: '光电传感器', qc: 'TEST-E3Z', dv: 'cái', sl: 3, may: 'm001', mayTen: 'M001 Máy in' },
    { ten: 'Dòng thiếu số lượng', sl: 0 }];
  err(b.call('savePurchase', { ds: hang }, kt), 'KHONG_QUYEN');
  err(b.call('savePurchase', { ds: [{ ten: 'x', sl: 0 }] }, ql), 'DM_TRONG');
  const a = ok(b.call('savePurchase', { boPhan: 'Bảo trì', ds: hang }, ql)).datMua;
  assert.equal(a.soPhieu, 'DNMH2026.10.14/1'); assert.equal(a.trangThai, 'CHO'); assert.equal(a.soMH, 1, 'bỏ dòng số lượng 0');
  assert.deepEqual([a.ds[0].tenZh, a.ds[0].sl, a.ds[0].may], ['光电传感器', 3, 'M001']);
  const a2 = ok(b.call('savePurchase', { ds: hang }, ql)).datMua;
  assert.equal(a2.soPhieu, 'DNMH2026.10.14/2', 'phiếu thứ hai cùng ngày tự nhận số kế tiếp');
  err(b.call('setPurchase', { id: a.id, trangThai: 'LA' }, ql), 'SAI_TRANG_THAI');
  assert.equal(ok(b.call('setPurchase', { id: a.id, trangThai: 'DA_DAT' }, ql)).datMua.trangThai, 'DA_DAT');
  ok(b.call('setPurchase', { id: a2.id, xoa: true }, ql));
  const ds = ok(b.call('data', {}, ql)).datMua;
  assert.deepEqual(ds.map((x) => [x.soPhieu, x.trangThai]), [['DNMH2026.10.14/1', 'DA_DAT']], 'danh sách: phiếu đã xoá không gửi về');
  assert.deepEqual(ok(b.call('data', {}, kt)).datMua, [], 'kỹ thuật không nhận danh sách phiếu');
});

test('kho ngũ kim: mã hết hàng / không còn trong file vẫn giữ nguyên mã, thông số, ô kệ; mã mới lưu lại; Quản lý chọn mục phân loại', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('importKho', { file: 'erp1.xlsx', soDong: 2, ds: [
    { ma: 'TEST-K1', ten: '轴承Vòng bi', qc: '6205-2RS', dv: '个', nh: '605', ton: 3, vt: [['Kho 1', 'AB21', 3]] },
    { ma: 'TEST-K2', ten: '继电器Rơ le', qc: 'MY2N-24VDC', dv: '个', nh: '608', ton: 5, vt: [['Kho 1', 'DC32', 5]] }] }, ql));
  // Lần sau file chỉ còn K2 và có thêm mã mới K3: K1 về 0 nhưng không mất
  const r = ok(b.call('importKho', { file: 'erp2.xlsx', soDong: 2, ds: [
    { ma: 'TEST-K2', ten: '继电器Rơ le', qc: 'MY2N-24VDC', dv: '个', nh: '608', ton: 4, vt: [['Kho 1', 'DC32', 4]] },
    { ma: 'TEST-K3', ten: '接触器Khởi động từ', qc: 'LC1D18', dv: '个', nh: '608', ton: 2 }] }, ql));
  const by = {}; r.ds.forEach((x) => { by[x.ma] = x; });
  assert.deepEqual([by['TEST-K1'].ten, by['TEST-K1'].qc, by['TEST-K1'].dv, by['TEST-K1'].nh, by['TEST-K1'].ton], ['轴承Vòng bi', '6205-2RS', '个', '605', 0], 'hết hàng vẫn giữ mã và thông số');
  assert.deepEqual(by['TEST-K1'].vt, [['Kho 1', 'AB21', 0]], 'giữ ô kệ cũ, số lượng 0');
  assert.deepEqual(by['TEST-K1'].tonCu, [3, 0]);
  assert.deepEqual([by['TEST-K3'].qc, by['TEST-K3'].ton], ['LC1D18', 2], 'mã mới lưu đủ thông số');
  // Chọn tay mục phân loại (mã ERP cũng được), trống = tự xếp theo tên
  err(b.call('saveKho', { ma: 'TEST-K3', loai: 'role' }, kt), 'KHONG_QUYEN');
  err(b.call('saveKho', { ma: 'TEST-K3', loai: 'sai loai!' }, ql), 'SAI_LOAI');
  let k = ok(b.call('saveKho', { ma: 'TEST-K3', loai: 'khoidong' }, ql));
  assert.equal(k.kho.ds[0].loai, 'khoidong');
  // Nhập file lần sau không làm mất mục đã chọn
  const r3 = ok(b.call('importKho', { file: 'erp3.xlsx', soDong: 1, ds: [{ ma: 'TEST-K3', ten: '接触器Khởi động từ', qc: 'LC1D18', ton: 1 }] }, ql));
  assert.equal(r3.ds.find((x) => x.ma === 'TEST-K3').loai, 'khoidong');
  k = ok(b.call('saveKho', { ma: 'TEST-K3', loai: '' }, ql));
  assert.equal(k.kho.ds[0].loai, undefined, 'bỏ chọn tay thì về tự xếp');
});

test('kho ngũ kim: đưa cả loạt mã (danh sách từ file) vào một mục phân loại; mã không có trong kho thì bỏ qua', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('importKho', { file: 'erp.xlsx', soDong: 3, ds: [
    { ma: 'TEST-P1', ten: '电脑主机CPU Máy tính', qc: 'TEST-SN', ton: 1 },
    { ma: 'TEST-P2', ten: '三通电磁阀Van điện từ 3 ngả', qc: 'TEST-ECO', ton: 2 },
    { ma: 'TEST-P3', ten: 'Vòng bi', qc: '6205', ton: 5 }] }, ql));
  err(b.call('setKhoLoai', { loai: 'mayin', ds: ['TEST-P1'] }, kt), 'KHONG_QUYEN');
  err(b.call('setKhoLoai', { loai: 'mayin', ds: [] }, ql), 'KHO_TRONG');
  err(b.call('setKhoLoai', { loai: 'may in!', ds: ['TEST-P1'] }, ql), 'SAI_LOAI');
  const r = ok(b.call('setKhoLoai', { loai: 'mayin', file: 'May in.xlsx', ds: ['TEST-P1', 'TEST-P2', 'TEST-P2', 'TEST-KHONG'] }, ql));
  assert.deepEqual(r.tk, { doi: 2, giu: 0, khongCo: 1 });
  assert.deepEqual(r.kho.ds.map((x) => [x.ma, x.loai]), [['TEST-P1', 'mayin'], ['TEST-P2', 'mayin']]);
  const kho = ok(b.call('catalog', {}, ql)).ds, by = {};
  kho.forEach((x) => { by[x.ma] = x; });
  assert.deepEqual([by['TEST-P1'].loai, by['TEST-P2'].loai, by['TEST-P3'].loai], ['mayin', 'mayin', undefined], 'chỉ đổi đúng các mã trong danh sách');
  // Gửi lại: không có gì đổi; loai trống = trả về tự xếp
  assert.deepEqual(ok(b.call('setKhoLoai', { loai: 'mayin', ds: ['TEST-P1'] }, ql)).tk, { doi: 0, giu: 1, khongCo: 0 });
  assert.equal(ok(b.call('setKhoLoai', { loai: '', ds: ['TEST-P1'] }, ql)).kho.ds[0].loai, undefined);
});

test('kho ngũ kim: tên song ngữ Việt – Trung lưu riêng (TenVi / TenZh), nhập file ERP sau không ghi đè; sửa từng mã hoặc cả loạt', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('importKho', { file: 'erp.xlsx', soDong: 2, ds: [
    { ma: 'TEST-S1', ten: '平皮带', qc: 'TEST-1000', ton: 2 },
    { ma: 'TEST-S2', ten: 'Quạt làm mát', qc: 'TEST-QL', ton: 1 }] }, ql));
  err(b.call('setKhoTen', { ds: [{ ma: 'TEST-S1', vi: 'Băng tải phẳng' }] }, kt), 'KHONG_QUYEN');
  err(b.call('setKhoTen', { ds: [] }, ql), 'KHO_TRONG');
  const r = ok(b.call('setKhoTen', { file: 'song-ngu.xlsx', ds: [{ ma: 'TEST-S1', vi: 'Băng tải phẳng' }, { ma: 'TEST-S2', zh: '散热风扇' }, { ma: 'TEST-KHONG', vi: 'x' }] }, ql));
  assert.deepEqual(r.tk, { doi: 2, giu: 0, khongCo: 1 });
  assert.deepEqual(r.kho.ds.map((x) => [x.ma, x.tenVi, x.tenZh]), [['TEST-S1', 'Băng tải phẳng', undefined], ['TEST-S2', undefined, '散热风扇']]);
  // Nhập file ERP mới (tên ERP đổi): tên song ngữ giữ nguyên
  const r2 = ok(b.call('importKho', { file: 'erp2.xlsx', soDong: 2, ds: [
    { ma: 'TEST-S1', ten: '平皮带(新)', qc: 'TEST-1000', ton: 5 }, { ma: 'TEST-S2', ten: 'Quạt làm mát', qc: 'TEST-QL', ton: 1 }] }, ql));
  const by = {}; r2.ds.forEach((x) => { by[x.ma] = x; });
  assert.deepEqual([by['TEST-S1'].ten, by['TEST-S1'].tenVi, by['TEST-S2'].tenZh], ['平皮带(新)', 'Băng tải phẳng', '散热风扇'], 'nhập ERP không ghi đè phần dịch');
  // Sửa từng mã (cả mã ERP): chỉ trường gửi lên mới đổi; chuỗi trống là xoá
  let k = ok(b.call('saveKho', { ma: 'TEST-S1', tenZh: '平皮带' }, ql)).kho.ds[0];
  assert.deepEqual([k.tenVi, k.tenZh], ['Băng tải phẳng', '平皮带']);
  k = ok(b.call('saveKho', { ma: 'TEST-S1', tenVi: '' }, ql)).kho.ds[0];
  assert.deepEqual([k.tenVi, k.tenZh], [undefined, '平皮带']);
  err(b.call('saveKho', { ma: 'TEST-S1', ten: 'Đổi tên ERP' }, ql), 'KHO_ERP');
});

test('sản phẩm (bảo mật): chỉ tài khoản có quyền xem sản phẩm mới nhận; thêm, sửa, nhập từ file theo mã, xoá; chuyền "VKY06/08" tách hai chuyền', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const ts = [['Keo · 胶', 'TEST背胶 4mm', 'TEST keo lưng 4mm'], ['Hàn biên · 周封', 'TEST-1', 'TEST-1'], ['', 'bỏ', 'bỏ']];
  err(b.call('saveProduct', { ma: 'TEST-SP1', thongSo: ts }, kt), 'KHONG_QUYEN');
  err(b.call('saveProduct', { ma: '' }, ql), 'THIEU_MA');
  const a = ok(b.call('saveProduct', { ma: 'TEST-SP1', nhom: 'TEST nhóm', chuyen: 'VKY06/08, vky12', thongSo: ts, ngaySX: '2026-03-12' }, ql)).sanPham;
  assert.deepEqual([a.ma, a.chuyen, a.thongSo.length, a.ngaySX, a.nguoiSua], ['TEST-SP1', 'VKY06,VKY08,VKY12', 2, '2026-03-12', 'Quản lý']);
  err(b.call('saveProduct', { ma: 'test-sp1', chuyen: 'VKY06/08, VKY12' }, ql), 'SP_TRUNG');
  // Cùng mã trên chuyền khác (thông số khuôn khác) là bản ghi riêng
  const a2 = ok(b.call('saveProduct', { ma: 'TEST-SP1', chuyen: 'VKY17', thongSo: [['Hàn biên · 周封', '2-TEST', '2-TEST']] }, ql)).sanPham;
  ok(b.call('deleteProduct', { id: a2.id }, ql));
  // Kỹ thuật không nhận danh sách sản phẩm; Quản lý nhận
  assert.deepEqual(ok(b.call('data', {}, kt)).sanPham, [], 'thông tin bảo mật không gửi cho kỹ thuật');
  const sp = (u) => ok(b.call('data', {}, u)).sanPham.map((x) => x.ma).filter((m) => /^TEST-SP/.test(m));
  assert.deepEqual(sp(ql), ['TEST-SP1']);
  // Nhập từ file: mã đã có thì cập nhật, mã mới thì thêm, dòng không mã bỏ qua
  const r = ok(b.call('importProducts', { file: 'sp.xlsx', ds: [
    { ma: 'TEST-SP1', thongSo: [['Khác · 其他', 'TEST', 'TEST']] }, { ma: 'TEST-SP2', chuyen: 'VKYC9', thongSo: [['Lõi bông · 棉芯', 'TEST-L1', 'TEST-L1']] }, { ma: '' }] }, ql));
  assert.deepEqual(r.tk, { moi: 1, sua: 1, boQua: 1 });
  const by = {}; r.dsSanPham.forEach((x) => { by[x.ma] = x; });
  assert.deepEqual([by['TEST-SP1'].thongSo.length, by['TEST-SP1'].chuyen, by['TEST-SP2'].chuyen], [1, 'VKY06,VKY08,VKY12', 'VKYC9'], 'thông số thay cả bảng, chuyền giữ nếu file để trống');
  err(b.call('importProducts', { ds: [] }, ql), 'KHO_TRONG');
  // Sửa, xoá
  const s2 = ok(b.call('saveProduct', { id: a.id, ma: 'TEST-SP1B', chuyen: 'VKY17' }, ql)).sanPham;
  assert.deepEqual([s2.ma, s2.chuyen], ['TEST-SP1B', 'VKY17']);
  ok(b.call('deleteProduct', { id: a.id }, ql));
  assert.deepEqual(sp(ql), ['TEST-SP2']);
  // Quyền riêng: mở cho một kỹ thuật thì nhận được
  const ad = b.login('NV001', '111111'), u3 = ok(b.call('users', {}, ad)).users.find((x) => x.maNV === 'NV003');
  ok(b.call('saveUser', { id: u3.id, ten: u3.ten, vaiTro: 'kythuat', maNV: u3.maNV, quyen: { xemsp: true } }, ad));
  assert.deepEqual(sp(b.login('NV003', '333333')), ['TEST-SP2'], 'mở quyền xem sản phẩm riêng cho tài khoản');
});

test('hàng đặt đã về: nhập file ERP thấy tồn tăng thì tự đánh dấu dòng phiếu đã về (phiếu trước nhận trước); hàng chưa có mã khớp khi đã có mã; đánh dấu tay', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('importKho', { file: 'erp1.xlsx', soDong: 3, ds: [
    { ma: 'TEST-A1', ten: 'Vòng bi 6205', qc: '6205-2RS', dv: '个', ton: 2 },
    { ma: 'TEST-A2', ten: 'Dây curoa B50', qc: 'B50', dv: '条', ton: 4 },
    { ma: 'TEST-A3', ten: 'Cầu chì 10A', qc: '10A', dv: '个', ton: 20 }] }, ql));
  const p1 = ok(b.call('savePurchase', { ds: [
    { ma: 'TEST-A1', erp: true, ten: 'Vòng bi 6205', qc: '6205-2RS', sl: 5 },
    { ma: 'TEST-A2', erp: true, ten: 'Dây curoa B50', qc: 'B50', sl: 3 },
    { ma: '', erp: false, ten: 'Động cơ giảm tốc', tenZh: '减速电机', qc: 'TEST-GV28', sl: 1 }] }, ql)).datMua;
  const p2 = ok(b.call('savePurchase', { ds: [{ ma: 'TEST-A1', erp: true, ten: 'Vòng bi 6205', qc: '6205-2RS', sl: 4 }] }, ql)).datMua;
  // Lần nhập sau: A1 tăng 6 (phiếu 1 nhận đủ 5, phiếu 2 nhận 1), A2 tăng 1 (về một phần), A3 giảm.
  // Hàng chưa có mã nay có mã ERP với tên "中文" + tiếng Việt viết liền
  let r = ok(b.call('importKho', { file: 'erp2.xlsx', soDong: 4, ds: [
    { ma: 'TEST-A1', ten: 'Vòng bi 6205', qc: '6205-2RS', ton: 8 },
    { ma: 'TEST-A2', ten: 'Dây curoa B50', qc: 'B50', ton: 5 },
    { ma: 'TEST-A3', ten: 'Cầu chì 10A', qc: '10A', ton: 12 },
    { ma: 'TEST-B1', ten: '减速电机Động cơ giảm tốc', qc: 'TEST-GV28', ton: 1 }] }, ql));
  assert.equal(r.tk.tang, 3, 'ba mã tăng tồn (A1, A2, mã mới B1)');
  assert.deepEqual(r.ve.map((v) => [v.so, v.ma, v.them, v.slVe, v.du]), [
    [p1.soPhieu, 'TEST-A1', 5, 5, 1], [p1.soPhieu, 'TEST-A2', 1, 1, 0], [p1.soPhieu, 'TEST-B1', 1, 1, 1], [p2.soPhieu, 'TEST-A1', 1, 1, 0]]);
  assert.equal(r.ve[2].kma, 1, 'đánh dấu dòng đặt khi chưa có mã');
  assert.equal(r.nhatKy.ve.length, 4, 'danh sách hàng đã về đi kèm lần nhập');
  const a = r.dsDatMua.find((x) => x.id === p1.id);
  assert.equal(a.trangThai, 'DA_DAT', 'hàng đã về một phần: phiếu chờ đặt chuyển sang đã đặt hàng, chưa sang đã về');
  assert.deepEqual([a.ds[0].ve, a.ds[1].ve, a.ds[1].slVe, a.ds[2].ve, a.ds[2].maVe], [1, undefined, 1, 1, 'TEST-B1']);
  // Nhật ký nhập (tải kho) giữ danh sách hàng đã về của từng lần
  const kho = ok(b.call('catalog', {}, ql));
  assert.equal(kho.nhatKy[0].ve.length, 4); assert.equal(kho.nhatKy[0].tang, 3); assert.deepEqual(kho.nhatKy[1].ve, []);
  // Lần nhập tiếp: A2 tăng 2 → phiếu 1 về đủ hết, tự sang "Hàng đã về"
  r = ok(b.call('importKho', { file: 'erp3.xlsx', soDong: 4, ds: [
    { ma: 'TEST-A1', ten: 'Vòng bi 6205', qc: '6205-2RS', ton: 8 },
    { ma: 'TEST-A2', ten: 'Dây curoa B50', qc: 'B50', ton: 7 },
    { ma: 'TEST-A3', ten: 'Cầu chì 10A', qc: '10A', ton: 12 },
    { ma: 'TEST-B1', ten: '减速电机Động cơ giảm tốc', qc: 'TEST-GV28', ton: 1 }] }, ql));
  assert.deepEqual(r.ve.map((v) => [v.ma, v.them, v.du]), [['TEST-A2', 2, 1]]);
  assert.equal(r.dsDatMua[0].trangThai, 'DA_VE', 'đủ hết các dòng thì phiếu tự sang Hàng đã về');
  // Không tăng tồn thì không có gì về
  r = ok(b.call('importKho', { file: 'erp4.xlsx', soDong: 1, ds: [{ ma: 'TEST-A1', ten: 'Vòng bi 6205', qc: '6205-2RS', ton: 8 }] }, ql));
  assert.deepEqual([r.ve, r.dsDatMua, r.tk.tang], [[], [], 0]);
  // Đánh dấu tay: dòng của phiếu 2 về đủ → phiếu tự sang đã về; bỏ đánh dấu → quay lại đã đặt hàng
  err(b.call('setPurchase', { id: p2.id, dong: { i: 0, ve: true } }, kt), 'KHONG_QUYEN');
  err(b.call('setPurchase', { id: p2.id, dong: { i: 5, ve: true } }, ql), 'KHONG_CO');
  let x = ok(b.call('setPurchase', { id: p2.id, dong: { i: 0, ve: true } }, ql)).datMua;
  assert.deepEqual([x.trangThai, x.ds[0].ve, x.ds[0].slVe, x.ds[0].tay], ['DA_VE', 1, 4, 1]);
  x = ok(b.call('setPurchase', { id: p2.id, dong: { i: 0, ve: false } }, ql)).datMua;
  assert.deepEqual([x.trangThai, x.ds[0].ve, x.ds[0].slVe], ['DA_DAT', undefined, undefined]);
  // Cả phiếu đổi sang "Hàng đã về" thì mọi dòng về đủ; đổi lại thì bỏ dấu
  x = ok(b.call('setPurchase', { id: p2.id, trangThai: 'DA_VE' }, ql)).datMua;
  assert.equal(x.ds[0].ve, 1);
  x = ok(b.call('setPurchase', { id: p2.id, trangThai: 'DA_DAT' }, ql)).datMua;
  assert.equal(x.ds[0].ve, undefined);
});

test('nhập linh kiện chuyền: nhân viên tìm trong kho, có mã thì gắn mã, không có thì nhập không mã (mã tạm APP); Quản lý gán mã ERP một lượt', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('importKho', { file: 'erp.xlsx', soDong: 2, ds: [
    { ma: '605010022', ten: 'Vòng bi 6009-2Z', qc: '6009-2Z', dv: '个', ton: 45 },
    { ma: '605010099', ten: 'Dây curoa A42', qc: 'A42', dv: '条', ton: 3 }] }, ql));
  // Nhân viên tìm được trong kho (không cần tải cả kho)
  const tim = ok(b.call('catalogFind', { q: 'vong bi 6009' }, kt)).ds;
  assert.deepEqual(tim.map((x) => x.ma), ['605010022']);
  assert.deepEqual(ok(b.call('catalogFind', { q: 'a' }, kt)).ds, [], 'gõ một ký tự thì chưa tìm');
  const d = ok(b.call('data', {}, kt)), m = d.may.find((x) => x.chuyen === 'VKY01'), soCu = (m.linhKien || []).length;
  // Có trong kho: gắn đúng mã, lấy sẵn tên / quy cách / đơn vị của kho, ghi ai thêm
  let r = ok(b.call('addPart', { ma: m.ma, maKho: '605010099', sl: 2, viTriMay: 'Trục chính' }, kt));
  assert.deepEqual([r.lkMoi.maKho, r.lkMoi.ten, r.lkMoi.quyCach, r.lkMoi.dv, r.lkMoi.sl, r.lkMoi.nt], ['605010099', 'Dây curoa A42', 'A42', '条', 2, 'Kỹ thuật']);
  assert.equal(r.may.linhKien.length, soCu + 1, 'chỉ thêm, giữ nguyên các dòng cũ');
  err(b.call('addPart', { ma: m.ma, maKho: '605010099', sl: 1 }, kt), 'LK_DA_CO');
  err(b.call('addPart', { ma: m.ma, ten: 'dây curoa a42', quyCach: 'A42', sl: 1 }, kt), 'LK_DA_CO', 'cùng tên + quy cách (không dấu, không phân biệt hoa thường) cũng là trùng');
  err(b.call('addPart', { ma: m.ma, maKho: 'KHONGCO', sl: 1 }, kt), 'KHONG_CO_MA_KHO');
  err(b.call('addPart', { ma: m.ma, ten: '', sl: 1 }, kt), 'THIEU_TEN');
  // Không có trong kho: nhập không mã → máy chủ cấp mã tạm APP-…
  r = ok(b.call('addPart', { ma: m.ma, ten: 'Cảm biến quang', quyCach: 'TEST-E3Z', dv: 'cái', sl: 1, nhom: 'Cảm biến' }, kt));
  const app = r.lkMoi.maKho;
  assert.match(app, /^APP-\d{4}$/);
  // Thân chuyền cũng nhập được; cùng tên + quy cách thì dùng chung mã tạm
  r = ok(b.call('addPart', { ma: 'VKY01', ten: 'Cảm biến quang', quyCach: 'TEST-E3Z', sl: 2 }, kt));
  assert.equal(r.chuyen.linhKien.find((x) => x.quyCach === 'TEST-E3Z').maKho, app);
  // Gán mã ERP: chỉ Quản lý; mã ERP chưa có trong kho thì tạo sẵn; mọi máy, mọi chuyền đổi theo
  err(b.call('assignPartCode', { ds: [{ tu: app, den: '605099001' }] }, kt), 'KHONG_QUYEN');
  err(b.call('assignPartCode', { ds: [{ tu: '605010022', den: '605099001' }] }, ql), 'KHO_ERP');
  err(b.call('assignPartCode', { ds: [{ tu: app, den: 'APP-0099' }] }, ql), 'MA_ERP_SAI');
  const g = ok(b.call('assignPartCode', { ds: [{ tu: app, den: '605099001' }] }, ql));
  assert.equal(g.doi, 1);
  assert.equal(g.dsMay.find((x) => x.ma === m.ma).linhKien.find((x) => x.quyCach === 'TEST-E3Z').maKho, '605099001');
  assert.equal(g.dsChuyen.find((x) => x.ma === 'VKY01').linhKien.find((x) => x.quyCach === 'TEST-E3Z').maKho, '605099001');
  const kho = ok(b.call('catalog', {}, ql)).ds;
  assert.equal(kho.find((x) => x.ma === app).gop, '605099001', 'mã tạm gộp vào mã ERP');
  assert.equal(kho.find((x) => x.ma === '605099001').ng, 'ERP');
  // Nhập file ERP sau đó có mã mới thì cập nhật tồn bình thường
  ok(b.call('importKho', { file: 'erp2.xlsx', soDong: 3, ds: [
    { ma: '605010022', ten: 'Vòng bi 6009-2Z', qc: '6009-2Z', dv: '个', ton: 45 }, { ma: '605010099', ten: 'Dây curoa A42', qc: 'A42', dv: '条', ton: 3 },
    { ma: '605099001', ten: 'Cảm biến quang', qc: 'TEST-E3Z', dv: '个', ton: 5 }] }, ql));
  assert.equal(ok(b.call('catalog', {}, ql)).ds.find((x) => x.ma === '605099001').ton, 5);
});

test('mỗi quạt một mã riêng nhưng vẫn gộp theo chuyền: đánh mã từng đơn vị theo chuyền, giữ mã cũ, không trùng, quạt mới tự lấy số', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const ct = (n) => Array.from({ length: n }, (_, i) => ({ cot: [['Tên', 'Quạt số ' + (i + 1)], ['Công suất (kW)', String(10 + i)]] }));
  const G = 'Quạt gió · 风机';
  ok(b.call('importMachines', { rows: [
    { ten: 'Quạt gió chuyền VKY02 (3 quạt)', nhom: G, chuyen: 'VKY02', chiTiet: ct(3) },
    { ten: 'Quạt gió chuyền VKY01 (2 quạt)', nhom: G, chuyen: 'VKY01', chiTiet: ct(2) }] }, ql));
  err(b.call('unitCodes', { nhom: G, maLoai: 'Q' }, kt), 'KHONG_QUYEN');
  err(b.call('unitCodes', { nhom: G, maLoai: '01' }, ql), 'MA_LOAI_SAI');
  const r = ok(b.call('unitCodes', { nhom: G, maLoai: 'Q' }, ql));
  assert.equal(r.doiMa, 5);
  const ma = (dsMay) => dsMay.filter((x) => x.nhom === G).sort((a, c) => (a.chuyen < c.chuyen ? -1 : 1))
    .map((x) => x.chuyen + ':' + x.chiTiet.map((c) => c.cot[0][0] + '=' + c.cot[0][1]).join(','));
  assert.deepEqual(ma(r.dsMay), ['VKY01:Mã máy=Q01001,Mã máy=Q01002', 'VKY02:Mã máy=Q02001,Mã máy=Q02002,Mã máy=Q02003'], 'theo chuyền rồi số quạt, vẫn gộp');
  assert.equal(r.dsMay.filter((x) => x.nhom === G).length, 2, 'không tách thành máy riêng');
  const c1 = r.dsMay.find((x) => x.chuyen === 'VKY01' && x.nhom === G).chiTiet[1].cot;
  assert.deepEqual(c1, [['Mã máy', 'Q01002'], ['Tên', 'Quạt số 2'], ['Công suất (kW)', '11']], 'giữ nguyên thông số');
  // Chạy lại: giữ nguyên, không đổi gì
  assert.equal(ok(b.call('unitCodes', { nhom: G }, ql)).doiMa, 0);
  // Mã hiển thị của máy khác không được trùng mã một quạt
  const m0 = r.dsMay.find((x) => x.nhom !== G);
  err(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, nhom: m0.nhom, chuKy: m0.chuKy, hanKeTiep: m0.hanKeTiep, maHT: 'Q02001' }, ql), 'MA_HT_TRUNG');
  // Thêm quạt vào bản ghi VKY01 bằng nhập file: quạt mới tự lấy số kế tiếp của chuyền, quạt cũ giữ mã
  const q1 = r.dsMay.find((x) => x.chuyen === 'VKY01' && x.nhom === G);
  const ct3 = q1.chiTiet.concat([{ cot: [['Tên', 'Quạt số 3'], ['Công suất (kW)', '12']] }]);
  const nh = ok(b.call('importMachines', { rows: [{ ma: q1.ma, ten: q1.ten, nhom: G, chuyen: 'VKY01', chiTiet: ct3 }] }, ql));
  assert.deepEqual(nh.dsMay.find((x) => x.ma === q1.ma).chiTiet.map((c) => c.cot[0][1]), ['Q01001', 'Q01002', 'Q01003']);
  // Máy mới thêm vào cùng chuyền với chữ Q không lấy trúng mã quạt
  const moi = ok(b.call('saveMachine', { ten: 'Quạt lẻ VKY01', nhom: G, chuyen: 'VKY01', chuKy: 0 }, ql)).may;
  assert.equal(moi.ma, 'Q01004');
});

test('nhập file: ô chu kỳ ghi 0 thì tắt bảo dưỡng; để trống thì giữ nguyên', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  const d = ok(b.call('data', {}, ql));
  const [a, c] = d.may.filter((x) => x.chuKy > 0);
  const r = ok(b.call('importMachines', { rows: [{ ma: a.ma, ten: a.ten, nhom: a.nhom, chuKy: 0, tatBD: true }, { ma: c.ma, ten: c.ten, nhom: c.nhom, chuKy: 0 }] }, ql));
  assert.equal(r.dsMay.find((x) => x.ma === a.ma).chuKy, 0, 'ghi 0 → chỉ ghi sổ');
  assert.equal(r.dsMay.find((x) => x.ma === c.ma).chuKy, c.chuKy, 'để trống → giữ chu kỳ cũ');
});

test('mã máy không bao giờ trùng: mã hệ thống bỏ qua mã hiển thị gõ tay; loại chưa đặt chữ thì suy ra từ mã máy đã có', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  const d = ok(b.call('data', {}, ql));
  // Ai đó gõ tay mã hiển thị trùng đúng mã hệ thống kế tiếp cho một máy
  const m0 = d.may[0];
  ok(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, nhom: m0.nhom, chuKy: m0.chuKy, hanKeTiep: m0.hanKeTiep, maHT: 'M00001' }, ql));
  const moi = ok(b.call('saveMachine', { ten: 'Máy lạ chưa có loại', nhom: 'Loại chưa có mã', chuKy: 0 }, ql)).may;
  assert.equal(moi.ma, 'M00002', 'mã hệ thống mới nhảy qua mã đã có người dùng làm mã hiển thị');
  assert.equal(moi.maHT, '');
  // Loại chưa đặt chữ: máy đầu gõ chữ H ở form, máy sau tự lấy chữ H của loại (như mã đã đổi trong Google Sheet)
  const HB = 'Máy hút bụi · 吸尘器';
  const add = (x) => ok(b.call('saveMachine', Object.assign({ nhom: HB, chuKy: 30, hanKeTiep: '2026-11-01' }, x), ql)).may;
  assert.equal(add({ ten: 'Máy hút bụi VKY02 mới', chuyen: 'VKY02', chuMa: 'H' }).ma, 'H02001');
  assert.equal(add({ ten: 'Máy hút bụi VKY02 mới 2', chuyen: 'VKY02' }).ma, 'H02002', 'suy ra chữ H từ mã đã có của loại');
  // Mã hiển thị gõ tay trùng số kế tiếp cũng bị nhảy qua
  ok(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, nhom: m0.nhom, chuKy: m0.chuKy, hanKeTiep: m0.hanKeTiep, maHT: 'H02003' }, ql));
  assert.equal(add({ ten: 'Máy hút bụi VKY02 mới 3', chuyen: 'VKY02' }).ma, 'H02004');
});

test('bản ghi sửa chữa: đánh dấu nguồn SC (cả bản ghi cũ 2.6.0); xoá: Quản lý xoá mọi bản ghi, người khác chỉ xoá bản mình ghi; việc thường không xoá kiểu này', () => {
  const b = setupSC();
  const a = ok(b.call('saveRepair', { moTa: 'Máy kêu to', ketQua: 'Siết bu lông', nguyenNhan: 'Bu lông lỏng', ma: 'M001' }, b.kt)).congViec;
  const q = ok(b.call('saveRepair', { moTa: 'Băng tải lệch', ketQua: 'Căn chỉnh', nguyenNhan: 'Lệch dẫn hướng', ma: 'M001', uidLam: b.uKT }, b.ql)).congViec;
  assert.equal(a.nguon, 'SC');
  err(b.call('deleteRepair', { id: q.id }, b.kt), 'KHONG_QUYEN');
  assert.equal(ok(b.call('deleteRepair', { id: a.id, lyDo: 'Ghi nhầm' }, b.kt)).congViec.trangThai, 'HUY');
  assert.equal(ok(b.call('deleteRepair', { id: q.id }, b.ql)).congViec.trangThai, 'HUY');
  const d = ok(b.call('data', {}, b.ql));
  const x = d.congViec.find((v) => v.id === a.id);
  assert.equal(x.trangThai, 'HUY'); assert.equal(x.nhatKy.at(-1).b, 'xoa');
  const viec = ok(b.call('saveTask', { tieuDe: 'Thay bóng đèn', loai: 'SUA' }, b.ql)).congViec;
  assert.notEqual(viec.nguon, 'SC');
  err(b.call('deleteRepair', { id: viec.id }, b.ql), 'KHONG_CO');
  // Bản ghi cũ (chưa có cột Nguon) vẫn được nhận là bản ghi sửa chữa
  const cu = Object.assign({}, x, { nguon: '', trangThai: 'DONG' });
  assert.equal(b.ctx.sachCV(cu).nguon, 'SC');
});

test('sao lưu: lịch tự động 2 giờ sáng, sao lưu tay, giữ 30 bản, chỉ quản trị; khôi phục đưa dữ liệu về và tự sao lưu bản hiện tại trước', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ad = b.login('NV001', '111111'), ql = b.login('NV002', '222222');
  ok(b.call('data', {}, ad));
  assert.ok(b.ctx.ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'saoLuuTuDong' && t.hour === 2), 'nâng cấp tự đặt lịch sao lưu');
  err(b.call('backupInfo', {}, ql), 'KHONG_QUYEN');
  let info = ok(b.call('backupInfo', {}, ad));
  assert.equal(info.bat, true); assert.equal(info.ds.length, 0);
  info = ok(b.call('backupNow', {}, ad));
  assert.equal(info.ds.length, 1); assert.match(info.ds[0].ten, /^Sao lưu CMMS 2026-10-14 10:00 · Sao lưu tay/);
  const banTay = info.ds[0];
  const book = b.ctx.SpreadsheetApp.openById(banTay.id);
  assert.ok(book.getSheetByName('May') && book.getSheetByName('CongViec'), 'bản sao có đủ các trang');
  assert.equal(book.getSheets().some((sh) => /^Trang tính|^Bản sao/.test(sh.getName())), false, 'không còn trang thừa');
  // Sửa dữ liệu sau khi sao lưu, rồi khôi phục
  const d = ok(b.call('data', {}, ad)), m = d.may[0];
  ok(b.call('saveMachine', { ma: m.ma, ten: 'Tên đã sửa sau sao lưu', nhom: m.nhom, chuKy: m.chuKy, hanKeTiep: m.hanKeTiep }, ad));
  err(b.call('backupRestore', { id: banTay.id }, ad), 'CAN_DONG_Y');
  err(b.call('backupRestore', { id: 'khong-co-file', dongY: true }, ad), 'KHONG_CO');
  const kq = ok(b.call('backupRestore', { id: banTay.id, dongY: true }, ad));
  assert.ok(kq.bang.indexOf('May') >= 0);
  assert.match(kq.banAnToan.ten, /Trước khi khôi phục/);
  assert.equal(ok(b.call('data', {}, ad)).may[0].ten, m.ten, 'tên máy về như lúc sao lưu');
  // Bản an toàn có tên đã sửa (để quay lại được)
  assert.equal(b.ctx.SpreadsheetApp.openById(kq.banAnToan.id).getSheetByName('May').getRange(2, 2).getValue(), 'Tên đã sửa sau sao lưu');
  // Chạy tự động 35 đêm: chỉ giữ 30 bản
  for (let i = 0; i < 35; i++) b.ctx.saoLuuTuDong();
  info = ok(b.call('backupInfo', {}, ad));
  assert.equal(info.ds.length, 30); assert.equal(info.cuoi.lyDo, 'Tự động');
  // Tắt sao lưu tự động thì đêm không sao lưu nữa
  ok(b.call('backupCfg', { bat: false }, ad));
  const truoc = info.cuoi.id; b.ctx.saoLuuTuDong();
  assert.equal(ok(b.call('backupInfo', {}, ad)).cuoi.id, truoc);
});

test('sao lưu: Sheet chính có trang trùng tên trang trống của file mới ("Trang tính1") vẫn sao lưu đủ; hỏng giữa chừng thì bỏ file dở vào thùng rác', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-12-13T03:00:00Z' });
  const ad = b.login('NV001', '111111');
  ok(b.call('data', {}, ad));
  const ss = b.ctx.SpreadsheetApp.getActive(), D = b.ctx.DriveApp;
  // Trang trống trùng tên trang mặc định của file mới (lỗi thật: mọi bản đêm chỉ còn 2 trang trống, nằm ngoài thư mục),
  // thêm một trang trùng luôn tên tạm để chắc tên tạm cũng không đụng
  ss.insertSheet('Trang tính1'); ss.insertSheet('__tam');
  const ten = ss.getSheets().map((sh) => sh.getName());
  b.ctx.saoLuuTuDong();
  let info = ok(b.call('backupInfo', {}, ad));
  assert.equal(info.loi, null, 'không có lỗi sao lưu');
  assert.equal(info.ds.length, 1, 'bản sao nằm trong thư mục CMMS_SaoLuu');
  const book = b.ctx.SpreadsheetApp.openById(info.ds[0].id);
  assert.deepEqual(book.getSheets().map((sh) => sh.getName()), ten, 'đủ mọi trang, đúng tên, không còn trang tạm');
  // Hỏng giữa chừng: lỗi được ghi lại, file dở vào thùng rác (không sót ở thư mục gốc Drive), bản cũ còn nguyên
  const truoc = new Set(Object.keys(D.__files));
  ss.getSheetByName('May').copyTo = () => { throw new Error('TEST hỏng khi chép'); };
  b.ctx.saoLuuTuDong();
  info = ok(b.call('backupInfo', {}, ad));
  assert.match(info.loi.loi, /TEST hỏng khi chép/);
  assert.equal(info.ds.length, 1);
  const moi = Object.keys(D.__files).filter((k) => !truoc.has(k)).map((k) => D.__files[k]);
  assert.equal(moi.length, 1); assert.equal(moi[0].isTrashed(), true, 'file dở đã vào thùng rác');
  // Hết lỗi thì đêm sau sao lưu lại bình thường và xoá dấu lỗi
  delete ss.getSheetByName('May').copyTo;
  b.ctx.saoLuuTuDong();
  info = ok(b.call('backupInfo', {}, ad));
  assert.equal(info.loi, null); assert.equal(info.ds.length, 2);
});

test('lưu trữ: chuyển lịch sử, việc đã đóng, nhật ký của một năm cũ sang file riêng; năm gần đây không chuyển được', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ad = b.login('NV001', '111111');
  ok(b.call('data', {}, ad));
  const sh = (t) => b.ctx.SpreadsheetApp.getActive().getSheetByName(t);
  // Thêm vài dòng cũ năm 2023 và 2024
  const ls = b.ctx.BANG.LichSu, cv = b.ctx.BANG.CongViec;
  const rowLS = (id, ngay) => ls.map((k) => ({ ID: id, Ma: 'M001', TenMay: 'Máy cũ', Ngay: ngay, TrangThai: 'OK', ThoiGian: ngay + ' 08:00:00' }[k] || ''));
  const rowCV = (id, tt, luc) => cv.map((k) => ({ ID: id, So: 900, TieuDe: 'Việc cũ', Loai: 'SUA', TrangThai: tt, LucTao: luc, LucXong: tt === 'DONG' ? luc : '' }[k] || ''));
  sh('LichSu').appendRow(rowLS('LSOLD1', '2024-03-05')); sh('LichSu').appendRow(rowLS('LSOLD2', '2023-11-20'));
  sh('CongViec').appendRow(rowCV('CVOLD1', 'DONG', '2024-05-01 09:00:00')); sh('CongViec').appendRow(rowCV('CVOLD2', 'DANG_LAM', '2024-05-02 09:00:00'));
  const info = ok(b.call('archiveInfo', {}, ad));
  assert.deepEqual(info.nam['2024'], { LichSu: 1, CongViec: 1 });
  assert.deepEqual(info.nam['2023'], { LichSu: 1 });
  assert.equal(info.nam['2025'], undefined, 'năm ngoái chưa được chuyển');
  err(b.call('archiveRun', { nam: 2025 }, ad), 'NAM_SAI');
  const kq = ok(b.call('archiveRun', { nam: 2024 }, ad));
  assert.deepEqual(kq.dem, { LichSu: 1, CongViec: 1 });
  assert.match(kq.banAnToan.ten, /Trước khi lưu trữ năm 2024/);
  const f = b.ctx.SpreadsheetApp.openById(kq.luuTru['2024'].id);
  assert.equal(f.getSheetByName('LichSu').getRange(2, 1).getValue(), 'LSOLD1');
  assert.equal(f.getSheetByName('CongViec').getRange(2, 1).getValue(), 'CVOLD1');
  const ids = (t) => b.ctx.docTho(t).map((r) => r[0]);
  assert.equal(ids('LichSu').includes('LSOLD1'), false); assert.equal(ids('LichSu').includes('LSOLD2'), true);
  assert.equal(ids('CongViec').includes('CVOLD1'), false); assert.equal(ids('CongViec').includes('CVOLD2'), true, 'việc đang làm không bị chuyển');
  // Xem lịch sử năm 2024: báo đã lưu trữ
  const h = ok(b.call('history', { nam: 2024 }, ad));
  assert.equal(h.lichSu.length, 0); assert.deepEqual(h.luuTru.dem, { LichSu: 1, CongViec: 1 });
  // Chuyển tiếp năm 2023 vào file riêng
  const k2 = ok(b.call('archiveRun', { nam: 2023 }, ad));
  assert.notEqual(k2.luuTru['2023'].id, k2.luuTru['2024'].id);
  assert.equal(ok(b.call('archiveInfo', {}, ad)).nam['2023'], undefined);
});

test('tài liệu máy: chỉ Quản lý và Quản trị xem được; tải tệp, ảnh đại diện, liên kết, chặn tệp nguy hiểm và tệp quá lớn, xoá', () => {
  const b = loadBackend({ seed: 'empty', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('data', {}, ql));
  const pdf = 'data:application/pdf;base64,' + Buffer.from('%PDF-1.4 sach huong dan may in phun').toString('base64');
  const jpg = 'data:image/jpeg;base64,' + Buffer.from('x'.repeat(400)).toString('base64');
  // Kỹ thuật không tải lên, không mở, không xoá tài liệu
  err(b.call('docUpload', { ma: 'M001', ten: 'x', nhom: 'HDSD', data: pdf }, kt), 'KHONG_QUYEN');
  let r = ok(b.call('docUpload', { ma: 'm001', ten: 'Sách hướng dẫn 喷印机', nhom: 'HDSD', data: pdf }, ql));
  assert.equal(r.ma, 'M001'); assert.equal(r.taiLieu.length, 1);
  const tep = r.moi;
  assert.deepEqual([tep.kieu, tep.nhom, tep.mime, tep.nguoiTao, tep.nguon, tep.hienHanh], ['TEP', 'HDSD', 'application/pdf', 'Quản lý', 'APP', true]);
  const g = ok(b.call('docGet', { id: tep.id }, ql));
  assert.equal(Buffer.from(g.data.split(',')[1], 'base64').toString(), '%PDF-1.4 sach huong dan may in phun');
  err(b.call('docGet', { id: tep.id }, kt), 'KHONG_QUYEN');
  // Ảnh: kèm ảnh nhỏ, đặt làm ảnh đại diện; ảnh thứ hai làm đại diện thì ảnh đầu bỏ cờ
  const a1 = ok(b.call('docUpload', { ma: 'M001', ten: 'Ảnh máy', data: jpg, anhNho: jpg, daiDien: true }, ql)).moi;
  assert.deepEqual([a1.kieu, a1.nhom, a1.daiDien, !!a1.anhNho], ['ANH', 'ANH', true, true]);
  ok(b.call('photo', { id: a1.anhNho }, kt));
  const a2 = ok(b.call('docUpload', { ma: 'M001', ten: 'Ảnh tủ điện', data: jpg, anhNho: jpg, daiDien: true }, ql)).moi;
  r = ok(b.call('data', {}, ql));
  assert.deepEqual(r.taiLieu.filter((x) => x.daiDien).map((x) => x.id), [a2.id]);
  r = ok(b.call('docCover', { id: a1.id }, ql));
  assert.deepEqual(r.taiLieu.filter((x) => x.daiDien).map((x) => x.id), [a1.id]);
  err(b.call('docCover', { id: tep.id }, ql), 'KHONG_PHAI_ANH');
  // Liên kết
  const lk = ok(b.call('docLink', { ma: 'VKY01', ten: 'Bản vẽ điện chuyền 01', nhom: 'BANVE', url: 'https://drive.google.com/file/d/abc/view' }, ql)).moi;
  assert.deepEqual([lk.kieu, lk.ma, lk.url], ['LINK', 'VKY01', 'https://drive.google.com/file/d/abc/view']);
  err(b.call('docLink', { ma: 'VKY01', ten: 'x', url: 'javascript:alert(1)' }, ql), 'LINK_SAI');
  err(b.call('docGet', { id: lk.id }, ql), 'KHONG_CO');
  // Mã tài liệu phải khác nhau kể cả khi tạo liên tiếp trong cùng một giây (trùng mã thì mở nhầm tài liệu)
  const ids = b.ctx.docTaiLieu().map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, 'mã tài liệu không được trùng');
  // Chặn tệp nguy hiểm, tệp quá lớn, máy không có
  err(b.call('docUpload', { ma: 'M001', ten: 'x', data: 'data:text/html;base64,PGI+eDwvYj4=' }, ql), 'TEP_KHONG_HO_TRO');
  err(b.call('docUpload', { ma: 'M001', ten: 'x', data: 'data:image/svg+xml;base64,PHN2Zy8+' }, ql), 'TEP_KHONG_HO_TRO');
  err(b.call('docUpload', { ma: 'M001', ten: 'x', data: 'data:application/pdf;base64,' + Buffer.alloc(10 * 1024 * 1024 + 1).toString('base64') }, ql), 'TEP_QUA_LON');
  err(b.call('docUpload', { ma: 'M999', ten: 'x', data: pdf }, ql), 'KHONG_CO_MAY');
  // Kỹ thuật chỉ nhận ảnh đại diện của máy, không nhận cả danh mục
  assert.deepEqual(ok(b.call('data', {}, kt)).taiLieu.map((x) => x.id), [a1.id]);
  // Xoá: tệp do app tải lên thì vào thùng rác Drive
  const fid = b.ctx.docTaiLieu().filter((x) => x.id === tep.id)[0].fileId;
  err(b.call('docDelete', { id: tep.id }, kt), 'KHONG_QUYEN');
  ok(b.call('docDelete', { id: tep.id }, ql));
  assert.equal(b.ctx.DriveApp.getFileById(fid).isTrashed(), true);
  err(b.call('docGet', { id: tep.id }, ql), 'KHONG_CO');
  r = ok(b.call('data', {}, ql));
  assert.deepEqual(r.taiLieu.map((x) => x.id).sort(), [a1.id, a2.id, lk.id].sort());
});

test('tài liệu trên Drive: nối thư mục của tài khoản khác, quét vào danh mục, đoán nhóm và đoán máy, gán hàng loạt, bản hiện hành, quét lại', () => {
  const b = loadBackend({ seed: 'empty', now: '2026-10-14T03:00:00Z' });
  const ad = b.login('NV001', '111111'), ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  ok(b.call('data', {}, ql));
  // Mã hiển thị tự đặt: tên tệp ghi QTN-16 thì app vẫn tìm ra máy M031
  ok(b.call('saveMachine', { ma: 'M031', ten: '空调01车间', chuKy: 30, hanKeTiep: '2026-10-05', maHT: 'QTN-16' }, ql));
  // Thư mục Drive của nhà máy: xếp theo loại tài liệu
  const D = b.ctx.DriveApp;
  const goc = D.createFolder('Tai lieu thiet bi');
  const fHd = goc.createFolder('Huong dan su dung'), fBv = goc.createFolder('Ban ve'), fKd = goc.createFolder('Kiem dinh');
  const sub = fBv.createFolder('Nam 2026');
  D.__addFileIn(fHd, 'M001 may in phun - huong dan.pdf', 'application/pdf', 120000);
  D.__addFileIn(fHd, '喷印机 M002 使用说明书.pdf', 'application/pdf', 130000);
  D.__addFileIn(fHd, 'Quat tan nhiet QTN-16 manual.pdf', 'application/pdf', 90000);
  const dwg = D.__addFileIn(sub, 'M039 tu dien xuong 1.dwg', 'application/acad', 24 * 1024 * 1024);
  D.__addFileIn(fKd, 'Kiem dinh thiet bi nang 2026.pdf', 'application/pdf', 60000);
  const roi = D.__addFileIn(goc, 'Hop dong mua may dong bao.pdf', 'application/pdf', 70000);
  // Chưa nối thư mục thì không quét được; link sai và thư mục không đọc được đều báo rõ
  err(b.call('docScan', {}, ql), 'TL_CHUA_NOI');
  err(b.call('docFolder', { link: 'khong-phai-link' }, ql), 'TL_LINK_SAI');
  err(b.call('docFolder', { link: 'https://drive.google.com/drive/folders/KHONGCOTHUMUCNAYDAUNHE123' }, ql), 'TL_KHONG_DOC_DUOC');
  err(b.call('docFolder', { link: 'https://drive.google.com/drive/folders/' + goc.getId() }, kt), 'KHONG_QUYEN');
  let r = ok(b.call('docFolder', { link: 'https://drive.google.com/drive/folders/' + goc.getId() }, ql));
  assert.equal(r.tlInfo.ten, 'Tai lieu thiet bi');
  assert.equal(r.tlInfo.doc, true);
  assert.deepEqual(r.tlInfo.con.map((c) => c.ten), ['Ban ve', 'Huong dan su dung', 'Kiem dinh']);
  // Gán nhóm cho thư mục cấp 1: mọi tệp bên trong (kể cả thư mục con) vào nhóm đó
  r = ok(b.call('docFolderMap', { map: [{ id: fBv.getId(), nhom: 'BANVE' }, { id: fHd.getId(), nhom: 'HDSD' }, { id: fKd.getId(), nhom: 'XXX' }] }, ql));
  assert.deepEqual(Object.keys(r.tlInfo.map).sort(), [fBv.getId(), fHd.getId()].sort());
  err(b.call('docScan', {}, kt), 'KHONG_QUYEN');
  r = ok(b.call('docScan', {}, ql));
  assert.deepEqual([r.quet.moi, r.quet.tep, r.quet.conNua], [6, 6, false]);
  const byTen = {};
  r.taiLieu.forEach((x) => { byTen[x.ten] = x; });
  assert.equal(Object.keys(byTen).length, 6);
  assert.equal(new Set(r.taiLieu.map((x) => x.id)).size, 6, 'mỗi tệp quét được một mã riêng');
  // Nhóm theo thư mục đã gán, máy theo mã trong tên tệp
  assert.deepEqual([byTen['M001 may in phun - huong dan'].ma, byTen['M001 may in phun - huong dan'].nhom], ['M001', 'HDSD']);
  assert.deepEqual([byTen['喷印机 M002 使用说明书'].ma, byTen['喷印机 M002 使用说明书'].nhom], ['M002', 'HDSD']);
  assert.equal(byTen['Quat tan nhiet QTN-16 manual'].ma, 'M031', 'tìm máy theo mã hiển thị tự đặt');
  // Thư mục con nhận nhóm của thư mục cha, đường dẫn ghi đủ hai cấp
  const cad = byTen['M039 tu dien xuong 1'];
  assert.deepEqual([cad.ma, cad.nhom, cad.duongDan, cad.nguon, cad.moDuoc], ['M039', 'BANVE', 'Ban ve / Nam 2026', 'DRIVE', false]);
  // Thư mục chưa gán nhóm thì đoán theo tên tệp; tệp ngoài mọi thư mục con thì chưa gán máy, vào nhóm Khác
  assert.equal(byTen['Kiem dinh thiet bi nang 2026'].nhom, 'KIEMDINH');
  assert.deepEqual([byTen['Hop dong mua may dong bao'].ma, byTen['Hop dong mua may dong bao'].nhom], ['', 'KHAC']);
  // Tệp lớn hoặc loại tệp app không xem được: trả link Drive, không đưa nội dung qua máy chủ
  const mo = ok(b.call('docGet', { id: cad.id }, ql));
  assert.equal(mo.data, undefined); assert.ok(/drive\.google\.com/.test(mo.link));
  // Gán hàng loạt: hợp đồng vào máy M011 và nhóm Khác, kiểm định thiết bị nâng vào M037
  const hd = byTen['Hop dong mua may dong bao'], knang = byTen['Kiem dinh thiet bi nang 2026'];
  err(b.call('docAssign', { ids: [], ma: 'M011' }, ql), 'THIEU_CHON');
  err(b.call('docAssign', { ids: [hd.id], ma: 'M999' }, ql), 'KHONG_CO_MAY');
  err(b.call('docAssign', { ids: [hd.id], nhom: 'XXX' }, ql), 'NHOM_SAI');
  err(b.call('docAssign', { ids: [hd.id], ma: 'M011' }, kt), 'KHONG_QUYEN');
  r = ok(b.call('docAssign', { ids: [hd.id, knang.id], ma: 'M011', nhom: 'KIEMDINH' }, ql));
  assert.equal(r.n, 2);
  assert.equal(r.tlInfo.dem.chuaGanMay, 0);
  let ds = {}; r.taiLieu.forEach((x) => { ds[x.id] = x; });
  assert.deepEqual([ds[hd.id].ma, ds[hd.id].nhom], ['M011', 'KIEMDINH']);
  // Bản hiện hành: cùng máy, cùng nhóm thì chỉ một bản là hiện hành
  assert.deepEqual([ds[hd.id].hienHanh, ds[knang.id].hienHanh], [true, true]);
  r = ok(b.call('docCurrent', { id: knang.id }, ql));
  ds = {}; r.taiLieu.forEach((x) => { ds[x.id] = x; });
  assert.deepEqual([ds[knang.id].hienHanh, ds[hd.id].hienHanh], [true, false]);
  // Kỹ thuật không nhận danh mục và không nhận thông tin thư mục
  const dkt = ok(b.call('data', {}, kt));
  assert.deepEqual(dkt.taiLieu, []); assert.equal(dkt.tlInfo, null);
  assert.ok(ok(b.call('data', {}, ad)).tlInfo.id);
  // Bỏ khỏi danh mục: tệp gốc trên Drive của nhà máy không bị xoá; quét lại không thêm lại tài liệu đã bỏ
  ok(b.call('docDelete', { id: hd.id }, ql));
  assert.equal(D.getFileById(roi.getId()).isTrashed(), false, 'tệp gốc trên Drive không bị xoá');
  r = ok(b.call('docScan', {}, ql));
  assert.equal(r.quet.moi, 0, 'tài liệu đã bỏ khỏi danh mục thì quét lại không thêm lại');
  assert.equal(r.taiLieu.filter((x) => x.id === hd.id).length, 0);
  // Tệp bị xoá trên Drive: đánh dấu không còn, giữ nguyên dòng đã gán
  dwg.setTrashed(true);
  r = ok(b.call('docScan', {}, ql));
  assert.equal(r.quet.moi, 0);
  ds = {}; r.taiLieu.forEach((x) => { ds[x.id] = x; });
  assert.deepEqual([ds[cad.id].conTrenDrive, ds[cad.id].ma], [false, 'M039']);
  assert.equal(r.tlInfo.dem.mat, 1);
});

test('giá điện: mặc định giá EVN 22 kV, sửa theo ngày áp dụng, VAT, sản lượng tháng; chỉ quản lý thấy và sửa', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  let d = ok(b.call('data', {}, ql));
  assert.deepEqual(d.caiDat.giaDien, [{ tu: '2025-05-10', bt: 1833, cd: 3398, td: 1190 }]);
  assert.equal(d.caiDat.vatDien, 8);
  assert.equal(ok(b.call('data', {}, kt)).caiDat.giaDien, undefined, 'kỹ thuật không nhận giá điện');
  err(b.call('saveGiaDien', { giaDien: [{ tu: '2026-01-01', bt: 2000, cd: 3500, td: 1300 }], vatDien: 8 }, kt), 'KHONG_QUYEN');
  const r = ok(b.call('saveGiaDien', { giaDien: [{ tu: '2026-11-01', bt: '1 950', cd: 3600, td: 1250 }, { tu: '2025-05-10', bt: 1833, cd: 3398, td: 1190 }], vatDien: 10, dvSanLuong: 'miếng' }, ql));
  assert.deepEqual(r.caiDat.giaDien.map((x) => x.tu), ['2025-05-10', '2026-11-01']);
  assert.equal(r.caiDat.giaDien[1].bt, 1950); assert.equal(r.caiDat.vatDien, 10); assert.equal(r.caiDat.dvSanLuong, 'miếng');
  err(b.call('saveGiaDien', { giaDien: [{ tu: '2026-11-01', bt: 0, cd: 3600, td: 1250 }], vatDien: 8 }, ql), 'GIA_SAI');
  err(b.call('saveGiaDien', { giaDien: [{ tu: '2026-11-01', bt: 1, cd: 2, td: 3 }, { tu: '2026-11-01', bt: 1, cd: 2, td: 3 }], vatDien: 8 }, ql), 'GIA_TRUNG');
  assert.deepEqual(ok(b.call('saveSanLuong', { thang: '2026-09', sl: '12 500 000' }, ql)).caiDat.sanLuong, { '2026-09': 12500000 });
  assert.deepEqual(ok(b.call('saveSanLuong', { thang: '2026-09', sl: '' }, ql)).caiDat.sanLuong, {});
  err(b.call('saveSanLuong', { thang: '2026-13', sl: 5 }, ql), 'SO_SAI');
});

test('sửa chữa ghi theo chuyền: thiết bị là mã chuyền (máy chính) hoặc máy ngoài chuyền; mã lạ báo lỗi', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  ok(b.call('data', {}, ql));
  const uKT = ok(b.call('data', {}, ql)).nhanVien.find((n) => n.maNV === 'NV003').id;
  const r = ok(b.call('saveRepair', { moTa: 'Chuyền 01 dừng do kẹt vật liệu ở cụm cắt', ketQua: 'Gỡ kẹt, chỉnh dao cắt', nguyenNhan: 'Kẹt vật liệu', uidLam: uKT, ma: 'vky01', gioDung: 0.5 }, ql)).congViec;
  assert.deepEqual([r.ma, r.trangThai, r.nguon], ['VKY01', 'DONG', 'SC']);
  const v = ok(b.call('saveTask', { tieuDe: 'Kiểm tra cụm dán keo chuyền 16', loai: 'SUA', ma: 'VKY16' }, ql)).congViec;
  assert.equal(v.ma, 'VKY16');
  err(b.call('saveRepair', { moTa: 'x', ketQua: 'y', nguyenNhan: 'z', uidLam: uKT, ma: 'VKY99' }, ql), 'KHONG_CO_MAY');
  // Máy ngoài chuyền vẫn chọn được
  assert.equal(ok(b.call('saveRepair', { moTa: 'Máy nén khí kêu to', ketQua: 'Siết bu lông', nguyenNhan: 'Bu lông lỏng', uidLam: uKT, ma: 'M038' }, ql)).congViec.ma, 'M038');
});

test('phân quyền xem: Quản lý, Quản trị thấy hết; kỹ thuật chỉ việc của mình và mọi việc Sửa chữa / Bảo dưỡng, không xem kho, việc lặp', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ad = b.login('NV001', '111111'), ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333'), kt2 = b.login('NV004', '444444');
  const d0 = ok(b.call('data', {}, ql)), uid = (ma) => d0.nhanVien.find((n) => n.maNV === ma).id;
  const viec = (p) => ok(b.call('saveTask', p, ql)).congViec;
  const vs = viec({ tieuDe: 'Vệ sinh kho nguyên liệu', loai: 'VS', uidLam: uid('NV004') });
  const sua = viec({ tieuDe: 'Sửa băng tải chuyền 02', loai: 'SUA', ma: 'VKY02', uidLam: uid('NV004') });
  const bd = viec({ tieuDe: 'Bảo dưỡng máy nén khí', loai: 'BD', ma: 'M038' });
  const ct = viec({ tieuDe: 'Cải tiến máng hứng dầu', loai: 'CT', uidLam: uid('NV003') });
  const khac = viec({ tieuDe: 'Sắp xếp tủ dụng cụ', loai: 'KHAC' });
  const ids = (u) => new Set(ok(b.call('data', {}, u)).congViec.map((x) => x.id));
  [ad, ql].forEach((u) => { const s = ids(u); [vs, sua, bd, ct, khac].forEach((x) => assert.ok(s.has(x.id), 'quản lý / quản trị thấy ' + x.tieuDe)); });
  const s = ids(kt);
  assert.ok(s.has(sua.id) && s.has(bd.id), 'kỹ thuật thấy mọi việc Sửa chữa, Bảo dưỡng (kể cả giao người khác, chưa giao)');
  assert.ok(s.has(ct.id), 'thấy việc giao cho mình');
  assert.ok(!s.has(vs.id) && !s.has(khac.id), 'không thấy việc loại khác của người khác');
  // Kỹ thuật không ghi việc được; việc loại khác giao cho mình thì mình thấy, người khác không
  err(b.call('saveTask', { tieuDe: 'Lắp quạt thông gió', loai: 'LAP' }, kt), 'KHONG_QUYEN');
  const lap = viec({ tieuDe: 'Lắp quạt thông gió', loai: 'LAP', uidLam: uid('NV003') });
  assert.ok(ids(kt).has(lap.id) && !ids(kt2).has(lap.id) && ids(ql).has(lap.id));
  // Thấy việc sửa chữa giao người khác nhưng không làm thay được
  err(b.call('updateTask', { id: sua.id, buoc: 'batdau' }, kt), 'KHONG_QUYEN');
  // Kho linh kiện, việc lặp lại: chỉ Quản lý, Quản trị
  const dk = ok(b.call('data', {}, kt)), dq = ok(b.call('data', {}, ql));
  assert.equal(dk.kho, null);
  assert.ok(dq.kho && typeof dq.kho === 'object');
  assert.deepEqual(dk.viecLap, []);
  err(b.call('catalog', {}, kt), 'KHONG_QUYEN');
  ok(b.call('catalog', {}, ql)); ok(b.call('catalog', {}, ad));
  // Điện / nước, máy, lịch sử bảo dưỡng: vẫn đủ để làm việc
  assert.ok(dk.congTo.length > 0 && dk.may.length === dq.may.length && dk.lichSu.length === dq.lichSu.length);
  // Lịch sử sửa chữa (bản ghi SC) của người khác: kỹ thuật vẫn xem được
  const sc = ok(b.call('saveRepair', { moTa: 'Máy nén khí kêu to', ketQua: 'Siết bu lông', nguyenNhan: 'Bu lông lỏng', uidLam: uid('NV003'), ma: 'M038' }, ql)).congViec;
  assert.ok(ids(kt).has(sc.id));
});

test('tăng ca: mỗi người ghi của mình, Quản lý ghi hộ và xem hết; số giờ tự tính kể cả qua 0 giờ; xoá được; ca làm việc sửa được', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333'), kt2 = b.login('NV004', '444444'), ad = b.login('NV001', '111111');
  const d0 = ok(b.call('data', {}, ql)), uid = (ma) => d0.nhanVien.find((n) => n.maNV === ma).id;
  const cua = (u) => ok(b.call('data', {}, u)).tangCa;
  const goc = { kt: cua(kt).length, kt2: cua(kt2).length, ql: cua(ql).length };   // bản xem thử có sẵn vài bản ghi mẫu
  // Ca làm việc mặc định gửi cho mọi người để điền sẵn giờ
  assert.deepEqual(ok(b.call('data', {}, kt)).caiDat.caTangCa.map((c) => c.k), ['HC', 'NGAY', 'DEM', 'CN']);
  assert.equal(ok(b.call('data', {}, kt)).caiDat.gioTCThang, 40);
  // Kỹ thuật ghi tăng ca của mình, số giờ tự tính
  const x = ok(b.call('saveOT', { ngay: '2026-10-14', ca: 'HC', tu: '17:30', den: '19:30', lyDo: 'Sửa máy in phun VKY01' }, kt)).tangCa;
  assert.deepEqual([x.uid, x.soGio, x.ca], [uid('NV003'), 2, 'HC']);
  assert.ok(x.lyDoDich, 'lý do được dịch sang tiếng Trung');
  // Qua 0 giờ: 22:00 → 02:00 là 4 tiếng
  assert.equal(ok(b.call('saveOT', { ngay: '2026-10-13', ca: 'DEM', tu: '22:00', den: '02:00' }, kt)).tangCa.soGio, 4);
  // Sửa tay số giờ thì giữ nguyên số đã sửa
  const y = ok(b.call('saveOT', { id: x.id, ngay: x.ngay, ca: 'HC', tu: '17:30', den: '19:30', soGio: 1.5 }, kt)).tangCa;
  assert.deepEqual([y.id, y.soGio], [x.id, 1.5]);
  // Giờ sai, ca lạ: báo lỗi
  err(b.call('saveOT', { ngay: '2026-10-14', ca: 'HC', tu: '25:00', den: '19:30' }, kt), 'GIO_SAI');
  err(b.call('saveOT', { ngay: '2026-10-14', ca: 'XX', tu: '17:30', den: '19:30' }, kt), 'CA_SAI');
  err(b.call('saveOT', { ngay: '2026-10-14', ca: 'HC', tu: '17:30', den: '19:30', soGio: 0 }, kt), 'GIO_TC_SAI');
  // Không ghi hộ người khác được
  err(b.call('saveOT', { uid: uid('NV004'), ngay: '2026-10-14', ca: 'HC', tu: '17:30', den: '19:30' }, kt), 'KHONG_QUYEN');
  // Quản lý ghi hộ được
  const z = ok(b.call('saveOT', { uid: uid('NV004'), ngay: '2026-10-14', ca: 'CN', tu: '08:00', den: '17:00' }, ql)).tangCa;
  assert.deepEqual([z.uid, z.soGio], [uid('NV004'), 9]);
  // Ai thấy gì: kỹ thuật chỉ thấy của mình, Quản lý và Quản trị thấy hết
  assert.ok(cua(kt).every((r) => r.uid === uid('NV003')), 'kỹ thuật chỉ nhận bản ghi của mình');
  assert.equal(cua(kt).length, goc.kt + 2);
  assert.ok(cua(kt2).every((r) => r.uid === uid('NV004')));
  assert.equal(cua(kt2).length, goc.kt2 + 1);
  assert.equal(cua(ql).length, goc.ql + 3);
  assert.equal(cua(ad).length, goc.ql + 3);
  assert.ok(cua(ql).length > cua(kt).length, 'Quản lý thấy nhiều hơn kỹ thuật');
  // Xoá: của mình được, của người khác thì không; Quản lý xoá được mọi bản ghi
  err(b.call('deleteOT', { id: z.id }, kt), 'KHONG_QUYEN');
  assert.equal(ok(b.call('deleteOT', { id: x.id }, kt)).xoaTC, x.id);
  assert.equal(cua(kt).length, goc.kt + 1);
  assert.equal(ok(b.call('deleteOT', { id: z.id }, ql)).xoaTC, z.id);
  // Thông tin in trên đơn: mỗi người tự sửa của mình
  const me = ok(b.call('saveProfile', { maThe: 'V25066', boPhan: 'Kỹ thuật sản xuất', chucVu: 'Kỹ sư' }, kt)).me;
  assert.deepEqual([me.maThe, me.chucVu], ['V25066', 'Kỹ sư']);
  assert.ok(me.boPhanZh, 'bộ phận tự dịch sang tiếng Trung');
  assert.equal(ok(b.call('data', {}, kt)).me.maThe, 'V25066');
  // Kỹ thuật không thấy mã thẻ của người khác, Quản lý thì thấy
  assert.equal(ok(b.call('data', {}, kt2)).nhanVien.find((n) => n.maNV === 'NV003').maThe, undefined);
  assert.equal(ok(b.call('data', {}, ql)).nhanVien.find((n) => n.maNV === 'NV003').maThe, 'V25066');
  // Ca làm việc: chỉ Quản lý sửa
  err(b.call('saveOTCfg', { ca: [{ k: 'HC', ten: 'Hành chính', zh: '行政班', tu: '17:00', den: '19:00' }] }, kt), 'KHONG_QUYEN');
  const cd = ok(b.call('saveOTCfg', { ca: [{ k: 'HC', ten: 'Hành chính', zh: '行政班', tu: '17:00', den: '19:00' },
    { k: 'DEM', ten: 'Ca đêm', zh: '夜班', tu: '06:00', den: '08:00' }], gioTCThang: 36, gioTCNam: 180 }, ql)).caiDat;
  assert.deepEqual([cd.caTangCa.length, cd.caTangCa[0].tu, cd.gioTCThang, cd.gioTCNam], [2, '17:00', 36, 180]);
  err(b.call('saveOTCfg', { ca: [{ k: 'HC', ten: 'Hành chính', tu: '99:00', den: '19:00' }] }, ql), 'GIO_SAI');
  // Ca đã bỏ thì không ghi tăng ca theo ca đó nữa
  err(b.call('saveOT', { ngay: '2026-10-11', ca: 'CN', tu: '08:00', den: '17:00' }, kt), 'CA_SAI');
});

test('lịch trực tuần: Quản lý xếp người và nội dung, tự dịch; sửa tay bản dịch thì không dịch đè; kỹ thuật chỉ xem', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const kt3 = nv.find((x) => x.vaiTro === 'kythuat');
  const mot = (r) => { assert.equal(r.dsLichTruc.length, 1, JSON.stringify(r)); return r.dsLichTruc[0]; };

  // Chỉ Quản lý, Quản trị mới xếp được
  err(b.call('dutySet', { ngay: '2026-10-21', uid: kt3.id, noiDung: 'Trực điện xưởng 1' }, b.kt), 'KHONG_QUYEN');
  const x = mot(ok(b.call('dutySet', { ngay: '2026-10-21', uid: kt3.id, noiDung: 'Trực điện xưởng 1' }, b.ql)));
  assert.equal(x.uid, kt3.id);
  assert.equal(x.ten, kt3.ten);
  assert.equal(x.noiDung, 'Trực điện xưởng 1');
  assert.ok(x.noiDungDich, 'phải có bản dịch tiếng Trung');

  // Ngày sai, người không có
  err(b.call('dutySet', { ngay: '2026-13-45', uid: kt3.id }, b.ql), 'NGAY_SAI');
  err(b.call('dutySet', { ngay: '2026-10-22', uid: 'U999' }, b.ql), 'KHONG_CO_NV');

  // Chỉ gửi nội dung: giữ người đang xếp
  const y = mot(ok(b.call('dutySet', { ngay: '2026-10-21', noiDung: 'Ghi số điện kỳ 20/10' }, b.ql)));
  assert.equal(y.uid, kt3.id);
  assert.equal(y.noiDung, 'Ghi số điện kỳ 20/10');

  // Sửa tay bản dịch tiếng Trung thì giữ nguyên, lần sau không dịch đè
  const z = mot(ok(b.call('dutySet', { ngay: '2026-10-21', noiDung: 'Ghi số điện kỳ 20/10', noiDungDich: '抄录10月20日电表' }, b.ql)));
  assert.equal(z.noiDungDich, '抄录10月20日电表');
  const z2 = mot(ok(b.call('dutySet', { ngay: '2026-10-21', uid: kt3.id }, b.ql)));
  assert.equal(z2.noiDungDich, '抄录10月20日电表');

  // Một người một ngày thì vẫn chỉ một dòng, không sinh thêm dòng mới
  assert.equal(b.ctx.docTho('LichTruc').filter((r) => r[0] === '2026-10-21').length, 1);

  // Kỹ thuật xem được lịch (để biết ai trực)
  const dsKT = ok(b.call('data', {}, b.kt)).lichTruc;
  assert.equal(dsKT.length, 1);
  assert.equal(dsKT[0].uid, kt3.id);

  // Bỏ trống ngày
  const bo = ok(b.call('dutySet', { ngay: '2026-10-21', uid: '', noiDung: '' }, b.ql));
  assert.deepEqual(bo.dsLichTruc, [], 'ngày trống thì không còn lượt trực nào');
  assert.equal(ok(b.call('data', {}, b.ql)).lichTruc.filter((r) => r.ngay === '2026-10-21').length, 0);
});

test('lịch trực: xếp nhiều người cùng một ngày, mỗi người một nội dung riêng', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const [a1, a2, a3] = nv;
  const ngay = '2026-10-21';
  const r = ok(b.call('dutySet', { ngay, ds: [
    { uid: a1.id, noiDung: 'Trực sửa chữa máy' },
    { uid: a2.id, noiDung: 'Vệ sinh tủ điện' }
  ] }, b.ql));
  assert.equal(r.dsLichTruc.length, 2, 'hai người cùng một ngày');
  assert.deepEqual(r.dsLichTruc.map((x) => x.uid), [a1.id, a2.id]);
  assert.deepEqual(r.dsLichTruc.map((x) => x.ten), [a1.ten, a2.ten]);
  assert.equal(r.dsLichTruc[0].noiDung, 'Trực sửa chữa máy');
  assert.equal(r.dsLichTruc[1].noiDung, 'Vệ sinh tủ điện');
  assert.ok(r.dsLichTruc[1].noiDungDich, 'người thứ hai cũng được dịch');
  assert.deepEqual(r.trucNgays, [ngay]);
  assert.equal(b.ctx.docTho('LichTruc').filter((x) => x[0] === ngay).length, 2, 'mỗi người một dòng');

  // Thêm người thứ ba, sửa nội dung người đầu: bản dịch của người không đổi thì giữ nguyên
  const zh1 = r.dsLichTruc[0].noiDungDich;
  const r2 = ok(b.call('dutySet', { ngay, ds: [
    { uid: a1.id, noiDung: 'Trực sửa chữa máy' },
    { uid: a2.id, noiDung: 'Vệ sinh tủ điện' },
    { uid: a3.id, noiDung: 'Kiểm tra phòng máy nén khí' }
  ] }, b.ql));
  assert.equal(r2.dsLichTruc.length, 3);
  assert.equal(r2.dsLichTruc[0].noiDungDich, zh1, 'nội dung không đổi thì không dịch lại');

  // Bỏ người giữa: còn hai người, không sinh dòng rác
  const r3 = ok(b.call('dutySet', { ngay, ds: [{ uid: a1.id, noiDung: 'Trực sửa chữa máy' }, { uid: a3.id, noiDung: 'Kiểm tra phòng máy nén khí' }] }, b.ql));
  assert.deepEqual(r3.dsLichTruc.map((x) => x.uid), [a1.id, a3.id]);
  assert.equal(ok(b.call('data', {}, b.ql)).lichTruc.filter((x) => x.ngay === ngay).length, 2,
    'dòng của người đã bỏ không còn hiện ra');

  // Cùng một người gửi hai lần trong một ngày thì chỉ tính một
  const r4 = ok(b.call('dutySet', { ngay, ds: [{ uid: a1.id, noiDung: 'A' }, { uid: a1.id, noiDung: 'B' }] }, b.ql));
  assert.equal(r4.dsLichTruc.length, 1);
  assert.equal(r4.dsLichTruc[0].noiDung, 'A');

  // Tối đa 6 người một ngày
  const r5 = ok(b.call('dutySet', { ngay, ds: nv.slice(0, 8).map((n) => ({ uid: n.id, noiDung: 'Trực' })) }, b.ql));
  assert.ok(r5.dsLichTruc.length <= 6, 'không quá sáu người một ngày: ' + r5.dsLichTruc.length);
});

test('lịch trực: chép tuần mang theo cả hai người của từng ngày', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  ok(b.call('dutySet', { ngay: '2026-10-19', ds: [{ uid: nv[0].id, noiDung: 'Trực A' }, { uid: nv[1].id, noiDung: 'Trực B' }] }, b.ql));
  ok(b.call('dutySet', { ngay: '2026-10-21', ds: [{ uid: nv[2].id, noiDung: 'Trực C' }] }, b.ql));
  const r = ok(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 2 }, b.ql));
  assert.equal(r.n, 6, 'hai tuần × (2 + 1) lượt trực');
  const ds = ok(b.call('data', {}, b.ql)).lichTruc;
  const t2 = ds.filter((x) => x.ngay === '2026-10-26');
  assert.deepEqual(t2.map((x) => x.uid), [nv[0].id, nv[1].id], 'tuần sau vẫn đủ hai người');
  assert.deepEqual(t2.map((x) => x.noiDung), ['Trực A', 'Trực B']);
  assert.equal(ds.filter((x) => x.ngay === '2026-10-28').length, 1);
});

test('phân công ca trực: danh sách riêng, xếp tay từng ô, luân phiên tiếp nối tuần trước; người nghỉ không được xếp nữa', () => {
  const b = setup();
  const nt = ok(b.call('data', {}, b.ql)).nguoiTruc;
  const sx = nt.filter((x) => x.nhom === 'SX'), kho = nt.filter((x) => x.nhom === 'KHO');
  assert.equal(sx.length, 7);
  assert.equal(kho.length, 2);
  assert.equal(sx[0].ten, 'TEST Trực SX 1');
  assert.equal(sx[0].tenZh, 'TEST 生产值班1');
  assert.equal(sx[0].dienThoai, '0900000001');   // giữ số 0 đầu

  // Tuần phải là thứ Hai
  err(b.call('shiftRotate', { tuNgay: '2026-10-21' }, b.ql), 'TUAN_SAI');
  err(b.call('shiftRotate', { tuNgay: '2026-10-19' }, b.kt), 'KHONG_QUYEN');

  // Sản xuất xếp theo CẶP (hai người cùng số cặp), kho ngũ kim hai người thì luân phiên nhau
  assert.deepEqual(sx.slice(0, 6).map((x) => x.cap), [1, 1, 2, 2, 3, 3]);
  assert.equal(sx[6].cap, 0, 'người lẻ chưa ghép cặp');
  assert.equal(kho[0].cap, 0);

  // Tuần đầu: cặp 1, người thứ nhất ca ngày
  const t1 = ok(b.call('shiftRotate', { tuNgay: '2026-10-19' }, b.ql)).phanCa;
  const o = (ds, nhom, ca) => ds.find((x) => x.nhom === nhom && x.ca === ca);
  assert.equal(t1.length, 4);
  assert.equal(o(t1, 'SX', 'NGAY').ten, sx[0].ten);
  assert.equal(o(t1, 'SX', 'DEM').ten, sx[1].ten);
  assert.equal(o(t1, 'SX', 'NGAY').dienThoai, sx[0].dienThoai);
  assert.equal(o(t1, 'KHO', 'NGAY').ten, kho[0].ten);
  assert.equal(o(t1, 'KHO', 'DEM').ten, kho[1].ten);

  // Tuần thứ hai: vẫn cặp đó, đổi ca cho nhau. Kho hai người cũng đổi chỗ
  const t2 = ok(b.call('shiftRotate', { tuNgay: '2026-10-26' }, b.ql)).phanCa;
  assert.equal(o(t2, 'SX', 'NGAY').ten, sx[1].ten);
  assert.equal(o(t2, 'SX', 'DEM').ten, sx[0].ten);
  assert.equal(o(t2, 'KHO', 'NGAY').ten, kho[1].ten);
  assert.equal(o(t2, 'KHO', 'DEM').ten, kho[0].ten);

  // Tuần thứ ba: hết hai tuần nên sang cặp sau
  const t3 = ok(b.call('shiftRotate', { tuNgay: '2026-11-02' }, b.ql)).phanCa;
  assert.equal(o(t3, 'SX', 'NGAY').ten, sx[2].ten);
  assert.equal(o(t3, 'SX', 'DEM').ten, sx[3].ten);
  // Tuần thứ tư: cặp đó đổi ca
  const t4 = ok(b.call('shiftRotate', { tuNgay: '2026-11-09' }, b.ql)).phanCa;
  assert.equal(o(t4, 'SX', 'NGAY').ten, sx[3].ten);
  assert.equal(o(t4, 'SX', 'DEM').ten, sx[2].ten);
  // Hết ba cặp thì quay vòng về cặp đầu
  ok(b.call('shiftRotate', { tuNgay: '2026-11-16' }, b.ql));
  ok(b.call('shiftRotate', { tuNgay: '2026-11-23' }, b.ql));
  const t7 = ok(b.call('shiftRotate', { tuNgay: '2026-11-30' }, b.ql)).phanCa;
  assert.equal(o(t7, 'SX', 'NGAY').ten, sx[0].ten);
  assert.equal(o(t7, 'SX', 'DEM').ten, sx[1].ten);

  // Xếp tay một ô, không đụng ô khác
  const tay = ok(b.call('shiftSet', { tuNgay: '2026-10-26', nhom: 'SX', ca: 'NGAY', id: sx[6].id }, b.ql)).phanCa[0];
  assert.equal(tay.ten, sx[6].ten);
  err(b.call('shiftSet', { tuNgay: '2026-10-26', nhom: 'KHO', ca: 'NGAY', id: sx[0].id }, b.ql), 'KHAC_NHOM');
  err(b.call('shiftSet', { tuNgay: '2026-10-26', nhom: 'SX', ca: 'TRUA', id: sx[0].id }, b.ql), 'CA_SAI');
  const pc = ok(b.call('data', {}, b.kt)).phanCa;
  assert.equal(pc.filter((x) => x.tuNgay === '2026-10-26').length, 4);
  assert.equal(pc.find((x) => x.tuNgay === '2026-10-26' && x.nhom === 'SX' && x.ca === 'DEM').ten, sx[0].ten);

  // Bỏ trống một ô
  const trong = ok(b.call('shiftSet', { tuNgay: '2026-11-02', nhom: 'SX', ca: 'NGAY', id: '' }, b.ql)).phanCa[0];
  assert.equal(trong.ten, '');
  assert.equal(trong.nguoiId, '');
});

test('luân phiên ca trực (v2.113): đủ hai tuần thì sang cặp đã nghỉ lâu nhất, không phải cặp số kế tiếp; ca đổi theo lần trực trước của cặp', () => {
  const b = setup();
  const nt = ok(b.call('data', {}, b.ql)).nguoiTruc;
  const sx = nt.filter((x) => x.nhom === 'SX' && x.hoatDong).sort((a, c) => a.thuTu - c.thuTu);
  const [n1, c1, d2, t2, v3, h3] = sx;   // cặp 1: n1 c1 · cặp 2: d2 t2 · cặp 3: v3 h3
  const dat = (tu, ngay, dem) => {
    ok(b.call('shiftSet', { tuNgay: tu, nhom: 'SX', ca: 'NGAY', id: ngay.id }, b.ql));
    ok(b.call('shiftSet', { tuNgay: tu, nhom: 'SX', ca: 'DEM', id: dem.id }, b.ql));
  };
  const xep = (tu) => {
    const r = ok(b.call('shiftRotate', { tuNgay: tu }, b.ql)).phanCa;
    const f = (ca) => r.find((x) => x.nhom === 'SX' && x.ca === ca).nguoiId;
    return [f('NGAY'), f('DEM')];
  };
  // Lịch tay đúng như tổ đang quay: cặp 1 → cặp 3 → cặp 2, mỗi cặp hai tuần
  dat('2026-11-23', c1, n1); dat('2026-11-30', n1, c1);
  dat('2026-12-07', h3, v3); dat('2026-12-14', v3, h3);
  dat('2026-12-21', t2, d2); dat('2026-12-28', d2, t2);
  // Cặp 2 vừa đủ hai tuần: phải sang cặp 1 (nghỉ lâu nhất), không phải cặp 3 vừa trực 07–20/12
  assert.deepEqual(xep('2027-01-04'), [c1.id, n1.id], 'cặp 1, ca đổi so với lần trực 30/11 (Ninh ngày → lần này Công ngày)');
  assert.deepEqual(xep('2027-01-11'), [n1.id, c1.id], 'tuần hai của cặp 1, đổi ca');
  assert.deepEqual(xep('2027-01-18'), [h3.id, v3.id], 'rồi tới cặp 3');
  assert.deepEqual(xep('2027-01-25'), [v3.id, h3.id]);
  assert.deepEqual(xep('2027-02-01'), [t2.id, d2.id], 'rồi cặp 2, giữ đúng vòng 1 → 3 → 2');
  assert.deepEqual(xep('2027-02-08'), [d2.id, t2.id]);
  assert.deepEqual(xep('2027-02-15'), [c1.id, n1.id], 'hết vòng quay lại cặp 1');
  // Sáu tuần liền: mỗi cặp đúng hai tuần, không cặp nào bị bỏ hay lặp
  const dem = {};
  ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08'].forEach((tu) => {
    const r = ok(b.call('data', {}, b.ql)).phanCa.find((x) => x.tuNgay === tu && x.nhom === 'SX' && x.ca === 'NGAY');
    const cap = sx.find((x) => x.id === r.nguoiId).cap;
    dem[cap] = (dem[cap] || 0) + 1;
  });
  assert.deepEqual(dem, { 1: 2, 2: 2, 3: 2 });
  // Xếp lại một tuần đã có (bấm luân phiên hai lần) cho cùng kết quả, vì chỉ xem các tuần trước nó
  assert.deepEqual(xep('2027-01-04'), [c1.id, n1.id]);
  // Tuần trước là lịch tay lẫn cặp / bỏ trống thì vẫn chọn cặp nghỉ lâu nhất
  ok(b.call('shiftSet', { tuNgay: '2027-02-15', nhom: 'SX', ca: 'NGAY', id: '' }, b.ql));
  ok(b.call('shiftSet', { tuNgay: '2027-02-15', nhom: 'SX', ca: 'DEM', id: '' }, b.ql));
  assert.deepEqual(xep('2027-02-15'), [c1.id, n1.id], 'tuần trống không tính là đã trực');
});

test('danh sách người trực ca: sửa tên, thêm người, bỏ khỏi danh sách là đánh dấu đã nghỉ và không xếp luân phiên nữa', () => {
  const b = setup();
  const nt0 = ok(b.call('data', {}, b.ql)).nguoiTruc;
  const kho = nt0.filter((x) => x.nhom === 'KHO');

  err(b.call('shiftPeople', { ds: nt0 }, b.kt), 'KHONG_QUYEN');
  err(b.call('shiftPeople', { ds: [] }, b.ql), 'CAN_NGUOI');

  // Bỏ một người kho khỏi danh sách (đã nghỉ) + thêm người mới + sửa số điện thoại
  const con = nt0.filter((x) => x.id !== kho[1].id).map((x) => Object.assign({}, x));
  con.find((x) => x.id === kho[0].id).dienThoai = '0912 345 678';
  con.push({ ten: 'Trần Thị Mới', tenZh: '陈氏新', dienThoai: '0988777666', nhom: 'KHO' });
  const sau = ok(b.call('shiftPeople', { ds: con }, b.ql)).nguoiTruc;
  const nghi = sau.find((x) => x.id === kho[1].id);
  assert.equal(nghi.hoatDong, false, 'người bị bỏ khỏi danh sách = đã nghỉ, vẫn còn dòng');
  assert.equal(sau.find((x) => x.id === kho[0].id).dienThoai, '0912 345 678');
  const moi = sau.find((x) => x.ten === 'Trần Thị Mới');
  assert.ok(moi && moi.id && moi.hoatDong);
  assert.equal(moi.tenZh, '陈氏新');

  // Luân phiên chỉ lấy người còn làm
  const t1 = ok(b.call('shiftRotate', { tuNgay: '2026-10-19' }, b.ql)).phanCa;
  const tenKho = t1.filter((x) => x.nhom === 'KHO').map((x) => x.ten);
  assert.ok(!tenKho.includes(kho[1].ten), 'người đã nghỉ không được xếp nữa');
  assert.deepEqual(tenKho.sort(), [kho[0].ten, 'Trần Thị Mới'].sort());
});

test('kho: mỗi lần nhập file đều ghi nhớ tồn của từng mã, có mốc thời gian và nhật ký nhập', () => {
  const b = setup();
  const nhap = (ds, file) => ok(b.call('importKho', { file, soDong: ds.length, ds }, b.ql));

  b.setNow('2026-09-05T09:00:00Z');
  nhap([{ ma: 'A1', ten: 'Vòng bi 6009', ton: 8 }, { ma: 'A2', ten: 'Dây curoa', ton: 4 }, { ma: 'A3', ten: 'Chốt', ton: 50 }], 'erp0905.xlsx');
  b.setNow('2026-09-15T09:00:00Z');
  nhap([{ ma: 'A1', ten: 'Vòng bi 6009', ton: 3 }, { ma: 'A2', ten: 'Dây curoa', ton: 1 }, { ma: 'A3', ten: 'Chốt', ton: 50 }], 'erp0915.xlsx');
  b.setNow('2026-09-26T09:00:00Z');
  const r = nhap([{ ma: 'A1', ten: 'Vòng bi 6009', ton: 0 }, { ma: 'A3', ten: 'Chốt', ton: 50 }], 'erp0926.xlsx');

  const by = {};
  r.ds.forEach((x) => { by[x.ma] = x; });
  assert.deepEqual(by.A1.tonCu, [8, 3, 0], 'nhớ tồn qua từng lần nhập');
  assert.deepEqual(by.A2.tonCu, [4, 1, 0], 'mã biến mất khỏi file được ghi là tồn 0');
  assert.deepEqual(by.A3.tonCu, [50, 50, 50]);

  // Mốc thời gian của ba lần nhập, khớp thứ tự với dãy tồn
  const k = ok(b.call('catalog', {}, b.ql));
  assert.equal(k.moc.length, 3);
  assert.deepEqual(k.moc.map((m) => m.luc.slice(0, 10)), ['2026-09-05', '2026-09-15', '2026-09-26']);
  assert.equal(k.moc[2].file, 'erp0926.xlsx');

  // Nhật ký nhập file: mỗi lần một dòng, mới nhất lên đầu
  assert.equal(k.nhatKy.length, 3);
  assert.equal(k.nhatKy[0].file, 'erp0926.xlsx');
  assert.equal(k.nhatKy[0].nguoi, 'Quản lý');
  assert.equal(k.nhatKy[0].soMa, 2);
  assert.equal(k.nhatKy[2].file, 'erp0905.xlsx');
  assert.equal(b.ctx.docTho('NhapKho').filter((x) => x[0]).length, 3);
});

test('kho: ngưỡng gần hết hàng mặc định là 1, Quản lý sửa được, kỹ thuật thì không', () => {
  const b = setup();
  assert.equal(ok(b.call('data', {}, b.ql)).caiDat.khoGanHet, 1, 'mặc định 1');
  assert.equal(ok(b.call('data', {}, b.kt)).caiDat.khoGanHet, 1, 'kỹ thuật cũng nhận ngưỡng để tự tính');

  err(b.call('saveKhoCfg', { ganHet: 2 }, b.kt), 'KHONG_QUYEN');
  err(b.call('saveKhoCfg', { ganHet: -1 }, b.ql), 'SO_SAI');
  err(b.call('saveKhoCfg', { ganHet: '' }, b.ql), 'SO_SAI');
  assert.equal(ok(b.call('saveKhoCfg', { ganHet: 3 }, b.ql)).caiDat.khoGanHet, 3);
  assert.equal(ok(b.call('data', {}, b.ql)).caiDat.khoGanHet, 3);
});

test('lưu ca làm việc không xoá mất các cài đặt khác (giá điện, sản lượng, ngưỡng kho)', () => {
  const b = setup();
  ok(b.call('saveGiaDien', { giaDien: [{ tu: '2026-01-01', bt: 2000, cd: 3500, td: 1200 }], vatDien: 10 }, b.ql));
  ok(b.call('saveSanLuong', { thang: '2026-09', sl: 123456 }, b.ql));
  ok(b.call('saveKhoCfg', { ganHet: 2 }, b.ql));

  ok(b.call('saveOTCfg', { ca: [{ k: 'HC', ten: 'Hành chính', zh: '行政班', tu: '17:30', den: '19:30' }], gioTCThang: 40, gioTCNam: 200 }, b.ql));

  const cd = ok(b.call('data', {}, b.ql)).caiDat;
  assert.equal(cd.giaDien[0].bt, 2000, 'giá điện còn nguyên');
  assert.equal(cd.vatDien, 10);
  assert.equal(cd.sanLuong['2026-09'], 123456, 'sản lượng còn nguyên');
  assert.equal(cd.khoGanHet, 2, 'ngưỡng kho còn nguyên');
  assert.equal(cd.caTangCa.length, 1, 'ca làm việc đã lưu');
});

test('tồn kho an toàn: nhập hàng loạt từ file, mã chưa có thì thêm vào kho coi như hết hàng', () => {
  const b = setup();
  ok(b.call('importKho', { file: 'erp.xlsx', soDong: 3, ds: [
    { ma: 'A1', ten: 'Vòng bi 6009', ton: 8 }, { ma: 'A2', ten: 'Dây curoa', ton: 4 }, { ma: 'A3', ten: 'Chốt', ton: 50 }] }, b.ql));

  err(b.call('importMin', { ds: [{ ma: 'A1', tonMin: 5 }] }, b.kt), 'KHONG_QUYEN');
  err(b.call('importMin', { ds: [] }, b.ql), 'KHO_TRONG');

  // Mã B9 không có trong file ERP (ERP chỉ xuất dòng còn tồn) → thêm vào kho với tồn 0
  const r = ok(b.call('importMin', { file: 'duphong.xlsm', ds: [
    { ma: 'A1', tonMin: 10 }, { ma: 'A2', tonMin: '' }, { ma: 'A3', tonMin: 20 },
    { ma: 'B9', tonMin: 3, ten: 'Súng bắn keo' }, { ma: 'B8', tonMin: '', ten: 'Không đặt, không thêm' }] }, b.ql));
  assert.equal(r.tk.dat, 2, 'A1 và A3 đã có trong kho');
  assert.equal(r.tk.them, 1, 'chỉ thêm mã có đặt tồn an toàn');
  assert.equal(r.tk.khongThay, 2);
  assert.deepEqual(r.thieu.sort(), ['B8', 'B9']);

  const by = {};
  r.ds.forEach((x) => { by[x.ma] = x; });
  assert.equal(by.A1.tonMin, 10);
  assert.equal(by.A1.ton, 8, 'không đụng tới tồn thật');
  assert.equal(by.A2.tonMin, undefined, 'để trống là chưa đặt tồn an toàn');
  assert.equal(by.B9.ton, 0, 'mã mới coi như hết hàng');
  assert.equal(by.B9.tonMin, 3);
  assert.equal(by.B9.ten, 'Súng bắn keo');
  assert.equal(by.B9.cf, undefined, 'đánh dấu ngoài file ERP');
  assert.equal(by.B8, undefined, 'mã không đặt tồn an toàn thì không thêm');

  // Không tự thêm khi app gửi themMoi = false
  const r2 = ok(b.call('importMin', { file: 'x.xlsx', themMoi: false, ds: [{ ma: 'C1', tonMin: 4, ten: 'Mã lạ' }] }, b.ql));
  assert.equal(r2.tk.them, 0);
  assert.equal(r2.ds.some((x) => x.ma === 'C1'), false);

  // Lần nhập ERP sau có hàng thì tồn tự cập nhật, tồn an toàn giữ nguyên
  const r3 = ok(b.call('importKho', { file: 'erp2.xlsx', soDong: 2, ds: [
    { ma: 'A1', ten: 'Vòng bi 6009', ton: 12 }, { ma: 'B9', ten: 'Súng bắn keo', ton: 5 }] }, b.ql));
  const sau = {};
  r3.ds.forEach((x) => { sau[x.ma] = x; });
  assert.equal(sau.B9.ton, 5);
  assert.equal(sau.B9.tonMin, 3, 'tồn an toàn không bị file ERP ghi đè');
  assert.equal(sau.A3.ton, 0, 'mã biến mất khỏi file ERP thì về 0');
  assert.equal(sau.A3.tonMin, 20);
});

test('mức báo thiếu theo phần trăm tồn kho an toàn: mặc định 15%, Quản lý sửa được', () => {
  const b = setup();
  const cd = ok(b.call('data', {}, b.ql)).caiDat;
  assert.equal(cd.khoPhanTram, 15, 'mặc định báo khi tồn dưới 15% mức an toàn');
  assert.equal(ok(b.call('data', {}, b.kt)).caiDat.khoPhanTram, 15, 'kỹ thuật cũng nhận ngưỡng để tô màu ô tồn');

  err(b.call('saveKhoCfg', { phanTram: 20 }, b.kt), 'KHONG_QUYEN');
  err(b.call('saveKhoCfg', { phanTram: 0 }, b.ql), 'SO_SAI');
  err(b.call('saveKhoCfg', { phanTram: 101 }, b.ql), 'SO_SAI');
  err(b.call('saveKhoCfg', {}, b.ql), 'SO_SAI');

  assert.equal(ok(b.call('saveKhoCfg', { phanTram: 30 }, b.ql)).caiDat.khoPhanTram, 30);
  // Sửa riêng từng ngưỡng, không xoá ngưỡng kia
  assert.equal(ok(b.call('saveKhoCfg', { ganHet: 2 }, b.ql)).caiDat.khoPhanTram, 30);
  const sau = ok(b.call('data', {}, b.ql)).caiDat;
  assert.equal(sau.khoGanHet, 2);
  assert.equal(sau.khoPhanTram, 30);
});

test('tồn kho an toàn: lấy quy cách, đơn vị từ file khi kho còn trống; bỏ theo dõi mã không dùng nữa', () => {
  const b = setup();
  ok(b.call('importKho', { file: 'erp.xlsx', soDong: 2, ds: [
    { ma: 'A1', ten: 'Ống khí', qc: 'φ12', dv: 'm', ton: 9 },
    { ma: 'A2', ten: 'Hộp ổ cắm', qc: '', dv: '', ton: 4 }] }, b.ql));

  // Quy cách của A1 đã có trong ERP thì giữ nguyên; A2 trống thì lấy từ file
  const r = ok(b.call('importMin', { file: 'dp.xlsm', ds: [
    { ma: 'A1', tonMin: 20, qc: 'φ20 (sai)', dv: 'cái' },
    { ma: 'A2', tonMin: 5, qc: 'HOC001', dv: 'Cái' },
    { ma: 'B1', tonMin: 3, ten: 'Đầu bơm hơi', qc: 'φ8', dv: 'Cái' }] }, b.ql));
  const by = {};
  r.ds.forEach((x) => { by[x.ma] = x; });
  assert.equal(by.A1.qc, 'φ12', 'không ghi đè quy cách đã có từ ERP');
  assert.equal(by.A1.dv, 'm');
  assert.equal(by.A2.qc, 'HOC001', 'kho trống quy cách thì lấy theo file');
  assert.equal(by.A2.dv, 'Cái');
  assert.equal(by.B1.qc, 'φ8', 'mã mới thêm cũng có quy cách và đơn vị');
  assert.equal(by.B1.dv, 'Cái');
  assert.equal(r.tk.moTa, 1);

  // Bỏ theo dõi: ẩn khỏi kho và bỏ luôn tồn an toàn
  const r2 = ok(b.call('importMin', { file: 'dp2.xlsm', coBo: true, ds: [
    { ma: 'A1', tonMin: 20, bo: false }, { ma: 'A2', tonMin: 5, bo: true }] }, b.ql));
  const by2 = {};
  r2.ds.forEach((x) => { by2[x.ma] = x; });
  assert.equal(r2.tk.bo, 1);
  assert.equal(by2.A2.an, 1, 'đã ẩn khỏi danh sách kho');
  assert.equal(by2.A2.tonMin, undefined, 'bỏ luôn tồn an toàn');
  assert.equal(by2.A1.an, undefined, 'mã không đánh dấu thì giữ nguyên');

  // Dùng lại: bỏ dấu x trong file rồi nhập lại
  const r3 = ok(b.call('importMin', { file: 'dp3.xlsm', coBo: true, ds: [{ ma: 'A2', tonMin: 5, bo: false }] }, b.ql));
  assert.equal(r3.tk.dungLai, 1);
  assert.equal(r3.ds.find((x) => x.ma === 'A2').an, undefined);

  // File không có cột "Bỏ theo dõi" thì không đụng tới trạng thái ẩn
  ok(b.call('saveKho', { ma: 'A2', an: true }, b.ql));
  const r4 = ok(b.call('importMin', { file: 'dp4.xlsm', ds: [{ ma: 'A2', tonMin: 7 }] }, b.ql));
  assert.equal(r4.ds.find((x) => x.ma === 'A2').an, 1, 'không có cột bỏ thì giữ nguyên trạng thái');

  // Bỏ theo dõi ngay trong app, kể cả linh kiện từ file ERP
  const r5 = ok(b.call('saveKho', { ma: 'A1', an: true }, b.ql));
  assert.equal(r5.kho.ds[0].an, 1);
  assert.equal(ok(b.call('saveKho', { ma: 'A1', an: false }, b.ql)).kho.ds[0].an, undefined);
  // Nhưng vẫn không cho sửa tên / quy cách của linh kiện ERP trong app
  err(b.call('saveKho', { ma: 'A1', ten: 'Đổi tên' }, b.ql), 'KHO_ERP');
});

test('ghép cặp trực ca: sửa cặp trong app, người lẻ không xếp tự động; chép lịch trực sang tuần sau', () => {
  const b = setup();
  const nt = ok(b.call('data', {}, b.ql)).nguoiTruc;
  const sx = nt.filter((x) => x.nhom === 'SX');

  // Ghép người lẻ (TEST Trực SX 7) vào cặp 4 cùng một người mới
  const ds = nt.map((x) => Object.assign({}, x));
  ds.find((x) => x.id === sx[6].id).cap = 4;
  ds.push({ ten: 'Trần Văn Mới', tenZh: '陈文新', dienThoai: '0900000010', nhom: 'SX', cap: 4 });
  const sau = ok(b.call('shiftPeople', { ds }, b.ql)).nguoiTruc;
  assert.equal(sau.find((x) => x.id === sx[6].id).cap, 4);
  assert.equal(sau.find((x) => x.ten === 'Trần Văn Mới').cap, 4);

  // Bốn cặp: xếp hết ba cặp đầu (mỗi cặp 2 tuần) thì tới cặp 4
  const o = (ds2, ca) => ds2.find((x) => x.nhom === 'SX' && x.ca === ca);
  // Ba cặp đầu, mỗi cặp hai tuần = sáu tuần
  ['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'].forEach((t) => ok(b.call('shiftRotate', { tuNgay: t }, b.ql)));
  const t7 = ok(b.call('shiftRotate', { tuNgay: '2026-11-30' }, b.ql)).phanCa;
  assert.equal(o(t7, 'NGAY').ten, sx[6].ten, 'tuần thứ bảy mới tới cặp 4');
  assert.equal(o(t7, 'DEM').ten, 'Trần Văn Mới');

  // Số cặp sai thì coi như chưa ghép
  const ds2 = sau.map((x) => Object.assign({}, x));
  ds2.find((x) => x.id === sx[6].id).cap = 999;
  assert.equal(ok(b.call('shiftPeople', { ds: ds2 }, b.ql)).nguoiTruc.find((x) => x.id === sx[6].id).cap, 0);
});

test('chép lịch trực tuần sang các tuần sau, giữ hoặc ghi đè ngày đã xếp', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const a = nv.find((x) => x.vaiTro === 'kythuat'), c = nv.find((x) => x.vaiTro === 'admin');
  ok(b.call('dutySet', { ngay: '2026-10-19', uid: a.id, noiDung: 'Trực điện xưởng 1' }, b.ql));
  ok(b.call('dutySet', { ngay: '2026-10-21', uid: c.id, noiDung: 'Ghi số điện' }, b.ql));

  err(b.call('dutyCopy', { tuNgay: '2026-10-20', soTuan: 1 }, b.ql), 'TUAN_SAI');
  err(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 20 }, b.ql), 'SO_SAI');
  err(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 1 }, b.kt), 'KHONG_QUYEN');
  err(b.call('dutyCopy', { tuNgay: '2026-09-28', soTuan: 1 }, b.ql), 'TUAN_TRONG');

  // Chép sang hai tuần sau: chỉ chép ngày có xếp
  const r = ok(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 2 }, b.ql));
  assert.equal(r.n, 4, 'hai ngày × hai tuần');
  const by = {};
  ok(b.call('data', {}, b.ql)).lichTruc.forEach((x) => { by[x.ngay] = x; });
  assert.equal(by['2026-10-26'].uid, a.id);
  assert.equal(by['2026-10-26'].noiDung, 'Trực điện xưởng 1');
  assert.ok(by['2026-10-26'].noiDungDich, 'bản dịch chép theo luôn');
  assert.equal(by['2026-10-28'].uid, c.id);
  assert.equal(by['2026-11-02'].uid, a.id);
  assert.equal(by['2026-10-27'], undefined, 'ngày nguồn để trống thì không chép');

  // Giữ ngày đã xếp
  ok(b.call('dutySet', { ngay: '2026-11-09', uid: c.id, noiDung: 'Đã xếp riêng' }, b.ql));
  ok(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 3, ghiDe: false }, b.ql));
  const by2 = {};
  ok(b.call('data', {}, b.ql)).lichTruc.forEach((x) => { by2[x.ngay] = x; });
  assert.equal(by2['2026-11-09'].noiDung, 'Đã xếp riêng', 'không ghi đè khi ghiDe = false');

  // Ghi đè
  ok(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 3, ghiDe: true }, b.ql));
  const by3 = {};
  ok(b.call('data', {}, b.ql)).lichTruc.forEach((x) => { by3[x.ngay] = x; });
  assert.equal(by3['2026-11-09'].noiDung, 'Trực điện xưởng 1');
  assert.equal(by3['2026-11-09'].uid, a.id);
});

test('việc lặp lại giao cho nhiều người: một việc cho cả nhóm, hoặc mỗi người một việc kèm thiết bị riêng', () => {
  const b = setupSC();                                   // 2026-10-05 là Thứ Hai
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const a = nv.find((n) => n.maNV === 'NV003'), c = nv.find((n) => n.maNV === 'NV002'), q = nv.find((n) => n.maNV === 'NV001');

  // Kiểu 1: một việc, một người làm chính kèm người làm cùng
  const r1 = ok(b.call('saveRecurring', { tieuDe: 'Vệ sinh xưởng', loai: 'VS', kieu: 'ngay', uidLam: a.id, uidPhu: [c.id, q.id] }, b.ql));
  assert.deepEqual(r1.viecLap.uidPhu, [c.id, q.id]);
  assert.equal(r1.dsCongViec.length, 1);
  assert.equal(r1.dsCongViec[0].uidLam, a.id);
  assert.deepEqual(r1.dsCongViec[0].uidPhu, [c.id, q.id], 'việc sinh ra giao cho cả nhóm');
  assert.equal(r1.dsCongViec[0].trangThai, 'DA_GIAO');

  // Kiểu 2: mỗi người một việc, ai máy nấy — như check sheet
  const r2 = ok(b.call('saveRecurring', { tieuDe: 'Kiểm tra máy đầu ca', loai: 'KHAC', kieu: 'ngay', ma: 'M001',
    dsGiao: [{ uid: a.id, ma: 'M001' }, { uid: c.id, ma: 'M002' }, { uid: q.id, ma: '' }] }, b.ql));
  assert.equal(r2.viecLap.dsGiao.length, 3);
  assert.equal(r2.viecLap.uidLam, '', 'kiểu này không dùng người làm chính');
  assert.equal(r2.dsCongViec.length, 3, 'mỗi người một việc');
  const theoNguoi = {};
  r2.dsCongViec.forEach((x) => { theoNguoi[x.uidLam] = x; });
  assert.equal(theoNguoi[a.id].ma, 'M001');
  assert.equal(theoNguoi[c.id].ma, 'M002');
  assert.equal(theoNguoi[q.id].ma, 'M001', 'để trống thì theo thiết bị chung của mẫu');
  assert.equal(theoNguoi[a.id].trangThai, 'DA_GIAO');
  assert.equal(new Set(r2.dsCongViec.map((x) => x.id)).size, 3, 'mã việc không trùng nhau');

  // Ngày sau sinh tiếp đủ ba việc, không sinh trùng
  b.setNow('2026-10-06T03:00:00Z');
  let d = ok(b.call('data', {}, b.ql));
  const ds6 = d.congViec.filter((x) => x.tieuDe === 'Kiểm tra máy đầu ca' && x.han === '2026-10-06');
  assert.equal(ds6.length, 3);
  d = ok(b.call('data', {}, b.ql));
  assert.equal(d.congViec.filter((x) => x.tieuDe === 'Kiểm tra máy đầu ca').length, 6, 'tải lại không sinh trùng');

  // Máy không có thì báo lỗi; cùng một người thì gộp về một dòng, máy trùng bỏ bớt
  err(b.call('saveRecurring', { tieuDe: 'x', kieu: 'ngay', dsGiao: [{ uid: a.id, ma: 'KHONGCO' }] }, b.ql), 'KHONG_CO_MAY');
  const r3 = ok(b.call('saveRecurring', { tieuDe: 'Tra dầu', kieu: 'ngay',
    dsGiao: [{ uid: a.id, ma: 'M001' }, { uid: a.id, ma: 'M001' }, { uid: a.id, ma: 'M002' }, { uid: 'U999', ma: '' }] }, b.ql));
  assert.deepEqual(r3.viecLap.dsGiao, [{ uid: a.id, ma: ['M001', 'M002'] }], 'gộp theo người, bỏ máy trùng và người không có');

  // Đổi về kiểu một việc thì xoá danh sách giao riêng
  const r4 = ok(b.call('saveRecurring', { id: r2.viecLap.id, tieuDe: 'Kiểm tra máy đầu ca', kieu: 'ngay', ma: 'M001', uidLam: a.id, dsGiao: [] }, b.ql));
  assert.deepEqual(r4.viecLap.dsGiao, []);
  assert.equal(r4.viecLap.uidLam, a.id);
});

test('giao việc là bắt đầu luôn: không cần bấm Bắt đầu, xong việc thẳng từ Đã giao', () => {
  const b = setupSC();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const a = nv.find((n) => n.maNV === 'NV003');

  const r = ok(b.call('saveTask', { tieuDe: 'Thay vòi nước', loai: 'KHAC', uidLam: a.id, han: '2026-10-05' }, b.ql));
  const x = r.congViec;
  assert.equal(x.trangThai, 'DA_GIAO');
  assert.equal(x.lucBatDau, x.lucGiao, 'ngày giao việc chính là ngày bắt đầu');

  // Nhân viên bấm Xong việc thẳng, không qua bước Bắt đầu
  const r2 = ok(b.call('updateTask', { id: x.id, buoc: 'xong', ketQua: 'Đã thay 2 vòi' }, b.kt));
  assert.ok(['XONG', 'DONG'].indexOf(r2.congViec.trangThai) >= 0);
  assert.equal(r2.congViec.lucBatDau, x.lucGiao, 'giữ nguyên giờ bắt đầu = giờ giao, không lấy giờ xong');
  assert.equal(r2.congViec.nhatKy.some((n) => n.b === 'batdau'), false);

  // Việc chưa giao ai thì chưa có giờ bắt đầu; giao sau thì lấy giờ giao đó
  const c = ok(b.call('saveTask', { tieuDe: 'Tra dầu', loai: 'KHAC', han: '2026-10-05' }, b.ql)).congViec;
  assert.equal(c.trangThai, 'CHO_GIAO');
  assert.equal(c.lucBatDau, '');
  const c2 = ok(b.call('updateTask', { id: c.id, buoc: 'giao', uidLam: a.id }, b.ql)).congViec;
  assert.equal(c2.lucBatDau, c2.lucGiao);
});

test('tăng ca: nhân viên chỉ ghi / sửa từ thứ Hai tuần trước đến hôm nay, không ghi trước cho ngày chưa tới', () => {
  // 2026-10-14 là thứ Tư. Thứ Hai tuần này 12/10, thứ Hai tuần trước 05/10 → mở từ 05/10 đến 14/10.
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const ghi = (ngay, tk, id) => b.call('saveOT', { id: id || '', ngay, ca: 'HC', tu: '17:30', den: '19:30' }, tk);

  // Trong khoảng: ghi được cả tuần trước lẫn tuần này
  const tuanTruoc = ok(ghi('2026-10-05', kt)).tangCa;
  const tuanNay = ok(ghi('2026-10-14', kt)).tangCa;
  assert.equal(tuanTruoc.ngay, '2026-10-05');

  // Ngày chưa tới: chặn
  err(ghi('2026-10-15', kt), 'TC_TUONG_LAI');
  // Tuần cũ hơn: đã khoá
  err(ghi('2026-10-04', kt), 'TC_DA_KHOA');
  err(ghi('2026-09-28', kt), 'TC_DA_KHOA');

  // Sửa và xoá bản ghi còn trong khoảng thì được
  assert.equal(ok(ghi('2026-10-06', kt, tuanTruoc.id)).tangCa.ngay, '2026-10-06');
  ok(b.call('deleteOT', { id: tuanNay.id }, kt));

  // Không được chuyển một bản ghi đang mở sang ngày đã khoá hay ngày chưa tới
  err(ghi('2026-10-01', kt, tuanTruoc.id), 'TC_DA_KHOA');
  err(ghi('2026-10-20', kt, tuanTruoc.id), 'TC_TUONG_LAI');

  // Quản lý ghi hộ được cho mọi tuần, kể cả tuần đã khoá
  const cu = ok(b.call('saveOT', { uid: tuanTruoc.uid, ngay: '2026-09-28', ca: 'HC', tu: '17:30', den: '19:30' }, ql)).tangCa;
  assert.equal(cu.ngay, '2026-09-28');
  // Nhân viên vẫn không sửa / xoá được bản ghi tuần đã khoá đó
  err(ghi('2026-10-06', kt, cu.id), 'TC_DA_KHOA');
  err(b.call('deleteOT', { id: cu.id }, kt), 'TC_DA_KHOA');
  // Quản lý thì sửa và xoá được
  assert.equal(ok(b.call('saveOT', { id: cu.id, uid: cu.uid, ngay: '2026-09-29', ca: 'HC', tu: '17:30', den: '19:30' }, ql)).tangCa.ngay, '2026-09-29');
  ok(b.call('deleteOT', { id: cu.id }, ql));

  // Sang thứ Hai tuần sau thì tuần 05/10 tự khoá, tuần 12/10 vẫn mở
  b.setNow('2026-10-19T03:00:00Z');
  err(ghi('2026-10-06', kt, tuanTruoc.id), 'TC_DA_KHOA');
  assert.equal(ok(ghi('2026-10-13', kt)).tangCa.ngay, '2026-10-13');
});

test('kiểm định thiết bị: sổ riêng, ghi từng lần kiểm định, tính hạn theo chu kỳ, chỉ Quản lý dùng được', () => {
  const b = setupSC();
  // Kỹ thuật không vào được
  err(b.call('saveInspect', { ten: 'Xe nâng', loai: 'XE_NANG' }, b.kt), 'KHONG_QUYEN');
  assert.deepEqual(ok(b.call('data', {}, b.kt)).kiemDinh, [], 'kỹ thuật không nhận sổ kiểm định');

  // Loại sai, máy lạ thì báo lỗi
  err(b.call('saveInspect', { ten: 'Xe nâng', loai: 'KHONGCO' }, b.ql), 'KD_LOAI_SAI');
  err(b.call('saveInspect', { ten: 'Xe nâng', loai: 'XE_NANG', ma: 'KHONGCO' }, b.ql), 'KHONG_CO_MAY');
  err(b.call('saveInspect', { ten: '', loai: 'XE_NANG' }, b.ql), 'THIEU_TEN');
  err(b.call('saveInspect', { ten: 'Xe nâng', loai: 'XE_NANG', namSX: 1800 }, b.ql), 'NAM_SX_SAI');

  // Thêm thiết bị: chu kỳ và nhóm nghiêm ngặt lấy mặc định theo loại
  const x = ok(b.call('saveInspect', { ten: 'Xe nâng hàng Komatsu', loai: 'XE_NANG', soHieu: 'FD25T', viTri: 'Kho' }, b.ql)).kiemDinh;
  assert.equal(x.chuKy, 24, 'xe nâng mặc định 24 tháng');
  assert.equal(x.nghiemNgat, true, 'xe nâng thuộc nhóm nghiêm ngặt');
  assert.equal(x.ketQua, 'CHUA');
  assert.equal(x.ngayHetHan, '');
  assert.ok(x.tenZh, 'tên được dịch sang tiếng Trung');

  // Nối với máy trong danh mục thì nhận
  const y = ok(b.call('saveInspect', { ten: 'Bình tích áp', loai: 'BINH_AL', ma: 'M001', nghiemNgat: false }, b.ql)).kiemDinh;
  assert.equal(y.ma, 'M001');
  assert.equal(y.nghiemNgat, false, 'đánh dấu tay thì theo người nhập');

  // Ghi một lần kiểm định: hạn = ngày kiểm định + chu kỳ, lùi một ngày
  err(b.call('doInspect', { id: x.id, ngayKD: '2026-10-05', ketQua: 'DAT' }, b.ql), 'KD_THIEU_DV');
  err(b.call('doInspect', { id: x.id, ngayKD: '2026-12-01', ketQua: 'DAT', donViKD: 'TT1' }, b.ql), 'NGAY_TUONG_LAI');
  const x1 = ok(b.call('doInspect', { id: x.id, ngayKD: '2026-10-05', ketQua: 'DAT', donViKD: 'Trung tâm KĐ Khu vực I', soGiayKD: 'KD-01' }, b.ql)).kiemDinh;
  assert.equal(x1.ngayHetHan, '2028-10-04');
  assert.equal(x1.ketQua, 'DAT');
  assert.equal(x1.lichSu.length, 1);

  // Không đạt thì xoá hạn, phải kiểm định lại
  const x2 = ok(b.call('doInspect', { id: x.id, ngayKD: '2026-10-05', ketQua: 'KHONG_DAT', donViKD: 'Trung tâm KĐ Khu vực I' }, b.ql)).kiemDinh;
  assert.equal(x2.ngayHetHan, '');
  assert.equal(x2.lichSu.length, 2, 'lần cũ vẫn giữ trong lịch sử');

  // Kiểm định lại đạt, đổi chu kỳ 12 tháng
  const x3 = ok(b.call('doInspect', { id: x.id, ngayKD: '2026-10-05', ketQua: 'DAT', chuKy: 12, donViKD: 'Trung tâm KĐ Khu vực I' }, b.ql)).kiemDinh;
  assert.equal(x3.chuKy, 12);
  assert.equal(x3.ngayHetHan, '2027-10-04');

  // Sửa chu kỳ ở hồ sơ thì hạn tính lại theo lần kiểm định gần nhất
  const x4 = ok(b.call('saveInspect', { id: x.id, ten: x.ten, loai: 'XE_NANG', chuKy: 24 }, b.ql)).kiemDinh;
  assert.equal(x4.ngayHetHan, '2028-10-04');

  // Bỏ khỏi sổ thì thôi nhắc, dòng vẫn giữ
  ok(b.call('deleteInspect', { id: y.id }, b.ql));
  const ds = ok(b.call('data', {}, b.ql)).kiemDinh;
  assert.equal(ds.length, 2, 'vẫn giữ dòng trên sheet');
  assert.equal(ds.find((r) => r.id === y.id).hoatDong, false);
});

test('nghiệm thu sửa chữa ngoài: số biên bản tự đánh theo ngày, hai phần trước và sau không đạp lên nhau', () => {
  const b = setupSC();                                   // hôm nay 2026-10-05
  err(b.call('saveAccept', { tenTB: '' }, b.ql), 'THIEU_TEN');
  err(b.call('saveAccept', { tenTB: 'Quạt', ma: 'KHONGCO' }, b.ql), 'KHONG_CO_MAY');

  // Kỹ thuật lập được biên bản, số do máy chủ đánh
  const a = ok(b.call('saveAccept', { tenTB: 'Quạt hút bụi xưởng 2', ma: 'M001', donVi: 'Cơ điện Minh Phát',
    truoc: { chung: { congSuat: '7,5', dienAp: '380' }, muc: { a1: { so: '0,4', dg: 'K' }, a3: { dg: 'D' } },
      ky: { kyKT: 'Đỗ Văn Hồng' }, vanBan: 'Cuộn dây ẩm, cách điện thấp' } }, b.kt)).nghiemThu;
  assert.equal(a.soBB, 'BBNT2026.10.05/1');
  assert.equal(a.stt, 1);
  assert.equal(a.ketLuan, '', 'chưa nghiệm thu thì chưa có kết luận');
  assert.equal(a.truoc.muc.a1.dg, 'K');
  assert.equal(a.sau, null, 'chưa ghi phần sau');

  // Biên bản thứ hai cùng ngày tự nhận số 2
  const c = ok(b.call('saveAccept', { tenTB: 'Quạt mái xưởng 1' }, b.kt)).nghiemThu;
  assert.equal(c.soBB, 'BBNT2026.10.05/2');

  // Ghi phần sau: phần trước giữ nguyên, kết luận lên dòng chính
  const a2 = ok(b.call('saveAccept', { id: a.id, tenTB: a.tenTB, ma: a.ma,
    sau: { chung: { nguoiSua: 'Anh Tuấn' }, muc: { a2: { A: '4,1', B: '4,0', C: '4,2', dg: 'D' }, b3: { so: '3200' }, b4: { so: '450' } },
      ky: { kyNT: 'Bùi Văn Chung' }, ketLuan: 'DAT' } }, b.ql)).nghiemThu;
  assert.equal(a2.soBB, 'BBNT2026.10.05/1', 'số biên bản không đổi');
  assert.equal(a2.ketLuan, 'DAT');
  assert.deepEqual(a2.truoc.muc.a1, { so: '0,4', dg: 'K' }, 'ghi phần sau không xoá phần trước');
  assert.equal(a2.sau.muc.a2.A, '4,1');
  assert.equal(a2.sau.muc.b4.so, '450');

  // Đổi ngày thì đánh lại số theo ngày mới
  const a3 = ok(b.call('saveAccept', { id: a.id, tenTB: a.tenTB, ngayNT: '2026-10-08' }, b.ql)).nghiemThu;
  assert.equal(a3.soBB, 'BBNT2026.10.08/1');

  // Quản lý sửa được biên bản của kỹ thuật
  ok(b.call('saveAccept', { id: c.id, tenTB: 'Quạt mái xưởng 1' }, b.ql));

  // Đánh giá lạ và kết luận lạ bị bỏ
  const z = ok(b.call('saveAccept', { tenTB: 'Thử', truoc: { muc: { a1: { dg: 'X' } } },
    sau: { ketLuan: 'LUNG_TUNG' } }, b.ql)).nghiemThu;
  // Kỹ thuật không sửa được biên bản người khác lập
  err(b.call('saveAccept', { id: z.id, tenTB: 'x' }, b.kt), 'KHONG_QUYEN');
  err(b.call('deleteAccept', { id: z.id }, b.kt), 'KHONG_QUYEN');
  assert.equal(z.truoc, null, 'đánh giá lạ bị bỏ nên phần đó coi như chưa ghi gì');
  assert.equal(z.sau, null, 'kết luận lạ bị bỏ nên phần đó cũng trống');
  assert.equal(z.ketLuan, '');

  // Xoá thì thôi hiện, dòng vẫn giữ
  ok(b.call('deleteAccept', { id: c.id }, b.ql));
  const ds = ok(b.call('data', {}, b.ql)).nghiemThu;
  assert.equal(ds.some((r) => r.id === c.id), false, 'biên bản đã xoá không gửi về app');
  assert.equal(b.ctx.docNghiemThu().filter((r) => r.id === c.id)[0].xoa, true, 'dòng vẫn còn trên sheet');
});

test('nghiệm thu: thiết bị sửa về chưa lắp được thì mục chưa kiểm tra ghi N/A, kết luận Chờ lắp đặt', () => {
  const b = setupSC();
  const a = ok(b.call('saveAccept', { tenTB: 'Quạt hút bụi số 2', ma: 'M001',
    sau: { muc: { a1: { so: '50', dg: 'D' }, a2: { dg: 'NA' }, b6: { dg: 'NA', gc: 'Chưa lắp' } }, ketLuan: 'CHO' } }, b.ql)).nghiemThu;
  assert.equal(a.sau.muc.a2.dg, 'NA', 'giữ được mục N/A');
  assert.deepEqual(a.sau.muc.b6, { gc: 'Chưa lắp', dg: 'NA' });
  assert.equal(a.ketLuan, 'CHO', 'kết luận chờ lắp đặt lên dòng chính');
  // Lắp xong: chấm nốt, đổi sang Đạt
  const a2 = ok(b.call('saveAccept', { id: a.id, tenTB: a.tenTB, ma: a.ma,
    sau: { muc: { a1: { so: '50', dg: 'D' }, a2: { A: '4', B: '4', C: '4', dg: 'D' }, b6: { so: '30', dg: 'D' } }, ketLuan: 'DAT' } }, b.ql)).nghiemThu;
  assert.equal(a2.ketLuan, 'DAT');
  assert.equal(a2.sau.muc.a2.dg, 'D');
});

test('ghi chú mã lỗi của nhà máy: chỉ Quản lý ghi, mã lỗi và cách xử lý tự dịch sang tiếng Trung', () => {
  const b = setupSC();
  err(b.call('saveFault', { ma: 'E.OC1', cachXuLy: 'x' }, b.kt), 'KHONG_QUYEN');
  assert.deepEqual(ok(b.call('data', {}, b.kt)).maLoi, [], 'kỹ thuật không nhận ghi chú mã lỗi');

  err(b.call('saveFault', { ma: '', cachXuLy: 'Vệ sinh quạt' }, b.ql), 'ML_THIEU_MA');
  err(b.call('saveFault', { ma: 'E.FIN', cachXuLy: '  ' }, b.ql), 'CAN_KET_QUA');

  const x = ok(b.call('saveFault', { hang: 'BT', dong: 'FR-E740', ma: 'e.fin',
    tenLoi: 'Quá nhiệt tản nhiệt', cachXuLy: 'Lần trước do quạt tủ hỏng, thay quạt là hết' }, b.ql)).maLoi;
  assert.equal(x.ma, 'E.FIN', 'mã lỗi lưu chữ hoa');
  assert.equal(x.hang, 'BT');
  assert.ok(x.cachXuLyDich, 'cách xử lý được dịch sang tiếng Trung');
  assert.ok(x.tenLoiDich);

  // Hãng lạ thì về KHAC
  const y = ok(b.call('saveFault', { hang: 'XX', ma: 'ER-9', cachXuLy: 'Khởi động lại máy' }, b.ql)).maLoi;
  assert.equal(y.hang, 'KHAC');

  // Sửa tay bản dịch rồi thì không dịch đè
  const z = ok(b.call('saveFault', { id: x.id, hang: 'BT', ma: 'E.FIN', tenLoi: x.tenLoi,
    cachXuLy: x.cachXuLy, cachXuLyDich: '上次是柜内风扇坏，换风扇即可' }, b.ql)).maLoi;
  assert.equal(z.cachXuLyDich, '上次是柜内风扇坏，换风扇即可');

  // Xoá thì thôi hiện, dòng vẫn giữ
  ok(b.call('deleteFault', { id: y.id }, b.ql));
  const ds = ok(b.call('data', {}, b.ql)).maLoi;
  assert.equal(ds.length, 2);
  assert.equal(ds.find((r) => r.id === y.id).hoatDong, false);
});

test('kiểm định: nhập danh sách từ file, ghép theo số hiệu, nhập lại không nhân đôi', () => {
  const b = setupSC();
  const binh = (gcn, serial, dt) => ({ ten: 'Bình chứa khí nén AIR TANK ' + dt + 'M3', loai: 'BINH_AL', soHieu: serial,
    nhaSX: 'Trung Quốc', namSX: '2025', thongSo: 'Dung tích ' + dt + ' m³ · 8,4 bar · 110 °C',
    nghiemNgat: true, chuKy: '36', donViKD: 'PV TSR', soGiayKD: gcn, ngayKD: '2025-08-11', ketQua: 'DAT' });
  const ds = [binh('17568/HCHQ4/GCN-2025', 'Y25267-1', 4), binh('17567/HCHQ4/GCN-2025', 'Y25267-2', 4),
    binh('17564/HCHQ4/GCN-2025', 'Y25265', 5)];

  err(b.call('importInspect', { ds }, b.kt), 'KHONG_QUYEN');
  err(b.call('importInspect', { ds: [] }, b.ql), 'KHONG_CO_DONG');

  const r = ok(b.call('importInspect', { ds }, b.ql));
  assert.deepEqual([r.nhapKD.them, r.nhapKD.sua, r.nhapKD.lanKD], [3, 0, 3]);
  const x = r.dsKiemDinh.find((v) => v.soHieu === 'Y25267-1');
  assert.equal(x.loai, 'BINH_AL');
  assert.equal(x.nghiemNgat, true);
  assert.equal(x.chuKy, 36);
  assert.equal(x.ketQua, 'DAT');
  assert.equal(x.ngayKD, '2025-08-11');
  assert.equal(x.ngayHetHan, '2028-08-10', 'hạn = ngày kiểm định + 36 tháng, lùi một ngày');
  assert.equal(x.lichSu.length, 1);
  assert.equal(x.lichSu[0].soGiay, '17568/HCHQ4/GCN-2025');

  // Nhập lại đúng file đó: cập nhật chứ không thêm mới, lần kiểm định không ghi trùng
  const r2 = ok(b.call('importInspect', { ds }, b.ql));
  assert.deepEqual([r2.nhapKD.them, r2.nhapKD.sua, r2.nhapKD.lanKD], [0, 3, 0]);
  assert.equal(ok(b.call('data', {}, b.ql)).kiemDinh.filter((v) => v.loai === 'BINH_AL').length, 3);
  assert.equal(r2.dsKiemDinh.find((v) => v.soHieu === 'Y25267-1').lichSu.length, 1, 'không ghi trùng lần kiểm định');

  // Hai đợt kiểm định trong CÙNG một file: thiết bị vừa thêm ở dòng trên phải nhận được
  // lần kiểm định ở dòng dưới. Trước đây dòng dưới gọi suaDong với số dòng rỗng và hỏng cả lần nhập.
  const hai = [
    { ten: 'Áp kế thử hai đợt', loai: 'AP_KE', soHieu: 'AK-2D', chuKy: '12', donViKD: 'PV TSR',
      soGiayKD: 'GCN-2025', soTem: 'TEM-2025', ngayKD: '2025-08-11', ketQua: 'DAT' },
    { ten: 'Áp kế thử hai đợt', loai: 'AP_KE', soHieu: 'AK-2D', chuKy: '12', donViKD: 'PV TSR',
      soGiayKD: 'GCN-2026', soTem: 'TEM-2026', ngayKD: '2026-08-25', ketQua: 'DAT' }];
  const rh = ok(b.call('importInspect', { ds: hai }, b.ql));
  assert.deepEqual([rh.nhapKD.them, rh.nhapKD.sua, rh.nhapKD.lanKD], [1, 0, 2],
    'một thiết bị, hai lần kiểm định, dù nằm trong cùng một file');
  const ak = ok(b.call('data', {}, b.ql)).kiemDinh.filter((v) => v.soHieu === 'AK-2D');
  assert.equal(ak.length, 1, 'không tạo hai thiết bị cho hai dòng cùng số hiệu');
  assert.equal(ak[0].lichSu.length, 2);
  assert.equal(ak[0].ngayKD, '2026-08-25', 'giấy đang hiệu lực là lần mới nhất');
  assert.equal(ak[0].soTem, 'TEM-2026', 'tem đang dán là tem của lần mới nhất');
  assert.equal(ak[0].lichSu[1].soGiay, 'GCN-2025', 'lần cũ nằm lại trong lịch sử');

  // Giấy mới hơn của cùng thiết bị thì thay giấy đang hiệu lực, giấy cũ vào lịch sử
  const r3 = ok(b.call('importInspect', { ds: [Object.assign(binh('KD-2026-001', 'Y25267-1', 4),
    { ngayKD: '2026-09-20' })] }, b.ql));
  const y = r3.dsKiemDinh[0];
  assert.equal(y.soGiayKD, 'KD-2026-001');
  assert.equal(y.ngayKD, '2026-09-20');
  assert.equal(y.lichSu.length, 2, 'giấy cũ vẫn còn trong lịch sử');

  // Dòng thiếu tên hoặc loại lạ thì bỏ qua, không làm hỏng cả file
  const r4 = ok(b.call('importInspect', { ds: [{ ten: '', loai: 'BINH_AL' }, { ten: 'X', loai: 'KHONGCO' },
    { ten: 'Nồi hơi 1 tấn', loai: 'NOI_HOI' }] }, b.ql));
  assert.equal(r4.nhapKD.boQua, 2);
  assert.equal(r4.nhapKD.them, 1);
  assert.equal(r4.dsKiemDinh[0].chuKy, 24, 'nồi hơi lấy chu kỳ mặc định 24 tháng');
});

test('kiểm định: thiết bị quá hạn và sắp hết hạn đi vào tin nhắn nhắc hằng ngày', () => {
  const b = setupSC();                                       // hôm nay 2026-10-05
  const them = (ten, loai, ngay, ck) => {
    const x = ok(b.call('saveInspect', { ten, loai }, b.ql)).kiemDinh;
    if (ngay) ok(b.call('doInspect', { id: x.id, ngayKD: ngay, chuKy: ck, ketQua: 'DAT', donViKD: 'TT KĐ' }, b.ql));
    return x;
  };
  them('Nồi hơi quá hạn', 'NOI_HOI', '2024-09-01', 12);      // hết hạn 2025-08-31 → quá hạn
  them('Palăng sắp hết hạn', 'PA_LANG', '2025-10-20', 12);   // hết hạn 2026-10-19 → còn 14 ngày
  them('Thang máy còn hạn', 'THANG_MAY', '2026-09-01', 36);
  them('Bình khí chưa kiểm định', 'CHAI_KHI', '', 0);

  const kd = JSON.parse(JSON.stringify(b.ctx.kdSapHet('2026-10-05', 30)));
  assert.deepEqual(kd.qua.map((o) => o.ten), ['Nồi hơi quá hạn']);
  assert.deepEqual(kd.sap.map((o) => o.ten), ['Palăng sắp hết hạn']);
  assert.equal(kd.chua.length, 1);

  // Tin nhắn hằng ngày có mục kiểm định
  ok(b.call('notifySave', { tgToken: '123:abc', tgChat: '-100123', tgBat: true }, b.ad));
  b.ctx.__net.log.length = 0;
  b.ctx.nhacHangNgay();
  const tin = String((b.ctx.__net.log.find((l) => /sendMessage/.test(l.url)) || { opt: { payload: '' } }).opt.payload);
  assert.match(tin, /Kiểm định thiết bị/);
  assert.match(tin, /Nồi hơi quá hạn/);
  assert.match(tin, /Palăng sắp hết hạn/);
  assert.doesNotMatch(tin, /Thang máy còn hạn/, 'còn hạn thì không nhắc');
});

test('việc lặp lại: một người check sheet nhiều máy, mỗi máy một việc', () => {
  const b = setupSC();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const a = nv.find((n) => n.maNV === 'NV003'), c = nv.find((n) => n.maNV === 'NV002');

  const r = ok(b.call('saveRecurring', { tieuDe: 'Check sheet đầu ca', kieu: 'ngay', ma: 'M001',
    dsGiao: [{ uid: a.id, ma: ['M001', 'M002', 'M002'] }, { uid: c.id, ma: [] }] }, b.ql));
  assert.deepEqual(r.viecLap.dsGiao, [{ uid: a.id, ma: ['M001', 'M002'] }, { uid: c.id, ma: [] }]);
  assert.equal(r.dsCongViec.length, 3, 'người đầu hai máy = hai việc, người sau một việc');
  const cua = (uid) => r.dsCongViec.filter((x) => x.uidLam === uid).map((x) => x.ma).sort();
  assert.deepEqual(cua(a.id), ['M001', 'M002']);
  assert.deepEqual(cua(c.id), ['M001'], 'không chọn máy thì theo thiết bị chung của mẫu');
  assert.equal(new Set(r.dsCongViec.map((x) => x.id)).size, 3, 'mã việc không trùng nhau');
  r.dsCongViec.forEach((x) => assert.equal(x.trangThai, 'DA_GIAO'));

  // Một người tối đa 20 máy; cả mẫu tối đa 60 việc mỗi lần
  const may = ok(b.call('data', {}, b.ql)).may.map((m) => m.ma);
  assert.ok(may.length >= 40);
  const r2 = ok(b.call('saveRecurring', { id: r.viecLap.id, tieuDe: 'Check sheet đầu ca', kieu: 'ngay', ma: 'M001',
    dsGiao: [a, c, nv.find((n) => n.maNV === 'NV001')].map((n) => ({ uid: n.id, ma: may })) }, b.ql));
  r2.viecLap.dsGiao.forEach((g) => assert.equal(g.ma.length, 20, 'một người tối đa 20 máy'));
  assert.equal(ok(b.call('data', {}, b.ql)).congViec.filter((x) => x.lapLai === r.viecLap.id && x.trangThai === 'DA_GIAO').length, 60);

  // Máy không có trong danh mục thì báo lỗi
  err(b.call('saveRecurring', { tieuDe: 'x', kieu: 'ngay', dsGiao: [{ uid: a.id, ma: ['M001', 'KHONGCO'] }] }, b.ql), 'KHONG_CO_MAY');
});

test('việc lặp lại: sửa mẫu thì việc đã sinh hôm nay đổi theo, việc đang làm thì để nguyên', () => {
  const b = setupSC();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const a = nv.find((n) => n.maNV === 'NV003'), c = nv.find((n) => n.maNV === 'NV002');

  // Mẫu chưa giao ai: việc sinh ra nằm ở "Chờ giao", kỹ thuật không thấy trong việc của mình
  const r1 = ok(b.call('saveRecurring', { tieuDe: 'Kiểm tra máy', kieu: 'ngay', ma: 'M001' }, b.ql));
  const id = r1.viecLap.id, cvId = r1.dsCongViec[0].id;
  assert.equal(r1.dsCongViec[0].trangThai, 'CHO_GIAO');

  // Quản lý mở mẫu ra giao cho một người, ngay trong ngày: việc hôm nay phải được giao luôn
  const r2 = ok(b.call('saveRecurring', { id, tieuDe: 'Kiểm tra máy', kieu: 'ngay', ma: 'M001', uidLam: a.id }, b.ql));
  const sua = r2.dsCongViec.find((x) => x.id === cvId);
  assert.ok(sua, 'việc đã sinh hôm nay được trả về đã cập nhật');
  assert.equal(sua.uidLam, a.id);
  assert.equal(sua.trangThai, 'DA_GIAO');
  const cua = ok(b.call('data', {}, b.kt)).congViec.filter((x) => x.lapLai === id);
  assert.equal(cua.length, 1, 'tài khoản nhân viên nhận được việc');
  assert.equal(cua[0].uidLam, a.id);

  // Đổi người: việc chưa ai làm thì sang người mới
  const r3 = ok(b.call('saveRecurring', { id, tieuDe: 'Kiểm tra máy', kieu: 'ngay', ma: 'M001', uidLam: c.id }, b.ql));
  assert.equal(r3.dsCongViec.find((x) => x.id === cvId).uidLam, c.id);

  // Nhân viên đã bắt đầu làm: sửa mẫu không được đổi việc đó nữa
  ok(b.call('updateTask', { id: cvId, buoc: 'batdau' }, b.ql));
  const r4 = ok(b.call('saveRecurring', { id, tieuDe: 'Kiểm tra máy (đổi tên)', kieu: 'ngay', ma: 'M001', uidLam: a.id }, b.ql));
  assert.equal(r4.dsCongViec.filter((x) => x.id === cvId).length, 0, 'việc đang làm không bị sửa');
  const giu = ok(b.call('data', {}, b.ql)).congViec.find((x) => x.id === cvId);
  assert.equal(giu.uidLam, c.id);
  assert.equal(giu.tieuDe, 'Kiểm tra máy');

  // Bớt người trong kiểu "mỗi người một việc": việc thừa chưa ai làm thì huỷ
  const r5 = ok(b.call('saveRecurring', { tieuDe: 'Tra dầu', kieu: 'ngay', ma: 'M001',
    dsGiao: [{ uid: a.id, ma: ['M001'] }, { uid: c.id, ma: ['M002'] }] }, b.ql));
  assert.equal(r5.dsCongViec.length, 2);
  const r6 = ok(b.call('saveRecurring', { id: r5.viecLap.id, tieuDe: 'Tra dầu', kieu: 'ngay', ma: 'M001',
    dsGiao: [{ uid: a.id, ma: ['M001'] }] }, b.ql));
  const huy = r6.dsCongViec.filter((x) => x.trangThai === 'HUY');
  assert.equal(huy.length, 1, 'việc của người bị bỏ thì huỷ');
  assert.equal(huy[0].uidLam, c.id);
  assert.equal(ok(b.call('data', {}, b.ql)).congViec.filter((x) => x.lapLai === r5.viecLap.id && x.trangThai === 'DA_GIAO').length, 1);
});

// ===== Máy nén khí: giờ chạy và lịch luân phiên tuần =====
function setupMNK() {
  const b = loadBackend({ now: '2026-10-05T03:00:00Z' });
  b.ctx.PropertiesService.getScriptProperties().setProperty('NHAP_EXCEL', 'test');
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const ds = [1, 2, 3, 4, 5, 6].map((i) => ({ ten: 'Máy nén khí số ' + i, tenZh: '空压机' + i + '号',
    bienTan: i === 3 || i === 6, chuKyGio: 3000, gioBD: 0, thuTu: i }));
  const mn = ok(b.call('compSave', { ds }, ql)).mayNen;
  return Object.assign(b, { ql, kt, mn, id: (i) => mn[i - 1].id });
}

test('máy nén khí: danh sách 6 máy, 2 máy biến tần, kỹ thuật không sửa danh sách', () => {
  const b = setupMNK();
  assert.equal(b.mn.length, 6);
  assert.deepEqual(b.mn.filter((x) => x.bienTan).map((x) => x.ten), ['Máy nén khí số 3', 'Máy nén khí số 6']);
  assert.equal(b.mn[0].chuKyGio, 3000);
  assert.deepEqual(ok(b.call('data', {}, b.kt)).mayNen.map((x) => x.ten), b.mn.map((x) => x.ten));
  err(b.call('compSave', { ds: [{ ten: 'Máy nén khí số 1' }] }, b.kt), 'KHONG_QUYEN');
  err(b.call('compSave', { ds: [] }, b.ql), 'CAN_MAY_NEN');
  // Bỏ máy 6 ra khỏi danh sách: đánh dấu ngừng chứ không xoá, để giờ chạy đã ghi còn nguyên
  const bo = ok(b.call('compSave', { ds: b.mn.slice(0, 5) }, b.ql)).mayNen;
  assert.equal(bo.length, 6);
  assert.equal(bo.find((x) => x.ten === 'Máy nén khí số 6').hoatDong, false);
});

test('máy nén khí: ghi giờ chạy, chặn giờ giảm và giờ vượt lần ghi sau', () => {
  const b = setupMNK(), id = b.id(1);
  ok(b.call('compHour', { mnkID: id, ngay: '2026-09-07', gio: 1200 }, b.kt));
  ok(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 1850.5 }, b.kt));
  const gc = ok(b.call('data', {}, b.kt)).gioChay.filter((x) => x.mnkID === id);
  assert.equal(gc.length, 2);
  assert.equal(gc[1].gio, 1850.5);
  // Đồng hồ cộng dồn: không được ghi thấp hơn lần trước, cũng không được vượt lần ghi sau
  err(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 1100 }, b.kt), 'GIO_GIAM');
  err(b.call('compHour', { mnkID: id, ngay: '2026-09-20', gio: 1900 }, b.kt), 'GIO_VUOT');
  ok(b.call('compHour', { mnkID: id, ngay: '2026-09-20', gio: 1500 }, b.kt));
  err(b.call('compHour', { mnkID: id, ngay: '2026-10-06', gio: 1900 }, b.kt), 'NGAY_TUONG_LAI');
  err(b.call('compHour', { mnkID: 'MNK999', ngay: '2026-10-05', gio: 10 }, b.kt), 'KHONG_CO_MAY_NEN');
  err(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: '' }, b.kt), 'CAN_GIO');
  err(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: -5 }, b.kt), 'GIO_SAI');
  // Ghi lại cùng opId (máy mất mạng gửi lại) thì không ghi thêm dòng
  const o = ok(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 1860 }, b.kt, 'OP-MNK-1'));
  const o2 = ok(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 1860 }, b.kt, 'OP-MNK-1'));
  assert.equal(o2.dup, true);
  assert.equal(o2.ban.id, o.ban.id);
});

test('máy nén khí: ghi giờ lúc bảo dưỡng thì đặt lại mốc 3000 h', () => {
  const b = setupMNK(), id = b.id(2);
  ok(b.call('compHour', { mnkID: id, ngay: '2026-09-01', gio: 2900 }, b.kt));
  const r = ok(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 3050, bd: true, ghiChu: 'Thay dầu + lọc khí' }, b.kt));
  const m = r.mayNen.find((x) => x.id === id);
  assert.equal(m.gioBD, 3050, 'mốc giờ bảo dưỡng chuyển sang số giờ vừa ghi');
  assert.equal(r.ban.nguon, 'BD');
  // Mốc phụ: chỉ mốc được tích là làm rồi mới đặt lại giờ
  const ds = r.mayNen.map((x) => Object.assign({}, x, x.id === id
    ? { mocGio: [{ ten: 'Thay dầu', ck: 3000, gio: 3050 }, { ten: 'Thay lọc khí', ck: 2000, gio: 1000 }] } : {}));
  ok(b.call('compSave', { ds }, b.ql));
  const r2 = ok(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 3060, bd: true, mocLam: [1] }, b.kt));
  const m2 = r2.mayNen.find((x) => x.id === id);
  assert.equal(m2.mocGio[0].gio, 3050, 'mốc không tích thì giữ nguyên');
  assert.equal(m2.mocGio[1].gio, 3060, 'mốc đã tích thì tính lại từ đây');
});

test('máy nén khí: lịch tuần nhiều nhất một máy biến tần, không xếp quá số máy đang có', () => {
  const b = setupMNK();
  err(b.call('compWeek', { tuNgay: '2026-10-07', dsChay: [b.id(1)] }, b.ql), 'TUAN_SAI');
  const r = ok(b.call('compWeek', { tuNgay: '2026-10-05', dsChay: [b.id(1), b.id(2), b.id(4), b.id(3)] }, b.ql));
  assert.deepEqual(r.lichMNK[0].dsChay, [b.id(1), b.id(2), b.id(4), b.id(3)]);
  // Máy 3 và máy 6 đều là biến tần: mỗi ngày chỉ chạy một trong hai
  err(b.call('compWeek', { tuNgay: '2026-10-05', dsChay: [b.id(1), b.id(2), b.id(3), b.id(6)] }, b.ql), 'NHIEU_BIEN_TAN');
  // Bốn máy thường đều chạy được khi sản xuất cần, không còn chặn cứng ở ba máy
  const nam = ok(b.call('compWeek', { tuNgay: '2026-10-05', dsChay: [b.id(1), b.id(2), b.id(4), b.id(5), b.id(3)] }, b.ql));
  assert.equal(nam.lichMNK[0].dsChay.length, 5);
  // Máy đã ngừng thì không xếp vào lịch
  ok(b.call('compSave', { ds: b.mn.map((m) => (m.id === b.id(5) ? Object.assign({}, m, { hoatDong: false }) : m)) }, b.ql));
  const bo5 = ok(b.call('compWeek', { tuNgay: '2026-10-05', dsChay: [b.id(1), b.id(2), b.id(4), b.id(5), b.id(3)] }, b.ql));
  assert.equal(bo5.lichMNK[0].dsChay.indexOf(b.id(5)), -1, 'máy đã ngừng không được xếp');
  ok(b.call('compSave', { ds: b.mn }, b.ql));
  // Kỹ thuật đổi máy chạy trong tuần được (nhân viên tự đổi), nhưng không sửa danh sách máy
  ok(b.call('compWeek', { tuNgay: '2026-10-05', dsChay: [b.id(1), b.id(2), b.id(5), b.id(6)] }, b.kt));
  assert.deepEqual(ok(b.call('data', {}, b.kt)).lichMNK.find((x) => x.tuNgay === '2026-10-05').dsChay,
    [b.id(1), b.id(2), b.id(5), b.id(6)]);
});

test('máy nén khí: gợi ý luân phiên chọn máy ít giờ nhất, máy tuần trước đã chạy xếp sau', () => {
  const b = setupMNK();
  // Giờ kể từ lần bảo dưỡng: máy 1 cao nhất, máy 4 thấp nhất; máy 3 nhiều hơn máy 6
  [[1, 2600], [2, 1400], [3, 900], [4, 300], [5, 1400], [6, 400]].forEach(([i, g]) => {
    ok(b.call('compHour', { mnkID: b.id(i), ngay: '2026-10-04', gio: g }, b.kt));
  });
  ok(b.call('compWeek', { tuNgay: '2026-09-28', dsChay: [b.id(2), b.id(4), b.id(5), b.id(6)] }, b.ql));
  const g = ok(b.call('compRotate', { tuNgay: '2026-10-05', luu: false }, b.ql)).goiY;
  assert.equal(g.length, 4);
  // Ba máy thường ít giờ nhất: máy 4 (300) rồi máy 2 và máy 5 (1400) — máy 1 (2600) được nghỉ
  assert.deepEqual(g.slice(0, 3).slice().sort(), [b.id(2), b.id(4), b.id(5)].slice().sort());
  assert.equal(g[3], b.id(6), 'máy biến tần ít giờ hơn thì chạy');
  // luu không gửi lên thì lưu luôn vào lịch tuần
  const r = ok(b.call('compRotate', { tuNgay: '2026-10-05' }, b.ql));
  assert.deepEqual(r.lichMNK[0].dsChay, g);
  err(b.call('compRotate', { tuNgay: '2026-10-07' }, b.ql), 'TUAN_SAI');
});

test('máy nén khí: xoá lần ghi giờ (Quản lý) thì không tính nữa', () => {
  const b = setupMNK(), id = b.id(5);
  const r = ok(b.call('compHour', { mnkID: id, ngay: '2026-10-05', gio: 999 }, b.kt));
  err(b.call('compHourDel', { id: r.ban.id }, b.kt), 'KHONG_QUYEN');
  ok(b.call('compHourDel', { id: r.ban.id, lyDo: 'Ghi nhầm máy' }, b.ql));
  assert.equal(ok(b.call('data', {}, b.ql)).gioChay.filter((x) => x.mnkID === id).length, 0);
  err(b.call('compHourDel', { id: 'GC999' }, b.ql), 'KHONG_CO_GHI');
});

test('máy nén khí: tạo mã máy riêng trong danh mục cho từng máy, nối mã lại', () => {
  const b = setupMNK();
  // Danh mục sẵn có đúng một mã "Phòng máy nén khí" như nhà máy đang dùng
  const phong = ok(b.call('data', {}, b.ql)).may.find((m) => m.ten === 'Phòng máy nén khí');
  assert.ok(phong, 'danh mục có sẵn Phòng máy nén khí');
  err(b.call('compMakeMay', { chuKy: 15, hanKeTiep: '2026-10-20' }, b.kt), 'KHONG_QUYEN');
  err(b.call('compMakeMay', { chuKy: 0, hanKeTiep: '2026-10-20' }, b.ql), 'CHU_KY_SAI');
  const r = ok(b.call('compMakeMay', { chuKy: 15, hanKeTiep: '2026-10-20',
    viTri: 'Phòng máy nén khí', noiDung: 'Kiểm tra mức dầu\nXả nước bình chứa' }, b.ql));
  assert.equal(r.dsMay.length, 6, 'sáu máy nén khí thành sáu mã máy');
  assert.deepEqual(r.dsMay.map((m) => m.ten), b.mn.map((m) => m.ten));
  assert.equal(r.dsMay[0].tenPhu, '空压机1号', 'tên tiếng Trung sang cột tên phụ');
  assert.equal(r.dsMay[0].nhom, 'Khí nén · 空压机');
  assert.equal(r.dsMay[0].chuKy, 15);
  assert.match(r.dsMay[0].noiDung, /mức dầu/, 'nội dung bảo dưỡng điền sẵn cho cả sáu máy');
  assert.notEqual(r.dsMay[0].ma, phong.ma, 'mã mới, không đụng mã Phòng máy nén khí');
  // Mã đã nối ngược lại vào bảng máy nén khí
  const sau = r.mayNen.filter((x) => x.hoatDong);
  assert.equal(sau.every((x) => x.ma), true, 'máy nào cũng có mã máy');
  assert.equal(new Set(sau.map((x) => x.ma)).size, 6, 'sáu mã khác nhau');
  // Gọi lần nữa thì không tạo trùng
  err(b.call('compMakeMay', { chuKy: 15, hanKeTiep: '2026-10-20' }, b.ql), 'DU_MA_MAY');
  assert.equal(ok(b.call('data', {}, b.ql)).may.filter((m) => /Máy nén khí số/.test(m.ten)).length, 6);
  // Máy trong danh mục đã trùng tên thì nối vào mã đó chứ không tạo thêm
  const b2 = setupMNK();
  const co = ok(b2.call('saveMachine', { ten: 'Máy nén khí số 1', chuKy: 30, hanKeTiep: '2026-10-20' }, b2.ql)).may;
  const r2 = ok(b2.call('compMakeMay', { chuKy: 15, hanKeTiep: '2026-10-20' }, b2.ql));
  assert.equal(r2.dsMay.length, 5, 'chỉ tạo năm mã mới');
  assert.deepEqual(r2.noiMa, [co.ma], 'máy số 1 nối vào mã có sẵn');
  assert.equal(r2.mayNen.find((x) => x.ten === 'Máy nén khí số 1').ma, co.ma);
});

test('máy nén khí: tính số máy cần bật theo lượng khí nén của các chuyền đang chạy', () => {
  const b = setupMNK();
  const ch = ok(b.call('data', {}, b.ql)).chuyen.slice(0, 5).map((c) => c.ma);
  assert.ok(ch.length >= 4, 'dữ liệu mẫu có sẵn vài chuyền');
  // Khai lượng khí nén cho từng chuyền (m³/phút) như bảng của nhà máy
  [[0, 6], [1, 6], [2, 7], [3, 12], [4, 5]].forEach(([i, kn]) => {
    const c = ok(b.call('saveLine', { ma: ch[i], khiNen: kn }, b.ql)).chuyen;
    assert.equal(c.khiNen, kn);
  });
  err(b.call('saveLine', { ma: ch[0], khiNen: 'nhiều' }, b.ql), 'KHI_NEN_SAI');
  err(b.call('saveLine', { ma: ch[0], khiNen: -3 }, b.ql), 'KHI_NEN_SAI');
  assert.equal(ok(b.call('data', {}, b.kt)).chuyen.find((c) => c.ma === ch[0]).khiNen, 6, 'kỹ thuật cũng đọc được');

  // Bốn chuyền chạy: 6 + 6 + 7 + 12 = 31 m³ → 31 / 27 = 1,15 → 2 máy
  const r = ok(b.call('compRotate', { tuNgay: '2026-10-05', dsChuyen: ch.slice(0, 4), luu: false }, b.ql));
  assert.equal(r.tinh.soChuyen, 4);
  assert.equal(r.tinh.tongKhi, 31);
  assert.equal(r.tinh.motMay, 27);
  assert.equal(r.tinh.can, 2, 'cần hai máy');
  assert.equal(r.tinh.tai, 57, 'tải 57 %');
  assert.equal(r.goiY.length, 2, 'gợi ý đúng hai máy');
  assert.equal(r.goiY.filter((id) => b.mn.find((m) => m.id === id).bienTan).length, 1, 'trong đó một máy biến tần');

  // Một chuyền 5 m³ → một máy là đủ
  const r1 = ok(b.call('compRotate', { tuNgay: '2026-10-05', dsChuyen: [ch[4]], luu: false }, b.ql));
  assert.equal(r1.tinh.can, 1);
  assert.equal(r1.goiY.length, 1);

  // Chưa khai lượng khí thì giữ nếp cũ: 3 máy thường + 1 biến tần
  const r0 = ok(b.call('compRotate', { tuNgay: '2026-10-05', dsChuyen: ['KHONG_CO'], luu: false }, b.ql));
  assert.equal(r0.tinh.tongKhi, 0);
  assert.equal(r0.goiY.length, 4);

  // Chuyền chưa khai lượng khí thì báo ra để người xếp biết số còn thiếu
  const rt = ok(b.call('compRotate', { tuNgay: '2026-10-05', dsChuyen: ch, luu: false }, b.ql));
  assert.equal(rt.tinh.tongKhi, 36);
  assert.equal(rt.tinh.can, 2);
  assert.deepEqual(rt.tinh.thieu, [], 'năm chuyền này đều đã khai');

  // Lưu lịch tuần thì nhớ luôn danh sách chuyền chạy và trả về phép tính
  const w = ok(b.call('compWeek', { tuNgay: '2026-10-05', dsChay: [b.id(1), b.id(3)], dsChuyen: ch.slice(0, 4) }, b.ql));
  assert.deepEqual(w.lichMNK[0].dsChuyen, ch.slice(0, 4));
  assert.equal(w.tinh.can, 2);
  assert.deepEqual(ok(b.call('data', {}, b.kt)).lichMNK.find((x) => x.tuNgay === '2026-10-05').dsChuyen, ch.slice(0, 4));

  // Gợi ý lần sau không gửi danh sách chuyền thì lấy lại danh sách tuần trước
  const r2 = ok(b.call('compRotate', { tuNgay: '2026-10-12', luu: false }, b.ql));
  assert.equal(r2.tinh.can, 2, 'nhớ danh sách chuyền của tuần trước');
});

test('lịch trực: mỗi lượt một khung giờ riêng, Chủ nhật giờ khác ngày thường', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien;
  const cd = ok(b.call('data', {}, b.ql)).caiDat;
  assert.equal(cd.trucTu, '17:00');
  assert.equal(cd.trucDen, '19:30');
  assert.equal(cd.trucCnTu, '07:30');
  assert.equal(cd.trucCnDen, '17:00');

  // Hai người cùng một ngày, mỗi người một khung giờ
  const r = ok(b.call('dutySet', { ngay: '2026-10-21', ds: [
    { uid: nv[0].id, noiDung: 'Trực sửa chữa', tu: '17:00', den: '19:00' },
    { uid: nv[1].id, noiDung: 'Vệ sinh tủ điện', tu: '17:30', den: '21:00' }
  ] }, b.ql));
  assert.deepEqual(r.dsLichTruc.map((x) => x.tu + '-' + x.den), ['17:00-19:00', '17:30-21:00']);

  // Để trống là theo giờ mặc định, không ghi đè số nào vào sheet
  const r2 = ok(b.call('dutySet', { ngay: '2026-10-22', ds: [{ uid: nv[0].id, noiDung: 'Trực' }] }, b.ql));
  assert.equal(r2.dsLichTruc[0].tu, '');
  assert.equal(r2.dsLichTruc[0].den, '');

  // Giờ sai thì chặn
  err(b.call('dutySet', { ngay: '2026-10-23', ds: [{ uid: nv[0].id, tu: '25:00', den: '19:00' }] }, b.ql), 'GIO_SAI');
  err(b.call('dutySet', { ngay: '2026-10-23', ds: [{ uid: nv[0].id, tu: '17:00', den: 'tối' }] }, b.ql), 'GIO_SAI');
  err(b.call('dutySet', { ngay: '2026-10-23', ds: [{ uid: nv[0].id, tu: '17:00', den: '17:00' }] }, b.ql), 'GIO_SAI');

  // Sửa giờ trực mặc định; Chủ nhật 07:30–17:00 như nhà máy đang làm
  err(b.call('dutyCfg', { tu: '17:00', den: '19:30' }, b.kt), 'KHONG_QUYEN');
  err(b.call('dutyCfg', { tu: '99:99' }, b.ql), 'GIO_SAI');
  err(b.call('dutyCfg', {}, b.ql), 'GIO_SAI');
  const c2 = ok(b.call('dutyCfg', { tu: '17:30', den: '21:00', cnTu: '07:30', cnDen: '17:00' }, b.ql)).caiDat;
  assert.equal(c2.trucTu, '17:30');
  assert.equal(c2.trucDen, '21:00');
  assert.equal(ok(b.call('data', {}, b.kt)).caiDat.trucCnDen, '17:00', 'kỹ thuật cũng đọc được giờ mặc định');

  // Chép tuần mang theo giờ riêng của từng lượt
  ok(b.call('dutySet', { ngay: '2026-10-19', ds: [{ uid: nv[0].id, noiDung: 'A', tu: '17:00', den: '19:00' }] }, b.ql));
  ok(b.call('dutyCopy', { tuNgay: '2026-10-19', soTuan: 1 }, b.ql));
  const sau = ok(b.call('data', {}, b.ql)).lichTruc.filter((x) => x.ngay === '2026-10-26');
  assert.equal(sau.length, 1);
  assert.equal(sau[0].tu, '17:00');
  assert.equal(sau[0].den, '19:00');
});

test('phân quyền: đặt riêng cho từng tài khoản, đè lên mặc định của vai trò', () => {
  const b = setup();
  const nv = ok(b.call('users', {}, b.ad)).users;
  const kt3 = nv.find((x) => x.vaiTro === 'kythuat');
  assert.deepEqual(kt3.quyen, {}, 'chưa đặt riêng thì rỗng, chạy theo vai trò');

  // Mặc định của kỹ thuật: xem được hai khối, không xuất được bảng tổng hợp
  const q0 = ok(b.call('data', {}, b.kt)).quyen;
  assert.equal(q0.xemsx, true);
  assert.equal(q0.xemhcd, true);
  assert.equal(q0.xuattb, false);
  assert.equal(q0.baocao, false);

  // Mở riêng quyền xuất, khoá riêng quyền xem hậu công đoạn
  ok(b.call('saveUser', { id: kt3.id, ten: kt3.ten, vaiTro: 'kythuat', maNV: kt3.maNV,
    quyen: { xuattb: true, xemhcd: false, batBa: true } }, b.ad));
  const sau = ok(b.call('users', {}, b.ad)).users.find((x) => x.id === kt3.id);
  assert.deepEqual(sau.quyen, { xuattb: true, xemhcd: false }, 'chỉ nhận 8 khoá đã khai, bỏ khoá lạ');

  const q1 = ok(b.call('data', {}, b.kt)).quyen;
  assert.equal(q1.xuattb, true, 'mở riêng thì được xuất dù vai trò không cho');
  assert.equal(q1.xemhcd, false, 'khoá riêng thì không xem được dù vai trò cho');
  assert.equal(q1.xemsx, true, 'mục không đặt riêng vẫn theo vai trò');

  // Khoá khối nào thì máy khối đó không rời máy chủ, chứ không phải chỉ ẩn nút
  const dsKT = ok(b.call('data', {}, b.kt)).may;
  const dsQL = ok(b.call('data', {}, b.ql)).may;
  assert.ok(dsKT.length < dsQL.length, 'kỹ thuật thấy ít máy hơn: ' + dsKT.length + ' < ' + dsQL.length);
  assert.ok(dsKT.every((m) => m.nhom !== 'Máy hút bụi · 吸尘器'), 'không còn máy hậu công đoạn trong dữ liệu gửi về');
  assert.ok(dsQL.some((m) => m.nhom === 'Máy hút bụi · 吸尘器'), 'quản lý vẫn thấy đủ');

  // Khoá quyền xem thông số thì bảng thông số cũng không được gửi đi
  const m0 = dsQL.find((m) => m.nhom === 'Máy in phun · 喷印机');
  ok(b.call('importMachines', { rows: [{ ma: m0.ma, ten: m0.ten, khoi: 'SX', nhom: m0.nhom,
    chuKy: m0.chuKy, thongSo: [['Model', 'MERDLIN D-CE']] }] }, b.ql));
  assert.deepEqual(ok(b.call('data', {}, b.ql)).may.find((m) => m.ma === m0.ma).thongSo,
    [['Model', 'MERDLIN D-CE']], 'quản lý xem được thông số');
  ok(b.call('saveUser', { id: kt3.id, ten: kt3.ten, vaiTro: 'kythuat', maNV: kt3.maNV,
    quyen: { tsmay: false } }, b.ad));
  assert.deepEqual(ok(b.call('data', {}, b.kt)).may.find((m) => m.ma === m0.ma).thongSo,
    [], 'khoá quyền thì thông số không rời máy chủ');

  // Về đúng mặc định của vai trò
  ok(b.call('saveUser', { id: kt3.id, ten: kt3.ten, vaiTro: 'kythuat', maNV: kt3.maNV, quyen: {} }, b.ad));
  const q2 = ok(b.call('data', {}, b.kt)).quyen;
  assert.equal(q2.xuattb, false);
  assert.equal(q2.xemhcd, true);
  assert.equal(q2.tsmay, true);

  // Chỉ Quản trị đặt được quyền
  err(b.call('saveUser', { id: kt3.id, ten: kt3.ten, vaiTro: 'kythuat', quyen: { xuattb: true } }, b.ql), 'KHONG_QUYEN');
});

test('thiết bị: nhập từ file theo loại, khớp mã cũ thì cập nhật chứ không tạo trùng', () => {
  const b = setup();
  const truoc = ok(b.call('data', {}, b.ql)).may.length;
  const rows = [
    { ten: 'Quạt gió chuyền VKY17 (6 quạt)', tenPhu: 'VKY17风机', khoi: 'HCD', nhom: 'Quạt gió',
      chuyen: 'VKY17', viTri: 'Xưởng 1', chuKy: 45,
      thongSo: [['Số quạt', '6'], ['Tổng công suất', '141 kW'], ['Model động cơ hay gặp', 'YE3-160M2-2']] },
    { ten: 'Máy biến áp 3000 kVA', khoi: 'HCD', nhom: 'Trạm điện, biến áp', viTri: 'Trạm biến áp',
      chuKy: 90, thongSo: [['Quy cách', '3000-35-22/0.4'], ['Điện áp', '22/0,4 kV']] },
    { ten: 'Cáp điện VKY17', khoi: 'HCD', nhom: 'Cáp điện', chuKy: 0,
      thongSo: [['Độ dài', '155M'], ['Tiết diện', '4X120+1X70']] }
  ];

  // Xem trước: chỉ đếm, chưa ghi gì
  const xt = ok(b.call('importMachines', { rows, xemTruoc: true }, b.ql));
  assert.equal(xt.them, 3, 'ba thiết bị mới');
  assert.equal(xt.capNhat, 0);
  assert.deepEqual(xt.loi, []);
  assert.equal(ok(b.call('data', {}, b.ql)).may.length, truoc, 'xem trước không ghi vào bảng');

  const r = ok(b.call('importMachines', { rows }, b.ql));
  assert.equal(r.them, 3);
  const ds = ok(b.call('data', {}, b.ql)).may;
  assert.equal(ds.length, truoc + 3);
  const quat = ds.find((m) => m.ten.indexOf('Quạt gió chuyền VKY17') === 0);
  assert.equal(quat.khoi, 'HCD', 'nhớ khối thiết bị');
  assert.equal(quat.nhom, 'Quạt gió');
  assert.equal(quat.chuyen, 'VKY17');
  assert.deepEqual(quat.thongSo[0], ['Số quạt', '6'], 'giữ nguyên thứ tự thông số để xuất lại đúng cột');
  assert.equal(quat.chuKy, 45);
  const cap = ds.find((m) => m.ten === 'Cáp điện VKY17');
  assert.equal(cap.chuKy, 0, 'thiết bị chỉ ghi sổ thì không có chu kỳ');
  assert.equal(cap.hanKeTiep, '', 'và không có hạn bảo dưỡng');

  // Nhập lại cùng mã máy: cập nhật, không tạo thêm
  const lai = ok(b.call('importMachines', {
    rows: [{ ma: quat.ma, ten: 'Quạt gió chuyền VKY17 (7 quạt)', khoi: 'HCD', nhom: 'Quạt gió',
      chuyen: 'VKY17', viTri: 'Xưởng 1 — khu máy in', chuKy: 45,
      thongSo: [['Số quạt', '7'], ['Tổng công suất', '163 kW']] }]
  }, b.ql));
  assert.equal(lai.them, 0);
  assert.equal(lai.capNhat, 1);
  const ds2 = ok(b.call('data', {}, b.ql)).may;
  assert.equal(ds2.length, truoc + 3, 'không sinh máy trùng');
  const q2 = ds2.find((m) => m.ma === quat.ma);
  assert.match(q2.ten, /7 quạt/, 'tên đã cập nhật');
  assert.equal(q2.viTri, 'Xưởng 1 — khu máy in');
  assert.deepEqual(q2.thongSo[0], ['Số quạt', '7']);

  // Dòng hỏng thì báo đúng dòng, các dòng còn lại vẫn nhập
  const hon = ok(b.call('importMachines', {
    rows: [{ ten: '', nhom: 'Quạt gió' },
      { ten: 'Máy sấy khí số 9', khoi: 'HCD', nhom: 'Máy sấy khí', chuKy: 30 },
      { ten: 'Máy lạ', nhom: 'Khác', chuyen: 'VKY99' }]
  }, b.ql));
  assert.equal(hon.them, 1, 'chỉ dòng hợp lệ được nhập');
  assert.equal(hon.loi.length, 2);
  assert.equal(hon.loi[0].dong, 1);
  assert.match(hon.loi[0].vi, /Thiếu tên/);
  assert.equal(hon.loi[1].dong, 3);
  assert.match(hon.loi[1].vi, /VKY99/);

  // Kỹ thuật không nhập được
  err(b.call('importMachines', { rows }, b.kt), 'KHONG_QUYEN');
});

test('thiết bị: máy không theo dõi bảo dưỡng, và chuyền không bị nhập thành máy', () => {
  const b = setup();
  const m0 = ok(b.call('data', {}, b.ql)).may.find((m) => m.chuKy > 0);

  // Tắt theo dõi: chu kỳ 0, không còn hạn kế tiếp
  const r = ok(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, nhom: m0.nhom, chuKy: 0, hanKeTiep: '' }, b.ql)).may;
  assert.equal(r.chuKy, 0, 'chu kỳ 0 là không theo dõi bảo dưỡng');
  assert.equal(r.hanKeTiep, '', 'và bỏ luôn hạn kế tiếp');
  const sau = ok(b.call('data', {}, b.ql)).may.find((m) => m.ma === m0.ma);
  assert.equal(sau.chuKy, 0);
  assert.equal(sau.hoatDong, true, 'máy vẫn nằm trong sổ thiết bị, chỉ là không nhắc bảo dưỡng');

  // Bật lại thì phải có chu kỳ hợp lệ và hạn
  ok(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, nhom: m0.nhom, chuKy: 45, hanKeTiep: '2026-12-01' }, b.ql));
  assert.equal(ok(b.call('data', {}, b.ql)).may.find((m) => m.ma === m0.ma).chuKy, 45);
  err(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, chuKy: 5000, hanKeTiep: '2026-12-01' }, b.ql), 'CHU_KY_SAI');
  err(b.call('saveMachine', { ma: m0.ma, ten: m0.ten, chuKy: 45, hanKeTiep: 'hôm nào đó' }, b.ql), 'NGAY_SAI');

  // Nhập thiết bị: dòng nào chính là một chuyền thì bỏ qua, không tạo máy trùng
  const ch = ok(b.call('data', {}, b.ql)).chuyen[0];
  const truoc = ok(b.call('data', {}, b.ql)).may.length;
  const nh = ok(b.call('importMachines', {
    rows: [{ ten: ch.tenZh || ch.ten, maHT: ch.maHT || '', khoi: 'SX', nhom: 'Dây chuyền sản xuất' },
      { maHT: ch.maHT || ch.ma, ten: 'Tên khác hẳn', khoi: 'SX', nhom: 'Dây chuyền sản xuất' },
      { ten: 'Máy dán thùng VKY99', khoi: 'SX', nhom: 'Máy dán thùng' }]
  }, b.ql));
  assert.equal(nh.them, 1, 'chỉ máy thật được nhập');
  assert.equal(nh.loi.length, 2, 'hai dòng chuyền bị bỏ qua');
  nh.loi.forEach((x) => assert.match(x.vi, /chuyền/i, 'nói rõ vì sao bỏ: ' + x.vi));
  assert.equal(ok(b.call('data', {}, b.ql)).may.length, truoc + 1, 'không sinh máy trùng với chuyền');
});

test('thiết bị: xoá hẳn máy nhập nhầm, máy còn dính dữ liệu thì giữ lại', () => {
  const b = setup();
  const moi = ok(b.call('importMachines', {
    rows: [{ ten: 'Máy nhập nhầm 1', khoi: 'HCD', nhom: 'Thử' }, { ten: 'Máy nhập nhầm 2', khoi: 'HCD', nhom: 'Thử' }]
  }, b.ql));
  assert.equal(moi.them, 2);
  const ds = ok(b.call('data', {}, b.ql)).may;
  const a1 = ds.find((m) => m.ten === 'Máy nhập nhầm 1');
  const a2 = ds.find((m) => m.ten === 'Máy nhập nhầm 2');
  const truoc = ds.length;

  const r = ok(b.call('deleteMachines', { ma: [a1.ma, a2.ma] }, b.ql));
  assert.equal(r.xoa, 2, 'xoá được cả hai');
  assert.deepEqual(r.giu, []);
  assert.deepEqual(r.mayXoa.sort(), [a1.ma, a2.ma].sort(), 'trả về mã đã xoá để app bỏ khỏi danh sách');
  const sau = ok(b.call('data', {}, b.ql)).may;
  assert.equal(sau.length, truoc - 2, 'biến khỏi danh sách');
  assert.equal(sau.some((m) => m.ma === a1.ma), false);

  // Mã đã xoá không bị cấp lại cho máy mới (dòng vẫn nằm trong sheet)
  const them = ok(b.call('importMachines', { rows: [{ ten: 'Máy mới sau khi xoá', khoi: 'HCD', nhom: 'Thử' }] }, b.ql));
  assert.equal(them.them, 1);
  const m3 = ok(b.call('data', {}, b.ql)).may.find((m) => m.ten === 'Máy mới sau khi xoá');
  assert.ok(m3.ma !== a1.ma && m3.ma !== a2.ma, 'không dùng lại mã cũ: ' + m3.ma);

  // Máy đã có lịch sử bảo dưỡng thì giữ lại, nói rõ lý do
  const coLS = ok(b.call('data', {}, b.ql)).lichSu[0].ma;
  const r2 = b.call('deleteMachines', { ma: [coLS] }, b.ql);
  assert.equal(r2.ok, false, 'một máy duy nhất mà không xoá được thì báo lỗi');
  assert.match(r2.message, /lịch sử/i);
  assert.equal(ok(b.call('data', {}, b.ql)).may.some((m) => m.ma === coLS), true, 'máy vẫn còn');

  // Xoá cả loạt: cái nào được thì xoá, cái nào vướng thì liệt kê
  const m4 = ok(b.call('importMachines', { rows: [{ ten: 'Máy nhập nhầm 3', khoi: 'HCD', nhom: 'Thử' }] }, b.ql));
  assert.equal(m4.them, 1);
  const a4 = ok(b.call('data', {}, b.ql)).may.find((m) => m.ten === 'Máy nhập nhầm 3');
  const r3 = ok(b.call('deleteMachines', { ma: [a4.ma, coLS] }, b.ql));
  assert.equal(r3.xoa, 1);
  assert.equal(r3.giu.length, 1);
  assert.equal(r3.giu[0].ma, coLS);

  // Kỹ thuật không xoá được
  err(b.call('deleteMachines', { ma: [m3.ma] }, b.kt), 'KHONG_QUYEN');
  err(b.call('deleteMachines', { ma: [] }, b.ql), 'KHONG_CO');
});

test('thiết bị: kỹ thuật sửa được vị trí máy, không sửa được thứ khác', () => {
  const b = setup();
  const m0 = ok(b.call('data', {}, b.kt)).may[0];
  const r = ok(b.call('saveSpot', { ma: m0.ma, viTri: 'Xưởng 2 — cạnh cửa số 3' }, b.kt));
  assert.equal(r.may.viTri, 'Xưởng 2 — cạnh cửa số 3');
  const sau = ok(b.call('data', {}, b.kt)).may.find((m) => m.ma === m0.ma);
  assert.equal(sau.viTri, 'Xưởng 2 — cạnh cửa số 3', 'vị trí đã lưu');
  assert.equal(sau.ten, m0.ten, 'tên máy không đổi');
  assert.equal(sau.chuKy, m0.chuKy, 'chu kỳ không đổi');
  // Vẫn không được sửa hồ sơ máy
  err(b.call('saveMachine', { ma: m0.ma, ten: 'Đổi tên', chuKy: 30, hanKeTiep: '2026-12-01' }, b.kt), 'KHONG_QUYEN');
  err(b.call('saveSpot', { ma: 'M999', viTri: 'x' }, b.kt), 'KHONG_CO_MAY');
});

test('công việc: Quản lý sửa lại nội dung nhân viên đã ghi khi xong, việc vẫn đóng', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien, kt3 = nv.find((x) => x.vaiTro === 'kythuat');
  const v = ok(b.call('saveTask', { tieuDe: 'Sửa băng tải chuyền 5', loai: 'SUA', han: '2026-10-01', uidLam: kt3.id, canKiemTra: false }, b.ql)).congViec;
  const xong = ok(b.call('updateTask', { id: v.id, buoc: 'xong', ketQua: 'Thay bạc đạn', nguyenNhan: 'Bạc đạn kêu', gioDung: 2 }, b.kt)).congViec;
  assert.equal(xong.trangThai, 'DONG');
  assert.equal(xong.phutDung, 120);

  // Kỹ thuật không sửa việc được (kể cả việc đã đóng của chính mình)
  err(b.call('saveTask', { id: v.id, tieuDe: 'Sửa băng tải chuyền 5', loai: 'SUA', ketQua: 'Gì cũng được' }, b.kt), 'KHONG_QUYEN');

  // Quản lý chữa lại kết quả, nguyên nhân, giờ dừng máy
  const r = ok(b.call('saveTask', { id: v.id, tieuDe: 'Thay bạc đạn băng tải chuyền 5', loai: 'SUA', uuTien: 'TB', ma: '', han: '2026-10-01',
    ketQua: 'Thay bạc đạn 6204 đầu trục, căng lại băng, chạy thử 30 phút ổn', nguyenNhan: 'Bạc đạn đầu trục vỡ vòng trong', gioDung: 3.5 }, b.ql)).congViec;
  assert.equal(r.trangThai, 'DONG', 'sửa nội dung không mở lại việc');
  assert.match(r.ketQua, /chạy thử 30 phút/, 'kết quả đã chữa lại');
  assert.match(r.nguyenNhan, /vỡ vòng trong/, 'nguyên nhân đã chữa lại');
  assert.equal(r.phutDung, 210, 'giờ dừng máy đổi theo');
  assert.ok(r.ketQuaDich, 'kết quả mới được dịch lại');
  assert.ok(r.nguyenNhanDich, 'nguyên nhân mới được dịch lại');
  assert.equal(r.nhatKy[r.nhatKy.length - 1].b, 'sua', 'nhật ký ghi lần sửa');
  assert.match(r.nhatKy[r.nhatKy.length - 1].nguoi, /Quản lý/, 'và ghi ai sửa');

  // Không được xoá trắng kết quả
  err(b.call('saveTask', { id: v.id, tieuDe: 'Thay bạc đạn băng tải chuyền 5', loai: 'SUA', ketQua: '   ' }, b.ql), 'CAN_KET_QUA');

  // Sửa việc đang mở thì không gửi mấy ô này, nội dung cũ phải còn nguyên
  const v2 = ok(b.call('saveTask', { tieuDe: 'Vệ sinh tủ điện chuyền 5', loai: 'VS', uidLam: kt3.id, canKiemTra: false }, b.ql)).congViec;
  ok(b.call('updateTask', { id: v2.id, buoc: 'xong', ketQua: 'Đã thổi bụi' }, b.kt));
  const r2 = ok(b.call('saveTask', { id: v2.id, tieuDe: 'Vệ sinh tủ điện chuyền 5 (tháng 10)', loai: 'VS' }, b.ql)).congViec;
  assert.equal(r2.ketQua, 'Đã thổi bụi', 'không gửi kết quả thì giữ nguyên');

  // Việc đã huỷ thì Quản lý cũng không sửa
  const v3 = ok(b.call('saveTask', { tieuDe: 'Việc bỏ', loai: 'KHAC' }, b.ql)).congViec;
  ok(b.call('updateTask', { id: v3.id, buoc: 'huy', ghiChu: 'Không cần nữa' }, b.ql));
  err(b.call('saveTask', { id: v3.id, tieuDe: 'Việc bỏ sửa lại', loai: 'KHAC' }, b.ql), 'SAI_TRANG_THAI');
});

test('công việc: Quản lý gia hạn việc quá hạn, chỉ nới ra chứ không rút lại', () => {
  const b = setup();
  const nv = ok(b.call('data', {}, b.ql)).nhanVien, kt3 = nv.find((x) => x.vaiTro === 'kythuat');
  const v = ok(b.call('saveTask', { tieuDe: 'Sửa băng tải chuyền 3', loai: 'SUA', han: '2026-10-01', uidLam: kt3.id }, b.ql)).congViec;
  assert.equal(v.han, '2026-10-01');

  // Kỹ thuật không gia hạn được, kể cả việc của chính mình
  err(b.call('updateTask', { id: v.id, buoc: 'giahan', han: '2026-10-20' }, b.kt), 'KHONG_QUYEN');
  // Hạn mới phải sau hạn cũ và không được lùi về trước hôm nay
  err(b.call('updateTask', { id: v.id, buoc: 'giahan', han: '2026-09-20' }, b.ql), 'HAN_SAI');
  err(b.call('updateTask', { id: v.id, buoc: 'giahan', han: '2026-10-01' }, b.ql), 'HAN_SAI');
  err(b.call('updateTask', { id: v.id, buoc: 'giahan', han: 'hôm nào đó' }, b.ql), 'NGAY_SAI');

  const r = ok(b.call('updateTask', { id: v.id, buoc: 'giahan', han: '2026-10-20', ghiChu: 'Chờ linh kiện về' }, b.ql)).congViec;
  assert.equal(r.han, '2026-10-20', 'hạn đã dời');
  const g = r.nhatKy[r.nhatKy.length - 1];
  assert.equal(g.b, 'giahan');
  assert.equal(g.hanCu, '2026-10-01', 'nhật ký ghi hạn cũ');
  assert.equal(g.hanMoi, '2026-10-20', 'và hạn mới');
  assert.equal(g.gc, 'Chờ linh kiện về');
  assert.ok(g.gcDich, 'lý do gia hạn được dịch sang tiếng Trung');
  assert.equal(r.trangThai, v.trangThai, 'gia hạn không đổi trạng thái việc');

  // Gia hạn tiếp lần nữa vẫn được, mỗi lần một dòng nhật ký
  const r2 = ok(b.call('updateTask', { id: v.id, buoc: 'giahan', han: '2026-10-25' }, b.ql)).congViec;
  assert.equal(r2.han, '2026-10-25');
  assert.equal(r2.nhatKy.filter((n) => n.b === 'giahan').length, 2);

  // Việc đã đóng thì không gia hạn
  ok(b.call('updateTask', { id: v.id, buoc: 'xong', ketQua: 'Đã thay băng tải' }, b.ql));
  err(b.call('updateTask', { id: v.id, buoc: 'giahan', han: '2026-11-30' }, b.ql), 'SAI_TRANG_THAI');
});


// ---------- Số đo tủ điện nhánh: nhiệt độ, điện áp, dòng điện ----------
function setupDoTu() {
  const b = loadBackend({ now: '2026-11-11T03:00:00Z' });
  b.ctx.PropertiesService.getScriptProperties().setProperty('NHAP_EXCEL', 'test');
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  // Tủ nhánh đặt tên theo mã chuyền, đúng như công tơ nhánh ngoài nhà máy
  const ct = ['VKY01', 'VKY02'].map((ten) => ok(b.call('saveMeter', { ten, heSo: 1, loai: 'nhanh' }, ql)).congTo);
  return Object.assign(b, { ql, kt, ct, ma: ct[0].ma });
}

test('đo tủ điện: kỹ thuật ghi được 5 số, mỗi tủ mỗi ngày một dòng', () => {
  const b = setupDoTu();
  ok(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', nhietDo: 48.5, dienAp: 381, ia: 120, ib: 124, ic: 119 }, b.kt));
  let ds = ok(b.call('data', {}, b.kt)).doTu;
  assert.equal(ds.length, 1);
  assert.equal(ds[0].nhietDo, 48.5);
  assert.equal(ds[0].ic, 119);
  // Ghi lại cùng tủ cùng ngày thì đè lên dòng cũ, không sinh dòng thứ hai
  ok(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', nhietDo: 51, dienAp: 380, ia: 122, ib: 125, ic: 121 }, b.kt));
  ds = ok(b.call('data', {}, b.kt)).doTu;
  assert.equal(ds.length, 1, 'vẫn một dòng cho ngày đó');
  assert.equal(ds[0].nhietDo, 51);
  // Ngày khác thì là dòng mới
  ok(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-11', nhietDo: 49, dienAp: 382, ia: 121, ib: 123, ic: 120 }, b.kt));
  assert.equal(ok(b.call('data', {}, b.kt)).doTu.length, 2);
});

test('đo tủ điện: ô để trống giữ nguyên là trống, không thành 0', () => {
  const b = setupDoTu();
  ok(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', nhietDo: 47, dienAp: '', ia: 120, ib: '', ic: '' }, b.kt));
  const x = ok(b.call('data', {}, b.kt)).doTu[0];
  assert.equal(x.nhietDo, 47);
  assert.equal(x.dienAp, '', 'điện áp bỏ trống thì vẫn trống');
  assert.equal(x.ib, '');
  assert.equal(x.ia, 120);
});

test('đo tủ điện: chặn số vô lý, ngày tương lai, tủ không có thật và bản ghi rỗng', () => {
  const b = setupDoTu();
  err(b.call('tuGhi', { maCT: 'KHONG-CO', ngay: '2026-11-10', nhietDo: 40 }, b.kt), 'KHONG_CO_CONG_TO');
  err(b.call('tuGhi', { maCT: b.ma, ngay: '2026-12-01', nhietDo: 40 }, b.kt), 'NGAY_TUONG_LAI');
  err(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', nhietDo: 900 }, b.kt), 'ND_SAI');
  err(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', dienAp: 5000 }, b.kt), 'U_SAI');
  err(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', ia: -5 }, b.kt), 'I_SAI');
  err(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10' }, b.kt), 'CAN_SO_DO');
  assert.equal(ok(b.call('data', {}, b.kt)).doTu.length, 0, 'không ghi dòng rác nào');
});

test('đo tủ điện: gửi lại cùng opId không ghi hai lần; chỉ Quản lý xoá được', () => {
  const b = setupDoTu();
  const r1 = ok(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', nhietDo: 46 }, b.kt, 'op-dt-1'));
  const r2 = ok(b.call('tuGhi', { maCT: b.ma, ngay: '2026-11-10', nhietDo: 46 }, b.kt, 'op-dt-1'));
  assert.equal(r2.dup, true, 'gửi lại thì máy chủ nhận ra là trùng');
  assert.equal(ok(b.call('data', {}, b.kt)).doTu.length, 1);
  err(b.call('tuXoa', { id: r1.ban.id }, b.kt), 'KHONG_QUYEN');
  ok(b.call('tuXoa', { id: r1.ban.id }, b.ql));
  assert.equal(ok(b.call('data', {}, b.kt)).doTu.length, 0, 'xoá xong thì không còn trong dữ liệu');
});

// ---------- Linh kiện của thân dây chuyền ----------
function setupLKCh() {
  const b = loadBackend({ now: '2026-11-11T03:00:00Z' });
  b.ctx.PropertiesService.getScriptProperties().setProperty('NHAP_EXCEL', 'test');
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const ch = ok(b.call('data', {}, ql)).chuyen;
  return Object.assign(b, { ql, kt, ch, ma: ch[0].ma });
}

test('linh kiện chuyền: lưu vào thân dây chuyền chứ không phải máy con', () => {
  const b = setupLKCh();
  const lk = [{ ten: 'Bộ điều khiển servo', quyCach: 'MR-J4-40B', sl: 8 },
    { ten: 'Bộ điều khiển servo', quyCach: 'MR-J4-200B', sl: 9 },
    { ten: 'Động cơ servo', quyCach: 'HG-SR702J', sl: 1 }];
  const r = ok(b.call('saveLists', { ma: b.ma, linhKien: lk }, b.ql));
  assert.equal(r.chuyen.ma, b.ma);
  assert.equal(r.chuyen.linhKien.length, 3);
  // Cùng tên khác quy cách là hai linh kiện khác nhau, không được gộp mất một
  assert.deepEqual(r.chuyen.linhKien.map((x) => x.quyCach), ['MR-J4-40B', 'MR-J4-200B', 'HG-SR702J']);
  const sau = ok(b.call('data', {}, b.kt)).chuyen.find((c) => c.ma === b.ma);
  assert.equal(sau.linhKien.length, 3, 'tải dữ liệu về vẫn còn đủ');
  assert.equal(ok(b.call('data', {}, b.ql)).may.filter((m) => (m.linhKien || []).length).length, 0,
    'không máy con nào bị gán nhầm');
});

test('linh kiện chuyền: giữ được hơn 60 dòng, chuyền lạ thì báo lỗi, kỹ thuật không sửa', () => {
  const b = setupLKCh();
  const lk = [];
  for (let i = 1; i <= 95; i++) lk.push({ ten: 'Xi lanh', quyCach: 'XL-' + i, sl: 1 });
  const r = ok(b.call('saveLists', { ma: b.ma, linhKien: lk }, b.ql));
  assert.equal(r.chuyen.linhKien.length, 95, 'thân dây chuyền chứa được quá 60 linh kiện');
  err(b.call('saveLists', { ma: 'VKY-KHONG-CO', linhKien: lk }, b.ql), 'KHONG_CO_MAY');
  err(b.call('saveLists', { ma: b.ma, linhKien: [] }, b.kt), 'KHONG_QUYEN');
});

test('linh kiện: giữ loại linh kiện (Xi lanh, Động cơ servo…) khi lưu', () => {
  const b = setupLKCh();
  const r = ok(b.call('saveLists', { ma: b.ma, linhKien: [
    { ten: 'Xi lanh', quyCach: 'CA2YD63-300Z', sl: 4, nhom: 'Xi lanh' },
    { ten: 'Động cơ servo', quyCach: 'HG-SR702J', sl: 1, nhom: 'Động cơ servo' },
    { ten: 'Cảm biến lạ', quyCach: 'ABC-1', sl: 1 }] }, b.ql));
  assert.deepEqual(r.chuyen.linhKien.map((x) => x.nhom || ''), ['Xi lanh', 'Động cơ servo', ''],
    'loại ghi gì giữ nguyên nấy, không ghi thì để trống cho app tự đoán');
});

test('ảnh sản phẩm nhanh (v2.76): lưu kèm ảnh nhỏ; đọc nhiều ảnh một lần (quá cỡ thì trả phần còn lại); tạo ảnh nhỏ cho ảnh cũ', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const jpg = (n) => 'data:image/jpeg;base64,' + Buffer.alloc(n, 7).toString('base64');
  // Lưu ảnh kèm ảnh nhỏ: mỗi ảnh {id, nho}, hai tệp riêng trong thư mục ảnh, để riêng tư
  const a = ok(b.call('saveProduct', { ma: 'TEST-ANH1', anh: [{ data: jpg(3000), nho: jpg(400) }, { data: jpg(2000) }] }, ql)).sanPham;
  assert.equal(a.anh.length, 2);
  assert.ok(a.anh[0].id && a.anh[0].nho && a.anh[0].id !== a.anh[0].nho, 'ảnh đầu có ảnh nhỏ riêng');
  assert.equal(a.anh[1].nho, undefined, 'ảnh không gửi ảnh nhỏ thì chưa có');
  assert.equal(b.ctx.DriveApp.__files[a.anh[0].nho].shared, false);
  // Sửa sản phẩm giữ nguyên {id, nho}
  const a2 = ok(b.call('saveProduct', { id: a.id, ma: 'TEST-ANH1', anh: a.anh }, ql)).sanPham;
  assert.deepEqual(a2.anh, a.anh, 'sửa không mất ảnh nhỏ');
  // Ảnh nhỏ không phải ảnh / quá lớn thì bỏ
  const a3 = ok(b.call('saveProduct', { ma: 'TEST-ANH2', anh: [{ data: jpg(1000), nho: 'data:text/html;base64,PGI+' }] }, ql)).sanPham;
  assert.equal(a3.anh[0].nho, undefined);
  // Đọc nhiều ảnh một lần: ảnh lạ trả trong "mat"; ai đăng nhập cũng đọc được như 'photo'
  const r = ok(b.call('photos', { ids: [a.anh[0].nho, a.anh[0].id, 'khongcofile123', a.anh[1].id] }, kt));
  assert.deepEqual(r.ds.map((x) => x.id), [a.anh[0].nho, a.anh[0].id, a.anh[1].id]);
  assert.ok(r.ds.every((x) => x.data.startsWith('data:image/jpeg;base64,')));
  assert.deepEqual([r.mat, r.con], [['khongcofile123'], []]);
  // Quá cỡ một lần: phần còn lại trả trong "con" (ảnh đầu luôn có)
  const lon = ok(b.call('saveProduct', { ma: 'TEST-ANH3', anh: [{ data: jpg(3100000) }, { data: jpg(3100000) }] }, ql)).sanPham;
  const r2 = ok(b.call('photos', { ids: [lon.anh[0].id, lon.anh[1].id, a.anh[0].id] }, kt));
  assert.deepEqual([r2.ds.map((x) => x.id), r2.con], [[lon.anh[0].id], [lon.anh[1].id, a.anh[0].id]]);
  // Không đọc được tệp Drive ngoài thư mục ảnh của app
  const ngoai = b.ctx.DriveApp.createFolder('Khac').createFile(b.ctx.Utilities.newBlob([1, 2, 3], 'image/jpeg', 'x.jpg')).getId();
  assert.deepEqual(ok(b.call('photos', { ids: [ngoai] }, kt)).mat, [ngoai]);
  // Tạo ảnh nhỏ cho ảnh cũ: chỉ điền chỗ thiếu, cần quyền sửa sản phẩm
  err(b.call('productThumbs', { ds: [{ id: a.id, nho: ['', jpg(300)] }] }, kt), 'KHONG_QUYEN');
  const t = ok(b.call('productThumbs', { ds: [{ id: a.id, nho: [jpg(300), jpg(300)] }, { id: 'SP-KHONGCO', nho: [jpg(300)] }] }, ql));
  assert.equal(t.dsSanPham.length, 1);
  const x = t.dsSanPham[0];
  assert.equal(x.anh[0].nho, a.anh[0].nho, 'ảnh đã có ảnh nhỏ thì giữ');
  assert.ok(x.anh[1].nho && x.anh[1].id === a.anh[1].id, 'ảnh thiếu thì nhận ảnh nhỏ mới, ảnh gốc giữ');
  assert.deepEqual(ok(b.call('data', {}, ql)).sanPham.find((y) => y.id === a.id).anh, x.anh, 'đã ghi vào bảng');
  assert.deepEqual(ok(b.call('productThumbs', { ds: [{ id: a.id, nho: [jpg(300), jpg(300)] }] }, ql)).dsSanPham, [], 'đủ rồi thì không đổi');
});

test('nhận định chuyền (v2.77): đánh dấu Đã xử lý lưu chung cho Quản lý, bỏ đánh dấu được; kỹ thuật không đánh dấu, không nhận', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  err(b.call('lineInsightDone', { khoa: 'VKY01|lap|M001|', loai: 'lapMay', chuyen: 'VKY01' }, kt), 'KHONG_QUYEN');
  err(b.call('lineInsightDone', { khoa: 'khong hop le' }, ql), 'THIEU_MA');
  const x = ok(b.call('lineInsightDone', { khoa: 'VKY01|lap|M001|', loai: 'lapMay', chuyen: 'VKY01', ghiChu: 'TEST đã thay vòng bi đúng loại' }, ql)).ndXong;
  assert.deepEqual([x.khoa, x.loai, x.chuyen, x.nguoi, x.ghiChu, x.luc.slice(0, 10)], ['VKY01|lap|M001|', 'lapMay', 'VKY01', 'Quản lý', 'TEST đã thay vòng bi đúng loại', '2026-11-26']);
  // Đánh dấu lại cùng khoá: một dòng, cập nhật lúc / ghi chú
  ok(b.call('lineInsightDone', { khoa: 'VKY01|lap|M001|', ghiChu: 'TEST lần hai' }, ql));
  const ds = ok(b.call('data', {}, b.login('NV001', '111111'))).ndXong;
  assert.deepEqual(ds.map((y) => [y.khoa, y.ghiChu, y.loai]), [['VKY01|lap|M001|', 'TEST lần hai', 'lapMay']], 'mọi tài khoản Quản lý thấy như nhau, giữ loại cũ');
  assert.deepEqual(ok(b.call('data', {}, kt)).ndXong, [], 'kỹ thuật không nhận');
  // Bỏ đánh dấu
  assert.equal(ok(b.call('lineInsightDone', { khoa: 'VKY01|lap|M001|', bo: true }, ql)).ndXong.bo, true);
  assert.deepEqual(ok(b.call('data', {}, ql)).ndXong, [], 'bỏ đánh dấu thì không gửi nữa');
});

test('nghiệm thu bảo dưỡng thuê ngoài (v2.78): lưu vật tư ghi bên cung cấp, hạng mục vệ sinh; mẫu dùng lại; biên bản cũ không đổi', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-11-26T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const sau = { chung: { nguoiA: 'TEST A', nguoiB: 'TEST B', soMay: '2' }, ketLuan: 'DAT', ky: { kyA: 'TEST A' },
    vatTu: [{ ten: 'Lọc dầu', qc: 'TEST-LD', dv: 'cái', sl: '6', moi: 3, ben: 'A' }, { ten: 'Nhân công', dv: 'máy', sl: '2', ben: 'B' }, { ten: '', sl: '9' }, { ten: 'X', ben: 'Z' }],
    dsMuc: [['vs1', 'Vệ sinh két làm mát', '清洁冷却器', 'vs'], ['kt1', 'Áp suất', '压力', 'kt', 'Đạt', '达标', 'bar'], ['', 'bỏ']],
    muc: { vs1: { dg: 'D', gc: 'TEST sạch' }, kt1: { dg: 'D', so: '7.5' } } };
  const x = ok(b.call('saveAccept', { loai: 'TN', tenTB: 'TEST Hệ thống 02 máy nén khí', donVi: 'TEST đơn vị bảo dưỡng', sau }, kt)).nghiemThu;
  assert.equal(x.loai, 'TN');
  assert.deepEqual(x.sau.vatTu.map((r) => [r.ten, r.sl, r.ben, r.moi]), [['Lọc dầu', '6', 'A', 3], ['Nhân công', '2', 'B', undefined], ['X', '', 'A', undefined]], 'dòng không tên bị bỏ, bên lạ thành A');
  assert.deepEqual(x.sau.dsMuc.map((r) => r[0] + ':' + r[3]), ['vs1:vs', 'kt1:kt']);
  assert.deepEqual([x.sau.muc.vs1.dg, x.ketLuan, x.soBB.indexOf('BBNT')], ['D', 'DAT', 0]);
  // Sửa không gửi loại: giữ loại TN
  assert.equal(ok(b.call('saveAccept', { id: x.id, tenTB: x.tenTB, sau }, kt)).nghiemThu.loai, 'TN');
  // Biên bản gửi sửa kiểu cũ: loại trống, không có vatTu
  const cu = ok(b.call('saveAccept', { tenTB: 'TEST quạt', truoc: { chung: { tenTB: 'TEST quạt' } } }, kt)).nghiemThu;
  assert.deepEqual([cu.loai, cu.truoc.vatTu], ['', undefined]);
  // Mẫu: Quản lý lưu, kỹ thuật không lưu được; ai được nghiệm thu thì nhận mẫu
  err(b.call('saveAcceptTpl', { ten: 'TEST mẫu' }, kt), 'KHONG_QUYEN');
  err(b.call('saveAcceptTpl', { ten: '' }, ql), 'THIEU_TEN');
  const m = ok(b.call('saveAcceptTpl', { ten: 'TEST máy nén', vatTu: [['Lọc dầu', 'TEST-LD', 'cái', 3, 'A'], ['Nhân công', '', 'máy', 1, 'B'], ['', '', '', 1, 'A']], vs: [['Vệ sinh', '清洁']], kt: [['Áp suất', '压力', 'Đạt', '达标', 'bar']] }, ql)).ntMau;
  assert.deepEqual(m.map((y) => [y.ten, y.vatTu.length, y.vs.length, y.kt.length]), [['TEST máy nén', 2, 1, 1]]);
  assert.deepEqual(ok(b.call('data', {}, kt)).ntMau.map((y) => y.ten), ['TEST máy nén'], 'kỹ thuật nhận mẫu để lập biên bản');
  ok(b.call('saveAcceptTpl', { ten: 'TEST máy nén', vatTu: [['Lọc khí', '', 'cái', 1, 'A']] }, ql));
  assert.deepEqual(ok(b.call('data', {}, ql)).ntMau.map((y) => [y.ten, y.vatTu[0][0]]), [['TEST máy nén', 'Lọc khí']], 'trùng tên thì ghi đè');
  assert.deepEqual(ok(b.call('saveAcceptTpl', { ten: 'TEST máy nén', bo: true }, ql)).ntMau, [], 'xoá mẫu');
  // Mẫu quá dài (Script Properties ≤ 9 KB) thì báo, không ghi
  const dai = []; for (let i = 0; i < 30; i++) dai.push(['Vật tư rất dài số ' + i + ' '.repeat(5) + 'ữ'.repeat(120), 'ữ'.repeat(70), 'cái', 1, 'A']);
  err(b.call('saveAcceptTpl', { ten: 'TEST dài', vatTu: dai }, ql), 'MAU_DAI');
});

test('máy nén khí (v2.79): biên bản bảo dưỡng thuê ngoài kết luận Đạt → giờ bảo dưỡng từng máy về 0, mỗi máy một lần; giờ sai thì không ghi gì', () => {
  const b = setupMNK(), id1 = b.id(1), id2 = b.id(2);
  ok(b.call('compHour', { mnkID: id1, ngay: '2026-10-01', gio: 2950 }, b.kt));
  ok(b.call('compHour', { mnkID: id2, ngay: '2026-10-01', gio: 3100 }, b.kt));
  const sau = (kl) => ({ chung: { dsMay: id1 + ',' + id2, soMay: '2' }, ketLuan: kl, vatTu: [{ ten: 'Lọc dầu', sl: '6', ben: 'A' }] });
  const mn = (u) => ok(b.call('data', {}, u)).mayNen.reduce((o, x) => { o[x.id] = x.gioBD; return o; }, {});
  // Chưa đạt: không đặt lại
  const x = ok(b.call('saveAccept', { loai: 'TN', ngayNT: '2026-10-05', tenTB: 'TEST 2 máy nén khí', sau: sau(''), mnkBD: [{ mnkID: id1, gio: 3000 }] }, b.kt)).nghiemThu;
  assert.deepEqual([mn(b.kt)[id1], mn(b.kt)[id2]], [0, 0], 'chưa có kết luận Đạt thì giờ giữ nguyên');
  // Một máy ghi giờ nhỏ hơn lần ghi trước: báo lỗi có tên máy, không máy nào bị đặt lại, biên bản không đổi
  const e = b.call('saveAccept', { id: x.id, loai: 'TN', ngayNT: '2026-10-05', tenTB: x.tenTB, sau: sau('DAT'), mnkBD: [{ mnkID: id1, gio: 3000 }, { mnkID: id2, gio: 3000 }] }, b.kt);
  err(e, 'GIO_GIAM');
  assert.match(e.message, /^Máy nén khí số 2: /);
  assert.deepEqual([mn(b.kt)[id1], mn(b.kt)[id2]], [0, 0]);
  assert.equal(ok(b.call('data', {}, b.kt)).nghiemThu.find((y) => y.id === x.id).ketLuan, '', 'biên bản không lưu khi giờ sai');
  // Đúng: hai máy về 0 tính từ số giờ đồng hồ, sổ giờ chạy ghi lần bảo dưỡng theo biên bản
  const r = ok(b.call('saveAccept', { id: x.id, loai: 'TN', ngayNT: '2026-10-05', tenTB: x.tenTB, sau: sau('DAT'), mnkBD: [{ mnkID: id1, gio: 3005.5 }, { mnkID: id2, gio: 3120 }] }, b.kt));
  assert.deepEqual([mn(b.kt)[id1], mn(b.kt)[id2]], [3005.5, 3120], 'giờ bảo dưỡng tính lại từ đồng hồ lúc bảo dưỡng');
  assert.deepEqual(r.gioChay.map((g) => [g.mnkID, g.gio, g.nguon, g.ngay]), [[id1, 3005.5, 'BD', '2026-10-05'], [id2, 3120, 'BD', '2026-10-05']]);
  assert.match(r.gioChay[0].ghiChu, /biên bản BBNT2026\.10\.05\/1/);
  assert.deepEqual([r.nghiemThu.sau.chung['bd:' + id1], r.nghiemThu.sau.chung['bd:' + id2]], ['3005.5', '3120']);
  assert.ok(r.mayNen.length, 'trả danh sách máy nén khí mới');
  // Lưu lại biên bản (app gửi thiếu khoá bd:) — không đặt lại lần nữa, khoá vẫn giữ
  const r2 = ok(b.call('saveAccept', { id: x.id, loai: 'TN', ngayNT: '2026-10-05', tenTB: x.tenTB, sau: sau('DAT'), mnkBD: [{ mnkID: id1, gio: 3010 }] }, b.kt));
  assert.equal(r2.gioChay, undefined, 'máy đã đặt lại theo biên bản này thì không ghi lần nữa');
  assert.equal(r2.nghiemThu.sau.chung['bd:' + id1], '3005.5');
  assert.equal(ok(b.call('data', {}, b.kt)).gioChay.filter((g) => g.nguon === 'BD').length, 2);
  // Máy lạ
  err(b.call('saveAccept', { loai: 'TN', tenTB: 'TEST', sau: sau('DAT'), mnkBD: [{ mnkID: 'MNK999', gio: 10 }] }, b.kt), 'KHONG_CO_MAY_NEN');
});

test('biên bản (v2.80): tự dịch chữ tiếng Việt sang tiếng Trung khi lưu, dùng lại bản cũ; đề nghị bảo dưỡng nội bộ số DNBD, Đạt thì máy nén khí về 0', () => {
  const b = setupMNK(), id1 = b.id(1);
  b.ctx.__dichMau.push(['Kỹ thuật viên', '技术员'], ['Đã thay lọc dầu, vệ sinh két làm mát', '已更换机油滤芯，清洁冷却器'], ['Lọc tách dầu', '油气分离器'],
    ['Kiểm tra dây curoa', '检查皮带'], ['TEST Hệ thống máy nén khí', 'TEST空压机系统'], ['Hơi bẩn', '有点脏']);
  const sau = { chung: { chucVuB: 'Kỹ thuật viên', noiDung: '' }, vanBan: 'Đã thay lọc dầu, vệ sinh két làm mát',
    vatTu: [{ ten: 'Lọc tách dầu', qc: 'TEST-LT', dv: 'cái', sl: '1', ben: 'A' }, { ten: 'Lọc dầu · 机油滤芯', dv: 'cái', sl: '3', ben: 'A' }, { ten: 'M001', sl: '1' }, { ten: '空气滤芯', sl: '1' }],
    dsMuc: [['vs1', 'Vệ sinh quạt', '清洁风扇', 'vs'], ['vs2', 'Kiểm tra dây curoa', '', 'vs']], muc: { vs1: { dg: 'D', gc: 'Hơi bẩn' } } };
  const g0 = b.ctx.__dich.goi;
  const x = ok(b.call('saveAccept', { loai: 'TN', ngayNT: '2026-10-05', tenTB: 'TEST Hệ thống máy nén khí', sau }, b.kt)).nghiemThu;
  assert.deepEqual(x.sau.dich, { 'TEST Hệ thống máy nén khí': 'TEST空压机系统', 'Kỹ thuật viên': '技术员', 'Lọc tách dầu': '油气分离器', 'Kiểm tra dây curoa': '检查皮带',
    'Hơi bẩn': '有点脏', 'Đã thay lọc dầu, vệ sinh két làm mát': '已更换机油滤芯，清洁冷却器' }, 'chỉ dịch chữ tiếng Việt chưa có bản tiếng Trung; bỏ qua chữ hai thứ tiếng, mã, chữ Trung, mục đã có tiếng Trung');
  assert.equal(b.ctx.__dich.goi - g0, 6);
  // Lưu lại không đổi chữ: dùng bản cũ, không gọi dịch
  const g1 = b.ctx.__dich.goi;
  const x2 = ok(b.call('saveAccept', { id: x.id, loai: 'TN', ngayNT: '2026-10-05', tenTB: x.tenTB, sau }, b.kt)).nghiemThu;
  assert.equal(b.ctx.__dich.goi, g1, 'chữ không đổi thì không dịch lại');
  assert.deepEqual(x2.sau.dich, x.sau.dich);
  // Đề nghị bảo dưỡng nội bộ: số DNBD, giữ loại DN
  ok(b.call('compHour', { mnkID: id1, ngay: '2026-10-01', gio: 2950 }, b.kt));
  const dn = ok(b.call('saveAccept', { loai: 'DN', ngayNT: '2026-10-05', tenTB: 'TEST Máy nén khí số 1', sau: { chung: { dsMay: id1, lyDoLoai: 'DK' }, vatTu: [{ ten: 'Lọc dầu · 机油滤芯', sl: '3', ben: 'A' }, { ten: 'Lọc khí · 空气滤芯', sl: '1', ben: 'B' }] } }, b.kt)).nghiemThu;
  assert.deepEqual([dn.loai, dn.soBB, dn.sau.vatTu.map((r) => r.ben)], ['DN', 'DNBD2026.10.05/2', ['A', 'B']], 'đề nghị nội bộ: số DNBD, nguồn vật tư kho / mua');
  // Làm xong: Đã hoàn thành → giờ bảo dưỡng về 0
  const r = ok(b.call('saveAccept', { id: dn.id, loai: 'DN', ngayNT: '2026-10-05', tenTB: dn.tenTB, sau: { chung: { dsMay: id1 }, ketLuan: 'DAT' }, mnkBD: [{ mnkID: id1, gio: 2990 }] }, b.kt));
  assert.equal(r.mayNen.find((m) => m.id === id1).gioBD, 2990, 'đề nghị nội bộ đã hoàn thành: giờ bảo dưỡng về 0');
  assert.match(r.gioChay[0].ghiChu, /DNBD2026\.10\.05\/2/);
});

test('kế hoạch sản xuất theo ca (v2.84): chỉ người xem được sản phẩm mới nhập / xác nhận; nhập lại giữ xác nhận; chỉ một ca đang chạy; người khác chỉ biết chuyền chạy / dừng', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-12-02T13:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const sp1 = ok(b.call('saveProduct', { ma: 'TEST-SP-A', chuyen: 'VKY01' }, ql)).sanPham;
  const sp2 = ok(b.call('saveProduct', { ma: 'TEST-SP-B', chuyen: 'VKY01,VKY02' }, ql)).sanPham;
  const ca = [
    { ngay: '2026-12-04', dem: true, nhan: 'CA ĐÊM 夜班', theo: { VKY01: [{ ma: 'T001', ten: 'TEST-SP-A', sl: 1.25 }], vky02: [{ ma: 'T002', ten: 'TEST-SP-B', sl: '' }], VKYC4: [{ ma: 'T003', ten: 'TEST-X' }], 'Tổng': [{ ma: 'x' }] } },
    { ngay: '2026-12-05', dem: false, nhan: 'CA NGÀY 白班', theo: { VKY01: [{ ma: 'T001', ten: 'TEST-SP-A' }, { ma: 'T002', ten: 'TEST-SP-B', vang: true }] } }
  ];
  err(b.call('khImport', { ca, tep: 'TEST-ke-hoach.xlsx' }, kt), 'KHONG_QUYEN');
  err(b.call('khImport', { ca: [], tep: 'x' }, ql), 'THIEU');
  err(b.call('khImport', { ca: [{ ngay: '03/12', theo: {} }] }, ql), 'THIEU');
  let r = ok(b.call('khImport', { ca, tep: 'TEST-ke-hoach.xlsx', ghiChu: { VKY01: 'TEST ghi chú' } }, ql));
  assert.deepEqual(r.khBao, [{ id: '2026-12-04|dem', moi: true }, { id: '2026-12-05|ngay', moi: true }]);
  const ids = r.keHoach.map((x) => x.id);
  assert.ok(ids.indexOf('2026-12-04|dem') >= 0 && ids.indexOf('2026-12-04|dem') < ids.indexOf('2026-12-05|ngay'), 'xếp theo ngày, ca ngày trước ca đêm');
  const kh = (x, id) => x.keHoach.find((o) => o.id === id), dem = kh(r, '2026-12-04|dem');
  assert.deepEqual(Object.keys(dem.theo), ['VKY01', 'VKY02', 'VKYC4'], 'mã chuyền viết hoa; bỏ dòng không phải mã chuyền');
  assert.deepEqual(dem.theo.VKY01[0], { ma: 'T001', ten: 'TEST-SP-A', sl: 1.3, vang: false });
  assert.equal(kh(r, '2026-12-05|ngay').theo.VKY01[1].vang, true, 'giữ ô tô vàng');
  assert.equal(dem.ghiChu.VKY01, 'TEST ghi chú');
  // Người không xem được sản phẩm: chỉ biết chuyền nào có kế hoạch
  const dk = ok(b.call('data', {}, kt));
  assert.deepEqual(kh(dk, '2026-12-04|dem').theo, { VKY01: [{}], VKY02: [{}], VKYC4: [{}] }, 'không lộ mã / tên sản phẩm');
  assert.deepEqual(dk.khMa, {});
  // Xác nhận ca đêm: đổi sản phẩm đang chạy của chuyền theo kế hoạch
  err(b.call('khConfirm', { id: '2026-12-04|dem' }, kt), 'KHONG_QUYEN');
  err(b.call('khConfirm', { id: '2026-12-09|dem' }, ql), 'KHONG_CO');
  r = ok(b.call('khConfirm', { id: '2026-12-04|dem', nhan: 'Ca đêm 02/12', doi: [{ m: 'VKY01', spId: sp1.id }, { m: 'VKY02', spId: sp2.id }, { m: 'VKY99', spId: sp1.id }, { m: 'VKY03', spId: 'SP-KHONG-CO' }],
    ds: [{ m: 'VKY01', ten: 'TEST-SP-A' }, { m: 'VKY02', ten: 'TEST-SP-B' }] }, ql));
  assert.deepEqual(r.dsChuyen.map((c) => [c.ma, c.spDang]), [['VKY01', sp1.id], ['VKY02', sp2.id]], 'chỉ đổi chuyền có thật với sản phẩm có thật');
  assert.equal(r.keHoach.filter((x) => x.dangChay).map((x) => x.id).join(), '2026-12-04|dem');
  assert.deepEqual(kh(r, '2026-12-04|dem').xacNhan.ds, [{ m: 'VKY01', ten: 'TEST-SP-A' }, { m: 'VKY02', ten: 'TEST-SP-B' }]);
  assert.match(kh(r, '2026-12-04|dem').xacNhan.luc, /^2026-12-02 20:00/);
  // Xác nhận ca sau: chỉ một ca đang chạy; chuyền đã chạy đúng sản phẩm thì không đổi lại
  r = ok(b.call('khConfirm', { id: '2026-12-05|ngay', doi: [{ m: 'VKY01', spId: sp1.id }] }, ql));
  assert.deepEqual(r.keHoach.filter((x) => x.dangChay).map((x) => x.id), ['2026-12-05|ngay'], 'chỉ một ca đang chạy');
  assert.equal(r.dsChuyen.length, 0, 'đã chạy đúng sản phẩm thì không ghi lại');
  // Nhập lại file: báo cập nhật, giữ trạng thái đã xác nhận và ca đang chạy
  r = ok(b.call('khImport', { ca: [ca[1]], tep: 'TEST-ke-hoach-2.xlsx' }, ql));
  assert.deepEqual(r.khBao, [{ id: '2026-12-05|ngay', moi: false }]);
  const ngay = r.keHoach.find((x) => x.id === '2026-12-05|ngay');
  assert.ok(ngay.xacNhan && ngay.dangChay, 'giữ xác nhận + ca đang chạy');
  assert.equal(ngay.tep, 'TEST-ke-hoach-2.xlsx');
  assert.ok(kh(r, '2026-12-04|dem').xacNhan, 'ca đêm từ file trước vẫn giữ');
  // Mã trên biểu → tên sản phẩm (dùng chung mọi máy)
  err(b.call('khMap', { ma: 'T009', sanPham: 'TEST-SP-B' }, kt), 'KHONG_QUYEN');
  assert.deepEqual(ok(b.call('khMap', { ma: 'T009', sanPham: 'TEST-SP-B' }, ql)).khMa, { T009: 'TEST-SP-B' });
  ok(b.call('khMap', { ma: 'T009', sanPham: 'TEST-SP-A' }, ql));
  assert.deepEqual(ok(b.call('data', {}, ql)).khMa, { T009: 'TEST-SP-A' }, 'chọn lại thì ghi đè');
  // Giữ 7 ngày gần nhất
  b.ctx.__clock.off = Date.parse('2026-12-12T03:00:00Z') - Date.now();
  assert.deepEqual(ok(b.call('data', {}, ql)).keHoach.map((x) => x.id), ['2026-12-05|ngay'], 'ca cũ hơn 7 ngày không gửi về');
});

test('giờ bắt đầu ca (v2.84): mặc định 07:30 / 19:30, Quản lý sửa được, ca ngày phải trước ca đêm', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-12-02T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const d = ok(b.call('data', {}, kt)).caiDat;
  assert.deepEqual([d.caNgayTu, d.caDemTu], ['07:30', '19:30']);
  err(b.call('khGioCa', { caNgayTu: '08:00', caDemTu: '20:00' }, kt), 'KHONG_QUYEN');
  err(b.call('khGioCa', { caNgayTu: '20:00', caDemTu: '08:00' }, ql), 'GIO_SAI');
  err(b.call('khGioCa', { caNgayTu: '25:00', caDemTu: '20:00' }, ql), 'GIO_SAI');
  assert.deepEqual(ok(b.call('khGioCa', { caNgayTu: '8:00', caDemTu: '20:00' }, ql)).caiDat, { caNgayTu: '08:00', caDemTu: '20:00', caTuDongTat: false });
  assert.equal(ok(b.call('data', {}, kt)).caiDat.caNgayTu, '08:00');
});

// ===== v2.88: ca tự đổi theo giờ =====
test('tự đổi ca (v2.88): đến giờ bắt đầu ca thì ca có kế hoạch thành ca đang chạy, sản phẩm chuyền theo đầu ca; chuyền không khớp để chọn tay; ca xác nhận sớm không bị đổi ngược; tắt được', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-12-20T05:00:00Z' });   // 12:00 ngày 20/12
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const sp1 = ok(b.call('saveProduct', { ma: 'TEST-TD-A100', chuyen: 'VKY01' }, ql)).sanPham;
  const sp2 = ok(b.call('saveProduct', { ma: 'TEST-TD-B200', chuyen: 'VKY02' }, ql)).sanPham;
  ok(b.call('khMap', { ma: 'TD9', sanPham: 'TEST-TD-B200' }, ql));
  const lich = () => b.ctx.ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'tuDongDoiCaLich');
  const kh = (id) => ok(b.call('data', {}, ql)).keHoach.find((x) => x.id === id);
  const sp = () => Object.fromEntries(ok(b.call('data', {}, ql)).chuyen.map((c) => [c.ma, c.spDang]));
  const truoc = sp();
  ok(b.call('khImport', { tep: 'TEST-tu-doi.xlsx', ca: [
    { ngay: '2026-12-20', dem: true, nhan: 'CA ĐÊM', theo: {
      VKY01: [{ ma: 'TD1', ten: 'td-a100 ', sl: 10 }, { ma: 'TD2', ten: 'TEST-TD-B200', vang: true }],   // mã tô vàng là đổi trong ca
      VKY02: [{ ma: 'TD9', ten: 'TEST tên khác' }],                                                    // mã đã chọn tay trước đây
      VKY03: [{ ma: 'TD5', ten: 'TEST-KHONG-CO' }] } },                                                // không khớp được
    { ngay: '2026-12-21', dem: false, nhan: 'CA NGÀY', theo: { VKY01: [{ ma: 'TD2', ten: 'TEST-TD-B200' }] } },
    { ngay: '2026-12-21', dem: true, nhan: 'CA ĐÊM', theo: { VKY02: [{ ma: 'TD1', ten: 'TEST-TD-A100' }] } }
  ] }, ql));
  assert.deepEqual([lich().length, lich()[0].min], [1, 5], 'nhập kế hoạch thì đặt lịch 5 phút một lần (một lịch)');
  // Chưa tới giờ ca đêm: không đổi
  b.setNow('2026-12-20T12:29:00Z');
  assert.equal(kh('2026-12-20|dem').dangChay, false, '19:29 chưa đổi');
  // 19:31: lần tải dữ liệu đầu tiên (ai cũng được) đổi ca
  b.setNow('2026-12-20T12:31:00Z');
  const dk = ok(b.call('data', {}, kt)).keHoach.find((x) => x.id === '2026-12-20|dem');
  assert.deepEqual([dk.dangChay, dk.xacNhan.tuDong, dk.xacNhan.ds, dk.xacNhan.thieu], [true, 1, [], ['VKY03']], 'người không xem được sản phẩm: biết ca đã tự đổi, không lộ tên');
  const x = kh('2026-12-20|dem');
  assert.deepEqual(ok(b.call('data', {}, ql)).keHoach.filter((o) => o.dangChay).map((o) => o.id), ['2026-12-20|dem'], 'chỉ một ca đang chạy');
  assert.equal(x.xacNhan.nguoi, 'Tự động · 自动');
  assert.match(x.xacNhan.luc, /^2026-12-20 19:31/);
  assert.deepEqual(x.xacNhan.ds, [{ m: 'VKY01', ten: 'TEST-TD-A100' }, { m: 'VKY02', ten: 'TEST-TD-B200' }, { m: 'VKY03', ten: 'TEST-KHONG-CO' }]);
  let now = sp();
  assert.deepEqual([now.VKY01, now.VKY02, now.VKY03, now.VKY04], [sp1.id, sp2.id, truoc.VKY03, truoc.VKY04], 'đầu ca theo kế hoạch; chuyền không khớp / dừng giữ nguyên');
  assert.match(ok(b.call('data', {}, ql)).chuyen.find((c) => c.ma === 'VKY01').spTu, /^2026-12-20 19:31.*Tự động/);
  // Trong ca: Quản lý chọn tay chuyền chưa khớp → không bị đổi lại
  ok(b.call('khConfirm', { id: '2026-12-20|dem', doi: [{ m: 'VKY03', spId: sp2.id }], ds: [{ m: 'VKY03', ten: 'TEST-TD-B200' }] }, ql));
  b.ctx.CacheService.getScriptCache().__clear();
  b.setNow('2026-12-20T13:00:00Z');
  assert.equal(kh('2026-12-20|dem').xacNhan.tuDong, undefined, 'xác nhận tay thay cho tự đổi');
  assert.equal(sp().VKY03, sp2.id);
  // Xác nhận sớm ca ngày mai lúc 07:00 → lịch chạy lúc 07:10 (giờ vẫn là ca đêm) không đổi ngược lại
  b.setNow('2026-12-21T00:00:00Z');
  ok(b.call('khConfirm', { id: '2026-12-21|ngay', doi: [{ m: 'VKY01', spId: sp2.id }], ds: [] }, ql));
  b.setNow('2026-12-21T00:10:00Z');
  b.ctx.tuDongDoiCaLich();
  assert.equal(kh('2026-12-21|ngay').dangChay, true, 'ca xác nhận sớm vẫn chạy');
  b.setNow('2026-12-21T00:40:00Z');
  b.ctx.tuDongDoiCaLich();
  assert.equal(kh('2026-12-21|ngay').xacNhan.tuDong, undefined, 'đã chạy thì không tự đổi lại');
  // Tắt tự đổi: ca chỉ đổi khi bấm xác nhận; bỏ lịch
  const gio = ok(b.call('khGioCa', { caNgayTu: '07:30', caDemTu: '20:00', tuDong: false }, ql)).caiDat;
  assert.deepEqual(gio, { caNgayTu: '07:30', caDemTu: '20:00', caTuDongTat: true });
  assert.equal(lich().length, 0, 'tắt thì bỏ lịch');
  assert.equal(ok(b.call('data', {}, kt)).caiDat.caTuDongTat, true);
  b.setNow('2026-12-21T13:05:00Z');
  b.ctx.tuDongDoiCaLich();
  assert.equal(kh('2026-12-21|dem').dangChay, false, 'tắt thì không tự đổi');
  // Bật lại, giờ ca đêm 20:00: 19:35 chưa đổi, 20:01 lịch chạy (không ai mở app) thì đổi
  ok(b.call('khGioCa', { caNgayTu: '07:30', caDemTu: '20:00', tuDong: true }, ql));
  assert.equal(lich().length, 1, 'bật lại thì đặt lịch');
  b.setNow('2026-12-21T12:35:00Z');
  b.ctx.tuDongDoiCaLich();
  assert.equal(kh('2026-12-21|dem').dangChay, false, 'theo giờ ca đã sửa');
  b.setNow('2026-12-21T13:01:00Z');
  b.ctx.tuDongDoiCaLich();
  assert.equal(kh('2026-12-21|dem').dangChay, true);
  assert.equal(sp().VKY02, sp1.id, 'trùng tên ở danh mục hơn gần đúng trong chuyền');
  assert.equal(ok(b.call('khGioCa', { caNgayTu: '07:30', caDemTu: '19:30' }, ql)).caiDat.caTuDongTat, false, 'không gửi tuDong thì giữ như cũ');
});

// ===== v2.109: QUY TẮC Ô VÀNG — ô mã tô vàng là sản phẩm ĐƯỢC ĐỔI SANG (Kai 21/12/2026, hay bị nhầm) =====
test('ô vàng (v2.109): ô vàng là sản phẩm đổi sang; ghi lại cặp cũ + vàng ở ca sau là cùng một lần đổi, không đổi ngược; tự đổi ca không đưa chuyền đã chạy mã vàng về mã cũ', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-12-19T05:00:00Z' });
  const doi = (ds) => Array.from(b.ctx.khDoiMaS(ds), (d) => `${d.m}:${d.tu || '-'}>${d.den}@${d.i}`);
  const A = { ma: 'A1', ten: 'TEST-CU' }, B = { ma: 'B2', ten: 'TEST-MOI', vang: true }, Bt = { ma: 'B2', ten: 'TEST-MOI' };
  // Như VKY01 19–21/12: mỗi ngày biểu ghi "mã cũ + mã vàng" → một lần đổi cũ → mới, ở ca gần nhất còn ghi
  assert.deepEqual(doi([{ theo: { VKY01: [A, B] } }, { theo: { VKY01: [A, B] } }, { theo: { VKY01: [A, B] } }]), ['VKY01:A1>B2@2'],
    'không có lần đổi ngược B2 → A1 lúc chuyển ca');
  // Ca sau ghi lại mã cũ rồi một mã vàng KHÁC (kế hoạch đổi đích, như VKY03 14/12): vẫn một lần đổi, từ mã cũ sang đích mới
  assert.deepEqual(doi([{ theo: { VKY03: [A, B] } }, { theo: { VKY03: [A, { ma: 'E5', ten: 'TEST-E', vang: true }] } }]), ['VKY03:A1>E5@1']);
  // Ca sau chỉ còn mã vàng (đã đổi xong): không thêm lần đổi
  assert.deepEqual(doi([{ theo: { VKY01: [A, B] } }, { theo: { VKY01: [Bt] } }]), ['VKY01:A1>B2@0']);
  // Như VKY12/VKY16 16–17/12: ca sau chỉ ghi mã cũ (chưa đổi), ngày sau ghi lại cặp cũ + vàng → một lần đổi ở ngày sau, không đổi ngược
  assert.deepEqual(doi([{ theo: { VKY12: [A, B] } }, { theo: { VKY12: [A] } }, { theo: { VKY12: [A, B] } }, { theo: { VKY12: [Bt] } }]), ['VKY12:A1>B2@2']);
  // Ca sau chỉ ghi mã cũ và không ghi lại nữa: lần đổi bị hoãn, không có lần đổi nào
  assert.deepEqual(doi([{ theo: { VKY01: [A, B] } }, { theo: { VKY01: [A] } }]), []);
  // Đổi về thật thì biểu ghi mã mới đang chạy rồi mới ghi mã cũ
  assert.deepEqual(doi([{ theo: { VKY01: [A, B] } }, { theo: { VKY01: [Bt] } }, { theo: { VKY01: [A] } }]), ['VKY01:A1>B2@0', 'VKY01:B2>A1@2']);
  // Mã vàng đứng đầu (không có mã trước): vẫn là một lần đổi sang mã đó; mã khác ở ca sau (không vàng) là đổi lúc chuyển ca
  assert.deepEqual(doi([{ theo: { VKY12: [{ ma: 'C3', ten: 'TEST-C', vang: true }] } }]), ['VKY12:->C3@0']);
  assert.deepEqual(doi([{ theo: { VKY23: [A] } }, { theo: { VKY23: [{ ma: 'D4', ten: 'TEST-D' }] } }]), ['VKY23:A1>D4@1']);
  // Tự đổi ca: chuyền đã chạy sản phẩm của ô vàng thì giữ; chuyền còn chạy mã cũ thì đầu ca là mã cũ (không vàng)
  const ql = b.login('NV002', '222222');
  const cu = ok(b.call('saveProduct', { ma: 'TEST-CU', chuyen: 'VKY01, VKY02' }, ql)).sanPham;
  const moi = ok(b.call('saveProduct', { ma: 'TEST-MOI', chuyen: 'VKY01, VKY02' }, ql)).sanPham;
  ok(b.call('khImport', { tep: 'TEST-o-vang.xlsx', ca: [
    { ngay: '2026-12-19', dem: false, nhan: 'CA NGÀY', theo: { VKY01: [A, B], VKY02: [A, B] } },
    { ngay: '2026-12-19', dem: true, nhan: 'CA ĐÊM', theo: { VKY01: [A, B], VKY02: [A, B] } },
    { ngay: '2026-12-20', dem: false, nhan: 'CA NGÀY', theo: { VKY01: [A], VKY02: [A] } }] }, ql));
  ok(b.call('khConfirm', { id: '2026-12-19|ngay', doi: [{ m: 'VKY01', spId: moi.id }, { m: 'VKY02', spId: cu.id }], ds: [] }, ql));   // VKY01 đã đổi xong sang mã vàng
  b.ctx.CacheService.getScriptCache().__clear();
  b.setNow('2026-12-19T12:31:00Z');
  const d = ok(b.call('data', {}, ql));
  assert.equal(d.keHoach.find((x) => x.id === '2026-12-19|dem').dangChay, true, 'ca đêm đã tự đổi');
  const sp = Object.fromEntries(d.chuyen.map((c) => [c.ma, c.spDang]));
  assert.equal(sp.VKY01, moi.id, 'VKY01 đã chạy mã vàng: không quay về mã cũ');
  assert.equal(sp.VKY02, cu.id, 'VKY02 chưa đổi: đầu ca là mã cũ');
  // Ca sau chỉ ghi lại mã cũ (không ô vàng): chuyền đã chạy mã vàng của ca trước vẫn giữ mã vàng
  b.ctx.CacheService.getScriptCache().__clear();
  b.setNow('2026-12-20T00:31:00Z');
  const d2 = ok(b.call('data', {}, ql));
  assert.equal(d2.keHoach.find((x) => x.id === '2026-12-20|ngay').dangChay, true, 'ca ngày 20 đã tự đổi');
  const sp2 = Object.fromEntries(d2.chuyen.map((c) => [c.ma, c.spDang]));
  assert.deepEqual([sp2.VKY01, sp2.VKY02], [moi.id, cu.id], 'không quay về mã cũ; chuyền chưa đổi giữ mã cũ');
});

// ===== v2.85: phân quyền mục Sản xuất =====
test('phân quyền sản xuất (v2.85): Xem sản xuất / Điều hành sản xuất theo vai trò và đặt riêng từng tài khoản', () => {
  const b = loadBackend({ seed: 'demo' });
  const ad = b.login('NV001', '111111'), ql = b.login('NV002', '222222');
  let kt = b.login('NV003', '333333');
  const ca = [{ ngay: '2026-10-21', dem: false, nhan: 'CA NGÀY', theo: { VKY01: [{ ma: 'T001', ten: 'TEST-A100' }] } }];
  const gio = { caNgayTu: '07:30', caDemTu: '19:30' };
  // Mặc định: Quản trị, Quản lý điều hành; Kỹ thuật chỉ xem
  for (const tk of [ad, ql]) { const q = ok(b.call('data', {}, tk)).quyen; assert.deepEqual([q.xemkh, q.dieukh], [true, true]); }
  let d = ok(b.call('data', {}, kt));
  assert.deepEqual([d.quyen.xemkh, d.quyen.dieukh], [true, false]);
  assert.ok(d.keHoach.length > 0, 'Kỹ thuật thấy chuyền chạy / dừng');
  for (const a of ['khImport', 'khConfirm', 'khMap']) err(b.call(a, { ca, id: d.keHoach[0].id, ma: 'T001', sanPham: 'TEST-A100' }, kt), 'KHONG_QUYEN');
  err(b.call('khGioCa', gio, kt), 'KHONG_QUYEN');
  ok(b.call('khGioCa', gio, ql));
  const users = ok(b.call('users', {}, ad)).users, u = (m) => users.find((x) => x.maNV === m);
  const dat = (m, vai, quyen) => ok(b.call('saveUser', { id: u(m).id, ten: u(m).ten, vaiTro: vai, maNV: m, quyen }, ad));
  // Tắt Xem sản xuất của một kỹ thuật: không nhận kế hoạch
  dat('NV003', 'kythuat', { xemkh: false });
  kt = b.login('NV003', '333333');
  d = ok(b.call('data', {}, kt));
  assert.equal(d.quyen.xemkh, false); assert.deepEqual(d.keHoach, []);
  // Mở Điều hành sản xuất cho kỹ thuật: giờ ca được; nhập kế hoạch còn cần Xem sản phẩm (biểu có tên sản phẩm)
  dat('NV003', 'kythuat', { dieukh: true });
  kt = b.login('NV003', '333333');
  ok(b.call('khGioCa', gio, kt));
  err(b.call('khImport', { ca }, kt), 'KHONG_QUYEN');
  dat('NV003', 'kythuat', { dieukh: true, xemsp: true });
  kt = b.login('NV003', '333333');
  assert.deepEqual(ok(b.call('khImport', { ca, tep: 'TEST.xlsx' }, kt)).khBao.map((x) => x.id), ['2026-10-21|ngay']);
  ok(b.call('khConfirm', { id: '2026-10-21|ngay', ds: [] }, kt));
  // Tắt Điều hành sản xuất của một quản lý: vẫn xem được, không nhập / sửa giờ ca được
  dat('NV002', 'quanly', { dieukh: false });
  const ql2 = b.login('NV002', '222222');
  err(b.call('khImport', { ca }, ql2), 'KHONG_QUYEN');
  err(b.call('khGioCa', gio, ql2), 'KHONG_QUYEN');
  assert.ok(ok(b.call('data', {}, ql2)).keHoach.length > 0, 'vẫn xem được');
});

// ===== v2.86: sản xuất nối với các phần khác =====
test('lịch sử ca (v2.86): xem lại ca cũ theo khoảng ngày, mới trước; chuyền đổi mã; tên sản phẩm chỉ cho người xem được sản phẩm; tối đa 400 ngày', () => {
  const b = loadBackend({ seed: 'demo' });
  const ad = b.login('NV001', '111111'), ql = b.login('NV002', '222222');
  let kt = b.login('NV003', '333333');
  ok(b.call('khImport', { tep: 'TEST.xlsx', ca: [
    { ngay: '2026-10-10', dem: false, theo: { VKY01: [{ ma: 'T1', ten: 'TEST-DOI-A', sl: 1.5 }], VKY02: [{ ma: 'T2', ten: 'TEST-DOI-B', sl: 2 }] } },
    { ngay: '2026-10-10', dem: true, theo: { VKY01: [{ ma: 'T3', ten: 'TEST-DOI-C', sl: 1 }], VKY02: [{ ma: 'T2', ten: 'TEST-DOI-B' }] } }
  ] }, ql));
  let ls = ok(b.call('shiftHistory', { tu: '2026-10-10', den: '2026-10-10' }, ql)).lichSuCa;
  assert.deepEqual(ls.map((x) => x.id), ['2026-10-10|dem', '2026-10-10|ngay'], 'ca mới trước');
  assert.deepEqual([ls[0].chay, ls[0].doi, ls[0].sl], [['VKY01', 'VKY02'], ['VKY01'], 1], 'chỉ chuyền đổi sản phẩm so với ca trước');
  assert.equal(ls[1].sl, 3.5);
  assert.deepEqual(ls[0].sp.VKY01, ['TEST-DOI-C']);
  // Kỹ thuật (không xem sản phẩm): chỉ số chuyền, sản lượng — không có tên sản phẩm
  const lk = ok(b.call('shiftHistory', { tu: '2026-10-10', den: '2026-10-10' }, kt)).lichSuCa;
  assert.equal(lk.length, 2);
  assert.ok(lk.every((x) => x.sp === undefined), 'không lộ sản phẩm');
  assert.doesNotMatch(JSON.stringify(lk), /TEST-DOI/);
  // Mặc định 30 ngày gần nhất: có cả ca mẫu cũ của demo
  ls = ok(b.call('shiftHistory', {}, ql)).lichSuCa;
  assert.ok(ls.length > 20 && ls[0].ngay >= ls[ls.length - 1].ngay);
  assert.ok(ls.every((x) => x.ngay >= '2026-09-20' && x.ngay <= '2026-10-20'));
  // Ca rất cũ (dòng thêm sau cùng bảng): hỏi ngược ngày vẫn ra; quá 400 ngày thì cắt
  ok(b.call('khImport', { tep: 'TEST-cu.xlsx', ca: [{ ngay: '2025-06-01', dem: false, theo: { VKY01: [{ ma: 'T1', ten: 'TEST-DOI-A' }] } }] }, ql));
  assert.deepEqual(ok(b.call('shiftHistory', { tu: '2025-06-02', den: '2025-05-31' }, ql)).lichSuCa.map((x) => x.id), ['2025-06-01|ngay']);
  assert.ok(!ok(b.call('shiftHistory', { tu: '2024-01-01', den: '2026-10-20' }, ql)).lichSuCa.some((x) => x.ngay < '2025-09-15'), 'tối đa 400 ngày');
  // Tải dữ liệu vẫn chỉ gửi 7 ngày gần nhất dù ca cũ nằm cuối bảng và bảng dài
  const H = b.ctx.BANG.KeHoachCa, rows = [];
  for (let k = 0; k < 150; k++) {
    const ngay = b.ctx.congNgay('2025-01-01', k), r = H.map(() => '');
    r[H.indexOf('ID')] = ngay + '|ngay'; r[H.indexOf('Ngay')] = ngay; r[H.indexOf('Dem')] = 0;
    r[H.indexOf('Theo')] = '{"VKY01":[{"ma":"T1","ten":"TEST-CU"}]}'; r[H.indexOf('DangChay')] = 0;
    rows.push(r);
  }
  b.ctx.themNhieu('KeHoachCa', rows);
  const kh = ok(b.call('data', {}, ql)).keHoach;
  assert.ok(kh.some((x) => x.id === '2026-10-20|ngay') && kh.every((x) => x.ngay >= '2026-10-13'), 'đúng 7 ngày gần nhất');
  assert.ok(kh.some((x) => x.dangChay), 'vẫn biết ca đang chạy');
  assert.deepEqual(ok(b.call('shiftHistory', { tu: '2025-02-01', den: '2025-02-01' }, kt)).lichSuCa.map((x) => x.chay), [['VKY01']]);
  // Tắt Xem sản xuất thì không xem lịch sử ca
  const u = ok(b.call('users', {}, ad)).users.find((x) => x.maNV === 'NV003');
  ok(b.call('saveUser', { id: u.id, ten: u.ten, vaiTro: 'kythuat', maNV: 'NV003', quyen: { xemkh: false } }, ad));
  kt = b.login('NV003', '333333');
  err(b.call('shiftHistory', {}, kt), 'KHONG_QUYEN');
});

test('việc đổi mã (v2.86): giao một lần cho mỗi lần đổi; bấm Đã đổi xong thì việc tự đóng, ghi giờ xong và số phút', () => {
  const b = loadBackend({ seed: 'demo' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  const d = ok(b.call('data', {}, ql)), tho = d.nhanVien.find((n) => n.maNV === 'NV003');
  const nguon = 'DM|2026-10-20|dem|VKY01|k3x9';
  const v = ok(b.call('saveTask', { tieuDe: 'Đổi mã chuyền VKY01', loai: 'DM', ma: 'VKY01', nguon, uidLam: tho.id }, ql, 'op-dm-1')).congViec;
  assert.deepEqual([v.loai, v.nguon, v.trangThai, v.canKiemTra], ['DM', nguon, 'DA_GIAO', false]);
  // Giao lại (máy khác, bấm hai lần): trả việc đã có, không tạo việc mới
  const v2 = ok(b.call('saveTask', { tieuDe: 'Đổi mã chuyền VKY01', loai: 'DM', ma: 'VKY01', nguon }, ql, 'op-dm-2'));
  assert.deepEqual([v2.dup, v2.congViec.id], [true, v.id]);
  // Nguồn không đúng mẫu thì không ghi (không chặn việc)
  for (const n of ['DM|<b>x</b>', 'BD|M001', 'DM']) {
    const x = ok(b.call('saveTask', { tieuDe: 'Việc thử', loai: 'KHAC', nguon: n }, ql)).congViec;
    assert.ok(!x.nguon, n);
  }
  // Kỹ thuật không đổi sản phẩm đang chạy được (cần Xem sản phẩm)
  const sp = d.sanPham[0];
  err(b.call('setLineProduct', { ma: 'VKY01', spId: sp.id, dm: nguon }, kt), 'KHONG_QUYEN');
  b.setNow('2026-10-20T03:25:00Z');
  const r = ok(b.call('setLineProduct', { ma: 'VKY01', spId: sp.id, dm: nguon }, ql));
  assert.equal(r.dsCongViec.length, 1);
  const x = r.dsCongViec[0];
  assert.deepEqual([x.id, x.trangThai], [v.id, 'DONG']);
  assert.match(x.ketQua, /^Đã đổi xong chuyền VKY01 lúc 10:25 — .+ · mất 25 phút$/);
  assert.match(x.ketQuaDich, /用时25分钟/);
  assert.doesNotMatch(x.ketQua + x.tieuDe, new RegExp(sp.ma.replace(/[^\w-]/g, '.')), 'không ghi tên sản phẩm vào việc');
  assert.equal(ok(b.call('data', {}, kt)).congViec.find((c) => c.id === v.id).trangThai, 'DONG');
  // Bấm lại: không còn việc mở để đóng; đổi chuyền khác không đụng việc này
  assert.deepEqual(ok(b.call('setLineProduct', { ma: 'VKY01', spId: sp.id, dm: nguon }, ql)).dsCongViec, []);
  assert.deepEqual(ok(b.call('setLineProduct', { ma: 'VKY02', spId: sp.id }, ql)).dsCongViec, []);
});

test('tin nhắc hằng ngày (v2.86): có phần Sản xuất hôm nay chỉ bằng số đếm — không có mã, tên sản phẩm; tắt được', () => {
  const b = loadBackend({ seed: 'demo' });
  const ad = b.login('NV001', '111111');
  ok(b.call('notifySave', { tgToken: '123:abc', tgChat: '-100123', tgBat: true }, ad));
  const tin = () => {
    b.ctx.__net.log.length = 0;
    b.ctx.nhacHangNgay();
    return b.ctx.__net.log.filter((l) => /sendMessage/.test(l.url)).map((l) => String(l.opt.payload)).join('\n');
  };
  let t = tin();
  assert.match(t, /Sản xuất hôm nay/);
  assert.match(t, /Ca ngày · 白班: \d+\/\d+ chuyền chạy/);
  assert.match(t, /máy nén khí/);
  assert.doesNotMatch(t, /TEST-|TM\d{3}/, 'tin vào nhóm chat không có sản phẩm');
  const sx = JSON.parse(JSON.stringify(b.ctx.tomTatSX('2026-10-20')));
  assert.deepEqual(sx.ca.map((x) => x.co), [true, true]);
  assert.ok(sx.ca[0].chay > 0 && sx.ca[0].chay <= sx.ca[0].tong);
  assert.doesNotMatch(JSON.stringify(sx), /TEST-|TM\d{3}/);
  ok(b.call('notifySave', { baoSX: false }, ad));
  assert.equal(ok(b.call('notifyGet', {}, ad)).baoSX, false);
  t = tin();
  assert.doesNotMatch(t, /Sản xuất hôm nay/, 'tắt phần Sản xuất');
});

test('ảnh nền trang chủ máy tính (v2.90): chỉ Quản trị đổi, lưu riêng tư trong folder ảnh, ai đăng nhập cũng xem được; đổi / bỏ thì ảnh cũ vào thùng rác', () => {
  const b = setup();
  const jpg = 'data:image/jpeg;base64,' + Buffer.alloc(400, 9).toString('base64');
  assert.equal(ok(b.call('data', {}, b.ql)).banner, '', 'chưa có ảnh nền');
  err(b.call('saveBanner', { data: jpg }, b.kt), 'KHONG_QUYEN');
  err(b.call('saveBanner', { data: jpg }, b.ql), 'KHONG_QUYEN');
  err(b.call('saveBanner', { data: 'data:image/jpeg;base64,AAAA' }, b.ad), 'ANH_LOI');
  const id1 = ok(b.call('saveBanner', { data: jpg }, b.ad)).banner;
  assert.ok(id1);
  assert.equal(ok(b.call('data', {}, b.kt)).banner, id1, 'mọi tài khoản đều nhận id ảnh nền');
  assert.equal(b.ctx.DriveApp.__files[id1].shared, false, 'ảnh không chia sẻ công khai');
  assert.ok(ok(b.call('photo', { id: id1 }, b.kt)).data.startsWith('data:image/jpeg;base64,'), 'đọc ảnh qua máy chủ');
  const id2 = ok(b.call('saveBanner', { data: jpg }, b.ad)).banner;
  assert.notEqual(id2, id1);
  assert.equal(b.ctx.DriveApp.__files[id1].trashed, true, 'đổi ảnh: ảnh cũ vào thùng rác');
  assert.equal(ok(b.call('saveBanner', { xoa: 1 }, b.ad)).banner, '');
  assert.equal(b.ctx.DriveApp.__files[id2].trashed, true);
  assert.equal(ok(b.call('data', {}, b.ql)).banner, '');
});

test('nhập file: mã hiển thị / mã quạt trùng trong cùng file không lọt vào sheet (v2.101.0)', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-10-14T03:00:00Z' });
  const ql = b.login('NV002', '222222');
  const nh = ok(b.call('importMachines', { rows: [
    { ten: 'Dây A', nhom: 'Cáp điện', maHT: 'VKY-XL-923' }, { ten: 'Dây B', nhom: 'Cáp điện', maHT: 'vky-xl-923' }] }, ql));
  assert.equal(nh.them, 2, 'cả hai dòng vẫn nhập');
  const a = nh.dsMay.find((x) => x.ten === 'Dây A'), bb = nh.dsMay.find((x) => x.ten === 'Dây B');
  assert.equal(a.maHT, 'VKY-XL-923');
  assert.notEqual(bb.maHT.toUpperCase(), 'VKY-XL-923', 'dòng sau không nhận mã trùng');
  assert.equal(nh.canhBao.length, 1); assert.equal(nh.canhBao[0].dong, 2);
  // Quạt gõ mã trùng mã quạt khác trong cùng file → cấp mã mới, không trùng
  const ct = (ma, n) => Array.from({ length: n }, (_, i) => ({ cot: [['Mã máy', ma[i]], ['Tên', 'Quạt số ' + (i + 1)]] }));
  const r = ok(b.call('importMachines', { rows: [
    { ten: 'Quạt gió chuyền VKY01 (2 quạt)', nhom: 'Quạt gió · 风机', chuyen: 'VKY01', chiTiet: ct(['M09001', 'M09002'], 2) },
    { ten: 'Quạt gió chuyền VKY02 (2 quạt)', nhom: 'Quạt gió · 风机', chuyen: 'VKY02', chiTiet: ct(['M09002', 'M09002'], 2) }] }, ql));
  const ma = r.dsMay.filter((x) => /Quạt gió chuyền VKY0[12] \(/.test(x.ten)).flatMap((x) => x.chiTiet.map((c) => c.cot.find((kv) => kv[0] === 'Mã máy')[1]));
  assert.equal(ma.length, 4); assert.equal(new Set(ma).size, 4, 'bốn quạt bốn mã khác nhau: ' + ma.join(','));
  assert.equal(r.canhBao.length, 2);
  // Nhập lại đúng bản ghi đó (khớp theo mã hệ thống): giữ nguyên mã quạt, không báo trùng với chính nó
  const q1 = r.dsMay.find((x) => /VKY01 \(/.test(x.ten));
  const r2 = ok(b.call('importMachines', { rows: [{ ma: q1.ma, ten: q1.ten, nhom: q1.nhom, chuyen: 'VKY01', chiTiet: q1.chiTiet }] }, ql));
  assert.equal(r2.canhBao.length, 0);
  assert.deepEqual(r2.dsMay.find((x) => x.ma === q1.ma).chiTiet.map((c) => c.cot[0][1]), q1.chiTiet.map((c) => c.cot[0][1]));
});

test('kế hoạch tuần (v2.110): chỉ người điều hành + xem sản phẩm nhập; nhập lại thay toàn bộ; bỏ ca quá 7 ngày; người không xem sản phẩm không nhận', () => {
  const b = loadBackend({ seed: 'demo', now: '2026-12-21T03:00:00Z' });
  const ql = b.login('NV002', '222222'), kt = b.login('NV003', '333333');
  assert.deepEqual(ok(b.call('data', {}, ql)).keHoachTuan, [], 'chưa nhập: rỗng');
  const ca = [
    { ngay: '2026-12-01', dem: false, theo: { VKY01: [{ ma: 'T001', ten: 'TEST-SP-A' }] } },            // quá 7 ngày: bỏ
    { ngay: '2026-12-22', dem: true, theo: { VKY01: [{ ma: 'T002', ten: 'TEST-SP-B', vang: true, sl: 9 }], 'Tổng': [{ ma: 'x' }] } },
    { ngay: '2026-12-22', dem: false, theo: { vky02: [{ ma: 'T001', ten: '' }] } },
    { ngay: '2026-12-22', dem: false, theo: { VKY09: [{ ma: 'TRUNG' }] } },                           // trùng ca: giữ ca đầu
    { ngay: '22/12', theo: { VKY01: [{ ma: 'T' }] } }
  ];
  err(b.call('khTuanImport', { ca, tep: 'TEST-tuan.xlsx' }, kt), 'KHONG_QUYEN');
  err(b.call('khTuanImport', { ca: [] }, ql), 'THIEU');
  err(b.call('khTuanImport', { ca: [ca[0]] }, ql), 'THIEU');
  let r = ok(b.call('khTuanImport', { ca, tep: 'TEST-tuan.xlsx', sheet: '12' }, ql));
  assert.deepEqual(r.keHoachTuan.map((x) => x.id), ['2026-12-22|ngay', '2026-12-22|dem'], 'xếp ngày, ca ngày trước; bỏ ca cũ, ca trùng, ngày sai');
  assert.deepEqual(r.keHoachTuan[0].theo, { VKY02: [{ ma: 'T001', ten: '', vang: false }] }, 'mã chuyền viết hoa');
  assert.deepEqual(r.keHoachTuan[1].theo, { VKY01: [{ ma: 'T002', ten: 'TEST-SP-B', vang: true }] }, 'giữ ô vàng, bỏ dòng không phải chuyền');
  assert.deepEqual([r.keHoachTuan[1].tep, r.keHoachTuan[1].sheet], ['TEST-tuan.xlsx', '12']);
  // Nhập lại: thay toàn bộ
  r = ok(b.call('khTuanImport', { ca: [{ ngay: '2026-12-28', dem: false, theo: { VKY03: [{ ma: 'T003', ten: 'TEST-SP-C' }] } }], tep: 'TEST-tuan-2.xlsx', sheet: '1' }, ql));
  assert.deepEqual(r.keHoachTuan.map((x) => x.id), ['2026-12-28|ngay']);
  assert.deepEqual(ok(b.call('data', {}, ql)).keHoachTuan.map((x) => x.id), ['2026-12-28|ngay']);
  // Không ghi đè kế hoạch ngày
  assert.ok(!ok(b.call('data', {}, ql)).keHoach.some((x) => x.id === '2026-12-28|ngay'));
  // Người không xem được sản phẩm: không nhận kế hoạch tuần
  assert.deepEqual(ok(b.call('data', {}, kt)).keHoachTuan, []);
  // Qua 7 ngày thì không gửi nữa
  b.setNow('2027-01-06T03:00:00Z');
  assert.deepEqual(ok(b.call('data', {}, ql)).keHoachTuan, []);
});
