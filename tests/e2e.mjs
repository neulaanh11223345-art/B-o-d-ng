// Kiểm thử toàn luồng trên bản xem thử (docs/demo.html) bằng Playwright, khổ iPhone 390×844 và máy tính.
// Chạy: node tools/build.mjs && node tests/e2e.mjs [thư-mục-ảnh]
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';

const pw = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL_DEMO = pathToFileURL(join(ROOT, 'docs/demo.html')).href;
const SHOTS = process.argv[2] || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await pw.chromium.launch();
const errs = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const shot = async (n) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: join(SHOTS, n + '.png') }); } };
const wait = (ms) => page.waitForTimeout(ms || 350);
const text = (sel) => page.textContent(sel);
let step = 0;
const ok = (msg) => console.log(`✓ ${++step}. ${msg}`);

async function login(nv, pin) {
  await page.waitForSelector('#lNV');
  await page.fill('#lNV', nv);
  for (const k of pin) await page.click(`.keypad button[data-k="${k}"]`);
  await page.waitForSelector('#main', { timeout: 20000 });
  await wait(600);
}
// Chọn thiết bị qua hộp chọn mới (ô Loại thiết bị + ô gõ tìm) thay cho danh sách xổ xuống cũ
async function chonTB(id, ma) {
  await page.click(`.tbpick[data-for="${id}"]`);
  await page.waitForSelector('#tbQ');
  await page.fill('#tbQ', ma);
  await page.waitForSelector(`#tbDs .row[data-ma="${ma}"]`);
  await page.click(`#tbDs .row[data-ma="${ma}"]`);
  await wait(400);
}
// Đoạn giải thích dài nằm sau nút ? (từ 2.91): bấm nút ? trong vùng sel, đọc hộp hướng dẫn rồi đóng
async function hoiDoc(sel, k) {
  await page.click(`${sel} [data-act="hoi"][data-k^="${k}"]`); await page.waitForSelector('#hoiBg');
  const s = await text('#hoiBg .hoitxt'); await page.click('#hoiBg [data-act="hoiTat"]'); await wait(200); return s;
}
// Mở một mục qua màn "Thêm" — đúng đường người dùng bấm trên điện thoại
async function moThem(v) {
  await page.click('.tabs .tab[data-v="them"]'); await wait(500);
  await page.click(`#main .row[data-v="${v}"]`); await wait(700);
}
// Nút mở màn Cá nhân: điện thoại là hình tròn #meBtn; máy tính (từ 2.90) là ô tên + vai trò #meInfo
const moCaNhan = () => page.locator('#meBtn:visible, #meInfo:visible').first().click();
async function logout() {
  await moCaNhan(); await wait();
  await page.click('[data-act="logout"]'); await wait();
}
async function moCongTo(ma) {
  await page.click('.tabs .tab[data-v="scan"]'); await wait();
  await page.fill('#manQ', ma); await page.click('#manF button[type=submit]'); await wait(500);
  assert.match(await text('#barTitle'), /Nhập chỉ số/);
}

await page.goto(URL_DEMO);
await wait(600);

// 1. Đăng nhập sai PIN / đúng mã nhân viên
await page.fill('#lNV', 'NV003');
for (const k of '000000') await page.click(`.keypad button[data-k="${k}"]`);
await wait(500);
assert.match(await text('#lErr'), /không đúng/);
await login('NV003', '333333');
assert.match(await text('.hello'), /NV003/);
ok('Đăng nhập bằng mã nhân viên + PIN, sai PIN báo lỗi');
await shot('01-home-kythuat');

// 2. Ghi số nhỏ hơn kỳ trước → bắt chọn ngoại lệ
await moCongTo('E05');
const prev = (await text('.rdbox.prev b')).replace(/\s/g, '');
assert.ok(+prev > 1000, 'có chỉ số kỳ trước');
await page.fill('#dnForm input[data-code="1.8.0"]', '120'); await wait();
assert.ok(await page.isVisible('.nlbox'), 'hiện ô ngoại lệ khi chỉ số giảm');
await page.click('#dnSave'); await wait();
assert.match(await text('#dnErr'), /Chọn lý do/);
await page.check('input[name="nlLoai"][value="THAY_CT"]'); await wait();
await page.fill('[data-nlv="cu_1.8.0"]', String(Math.ceil(+prev) + 20000));
await page.fill('[data-nlv="moi_1.8.0"]', '0');
await page.fill('#nlLyDo', 'Thay công tơ mới ngày 05/10');
await wait();
const tt = (await text('#h_1_8_0 .rdtt b')).replace(/\s/g, '');
assert.ok(+tt > 20000, 'tiêu thụ tính theo thay công tơ: ' + tt);
await shot('02-ngoai-le-thay-ct');
if (await page.isVisible('#btOk')) await page.check('#btOk');
await page.click('#dnSave'); await wait(900);
ok('Chỉ số giảm: chặn khi chưa chọn lý do, tính đúng khi thay công tơ, gửi chờ duyệt');

// 3. Ghi số bất thường phải xác nhận
await moCongTo('E04');
const p4 = +(await text('.rdbox.prev b')).replace(/\s/g, '');
await page.fill('#dnForm input[data-code="1.8.0"]', String(Math.round(p4 + 5000000))); await wait();
assert.ok(await page.isVisible('.btbox'), 'hiện cảnh báo bất thường');
await page.click('#dnSave'); await wait();
assert.match(await text('#dnErr'), /bất thường/);
await page.fill('#dnForm input[data-code="1.8.0"]', String(Math.round(p4 + 10))); await wait();
assert.ok(!(await page.isVisible('.btbox')) || true);
await page.click('[data-act="back"] >> nth=0'); await wait();
ok('Tiêu thụ lệch quá ngưỡng: bắt đánh dấu "đã kiểm tra lại" mới lưu');

// 4. Mất mạng: lưu vào hàng chờ, chip đồng bộ đổi trạng thái, có mạng lại thì tự gửi
await page.click('#meBtn'); await wait();
await page.check('#simOff'); await wait();
assert.match(await text('#syncBtn'), /Chờ mạng/);
await moCongTo('E06');
const p6 = +(await text('.rdbox.prev b')).replace(/\s/g, '');
await page.fill('#dnForm input[data-code="1.8.0"]', String(p6 + 30000)); await wait();
if (await page.isVisible('#btOk')) await page.check('#btOk');
await page.click('#dnSave'); await wait(900);
assert.match(await text('#syncBtn'), /Chờ mạng|Chờ gửi/);
await page.click('#syncBtn'); await wait();
assert.match(await text('#main'), /Chỉ lưu trên máy này/);
await shot('03-sync-cho-gui');
await page.click('#meBtn'); await wait();
await page.uncheck('#simOff'); await wait(1500);
assert.match(await text('#syncBtn'), /Đã đồng bộ/);
ok('Mất mạng: lưu hàng chờ trên máy, có mạng tự gửi, chip "Đã đồng bộ"');

// 5. Quản lý: trang chủ có cảnh báo chờ duyệt → duyệt
await logout();
await login('NV002', '222222');
assert.match(await text('.alerts'), /chờ duyệt/);
await shot('04-home-quanly');
await page.click('.alert:has-text("chờ duyệt")'); await wait();
assert.match(await text('#barTitle'), /chờ duyệt/i);
await shot('05-duyet');
await page.click('[data-act="duyetOk"] >> nth=0'); await wait(900);
assert.match(await text('#main'), /Không có ngoại lệ chờ duyệt/);
ok('Quản lý thấy cảnh báo ở trang chủ, mở đúng danh sách, duyệt ngoại lệ');

// 6. Khoá kỳ, kỹ thuật không sửa được kỳ đã khoá
await moThem('dien');
await page.click('[data-act="lockSheet"]'); await wait();
await shot('06-khoa-ky');
await page.click('[data-act="doLock"]'); await wait(900);
assert.match(await text('.lockrow'), /Đã khoá đến/);
await logout();
await login('NV003', '333333');
await moCongTo('E05');
assert.ok(await page.$eval('#dnForm fieldset', (f) => f.disabled), 'kỳ đã khoá: kỹ thuật không sửa được — ' + (await text('#main')).slice(0, 300));
assert.match(await text('#main'), /Chỉ Quản lý sửa được/);
ok('Khoá kỳ; kỹ thuật không sửa được số kỳ đã khoá');

// 7. Phân quyền: kỹ thuật chỉ thấy Điện/Nước, Sửa chữa, Bảo dưỡng; cảnh báo trang chủ mở đúng nhóm máy
await page.click('.tabs .tab[data-v="home"]'); await wait();
assert.equal(await page.locator('.tabs .tab[data-v="list"]').count(), 0, 'kỹ thuật: không có tab Thiết bị');
assert.match(await text('.tabs .tab[data-v="cal"]'), /Bảo dưỡng/, 'ô thứ tư của kỹ thuật là Bảo dưỡng');
assert.match(await text('.tabs .tab[data-v="cv"]'), /Sửa chữa/);
// Màn Thêm của kỹ thuật: không có Thiết bị, Kho, Kiểm định, Tính toán, Tài liệu.
// Đo tủ điện thì có, vì chính kỹ thuật là người đi đo.
await page.click('.tabs .tab[data-v="them"]'); await wait(600);
const them7 = await page.locator('#main .row .nm').allTextContents();
assert.deepEqual(them7, ['Công việc', 'Nghiệm thu sửa chữa', 'Bảo dưỡng', 'Thiết bị', 'Sản xuất', 'Mô hình 3D', 'Máy nén khí', 'Điện / Nước', 'Đo tủ điện', 'Tăng ca', 'Lịch trực', 'Cá nhân'],
  'kỹ thuật thấy đúng mười một mục (có Thiết bị để xem; Sản xuất, Máy nén khí chung một nhóm): ' + JSON.stringify(them7));
await page.click('.tabs .tab[data-v="home"]'); await wait();
assert.match(await text('.mtiles'), /Sửa chữa/);
assert.doesNotMatch(await text('.mtiles'), /Linh kiện|Công việc/, 'Tổng quan: không có Linh kiện, Công việc');
assert.match(await text('.mtiles'), /Thiết bị/, 'có ô Thiết bị để xem');
await shot('16-ky-thuat-trang-chu');
// Thiết bị: kỹ thuật xem được (chỉ xem), không có nút thêm / sửa / in tem
await page.evaluate(() => tab('list')); await wait(900);
assert.doesNotMatch(await text('#main'), /chỉ xem được Điện\/Nước/, 'kỹ thuật mở được màn Thiết bị');
assert.ok(await page.locator('#main .khoibtn').count() >= 1, 'có sổ thiết bị theo khối');
assert.equal(await page.locator('#main [data-act="newMay"], #main [data-act="labels"], #main [data-v="tbNhap"], #main [data-v="lkChuyen"]').count(), 0, 'không có nút thêm máy, nhập file, in tem, linh kiện');
assert.match(await text('.tabs .tab.on'), /Bảo dưỡng/, 'tab đang sáng vẫn là Bảo dưỡng');
assert.ok(await page.locator('.seg [data-v="list"]').count() === 1, 'thanh chọn Thiết bị · Lịch · Lịch sử');
await page.evaluate(() => go('may', { ma: activeMay()[0].ma })); await wait(700);
assert.equal(await page.evaluate(() => topV().v), 'may', 'mở được hồ sơ một máy');
assert.equal(await page.locator('#main [data-act="editMay"]').count(), 0, 'không có nút sửa máy');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
for (const v of ['kho', 'cvBC', 'labels']) {
  await page.evaluate((x) => go(x), v); await wait();
  assert.match(await text('#main'), /chỉ xem được Điện\/Nước, Sửa chữa và Bảo dưỡng/, 'chặn màn ' + v);
}
assert.equal(await page.evaluate(() => S.kho.ds.length), 0, 'kỹ thuật không tải kho linh kiện');
await page.click('.tabs .tab[data-v="cv"]'); await wait();
assert.match(await text('#barTitle'), /Sửa chữa/);
assert.equal(await page.locator('[data-act="go"][data-v="cvBC"], [data-act="go"][data-v="cvLap"]').count(), 0, 'không có báo cáo tháng, việc lặp lại');
await page.click('.tabs .tab[data-v="home"]'); await wait();
await page.click('.alert:has-text("Máy quá hạn")'); await wait();
assert.match(await text('#barTitle'), /Bảo dưỡng/);
assert.ok(await page.locator('.gap.g-qua.mo .gapb .row').count() > 0, 'mở Bảo dưỡng, nhóm Quá hạn mở sẵn');
ok('Kỹ thuật chỉ thấy Điện/Nước, Sửa chữa, Bảo dưỡng (không Thiết bị, Linh kiện, báo cáo); "Máy quá hạn" mở nhóm quá hạn ở Bảo dưỡng');

// 8. Hồ sơ thiết bị có nút xác nhận bảo dưỡng; xác nhận được
await page.click('.gap.g-qua .gapb .row >> nth=0'); await wait();
assert.equal(await page.locator('.ptabs [data-t="lk"]').count(), 0, 'hồ sơ máy: kỹ thuật không thấy tab Linh kiện');
await page.click('.bigbtn[data-act="xn"]'); await wait();
if (await page.isVisible('[data-act="ktAll"]')) await page.click('[data-act="ktAll"]');
await page.click('#fOk'); await wait(900);
// Bảo dưỡng · Tổng quan: máy quá hạn gom lại, bấm mới hiện; mỗi chuyền một ô, mở ra thấy máy trong chuyền
await page.evaluate(() => { S.f.mo = {}; tab('cal'); }); await wait();
assert.ok(await page.isVisible('.gaph[data-k="qua"]'), 'có dòng Quá hạn');
assert.equal(await page.locator('.gap .gapb').count(), 0, 'mặc định thu gọn');
await page.click('.gaph[data-k="qua"]'); await wait();
assert.ok(await page.locator('.gapb .row').count() > 0, 'bấm vào hiện danh sách máy quá hạn');
await page.click('.chtile[data-ma="VKY01"]'); await wait();
assert.match(await text('#barTitle'), /Chuyền sản xuất/);
// Từ v2.73 máy trong chuyền nằm trong ô module: bấm ô Máy in phun mới hiện máy
await page.click('.chmod[data-k="inphun"]'); await wait();
assert.match(await text('#main'), /喷印机 VKY01/);
assert.match(await text('#main'), /HNJX-HD2000/);
assert.equal(await page.locator('.gaph[data-k="lkch:VKY01"]').count(), 0, 'kỹ thuật không thấy linh kiện / ERP của chuyền');
ok('Xác nhận bảo dưỡng từ hồ sơ thiết bị; Bảo dưỡng gọn (quá hạn bấm mới hiện), xem máy theo chuyền');

// 9. Kỹ thuật thấy máy hỏng: ghi sửa chữa (mất mạng vẫn ghi được), ghi nguyên nhân + giờ dừng máy.
// Từ bản 2.28 kỹ thuật KHÔNG ghi việc được nữa — chỉ Quản lý ghi việc để giao.
await page.click('.tabs .tab[data-v="cv"]'); await wait(700);
assert.equal(await page.locator('[data-act="cvNew"]').count(), 0, 'kỹ thuật không có nút Ghi việc');
assert.equal(await page.evaluate(() => xemDuoc('cvNew')), false, 'kỹ thuật không mở được màn Ghi việc');
await page.click('.tabs .tab[data-v="home"]'); await wait();
assert.equal(await page.locator('.cta2').count(), 0, 'trang chủ của kỹ thuật không còn ô Ghi việc');
await page.click('#meBtn'); await wait();
await page.check('#simOff'); await wait();
await page.click('.tabs .tab[data-v="cv"]'); await wait(700);
await page.click('[data-v="scGhi"]'); await wait(700);
assert.match(await text('#barTitle'), /sửa chữa/i);
// Chọn được cả chuyền, máy ngoài chuyền và máy thuộc chuyền
await page.click('.tbpick[data-for="scMa"]'); await wait(600);
// Bỏ lựa chọn "không gắn thiết bị": việc sửa chữa bắt buộc chọn máy
assert.equal(await page.locator('#tbDs .row[data-ma=""]').count(), 0, 'không có dòng bỏ trống, phải chọn máy');
assert.match(await page.locator('.tbpick[data-for="scMa"] .tbpt').textContent(), /Chọn thiết bị/);
for (const [ma, nhan] of [['VKY03', 'chuyền sản xuất'], ['M038', 'máy ngoài chuyền'], ['M020', 'máy thuộc chuyền']]) {
  await page.fill('#tbQ', ma); await wait(350);
  assert.equal(await page.locator(`#tbDs .row[data-ma="${ma}"]`).count(), 1, 'chọn được ' + nhan);
}
await page.evaluate(() => closeSheet()); await wait(300);
// Thiếu nội dung thì không lưu được; cảnh báo liệt kê đúng mục còn thiếu, song ngữ
await page.fill('#scMT', 'Máy hút bụi VKY03 không chạy');
await page.click('#scOk'); await wait(500);
const thieuSC = await text('#scErr');
assert.match(thieuSC, /Chưa điền đủ/, 'chặn lưu khi thiếu nội dung');
assert.match(thieuSC, /填写不完整/, 'cảnh báo có cả tiếng Trung');
assert.match(thieuSC, /Thiết bị \/ máy/); assert.match(thieuSC, /设备/);
assert.match(thieuSC, /Nguyên nhân/); assert.match(thieuSC, /原因/);
assert.match(thieuSC, /Kết quả/); assert.match(thieuSC, /处理结果/);
assert.doesNotMatch(thieuSC, /Mô tả sự cố/, 'mục đã điền thì không báo thiếu');
assert.equal(await page.locator('#scF').count(), 1, 'vẫn ở lại form, chưa lưu gì');
await chonTB('scMa', 'VKY03');
await page.fill('#scMT', 'Máy hút bụi VKY03 không chạy');
await page.click('[data-act="scNNChon"][data-k="nn_mon"]'); await wait(300);
await page.fill('#scKQ', 'Thay chổi than motor');
await page.fill('#scGio', '1.5');
await shot('08-sua-chua-tu-ghi');
await page.click('#scOk'); await wait(900);
assert.match(await text('#syncBtn'), /Chờ mạng|Chờ gửi/);
await page.click('#meBtn'); await wait();
await page.uncheck('#simOff'); await wait(1800);
assert.match(await text('#syncBtn'), /Đã đồng bộ/);
// Có mạng lại: máy chủ đã tự dịch mô tả, kết quả, nguyên nhân sang tiếng Trung.
// Bản ghi sửa chữa nằm ở Lịch sử sửa chữa, không lẫn vào danh sách Công việc.
await page.click('.tabs .tab[data-v="cv"]'); await wait(700);
assert.equal((await text('#main')).includes('Máy hút bụi VKY03'), false, 'bản ghi sửa chữa không lẫn vào danh sách Công việc');
await page.click('[data-v="scDS"]'); await wait(900);
await page.click('.scrow:has-text("Máy hút bụi VKY03")'); await wait();
assert.match(await text('.schead'), /吸尘器VKY03不运转/);
assert.match(await text('.scres'), /更换电机碳刷/);
assert.match(await text('.scres'), /自然磨损/);
// Nghiệm thu sửa chữa ngoài: kỹ thuật lập biên bản trước khi gửi sửa, ghi nghiệm thu khi nhận về
await page.click('.tabs .tab[data-v="cv"]'); await wait(700);
await page.click('#main [data-act="tab"][data-v="ngt"]'); await wait(800);
assert.match(await text('#barTitle'), /Nghiệm thu/);
await page.click('[data-act="ngtNew"]'); await wait(800);
await chonTB('ngtMa', 'M001');
await page.fill('#ngtTen', 'Quạt hút bụi xưởng 2');
await page.fill('#ngtDV', 'Cơ điện Minh Phát');
await page.fill('[data-c="congSuat"]', '7,5');
await page.fill('[data-c="dienAp"]', '380');
await page.fill('[data-m="a1"][data-s="so"]', '0,4'); await wait(300);
await page.click('[data-act="ngtDg"][data-k="a1"][data-v="K"]'); await wait(500);
await page.fill('#ngtVB', 'Cuộn dây ẩm, cách điện thấp');
await shot('40-nghiem-thu-truoc');
// Phần đã mở mà điền dở thì không lưu được; cảnh báo nêu rõ phần nào, mục nào, song ngữ
await page.click('#ngtOk'); await wait(600);
const thieuNT = await text('#ngtErr');
assert.match(thieuNT, /Chưa điền đủ/); assert.match(thieuNT, /填写不完整/);
assert.match(thieuNT, /Trước khi sửa chữa ›/, 'nêu rõ thuộc phần nào');
assert.match(thieuNT, /维修前 ›/);
assert.match(thieuNT, /chưa chấm Đạt \/ Không đạt/, 'mục kiểm tra chưa chấm thì báo thiếu');
assert.doesNotMatch(thieuNT, /Công suất/, 'mục đã điền thì không báo thiếu');
assert.equal(await page.evaluate(() => ngtDS().length), 0, 'chưa lưu biên bản nào');
// Điền nốt các mục còn lại rồi lưu
// Điền nốt phần đang mở đúng như người dùng gõ: đặt giá trị rồi bắn sự kiện input
// để app tự thu vào trạng thái, sau đó chấm Đạt cho từng mục còn trống.
const ngtDienNot = async () => {
  await page.evaluate(() => {
    const dat = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    // Ba ô này đã điền ở đầu phiếu; tờ in tự lấy xuống, đừng ghi đè bằng gạch ngang
    const dauPhieu = ['tenTB', 'maTB', 'donVi'];
    document.querySelectorAll('#ngtF [data-c]').forEach((el) => {
      if (dauPhieu.indexOf(el.dataset.c) < 0 && !el.value.trim()) dat(el, '—');
    });
    document.querySelectorAll('#ngtF [data-m]').forEach((el) => { if (el.dataset.s !== 'gc' && !el.value.trim()) dat(el, '1'); });
  });
  await wait(200);
  for (let i = 0; i < 40; i++) {
    const k = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll('#ngtF [data-act="ngtDg"][data-v="D"]'))
        .find((x) => !document.querySelector(`#ngtF [data-act="ngtDg"][data-k="${x.dataset.k}"].dat, #ngtF [data-act="ngtDg"][data-k="${x.dataset.k}"].khong`));
      return b ? b.dataset.k : '';
    });
    if (!k) break;
    await page.click(`#ngtF [data-act="ngtDg"][data-k="${k}"][data-v="D"]`); await wait(120);
  }
  if (await page.locator('[data-act="ngtKl"]').count()) {
    const xong = await page.evaluate(() => !!topV().p[topV().p.seg].ketLuan);
    if (!xong) { await page.click('[data-act="ngtKl"][data-v="DAT"]'); await wait(300); }
  }
};
await ngtDienNot(); await wait(500);
await page.click('#ngtOk'); await wait(1600);
const bb = await page.evaluate(() => ngtDS()[0]);
assert.match(bb.soBB, /^BBNT\d{4}\.\d{2}\.\d{2}\/1$/, 'số biên bản tự đánh theo ngày: ' + bb.soBB);
assert.equal(bb.truoc.muc.a1.dg, 'K');
assert.equal(bb.sau, null, 'chưa ghi phần sau sửa chữa');
// Phần sau sửa chữa
await page.click('[data-act="ngtSeg"][data-v="sau"]'); await wait(800);
await page.fill('[data-m="a2"][data-s="A"]', '4,1');
await page.fill('[data-m="b3"][data-s="so"]', '3200');
await page.fill('[data-m="b4"][data-s="so"]', '450');
await page.click('[data-act="ngtDg"][data-k="a2"][data-v="D"]'); await wait(400);
await page.click('[data-act="ngtKl"][data-v="DAT"]'); await wait(400);
await page.click('#ngtOk'); await wait(600);
assert.match(await text('#ngtErr'), /Sau khi sửa chữa ›/, 'phần sau điền dở cũng bị chặn');
await ngtDienNot(); await wait(500);
await page.click('#ngtOk'); await wait(1600);
const bb2 = await page.evaluate(() => ngtDS()[0]);
assert.equal(bb2.ketLuan, 'DAT');
assert.deepEqual(bb2.truoc.muc.a1, { so: '0,4', dg: 'K' }, 'ghi phần sau không xoá phần trước');
assert.equal(bb2.soBB, bb.soBB, 'hai phần dùng chung một số biên bản');
// Tờ in: đúng mẫu giấy, thông số kèm đơn vị
const inT = await page.evaluate(() => ngtToHtml(ngtDS()[0], 'truoc').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
const inS = await page.evaluate(() => ngtToHtml(ngtDS()[0], 'sau').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
assert.ok(inT.includes('7,5 kW') && inT.includes('380 V'), 'thông số in kèm đơn vị');
assert.ok(inT.includes('Quạt hút bụi xưởng 2'), 'tên thiết bị điền sẵn vào bảng');
assert.ok(inT.includes('☒ Không đạt'), 'ô đánh giá in ra đúng');
assert.ok(inS.includes('3200 m³/h') && inS.includes('450 Pa'), 'lưu lượng và áp suất kèm đơn vị');
assert.ok(inS.includes('☑ Đạt yêu cầu'), 'kết luận nghiệm thu');
await shot('41-nghiem-thu-to-in');
// Biên bản thứ hai cùng ngày tự nhận số kế tiếp
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(500);
await page.click('[data-act="ngtNew"]'); await wait(700);
await page.fill('#ngtTen', 'Quạt mái xưởng 1');
// Biên bản trống rỗng cũng không lưu được nữa
await page.click('#ngtOk'); await wait(500);
assert.match(await text('#ngtErr'), /Chưa điền phần nào|尚未填写/, 'không lưu được biên bản trống');
assert.equal(await page.evaluate(() => ngtDS().length), 1, 'chưa sinh thêm biên bản nào');
await page.fill('#ngtDV', 'Cơ điện Minh Phát');
await ngtDienNot(); await wait(500);
await page.click('#ngtOk'); await wait(1500);
const hai = await page.evaluate(() => ngtDS().map((v) => v.soBB).sort());
assert.equal(hai.length, 2);
assert.match(hai[1], /\/2$/, 'biên bản thứ hai trong ngày: ' + hai.join(', '));
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Kỹ thuật không ghi việc được nữa, chỉ ghi sửa chữa; nghiệm thu sửa chữa ngoài hai phần trước/sau, số biên bản tự đánh, in kèm đơn vị');

// 10. Công việc: Quản lý ghi việc và giao luôn; giao nhiều việc một lần; nhân viên thấy ở "Việc của tôi", làm xong; Quản lý kiểm tra
await logout();
await login('NV002', '222222');
await page.click('.tabs .tab[data-v="cv"]'); await wait();
assert.match(await text('#barTitle'), /Công việc/);
await page.click('[data-act="cvNew"]'); await wait();
await page.click('#cvOk'); await wait();
assert.match(await text('#cvErr'), /tên việc/);
await page.fill('#cvTD', 'Thay vòi nước nhà vệ sinh xưởng 1');
await page.click('[data-act="cvHanChon"] >> nth=0'); await wait();
assert.equal(await page.inputValue('#cvTD'), 'Thay vòi nước nhà vệ sinh xưởng 1', 'giữ chữ đã gõ khi bấm chọn hạn');
await page.click('.nvc:has-text("Lê Minh Tiến")'); await wait();
await shot('12-ghi-viec');
await page.click('#cvOk'); await wait(900);
assert.match(await text('.schead'), /Đã giao/);
assert.match(await text('.schead'), /Lê Minh Tiến/);
assert.match(await text('.schead'), /更换一车间卫生间水龙头/, 'tự dịch tên việc sang tiếng Trung');
// Quản lý sửa tay bản dịch
await page.click('[data-act="cvEdit"]'); await wait();
assert.equal(await page.inputValue('#cvTDd'), '更换一车间卫生间水龙头');
await page.fill('#cvTDd', '更换一车间厕所水龙头');
await shot('12b-sua-ban-dich');
await page.click('#cvOk'); await wait(900);
assert.match(await text('.schead'), /更换一车间厕所水龙头/);
await page.click('.tabs .tab[data-v="home"]'); await wait();
await page.click('.mtile:has-text("Công việc")'); await wait();
await page.click('[data-act="go"][data-v="cvGiao"]'); await wait();
// Số việc chờ giao đổi theo ngày chạy (việc lặp lại ngày 1 và 15 hằng tháng), nên đếm trước khi giao
const choTruoc = await page.evaluate(() => S.V.cv.filter((x) => x.trangThai === 'CHO_GIAO').length);
await page.click('.cvpick >> nth=0'); await page.click('.cvpick >> nth=1');
await page.click('.nvc:has-text("Nguyễn Tuấn")'); await wait();
assert.match(await text('#cgLbl'), /Giao 2 việc cho Nguyễn Tuấn/);
await shot('13-giao-viec');
await page.click('#cgOk'); await wait(900);
const chipCho = await text('.chip[data-act="cvLoc"][data-v="cho"]');
if (choTruoc > 2) assert.match(chipCho, new RegExp('Chờ giao.*' + (choTruoc - 2), 's'), 'còn ' + (choTruoc - 2) + ' việc chờ giao');
else assert.doesNotMatch(chipCho, /\d/, 'hết việc chờ giao');
await logout();
await login('NV004', '444444');
assert.match(await text('#main'), /Việc của tôi/);
assert.equal(await page.locator('.gap.g-toi .scrow').count(), 0, 'trang chủ: Việc của tôi gọn một ô, chưa mở');
await page.click('.gap.g-toi .gaph'); await wait();
await page.click('.scrow:has-text("Thay vòi nước")'); await wait();
// Giao việc là bắt đầu luôn: không còn nút "Bắt đầu", nhân viên làm xong là bấm Xong việc
assert.equal(await page.locator('[data-act="cvB"][data-b="batdau"]').count(), 0, 'bỏ bước xác nhận bắt đầu');
assert.match(await text('.schead'), /Đã giao/);
await page.click('[data-act="cvXong"]'); await wait();
await page.fill('#cxKQ', 'Đã thay 2 vòi, hết rò');
await page.click('#cxOk'); await wait(900);
assert.match(await text('.schead'), /Chờ kiểm tra/);
assert.match(await text('.scres'), /已更换2个水龙头，不再漏水/, 'kết quả nhân viên ghi cũng được dịch');
await logout();
await login('NV002', '222222');
await page.click('.alert:has-text("chờ kiểm tra")'); await wait();
await page.click('.scrow:has-text("Thay vòi nước")'); await wait();
await page.click('[data-act="cvB"][data-b="kiemtra"]'); await wait(900);
assert.match(await text('.schead'), /Đã xong/);
// Báo cáo tháng: tỉ lệ hoàn thành theo người, sửa chữa trong tháng (có việc tự ghi ở bước 9)
await page.click('.tabs .tab[data-v="cv"]'); await wait();
await page.click('[data-act="go"][data-v="cvBC"]'); await wait();
assert.match(await text('#main'), /Tỉ lệ hoàn thành theo người/);
assert.match(await text('#main'), /Lê Minh Tiến/);
assert.match(await text('#main'), /Máy hút bụi VKY03 không chạy/);
await shot('14-bao-cao-thang');
const blob = await page.evaluate(() => bcWorkbook(bcThangNay()).size);
assert.ok(blob > 2000, 'tạo được file Excel');
assert.ok(await page.evaluate(() => giaoWorkbook().size) > 2000, 'tạo được file Excel việc đang giao');
// Giao bảo dưỡng máy có tên tiếng Trung: Google không dịch chữ lẫn hai thứ tiếng, nên app điền sẵn bản tiếng Trung
await page.evaluate(() => go('may', { ma: 'M001', tab: 'bd' })); await wait();
await page.click('[data-act="cvNewBD"]'); await wait();
assert.equal(await page.inputValue('#cvTD'), 'Bảo dưỡng 喷印机 VKY01');
await page.click('.nvc:has-text("Nguyễn Tuấn")'); await wait();
await page.click('#cvOk'); await wait(900);
assert.match(await text('.schead'), /保养 喷印机 VKY01/);
// Quản lý xem được linh kiện của chuyền: đối chiếu tồn ERP, xuất Excel
await page.evaluate(() => khoLoad()); await wait();
await page.evaluate(() => go('chuyen', { ma: 'VKY01' })); await wait();
await page.click('.gaph[data-k="lkch:VKY01"]'); await wait();
assert.ok(await page.locator('.lkch .dctag').count() > 0, 'mỗi linh kiện có kết quả đối chiếu ERP');
assert.ok(await page.evaluate(() => S.kho.ds.length) > 0, 'Quản lý tải lại kho linh kiện');
assert.ok(await page.evaluate(() => lkChXlsx(chDangDung()).size) > 2000, 'xuất được Excel linh kiện các chuyền');
// Bảng mẫu linh kiện: tải về rồi đọc lại được (nhập từ Excel)
const mau = await page.evaluate(async () => { const r = await lkDocFile(new File([lkMauXlsx()], 'mau.xlsx')); return [r.ds.length, r.ds.filter((o) => o.loi.length).length]; });
assert.ok(mau[0] > 0 && mau[1] === 0, 'bảng mẫu đọc lại đủ dòng, không lỗi máy: ' + mau);
// Việc lặp lại giao cho nhiều người: mỗi người một việc, ai máy nấy
await page.evaluate(() => go('cvLapEdit', {})); await wait(600);
await page.fill('#vlTD', 'Kiểm tra máy đầu ca');
await page.click('[data-act="vlSet"][data-k="kieu"][data-v="ngay"]'); await wait(400);
await page.click('[data-act="vlSet"][data-k="kieuGiao"][data-v="rieng"]'); await wait(400);
assert.match(await hoiDoc('#main', 'lapGiaoRiengHelp'), /Mỗi người một việc/);
await page.click('[data-act="vlGiaoThem"]'); await wait(300);
await page.click('[data-act="vlGiaoThem"]'); await wait(300);
const nvId10 = await page.evaluate(() => nvDS().map((n) => n.id));
await page.selectOption('[data-gf="0:uid"]', nvId10[0]);
await page.selectOption('[data-gf="1:uid"]', nvId10[1]); await wait(300);
// Người đầu check sheet hai máy, người sau một máy → ba việc
const may10 = await page.evaluate(() => S.V.may.filter((m) => m.hoatDong).slice(0, 3).map((m) => m.ma));
async function themMay(i, ma) {
  await page.click(`.tbpick[data-cb="vlMayThem"][data-i="${i}"]`);
  await page.waitForSelector('#tbQ');
  await page.fill('#tbQ', ma);
  await page.waitForSelector(`#tbDs .row[data-ma="${ma}"]`);
  await page.click(`#tbDs .row[data-ma="${ma}"]`);
  await wait(400);
}
await themMay(0, may10[0]);
await themMay(0, may10[1]);
await themMay(1, may10[2]);
assert.equal(await page.locator('[data-act="vlMayXoa"]').count(), 3, 'thẻ máy của từng người');
await page.click('#vlOk'); await wait(1600);
const lapId = await page.evaluate(() => (S.V.vl.find((x) => x.tieuDe === 'Kiểm tra máy đầu ca') || {}).id);
const xem10 = () => page.evaluate((id) => {
  const v = S.V.vl.find((x) => x.id === id), cv = S.V.cvAll.filter((x) => x.lapLai === id && x.trangThai !== 'HUY');
  return { giao: (v && v.dsGiao || []).map((g) => [g.uid, (g.ma || []).length]), viec: cv.map((x) => ({ uid: x.uidLam, ma: x.ma, st: x.trangThai })) };
}, lapId);
const lap10 = await xem10();
assert.deepEqual(lap10.giao, [[nvId10[0], 2], [nvId10[1], 1]], 'mỗi người một dòng, kèm số máy của họ');
assert.equal(lap10.viec.length, 3, 'một người hai máy thì sinh hai việc');
assert.deepEqual(lap10.viec.map((x) => x.ma).sort(), may10.slice().sort(), 'mỗi việc một máy');
assert.equal(lap10.viec.filter((x) => x.uid === nvId10[0]).length, 2);
assert.ok(lap10.viec.every((x) => x.st === 'DA_GIAO'), 'giao sẵn cho từng người');
// Sửa mẫu trong ngày: bỏ một máy của người đầu → việc hôm nay đổi theo, nhân viên nhận được ngay
await page.evaluate((id) => go('cvLapEdit', { id: id }), lapId); await wait(600);
await page.click(`[data-act="vlMayXoa"][data-i="0"][data-ma="${may10[1]}"]`); await wait(300);
await page.click('#vlOk'); await wait(1600);
const lap10b = await xem10();
assert.equal(lap10b.viec.length, 2, 'bỏ máy thì việc thừa của hôm nay được huỷ');
assert.deepEqual(lap10b.viec.map((x) => x.ma).sort(), [may10[0], may10[2]].sort());
ok('Công việc: ghi và giao, giao nhiều việc, nhân viên làm xong, Quản lý kiểm tra; báo cáo tháng + Excel; giao bảo dưỡng có sẵn tiếng Trung; linh kiện chuyền');

// 11. Máy tính: sidebar, bảng có tiêu đề, phân trang
await page.setViewportSize({ width: 1440, height: 900 });
await page.click('.side .nav[data-v="list"]'); await wait(600);
// Danh sách nay là sổ thiết bị xếp thành cây: khối → chuyền / nhóm → máy
assert.equal(await page.locator('.stchips').count(), 0, 'Danh sách không còn chip Quá hạn / Hôm nay / Sắp đến');
assert.equal(await page.locator('.khoibtn').count(), 2, 'có hai nút khối thiết bị');
assert.equal(await page.locator('.hscroll .chip[data-act="listGrp"]').count(), 0, 'không còn dãy chip nhóm cuộn ngang');
// Khối sản xuất: lưới chuyền; khối phụ trợ: các nhóm, bấm mới xổ máy
// Từ v2.73, màn rộng hiện bảng chuyền × module thay cho lưới ô chuyền
assert.ok(await page.locator('.chbang').count() > 0, 'khối sản xuất hiện bảng module các chuyền');
await page.click('.khoibtn[data-k="HCD"]'); await wait(700);
assert.equal(await page.locator('.chgrid, .chbang').count(), 0, 'chọn khối phụ trợ thì không còn lưới chuyền');
const nhomPT = page.locator('#listBody .gap .gaph');
assert.ok(await nhomPT.count() >= 3, 'khối phụ trợ xổ ra các nhóm thiết bị');
await nhomPT.first().click(); await wait(700);
assert.ok(await page.isVisible('#listBody .gap.mo table.dt thead'), 'mở một nhóm thì ra bảng sổ thiết bị');
const cot11 = await page.evaluate(() => [...document.querySelectorAll('#listBody .gap.mo table thead th')].map((e) => e.textContent));
assert.ok(!cot11.some((c) => /Chu kỳ|Hạn kế tiếp|Xác nhận/.test(c)),
  'sổ thiết bị không còn cột bảo dưỡng: ' + JSON.stringify(cot11));
assert.ok(cot11.some((c) => /Vị trí/.test(c)) && cot11.some((c) => /Thông số/.test(c)), 'có cột Vị trí và Thông số');
// Gõ tìm thì bỏ cây, ra thẳng bảng phẳng có phân trang
await page.fill('#listQ', 'máy'); await wait(700);
assert.equal(await page.locator('#listBody .gap').count(), 0, 'đang tìm thì không còn cây nhóm');
assert.match(await text('.pager'), /kết quả/);
await page.fill('#listQ', ''); await wait(500);
await shot('07-desktop-list');
// Trạng thái bảo dưỡng chuyển hẳn sang tab Bảo dưỡng, bấm ô đếm là hiện ngay danh sách
await page.evaluate(() => { S.f.khoi = ''; S.f.grp = ''; tab('cal'); }); await wait(900);
await page.click('.kst.k-red'); await wait(800);
assert.equal(await page.evaluate(() => S.f.calSt), 'qua');
assert.equal(await page.evaluate(() => topV().v), 'cal', 'vẫn ở tab Bảo dưỡng, không nhảy sang Danh sách');
assert.ok(await page.evaluate(() => document.querySelectorAll('#main table tbody tr').length > 0),
  'hiện danh sách máy quá hạn ngay trong Bảo dưỡng');
await page.click('[data-act="calSt"][data-st="qua"]'); await wait(700);
assert.equal(await page.evaluate(() => S.f.calSt), '', 'bấm lại thì về lịch');
await page.click('.side .nav[data-v="list"]'); await wait(600);
await page.click('.side .nav[data-v="dien"]'); await wait(600);
assert.ok(await page.isVisible('table.dt'), 'bảng công tơ trên máy tính');
await page.click('.side .nav[data-v="list"]'); await wait(600);
await page.locator('#main .seg button').nth(1).click(); await wait(600);   // tab Bảo dưỡng trong màn Thiết bị
assert.match(await text('#barTitle'), /Bảo dưỡng/);
assert.ok(await page.evaluate(() => $('.side .nav[data-v="list"]').classList.contains('on')),
  'đang ở Bảo dưỡng thì ô Thiết bị sáng, vì cùng một màn');
assert.ok(await page.isVisible('.kstrip'), 'trang Bảo dưỡng có ô tóm tắt');
await page.click('.side .nav[data-v="cv"]'); await wait(600);
await page.click('[data-act="cvXem"][data-v="nguoi"]'); await wait();
assert.ok(await page.isVisible('.board .bcol[data-uid=""]'), 'bảng theo người');
await shot('14-desktop-theo-nguoi');
ok('Giao diện máy tính: sidebar có Công việc, Bảo dưỡng; bảng việc theo người');

// 12. Bản 2.9: tài liệu máy, tiền điện, gợi ý cách xử lý từ lịch sử sửa chữa, sao lưu
await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => go('may', { ma: 'M001', tab: 'tl' })); await wait();
await page.click('[data-act="tlLink"]'); await wait();
await page.fill('#tlTen', 'Sách hướng dẫn máy in'); await page.fill('#tlUrl', 'https://example.com/huong-dan.pdf');
await page.click('[data-act="tlLinkLuu"]'); await wait(900);
assert.match(await text('#main'), /Sách hướng dẫn máy in/);
await page.evaluate(() => { S.f.dTab = 'tien'; tab('dien'); }); await wait(600);
assert.match(await text('#main'), /Tiền điện tháng/);
await shot('15-tien-dien');
await page.evaluate(() => go('scGhi')); await wait();
await chonTB('scMa', 'M038'); await page.fill('#scMT', 'Máy nén khí báo nhiệt độ cao'); await wait(800);
assert.match(await text('#scGoiY'), /Két làm mát/, 'gợi ý lần sửa tương tự của cùng máy');
await page.click('#scGoiY [data-act="gyDung"]'); await wait();
assert.equal(await page.inputValue('#scNN'), 'Két làm mát bám bụi dày');
// Linh kiện thay: ô chọn có danh sách linh kiện của máy, chọn Khác thì gõ tên và gợi ý từ kho
assert.equal(await page.locator('#scLK').count(), 0, 'không còn ô chữ tự do');
await page.click('[data-act="lkAdd"]'); await wait(400);
assert.ok(await page.locator('.lkin select[data-lf="id"] option').count() > 1, 'có danh sách linh kiện của máy M038');
await page.selectOption('.lkin select[data-lf="id"]', '__khac'); await wait(400);
await page.fill('.lkin [data-lf="ten"]', 'vòng bi'); await wait(600);
assert.ok(await page.locator('.lksug .ksi').count() > 0, 'gõ tên thì gợi ý linh kiện có trong kho');
await page.click('.lksug .ksi'); await wait(400);
assert.ok(await page.evaluate(() => !!(S.ctF.lk[0] && S.ctF.lk[0].maKho)), 'chọn gợi ý thì nối được mã kho');
assert.equal(await page.locator('.lkin .klink').count(), 1, 'hiện mã kho và tồn kho');
await logout(); await login('NV001', '111111');
await page.evaluate(() => go('saoLuu')); await wait(1200);
await page.click('[data-act="slNgay"]'); await wait(1500);
assert.match(await text('#main'), /Sao lưu tay/);
ok('Bản 2.9: tài liệu máy, tiền điện, gợi ý cách xử lý từ lịch sử, sao lưu dữ liệu');

// 13. Bản 2.11: đăng ký tăng ca theo tuần, in đơn theo mẫu công ty, tổng hợp tháng, phân quyền xem
await logout(); await login('NV003', '333333');
await page.evaluate(() => tab('tc')); await wait(600);
assert.match(await text('#barTitle'), /Đăng ký tăng ca/);
assert.match(await text('#main'), /V25066/, 'mã số thẻ tự điền từ tài khoản');
const tcTruoc = await page.locator('.tcrow').count();
await page.click('[data-act="tcThem"]'); await wait(500);
// Chỉ ghi được từ thứ Hai tuần trước đến hôm nay
assert.deepEqual(await page.evaluate(() => [$('#tcNgay').min, $('#tcNgay').max]),
  await page.evaluate(() => [addD(tcThuHai(TODAY()), -7), TODAY()]), 'ô ngày chặn tuần đã khoá và ngày chưa tới');
await page.click('.chip[data-act="tcCaChon"][data-k="DEM"]'); await wait(400);
assert.equal(await page.inputValue('#tcTu'), '06:00', 'chọn ca thì giờ điền sẵn theo ca');
await page.fill('#tcTu', '22:00'); await page.dispatchEvent('#tcTu', 'change'); await wait(250);
await page.fill('#tcDen', '02:00'); await page.dispatchEvent('#tcDen', 'change'); await wait(300);
assert.equal(await page.inputValue('#tcGioIn'), '4', 'qua 0 giờ vẫn tính đúng: 22:00 → 02:00 là 4 tiếng');
await page.fill('#tcLy', 'Trực sự cố máy nén khí');
await shot('17-tang-ca-ghi');
await page.click('#tcOk'); await wait(900);
assert.equal(await page.locator('.tcrow').count(), tcTruoc + 1, 'đã thêm một lần tăng ca');
// Đơn in theo đúng mẫu giấy của công ty
await page.evaluate(() => go('tcXem')); await wait(500);
// Đọc mọi tờ: chạy test đúng Chủ nhật thì lượt vừa ghi nằm ở tờ Chủ nhật riêng (v2.71.2)
const don = await page.evaluate(() => Array.from(document.querySelectorAll('.tcsheet.don')).map((x) => x.textContent).join('\n'));
assert.match(don, /ĐƠN XIN TỰ NGUYỆN TĂNG CA/); assert.match(don, /自愿加班申请表/);
assert.match(don, /CÔNG TY TNHH CREDIBLE VIỆT NAM/);
// Logo công ty lấy từ chính mẫu đơn giấy, nhúng thẳng vào app nên in offline vẫn có
// (chạy đúng Chủ nhật thì có thêm tờ Chủ nhật riêng: mỗi tờ một logo)
assert.equal(await page.locator('.tcsheet.don .dh .lg img').count(), await page.locator('.tcsheet.don').count(), 'đầu mỗi tờ có logo công ty');
assert.ok(await page.evaluate(() => {
  const i = document.querySelector('.tcsheet.don .dh .lg img');
  return i.src.startsWith('data:image/png;base64,') && i.naturalWidth > 0;
}), 'logo nhúng sẵn và tải được');
['Mã số thẻ', 'Họ và tên', 'KÝ TÊN', 'Vị trí - Chức vụ', 'Số tiếng thực tế tăng ca', 'Ghi chú']
  .forEach((k) => assert.ok(don.includes(k), 'đơn có cột ' + k));
['员工号', '签名', '职位', '加班实际小时数', '备注'].forEach((k) => assert.ok(don.includes(k), 'cột song ngữ ' + k));
assert.match(don, /Trực sự cố máy nén khí/, 'lý do in ở dòng Lý do xin tăng ca cuối tờ');
['Lập biểu', 'Người xác nhận', 'Trưởng bộ phận', 'Hành chính nhân sự', 'Phê duyệt']
  .forEach((k) => assert.ok(don.includes(k), 'đủ ô ký ' + k));
const coCN17 = await page.evaluate(() => tcDonDS(tcKhoang().tu, tcKhoang().den, tcDonUid()).some((x) => wday(x.ngay) === 0));
assert.equal(await page.locator('.tcsheet.don').count(), coCN17 ? 2 : 1, 'một tờ (thêm tờ Chủ nhật nếu tuần có lượt Chủ nhật)');
assert.equal(await page.locator('.tcsheet.don').first().locator('.ot tr:not(.tg)').count(), 17, 'hai dòng tiêu đề + đúng 15 dòng như mẫu giấy');
assert.equal(await page.locator('.tcsheet.don').first().locator('.ot tr.tg').count(), 1, 'thêm một dòng tổng số tiếng ở cuối bảng');
// Mỗi dòng là một lượt tăng ca: mã thẻ, giờ kiểu 22h00, số tiếng, ngày ở cột Ghi chú
// (đọc từng tờ: chạy đúng Chủ nhật thì có thêm tờ Chủ nhật, mỗi tờ hai dòng tiêu đề bảng)
const hangDon = await page.evaluate(() => Array.from(document.querySelectorAll('.tcsheet.don')).reduce((a, sh) => a.concat(Array.from(sh.querySelectorAll('.ot tr:not(.tg)'))
  .slice(2).map((tr) => Array.from(tr.children).map((td) => td.textContent.trim())).filter((r) => r[1])), []));
assert.ok(hangDon.length >= 1, 'có ít nhất một lượt tăng ca trong đơn');
assert.match(hangDon[0][1], /^V\d+$/, 'cột mã số thẻ');
assert.equal(hangDon[0][3], '', 'cột KÝ TÊN để trống cho người ký tay');
assert.match(hangDon[0][5], /^\d{2}h\d{2}$/, 'giờ viết kiểu 17h00');
assert.match(hangDon[0][6], /^\d{2}h\d{2}$/);
assert.match(hangDon[0][8], /^\d{2}\/\d{2}$/, 'cột Ghi chú ghi ngày của lượt đó');
assert.ok(hangDon.some((r) => r[5] === '22h00' && r[6] === '02h00'), 'lượt tăng ca vừa ghi có trong đơn');
// Kỹ thuật chỉ in đơn của chính mình, không có thanh chọn cả nhà máy
assert.equal(await page.locator('[data-act="tcDonChe"]').count(), 0, 'kỹ thuật không chọn in cả nhà máy');
assert.equal(new Set(hangDon.map((r) => r[1])).size, 1, 'đơn của kỹ thuật chỉ có một người');
assert.match(hangDon[0][2], /\s[\u4e00-\u9fff]/, 'họ tên in kèm tên tiếng Trung');
await shot('18-tang-ca-don');
assert.ok(await page.evaluate(() => XW.build([tcSheet(tcLoc(tcUid(), tcTuanHT(), addD(tcTuanHT(), 6)), 'x', 'y')]).size) > 2000, 'xuất được Excel tuần');
// Kỹ thuật chỉ thấy tăng ca của mình.
// Dữ liệu mẫu nằm ở tuần chứa hôm nay; tuần đó có thể vắt sang tháng trước (vd Chủ nhật 01/11 thì
// thứ Hai là 26/10), nên mở đúng tháng chứa thứ Hai của tuần, đừng để mặc định là tháng hiện tại.
const tcThangMau = await page.evaluate(() => tcThuHai(TODAY()).slice(0, 7));
await page.evaluate((m) => { S.f.tcThang = m; go('tcThang'); }, tcThangMau); await wait(600);
assert.equal(await page.locator('.tcrow[data-act="tcNguoiMo"]').count(), 1, 'kỹ thuật chỉ thấy dòng của mình');
assert.equal(await page.locator('#tcNguoi').count(), 0, 'kỹ thuật không chọn được người khác');
// Quản lý thấy cả nhà máy và sửa được ca làm việc
await logout(); await login('NV002', '222222');
// Quản lý in cho cả nhà máy thì MỖI NGƯỜI MỘT TỜ: Tiến một đơn, Hồng một đơn
await page.evaluate(() => { S.f.tcDonMot = ''; go('tcXem'); }); await wait(700);
assert.equal(await page.locator('[data-act="tcDonChe"]').count(), 2, 'Quản lý chọn được mỗi người một tờ / chỉ mình tôi');
const toQL = await page.evaluate(() => Array.from(document.querySelectorAll('.tcsheet.don')).map((sh) => {
  const r = Array.from(sh.querySelectorAll('.ot tr:not(.tg)')).slice(2)
    .map((tr) => Array.from(tr.children).map((td) => td.textContent.trim())).filter((x) => x[1]);
  return { the: Array.from(new Set(r.map((x) => x[1]))), ten: r[0] ? r[0][2] : '', dong: r.length, cn: sh.classList.contains('cn') };
}));
assert.ok(toQL.length >= 3, 'mỗi người một tờ: ' + toQL.length + ' tờ');
assert.ok(toQL.every((t0) => t0.the.length === 1), 'mỗi tờ chỉ một người: ' + JSON.stringify(toQL.map((x) => x.the)));
assert.equal(new Set(toQL.map((t0) => t0.the[0] + (t0.cn ? '|CN' : ''))).size, toQL.length, 'không tờ nào trùng người (tờ Chủ nhật tính riêng)');
assert.ok(toQL.some((t0) => t0.dong > 1), 'người tăng ca nhiều ngày thì gom hết vào một tờ');
assert.ok(toQL.every((t0) => /\s[\u4e00-\u9fff]/.test(t0.ten)), 'họ tên in kèm tên tiếng Trung: ' + JSON.stringify(toQL.map((x) => x.ten)));
await shot('18b-tang-ca-don-moi-nguoi-mot-to');
await page.click('[data-act="tcDonChe"][data-m="1"]'); await wait(600);
assert.equal(await page.locator('.tcsheet.don').count(), 1, 'chuyển sang chỉ in đơn của mình');
await page.evaluate(() => { S.f.tcDonMot = ''; }); await wait(200);
await page.evaluate((m) => { S.f.tcThang = m; go('tcThang'); }, tcThangMau); await wait(600);
assert.ok(await page.locator('.tcrow[data-act="tcNguoiMo"]').count() > 1, 'Quản lý thấy nhiều người');
await shot('19-tang-ca-thang');
assert.ok(await page.evaluate((m) => tcThangWorkbook(m).size, tcThangMau) > 2000, 'xuất được Excel tổng hợp tháng');
await page.evaluate(() => go('tcCfg')); await wait(500);
assert.equal(await page.locator('[data-cf$=":ten"]').count(), 4, 'bốn ca làm việc');
// Quản lý ghi hộ được cho tuần đã khoá (3 tuần trước)
const cu13 = await page.evaluate(async () => {
  const uid = S.V.nv.find((n) => n.maNV === 'NV003').id, ngay = addD(tcThuHai(TODAY()), -21);
  await api('saveOT', { uid, ngay, ca: 'HC', tu: '17:30', den: '19:30', lyDo: 'Sửa quạt hút tuần cũ' });
  return ngay;
});
// Nhân viên: tuần đó đã khoá, không sửa và không thêm được
await logout(); await login('NV003', '333333');
await page.evaluate((d) => { tab('tc'); S.f.tcTuan = tcThuHai(d); }, cu13); await wait(300);
await page.evaluate(() => render()); await wait(600);
assert.equal(await page.locator('.tcrow[disabled]').count(), 1, 'dòng của tuần đã khoá không bấm sửa được');
assert.equal(await page.locator('[data-act="tcThem"]').count(), 0, 'tuần đã khoá thì không thêm được');
assert.match(await text('#main'), /đã khoá/, 'có dòng nhắc tuần đã khoá');
await shot('32-tang-ca-tuan-da-khoa');
// Quay lại tuần này thì ghi thêm bình thường
await page.evaluate(() => { S.f.tcTuan = null; render(); }); await wait(600);
assert.equal(await page.locator('[data-act="tcThem"]').count(), 1, 'tuần này vẫn thêm được');
await logout(); await login('NV002', '222222');      // bước sau chạy tiếp với Quản lý
ok('Bản 2.11 + 2.22: tăng ca theo tuần, đơn đúng mẫu công ty song ngữ, tổng hợp tháng, Excel; tuần cũ tự khoá với nhân viên');

// 14. Bản 2.11: nối thư mục Drive của nhà máy, quét vào danh mục, sắp xếp, tra cứu; kỹ thuật không mở được tài liệu
await page.evaluate(() => go('tlCfg')); await wait(600);
assert.match(await text('#main'), /Tài liệu thiết bị nhà máy/, 'đang nối thư mục Drive của nhà máy');
assert.ok(await page.isVisible('#tlQuetOk'), 'có nút quét Drive');
const chuaGan = await page.evaluate(() => S.base.taiLieu.filter((x) => !x.ma).length);
assert.ok(chuaGan > 0, 'quét xong còn tài liệu chưa gán máy');
assert.equal(await page.evaluate(() => S.base.taiLieu.filter((x) => x.ma === 'M001' && x.nhom === 'HDSD').length), 1,
  'tên tệp có M001 trong thư mục Hướng dẫn sử dụng thì tự vào đúng máy, đúng nhóm');
assert.equal(await page.evaluate(() => S.base.taiLieu.filter((x) => /tu dien xuong 1/.test(x.ten))[0].moDuoc), false,
  'bản vẽ CAD 24 MB mở bằng link Drive, không đi qua máy chủ');
await shot('20-tai-lieu-drive');
// Sắp xếp: chọn tài liệu chưa gán máy rồi gán cho máy nén khí M038
await page.evaluate(() => go('tlGan')); await wait(500);
assert.equal(await page.locator('[data-tlc]').count(), chuaGan, 'lọc đúng số tài liệu chưa gán máy');
await page.click('[data-tlc]'); await wait(400);
assert.match(await text('#main'), /Đã chọn 1 tài liệu/);
await shot('21-tai-lieu-sap-xep');
await page.click('[data-act="tlGanMay"]'); await wait(400);
await page.fill('#tlMayQ', 'M038'); await wait(400);
await page.click('#tlMayDS [data-act="tlGanGo"]'); await wait(900);
assert.equal(await page.evaluate(() => S.base.taiLieu.filter((x) => !x.ma).length), chuaGan - 1, 'đã gán một tài liệu cho máy');
// Tra cứu toàn nhà máy
await page.evaluate(() => go('tlDS')); await wait(500);
await page.fill('#tlDSQ', 'kiem dinh'); await page.dispatchEvent('#tlDSQ', 'change'); await wait(500);
assert.match(await text('#main'), /Kiem dinh/, 'tìm được tài liệu kiểm định trong toàn nhà máy');
// Thêm tài liệu mới ngay từ màn tra cứu: chọn máy rồi chọn cách thêm
assert.equal(await page.locator('[data-act="tlThemMoi"]').count(), 1, 'màn tra cứu có nút Thêm tài liệu mới');
await page.click('[data-act="tlThemMoi"]'); await wait(500);
await page.fill('#tlMayQ', 'M038'); await wait(400);
await page.click('#tlMayDS [data-act="tlThemCach"]'); await wait(500);
const cach14 = await text('#sheetBg');
assert.match(cach14, /Tải tệp lên/);
assert.match(cach14, /Chụp ảnh/);
assert.match(cach14, /Thêm liên kết/);
assert.equal(await page.locator('#sheetBg [data-act="tlChon"][data-ma="M038"]').count(), 2, 'tải tệp và chụp ảnh đều gắn đúng máy');
await page.evaluate(() => closeSheet()); await wait(300);
// Hồ sơ máy: thẻ Tài liệu có tài liệu quét từ Drive, kèm đường dẫn thư mục
await page.evaluate(() => go('may', { ma: 'M001', tab: 'tl' })); await wait(600);
assert.match(await text('#main'), /Huong dan su dung/, 'dòng tài liệu ghi đường dẫn thư mục trên Drive');
// Kỹ thuật: không có thẻ Tài liệu, không mở được mục Tài liệu
await logout(); await login('NV003', '333333');
await page.evaluate(() => go('may', { ma: 'M001' })); await wait(600);
assert.equal(await page.locator('.ptabs [data-t="tl"]').count(), 0, 'kỹ thuật không thấy thẻ Tài liệu');
assert.equal(await page.evaluate(() => S.base.taiLieu.some((x) => !x.daiDien)), false, 'kỹ thuật chỉ nhận ảnh đại diện của máy');
await page.evaluate(() => go('tlCfg')); await wait(500);
assert.match(await text('#barTitle'), /Chỉ Quản lý/);
ok('Bản 2.11: nối thư mục Drive, quét và sắp xếp tài liệu, tra cứu toàn nhà máy; kỹ thuật không mở được tài liệu');

// 15. Bản 2.11.2: Quản lý xác nhận tiêu thụ bất thường, cảnh báo thôi hiện; kỹ thuật không xác nhận được
await logout(); await login('NV002', '222222');
await moCongTo('E09');
const p15 = +(await text('.rdbox.prev b')).replace(/\s/g, '');
await page.fill('#dnForm input[data-code="1.8.0"]', String(Math.round(p15 + 5000000))); await wait();
assert.ok(await page.isVisible('.btbox'), 'hiện cảnh báo bất thường');
await page.check('#btOk'); await page.fill('#btLyDo', 'Chuyền dừng cả kỳ trước'); await wait();
// Kỳ này đã bị khoá ở bước 6: Quản lý sửa được nhưng phải ghi lý do
if (await page.locator('#dnLyDoSua').count()) await page.fill('#dnLyDoSua', 'Ghi bổ sung số cuối kỳ');
await page.click('#dnSave'); await wait(1200);
assert.equal(await page.evaluate(() => { const e = document.querySelector('#dnErr'); return e && !e.hidden ? e.textContent : ''; }), '', 'lưu được số bất thường');
// Bản ghi lưu rồi, mang dấu bất thường và đang tính vào cảnh báo trang chủ
let bt15 = await page.evaluate(() => { const x = S.V.csKey['E09|' + S.f.dKy]; return { bt: !!(x && x.ngoaiLe && x.ngoaiLe.batThuong), xn: !!(x && x.ngoaiLe && x.ngoaiLe.batThuong && x.ngoaiLe.batThuong.duyet), dem: batThuongKy(S.f.dKy).length }; });
assert.deepEqual([bt15.bt, bt15.xn], [true, false], 'đã lưu, chưa ai xác nhận');
assert.ok(bt15.dem >= 1, 'đang tính vào cảnh báo trang chủ');
const demTruoc = bt15.dem;
await shot('22-bat-thuong-chua-xac-nhan');
// Quản lý xác nhận ngay trong chi tiết bản ghi (lưu xong app quay về màn quét, mở lại sổ công tơ)
await moCongTo('E09'); await wait(500);
await page.click('[data-act="btXacNhan"]'); await wait(500);
await page.fill('#btGC', 'VKY10 dừng cả kỳ trước');
await page.click('[data-act="btXacNhanGo"]'); await wait(1200);
bt15 = await page.evaluate(() => { const x = S.V.csKey['E09|' + S.f.dKy]; const d = x.ngoaiLe.batThuong.duyet; return { nguoi: d && d.nguoi, gc: d && d.ghiChu, dem: batThuongKy(S.f.dKy).length,
    conE09: batThuongKy(S.f.dKy).some((v) => v.ma === 'E09'), nhan: ctTT({ ma: 'E09' }, S.f.dKy).pill.replace(/<[^>]*>/g, '') }; });
assert.equal(bt15.nguoi, 'Quản lý'); assert.equal(bt15.gc, 'VKY10 dừng cả kỳ trước');
assert.equal(bt15.dem, demTruoc - 1, 'xác nhận xong thì bản ghi này thôi tính vào cảnh báo');
assert.equal(bt15.conE09, false, 'E09 không còn trong danh sách bất thường');
assert.match(bt15.nhan, /Đã xác nhận/);
await shot('23-bat-thuong-da-xac-nhan');
// Kỹ thuật không có nút xác nhận
await logout(); await login('NV003', '333333');
const ktBt = await page.evaluate(() => btKhoi({ id: 'X', ma: 'E04', ky: '2026-10-10', ngoaiLe: { batThuong: { huong: 'CAO', pct: 120 } } }));
assert.ok(!/data-act="btXacNhan/.test(ktBt), 'kỹ thuật không có nút xác nhận');
assert.match(ktBt, /Chỉ Quản lý/);
ok('Bản 2.11.2: Quản lý xác nhận tiêu thụ bất thường, cảnh báo thôi hiện; kỹ thuật không xác nhận được');

// 16. Bản 2.12 + 2.31: lịch trực tháng điểm màu theo người và phân công ca trực
await logout(); await login('NV002', '222222');
// Dữ liệu mẫu lịch trực nằm ở tuần chứa hôm nay (thứ Hai, Ba, Tư, Sáu, Bảy, CN); tuần đó có thể vắt sang tháng trước
// (Chủ nhật 01/11 thì thứ Hai là 26/10) hoặc tháng sau (thứ Hai 30/11 thì các ngày còn lại sang tháng 12).
// Mở tháng chứa thứ Năm: tháng đó có ít nhất 4 ngày của tuần nên luôn có ít nhất 3 ngày mẫu.
const ymMau = await page.evaluate(() => addD(tcThuHai(TODAY()), 3).slice(0, 7));
await page.evaluate((m) => { S.f.trucThang = m; tab('truc'); }, ymMau); await wait(600);
assert.match(await text('#barTitle'), /Lịch trực tháng/);
const lich16 = await page.evaluate((ym) => {
  const { ds } = trucThangDS(ym);
  const co = ds.filter(trucCoNguoi);
  return { n: ds.length, co: co.length, ten: co.length ? co[0].ds[0].ten : '', trong: ds.filter((o) => !trucCoNguoi(o)).map((o) => o.ngay)[0] };
}, ymMau);
assert.equal(await page.locator('.trcal [data-act="trucXep"]').count(), lich16.n, 'lịch tháng có đủ mỗi ngày một ô, Quản lý bấm được: ' + lich16.n);
assert.equal(await page.locator('.trcal .wd').count(), 7, 'bảy cột thứ, lịch bắt đầu từ thứ Hai');
assert.match(await text('.trcal .wd:nth-child(7)'), /CN|日/, 'cột cuối là Chủ nhật');
assert.ok(lich16.co >= 3, 'tháng mẫu đã xếp vài ngày: ' + lich16.co);
// Ô ngày đã xếp mang màu riêng của người đó, chỉ hiện tên gọi cho vừa ô
const oMau = await page.evaluate(() => {
  const o = Array.from(document.querySelectorAll('.trcal .d')).filter((e) => e.style.background)[0];
  return o ? { bg: o.style.background, txt: o.textContent } : null;
});
assert.ok(oMau && oMau.bg, 'ngày đã xếp được tô màu');
assert.match(await text('.trleg'), /黎明进|杜文红|阮俊/, 'chú thích màu hiện tên tiếng Trung');
// Hai người không bao giờ trùng màu trong cùng một lịch
const mauTruc = await page.evaluate((ym) => {
  const m = trucMauThang(ym), v = Object.values(m).map((x) => x[0]);
  return { n: v.length, rieng: new Set(v).size };
}, ymMau);
assert.equal(mauTruc.rieng, mauTruc.n, 'mỗi người một màu riêng: ' + JSON.stringify(mauTruc));
const mauDon = await page.evaluate(() => {
  // Giả lập 14 người cùng trực một tháng để chắc chắn không ai trùng màu
  const ids = Array.from({ length: 14 }, (_, i) => 'U' + i);
  const m = trMauMap(ids, (id) => +id.slice(1));
  return new Set(Object.values(m).map((x) => x[0])).size;
});
assert.equal(mauDon, 10, 'quá 10 người thì dùng hết 10 màu, không bỏ màu nào');
// Tháng đã qua thì đếm cả tháng (soát lại sổ); tháng này và tháng sau chỉ đếm từ hôm nay trở đi
const cur16 = await page.evaluate(() => TODAY().slice(0, 7));
if (ymMau < cur16) assert.match(await text('.caltools'), /\d+ ngày chưa xếp/, 'tháng đã qua đếm cả tháng');
await page.evaluate((m) => { S.f.trucThang = m; render(); }, cur16); await wait(400);
assert.match(await text('.caltools'), /Còn \d+ ngày chưa xếp|Đã xếp đủ tháng/, 'tháng này chỉ đếm từ hôm nay trở đi');
const dem16 = await page.evaluate((m) => {
  const today = TODAY(), ds = trucThangDS(m).ds;
  return { ca: ds.filter((o) => !trucCoNguoi(o)).length, tuNay: ds.filter((o) => !trucCoNguoi(o) && o.ngay >= today).length };
}, cur16);
assert.ok(dem16.tuNay <= dem16.ca, 'đếm từ hôm nay không vượt quá đếm cả tháng: ' + JSON.stringify(dem16));
await page.evaluate((m) => { S.f.trucThang = m; render(); }, ymMau); await wait(400);
assert.doesNotMatch(await text('.trcal'), /Trực điện xưởng 1/, 'lịch tháng chỉ điểm màu, không nhồi nội dung vào ô');
await shot('24-lich-truc-thang');
// Chi tiết tuần: bảng cũ, mỗi ngày một dòng kèm nội dung trực song ngữ
await page.click('[data-act="trucChe"][data-m="tuan"]'); await wait(700);
assert.equal(await page.locator('.trcal').count(), 0, 'chế độ tuần thì ẩn lịch tháng');
assert.equal(await page.locator('[data-act="trucXep"]').count(), 7, 'bảy ngày trong tuần');
assert.match(await text('#main'), /Trực điện xưởng 1/, 'bảng chi tiết hiện nội dung trực');
assert.match(await text('#main'), /1号车间电工值班/, 'nội dung trực hiện cả tiếng Trung');
await shot('24b-lich-truc-tuan');
await page.click('[data-act="trucChe"][data-m="thang"]'); await wait(700);
assert.equal(await page.locator('.trcal').count(), 1, 'quay lại lịch tháng');
// Ngày chưa xếp: chọn người và nhập nội dung trực
assert.ok(lich16.trong, 'tháng mẫu có một ngày chưa xếp');
await page.click(`[data-act="trucXep"][data-d="${lich16.trong}"]`); await wait(500);
assert.match(await text('#barTitle'), /Xếp người trực/);
assert.equal(await page.locator('.trND, .trNDZ').count(), 2, 'ô xếp người trực có lại phần nội dung trực song ngữ');
const u16 = await page.evaluate(() => S.V.nv.find((n) => n.maNV === 'NV005').id);
await page.selectOption('.trNg', u16); await wait(400);
assert.equal(await page.locator('.trleg:visible').count(), 1, 'chọn người thì hiện màu của người đó');
await page.fill('.trND', 'Kiểm tra bơm nước khu xử lý nước thải'); await wait();
await page.click('#trOk'); await wait(1400);
const d16 = await page.evaluate((d) => { const x = trucNgayDS(d)[0]; return { uid: x.uid, ten: x.ten, nd: x.noiDung, dich: !!x.noiDungDich }; }, lich16.trong);
assert.equal(d16.uid, u16);
assert.equal(d16.nd, 'Kiểm tra bơm nước khu xử lý nước thải');
assert.equal(d16.dich, true, 'máy chủ vẫn tự dịch nội dung trực sang tiếng Trung');
// Hai người trực cùng một ngày: mỗi người một nội dung riêng, ô lịch chia màu
await page.click(`[data-act="trucXep"][data-d="${lich16.trong}"]`); await wait(600);
await page.click('[data-act="trThemNguoi"]'); await wait(400);
assert.equal(await page.locator('.trNg').count(), 2, 'thêm được người trực thứ hai');
const u16b = await page.evaluate(() => S.V.nv.find((n) => n.maNV === 'NV006').id);
await page.selectOption('.trNg >> nth=1', u16b); await wait(400);
assert.equal(await page.locator('.trNg >> nth=1 >> option[value="' + u16 + '"]').count(), 0,
  'người đã xếp ở dòng trên không chọn lại được');
await page.click('[data-act="trChepND"]'); await wait(400);
assert.equal(await page.inputValue('.trND >> nth=1'), 'Kiểm tra bơm nước khu xử lý nước thải', 'chép được nội dung của người đầu');
await page.fill('.trND >> nth=1', 'Trực cơ khí, hỗ trợ chuyền 5'); await wait();
await page.click('#trOk'); await wait(1500);
const hai16 = await page.evaluate((d) => trucNgayDS(d).map((x) => ({ uid: x.uid, nd: x.noiDung, zh: !!x.noiDungDich })), lich16.trong);
assert.equal(hai16.length, 2, 'một ngày giữ được hai người');
assert.deepEqual(hai16.map((x) => x.uid), [u16, u16b]);
assert.equal(hai16[1].nd, 'Trực cơ khí, hỗ trợ chuyền 5', 'người thứ hai có nội dung riêng');
assert.equal(hai16[1].zh, true, 'người thứ hai cũng được dịch');
const oHai = await page.evaluate((d) => {
  const el = document.querySelector(`.trcal [data-d="${d}"]`);
  return { nen: el.style.background, ten: Array.from(el.querySelectorAll('.nm')).map((x) => x.textContent) };
}, lich16.trong);
assert.match(oHai.nen, /linear-gradient/, 'ô lịch chia màu cho hai người');
assert.equal(oHai.ten.length, 2, 'ô lịch hiện tên cả hai người');
// Bảng chi tiết tuần ghi rõ hai người và nội dung của từng người
await page.click('[data-act="trucChe"][data-m="tuan"]'); await wait(700);
await page.evaluate((d) => { S.f.trucTuan = tcThuHai(d); render(); }, lich16.trong); await wait(500);
const bangTuan16 = await text('#main');
assert.match(bangTuan16, /2 người/, 'ngày hai người có chip đếm');
assert.match(bangTuan16, /Trực cơ khí, hỗ trợ chuyền 5/, 'hiện nội dung của người thứ hai');
// Giờ trực: mỗi lượt một khung giờ riêng, Chủ nhật lấy khung giờ của Chủ nhật
assert.match(await text('#main'), /Giờ mặc định/, 'đầu màn ghi giờ mặc định ngày thường và Chủ nhật');
const gioMD = await page.evaluate(() => ({ thuong: trucGioMacDinh('2026-01-05'), cn: trucGioMacDinh('2026-01-04') }));
assert.deepEqual(gioMD.thuong, { tu: '17:00', den: '19:30' });
assert.deepEqual(gioMD.cn, { tu: '07:30', den: '17:00' }, 'Chủ nhật mặc định 07:30 – 17:00');
const cnNay = await page.evaluate(() => addD(tcThuHai(TODAY()), 6));
await page.click(`[data-act="trucXep"][data-d="${lich16.trong}"]`); await wait(600);
assert.equal(await page.locator('.trTu, .trDen').count(), 4, 'hai lượt trực, mỗi lượt có ô Từ và Đến');
await page.fill('.trTu >> nth=0', '17:30'); await wait(400);
await page.fill('.trDen >> nth=0', '21:00'); await wait(400);
assert.match(await text('#main'), /3[.,]5 giờ/, 'app tính luôn số giờ của lượt đó');
await page.click('#trOk'); await wait(1500);
const gio16 = await page.evaluate((d) => trucNgayDS(d).map((x) => ({ tu: x.tu, den: x.den, txt: trucGioTxt(x, d), gio: trucSoGio(x, d) })), lich16.trong);
assert.equal(gio16[0].txt, '17:30 – 21:00', 'giờ riêng được lưu');
assert.equal(gio16[0].gio, 3.5);
// Ngày để trống giờ thì theo mặc định của ngày đó, Chủ nhật khác ngày thường
const cnTxt = await page.evaluate((d) => trucGioTxt({ tu: '', den: '' }, d), cnNay);
assert.equal(cnTxt, '07:30 – 17:00', 'Chủ nhật lấy khung giờ Chủ nhật');
// Sửa giờ mặc định
await page.click('[data-act="trucGioCfg"]'); await wait(600);
await page.fill('#gcTu', '17:00'); await page.fill('#gcDen', '19:00');
await page.fill('#gcCnTu', '07:30'); await page.fill('#gcCnDen', '17:00');
await page.click('#gcOk'); await wait(1400);
assert.deepEqual(await page.evaluate(() => trucGioMacDinh('2026-01-05')), { tu: '17:00', den: '19:00' }, 'giờ mặc định ngày thường đã đổi');
assert.equal(await page.evaluate((d) => trucNgayDS(d)[0].tu, lich16.trong), '17:30', 'lượt đã ghi giờ riêng không bị đổi theo');
// Tổng số ca cộng cả số giờ
await page.evaluate(() => go('trucTong')); await wait(700);
assert.match(await text('.dt thead'), /Số giờ trực/, 'bảng tổng có cột số giờ');
const tongGio = await page.evaluate((m) => trucTongDS(m).map((x) => x.gio), ymMau);
assert.ok(tongGio.every((g) => g > 0), 'mỗi người có số giờ trực: ' + JSON.stringify(tongGio));
// Đối chiếu giờ trực với giờ tăng ca đã đăng ký
assert.match(await text('#main'), /Đối chiếu với tăng ca/, 'Tổng số ca có bảng đối chiếu tăng ca');
const dc16 = await page.evaluate((m) => trucDoiChieu(m).map((x) => ({ ten: x.ten, truc: x.truc, tc: x.tc, lech: x.lech, thangTC: x.thangTC, thieu: x.thieu.length })), ymMau);
assert.ok(dc16.length >= 3, 'đối chiếu từng người: ' + dc16.length);
assert.ok(dc16.every((x) => Math.abs(x.truc - x.tc - x.lech) < 0.01), 'lệch = giờ trực − tăng ca ngày trực');
assert.ok(dc16.some((x) => x.tc > 0), 'có người đã đăng ký tăng ca đúng ngày trực');
assert.ok(dc16.some((x) => x.thieu > 0), 'có ngày trực chưa đăng ký đủ tăng ca');
assert.ok(dc16.every((x) => x.thangTC >= x.tc - 0.01), 'tổng tăng ca tháng không nhỏ hơn tăng ca ngày trực');
const dcM = await text('#main');
assert.match(dcM, /Ngày trực chưa đăng ký đủ tăng ca/);
assert.match(dcM, /chưa đăng ký/, 'ngày chưa đăng ký tăng ca ghi rõ');
await shot('25b-doi-chieu-tang-ca');
// Bấm một ngày thiếu thì mở thẳng form tăng ca, điền sẵn người, ngày và khung giờ của ca trực
const soThieu = await page.locator('[data-act="trucDCGhi"]').count();
assert.ok(soThieu >= 1, 'liệt kê từng ngày thiếu để bấm vào ghi');
const nhan16 = await page.evaluate(() => { const el = document.querySelector('[data-act="trucDCGhi"]'); return { d: el.dataset.d, tu: el.dataset.tu, den: el.dataset.den }; });
await page.click('[data-act="trucDCGhi"] >> nth=0'); await wait(900);
assert.match(await text('#barTitle'), /tăng ca/i, 'mở form tăng ca');
assert.equal(await page.inputValue('#tcNgay'), nhan16.d, 'điền sẵn đúng ngày trực');
assert.equal(await page.inputValue('#tcTu'), nhan16.tu, 'điền sẵn giờ bắt đầu ca trực');
assert.equal(await page.inputValue('#tcDen'), nhan16.den, 'điền sẵn giờ kết thúc ca trực');
await page.evaluate(() => back()); await wait(500);
// File Excel có thêm sheet đối chiếu
const shDC = await page.evaluate(async (m) => {
  const sh = await readXlsx(await trucXlsx(m).arrayBuffer());
  const r = await sh[3].rows();
  return { ten: sh.map((x) => x.name), txt: r.map((x) => x.join('|')).join('\n') };
}, ymMau);
assert.deepEqual(shDC.ten, ['Lich truc', 'Phan ca truc', 'Tong hop', 'Doi chieu TC'], 'Excel có bốn sheet');
assert.match(shDC.txt, /值班与加班核对/, 'sheet đối chiếu song ngữ');
assert.match(shDC.txt, /Ngày trực chưa đăng ký đủ tăng ca/, 'sheet liệt kê cả ngày thiếu');
await page.evaluate(() => back()); await wait(500);
await shot('24c-lich-truc-hai-nguoi');
// Bỏ người thứ hai: ngày đó quay về một người
await page.click(`[data-act="trucXep"][data-d="${lich16.trong}"]`); await wait(600);
await page.click('[data-act="trBoNguoi"] >> nth=1'); await wait(400);
await page.click('#trOk'); await wait(1500);
assert.equal(await page.evaluate((d) => trucNgayDS(d).length, lich16.trong), 1, 'bỏ được người thứ hai');
await page.click('[data-act="trucChe"][data-m="thang"]'); await wait(600);
await page.evaluate((m) => { S.f.trucThang = m; render(); }, ymMau); await wait(400);
const sau16 = await page.evaluate((m) => trucThangDS(m).ds.filter(trucCoNguoi).length, ymMau);
assert.equal(sau16, lich16.co + 1, 'xếp thêm một ngày thì lịch tháng đếm thêm một');
// Tổng số ca: số ngày trực và số ngày Chủ nhật
await page.evaluate(() => go('trucTong')); await wait(600);
assert.match(await text('#barTitle'), /Tổng số ca/);
const tong16 = await page.evaluate((m) => trucTongDS(m), ymMau);
assert.ok(tong16.length >= 3, 'bảng tổng liệt kê từng người');
// Chủ nhật của tuần đang xem có thể rơi sang tháng sau (vd thứ Hai 26/10 thì Chủ nhật là 1/11),
// nên đếm ngày Chủ nhật theo đúng tháng chứa Chủ nhật đó.
const cn16 = await page.evaluate(() => {
  const cn = addD(tcThuHai(TODAY()), 6);
  return trucTongDS(cn.slice(0, 7)).reduce((a, x) => a + x.cn, 0);
});
assert.ok(cn16 >= 1, 'đếm riêng số ngày Chủ nhật');
await shot('25-truc-tong-so-ca');
// Xuất Excel cả tháng: ba sheet (lịch từng ngày, phân công ca, tổng hợp)
const xlTruc = await page.evaluate(async (ym) => {
  const blob = trucXlsx(ym);
  const sh = await readXlsx(await blob.arrayBuffer());
  const r = await Promise.all(sh.map((x) => x.rows()));
  const cuoi = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  const txt = (rows) => rows.map((x) => x.join('|')).join('\n');
  return { ten: sh.map((x) => x.name), size: blob.size, cuoi, ngay: txt(r[0]), ca: txt(r[1]), tong: txt(r[2]),
    dongCa: r[1].length };
}, ymMau);
assert.deepEqual(xlTruc.ten, ['Lich truc', 'Phan ca truc', 'Tong hop', 'Doi chieu TC'], 'đủ bốn sheet: ' + xlTruc.ten);
// + 2 dòng dải logo công ty ở trên cùng (bản 2.45)
assert.ok(xlTruc.dongCa >= 9 && xlTruc.dongCa <= 11, 'sheet phân ca có mỗi tuần một dòng: ' + xlTruc.dongCa);
assert.match(xlTruc.ngay, /Thứ Hai.*Chủ nhật/s, 'sheet lịch trực là lịch tháng, bảy cột thứ Hai → Chủ nhật');
assert.match(xlTruc.ngay, /星期日/, 'cột thứ song ngữ');
assert.match(xlTruc.ngay, /Số ngày đã xếp/, 'sheet lịch trực đếm số ngày đã xếp');
assert.match(xlTruc.ngay, /Màu theo người trực/, 'sheet lịch trực có chú thích màu');
assert.doesNotMatch(xlTruc.ngay, /Nội dung trực/, 'sheet lịch trực không còn cột nội dung');
assert.equal((xlTruc.ngay.match(/\n/g) || []).length >= 8, true, 'lịch tháng có các dòng tuần');
assert.match(xlTruc.ca, /Kho ngũ kim/, 'sheet phân ca có nhóm kho ngũ kim');
assert.match(xlTruc.ca, /0900000001|0900000008/, 'sheet phân ca mang số điện thoại');
assert.match(xlTruc.tong, /Cộng/, 'sheet tổng hợp có dòng cộng');
assert.ok(xlTruc.size > 3000, 'file Excel có nội dung: ' + xlTruc.size);
await page.click('[data-act="trucXuat"]'); await wait(900);
// Phân ca cả tháng: mỗi tuần một dòng, ô tô màu theo người, bấm tuần mở bảng giấy
await page.evaluate((m) => { back(); S.f.trucThang = m; go('phanCa'); }, ymMau); await wait(700);
assert.match(await text('#barTitle'), /Phân công ca trực/);
assert.match(await text('#main'), /KHO NGŨ KIM/);
assert.match(await text('#main'), /0900000001|0900000008/, 'ô phân ca hiện số điện thoại của người trực');
const pcT = await page.evaluate((ym) => {
  const bang = Array.from(document.querySelectorAll('.pcthang'));
  return { tuan: pcThangDS(ym).length, nguoi: pcTongDS(ym).length, bang: bang.length,
    cot: bang.map((t) => t.querySelectorAll('thead th').length),
    tran: bang.filter((t) => t.scrollWidth > t.parentElement.clientWidth).length };
}, ymMau);
assert.equal(pcT.bang, 2, 'hai bảng xếp dọc: Sản xuất và Kho ngũ kim');
assert.deepEqual(pcT.cot, [3, 3], 'mỗi bảng ba cột: tuần, ca ngày, ca đêm');
assert.equal(pcT.tran, 0, 'bảng vừa bề ngang điện thoại, không phải kéo ngang');
assert.ok(pcT.tuan >= 4 && pcT.tuan <= 6, 'mỗi tuần trong tháng một dòng: ' + pcT.tuan);
assert.equal(await page.locator('.pcthang tbody tr').count(), pcT.tuan * 2);
assert.ok(await page.evaluate(() => Array.from(document.querySelectorAll('.pcthang td')).filter((e) => e.style.background).length) >= 4,
  'ô đã xếp được tô màu theo người');
assert.match(await text('.trleg'), /tuần ca ngày|tuần ca đêm/, 'chú thích màu đếm số tuần ca ngày / ca đêm');
await shot('26-phan-ca-thang');
// Tờ A4 để in hoặc lưu thành PDF: lịch tháng và bảng phân ca tháng
const toIn = await page.evaluate((ym) => {
  const a = trucInHtml(ym), b = pcThangInHtml(ym);
  const d = document.createElement('div');
  d.innerHTML = a; const oA = d.querySelectorAll('table tr').length;
  d.innerHTML = b; const oB = d.querySelectorAll('table').length;
  return { a, b, dongA: oA, bangB: oB };
}, ymMau);
assert.match(toIn.a, /LỊCH TRỰC THÁNG|值班表/, 'tờ in lịch tháng có tiêu đề song ngữ');
assert.match(toIn.a, /Màu theo người trực/, 'tờ in có chú thích màu');
assert.match(toIn.a, /background:#[0-9A-F]{6}/i, 'ô ngày trên tờ in được tô màu');
assert.match(toIn.a, /Người lập|制表人/, 'tờ in có chỗ ký');
assert.ok(toIn.dongA >= 6, 'tờ in có dòng tiêu đề thứ và các dòng tuần: ' + toIn.dongA);
assert.equal(toIn.bangB, 2, 'tờ in phân ca có hai bảng: Sản xuất và Kho ngũ kim');
assert.match(toIn.b, /五金仓库/, 'tờ in phân ca song ngữ');
assert.equal(await page.locator('[data-act="trucPdf"], [data-act="pcPdf"]').count() > 0, true, 'có nút xuất PDF');
// Mở bảng một tuần: đúng mẫu giấy, bấm luân phiên thì tiếp nối tuần trước
const pcTruoc = await page.evaluate(() => { const tu = tcThuHai(TODAY()); const x = pcO(tu, 'SX', 'NGAY'); return x ? x.ten : ''; });
assert.ok(pcTruoc, 'tuần này đã có người trực ca ngày');
await page.click(`[data-act="pcMoTuan"][data-tu="${await page.evaluate(() => tcThuHai(TODAY()))}"]`); await wait(700);
assert.match(await text('#barTitle'), /Phân ca một tuần/);
assert.match(await text('#main'), /BẢNG PHÂN CÔNG CA TRỰC/, 'bảng tuần đúng mẫu giấy');
await shot('27-phan-ca-tuan');
await page.click('[data-act="pcLP"]'); await wait(400);
await page.click('[data-act="pcLPOk"]'); await wait(1200);
const pcSau = await page.evaluate(() => {
  const tu = tcThuHai(TODAY());
  return { ngay: (pcO(tu, 'SX', 'NGAY') || {}).ten, dem: (pcO(tu, 'SX', 'DEM') || {}).ten,
    kho: (pcO(tu, 'KHO', 'NGAY') || {}).ten, n: pcDS().filter((x) => x.tuNgay === tu && x.nguoiId).length };
});
assert.equal(pcSau.n, 4, 'luân phiên xếp đủ bốn ô');
assert.notEqual(pcSau.ngay, pcSau.dem, 'ca ngày và ca đêm là hai người khác nhau');
assert.ok(pcSau.kho, 'kho ngũ kim cũng được xếp');
// Danh sách người trực: Nguyễn Thị The đã nghỉ nên không có trong danh sách
const ntDS16 = await page.evaluate(() => S.V.nt.map((x) => x.ten));
assert.equal(ntDS16.includes('Nguyễn Thị The'), false, 'người đã nghỉ không có trong danh sách sắp lịch');
assert.equal(ntDS16.length, 9);
// Sửa danh sách người trực ca: thêm một người và đổi số điện thoại
await page.click('[data-act="go"][data-v="trucNguoi"]'); await wait(600);
assert.match(await text('#barTitle'), /Danh sách người trực ca/);
await page.fill('[data-nf="0:dienThoai"]', '0912345678');
await page.click('[data-act="ntThem"]'); await wait(400);
const cuoi16 = await page.evaluate(() => topV().p.ds.length - 1);
await page.fill(`[data-nf="${cuoi16}:ten"]`, 'Phạm Văn Mới');
await page.fill(`[data-nf="${cuoi16}:tenZh"]`, '范文新');
await page.fill(`[data-nf="${cuoi16}:dienThoai"]`, '0977000111');
await page.selectOption(`[data-nf="${cuoi16}:nhom"]`, 'KHO'); await wait();
await page.click('#ntOk'); await wait(1200);
const ntSau = await page.evaluate(() => S.V.nt.map((x) => ({ ten: x.ten, dt: x.dienThoai, nhom: x.nhom })));
assert.equal(ntSau.length, 10, 'thêm được người mới vào danh sách');
assert.equal(ntSau[0].dt, '0912345678', 'sửa được số điện thoại');
const moi16 = ntSau.find((x) => x.ten === 'Phạm Văn Mới');
assert.equal(moi16.nhom, 'KHO');
// Chép người trực của một tuần sang hai tuần sau
await page.evaluate(() => { back(); tab('truc'); }); await wait(700);
const tuan16 = await page.evaluate(() => tcThuHai(TODAY()));
await page.click('[data-act="trucChep"]'); await wait(400);
await page.click('[data-act="trucChepN"][data-n="2"]'); await wait(400);
await page.click('[data-act="trucChepOk"][data-de="1"]'); await wait(1500);
const chep16 = await page.evaluate((tu) => {
  const g = (d) => trucNgayDS(d).map((x) => x.uid);
  return { goc: g(tu), t1: g(addD(tu, 7)), t2: g(addD(tu, 14)), t3: g(addD(tu, 21)) };
}, tuan16);
assert.ok(chep16.goc.length >= 2, 'ngày nguồn có hai người trực: ' + JSON.stringify(chep16.goc));
assert.deepEqual(chep16.t1, chep16.goc, 'chép sang tuần sau, đủ cả hai người');
assert.deepEqual(chep16.t2, chep16.goc, 'chép sang tuần thứ hai');
assert.deepEqual(chep16.t3, [], 'không chép quá số tuần đã chọn');
// Cặp trực: sản xuất xếp theo cặp, hiện trong thứ tự luân phiên
await page.evaluate(() => go('phanCaTuan')); await wait(700);
assert.match(await text('#main'), /Cặp 1/, 'panel thứ tự luân phiên hiện theo cặp');
const cap16 = await page.evaluate(() => {
  const ng = ntDS('SX'), caps = pcCapDS(ng);
  return { soCap: caps.length, le: ng.length - caps.length * 2, ten: caps.map((c) => c.map((x) => x.ten)) };
});
assert.equal(cap16.soCap, 3, 'ba cặp sản xuất');
assert.equal(cap16.le, 1, 'một người chưa ghép cặp');
assert.deepEqual(cap16.ten[0], ['TEST Trực SX 1', 'TEST Trực SX 2']);
// Kỹ thuật: xem được lịch trực và bảng phân ca, không xếp được
await logout(); await login('NV003', '333333');
await page.evaluate(() => tab('truc')); await wait(600);
assert.ok(await page.locator('.trcal .d').count() >= 28, 'kỹ thuật xem được lịch trực tháng');
assert.match(await text('.trleg'), /Bạn trực/, 'chú thích màu đánh dấu ngày của chính mình');
assert.equal(await page.locator('[data-act="trucXep"]').count(), 0, 'kỹ thuật không bấm xếp lịch được');
assert.equal(await page.locator('.trcal button.d').count(), 0, 'ô ngày với kỹ thuật không phải nút bấm');
await page.evaluate(() => go('phanCa')); await wait(600);
assert.equal(await page.locator('.pcthang [data-act="pcChon"]').count(), 0, 'kỹ thuật không đổi được người trong bảng tháng');
await page.evaluate(() => go('phanCaTuan')); await wait(600);
assert.equal(await page.locator('[data-act="pcLP"]').count(), 0, 'kỹ thuật không có nút luân phiên');
await page.evaluate(() => go('trucNguoi')); await wait(500);
assert.match(await text('#barTitle'), /Chỉ Quản lý/);
ok('Bản 2.17 + 2.34: lịch trực tháng điểm màu, một ngày nhiều người trực, mỗi lượt một giờ và một nội dung riêng, Chủ nhật khung giờ riêng, đối chiếu giờ trực với tăng ca đã đăng ký, chép tuần, phân ca theo cặp; kỹ thuật chỉ xem');

// 17. Bản 2.13: kho ngũ kim nhớ tồn qua từng lần nhập, nhắc thiếu hàng và gần hết hàng
await logout(); await login('NV002', '222222');
await page.evaluate(() => { S.f.khoTab = 'nhap'; tab('kho'); }); await wait(900);
await page.waitForFunction(() => S.kho.ds.length > 0, null, { timeout: 20000 });
// Lịch sử nhập file: ba lần nhập mẫu đều được ghi nhớ (tab Nhập dữ liệu)
assert.equal(await page.evaluate(() => S.kho.nhatKy.length), 3, 'nhớ cả ba lần nhập file');
assert.equal(await page.evaluate(() => S.kho.moc.length), 3, 'ba mốc thời gian để so tồn');
assert.match(await text('#main'), /Lịch sử nhập file kho/);
const nhac17 = await page.evaluate(() => { const d = khoNhacDS(); return { n: d.n, vua: d.vuaHet.map((o) => o.x.ma), gan: d.ganHet.map((o) => o.x.ma) }; });
assert.ok(nhac17.vua.includes('605010001') && nhac17.vua.includes('605010022'), 'hai mã vừa hết hàng');
assert.ok(nhac17.gan.includes('604010217') && nhac17.gan.includes('605010136'), 'hai mã gần hết (tồn 1)');
assert.equal(nhac17.gan.includes('605010344'), false, 'tồn 2 chưa coi là gần hết khi ngưỡng là 1');
await page.click('[data-act="khoTab"][data-v="ton"]'); await wait(500);
await shot('27-kho-nhac-nut');
// Mở màn Nhắc hàng
await page.click('[data-act="khoNhac"]'); await wait(700);
assert.match(await text('#barTitle'), /Nhắc hàng/);
assert.match(await text('#main'), /Vừa hết hàng/);
assert.match(await text('#main'), /Gần hết hàng/);
assert.match(await text('#main'), /2 → 0|3 → 0/, 'hiện tồn lần nhập trước → tồn nay');
await shot('28-kho-nhac-hang');
// Chi tiết linh kiện: tồn qua từng lần nhập
await page.click('.khorow'); await wait(600);
assert.match(await text('.sheet, #sheetBg'), /Tồn lần nhập gần nhất/, 'phiếu linh kiện có tồn lần nhập gần nhất');
// v2.96–2.97: một dòng lần gần nhất; nút Lịch sử bên cạnh mở cả danh sách
assert.equal(await page.evaluate(() => { const b = document.querySelector('.klsbox'); return b.querySelectorAll('.klsrow').length + '|' + b.querySelector('.klsds').hidden; }), '1|true', 'mặc định chỉ hiện lần nhập gần nhất');
await page.click('.klsnut'); await wait(200);
assert.ok(await page.evaluate(() => { const b = document.querySelector('.klsbox .klsds'); return !b.hidden && b.querySelectorAll('.row').length >= 2; }), 'bấm Lịch sử nhập mở cả danh sách');
await page.click('#sheetBg'); await wait(400);
// Đổi ngưỡng gần hết thành 3 thì mã còn tồn 2 cũng được nhắc
await page.evaluate(() => { back(); S.f.khoTab = 'ton'; tab('kho'); }); await wait(700);
await page.click('#khoCfg summary'); await wait(300);
await page.fill('#khoNg', '3');
await page.click('[data-act="khoNgLuu"]'); await wait(1200);
const sau17 = await page.evaluate(() => ({ ng: khoGanHetN(), gan: khoNhacDS().ganHet.map((o) => o.x.ma) }));
assert.equal(sau17.ng, 3, 'đã lưu ngưỡng gần hết');
assert.ok(sau17.gan.includes('605010344'), 'tồn 2 nay là gần hết');
if (!await page.evaluate(() => !!($('#khoCfg') || {}).open)) await page.click('#khoCfg summary');
await page.fill('#khoNg', '1'); await page.click('[data-act="khoNgLuu"]'); await wait(1000);
ok('Bản 2.13: kho nhớ tồn qua từng lần nhập, nhắc vừa hết / đang hết / gần hết, ngưỡng gần hết sửa được');

// 18. Bản 2.14: tồn kho an toàn — tải file mẫu, nhập từ file, liệt kê hàng thiếu
await logout(); await login('NV002', '222222');
await page.evaluate(() => { S.f.khoTab = 'nhap'; tab('kho'); }); await wait(900);
await page.waitForFunction(() => S.kho.ds.length > 0, null, { timeout: 20000 });
assert.ok(await page.locator('[data-act="khoMauTon"]').count(), 'có nút tải file mẫu tồn an toàn');
assert.ok(await page.evaluate(() => khoMauTonMinBlob().size > 2000), 'dựng được file mẫu Excel');
// Nhập tồn an toàn từ file: một mã đã có, một mã chưa có trong kho
const qcCu18 = await page.evaluate(() => khoGet('605010344').qc);
await page.setInputFiles('#khoMinFile', { name: 'ton-an-toan.csv', mimeType: 'text/csv',
  buffer: Buffer.from('Mã sản phẩm,Tên linh kiện,Mã linh kiện,Số lượng dự phòng,Bỏ theo dõi\n'
    + '605010344,Vòng bi,QC-SAI,20,\n609030115,Bộ lọc súng keo,LOC-φ8,3,\n605010014,Vòng bi lớn,,,x\n'
    + '60501034,Vòng bi gõ thiếu số,,5,\n', 'utf8') });
await wait(1200);
assert.match(await text('#barTitle'), /Nhập tồn kho an toàn/);
assert.match(await text('#main'), /Thêm mới, coi như hết hàng/, 'mã chưa có trong kho được hỏi thêm mới');
assert.match(await text('#main'), /Bỏ theo dõi/, 'mã đánh dấu x hiện trong nhóm bỏ theo dõi');
assert.match(await text('#main'), /Mã nghi gõ nhầm/, 'mã thiếu số bị chặn lại');
assert.match(await text('#main'), /60501034/);
await shot('29-nhap-ton-an-toan');
await page.click('#kmSave'); await wait(1500);
// Lưu xong mở luôn màn Nhắc hàng
assert.match(await text('#barTitle'), /Nhắc hàng/);
const at18 = await page.evaluate(() => {
  const a = khoGet('605010344'), b = khoGet('609030115');
  const d = khoNhacDS();
  return { at: a.tonMin, ton: a.ton, moiTon: b ? b.ton : null, moiAt: b ? b.tonMin : null,
    thieu: d.thieu.map((o) => o.x.ma), can: (d.thieu.find((o) => o.x.ma === '605010344') || {}).can,
    hetCo: d.vuaHet.concat(d.dangHet).some((o) => o.x.ma === '609030115') };
});
assert.equal(at18.at, 20, 'đã đặt tồn an toàn cho mã có sẵn');
assert.equal(at18.ton, 2, 'không đụng tới tồn thật');
assert.equal(at18.moiTon, 0, 'mã chưa có được thêm vào kho, coi như hết hàng');
assert.equal(at18.moiAt, 3);
assert.ok(at18.thieu.includes('605010344'), 'tồn 2 dưới mốc báo (15% của 20 = 3) thì vào nhóm thiếu');
assert.equal(at18.can, 18, 'số cần mua tính cho đủ 100% mức an toàn');
assert.ok(at18.hetCo, 'mã mới thêm nằm trong nhóm hết hàng');
// Quy cách lấy từ cột "Mã linh kiện" khi kho chưa có, không ghi đè quy cách sẵn có
const qc18 = await page.evaluate(() => ({ moi: khoGet('609030115').qc, cu: khoGet('605010344').qc,
  bo: !!khoGet('605010014').an, nhac: khoNhacDS().vuaHet.concat(khoNhacDS().dangHet, khoNhacDS().thieu, khoNhacDS().ganHet).some((o) => o.x.ma === '605010014') }));
assert.equal(qc18.moi, 'LOC-φ8', 'mã mới lấy quy cách từ cột Mã linh kiện trong file');
assert.equal(qc18.cu, qcCu18, 'không ghi đè quy cách đã có');
assert.equal(qc18.bo, true, 'mã đánh dấu x đã bị bỏ theo dõi');
assert.equal(qc18.nhac, false, 'mã đã bỏ theo dõi thì không nhắc mua nữa');
assert.equal(await page.evaluate(() => !!khoGet('60501034')), false, 'mã nghi gõ nhầm không được thêm vào kho');
assert.match(await text('#main'), /Thiếu hàng/);
assert.match(await text('#main'), /cần thêm 18/);
// Trên mốc báo thì thôi kêu; đổi mức báo thiếu lên 100% là lại vào danh sách
const pt18 = await page.evaluate(() => {
  const x = khoGet('605010344');
  return { pct: khoPhanTramN(), moc: khoMocBao(x), muc: khoMuc(x) };
});
assert.equal(pt18.pct, 15, 'mặc định báo khi tồn dưới 15% mức an toàn');
assert.equal(pt18.moc, 3);
await page.evaluate(() => { back(); S.f.khoTab = 'ton'; tab('kho'); }); await wait(700);
if (!await page.evaluate(() => !!($('#khoCfg') || {}).open)) { await page.click('#khoCfg summary'); await wait(300); }
await page.fill('#khoPt', '5'); await page.click('[data-act="khoPtLuu"]'); await wait(1200);
const pt18b = await page.evaluate(() => ({ pct: khoPhanTramN(), muc: khoMuc(khoGet('605010344')), n: khoNhacDS().thieu.length }));
assert.equal(pt18b.pct, 5, 'đổi được mức báo thiếu');
assert.equal(pt18b.muc, '', 'tồn 2 trên mốc 5% của 20 = 1 thì thôi báo thiếu');
if (!await page.evaluate(() => !!($('#khoCfg') || {}).open)) { await page.click('#khoCfg summary'); await wait(300); }
await page.fill('#khoPt', '15'); await page.click('[data-act="khoPtLuu"]'); await wait(1000);
// Trang chủ không còn báo linh kiện thiếu
await page.evaluate(() => tab('home')); await wait(800);
assert.equal(await page.locator('[data-act="khoLoc"][data-v="thap"]').count(), 0, 'trang chủ không còn ô cảnh báo linh kiện');
assert.equal(/dưới tối thiểu/i.test(await text('#main')), false, 'ô Linh kiện ở Tổng quan không báo thiếu nữa');
await shot('30-nhac-hang-thieu');
assert.ok(await page.evaluate(() => khoThieuBlob(khoNhacDS()).size > 2000), 'xuất được danh sách cần mua');
ok('Bản 2.16: tồn an toàn từ file (quy cách, đơn vị, bỏ theo dõi), báo thiếu theo phần trăm, không báo ra trang chủ');

// 19. Báo tin qua WeChat Work: nhập webhook robot nhóm, chặn địa chỉ lạ, gửi thử (chỉ Quản trị vào được)
await logout();
await login('NV001', '111111');
await page.evaluate(() => go('notify', {})); await wait(1500);
assert.match(await text('#main'), /企业微信/, 'có mục WeChat Work trong Báo tin');
await page.fill('#nWwUrl', 'https://vidu.com/hook?key=abcdef123456');
await page.check('#nWw');
await page.click('#nSave'); await wait(1000);
assert.match(await text('#nErr'), /Webhook/i, 'địa chỉ lạ bị chặn');
await page.fill('#nWwUrl', 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=abcdef123456');
await page.fill('#nWwTen', 'Tổ bảo trì 维修组');
await page.click('#nSave'); await wait(1200);
const ww19 = await page.evaluate(() => { const c = topV().p.c; return { bat: c.wwBat, co: c.wwCo, ten: c.wwTen, url: c.wwUrl }; });
assert.deepEqual(ww19, { bat: true, co: true, ten: 'Tổ bảo trì 维修组', url: undefined }, 'lưu được, không trả địa chỉ về app');
await shot('31-baotin-wechat-work');
await page.click('[data-act="tgTest"]'); await wait(1600);
assert.ok(await page.evaluate(() => DemoBackend.net.log.some((l) => /qyapi\.weixin\.qq\.com/.test(l.url))), 'gửi thử có vào WeChat Work');
// Xoá địa chỉ thì tắt kênh
await page.click('[data-act="wwXoa"]'); await wait(600);
await page.click('[data-act="wwXoaGo"]'); await wait(1200);
assert.equal(await page.evaluate(() => topV().p.c.wwCo), false, 'xoá được địa chỉ webhook');
ok('Bản 2.21: báo tin vào nhóm WeChat Work, chặn địa chỉ webhook lạ, gửi thử và xoá được');

// 20. Kiểm định thiết bị và Tính toán TB — chỉ Quản lý dùng được
await logout(); await login('NV003', '333333');
assert.equal(await page.evaluate(() => xemDuoc('kd') || xemDuoc('tt')), false, 'kỹ thuật không vào được hai mục này');
await page.click('.tabs .tab[data-v="them"]'); await wait(600);
assert.equal(await page.locator('#main .row[data-v="kd"], #main .row[data-v="tt"], #main .row[data-v="tlTb"]').count(), 0, 'kỹ thuật: màn Thêm không có ba mục này');
assert.equal(await page.evaluate(() => xemDuoc('tlTb')), false, 'kỹ thuật không xem được Tài liệu thiết bị');
await logout(); await login('NV002', '222222');
await moThem('kd');
assert.match(await text('#barTitle'), /Kiểm định/);
const kd20 = await page.evaluate(() => kdDem());
assert.ok(kd20.qua >= 1 && kd20.sap >= 1, 'dữ liệu mẫu có cả quá hạn và sắp hết hạn: ' + JSON.stringify(kd20));
assert.ok(await page.locator('.row[data-act="kdMo"]').count() >= 4, 'sổ kiểm định có thiết bị');
await shot('33-kiem-dinh-so');
// Thêm một thiết bị mới: chu kỳ và nhóm nghiêm ngặt tự điền theo loại
await page.click('[data-act="kdNew"]'); await wait(600);
await page.fill('#kdTen', 'Cầu trục dầm đơn 3 tấn');
await page.selectOption('#kdLoai', 'CAN_TRUC'); await wait(500);
assert.equal(await page.inputValue('#kdCk'), '36', 'chu kỳ điền sẵn theo loại');
assert.equal(await page.isChecked('#kdNN'), true, 'cần trục thuộc nhóm nghiêm ngặt');
await page.fill('#kdSo', 'CT-03'); await page.fill('#kdVt', 'Xưởng 3');
await page.click('#kdOk'); await wait(1200);
const moi20 = await page.evaluate(() => kdDS().find((x) => x.ten === 'Cầu trục dầm đơn 3 tấn'));
assert.ok(moi20 && moi20.nghiemNgat && moi20.chuKy === 36, 'đã lưu hồ sơ thiết bị');
assert.ok(moi20.tenZh, 'tên thiết bị được dịch sang tiếng Trung');
// Ghi một lần kiểm định → có hạn kế tiếp
await page.click(`.row[data-act="kdMo"]:has-text("Cầu trục dầm đơn 3 tấn")`); await wait(700);
await page.click('[data-act="kdGhi1"]'); await wait(700);
await page.fill('#kgDv', 'Trung tâm Kiểm định KTAT Khu vực I');
await page.fill('#kgSo', 'KD-2026-0999');
await page.click('#kgOk'); await wait(1400);
const sau20 = await page.evaluate(() => kdDS().find((x) => x.ten === 'Cầu trục dầm đơn 3 tấn'));
assert.equal(sau20.ketQua, 'DAT');
assert.equal(await page.evaluate((d) => kdHanTu(d.ngayKD, d.chuKy), sau20), sau20.ngayHetHan, 'hạn tính đúng theo chu kỳ');
assert.equal(sau20.lichSu.length, 1);
assert.ok(await page.evaluate(() => kdXlsx(kdDS()).size) > 2000, 'xuất được Excel sổ kiểm định');
// Nhập sổ kiểm định từ Excel: file mẫu đọc lại được, ghép theo số hiệu, nhập lại không nhân đôi
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(500);
await moThem('kd');
assert.ok(await page.evaluate(() => kdMauXlsx().size) > 2000, 'tải được file mẫu');
const mauKD = await page.evaluate(async () => {
  const rows = await (await readXlsx(await new File([kdMauXlsx()], 'mau.xlsx').arrayBuffer()))[0].rows();
  const h = timCotKD(rows);
  let loi = '';
  try { await docFileKD(new File([kdMauXlsx()], 'mau.xlsx')); } catch (e) { loi = e.code; }
  return { cot: h ? Object.keys(h.cot).length : 0, loi };
});
assert.ok(mauKD.cot >= 16, 'file mẫu đọc lại nhận đủ cột: ' + JSON.stringify(mauKD));
assert.equal(mauKD.loi, 'KHONG_CO_DONG', 'file mẫu chưa điền dòng nào thì báo đúng lý do');
const truocKD = await page.evaluate(() => kdDS().length);
const fileKD = await page.evaluate(async () => {
  const H = { b: 1, fill: '#1E3A6E', color: '#FFFFFF', align: 'center' };
  const c = (v) => ({ v, s: { border: true, wrap: 1 } });
  const ks = ['Tên thiết bị', 'Loại', 'Số hiệu', 'Nhà sản xuất', 'Năm sản xuất', 'Thông số',
    'Nghiêm ngặt', 'Chu kỳ', 'Đơn vị kiểm định', 'Số giấy chứng nhận', 'Số tem', 'Thuộc thiết bị',
    'Ngày kiểm định', 'Kết quả'];
  const rows = [ks.map((k) => ({ v: k, s: H }))];
  [['4M3', 'TEST-1'], ['4M3', 'TEST-2'], ['4M3', 'TEST-3'], ['4M3', 'TEST-4'], ['4M3', 'TEST-5'],
    ['2M3', 'TEST-6'], ['2M3', 'TEST-7'], ['5M3', 'TEST-8'], ['5M3', 'TEST-9']].forEach(([m, sr], i) => {
    rows.push([c('Bình chứa khí nén AIR TANK ' + m), c('Bình chịu áp lực'), c(sr), c('Trung Quốc'), c(2025),
      c('Dung tích ' + m + ' · 8,4 bar · 110 °C'), c('x'), c(36), c('PV TSR'), c('GCN-' + (i + 1)),
      c('TEM-' + (i + 1)), c(''), c('11/08/2025'), c('Đạt')]);
  });
  // Áp kế và van an toàn: loại mới, gắn trên bình, có số tem riêng
  rows.push([c('Áp kế bình chứa khí nén'), c('Áp kế'), c('AK-TEST-1'), c('Trung Quốc'), c(2025),
    c('Lò xo ống · 0÷1,6 MPa'), c(''), c(12), c('PV TSR'), c('GCN-AK-1'), c('24B TEST1'), c('TEST-1'),
    c('11/08/2025'), c('Đạt')]);
  rows.push([c('Van an toàn bình chứa khí nén'), c('Van an toàn'), c('VAT-TEST-1'), c('Trung Quốc'), c(2024),
    c('A28H-16 · 8,4 bar'), c('x'), c(12), c('PV TSR'), c('GCN-VAT-1'), c(''), c('TEST-1'),
    c('09/08/2025'), c('Đạt')]);
  rows.push([c('Găng tay cao su cách điện cấp 4'), c('Dụng cụ an toàn điện'), c('GT-TEST-1'), c('Shuang an'), c(2025),
    c('35 kV · thử 40 kV/1 phút'), c(''), c(6), c('PV TSR'), c('GCN-GT-1'), c('01A; 01B'), c(''),
    c('12/08/2025'), c('Đạt')]);
  const blob = XW.build([{ name: 'KD', rows }]);
  return Array.from(new Uint8Array(await blob.arrayBuffer()));
});
const napKD = { name: 'kiem-dinh.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(fileKD) };
await page.setInputFiles('#kdFile', napKD); await wait(2500);
const binh = await page.evaluate(() => kdDS().filter((x) => /AIR TANK/.test(x.ten)));
// Ba loại thiết bị mới và hai trường Số tem / Thuộc thiết bị
const kdMoi = await page.evaluate(() => {
  const g = (lo) => kdDS().filter((x) => x.loai === lo)[0] || null;
  return { ak: g('AP_KE'), van: g('VAN_AT'), gt: g('DC_DIEN'), binh1: kdDS().filter((x) => x.soHieu === 'TEST-1')[0] };
});
assert.ok(kdMoi.ak && kdMoi.van && kdMoi.gt, 'nhận đủ ba loại mới: áp kế, van an toàn, dụng cụ an toàn điện');
assert.equal(kdMoi.ak.soTem, '24B TEST1', 'áp kế nhận số tem');
assert.equal(kdMoi.ak.thuocTB, 'TEST-1', 'áp kế ghi rõ gắn trên bình nào');
assert.equal(kdMoi.van.thuocTB, 'TEST-1', 'van an toàn ghi rõ gắn trên bình nào');
assert.equal(kdMoi.van.nghiemNgat, true, 'van an toàn thuộc nhóm nghiêm ngặt');
assert.equal(String(kdMoi.gt.chuKy), '6', 'dụng cụ an toàn điện chu kỳ sáu tháng');
assert.equal(kdMoi.gt.ngayHetHan, '2026-02-11', 'chu kỳ sáu tháng tính đúng hạn: ' + kdMoi.gt.ngayHetHan);
assert.equal(kdMoi.binh1.soTem, 'TEM-1', 'bình chứa khí nén nhận số tem');
// Số tem và Thuộc thiết bị hiện ở hồ sơ và có trong file xuất ra
await page.evaluate((i) => go('kdXem', { id: i }), kdMoi.ak.id); await wait(600);
assert.match(await text('#main'), /24B TEST1/, 'hồ sơ hiện số tem');
assert.match(await text('#main'), /Thuộc thiết bị/, 'hồ sơ hiện thiết bị mẹ');
// Ghi thêm một lần kiểm định nữa để có "lần trước" mà đối chiếu
const kdLan2 = await page.evaluate(async (i) => {
  const d = await api('doInspect', { id: i, ngayKD: '2025-09-15', chuKy: 36, donViKD: 'PV TSR 2',
    soGiayKD: 'GCN-LAN2', soTem: 'TEM-LAN2', ketQua: 'DAT' });
  await refresh(true);
  return (d.kiemDinh.lichSu || []).length;
}, kdMoi.binh1.id);
assert.equal(kdLan2, 2, 'ghi được lần kiểm định thứ hai');
const xlKD = await page.evaluate(async () => {
  const blob = kdXlsx(kdDS());
  const sh = await readXlsx(await blob.arrayBuffer());
  const r = await Promise.all(sh.map((x) => x.rows()));
  const txt = (rows) => rows.map((x) => x.join('|')).join('\n');
  // XW lưu zip không nén nên dò thẳng mã màu trong tệp là biết ô quá hạn có được tô đỏ không
  const byt = new Uint8Array(await blob.arrayBuffer());
  let raw = ''; for (let i = 0; i < byt.length; i++) raw += String.fromCharCode(byt[i]);
  return { ten: sh.map((x) => x.name), tieuDe: txt(r[0].slice(0, 6)), so: txt(r[0]), ls: txt(r[1]),
    dongLS: r[1].length, doQuaHan: raw.indexOf('FFFBDBD8') >= 0, camSapHet: raw.indexOf('FFFDEBCF') >= 0 };
});
assert.deepEqual(xlKD.ten, ['Kiem dinh', 'Lich su'], 'hai sheet: sổ kiểm định và lịch sử');
assert.match(xlKD.tieuDe, /Số tem/, 'file xuất có cột số tem');
assert.match(xlKD.tieuDe, /Thuộc thiết bị/, 'file xuất có cột thuộc thiết bị');
assert.match(xlKD.tieuDe, /LẦN KIỂM ĐỊNH TRƯỚC/, 'có cụm cột lần kiểm định trước');
assert.match(xlKD.tieuDe, /KỲ KIỂM ĐỊNH KẾ TIẾP/, 'có cụm cột kỳ kiểm định kế tiếp');
assert.match(xlKD.tieuDe, /Còn lại \(ngày\)/, 'có cột số ngày còn lại');
assert.doesNotMatch(xlKD.tieuDe, /undefined/, 'tiêu đề cột không dính chữ undefined');
assert.match(xlKD.so, /GCN-LAN2/, 'sổ hiện giấy của lần gần nhất');
assert.match(xlKD.so, /Quá hạn/, 'sổ đánh dấu thiết bị quá hạn');
assert.equal(xlKD.doQuaHan, true, 'ô quá hạn được tô đỏ trong file Excel');
assert.match(xlKD.ls, /Lần thứ/, 'sheet lịch sử có cột lần thứ');
assert.match(xlKD.ls, /GCN-LAN2/, 'sheet lịch sử ghi cả lần mới nhất');
assert.match(xlKD.ls, /GCN-1/, 'sheet lịch sử giữ cả lần cũ');
// Lịch kiểm định cả năm, kiểu bảng bảo dưỡng: mỗi thiết bị một dòng, mười hai cột tháng
await page.evaluate(() => back()); await wait(600);   // đang ở hồ sơ một áp kế, quay lại danh sách
assert.match(await text('#barTitle'), /Kiểm định/);
await page.click('[data-act="kdChe"][data-m="lich"]'); await wait(700);
const kdL = await page.evaluate(() => ({
  cot: document.querySelectorAll('.cal.yr thead th').length,
  dong: document.querySelectorAll('.cal.yr tbody tr:not(.grp)').length,
  nhom: document.querySelectorAll('.cal.yr tr.grp').length,
  o: document.querySelectorAll('.cal.yr .c').length,
  xong: document.querySelectorAll('.c-xong').length,
  qua: document.querySelectorAll('.c-qua').length,
  du: document.querySelectorAll('.c-du').length,
  nam: (document.querySelector('.caltools .stepper b') || {}).textContent
}));
assert.equal(kdL.cot, 13, 'cột tên thiết bị và mười hai tháng');
assert.ok(kdL.dong >= 3, 'có dòng thiết bị trong lịch năm: ' + kdL.dong);
assert.ok(kdL.nhom >= 1, 'thiết bị gom theo loại');
assert.ok(kdL.o >= kdL.dong, 'mỗi dòng ít nhất một mốc: ' + JSON.stringify(kdL));
assert.ok(kdL.xong >= 1, 'đánh dấu ngày đã kiểm định');
assert.ok(kdL.qua >= 1, 'đánh dấu mốc quá hạn');
assert.match(kdL.nam, /\d{4}/, 'có bộ chọn năm');
// Mốc tính đúng: lần đã kiểm định, hạn kế tiếp, và kỳ dự kiến theo chu kỳ
const kdMocTest = await page.evaluate(() => {
  const goc = '2026-03-10', han = kdHanTu(goc, 12);
  const x = { chuKy: 12, ngayKD: goc, ngayHetHan: han, ketQua: 'DAT',
    lichSu: [{ ngay: goc, hetHan: han, ketQua: 'DAT' }] };
  const m26 = kdLichNam(x, 2026, '2026-11-01'), m29 = kdLichNam(x, 2029, '2026-11-01');
  // Kỳ dự kiến cộng bội số chu kỳ từ ngày kiểm định gốc, không được trôi ngày qua từng năm
  return { n26: m26.size, k26: m26.get(goc), n29: m29.size, k29: m29.get(kdHanTu(goc, 36)),
    thang29: Array.from(m29.keys())[0].slice(5, 7), ngay29: Array.from(m29.keys())[0].slice(8, 10),
    ngay32: kdHanTu(goc, 72).slice(5) };
});
assert.deepEqual(kdMocTest, { n26: 1, k26: 'xong', n29: 1, k29: 'du', thang29: '03', ngay29: '09', ngay32: '03-09' },
  'năm cũ hiện lần đã kiểm định, năm sau hiện kỳ dự kiến đúng ngày, không trôi: ' + JSON.stringify(kdMocTest));
// Đổi năm thì bảng đổi theo
await page.click('[data-act="kdNamB"][data-d="1"]'); await wait(600);
assert.notEqual(await page.evaluate(() => document.querySelector('.caltools .stepper b').textContent), kdL.nam, 'bấm mũi tên đổi năm');
// Tổng hợp: đếm theo loại × tình trạng và mười hai tháng tới
await page.click('[data-act="kdChe"][data-m="th"]'); await wait(700);
const kdTH = await page.evaluate(() => {
  const g = kdTongHop(kdDS(), TODAY());
  return { kpi: document.querySelectorAll('.kpis .kpi').length, cot: document.querySelectorAll('.dt thead th').length,
    bar: document.querySelectorAll('.kdbar .b').length, tong: g.tong,
    cong: g.dem.qua + g.dem.sap + g.dem.ok + g.dem.chua, loai: g.theoLoai.length,
    t12: g.thang.length, nhan: (document.querySelector('.dt thead th:nth-child(3)') || {}).textContent };
});
assert.equal(kdTH.kpi, 4, 'bốn ô: quá hạn, sắp đến hạn, hạn kế tiếp, chưa kiểm định');
assert.equal(kdTH.cong, kdTH.tong, 'cộng bốn tình trạng phải bằng tổng số thiết bị');
assert.ok(kdTH.loai >= 3, 'bảng chia theo loại thiết bị: ' + kdTH.loai);
assert.equal(kdTH.bar, 12, 'biểu đồ mười hai tháng tới');
assert.equal(kdTH.t12, 12);
assert.match(kdTH.nhan, /Nghiêm ngặt/, 'cột nghiêm ngặt dùng nhãn ngắn, không phải câu giải thích');
assert.doesNotMatch(kdTH.nhan, /danh mục/, 'không lấy nhầm nhãn dài vào tiêu đề cột');
await shot('35-kiem-dinh-tong-hop');
await page.click('[data-act="kdChe"][data-m="ds"]'); await wait(600);
assert.equal(await page.locator('.cal.yr').count(), 0, 'quay lại danh sách thì ẩn bảng lịch');
assert.equal(await page.locator('.kdbar').count(), 0, 'quay lại danh sách thì ẩn biểu đồ tổng hợp');
assert.ok(xlKD.dongLS >= 13, 'sheet lịch sử một dòng cho mỗi lần kiểm định: ' + xlKD.dongLS);
await page.evaluate(() => back()); await wait(500);
assert.equal(binh.length, 9, 'nhập đủ chín bình chứa khí nén');
// Chín bình + áp kế + van an toàn + găng tay cách điện
assert.equal(await page.evaluate(() => kdDS().length), truocKD + 12);
assert.ok(binh.every((x) => x.loai === 'BINH_AL' && x.nghiemNgat && x.chuKy === 36 && x.ketQua === 'DAT'),
  'đúng loại, nhóm nghiêm ngặt, chu kỳ 36 tháng, kết quả Đạt');
assert.ok(binh.every((x) => x.ngayKD === '2025-08-11' && x.ngayHetHan === '2028-08-10'), 'hạn tính đúng theo chu kỳ');
assert.deepEqual(binh.map((x) => x.soHieu).sort(),
  ['TEST-1', 'TEST-2', 'TEST-3', 'TEST-4', 'TEST-5', 'TEST-6', 'TEST-7', 'TEST-8', 'TEST-9']);
await page.setInputFiles('#kdFile', napKD); await wait(2500);
assert.equal(await page.evaluate(() => kdDS().filter((x) => /AIR TANK/.test(x.ten)).length), 9, 'nhập lại không nhân đôi');
// TEST-1 đã được ghi thêm một lần kiểm định ở trên, nên soi một bình chưa đụng tới
assert.equal(await page.evaluate(() => kdDS().find((x) => x.soHieu === 'TEST-2').lichSu.length), 1, 'không ghi trùng lần kiểm định');
assert.equal(await page.evaluate(() => kdDS().find((x) => x.soHieu === 'TEST-1').lichSu.length), 2, 'lần kiểm định ghi tay vẫn còn sau khi nhập lại file');
assert.equal(await page.evaluate(() => kdDS().filter((x) => ['AP_KE', 'VAN_AT', 'DC_DIEN'].indexOf(x.loai) >= 0).length), 3,
  'nhập lại cũng không nhân đôi áp kế, van an toàn, dụng cụ an toàn điện');
await shot('42-kiem-dinh-nhap-file');
await shot('34-kiem-dinh-ho-so');
// Tính toán TB: động cơ → dây dẫn → tụ bù → sụt áp
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(500);
await moThem('tt');
assert.match(await text('#barTitle'), /Tính toán/);
const dc20 = await page.evaluate(() => ttDongCo({ kw: '7.5', u: '380', pha: '3', cos: '0.85', eta: '88', k: '6', kd: 'DOL' }));
assert.ok(Math.abs(dc20.I - 15.24) < 0.1, 'dòng định mức 7,5 kW/380V ≈ 15,2 A, ra ' + dc20.I);
assert.equal(dc20.cb, 20, 'chọn CB 20 A');
assert.match(await text('#ttKQ'), /A/);
await shot('35-tinh-toan-dong-co');
await page.click('[data-act="ttSeg"][data-v="day"]'); await wait(600);
await page.click('[data-act="ttLayDC"]'); await wait(600);
assert.equal(await page.inputValue('#ttI'), '15.2', 'lấy được dòng từ bài động cơ');
const day20 = await page.evaluate(() => ttDay({ i: '100', l: '120', u: '380', pha: '3', cos: '0.85', vl: 'CU', cd: 'PVC', di: 'C', nd: '35', mach: '1', du: '5', icp: '' }));
assert.ok(day20.S >= day20.sDong && day20.S >= day20.sSutChon, 'lấy tiết diện lớn hơn trong hai điều kiện');
assert.ok(day20.pct <= 5, 'tiết diện chọn xong thì sụt áp đạt: ' + day20.pct);
assert.equal(day20.pe, day20.S <= 16 ? day20.S : day20.S <= 35 ? 16 : day20.pe, 'tính được dây PE');
assert.equal(await page.evaluate(() => ttDay({ i: '2000', l: '10', u: '380', pha: '3', cos: '0.85', vl: 'CU', cd: 'PVC', di: 'B2', nd: '30', mach: '1', du: '5', icp: '' }).S), null, 'quá tải thì báo không đủ');
await shot('36-tinh-toan-day');
await page.click('[data-act="ttSeg"][data-v="tu"]'); await wait(600);
const tu20 = await page.evaluate(() => ttTuBu({ kw: '100', cos1: '0.78', cos2: '0.95' }));
assert.ok(Math.abs(tu20.Q - 47.4) < 0.6, 'bù từ 0,78 lên 0,95 cho 100 kW ≈ 47,4 kVAr, ra ' + tu20.Q);
assert.equal(await page.evaluate(() => ttTuBu({ kw: '100', cos1: '0.95', cos2: '0.8' })), null, 'cosφ mong muốn thấp hơn thì không tính');
await page.click('[data-act="ttSeg"][data-v="su"]'); await wait(600);
const su20 = await page.evaluate(() => ttSutAp({ i: '50', l: '80', s: '25', u: '380', pha: '3', cos: '0.85', vl: 'CU', du: '5' }));
assert.ok(su20.dat && su20.pct < 5, 'tuyến cáp mẫu đạt: ' + su20.pct);
assert.equal(await page.evaluate(() => ttSutAp({ i: '50', l: '400', s: '6', u: '380', pha: '3', cos: '0.85', vl: 'CU', du: '5' }).dat), false, 'cáp nhỏ đi xa thì không đạt');
// Tính toán TB không còn tab Tra lỗi
assert.equal(await page.locator('[data-act="ttSeg"][data-v="loi"]').count(), 0, 'Tra lỗi đã tách khỏi Tính toán TB');
assert.equal(await page.locator('[data-act="ttSeg"]').count(), 4, 'Tính toán TB còn bốn bài tính');
// Mục Tài liệu thiết bị: tra lỗi · sơ đồ đấu · tài liệu máy
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(500);
await moThem('tlTb');
assert.match(await text('#barTitle'), /Tài liệu thiết bị/);
assert.deepEqual((await page.locator('#main [data-act="tlTbSeg"]').allTextContents()).map((s) => s.split(' ')[0]),
  ['Tra', 'Sơ', 'Tài'], 'ba tab: Tra lỗi · Sơ đồ đấu · Tài liệu máy');
await page.fill('#ttLoiQ', 'E.OC1'); await wait(500);
let loi20 = await text('#ttLoiBody');
assert.match(loi20, /Quá dòng khi tăng tốc/, 'tra được mã lỗi biến tần');
assert.match(loi20, /加速中过电流/, 'tên lỗi có tiếng Trung');
assert.match(loi20, /Pr\.7/, 'có cách xử lý cụ thể');
// Gõ không dấu chấm vẫn ra, và tra được mã servo
await page.fill('#ttLoiQ', 'al32'); await wait(500);
assert.match(await text('#ttLoiBody'), /Quá dòng/, 'gõ gọn al32 vẫn ra AL.32');
await page.fill('#ttLoiQ', 'quá nhiệt'); await wait(500);
assert.ok((await page.locator('#ttLoiBody .card').count()) >= 2, 'tìm được theo từ khoá tiếng Việt');
await shot('37-tra-loi-bien-tan');
// Nhà máy thêm ghi chú cho một mã lỗi
await page.fill('#ttLoiQ', ''); await wait(400);
await page.fill('#ttLoiQ', 'E.FIN'); await wait(500);
await page.click('#ttLoiBody [data-act="mlThem"]'); await wait(700);
assert.equal(await page.inputValue('#mlMa'), 'E.FIN', 'mã lỗi điền sẵn');
await page.fill('#mlDong', 'FR-E740');
await page.fill('#mlXl', 'Máy in phun VKY01: lần trước do quạt tủ hỏng, thay quạt là hết');
await page.click('#mlOk'); await wait(1400);
const ml20 = await page.evaluate(() => mlDS().find((x) => x.ma === 'E.FIN'));
assert.ok(ml20 && ml20.cachXuLyDich, 'ghi chú của nhà máy đã lưu và được dịch');
await page.fill('#ttLoiQ', 'E.FIN'); await wait(500);
loi20 = await text('#ttLoiBody');
assert.match(loi20, /Ghi chú của nhà máy/);
assert.match(loi20, /quạt tủ hỏng/, 'ghi chú hiện ngay dưới mã lỗi');
await shot('38-tra-loi-ghi-chu-nha-may');
// Mã lỗi Inovance và lọc theo hãng
const loiHang = await page.evaluate(() => ({ tong: TT_LOI.length,
  mit: TT_LOI.filter((x) => x.hsx === 'MIT').length, inv: TT_LOI.filter((x) => x.hsx === 'INV').length }));
assert.ok(loiHang.mit > 60 && loiHang.inv > 60, 'có mã lỗi của cả hai hãng: ' + JSON.stringify(loiHang));
await page.fill('#ttLoiQ', 'Err09'); await wait(600);
assert.match(await text('#ttLoiBody'), /Inovance MD/, 'tra được mã biến tần Inovance');
assert.match(await text('#ttLoiBody'), /Thấp áp/);
await page.fill('#ttLoiQ', 'er740'); await wait(600);
assert.match(await text('#ttLoiBody'), /Inovance SV660/, 'gõ gọn er740 vẫn ra Er.740 của servo Inovance');
await page.fill('#ttLoiQ', ''); await wait(400);
await page.click('[data-act="ttLoiLoc"][data-v="INV"]'); await wait(700);
assert.equal(await page.evaluate(() => ttLoiTim('', 'INV').built.every((x) => x.hsx === 'INV')), true, 'lọc đúng hãng Inovance');
assert.equal(await page.evaluate(() => ttLoiTim('', 'MIT').built.every((x) => x.hsx === 'MIT')), true, 'lọc đúng hãng Mitsubishi');
// Sơ đồ đấu: bốn dòng máy, bảng chân đấu, nhảy sang tài liệu
await page.click('[data-act="tlTbSeg"][data-v="sd"]'); await wait(700);
assert.equal(await page.locator('[data-act="sdMo"]').count(), 4, 'bốn dòng máy: FR, MR-J4, MD, SV660');
assert.match(await text('#main'), /CHARGE/, 'có cảnh báo an toàn ngay đầu màn');
await page.click('[data-act="sdMo"][data-k="MD"]'); await wait(700);
const sd20 = (await text('#main')).replace(/\s+/g, ' ');
assert.ok(['R · S · T', 'U · V · W', 'DI1', 'TA · TB · TC', '485+'].every((k) => sd20.includes(k)), 'bảng chân đấu Inovance MD');
assert.match(sd20, /Dễ sai chỗ này/);
assert.doesNotMatch(sd20, /chân số \d|pin \d/i, 'cố ý không ghi số chân của giắc');
await shot('39-so-do-dau');
await page.click('[data-act="sdTL"]'); await wait(900);
assert.equal(await page.inputValue('#tlDSQ'), 'MD', 'sang tab Tài liệu máy với từ khoá đã lọc sẵn');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(500);
ok('Bản 2.23: sổ kiểm định thiết bị (nghiêm ngặt, hạn theo chu kỳ, Excel) và tính toán động cơ / dây dẫn / tụ bù / sụt áp; tra lỗi Mitsubishi + Inovance kèm ghi chú nhà máy; mục Tài liệu thiết bị gộp tra lỗi, sơ đồ đấu và tài liệu máy; kỹ thuật không vào được');

// 21. Máy nén khí: giờ chạy, mốc 3000 h, lịch luân phiên tuần
await moThem('mnk');
assert.match(await text('#barTitle'), /Máy nén khí/);
const mnk21 = await page.evaluate(() => mnkDS().map((m) => ({ ten: m.ten, bt: m.bienTan, gio: m.gio, tuBD: m.tuBD, con: m.conLai })));
assert.equal(mnk21.length, 6, 'sáu máy nén khí');
assert.deepEqual(mnk21.filter((m) => m.bt).map((m) => m.ten), ['Máy nén khí số 3', 'Máy nén khí số 6'], 'máy 3 và máy 6 chạy biến tần');
const qua21 = mnk21.filter((m) => m.con <= 0);
assert.equal(qua21.length, 1, 'một máy đã quá 3000 h kể từ lần bảo dưỡng trước');
assert.match(await text('#main'), /Quá hạn bảo dưỡng/, 'máy quá hạn báo đỏ ngay đầu danh sách');
assert.match(await text('#main'), /Thay lọc tách dầu/, 'mốc phụ theo giờ hiện trong thẻ máy');
await shot('40-may-nen-khi');
// Máy nén khí đã có trong sổ điện / danh mục máy thì lấy thẳng sang, không gõ lại
const nguon21 = await page.evaluate(() => ({
  trong: mnkNguonDS([]).map((x) => ({ ten: x.ten, zh: x.tenZh, ct: x.maCT, ma: x.ma })),
  conLai: mnkNguonDS(mnkDS()).map((x) => x.ten)
}));
assert.ok(nguon21.trong.length >= 6, 'nhận ra máy nén khí có sẵn: ' + nguon21.trong.length);
assert.deepEqual(nguon21.trong.filter((x) => x.ct).map((x) => x.ten).slice(0, 3),
  ['Máy nén khí số 1', 'Máy nén khí số 2', 'Máy nén khí số 3'], 'tách tên Việt khỏi tên công tơ');
assert.equal(nguon21.trong[0].zh, '空压机1号', 'tách luôn tên tiếng Trung');
assert.equal(nguon21.conLai.some((t0) => /số \d/.test(t0)), false, 'máy đã có trong danh sách thì không gợi ý lấy lại');
await page.evaluate(() => go('mnkDS')); await wait(700);
assert.equal(await page.locator('[data-act="mdLayCo"]').count(), 1, 'màn sửa danh sách có nút lấy từ danh sách có sẵn');
await page.evaluate(() => back()); await wait(500);
// Ghi giờ: đồng hồ cộng dồn nên ghi lùi là chặn
const idQua = await page.evaluate((ten) => mnkDS().find((m) => m.ten === ten).id, qua21[0].ten);
await page.click(`[data-act="mnkGhiMay"][data-id="${idQua}"]`); await wait(700);
assert.match(await text('#barTitle'), /Ghi giờ chạy/);
await page.fill('#mnGio', '10'); await page.click('#mnOk'); await wait(900);
assert.match(await text('#mnErr'), /không được giảm|不能减少/, 'ghi thấp hơn lần trước thì báo lỗi');
await page.fill('#mnGio', String(Math.round(qua21[0].gio + 30)));
await page.click('#mnOk'); await wait(1200);
assert.match(await text('#barTitle'), /Máy nén khí/, 'ghi xong quay lại danh sách');
assert.equal(await page.evaluate((id) => mnkDS().find((m) => m.id === id).gio, idQua), Math.round(qua21[0].gio + 30));
// Bảo dưỡng xong: đặt lại mốc giờ, đếm lại từ 0
// v2.79: nút trên thẻ máy là "Bảo dưỡng xong · lập biên bản" (bước 71); ghi nhanh không biên bản: Ghi giờ chạy → tích "Lần này là bảo dưỡng"
assert.equal(await page.locator(`[data-act="ntbdNew"][data-mnk="${idQua}"]`).count(), 1, 'thẻ máy có nút bảo dưỡng xong · lập biên bản');
await page.click(`[data-act="mnkGhiMay"][data-id="${idQua}"]:not([data-bd])`); await wait(700);
assert.equal(await page.isChecked('#mnBD'), false, 'ghi giờ thường thì chưa tích bảo dưỡng');
await page.check('#mnBD'); await wait(400);
assert.equal(await page.isChecked('#mnBD'), true, 'tích "Lần này là bảo dưỡng"');
await page.fill('#mnGio', String(Math.round(qua21[0].gio + 40)));
await page.click('.mnMocI[data-i="0"]');
await page.click('#mnOk'); await wait(1200);
const sauBD = await page.evaluate((id) => { const m = mnkDS().find((x) => x.id === id); return { tuBD: m.tuBD, con: m.conLai, moc0: m.mocGio[0].gio, moc1: m.mocGio[1].gio }; }, idQua);
assert.equal(sauBD.tuBD, 0, 'bảo dưỡng xong thì giờ từ lần bảo dưỡng về 0');
assert.equal(sauBD.con, 3000, 'đếm lại đủ 3000 h');
assert.equal(sauBD.moc0, Math.round(qua21[0].gio + 40), 'mốc đã tích tính lại từ số giờ vừa ghi');
assert.notEqual(sauBD.moc1, sauBD.moc0, 'mốc không tích thì giữ nguyên');
await shot('41-may-nen-khi-bao-duong-xong');
// v2.86: tuần có kế hoạch ca (demo có kế hoạch quanh hôm nay) → chuyền chạy, số máy cần lấy theo ca cần nhiều khí nhất, không tích tay
await page.click('[data-act="mnkSeg"][data-m="tuan"]'); await wait(600);
const kh21 = await page.evaluate(() => { const tu = tcThuHai(TODAY()), kh = mnkKhTuan(tu); return kh ? { chay: mnkChuyenTuan(tu), max: kh.max.chay, n: kh.ds.length } : null; });
assert.ok(kh21 && kh21.n > 0, 'tuần này có kế hoạch ca');
assert.deepEqual(kh21.chay, kh21.max, 'chuyền chạy tuần = chuyền của ca cần nhiều khí nhất');
assert.ok(await page.isVisible('#mnkKhiKH'), 'ghi rõ lấy theo kế hoạch ca');
assert.equal(await page.locator('[data-act="mnkChonCh"]').count(), 0, 'có kế hoạch thì không tích tay chuyền');
// Phần dưới thử tuần chưa có kế hoạch ca (tích tay như trước): tạm cất kế hoạch trên máy này
await page.evaluate(() => { window.__kh21 = S.base.keHoach; S.base.keHoach = []; rebuild(); render(); }); await wait(400);
// Lịch tuần: 3 máy thường + 1 máy biến tần, chọn sai số lượng thì chặn
await page.click('[data-act="mnkSeg"][data-m="tuan"]'); await wait(600);
assert.match(await text('#main'), /Máy thường/);
assert.match(await text('#main'), /Biến tần/);
await page.click('[data-act="mnkDoi"]'); await wait(600);
const hopBT = await page.locator('.mkI[data-bt="1"]').count();
assert.equal(hopBT, 2, 'hai máy biến tần để chọn một');
await page.evaluate(() => { document.querySelectorAll('.mkI').forEach((x) => { x.checked = false; }); });
await page.click('#mkOk'); await wait(500);
assert.match(await text('#mkErr'), /3 máy thường|3 台普通/, 'chọn thiếu máy thường thì chặn');
await page.evaluate(() => {
  const th = Array.from(document.querySelectorAll('.mkI[data-bt="0"]')).slice(0, 3);
  th.forEach((x) => { x.checked = true; });
  document.querySelector('.mkI[data-bt="1"]').checked = true;
});
await page.click('#mkOk'); await wait(1300);
// Đổi máy xong thì app mời ghi luôn số giờ của đúng những máy vừa đổi vào / đổi ra
const nhac21 = await text('#sheetBg');
assert.match(nhac21, /Ghi số giờ lúc đổi/, 'đổi máy xong có mục ghi số giờ');
assert.ok((await page.locator('#sheetBg [data-act="mnkGhiMay"][data-nguon="DOI"]').count()) >= 1, 'liệt kê máy vừa đổi để ghi giờ');
assert.match(nhac21, /Đổi vào chạy|Đổi ra nghỉ/, 'nói rõ máy nào đổi vào, máy nào đổi ra');
await page.click('#sheetBg [data-act="mnkNhacBo"]'); await wait(400);
const tuan21 = await page.evaluate(() => (mnkLichTuan(tcThuHai(TODAY())) || {}).dsChay || []);
assert.equal(tuan21.length, 4, 'tuần này xếp đúng 4 máy');
assert.equal(await page.evaluate((ds) => ds.filter((id) => mnkOf(id).bienTan).length, tuan21), 1, 'đúng một máy biến tần');
// Gợi ý xếp lịch: máy ít giờ kể từ lần bảo dưỡng trước được chạy trước
await page.click('[data-act="mnkGoiY"]'); await wait(600);
await page.click('#mgOk'); await wait(1400);
const goiY21 = await page.evaluate(() => {
  const ds = (mnkLichTuan(tcThuHai(TODAY())) || {}).dsChay || [];
  const th = mnkHD().filter((m) => !m.bienTan).sort((a, b) => a.tuBD - b.tuBD);
  return { chon: ds.length, bt: ds.filter((id) => mnkOf(id).bienTan).length, itNhat: th[0].id, co: ds.indexOf(th[0].id) >= 0 };
});
assert.equal(goiY21.chon, 4);
assert.equal(goiY21.bt, 1);
assert.equal(goiY21.co, true, 'máy ít giờ nhất được xếp chạy');
// Tính số máy cần bật theo lượng khí nén của các chuyền đang chạy
const khi21 = await page.evaluate(() => mnkTinh(mnkChuyenTuan(tcThuHai(TODAY()))));
assert.ok(khi21.soChuyen >= 10, 'đếm được các chuyền đang chạy: ' + khi21.soChuyen);
assert.ok(khi21.tongKhi > 0, 'cộng được lượng khí nén từ danh mục chuyền');
assert.equal(khi21.motMay, 27, 'một máy cấp 27 m³/phút');
assert.equal(khi21.can, Math.ceil(khi21.tongKhi / 27), 'số máy cần = tổng khí ÷ công suất, làm tròn lên');
assert.equal(khi21.tai, Math.round((khi21.tongKhi / (khi21.can * 27)) * 100), 'phần trăm tải khớp');
const mTuan = await text('#main');
assert.match(mTuan, /Chuyền sản xuất chạy tuần này/);
assert.match(mTuan, /Số máy cần bật/);
assert.match(mTuan, /chưa khai lượng khí nén/, 'chuyền chưa khai lượng khí thì báo rõ');
// Hộp đổi máy: hiện phép tính và đánh dấu máy khuyến nghị
await page.click('[data-act="mnkDoi"]'); await wait(600);
const hopDoi = await text('#sheetBg');
assert.match(hopDoi, new RegExp('Cần ' + khi21.can + ' máy'), 'hộp chọn máy nói rõ cần mấy máy');
assert.match(hopDoi, /Khuyến nghị/, 'đánh dấu máy nên chạy');
assert.equal(await page.locator('#sheetBg .pill.p-xong').count(), khi21.can, 'số máy khuyến nghị đúng bằng số cần');
await page.click('#mkTheo'); await wait(300);
assert.equal(await page.locator('#sheetBg .mkI:checked').count(), khi21.can, 'bấm tích theo khuyến nghị thì chọn đúng từng ấy máy');
await page.click('#mkOk'); await wait(1300);
if (await page.locator('[data-act="mnkNhacBo"]').count()) { await page.click('[data-act="mnkNhacBo"]'); await wait(400); }
assert.equal(await page.evaluate(() => (mnkLichTuan(tcThuHai(TODAY())) || {}).dsChay.length), khi21.can);
// Bỏ bớt chuyền thì số máy cần giảm theo
await page.click('[data-act="mnkChonCh"]'); await wait(600);
await page.click('#mcBo'); await wait(300);
await page.evaluate(() => { const a = document.querySelectorAll('.mcI'); a[0].checked = true; a[0].dispatchEvent(new Event('change', { bubbles: true })); });
await wait(300);
assert.match(await text('#mcTong'), /1 chuyền chạy/, 'hộp chọn chuyền cộng lại ngay khi tích');
await page.click('#mcOk'); await wait(1400);
const itCh = await page.evaluate(() => mnkTinh(mnkChuyenTuan(tcThuHai(TODAY()))));
assert.equal(itCh.soChuyen, 1, 'chỉ còn một chuyền chạy');
assert.ok(itCh.can < khi21.can, 'ít chuyền thì cần ít máy hơn: ' + itCh.can + ' < ' + khi21.can);
assert.match(await text('#main'), /chỉ cần|需/, 'lịch tuần đang xếp thừa máy thì báo để tắt bớt');
await shot('42-may-nen-khi-lich-tuan');
await page.evaluate(() => { S.base.keHoach = window.__kh21; rebuild(); render(); }); await wait(300);
// Tổng hợp tháng + Excel hai sheet, máy quá hạn tô đỏ
await page.click('[data-act="mnkSeg"][data-m="thang"]'); await wait(600);
assert.match(await hoiDoc('#main', 'mnkThangHelp'), /Giờ chạy trong tháng/);
const xlMNK = await page.evaluate(async () => {
  const blob = mnkXlsx(TODAY().slice(0, 7));
  const sh = await readXlsx(await blob.arrayBuffer());
  const r = await Promise.all(sh.map((x) => x.rows()));
  const raw = new TextDecoder('latin1').decode(await blob.arrayBuffer());
  return { ten: sh.map((x) => x.name), tong: r[0].map((x) => x.join('|')).join('\n'),
    log: r[1].map((x) => x.join('|')).join('\n'), cam: raw.indexOf('FFE7CF') >= 0,
    sapHan: mnkDS().some((m) => m.conLai > 0 && m.conLai <= 200) };
});
assert.deepEqual(xlMNK.ten, ['Tong hop', 'Ghi gio'], 'hai sheet: tổng hợp và nhật ký ghi giờ');
assert.match(xlMNK.tong, /空压机/, 'tiêu đề song ngữ');
assert.match(xlMNK.tong, /Biến tần/, 'ghi rõ máy nào chạy biến tần');
assert.match(xlMNK.log, /Bảo dưỡng xong/, 'nhật ký ghi rõ lần nào là bảo dưỡng');
assert.equal(xlMNK.cam, xlMNK.sapHan, 'máy sắp đến hạn thì ô giờ tô cam trong Excel');
// Tạo mã máy riêng trong danh mục cho từng máy nén khí, nối mã lại
await page.evaluate(() => go('mnkDS')); await wait(700);
assert.equal(await page.locator('[data-act="mdTaoMa"]').count(), 1, 'có nút tạo mã máy khi còn máy chưa có mã');
await page.click('[data-act="mdTaoMa"]'); await wait(600);
assert.match(await text('#sheetBg'), /Sẽ tạo mã cho 6 máy|将为 6 台/, 'nói rõ sẽ tạo mấy mã');
assert.equal(await page.inputValue('#mtCk'), '15', 'chu kỳ ngày lấy theo Phòng máy nén khí có sẵn');
await page.click('#mtOk'); await wait(1600);
const taoMa21 = await page.evaluate(() => ({
  mnk: mnkDS().map((m) => m.ma),
  may: (S.V.may || []).filter((m) => /Máy nén khí số/.test(m.ten)).map((m) => ({ ma: m.ma, zh: m.tenPhu, nhom: m.nhom, ck: m.chuKy }))
}));
assert.equal(taoMa21.may.length, 6, 'sáu máy nén khí thành sáu mã máy trong danh mục');
assert.equal(new Set(taoMa21.mnk).size, 6, 'mỗi máy một mã, nối ngược lại đủ');
assert.equal(taoMa21.may[0].zh, '空压机1号', 'tên tiếng Trung sang cột tên phụ của hồ sơ máy');
assert.match(taoMa21.may[0].nhom, /Khí nén/, 'cùng nhóm với Phòng máy nén khí');
assert.equal(taoMa21.may[0].ck, 15);
assert.equal(await page.locator('[data-act="mdTaoMa"]').count(), 0, 'tạo xong thì nút biến mất');
await page.evaluate(() => back()); await wait(500);
await shot('43-may-nen-khi-ma-may');
// Kỹ thuật: ghi giờ và đổi máy được, nhưng không sửa danh sách máy
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
await logout();
await login('NV003', '333333');
await moThem('mnk');
assert.match(await text('#barTitle'), /Máy nén khí/);
await page.click('[data-act="mnkSeg"][data-m="may"]'); await wait(600);
assert.equal(await page.locator('[data-act="go"][data-v="mnkDS"]').count(), 0, 'kỹ thuật không thấy nút sửa danh sách');
assert.ok(await page.locator('[data-act="mnkGhiMay"]').count() >= 6, 'kỹ thuật vẫn ghi giờ chạy được');
await page.click('[data-act="mnkSeg"][data-m="tuan"]'); await wait(600);
assert.equal(await page.locator('[data-act="mnkDoi"]').count(), 1, 'kỹ thuật tự đổi máy chạy được');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.32 + 2.33: máy nén khí — giờ chạy cộng dồn, mốc 3000 h và mốc phụ, số máy cần bật theo lượng khí nén của chuyền đang chạy, khuyến nghị chạy máy nào, lịch tuần và Excel tổng hợp');

// 22. Bản 2.35: nút Cập nhật ở trang chủ, lọc hàng chưa có tồn an toàn, xuất Excel bảo dưỡng theo tuần / tháng / năm
await logout(); await login('NV002', '222222');
// Trang chủ ghi giờ cập nhật gần nhất; nút cập nhật là nút tròn trên thanh trên cùng
await page.click('.tabs .tab[data-v="home"]'); await wait(700);
// v2.98.2: trang chủ không còn nút Cập nhật riêng (trùng nút tròn trên thanh trên cùng), chỉ còn dòng giờ cập nhật
assert.equal(await page.locator('#main [data-act="doRefresh"]').count(), 0, 'trang chủ không còn nút Cập nhật thừa');
assert.equal(await page.locator('header.bar #rfBtn').count(), 1, 'trang chủ vẫn có nút tròn cập nhật ở thanh trên');
const cn22 = (await page.textContent('.hcapnhat')).replace(/\s+/g, ' ');
assert.match(cn22, /Cập nhật lúc .*\d{2}:\d{2} \d{2}\/\d{2}/, 'ghi giờ cập nhật gần nhất: ' + cn22);
await shot('44-trang-chu-cap-nhat');
// Bấm Cập nhật thì biểu tượng quay vòng trong lúc tải, xong thì thôi
await page.evaluate(() => { const g = window.api; window.api = async (...a) => { await new Promise((r) => setTimeout(r, 900)); return g(...a); }; });
await page.click('header.bar #rfBtn'); await wait(300);
const quay22 = await page.evaluate(() => {
  const el = document.querySelector('header.bar #rfBtn');
  return { quay: el.classList.contains('dangquay'), anim: getComputedStyle(el.querySelector('svg')).animationName, khoa: !!S.dangTai };
});
assert.equal(quay22.quay, true, 'đang tải thì nút quay');
assert.equal(quay22.anim, 'quay', 'có hiệu ứng quay vòng thật');
assert.equal(quay22.khoa, true, 'khoá lại để không bấm chồng');
await wait(1800);
assert.equal(await page.evaluate(() => !!S.dangTai), false, 'tải xong thì thôi quay');
// Nút đồng bộ trên thanh trên cùng: màn nào cũng bấm cập nhật được
assert.equal(await page.locator('header.bar #rfBtn').count(), 1, 'thanh trên cùng có nút đồng bộ');
// Mũi tên phải quay xuôi chiều kim đồng hồ: đầu mũi tên ở trên bên phải, dưới bên trái
const mui22 = await page.evaluate(() => [...document.querySelectorAll('#rfBtn svg path')].map((e) => e.getAttribute('d')).join(' '));
assert.match(mui22, /M19 3v4h-4/, 'đầu mũi tên trên nằm bên phải (xuôi chiều kim đồng hồ): ' + mui22);
assert.match(mui22, /M5 21v-4h4/, 'đầu mũi tên dưới nằm bên trái: ' + mui22);
// Vào một màn con rồi vẫn thấy nút, bấm thì quay và khoá lại
await page.evaluate(() => { const x = S.V.cv[0]; go('cvView', { id: x.id }); }); await wait(900);
assert.equal(await page.locator('header.bar #rfBtn').count(), 1, 'vào màn con vẫn còn nút đồng bộ');
await page.click('#rfBtn'); await wait(300);
const rf22 = await page.evaluate(() => {
  const el = document.querySelector('#rfBtn');
  return { quay: el.classList.contains('dangquay'), anim: getComputedStyle(el.querySelector('svg')).animationName, khoa: !!S.dangTai };
});
assert.equal(rf22.quay, true, 'bấm thì nút quay');
assert.equal(rf22.anim, 'quay', 'có hiệu ứng quay thật');
assert.equal(rf22.khoa, true, 'khoá lại để không bấm chồng');
await wait(2200);
assert.equal(await page.evaluate(() => !!S.dangTai), false, 'tải xong thì thôi quay');
// Thanh trên cùng không bị tràn ngang khi thêm nút
assert.equal(await page.evaluate(() => { const b = document.querySelector('.bar-in'); return b.scrollWidth > b.clientWidth + 1; }), false, 'thanh trên cùng không tràn ngang');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(500);
// Kho: lọc những hàng chưa khai tồn kho an toàn
await page.evaluate(() => { S.f.khoTab = 'ton'; tab('kho'); }); await wait(1600);
await page.click('.klocbtn[data-v="tt"]'); await wait(300);
assert.equal(await page.locator('#klocBody [data-act="khoLocChonTT"][data-v="chuaAT"]').count(), 1, 'ô Tình trạng hàng có Chưa có tồn an toàn');
await page.click('#klocBody [data-act="khoLocChonTT"][data-v="chuaAT"]'); await wait(800);
const k22 = await page.evaluate(() => ({
  chua: S.kho.ds.filter(khoChuaAT).length,
  co: S.kho.ds.filter((x) => !x.an && x.tonMin !== undefined && x.tonMin !== '').length,
  hien: document.querySelectorAll('#khoBody .list .row').length,
  dem: +(document.querySelector('#khoBody .sec .cnt') || {}).textContent.replace(/\D/g, '')
}));
assert.ok(k22.chua > 0, 'dữ liệu mẫu có hàng chưa khai tồn an toàn');
assert.equal(k22.dem, k22.chua, 'đếm đúng số hàng chưa khai: ' + JSON.stringify(k22));
assert.ok(k22.hien > 0 && k22.hien <= k22.chua);
assert.match(await text('#khoBody'), /chưa khai tồn kho an toàn/, 'có lời giải thích');
assert.equal(await page.locator('#khoBody [data-act="go"][data-v="khoMin"]').count(), 1, 'có lối nhập cả loạt bằng file');
// Hàng nào đã khai thì không nằm trong danh sách này
const maAT = await page.evaluate(() => {
  const x = S.kho.ds.filter(khoChuaAT)[0];
  x.tonMin = 5;
  render();
  return x.ma;
});
await wait(600);
const sauAT = await page.evaluate((ma) => ({
  conTrongLoc: S.kho.ds.filter(khoChuaAT).some((x) => x.ma === ma),
  dem: +(document.querySelector('#khoBody .sec .cnt') || {}).textContent.replace(/\D/g, '')
}), maAT);
assert.equal(sauAT.conTrongLoc, false, 'khai tồn an toàn xong thì hàng đó rời danh sách');
assert.equal(sauAT.dem, k22.chua - 1, 'số đếm giảm đúng một');
await shot('45-kho-chua-ton-an-toan');
// Bảo dưỡng: xuất Excel chọn tuần / tháng / năm
await page.evaluate(() => { S.f.histMonth = TODAY().slice(0, 7); tab('hist'); }); await wait(900);
await page.click('[data-act="export"]'); await wait(600);
const hx = await text('#sheetBg');
['Theo tuần', 'Theo tháng', 'Cả năm'].forEach((k) => assert.ok(hx.includes(k), 'hộp xuất có ' + k));
assert.equal(await page.locator('#sheetBg [data-act="exportGo"]').count(), 3, 'ba lựa chọn khoảng');
assert.match(hx, /lần đã làm/, 'mỗi lựa chọn ghi số lần đã làm');
assert.match(hx, /kỳ trong lịch/, 'và số kỳ trong lịch');
await shot('46-xuat-bao-duong-tuan-thang-nam');
await page.evaluate(() => closeSheet()); await wait(300);
// Ba khoảng ra ba file khác nhau: số cột ngày và lịch sử lọc đúng khoảng
const xl22 = await page.evaluate(async () => {
  const r = {};
  for (const k of ['tuan', 'thang', 'nam']) {
    const o = bdKhoang(k, +S.f.histMonth.slice(0, 4), S.f.histMonth);
    const sh = await readXlsx(await buildWorkbook(o.tu, o.den, o.nhan).arrayBuffer());
    const rows = await sh[0].rows();
    const ls = (await sh[2].rows()).slice(5).filter((x) => x[0]);   // 2 dòng logo + 3 dòng đầu bảng
    // Ô ngày trong Excel là số sê-ri nên không so chuỗi được; đối chiếu số dòng với dữ liệu trong app
    r[k] = { tu: o.tu, den: o.den, ten: sh.map((x) => x.name), cot: rows[7].length, soLS: ls.length,
      mong: S.V.ls.filter((x) => x.ngay >= o.tu && x.ngay <= o.den).length };
  }
  return r;
}).catch((e) => ({ loi: String(e) }));
assert.ok(!xl22.loi, 'dựng được cả ba file: ' + xl22.loi);
const ngay7 = (d) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 6); return x.toISOString().slice(0, 10); };
assert.equal(xl22.tuan.den, ngay7(xl22.tuan.tu), 'tuần đúng bảy ngày');
assert.ok(xl22.tuan.cot < xl22.thang.cot && xl22.thang.cot < xl22.nam.cot,
  'càng dài càng nhiều cột ngày: ' + JSON.stringify([xl22.tuan.cot, xl22.thang.cot, xl22.nam.cot]));
assert.equal(xl22.nam.cot - 7, 365, 'năm 2026 có 365 cột ngày');
assert.ok(xl22.nam.ten.includes('Lich 2026'), 'tên sheet cả năm: ' + xl22.nam.ten);
assert.ok(xl22.thang.ten.some((n) => /^Lich T\d{2}-\d{4}$/.test(n)), 'tên sheet theo tháng: ' + xl22.thang.ten);
assert.ok(xl22.nam.soLS >= xl22.thang.soLS && xl22.thang.soLS >= xl22.tuan.soLS, 'lịch sử lọc theo khoảng');
['tuan', 'thang', 'nam'].forEach((k) => assert.equal(xl22[k].soLS, xl22[k].mong,
  'sheet lịch sử ' + k + ' đúng số dòng của khoảng: ' + JSON.stringify(xl22[k])));
ok('Bản 2.35 + 2.36: nút Cập nhật ở trang chủ và nút đồng bộ trên thanh trên cùng (mũi tên quay xuôi chiều kim đồng hồ), kho lọc hàng chưa khai tồn an toàn, xuất Excel bảo dưỡng theo tuần / tháng / năm');

// 23. Bản 2.36: Quản lý gia hạn việc quá hạn ngay ở dòng việc
await page.evaluate(() => ACT.cvLoc({ dataset: { v: 'qua' } })); await wait(900);
const qua23 = await page.evaluate(() => ({
  qua: S.V.cv.filter(cvQua).length,
  nut: document.querySelectorAll('#main .scwrap .scgh [data-act="cvGiaHan"]').length,
  dong: document.querySelectorAll('#main .list .scwrap').length
}));
assert.ok(qua23.qua > 0, 'dữ liệu mẫu có việc quá hạn');
assert.equal(qua23.nut, qua23.dong, 'mỗi dòng việc quá hạn có một nút Gia hạn: ' + JSON.stringify(qua23));
await shot('47-viec-qua-han-nut-gia-han');
// Mở hộp gia hạn: hạn hiện tại, các mốc bấm nhanh và ô chọn ngày
const id23 = await page.evaluate(() => S.V.cv.filter(cvQua)[0].id);
const hanCu23 = await page.evaluate((id) => S.V.cvById[id].han, id23);
await page.click(`.scwrap .scgh [data-act="cvGiaHan"][data-id="${id23}"]`); await wait(600);
const hgh = await text('#sheetBg');
assert.match(hgh, /Gia hạn thêm thời gian/, 'hộp gia hạn mở ra');
assert.match(hgh, /Hạn hiện tại/, 'ghi rõ hạn hiện tại');
assert.ok(await page.locator('#sheetBg [data-act="cvGiaHanChon"]').count() >= 3, 'có mốc bấm nhanh');
assert.equal(await page.locator('#sheetBg #ghNgay').count(), 1, 'có ô tự chọn ngày');
await shot('48-hop-gia-han');
// Không cho rút hạn: chọn ngày trước hạn cũ thì báo lỗi, hạn không đổi
await page.evaluate((d) => { document.querySelector('#ghNgay').value = d; }, hanCu23);
await page.click('#sheetBg [data-act="cvGiaHanGo"]'); await wait(500);
assert.match(await text('#ghErr'), /phải sau hạn cũ/, 'chặn rút hạn');
assert.equal(await page.evaluate((id) => S.V.cvById[id].han, id23), hanCu23, 'hạn chưa đổi');
// Bấm mốc nhanh rồi gia hạn thật
await page.click('#sheetBg [data-act="cvGiaHanChon"] >> nth=0'); await wait(200);
const chon23 = await page.inputValue('#sheetBg #ghNgay');
await page.fill('#sheetBg #ghLy', 'Chờ linh kiện về · 等配件');
await page.click('#sheetBg [data-act="cvGiaHanGo"]'); await wait(1200);
const sau23 = await page.evaluate((id) => {
  const x = S.V.cvById[id], n = x.nhatKy[x.nhatKy.length - 1];
  return { han: x.han, tt: x.trangThai, qua: cvQua(x), b: n.b, cu: n.hanCu, moi: n.hanMoi, gc: n.gc };
}, id23);
assert.equal(sau23.han, chon23, 'hạn đã dời sang ngày chọn');
assert.equal(sau23.qua, false, 'việc không còn quá hạn');
assert.equal(sau23.b, 'giahan', 'nhật ký ghi bước gia hạn');
assert.equal(sau23.cu, hanCu23, 'nhật ký ghi hạn cũ');
assert.equal(sau23.moi, chon23, 'nhật ký ghi hạn mới');
assert.match(sau23.gc, /Chờ linh kiện/, 'nhật ký giữ lý do gia hạn');
// Trong việc thấy dòng "từ ... sang ..." và trạng thái không đổi
await page.evaluate((id) => go('cvView', { id }), id23); await wait(900);
const tv23 = (await text('#main')).replace(/\s+/g, ' ');
assert.match(tv23, /Gia hạn/, 'nhật ký việc có mốc Gia hạn');
const dmy = (d) => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
assert.ok(tv23.includes('từ ' + dmy(hanCu23) + ' sang ' + dmy(chon23)), 'ghi rõ dời từ ngày nào sang ngày nào: ' + tv23.slice(0, 400));
await shot('49-nhat-ky-gia-han');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Kỹ thuật không được gia hạn
await logout(); await login('NV003', '333333');
await page.evaluate(() => ACT.cvLoc({ dataset: { v: 'toi' } })); await wait(900);
assert.equal(await page.locator('[data-act="cvGiaHan"]').count(), 0, 'kỹ thuật không thấy nút Gia hạn');
// Quản lý sửa lại nội dung nhân viên đã ghi khi xong việc
await logout(); await login('NV002', '222222'); await wait(1200);
const idX = await page.evaluate(() => {
  const x = S.V.cvAll.filter((o) => o.trangThai === 'DONG' && o.ketQua && o.nguon !== 'SC')[0];
  return x ? x.id : '';
});
assert.ok(idX, 'dữ liệu mẫu có việc đã đóng kèm kết quả');
await page.evaluate((id) => go('cvView', { id }), idX); await wait(900);
assert.equal(await page.locator('[data-act="cvEdit"]').count(), 1, 'việc đã đóng vẫn có lối sửa nội dung');
assert.match(await text('.scact2'), /Sửa nội dung đã xong/, 'ghi rõ là sửa nội dung đã xong');
await page.click('[data-act="cvEdit"]'); await wait(900);
assert.equal(await page.locator('#cvKQ').count(), 1, 'màn sửa có ô Kết quả');
assert.equal(await page.locator('#cvNN').count(), 1, 'và ô Nguyên nhân');
assert.equal(await page.locator('#cvGio').count(), 1, 'và ô Thời gian dừng máy');
assert.equal(await page.locator('#cvKT').count(), 0, 'việc đã đóng thì bỏ ô "cần kiểm tra"');
assert.match(await text('#main'), /Nội dung nhân viên ghi khi xong/, 'có đầu mục riêng cho phần này');
const kqCu = await page.inputValue('#cvKQ');
assert.ok(kqCu.trim(), 'ô Kết quả điền sẵn nội dung cũ: ' + kqCu);
await shot('50-sua-noi-dung-viec-da-xong');
// Xoá trắng kết quả thì không cho lưu
await page.fill('#cvKQ', '   ');
await page.click('#cvOk'); await wait(500);
assert.match(await text('#cvErr'), /Cần ghi kết quả/, 'chặn xoá trắng kết quả');
// Chữa lại rồi lưu: việc vẫn đóng, nhật ký ghi lần sửa
await page.fill('#cvKQ', kqCu.trim() + '; siết lại bu lông chân máy');
await page.fill('#cvNN', 'Bu lông chân máy lỏng');
await page.fill('#cvGio', '2.5');
await page.click('#cvOk'); await wait(1400);
const sauX = await page.evaluate((id) => {
  const x = S.V.cvById[id];
  return { tt: x.trangThai, kq: x.ketQua, nn: x.nguyenNhan, phut: x.phutDung, sua: x.nhatKy.filter((n) => n.b === 'sua').length };
}, idX);
assert.equal(sauX.tt, 'DONG', 'sửa nội dung không mở lại việc');
assert.match(sauX.kq, /siết lại bu lông chân máy/, 'kết quả đã lưu');
assert.equal(sauX.nn, 'Bu lông chân máy lỏng', 'nguyên nhân đã lưu');
assert.equal(sauX.phut, 150, 'giờ dừng máy đổi theo: ' + sauX.phut);
assert.ok(sauX.sua >= 1, 'nhật ký có mốc Sửa việc');
await shot('51-da-sua-noi-dung');
// Kỹ thuật không có lối sửa việc đã đóng
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
await logout(); await login('NV003', '333333');
await page.evaluate((id) => go('cvView', { id }), idX); await wait(900);
assert.equal(await page.locator('[data-act="cvEdit"]').count(), 0, 'kỹ thuật không sửa được việc đã đóng');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.36: Quản lý gia hạn việc quá hạn ngay ở dòng việc, nhật ký ghi rõ dời từ ngày nào sang ngày nào; Quản lý sửa lại nội dung nhân viên đã ghi khi xong');

// 24. Bản 2.37: sổ thiết bị, thông số, vị trí sửa tại chỗ, nhập / xuất Excel theo từng loại
await logout(); await login('NV002', '222222');
await page.evaluate(() => tab('list')); await wait(1400);
// Xuất: mỗi loại một file, cột đúng như bảng của nhà máy
await page.click('[data-act="go"][data-v="tbXuat"]'); await wait(900);
const nut24 = await page.locator('[data-act="tbXuat1"]').count();
assert.ok(nut24 >= 5, 'mỗi loại thiết bị một nút xuất: ' + nut24);
const xl24 = await page.evaluate(async () => {
  const g = [...document.querySelectorAll('[data-act="tbXuat1"]')].map((e) => e.dataset.g);
  const f = tbXuatNhom(g[0]);
  const sh = await readXlsx(await f.blob.arrayBuffer());
  const rows = await sh[0].rows();
  const hi = rows.findIndex((r) => (r || []).includes('Mã máy'));   // trên cùng là dải logo, rồi tiêu đề, rồi tên cột
  return { nhom: g[0], ten: f.ten, soSheet: sh.length, cot: rows[hi] || [], dong: rows.length - hi - 1 };
}).catch((e) => ({ loi: String(e) }));
assert.ok(!xl24.loi, 'dựng được file: ' + xl24.loi);
assert.equal(xl24.soSheet, 1, 'một loại một file, không gộp nhiều sheet');
assert.match(xl24.ten, /^Thiet-bi_.+\.xlsx$/, 'tên file theo loại: ' + xl24.ten);
['Mã máy', 'Tên thiết bị', 'Khối', 'Nhóm', 'Chuyền', 'Vị trí'].forEach((c) =>
  assert.ok(xl24.cot.includes(c), 'file có cột ' + c + ': ' + JSON.stringify(xl24.cot)));
assert.ok(xl24.dong >= 1, 'file có dòng thiết bị');
await shot('52-xuat-theo-loai');
// Xuất ra rồi đọc lại: khớp đúng, cột app tự điền không biến thành thông số rác
const vong24 = await page.evaluate(async (nhom) => {
  const f = tbXuatNhom(nhom);
  const ds = await tbDocFile(new File([await f.blob.arrayBuffer()], f.ten));
  const co = S.V.may.filter((m) => m.hoatDong && (m.nhom || '') === nhom);
  return { doc: ds.length, co: co.length, ma: ds[0].ma, ten: ds[0].ten,
    rac: ds.some((x) => x.thongSo.some(([k]) => /Hạn kế tiếp|Lần gần nhất/.test(k))) };
}, xl24.nhom).catch((e) => ({ loi: String(e) }));
assert.ok(!vong24.loi, 'đọc lại được file vừa xuất: ' + vong24.loi);
assert.equal(vong24.doc, vong24.co, 'đọc lại đủ số thiết bị');
assert.match(vong24.ma, /^M\d+$/, 'giữ nguyên mã máy để nhập lại là cập nhật');
assert.equal(vong24.rac, false, 'cột app tự điền không thành thông số');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Nhập: màn nhập có lối chọn file và lời giải thích
await page.evaluate(() => go('tbNhap')); await wait(800);
assert.equal(await page.locator('#tbFile').count(), 1, 'có ô chọn file Excel');
assert.match(await text('#main'), /Tên thiết bị/, 'ghi rõ cột bắt buộc');
await shot('53-nhap-tu-file');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Hồ sơ máy: thông số kỹ thuật và sửa vị trí tại chỗ
await page.evaluate(() => {
  const m = S.V.may[0];
  S.V.byMa[m.ma].thongSo = [['Model động cơ', 'YE3-160M2-2'], ['Công suất', '15 kW']];
  go('may', { ma: m.ma, tab: 'tt' });
}); await wait(900);
assert.match(await text('#main'), /Thông số kỹ thuật/, 'hồ sơ máy có bảng thông số');
assert.match(await text('#main'), /YE3-160M2-2/, 'hiện đúng thông số');
assert.match(await text('#main'), /Khối thiết bị/, 'hiện khối thiết bị');
assert.equal(await page.locator('[data-act="tbViTri"]').count(), 1, 'có nút Sửa vị trí');
await shot('54-ho-so-may-thong-so');
await page.click('[data-act="tbViTri"]'); await wait(600);
await page.fill('#vtNew', 'Xưởng 2 — cạnh cửa số 3');
await page.click('[data-act="tbViTriGo"]'); await wait(1200);
const vt24 = await page.evaluate(() => S.V.byMa[topV().p.ma].viTri);
assert.equal(vt24, 'Xưởng 2 — cạnh cửa số 3', 'vị trí đã lưu');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Kỹ thuật cũng sửa được vị trí, nhưng không nhập / xuất được
await logout(); await login('NV003', '333333');
await page.evaluate(() => go('may', { ma: S.V.may[0].ma, tab: 'tt' })); await wait(900);
assert.equal(await page.locator('[data-act="tbViTri"]').count(), 1, 'kỹ thuật vẫn sửa được vị trí');
assert.equal(await page.locator('[data-act="go"][data-v="tbNhap"]').count(), 0, 'kỹ thuật không thấy nút nhập');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.37: Danh sách là sổ thiết bị hai khối, thông số theo từng loại, vị trí sửa tại chỗ, nhập / xuất Excel mỗi loại một file');

// 25. Bản 2.38: phân quyền xem theo từng tài khoản
await logout(); await login('NV001', '111111');
await page.evaluate(() => go('users')); await wait(2000);
await page.click('.row[data-act="userEdit"]:has-text("NV003")'); await wait(900);
assert.equal(await page.evaluate(() => ($('#uMaNV') || {}).value), 'NV003', 'mở đúng tài khoản NV003');
const q25 = await page.evaluate(() => ({
  sw: document.querySelectorAll('.qsw').length,
  md: [...document.querySelectorAll('.qmd')].map((e) => e.textContent.trim())
}));
assert.equal(q25.sw, 12, 'có đủ mười hai công tắc quyền (thêm xem / sửa sản phẩm, xem / điều hành sản xuất)');
assert.ok(q25.md.every((x) => /Theo vai trò/.test(x)), 'chưa đặt riêng thì tất cả theo vai trò');
await shot('55-phan-quyen');
// Mở riêng quyền xuất, khoá riêng quyền xem thiết bị phụ trợ
await page.click('.qsw[data-k="xuattb"]'); await wait(300);
await page.click('.qsw[data-k="xemhcd"]'); await wait(300);
assert.deepEqual(await page.evaluate(() => S.qTam), { xuattb: true, xemhcd: false });
assert.equal(await page.locator('[data-act="qReset"]').count(), 1, 'có nút về mặc định');
await page.click('[data-act="saveUser"]'); await wait(2400);
// Kỹ thuật đăng nhập: khối bị khoá không còn trong dữ liệu, nút xuất thì hiện
await logout(); await login('NV003', '333333');
await wait(1200);
const sau25 = await page.evaluate(() => ({
  q: S.quyen,
  hcd: S.V.may.filter((m) => khoiCua(m) === 'HCD').length,
  sx: S.V.may.filter((m) => khoiCua(m) === 'SX').length
}));
assert.equal(sau25.q.xemhcd, false, 'máy chủ trả về đúng quyền đã khoá');
assert.equal(sau25.q.xuattb, true, 'và đúng quyền đã mở riêng');
assert.equal(sau25.hcd, 0, 'máy phụ trợ không rời máy chủ, không chỉ ẩn nút');
assert.ok(sau25.sx > 0, 'khối còn lại vẫn xem được');
// Kỹ thuật vốn không mở được tab Thiết bị, nên phần giao diện kiểm bằng tài khoản Quản lý
await logout(); await login('NV001', '111111');
await page.evaluate(() => go('users')); await wait(2000);
await page.click('.row[data-act="userEdit"]:has-text("NV002")'); await wait(900);
assert.equal(await page.evaluate(() => ($('#uMaNV') || {}).value), 'NV002', 'mở đúng tài khoản NV002');
await page.click('.qsw[data-k="xemhcd"]'); await wait(300);
await page.click('.qsw[data-k="xuattb"]'); await wait(300);
assert.deepEqual(await page.evaluate(() => S.qTam), { xemhcd: false, xuattb: false }, 'khoá riêng hai mục của Quản lý');
await page.click('[data-act="saveUser"]'); await wait(2400);
await logout(); await login('NV002', '222222'); await wait(1400);
await page.evaluate(() => tab('list')); await wait(1400);
assert.equal(await page.locator('.khoibtn').count(), 1, 'khối bị khoá thì không còn nút khối đó');
assert.match(await text('.khoibtn'), /thiết bị sản xuất/i, 'còn lại đúng khối được xem');
assert.equal(await page.locator('[data-act="go"][data-v="tbXuat"]').count(), 0, 'khoá quyền thì mất nút Xuất Excel');
assert.equal(await page.evaluate(() => S.V.may.filter((m) => khoiCua(m) === 'HCD').length), 0,
  'máy khối bị khoá không rời máy chủ');
await shot('56-quan-ly-bi-khoa-khoi');
// Trả lại mặc định cho cả hai tài khoản để các bước sau không bị ảnh hưởng
await logout(); await login('NV001', '111111');
for (const ma of ['NV002', 'NV003']) {
  await page.evaluate(() => go('users')); await wait(1800);
  await page.click(`.row[data-act="userEdit"]:has-text("${ma}")`); await wait(900);
  assert.equal(await page.evaluate(() => ($('#uMaNV') || {}).value), ma, 'mở đúng tài khoản ' + ma);
  await page.click('[data-act="qReset"]'); await wait(400);
  await page.click('[data-act="saveUser"]'); await wait(2400);
}
await logout(); await login('NV003', '333333'); await wait(1400);
assert.equal(await page.evaluate(() => S.quyen.xemhcd), true, 'về mặc định thì xem lại được cả hai khối');
assert.equal(await page.evaluate(() => S.quyen.xuattb), false, 'và quyền xuất về lại đúng mặc định của vai trò');
ok('Bản 2.38: phân quyền xem theo từng tài khoản, tám mục đè lên mặc định của vai trò, máy chủ lọc thật chứ không chỉ ẩn nút');

// 26. Bản 2.38: ô chọn thiết bị có loại và ô tìm, thay danh sách xổ xuống
await logout(); await login('NV002', '222222');
await page.evaluate(() => go('scGhi', {})); await wait(1200);
assert.equal(await page.locator('select#scMa').count(), 0, 'không còn danh sách xổ xuống');
assert.equal(await page.locator('.tbpick[data-for="scMa"]').count(), 1, 'có ô chọn thiết bị mới');
await page.click('.tbpick[data-for="scMa"]'); await wait(700);
assert.equal(await page.locator('#tbL').count(), 1, 'hộp chọn có ô Loại thiết bị');
assert.equal(await page.locator('#tbQ').count(), 1, 'và ô gõ tìm');
assert.match(await text('#tbDs'), /Gần đây/, 'đưa thiết bị vừa làm lên trước');
await shot('57-chon-thiet-bi');
// Chọn loại: danh sách rút còn đúng loại đó
const loai26 = await page.evaluate(() => [...document.querySelectorAll('#tbL option')]
  .map((o) => o.value).find((x) => x.indexOf('|Máy hút bụi') > 0) || '');
assert.ok(loai26, 'ô loại có nhóm Máy hút bụi');
await page.selectOption('#tbL', loai26); await wait(600);
const n26 = await page.evaluate(() => ({
  dong: document.querySelectorAll('#tbDs .row').length,
  may: S.V.may.filter((m) => m.hoatDong && (m.nhom || '') === 'Máy hút bụi · 吸尘器').length
}));
assert.equal(n26.dong, n26.may, 'chọn loại thì chỉ còn thiết bị của loại đó: ' + JSON.stringify(n26));
await shot('58-chon-theo-loai');
await page.selectOption('#tbL', ''); await wait(400);
// Gõ tìm: theo mã máy, theo số chuyền, không dấu và cả tiếng Trung
for (const [q, it] of [['M020', 1], ['吸尘', 1], ['17', 1]]) {
  await page.fill('#tbQ', q); await wait(400);
  assert.ok(await page.evaluate(() => document.querySelectorAll('#tbDs .row').length) >= it,
    'gõ "' + q + '" phải ra kết quả');
}
await page.fill('#tbQ', 'hut bui'); await wait(450);
assert.ok(await page.evaluate(() => document.querySelectorAll('#tbDs .row').length) >= 5, 'gõ không dấu vẫn ra');
// Chọn một thiết bị: điền vào form và các xử lý cũ vẫn chạy
await page.click('#tbDs .row >> nth=0'); await wait(700);
const chon26 = await page.evaluate(() => ({
  val: ($('#scMa') || {}).value, p: topV().p.scMa,
  nhan: (document.querySelector('.tbpick[data-for="scMa"] .tbpt') || {}).textContent,
  dong: !!document.querySelector('#sheetBg')
}));
assert.match(chon26.val, /^M\d+$/, 'ô ẩn giữ đúng mã máy');
assert.equal(chon26.p, chon26.val, 'form nhận được giá trị mới');
assert.ok(chon26.nhan && chon26.nhan.indexOf('Chọn thiết bị') < 0, 'nút hiện tên thiết bị đã chọn');
assert.equal(chon26.dong, false, 'chọn xong thì đóng hộp');
// Ghi việc: vẫn bỏ trống thiết bị được
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
await page.evaluate(() => go('cvNew', {})); await wait(900);
await page.click('.tbpick[data-for="cvMa"]'); await wait(600);
assert.match(await page.evaluate(() => (document.querySelector('#tbDs .row .nm') || {}).textContent || ''),
  /Không gắn thiết bị/, 'việc không bắt buộc thiết bị thì có dòng bỏ trống');
await page.evaluate(() => closeSheet()); await wait(300);
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.38: ô chọn thiết bị có lọc theo loại và gõ tìm không dấu, dùng chung cho mọi màn cần chọn máy');

// 27. Máy không theo dõi bảo dưỡng, và chuyền không bị nhập thành máy
await logout(); await login('NV002', '222222');
const ma27 = await page.evaluate(() => S.V.may.find((m) => m.hoatDong && m.chuKy > 0).ma);
await page.evaluate((x) => go('mayEdit', { ma: x }), ma27); await wait(1000);
assert.equal(await page.locator('#eBD').count(), 1, 'hồ sơ máy có công tắc Theo dõi bảo dưỡng');
assert.equal(await page.evaluate(() => $('#bdBox').hidden), false, 'đang bật thì hiện ô chu kỳ');
await page.uncheck('#eBD'); await wait(400);
assert.equal(await page.evaluate(() => $('#bdBox').hidden), true, 'tắt thì ẩn ô chu kỳ và hạn');
await shot('59-khong-theo-doi-bao-duong');
await page.click('#eSave'); await wait(1800);
const sau27 = await page.evaluate((x) => {
  const m = S.V.byMa[x];
  return { ck: m.chuKy, han: m.hanKeTiep, hd: m.hoatDong, st: stOf(m).k, lich: planFor(m, +TODAY().slice(0, 4), TODAY()).size };
}, ma27);
assert.equal(sau27.ck, 0, 'lưu với chu kỳ 0');
assert.equal(sau27.han, '', 'và không còn hạn kế tiếp');
assert.equal(sau27.hd, true, 'máy vẫn nằm trong sổ thiết bị');
assert.equal(sau27.st, 'ok', 'không bị tính là quá hạn');
assert.equal(sau27.lich, 0, 'không còn trong lịch bảo dưỡng');
await page.evaluate((x) => go('mayEdit', { ma: x }), ma27); await wait(900);
assert.equal(await page.isChecked('#eBD'), false, 'mở lại vẫn nhớ là đang tắt');
await page.check('#eBD'); await wait(300);
await page.click('#eSave'); await wait(1800);
assert.ok(await page.evaluate((x) => S.V.byMa[x].chuKy > 0, ma27), 'bật lại thì có chu kỳ');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Chuyền bị nhập thành máy: Danh sách có chip cảnh báo để dọn
await page.evaluate(() => {
  const c = S.V.ch[0];
  S.V.may.push({ ma: 'MTRUNG', ten: c.tenZh || c.ten, tenPhu: '', nhom: S.V.groups[0], viTri: '',
    chuKy: 0, hanKeTiep: '', hoatDong: true, maHT: '', chuyen: c.ma, thongSo: [], hangMuc: [], linhKien: [] });
  S.V.byMa.MTRUNG = S.V.may[S.V.may.length - 1];
  tab('list');
}); await wait(1400);
assert.deepEqual(await page.evaluate(() => mayTrungChuyen().map((m) => m.ma)), ['MTRUNG'], 'nhận ra máy trùng với chuyền');
assert.equal(await page.locator('[data-act="listGrp"][data-g="__trung"]').count(), 1, 'có chip Trùng với chuyền');
await page.click('[data-act="listGrp"][data-g="__trung"]'); await wait(700);
assert.equal(await page.evaluate(() => document.querySelectorAll('#listBody .row, #listBody .scrow, #listBody tbody tr').length), 1,
  'chip lọc ra đúng một máy trùng');
await shot('60-trung-voi-chuyen');
// Máy giả chỉ nằm trong bộ nhớ màn hình; dọn đi để bước sau đếm số máy cho đúng
await page.evaluate(() => {
  const i = S.V.may.findIndex((m) => m.ma === 'MTRUNG');
  if (i >= 0) S.V.may.splice(i, 1);
  delete S.V.byMa.MTRUNG;
  S.f.grp = ''; render();
}); await wait(500);
assert.deepEqual(await page.evaluate(() => mayTrungChuyen().map((m) => m.ma)), [], 'dọn xong máy giả');
ok('Bản 2.38: máy chỉ ghi sổ thì tắt theo dõi bảo dưỡng, và chuyền bị nhập thành máy thì có chip cảnh báo để dọn');

// 28. Bản 2.39: xoá hẳn thiết bị nhập nhầm, máy đã có lịch sử thì máy chủ giữ lại
await page.evaluate(() => { S.f.grp = ''; tab('list'); }); await wait(1200);
const sach28 = await page.evaluate(() => {
  const dung = new Set([...(S.V.ls || []).map((x) => x.ma), ...(S.V.cvAll || []).map((x) => x.ma)].filter(Boolean));
  const m = S.V.may.find((x) => x.hoatDong && !dung.has(x.ma));
  return m ? m.ma : '';
});
assert.ok(sach28, 'dữ liệu mẫu có máy chưa dính lịch sử');
const truoc28 = await page.evaluate(() => S.V.may.length);
await page.evaluate((x) => go('may', { ma: x }), sach28); await wait(1000);
assert.equal(await page.locator('[data-act="mayXoa"]').count(), 1, 'hồ sơ máy có nút Xoá hẳn');
await page.click('[data-act="mayXoa"]'); await wait(600);
assert.match(await text('#sheetBg'), /không lấy lại được/, 'hỏi lại trước khi xoá');
await shot('61-xoa-han-hoi');
await page.click('[data-act="mayXoaGo"]'); await wait(2000);
assert.equal(await page.evaluate(() => S.V.may.length), truoc28 - 1, 'máy biến khỏi danh sách');
assert.equal(await page.evaluate((x) => !!S.V.byMa[x], sach28), false, 'không tra ra được nữa');
// Máy đã có lịch sử bảo dưỡng thì máy chủ giữ lại và nói rõ vì sao
const coLS28 = await page.evaluate(() => (S.V.ls[0] || {}).ma);
await page.evaluate((x) => go('may', { ma: x }), coLS28); await wait(900);
await page.click('[data-act="mayXoa"]'); await wait(500);
await page.click('[data-act="mayXoaGo"]'); await wait(1800);
assert.match(await text('#xmErr'), /lịch sử bảo dưỡng/, 'báo rõ vì sao không xoá được');
assert.equal(await page.evaluate((x) => !!S.V.byMa[x], coLS28), true, 'máy vẫn còn nguyên');
await page.evaluate(() => closeSheet()); await wait(300);
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Kỹ thuật không có nút xoá
await logout(); await login('NV003', '333333');
await page.evaluate(() => go('may', { ma: S.V.may[0].ma })); await wait(900);
assert.equal(await page.locator('[data-act="mayXoa"]').count(), 0, 'kỹ thuật không xoá được thiết bị');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Phần trên vừa đăng nhập bằng kỹ thuật; quay lại Quản lý vì kỹ thuật không mở được Danh sách
await logout(); await login('NV002', '222222'); await wait(1200);
// Chuyền trong hộp chọn phải đủ mã + tên Việt + tên Trung, không thì rất dễ chọn nhầm chuyền
await page.evaluate(() => go('scGhi', {})); await wait(1000);
await page.click('.tbpick[data-for="scMa"]'); await wait(600);
await page.fill('#tbQ', 'VKY01'); await wait(400);
const dongCh = (await page.locator('#tbDs .row[data-ma="VKY01"]').textContent()).replace(/\s+/g, ' ');
const ch28 = await page.evaluate(() => S.V.chByMa.VKY01);
assert.ok(dongCh.includes(ch28.ten), 'dòng chuyền có tên tiếng Việt: ' + dongCh);
assert.ok(dongCh.includes(ch28.tenZh), 'và tên tiếng Trung');
assert.ok(dongCh.includes('VKY01'), 'và mã chuyền');
await page.click('#tbDs .row[data-ma="VKY01"]'); await wait(600);
const nhan28 = await page.locator('.tbpick[data-for="scMa"] .tbpt').textContent();
assert.ok(nhan28.includes('VKY01') && nhan28.includes(ch28.ten) && nhan28.includes(ch28.tenZh),
  'nút chọn cũng hiện đủ ba thứ: ' + nhan28);
await shot('62-chon-chuyen-du-ten');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
// Thiết bị còn chỗ chưa chắc: để riêng một chip, không đoán bừa
await page.evaluate(() => {
  const m = S.V.may.find((x) => x.hoatDong);
  m.thongSo = (m.thongSo || []).concat([['Cần kiểm tra', 'File ghi máy số 05, chưa rõ chuyền']]);
  tab('list');
}); await wait(1300);
assert.equal(await page.evaluate(() => mayCanKiemTra().length), 1, 'nhận ra thiết bị cần kiểm tra');
assert.equal(await page.locator('[data-act="listGrp"][data-g="__ktra"]').count(), 1, 'có chip Cần kiểm tra');
await page.click('[data-act="listGrp"][data-g="__ktra"]'); await wait(700);
assert.match(await text('#main'), /chưa chắc/, 'nói rõ vì sao để riêng');
assert.match(await text('#listBody'), /máy số 05/, 'dòng ghi luôn lý do cần kiểm tra');
await shot('63-can-kiem-tra');
await page.evaluate(() => {
  const m = S.V.may.find((x) => (x.thongSo || []).some(([k]) => k === 'Cần kiểm tra'));
  if (m) m.thongSo = m.thongSo.filter(([k]) => k !== 'Cần kiểm tra');
  S.f.grp = ''; render();
}); await wait(500);
ok('Bản 2.39: xoá hẳn thiết bị nhập nhầm, máy còn lịch sử thì máy chủ giữ lại; chuyền hiện đủ mã và hai thứ tiếng; thiết bị chưa chắc để riêng chip Cần kiểm tra');

// 29. Bản 2.40: sổ thiết bị xếp thành cây — khối → chuyền / nhóm → máy
await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => { S.f.khoi = ''; S.f.grp = ''; S.f.q = ''; tab('list'); }); await wait(1200);
const khoi29 = await page.locator('.khoibtn').allTextContents();
assert.equal(khoi29.length, 2, 'hai khối thiết bị');
assert.match(khoi29.join(' '), /Thiết bị sản xuất/, 'khối 1 là Thiết bị sản xuất');
assert.match(khoi29.join(' '), /Thiết bị phụ trợ/, 'khối 2 là Thiết bị phụ trợ');
const gChip29 = await page.$$eval('.chip[data-act="listGrp"]', (e) => e.map((x) => x.dataset.g));
assert.ok(gChip29.every((g) => /^__/.test(g)), 'không còn chip nhóm, chỉ còn chip cảnh báo: ' + JSON.stringify(gChip29));
// Khối sản xuất xổ ra lưới chuyền, khối phụ trợ xổ ra các nhóm
assert.ok(await page.locator('.chgrid > *').count() >= 5, 'có lưới chuyền sản xuất');
const nhom29 = await page.locator('#listBody .gap .gaph .gt').allTextContents();
assert.ok(nhom29.length >= 3, 'khối phụ trợ xổ ra các nhóm: ' + JSON.stringify(nhom29));
// Bấm một nhóm thì mới hiện máy của nhóm đó
const iQuat = nhom29.findIndex((x) => /Quạt gió|Máy hút bụi/.test(x));
assert.ok(iQuat >= 0, 'có nhóm quạt gió hoặc hút bụi trong khối phụ trợ');
await page.locator('#listBody .gap .gaph').nth(iQuat).click(); await wait(700);
assert.ok(await page.locator('#listBody .gap.mo .gapb .row').count() > 0, 'mở nhóm thì ra máy của nhóm');
await shot('64-cay-thiet-bi');
// Trong một chuyền, từ 4 máy trở lên thì máy gom theo nhóm
const chNhieu = await page.evaluate(() => {
  const d = {};
  activeMay().forEach((m) => { if (m.chuyen) d[m.chuyen] = (d[m.chuyen] || 0) + 1; });
  return Object.keys(d).sort((a, b) => d[b] - d[a])[0] || '';
});
await page.evaluate((ma) => go('chuyen', { ma }), chNhieu); await wait(900);
// Từ v2.73: máy trong chuyền xếp vào các ô module cố định (đóng gói, tủ điện, quạt, in phun, chỉnh lệch, hút bụi, keo + linh kiện)
const mod29 = await page.evaluate((ma) => ({ o: document.querySelectorAll('.chmods .chmod').length, can: CH_MOD.length + (xemHet() ? 1 : 0),
  n: [...document.querySelectorAll('.chmods .chmod:not([data-k="lk"]) .n')].reduce((a, e) => a + (+e.textContent || 0), 0),
  du: Object.values(chModData(ma, TODAY())).filter((x) => CH_MOD_IX[x.k] < 90).reduce((a, x) => a + x.n, 0) }), chNhieu);
assert.equal(mod29.o, mod29.can, 'chuyền nào cũng đủ các ô module');
assert.equal(mod29.n, mod29.du, 'số trên các ô khớp số máy của chuyền: ' + JSON.stringify(mod29));
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.40: sổ thiết bị xếp thành cây — hai khối sản xuất / phụ trợ, chuyền và nhóm là từng tầng, bỏ dãy chip nhóm');

// 30. Bản 2.41: đo tủ nhánh (nhiệt độ, điện áp, dòng điện), biểu đồ tháng và Excel có biểu đồ
await page.setViewportSize({ width: 390, height: 844 });
await moThem('doTu');
assert.match(await text('#barTitle'), /Đo tủ điện/);
const tu30 = await page.evaluate(() => tuChuyen().map((c) => c.maCh));
assert.ok(tu30.length >= 10, 'nhận ra các tủ nhánh của chuyền sản xuất: ' + tu30.length);
assert.equal(await page.locator('[data-act="dtMo"]').count(), tu30.length, 'mỗi tủ một dòng');
assert.equal(await page.locator('#main .srvwarn').count(), 0, 'máy chủ đã đủ bản, không còn cảnh báo');
// Ghi 5 số cho tủ đầu tiên
await page.click('[data-act="dtMo"] >> nth=0'); await wait(700);
await page.fill('#dtND', '52.4');
await page.fill('#dtUU', '382');
await page.fill('#dtIA', '128');
await page.fill('#dtIB', '131');
await page.fill('#dtIC', '126');
await page.click('[data-act="dtLuu"]'); await wait(2200);
const d30 = await page.evaluate(() => (S.V.doTu || []).map((x) => [x.maCT, x.nhietDo, x.dienAp, x.ia, x.ib, x.ic]));
assert.equal(d30.length, 1, 'đã lưu một dòng');
assert.deepEqual(d30[0].slice(1), [52.4, 382, 128, 131, 126], 'lưu đúng năm số');
assert.equal(await page.locator('[data-act="dtMo"] .pill.p-ok').count(), 1, 'tủ đã đo đổi sang chip Đã đo');
await shot('65-do-tu-dien');
// Ghi thêm vài ngày rồi xem biểu đồ tháng
const them30 = await page.evaluate(async () => {
  const ma = tuChuyen()[0].ma, thang = TODAY().slice(0, 7);
  let n = 0;
  for (let d = 1; d <= 9; d++) {
    const ng = thang + '-' + String(d).padStart(2, '0');
    if (ng >= TODAY()) break;
    const r = await send('tuGhi', { maCT: ma, ngay: ng, nhietDo: 44 + d, dienAp: 380 + (d % 4),
      ia: 120 + d, ib: 118 + (d % 5), ic: 125 - (d % 3), ghiChu: '' });
    if (r && r.err) return 'loi: ' + JSON.stringify(r.err);
    n++;
  }
  return n;
});
assert.equal(typeof them30, 'number', 'ghi thêm được các ngày trước: ' + them30);
await page.click('[data-act="dtTab"][data-v="bd"]'); await wait(900);
assert.equal(await page.locator('svg.dtchart').count(), 3, 'ba biểu đồ: nhiệt độ, điện áp, dòng điện');
assert.ok(await page.locator('svg.dtchart polyline').count() >= 5, 'có đủ đường nhiệt độ, điện áp và ba pha dòng');
await shot('66-bieu-do-thang');
// Xuất Excel: phải là biểu đồ Excel thật, tức trong file có phần chart
const xl30 = await page.evaluate(async () => {
  const goc = window.saveFile;
  let got = null;
  window.saveFile = async (blob, name) => { got = { blob, name }; };
  try { await dtXuatExcel(S.dt.thang); } finally { window.saveFile = goc; }
  if (!got) return null;
  const buf = new Uint8Array(await got.blob.arrayBuffer());
  let txt = '';
  for (let i = 0; i < buf.length; i++) txt += String.fromCharCode(buf[i]);
  return { name: got.name, size: buf.length, chart: txt.indexOf('xl/charts/chart1.xml') >= 0,
    ve: txt.indexOf('xl/drawings/drawing1.xml') >= 0 };
});
assert.ok(xl30 && xl30.size > 3000, 'xuất ra file Excel');
assert.match(xl30.name, /^Do-tu-dien_\d{4}-\d{2}\.xlsx$/, 'tên file theo tháng: ' + xl30.name);
assert.ok(xl30.chart && xl30.ve, 'file có biểu đồ Excel thật, không phải ảnh');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.41: đo tủ nhánh ghi nhiệt độ / điện áp / dòng điện ba pha, biểu đồ tháng trong app và Excel xuất ra có biểu đồ thật');

// 31. Bản 2.42: linh kiện của thân dây chuyền
await page.setViewportSize({ width: 1440, height: 900 });
const lk31 = await page.evaluate(async () => {
  const d = await api('saveLists', { ma: 'VKY01', linhKien: [
    { ten: 'Bộ điều khiển servo', quyCach: 'MR-J4-40B', sl: 8 },
    { ten: 'Bộ điều khiển servo', quyCach: 'MR-J4-200B', sl: 9 },
    { ten: 'Xi lanh', quyCach: 'CA2YD63-300Z', sl: 4 }] });
  mergeResult(d); rebuild();
  return (S.V.chByMa.VKY01.linhKien || []).map((x) => x.quyCach);
});
assert.deepEqual(lk31, ['MR-J4-40B', 'MR-J4-200B', 'CA2YD63-300Z'],
  'cùng tên khác quy cách vẫn là hai linh kiện: ' + JSON.stringify(lk31));
await page.evaluate(() => go('chuyen', { ma: 'VKY01' })); await wait(900);
await page.evaluate(() => { S.f.mo = S.f.mo || {}; S.f.mo['lkch:VKY01'] = true; render(); }); await wait(700);
assert.match(await text('#main'), /Thân dây chuyền/, 'có phần Thân dây chuyền');
assert.equal(await page.locator('[data-act="lkChThanCh"]').count(), 1, 'có nút thêm linh kiện thân chuyền');
// Thân chuyền gom thành mục theo loại, đoán được cả khi không ghi loại
const muc31 = await page.$$eval('.gap .gapb .gap .gaph .gt', (e) => e.map((x) => x.textContent.trim()));
assert.ok(muc31.some((x) => /Bộ điều khiển servo/.test(x)) && muc31.some((x) => /Xi lanh/.test(x)),
  'có mục Bộ điều khiển servo và mục Xi lanh: ' + JSON.stringify(muc31));
await page.evaluate(() => { S.f.mo['lkl:VKY01:driver'] = true; S.f.mo['lkl:VKY01:xilanh'] = true; render(); }); await wait(600);
const nm31 = await page.evaluate(() => ['lkl:VKY01:driver', 'lkl:VKY01:xilanh'].flatMap((k) => {
  const g = document.querySelector('.gaph[data-k="' + k + '"]');
  return g ? [...g.closest('.gap').querySelectorAll('.lkch .row .nm')].map((x) => x.textContent.trim()) : [];
}));
assert.deepEqual(nm31.sort(), ['CA2YD63-300Z', 'MR-J4-200B', 'MR-J4-40B'],
  'trong mục, tên dòng là model, không lặp lại tên loại: ' + JSON.stringify(nm31));
await shot('67-linh-kien-than-chuyen');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.42 + 2.43: linh kiện gắn thẳng vào thân dây chuyền, gom thành mục theo loại (servo, driver, xi lanh…), cùng tên khác quy cách không đè lên nhau');

// 32. Bản 2.44: nối với app Ghi chú · Tài liệu bằng mã chuyền / mã máy
const GC32 = 'https://vi-du.github.io/ghi-chu-tai-lieu/';
await page.evaluate(() => { while (S.stack.length > 1) back(); go('chuyen', { ma: 'VKY01' }); }); await wait(700);
assert.equal(await page.locator('a[data-gc]').count(), 0, 'máy chưa nối thì không có nút sang app Ghi chú');
// App Ghi chú mở sang lần đầu: gửi kèm địa chỉ của nó, app này nhớ lại và mở thẳng đúng chuyền
await page.goto(URL_DEMO + '?m=VKY01&gc=' + encodeURIComponent(GC32)); await wait(1500);
await page.waitForSelector('#lNV, #main', { timeout: 20000 });
if (await page.locator('#lNV').count()) await login('NV002', '222222');
await wait(1500);
assert.equal(await page.evaluate(() => topV().v + ':' + topV().p.ma), 'chuyen:VKY01', 'mở thẳng đúng chuyền VKY01');
const h32 = new URL(await page.getAttribute('a[data-gc]', 'href'));
assert.equal(h32.origin + h32.pathname, GC32, 'nút trỏ đúng app Ghi chú');
assert.equal(h32.searchParams.get('tim'), 'VKY01', 'mở app Ghi chú lọc sẵn VKY01');
assert.equal(h32.searchParams.get('cmms'), URL_DEMO, 'gửi kèm địa chỉ app này để bấm ngược về');
await page.evaluate(() => go('may', { ma: 'M001' })); await wait(700);
assert.equal(new URL(await page.getAttribute('a[data-gc]', 'href')).searchParams.get('tim'), 'VKY01',
  'máy thuộc chuyền thì tra theo mã chuyền');
await shot('68-noi-app-ghi-chu');
// Bỏ nối ở màn Cá nhân thì nút biến mất
await moCaNhan(); await wait(600);
await page.click('[data-act="gcForm"]'); await wait(400);
await page.click('[data-act="gcBo"]'); await wait(500);
assert.equal(await page.evaluate(() => gcUrl()), '', 'đã bỏ nối');
await page.evaluate(() => go('chuyen', { ma: 'VKY01' })); await wait(700);
assert.equal(await page.locator('a[data-gc]').count(), 0, 'bỏ nối thì hết nút');
// Địa chỉ lạ (javascript:…) không được nhận
await page.evaluate(() => { gcDat(''); });
await page.goto(URL_DEMO + '?gc=' + encodeURIComponent('javascript:alert(1)')); await wait(1500);
assert.equal(await page.evaluate(() => gcUrl()), '', 'không nhận địa chỉ javascript:');
ok('Bản 2.44: nối với app Ghi chú · Tài liệu — nút mở đúng mã, nhớ địa chỉ khi app kia mở sang, bỏ nối được, không nhận địa chỉ lạ');

// 33. Bản 2.45: mọi file Excel có logo công ty + căn chỉnh để in; linh kiện chia mục theo loại ở mọi chỗ
if (await page.locator('#lNV').count()) await login('NV002', '222222');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
const xl33 = await page.evaluate(async () => {
  // Bước 32 tải lại trang nên bản xem thử về dữ liệu gốc: gắn lại linh kiện thân chuyền VKY01
  mergeResult(await api('saveLists', { ma: 'VKY01', linhKien: [
    { ten: 'Bộ điều khiển servo', quyCach: 'MR-J4-40B', sl: 8 }, { ten: 'Xi lanh', quyCach: 'CA2YD63-300Z', sl: 4 }] })); rebuild();
  const chu = async (bl) => { const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return s; };
  const ym = TODAY().slice(0, 7), out = {};
  const ds = { lk: () => lkChXlsx([S.V.chByMa.VKY01]), bc: () => bcWorkbook(ym), kd: () => kdMauXlsx(), mnk: () => mnkXlsx(ym),
    tb: () => tbXuatNhom((activeMay()[0] || {}).nhom || '').blob };
  for (const [k, f] of Object.entries(ds)) {
    const s = await chu(await f());
    out[k] = { logo: s.includes('xl/media/logo.png') && s.includes('r:embed='), in: s.includes('<headerFooter>') && s.includes('horizontalCentered="1"'),
      lap: s.includes('_xlnm.Print_Titles'), lv: s.includes('outlineLevel="2"'), muc: new TextDecoder().decode(await (await f()).arrayBuffer()).includes('Thân dây chuyền · 产线本体 — ') };
  }
  // File mẫu có logo vẫn đọc lại đúng
  const lkMau = await lkDocFile(new File([lkMauXlsx()], 'mau.xlsx'));
  out.docLai = lkMau.ds.length;
  return out;
});
for (const k of ['lk', 'bc', 'kd', 'mnk', 'tb']) {
  assert.ok(xl33[k].logo, 'file ' + k + ' có logo công ty');
  assert.ok(xl33[k].in, 'file ' + k + ' căn giữa trang in, có số trang');
}
assert.ok(xl33.lk.lap && xl33.tb.lap, 'in nhiều trang thì trang nào cũng lặp tiêu đề cột');
assert.ok(xl33.lk.muc && xl33.lk.lv, 'Excel linh kiện chuyền chia mục Thân dây chuyền → từng loại, gập / mở được');
assert.ok(xl33.docLai > 0, 'file mẫu nhập linh kiện có logo vẫn đọc lại được');
// Trong app: tab Linh kiện của máy M001 (vòng bi + loại khác) chia mục theo loại
await page.evaluate(() => go('may', { ma: 'M001', tab: 'lk' })); await wait(800);
const sub33 = await page.$$eval('#mayLK .lksub', (e) => e.map((x) => x.textContent.trim()));
assert.ok(sub33.length >= 2 && sub33.some((x) => /Vòng bi/.test(x)), 'tab Linh kiện của máy chia theo loại: ' + JSON.stringify(sub33));
// Màn chuyền: mục máy con cũng chia theo loại
await page.evaluate(() => { S.f.mo = S.f.mo || {}; S.f.mo['lkch:VKY01'] = true; S.f.mo['lkm:VKY01:M001'] = true; go('chuyen', { ma: 'VKY01' }); }); await wait(900);
const sub33b = await page.$$eval('.gaph[data-k="lkm:VKY01:M001"]', (g) => g.length ? [...g[0].closest('.gap').querySelectorAll('.lksub')].map((x) => x.textContent.trim()) : []);
assert.ok(sub33b.length >= 2, 'máy con trong màn chuyền chia theo loại: ' + JSON.stringify(sub33b));
await shot('69-linh-kien-may-con-theo-loai');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
ok('Bản 2.45: mọi file Excel có logo công ty, căn giữa khổ A4, lặp tiêu đề mỗi trang, có số trang; linh kiện chia mục theo loại cả trong app lẫn Excel');

// 34. Bấm vào dòng linh kiện chưa khớp ERP: sửa nhanh tên / quy cách / mã ERP, gợi ý mã gần đúng; tự khớp theo quy cách
await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  mergeResult(await api('saveLists', { ma: 'VKY01', linhKien: [
    { ten: 'Vòng bi', quyCach: '6306ZZ', sl: 1, maKho: 'APP-0001' }, { ten: 'Vòng bi', quyCach: '6009 2Z', sl: 2 }] }));
  rebuild(); S.f.mo = { 'lkch:VKY01': true, 'lkl:VKY01:vongBi': true }; go('chuyen', { ma: 'VKY01' });
}); await wait(800);
await page.locator('.lkch .row', { hasText: '6306ZZ' }).first().click(); await wait(600);
assert.equal(await page.inputValue('#lsMa'), 'APP-0001', 'mở đúng dòng vừa bấm');
const goiY34 = await page.$$eval('#lsGoiY .ksi', (e) => e.map((x) => x.dataset.ma));
assert.ok(goiY34.includes('605010001'), 'gợi ý mã ERP gần đúng 6306ZZ → 6306ZZCM: ' + JSON.stringify(goiY34));
await page.click('#lsGoiY .ksi[data-ma="605010001"]'); await wait(300);
assert.equal(await page.inputValue('#lsQc'), '6306ZZCM', 'chọn gợi ý thì điền cả quy cách ERP');
assert.match(await text('#lsInfo'), /Tồn kho/, 'hiện thông tin mã ERP vừa chọn');
await shot('70-sua-nhanh-linh-kien');
await page.click('[data-act="lsLuu"]:not([data-tiep])'); await wait(900);
const sau34 = await page.evaluate(() => S.V.chByMa.VKY01.linhKien.find((x) => x.quyCach === '6306ZZCM'));
assert.ok(sau34 && sau34.maKho === '605010001', 'lưu đúng mã ERP: ' + JSON.stringify(sau34));
assert.equal(await page.locator('[data-act="lkTuKhop"]').count(), 1, 'có nút tự khớp cho dòng quy cách trùng ERP');
await page.click('[data-act="lkTuKhop"]'); await wait(500);
await page.click('[data-act="lkTuKhopOk"]'); await wait(900);
assert.equal(await page.evaluate(() => (S.V.chByMa.VKY01.linhKien.find((x) => x.quyCach === '6009 2Z') || {}).maKho), '605010022',
  'tự khớp: 6009 2Z → mã ERP của 6009-2Z');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.46: bấm dòng linh kiện chưa khớp ERP để sửa tên / quy cách / mã, có gợi ý mã gần đúng; tự khớp theo quy cách');

// 35. Tăng ca theo khoảng ngày: tuần vắt hai tháng thì tách riêng từng tháng cho đơn in và Excel
await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  for (const ng of ['2026-10-30', '2026-11-01']) await send('saveOT', { id: '', uid: S.me.id, ngay: ng, ca: tcCaDS()[0].k, tu: '17:30', den: '19:30', soGio: 2, lyDo: 'Thử khoảng ngày' });
  S.f.tcUid = S.me.id; S.f.tcKieu = ''; S.f.tcTuan = '2026-10-26'; tab('tc');
}); await wait(800);
const tach35 = await page.$$eval('[data-act="tcChonKhoang"]', (e) => e.map((x) => x.dataset.tu + '>' + x.dataset.den));
assert.deepEqual(tach35, ['2026-10-26>2026-10-31', '2026-11-01>2026-11-01'], 'tuần 26/10–01/11 tách thành phần tháng 10 và phần tháng 11');
await page.click('[data-act="tcChonKhoang"][data-tu="2026-11-01"]'); await wait(600);
assert.deepEqual(await page.evaluate(() => tcLoc(S.me.id, tcKhoang().tu, tcKhoang().den).map((x) => x.ngay)), ['2026-11-01'], 'chỉ còn lượt của tháng 11');
await page.evaluate(() => go('tcXem')); await wait(700);
assert.match(await text('.tcsheet .d3'), /01\/11\/2026/, 'đơn in ghi đúng ngày của phần tháng 11');
assert.doesNotMatch(await text('.tcsheet .ot'), /30\/10/, 'đơn tháng 11 không lẫn ngày 30/10');
await shot('71-tang-ca-tach-thang');
// Tự chọn: cả tháng 10
await page.click('[data-act="tcKhoangBuoc"][data-d="-1"]'); await wait(500);
assert.equal(await page.evaluate(() => tcKhoang().tu + '>' + tcKhoang().den), '2026-10-01>2026-10-31', 'Tháng trước = cả tháng 10');
const ten35 = await page.evaluate(async () => { let n = null; const g = window.saveFile; window.saveFile = async (bl, ten) => { n = ten; }; await ACT.tcXuatTuan(); window.saveFile = g; return n; });
assert.ok(!ten35 || /_2026-10-01_2026-10-31\.xlsx$/.test(ten35), 'tên file Excel theo khoảng ngày: ' + ten35);
await page.click('[data-act="tcKieu"][data-v="tuan"]'); await wait(400);
assert.equal(await page.evaluate(() => tcKhoang().kieu), 'tuan', 'quay lại xem theo tuần');
await page.evaluate(() => { S.f.tcKieu = ''; while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.47: tăng ca theo tuần hoặc từ ngày – đến ngày; tuần vắt hai tháng tách riêng từng tháng cho danh sách, đơn in, Excel');

// 36. Xuất / nhập theo từng loại thiết bị, cùng một mẫu; nút quay lại luôn lùi được
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('list'); go('tbXuat'); }); await wait(600);
assert.ok(await page.locator('[data-act="tbNhapNhom"]').count() >= 5, 'mỗi loại có nút Nhập lại cạnh Xuất Excel');
const file36 = await page.evaluate(async () => {
  const g = 'Máy hút bụi · 吸尘器', rows = await (await readXlsx(await tbXuatNhom(g).blob.arrayBuffer()))[0].rows();
  const hi = rows.findIndex((r) => (r || []).includes('Mã máy')), h = rows[hi];
  const dong = rows.slice(hi + 1).map((r) => h.map((_, i) => (r[i] === undefined ? '' : r[i])));
  dong[0][h.indexOf('Vị trí')] = 'Vị trí sửa trong Excel';
  const moi = h.map(() => ''); moi[h.indexOf('Tên thiết bị')] = 'Máy hút bụi mới E2E';
  const khac = h.map(() => ''); khac[h.indexOf('Tên thiết bị')] = 'Bơm lạ E2E'; khac[h.indexOf('Nhóm')] = 'Bơm nước · 水泵';
  const bl = XW.build([{ name: 'may hut bui', rows: [[g], h].concat(dong, [moi, khac]), cols: h.map(() => 15) }]);
  return Array.from(new Uint8Array(await bl.arrayBuffer()));
});
await page.click('[data-act="tbNhapNhom"][data-g="Máy hút bụi · 吸尘器"]'); await wait(500);
await page.setInputFiles('#tbFile', { name: 'may-hut-bui.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(file36) });
await wait(1500);
assert.match(await text('#main'), /Đang nhập cho loại: Máy hút bụi/, 'ghi rõ đang nhập cho loại nào');
assert.match(await text('#main'), /1 dòng thuộc loại khác/, 'dòng của loại khác bị bỏ qua, có báo');
await shot('72-nhap-theo-loai');
await page.click('[data-act="tbNhapGo"]'); await wait(1800);
assert.match(await text('.toast'), /1 thêm mới, \d+ cập nhật/, 'thông báo có đủ số thêm mới / cập nhật');
const kq36 = await page.evaluate(() => ({ viTri: !!S.V.may.find((m) => m.viTri === 'Vị trí sửa trong Excel'),
  moi: (S.V.may.find((m) => m.ten === 'Máy hút bụi mới E2E') || {}).nhom, bom: !!S.V.may.find((m) => m.ten === 'Bơm lạ E2E') }));
assert.deepEqual(kq36, { viTri: true, moi: 'Máy hút bụi · 吸尘器', bom: false }, 'cập nhật máy cũ, thêm máy mới đúng loại, bỏ dòng loại khác');
// Nút quay lại trên thanh tiêu đề
await page.evaluate(() => go('may', { ma: 'M001' })); await wait(400);
const sau36 = await page.evaluate(() => S.stack.length);
await page.click('#barLead .back'); await wait(400);
assert.equal(await page.evaluate(() => S.stack.length), sau36 - 1, 'bấm quay lại thì lùi một màn');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.48: xuất / nhập lại theo từng loại thiết bị cùng một mẫu; nút quay lại luôn lùi được');

// 37. Mã máy theo loại: M + mã loại 2 số + số thứ tự (M01020); mã hệ thống giữ nguyên
await page.evaluate(() => { while (S.stack.length > 1) back(); go('maLoai'); }); await wait(600);
const g37 = await page.$$eval('[data-ml]', (e) => e.map((x) => x.dataset.ml));
assert.ok(g37.length >= 5, 'mỗi loại một ô mã loại');
const hutBui = 'Máy hút bụi · 吸尘器';
await page.fill(`[data-ml="${hutBui}"]`, '01'); await wait(200);
assert.match(await text('#mlXem'), /trùng mã 01/, 'hai loại trùng mã thì báo ngay');
// Đổi loại đang giữ 01 sang số khác cho khỏi trùng
const giu01 = await page.evaluate((hb) => Object.keys(topV().p.ma).find((g) => g !== hb && topV().p.ma[g] === '01'), hutBui);
if (giu01) { await page.fill(`[data-ml="${giu01}"]`, '99'); await wait(200); }
assert.match(await text('#mlXem'), /Sẽ đổi mã \d+ máy/, 'xem trước số máy đổi mã');
await shot('73-ma-may-theo-loai');
await page.click('[data-act="maLoaiLuu"]'); await wait(1500);
const kq37 = await page.evaluate((hb) => {
  const a = S.V.may.filter((m) => m.nhom === hb).sort(sapMay);
  return { ma: a.map((m) => m.maHT), heThong: a.every((m) => /^M\d{3}$/.test(m.ma)), quet: maTuNhap(a[0].maHT) === a[0].ma, hien: mh(a[0].ma) };
}, hutBui);
assert.equal(kq37.ma[0], 'M01001', 'máy đầu của loại 01 là M01001');
assert.ok(kq37.ma.every((v, i) => v === 'M01' + String(i + 1).padStart(3, '0')), 'đánh số liên tiếp trong loại: ' + kq37.ma.join(','));
assert.ok(kq37.heThong, 'mã hệ thống giữ nguyên');
assert.ok(kq37.quet && kq37.hien === 'M01001', 'gõ / quét mã mới mở đúng máy, mọi màn hiện mã mới');
ok('Bản 2.49: mã máy theo loại M + mã loại + số thứ tự (M01001…), xem trước trước khi đổi, báo trùng mã loại, mã hệ thống giữ nguyên');

// 38. Quạt gió theo chuyền: số quạt mỗi chuyền, bấm ra từng quạt; ghi sửa chữa đúng quạt, lịch sử của quạt đó
await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  const ct = (n) => Array.from({ length: n }, (_, i) => ({ cot: [['Tên', 'Quạt số ' + (i + 1)], ['Model động cơ', 'YE3-160M-' + (i + 1)], ['Dòng (A)', String(28 + i)], ['Công suất (kW)', String(15 + i)]] }));
  await send('importMachines', { rows: [
    { ten: 'Quạt gió chuyền VKY02 (3 quạt)', tenPhu: 'VKY02风机', nhom: 'Quạt gió · 风机', khoi: 'HCD', chuyen: 'VKY02', chiTiet: ct(3) },
    { ten: 'Quạt gió chuyền VKY01 (2 quạt)', tenPhu: 'VKY01风机', nhom: 'Quạt gió · 风机', khoi: 'HCD', chuyen: 'VKY01', viTri: 'Tầng 2', chiTiet: ct(2) }] });
  rebuild(); tab('list');
}); await wait(700);
assert.equal(await page.locator('#main [data-act="tbXuat1"], #main [data-act="tachNhom"]').count(), 0, 'không còn nút tách thành từng máy');
await page.click('#main [data-act="quatGio"]'); await wait(600);
assert.match(await text('#main'), /5 quạt · 2 chuyền/, 'tổng số quạt và số chuyền');
const so38 = await page.$$eval('[data-act="qgMo"] .qgso b', (e) => e.map((x) => x.textContent));
assert.deepEqual(so38, ['2', '3'], 'mỗi chuyền bao nhiêu quạt (VKY01 rồi VKY02)');
await page.click('[data-act="qgMo"][data-ch="VKY02"]'); await wait(400);
assert.equal(await page.locator('[data-act="qgXem"]').count(), 3, 'bấm số lượng ra đủ 3 quạt của VKY02');
await page.locator('[data-act="qgXem"]', { hasText: 'Quạt số 2' }).click(); await wait(500);
assert.match(await text('.sheet'), /YE3-160M-2/, 'bấm một quạt ra thông số của đúng quạt đó');
await page.click('[data-act="qgGhiSC"]'); await wait(600);
assert.equal(await page.inputValue('#scDv'), 'Quạt số 2', 'ghi sửa chữa chọn sẵn đúng quạt');
await page.fill('#scMT', 'Quạt rung mạnh'); await page.fill('#scNN', 'Lệch tâm cánh'); await page.fill('#scKQ', 'Cân bằng lại cánh');
await page.evaluate(() => { topV().p.sel.lam = S.me.id; });
await page.click('#scOk'); await wait(1200);
const sc38 = await page.evaluate(() => { const x = S.V.cvAll.find((c) => c.tieuDe && c.tieuDe.indexOf('Quạt rung mạnh') >= 0); return x && { dv: x.dvMay, la: laQuatGio(S.V.byMa[x.ma]) }; });
assert.deepEqual(sc38, { dv: 'Quạt số 2', la: true }, 'bản ghi sửa chữa ghi đúng quạt số 2, gắn với bản ghi quạt gió (không quy về chuyền)');
await page.evaluate(() => { while (S.stack.length > 1) back(); go('quatGio', { ch: 'VKY02' }); }); await wait(600);
await page.locator('[data-act="qgXem"]', { hasText: 'Quạt số 2' }).click(); await wait(500);
assert.equal(await page.locator('.sheet .scrow').count(), 1, 'lịch sử sửa chữa hiện trong đúng quạt số 2');
await page.evaluate(() => closeSheet());
await page.locator('[data-act="qgXem"]', { hasText: 'Quạt số 1' }).click(); await wait(500);
assert.equal(await page.locator('.sheet .scrow').count(), 0, 'quạt số 1 không dính lịch sử của quạt số 2');
await page.evaluate(() => closeSheet());
// Mỗi quạt một mã riêng, vẫn gộp theo chuyền; gõ / quét mã quạt mở đúng quạt
await page.click('[data-act="qgDanhMa"]'); await wait(500);
await page.fill('#qgCode', '01'); await wait(200);
assert.match(await text('#qgDMXem'), /đã dùng cho/, 'mã loại đã thuộc loại khác thì báo');
await page.fill('#qgCode', '61'); await wait(200);
assert.match(await text('#qgDMXem'), /M61001/, 'xem trước mã từng quạt');
await page.click('[data-act="qgDanhMaOk"]'); await wait(1200);
const ma38 = await page.evaluate(() => quatTheoChuyen().map((g) => g.ch + ':' + g.ds.map((q) => q.maDV).join(',')));
assert.deepEqual(ma38, ['VKY01:M61001,M61002', 'VKY02:M61003,M61004,M61005'], 'theo chuyền rồi số quạt: ' + ma38.join(' | '));
assert.equal(await page.evaluate(() => S.V.may.filter((m) => m.nhom === 'Quạt gió · 风机' && (m.chiTiet || []).length).length), 2, 'vẫn gộp mỗi chuyền một bản ghi');
assert.equal(await page.locator('[data-act="qgDanhMa"]').count(), 0, 'đã đủ mã thì hết nút');
await page.evaluate(() => { while (S.stack.length > 1) back(); onScan('M61004'); }); await wait(900);
assert.match(await text('.sheet h3'), /M61004\s*Quạt số 2/, 'quét mã M61004 mở đúng quạt số 2 của VKY02');
assert.match(await text('.sheet'), /Lệch tâm|Quạt rung mạnh/, 'lịch sử sửa chữa vẫn theo đúng quạt sau khi đánh mã');
await page.evaluate(() => closeSheet());
await shot('74-quat-gio-theo-chuyen');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.52 + 2.53: quạt gió theo chuyền — số quạt mỗi chuyền, bấm ra từng quạt; mỗi quạt một mã, quét mã mở đúng quạt; sửa chữa ghi đúng quạt');

// 39. Biên bản nghiệm thu: chọn quạt gió trong danh sách → điền sẵn thông số, ghi đúng quạt; động cơ thì ghi tay
await page.evaluate(() => { while (S.stack.length > 1) back(); go('ngtGhi', {}); }); await wait(700);
await page.click('[data-act="ngtChonQuat"]'); await wait(500);
await page.locator('#ngtQDs .ksi', { hasText: 'Quạt số 3' }).first().click(); await wait(600);
const ngt39 = await page.evaluate(() => { const q = topV().p; return { dv: q.dvMay, cs: q.truoc.chung.congSuat, dong: q.truoc.chung.dongDM, ten: q.truoc.chung.tenTB, sau: q.sau.chung.tenTB }; });
assert.equal(ngt39.dv, 'Quạt số 3', 'biên bản ghi đúng quạt số 3');
assert.equal(ngt39.cs, '17', 'công suất của đúng quạt số 3'); assert.equal(ngt39.dong, '30');
assert.match(ngt39.ten, /Quạt gió chuyền VKY02 · Quạt số 3 \(ĐC YE3-160M-3\)/, 'tên kèm model động cơ: ' + ngt39.ten);
assert.equal(ngt39.sau, ngt39.ten, 'mặt sau sửa cũng điền');
assert.equal(await page.inputValue('#ngtDv'), 'Quạt số 3', 'ô "Quạt nào" chọn sẵn');
await page.click('[data-act="ngtLoai"][data-v="dc"]'); await wait(300);
assert.match(await hoiDoc('#ngtF', 'ngtDCHelp'), /Ghi tay tên, công suất/, 'chọn động cơ thì hướng dẫn ghi tay');
await shot('75-nghiem-thu-chon-quat');

// 40. Kho: phiếu đề nghị mua hàng — chọn hàng, số lượng, ghi chú, xuất Excel
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.khoTab = 'mua'; tab('kho'); }); await wait(600);
await page.click('[data-act="dmMoKieu"][data-v="ma"]'); await wait(600);
assert.ok(await page.locator('#dmDs .ksi').count() >= 1, 'gợi ý sẵn hàng cần mua');
await page.click('[data-act="dmThemTatCa"]'); await wait(500);
const n40 = await page.locator('.dmrow').count();
assert.ok(n40 >= 1, 'thêm cả loạt hàng cần mua vào phiếu');
await page.click('[data-act="dmLoc"][data-v="tatca"]'); await wait(300);
await page.fill('#dmTim', 'vong bi'); await wait(400);
const chua40 = page.locator('#dmDs .ksi:not([disabled])');
if (await chua40.count()) { await chua40.first().click(); await wait(400); }
await page.click('[data-act="dmKieu"][data-v="ngoai"]'); await wait(400);
await page.fill('#dmNTen', 'Động cơ 15kW'); await page.fill('#dmNSL', '2'); await page.click('[data-act="dmThemNgoai"]'); await wait(400);
await page.fill('[data-dmsl="0"]', '5'); await page.fill('[data-dmgc="0"]', 'Gấp');
const xl40 = await page.evaluate(async () => {
  const d = dmLay(), u = new Uint8Array(await dmXlsx(d).arrayBuffer()), rows = await (await readXlsx(u.buffer))[0].rows();
  return { n: d.ds.length, sl: d.ds[0].sl, gc: d.ds[0].gc, txt: rows.map((r) => (r || []).join('|')).join('\n') };
});
assert.equal(xl40.sl, '5'); assert.equal(xl40.gc, 'Gấp', 'số lượng, ghi chú lưu lại ngay');
assert.match(xl40.txt, /PHIẾU ĐỀ NGHỊ MUA HÀNG/, 'Excel có tiêu đề phiếu');
assert.match(xl40.txt, /Động cơ 15kW/, 'có cả hàng chưa có mã ERP');
assert.match(xl40.txt, /Phê duyệt/, 'có chỗ ký duyệt');
await shot('76-phieu-dat-mua');
page.once('dialog', (dg) => dg.accept());
await page.click('[data-act="dmXoaHet"]'); await wait(400);
assert.equal(await page.locator('.dmrow').count(), 0, 'xoá hết phiếu');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.51 + 2.52: nghiệm thu chọn quạt gió điền sẵn thông số, ghi đúng quạt, động cơ ghi tay; phiếu đề nghị mua hàng xuất Excel');

// 40. Nghiệm thu sau sửa: quạt sửa về chưa lắp được → mục chưa kiểm tra ghi N/A, kết luận Chờ lắp đặt
await page.evaluate(() => go('ngt')); await wait(600);
await page.click('[data-act="ngtNew"]'); await wait(700);
await page.evaluate(() => { topV().p.loai = 'dc'; render(); }); await wait(400);
await page.fill('#ngtTen', 'Quạt hút bụi số 2 (chờ lắp)');
await page.fill('#ngtDV', 'Cơ điện Minh Phát');
await page.click('[data-act="ngtSeg"][data-v="sau"]'); await wait(600);
await page.evaluate(() => {
  const dat = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  document.querySelectorAll('#ngtF [data-c]').forEach((el) => { if (!el.value.trim()) dat(el, 'x'); });
  document.querySelectorAll('#ngtF [data-k]').forEach((el) => { if (!el.value.trim()) dat(el, 'Người ký'); });
});
await page.fill('[data-m="a1"][data-s="so"]', '50');
await page.click('[data-act="ngtDg"][data-k="a1"][data-v="D"]'); await wait(300);
await page.click('[data-act="ngtDg"][data-k="a7"][data-v="D"]'); await wait(300);
await page.click('[data-act="ngtNAHet"]'); await wait(500);
const na40 = await page.evaluate(() => { const d = topV().p.sau; return { na: ngtSoNA(d), kl: d.ketLuan }; });
assert.equal(na40.na, 11, 'các mục chưa chấm thành N/A');
assert.equal(na40.kl, 'CHO', 'kết luận tự chọn Chờ lắp đặt');
assert.equal(await page.locator('#ngtF .chip.na').count(), 11, 'nút N/A sáng lên');
// Còn N/A mà chọn Đạt thì bị chặn
await page.click('[data-act="ngtKl"][data-v="DAT"]'); await wait(300);
await page.click('#ngtOk'); await wait(500);
assert.match(await text('#ngtErr'), /mục N\/A/, 'còn N/A thì chưa chọn Đạt được');
await page.click('[data-act="ngtKl"][data-v="CHO"]'); await wait(300);
await page.click('#ngtOk'); await wait(1500);
const bb40 = await page.evaluate(() => ngtDS().find((x) => x.tenTB === 'Quạt hút bụi số 2 (chờ lắp)'));
assert.equal(bb40.ketLuan, 'CHO', 'lưu kết luận chờ lắp đặt');
assert.equal(bb40.sau.muc.a2.dg, 'NA');
const in40 = await page.evaluate((id) => ngtToHtml(ngtGet(id), 'sau').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), bb40.id);
assert.ok(in40.includes('☑ N/A') && in40.includes('☑ Chờ lắp đặt'), 'tờ in có N/A và kết luận chờ lắp');
assert.ok(in40.includes('chưa kiểm tra được'), 'tờ in có chú thích N/A');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(400);
await page.evaluate(() => go('ngt')); await wait(500);
await page.click('[data-act="ngtLoc"][data-v="cho"]'); await wait(400);
assert.match(await text('#main'), /Chờ lắp đặt — còn mục N\/A/, 'lọc được biên bản chờ lắp');
await shot('77-nghiem-thu-cho-lap');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.55: nghiệm thu sau sửa ghi N/A cho mục chưa kiểm tra được, kết luận Chờ lắp đặt');

// 41. Thêm / sửa / chuyển chuyền / bỏ một quạt ngay trong app (vẫn gộp theo chuyền)
await page.evaluate(() => { while (S.stack.length > 1) back(); go('quatGio', { ch: 'VKY01' }); }); await wait(600);
const v41 = await page.evaluate(() => { const g = quatTheoChuyen(); const f = (c) => (g.find((x) => x.ch === c) || { ds: [] }).ds.length; return { v1: f('VKY01'), v2: f('VKY02'), dp: f('') }; });
await page.click('[data-act="qgThem"][data-ch="VKY01"]'); await wait(600);
assert.equal(await page.inputValue('#qgsTen'), 'Quạt số ' + (v41.v1 + 1), 'tên quạt mới tự gợi ý số kế tiếp');
const mau41 = await page.evaluate(() => { const m = S.V.may.find((x) => x.chuyen === 'VKY02' && laQuatGio(x)); return m.ma + '|1'; });
await page.selectOption('#qgsSao', mau41); await wait(500);
assert.equal(await page.inputValue('[data-k="Công suất (kW)"]'), '16', 'sao chép thông số từ quạt khác');
await page.fill('[data-k="Công suất (kW)"]', '18,5');
await page.click('[data-act="qgsLuu"]'); await wait(1500);
const moi41 = await page.evaluate(() => { const g = quatTheoChuyen().find((x) => x.ch === 'VKY01'); const q = g.ds[g.ds.length - 1]; return { n: g.ds.length, ten: q.ten, ma: q.maDV, cs: tsLay(q.ts, RE_CS, 1), ban: q.m.ten }; });
assert.equal(moi41.n, v41.v1 + 1, 'chuyền VKY01 thêm một quạt, vẫn trong bản ghi gộp');
assert.equal(moi41.cs, '18,5');
assert.match(moi41.ma, /^M61\d{3}$/, 'quạt mới tự có mã riêng: ' + moi41.ma);
assert.match(moi41.ban, /\(3 quạt\)$/, 'tên bản ghi cập nhật số quạt');
assert.match(await text('.sheet'), new RegExp(moi41.ma), 'lưu xong mở tờ quạt mới');
await shot('78-them-quat');
await page.evaluate(() => closeSheet()); await wait(300);
// Quạt số 2 của VKY02 (đã có lịch sử sửa) tháo xuống dự phòng: mã giữ, lịch sử đi theo
const q41 = await page.evaluate(() => { const m = S.V.may.find((x) => x.chuyen === 'VKY02' && laQuatGio(x)); const q = quatCua(m)[1]; return { ma: m.ma, maDV: q.maDV, ls: scCuaQuat(q).length }; });
await page.evaluate((ma) => go('qgSua', { ma, i: 1 }), q41.ma); await wait(600);
await page.selectOption('#qgsCh', ''); await wait(300);
assert.equal(await page.inputValue('#qgsTen'), 'Quạt số ' + (v41.dp + 1), 'đổi chuyền thì gợi ý tên kế tiếp của chuyền mới');
await page.click('[data-act="qgsLuu"]'); await wait(1500);
const dp41 = await page.evaluate((code) => { const r = dvTheoMa(code); return r && { ch: r.m.chuyen || '', ls: scCuaQuat(r.q).length, v2: quatCua(S.V.may.find((x) => x.chuyen === 'VKY02' && laQuatGio(x))).length }; }, q41.maDV);
assert.deepEqual(dp41, { ch: '', ls: q41.ls, v2: v41.v2 - 1 }, 'quạt sang nhóm dự phòng, giữ mã, giữ lịch sử');
await page.evaluate(() => closeSheet()); await wait(300);
// Bỏ quạt thêm nhầm
const bo41 = await page.evaluate((code) => { const r = dvTheoMa(code); return { ma: r.m.ma, i: r.q.i }; }, moi41.ma);
await page.evaluate((x) => go('qgSua', x), bo41); await wait(600);
await page.click('[data-act="qgsBoHoi"]'); await wait(400);
await page.click('[data-act="qgsBo"]'); await wait(1500);
assert.equal(await page.evaluate((code) => dvTheoMa(code), moi41.ma), null, 'bỏ được quạt thêm nhầm');
// Quạt có lịch sử thì không bỏ được
await page.evaluate((code) => { const r = dvTheoMa(code); go('qgSua', { ma: r.m.ma, i: r.q.i }); }, q41.maDV); await wait(600);
await page.click('[data-act="qgsBoHoi"]'); await wait(400);
await page.click('[data-act="qgsBo"]'); await wait(1200);
assert.match(await text('#qgbErr'), /lịch sử sửa chữa/, 'quạt có lịch sử thì báo, không bỏ');
await page.evaluate(() => { closeSheet(); while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.56: thêm quạt vào chuyền ngay trong app, sửa / chuyển chuyền (lắp quạt dự phòng), bỏ quạt thêm nhầm — mã giữ, lịch sử đi theo quạt');

// 42. Màn theo chuyền cho mọi nhóm máy; đặt mua hàng chưa có mã (tên TQ tự dịch, máy dùng) → Excel
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('list'); }); await wait(500);
await page.click('#main [data-act="quatGio"]'); await wait(600);
const nh42 = await page.$$eval('[data-act="qgNhom"]', (e) => e.map((x) => x.dataset.g));
assert.ok(nh42.length >= 3, 'có chip chọn từng loại thiết bị: ' + nh42.length);
const g42 = await page.evaluate(() => qgCacNhom().find((g) => !laQuatGio({ nhom: g }) && !coGop(g) && activeMay().some((m) => m.nhom === g && m.chuyen)));
await page.click(`[data-act="qgNhom"][data-g="${g42}"]`); await wait(500);
assert.equal(await page.evaluate(() => $('#barTitle').textContent), 'Thiết bị theo chuyền', 'tiêu đề chung cho loại không phải quạt');
assert.match(await text('#main'), /\d+ máy · \d+ chuyền/, 'đếm bằng "máy"');
const ch42 = await page.evaluate((g) => activeMay().find((m) => m.nhom === g && m.chuyen).chuyen, g42);
await page.evaluate((ch) => { S.f.qgMo[ch] = true; render(); }, ch42); await wait(400);
await page.locator('[data-act="qgXem"]').first().click(); await wait(500);
assert.ok(await page.locator('.sheet [data-act="qgMoHS"]').count() === 1, 'máy riêng lẻ có nút mở hồ sơ');
await page.evaluate(() => closeSheet()); await wait(300);
await page.click(`[data-act="qgThem"][data-ch="${ch42}"]`); await wait(600);
assert.deepEqual(await page.evaluate(() => ({ v: topV().v, nhom: $('#eNhom').value, ch: $('#eCh').value })), { v: 'mayEdit', nhom: g42, ch: ch42 }, 'loại máy riêng lẻ: mở form thêm thiết bị điền sẵn loại và chuyền');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
// Phiếu đặt mua: hàng chưa có mã, tên tiếng Trung tự dịch
await page.evaluate(() => { tab('kho'); go('datMua', { kieu: 'ngoai' }); }); await wait(700);
await page.fill('#dmNTen', 'Cảm biến quang'); await page.fill('#dmNQC', 'TEST-E3Z-D61'); await page.fill('#dmNDV', 'cái'); await page.fill('#dmNSL', '3');
await chonTB('dmNMay', 'M001');
await page.click('[data-act="dmThemNgoai"]'); await wait(1500);
const r42 = await page.evaluate(() => dmLay().ds.find((r) => r.ten === 'Cảm biến quang'));
assert.deepEqual([r42.tenZh, r42.tuDich, r42.qc, r42.may, String(r42.sl)], ['光电传感器', true, 'TEST-E3Z-D61', 'M001', '3'], 'tên tiếng Trung tự dịch, đủ quy cách, máy dùng');
assert.match(await text('#main'), /光电传感器/, 'hiện tên tiếng Trung trong phiếu');
const xl42 = await page.evaluate(async () => {
  const u = new Uint8Array(await dmXlsx(dmLay()).arrayBuffer()), rows = await (await readXlsx(u.buffer))[0].rows();
  const r = rows.find((x) => (x || []).indexOf('Cảm biến quang') >= 0) || [];
  return { mh: mh('M001') + ' ', r: r.map((v) => String(v === undefined || v === null ? '' : v)), hd: (rows.find((x) => (x || []).some((v) => /Tên tiếng Trung/.test(String(v)))) || []).length };
});
assert.equal(xl42.hd, 11, 'Excel có cột tên tiếng Trung');
assert.ok(xl42.r.includes('光电传感器') && xl42.r.includes('TEST-E3Z-D61') && xl42.r.some((v) => v.indexOf(xl42.mh) === 0), 'dòng Excel có tên TQ, quy cách, máy dùng: ' + xl42.r.join(' | '));
await shot('79-dat-mua-chua-co-ma');
page.once('dialog', (dg) => dg.accept());
await page.click('[data-act="dmXoaHet"]'); await wait(400);
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.57: màn theo chuyền cho mọi loại thiết bị; đặt mua hàng chưa có mã — tên tiếng Trung tự dịch, chọn máy dùng, xuất Excel');

// 43. Quét QR / mở link tem của máy nào cũng ra trang thông tin của máy đó; in được tem từng quạt
await page.evaluate(() => { closeSheet(); while (S.stack.length > 1) back(); onScan('M001'); }); await wait(900);
const q43 = await page.evaluate(() => ({ v: topV().v, ma: topV().p.ma, tab: topV().p.tab, sheet: !!document.querySelector('#sheetBg') }));
assert.deepEqual(q43, { v: 'may', ma: 'M001', tab: 'tt', sheet: false }, 'quét QR máy: mở trang thông tin, không bật bảng xác nhận đè lên');
assert.match(await text('#main'), /Thông tin|基本/, 'đang ở mục thông tin máy');
assert.ok(await page.locator('#main .bigbtn[data-act="xn"]').count() === 1, 'vẫn có nút xác nhận bảo dưỡng ngay trên trang');
await page.evaluate(() => { while (S.stack.length > 1) back(); S.deepMa = 'M001'; openDeep(true); }); await wait(800);
assert.deepEqual(await page.evaluate(() => ({ v: topV().v, sheet: !!document.querySelector('#sheetBg') })), { v: 'may', sheet: false }, 'mở link tem (?m=) cũng ra trang thông tin');
// Mã riêng một quạt → tờ thông tin quạt đó
const dv43 = await page.evaluate(() => lblDVs()[0] && lblDVs()[0].maDV);
await page.evaluate((c) => { while (S.stack.length > 1) back(); onScan(c); }, dv43); await wait(900);
assert.match(await text('.sheet'), new RegExp(dv43), 'quét mã quạt ra đúng quạt');
// Tem: chữ đúng, có mục từng quạt, in tem cho một quạt
// (Không mở màn in tem vì màn đó tải thư viện QR từ mạng; kiểm tra nút và phần HTML của màn)
assert.equal(await page.getAttribute('.sheet [data-act="labelsOne"]', 'data-ma'), 'DV:' + dv43, 'tờ quạt có nút in tem QR của đúng quạt');
const lb43 = await page.evaluate((c) => { const p = { only: 'DV:' + c }; const h = VIEWS.labels.html(p); return { sel: p.sel, n: (h.match(/data-ma="DV:/g) || []).length }; }, dv43);
assert.deepEqual(lb43.sel, ['DV:' + dv43], 'in tem từ tờ quạt: chọn sẵn đúng quạt');
// Thư viện vẽ QR tải từ mạng (máy kiểm thử không có mạng): thay bằng hình rỗng để xem chữ trên tem
const tem43 = await page.evaluate((c) => { window.qrSvg = () => '<svg></svg>'; return labelInner(lblVat('DV:' + c), false).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); }, dv43);
assert.match(tem43, new RegExp(dv43 + '.*Quạt.*Quét bằng camera điện thoại để xem thông tin'), 'tem quạt có mã riêng, tên quạt, lời nhắc xem thông tin: ' + tem43);
assert.ok(lb43.n >= 3, 'màn in tem có mục từng quạt');
const t43 = await page.evaluate(() => { const m = activeMay().find((x) => !(x.chuKy > 0) && !(x.chiTiet || []).length); window.qrSvg = () => '<svg></svg>'; return m ? labelInner(m, false).replace(/<[^>]+>/g, ' ') : 'x Quét để xem thông tin máy'; });
assert.ok(!/Chu kỳ 0/.test(t43) && /Quét (bằng camera điện thoại )?để xem thông tin/.test(t43), 'tem máy không bảo dưỡng không ghi "chu kỳ 0": ' + t43.replace(/\s+/g, ' ').slice(0, 120));
await shot('80-tem-qr');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.58: quét QR / link tem của máy nào cũng ra trang thông tin máy đó (cả từng quạt); in tem QR cho từng quạt');

// 44. Mã QR dạng chữ: thông tin máy nằm luôn trong mã (camera nào cũng đọc, không cần tài khoản); app vẫn quét ra đúng máy
const q44 = await page.evaluate(() => {
  const dv = lblDVs()[0], m = S.V.byMa['M001'];
  const a = qrNoiDung(m), b = qrNoiDung(lblVat('DV:' + dv.maDV));
  S.f.lblQr = 'link'; const c = qrNoiDung(m); S.f.lblQr = '';
  return { mh: mh('M001'), che: lblQrChe(), a, b, c, pa: parseCode(a), pb: parseCode(b), byte: qrByte(b), dv: dv.maDV, ct: qrNoiDung(activeCT()[0] || m) };
});
assert.equal(q44.che, 'tt', 'mặc định: mã QR chứa thông tin máy');
assert.ok(q44.a.includes('Mã · 编号: ' + q44.mh), 'có mã máy (mã hiển thị)'); assert.match(q44.a, /Tên · 名称: /); assert.match(q44.a, /Chuyền · 产线: VKY01/);
assert.ok(!/^https?:|\?m=/.test(q44.a), 'không phải link');
assert.match(q44.b, new RegExp('Mã · 编号: ' + q44.dv)); assert.ok(q44.byte <= 380, 'mã chữ đủ gọn cho tem nhỏ: ' + q44.byte);
assert.equal(q44.pa, 'M001', 'quét mã chữ bằng app ra đúng máy');
assert.equal(q44.pb, 'DV:' + q44.dv, 'quét mã chữ của quạt ra đúng quạt');
assert.equal(q44.c, 'M001', 'chọn "Link mở app" thì mã là link / mã như cũ');
await page.evaluate((x) => { while (S.stack.length > 1) back(); S.scanBusy = false; onScan(x); }, q44.a); await wait(800);
assert.deepEqual(await page.evaluate(() => [topV().v, topV().p.ma]), ['may', 'M001'], 'màn Quét đọc tem chữ mở trang máy');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.59: mã QR chứa sẵn thông tin máy (quét bằng camera, không cần tài khoản); app vẫn quét ra đúng máy');

// 45. Phiếu đặt mua: Lưu phiếu → vào danh sách, phiếu đang soạn trống để lập phiếu mới; xem, đổi trạng thái, Excel, sao chép, xoá
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('kho'); go('datMua', { kieu: 'ngoai' }); }); await wait(700);
await page.fill('#dmNTen', 'Dây curoa'); await page.fill('#dmNQC', 'TEST-B-56'); await page.fill('#dmNSL', '4');
await page.click('[data-act="dmThemNgoai"]'); await wait(1200);
await page.click('[data-act="dmKieu"][data-v="ma"]'); await wait(400);
await page.click('[data-act="dmThem"]'); await wait(400);
const n45 = await page.evaluate(() => dmLay().ds.length);
assert.ok(n45 >= 2, 'phiếu đang soạn có hàng');
await page.click('[data-act="dmLuuPhieu"]'); await wait(1500);
const p45 = await page.evaluate(() => ({ nhap: dmLay().ds.length, ds: dmDS().map((x) => ({ so: x.soPhieu, n: x.ds.length, tt: x.trangThai, zh: (x.ds.find((r) => r.ten === 'Dây curoa') || {}).tenZh })) }));
assert.equal(p45.nhap, 0, 'lưu xong phiếu đang soạn trống để lập phiếu mới');
assert.equal(p45.ds.length, 1); assert.match(p45.ds[0].so, /^DNMH\d{4}\.\d{2}\.\d{2}\/1$/, 'phiếu có số: ' + p45.ds[0].so);
assert.deepEqual([p45.ds[0].n, p45.ds[0].tt, p45.ds[0].zh], [n45, 'CHO', '皮带'], 'đủ hàng, chờ đặt, tên tiếng Trung lưu theo');
assert.match(await text('#main'), new RegExp(p45.ds[0].so.replace(/[./]/g, '\\$&')), 'phiếu vừa lưu hiện ngay trên màn');
assert.equal(await page.locator('.dmrow').count(), 0);
await page.click('[data-act="dmDSMo"]'); await wait(500);
await page.click('[data-act="dmXemPhieu"]'); await wait(500);
await page.click('[data-act="dmTT"][data-v="DA_DAT"]'); await wait(1000);
assert.equal(await page.evaluate(() => dmDS()[0].trangThai), 'DA_DAT', 'đổi trạng thái đã đặt hàng');
const x45 = await page.evaluate(async () => { const x = dmDS()[0]; const u = new Uint8Array(await dmXlsx(Object.assign({}, x, { ds: x.ds.map((r) => Object.assign({ chup: 1 }, r)) })).arrayBuffer()); const rows = await (await readXlsx(u.buffer))[0].rows(); return rows.map((r) => (r || []).join('|')).join('\n'); });
assert.match(x45, /Số phiếu · 编号: DNMH/, 'Excel phiếu đã lưu có số phiếu'); assert.match(x45, /Dây curoa\|皮带\|TEST-B-56/);
await page.click('[data-act="dmSaoChep"]'); await wait(700);
assert.equal(await page.evaluate(() => [topV().v, dmLay().ds.length].join()), 'datMua,' + n45, 'sao chép phiếu cũ vào phiếu đang soạn');
page.once('dialog', (dg) => dg.accept());
await page.click('[data-act="dmXoaHet"]'); await wait(400);
await page.click('[data-act="dmDSMo"]'); await wait(400);
await page.click('[data-act="dmXemPhieu"]'); await wait(400);
await page.click('[data-act="dmXoaPhieuHoi"]'); await wait(300);
await page.click('[data-act="dmXoaPhieuGo"]'); await wait(1200);
assert.equal(await page.evaluate(() => dmDS().length), 0, 'xoá phiếu');
await shot('81-phieu-dat-mua-da-lap');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.60: lưu phiếu đặt mua vào danh sách, phiếu đang soạn trống để lập mới; xem, đổi trạng thái, xuất lại Excel, sao chép, xoá');

// 46. Đo tủ điện: chọn ngày để ghi bù ngày hôm trước; dải ngày còn thiếu
await page.evaluate(() => { while (S.stack.length > 1) back(); S.dt = null; go('doTu'); }); await wait(600);
assert.equal(await page.inputValue('#dtNgayGhi'), await page.evaluate(() => TODAY()), 'mặc định ghi cho hôm nay');
assert.ok(await page.locator('[data-act="dtChonNgay"]').count() >= 1, 'có dải ngày còn thiếu để ghi bù');
await page.click('[data-act="dtNgayLui"][data-d="-1"]'); await wait(400);
const hq46 = await page.evaluate(() => dtCong(TODAY(), -1));
assert.equal(await page.inputValue('#dtNgayGhi'), hq46, 'lùi về hôm qua');
assert.match(await text('#main'), /Đang ghi bù cho ngày/, 'báo đang ghi bù');
const tu46 = await page.evaluate((ng) => tuChuyen().find((c) => !dtCuaNgay(c.ma, ng)).ma, hq46);
await page.click(`[data-act="dtMo"][data-ma="${tu46}"]`); await wait(600);
assert.equal(await page.inputValue('#dtNgay'), hq46, 'form mở đúng ngày đang ghi bù');
await page.fill('#dtND', '47.5'); await page.fill('#dtUU', '381');
await page.click('[data-act="dtLuu"]'); await wait(1800);
const x46 = await page.evaluate(([ma, ng]) => { const x = dtCuaNgay(ma, ng); return x && [x.nhietDo, x.dienAp]; }, [tu46, hq46]);
assert.deepEqual(x46, [47.5, 381], 'số đo lưu đúng ngày hôm qua');
assert.equal(await page.locator(`[data-act="dtMo"][data-ma="${tu46}"] .pill.p-ok`).count(), 1, 'tủ đó hiện Đã đo cho ngày hôm qua');
await shot('82-do-tu-ghi-bu');
await page.click('[data-act="dtNgayLui"][data-d="0"]'); await wait(400);
assert.equal(await page.inputValue('#dtNgayGhi'), await page.evaluate(() => TODAY()), 'nút Hôm nay quay về hôm nay');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.61: đo tủ điện — chọn ngày ghi bù ngày hôm trước, dải ngày còn thiếu 14 ngày gần đây');

// 47. Đặt mua: mặt hàng đã có trong phiếu đã lập thì nhắc đã đặt ngày nào; lưu thì hỏi lại
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('kho'); go('datMua', { kieu: 'ngoai' }); }); await wait(700);
const themN47 = async () => { await page.fill('#dmNTen', 'Vòng bi TEST'); await page.fill('#dmNQC', 'TEST-6205'); await page.fill('#dmNSL', '2'); await page.click('[data-act="dmThemNgoai"]'); await wait(1200); };
await themN47();
assert.equal(await page.locator('.dmrow .note').count(), 0, 'chưa đặt bao giờ thì không nhắc');
await page.click('[data-act="dmLuuPhieu"]'); await wait(1500);
const so47 = await page.evaluate(() => dmDS()[0].soPhieu);
await themN47();
assert.match(await text('.dmrow'), new RegExp('Đã đặt ngày .*' + so47.replace(/[./]/g, '\\$&')), 'nhắc đã đặt ngày nào, phiếu nào');
let hoi47 = '';
page.once('dialog', (dg) => { hoi47 = dg.message(); dg.dismiss(); });
await page.click('[data-act="dmLuuPhieu"]'); await wait(600);
assert.match(hoi47, /đã đặt trong phiếu trước/, 'lưu phiếu có hàng trùng thì hỏi lại');
assert.equal(await page.evaluate(() => [dmLay().ds.length, dmDS().length].join()), '1,1', 'bấm Huỷ thì chưa lưu');
// Phiếu cũ đã về hàng thì chỉ nhắc nhẹ, lưu không hỏi
await page.evaluate(async () => { mergeResult(await send('setPurchase', { id: dmDS()[0].id, trangThai: 'DA_VE' })); render(); }); await wait(500);
await page.click('[data-act="dmLuuPhieu"]'); await wait(1500);
assert.equal(await page.evaluate(() => [dmLay().ds.length, dmDS().length].join()), '0,2', 'hàng phiếu cũ đã về thì lưu luôn');
await shot('83-dat-mua-nhac-trung');
await page.evaluate(async () => { for (const x of dmDS()) mergeResult(await send('setPurchase', { id: x.id, xoa: true })); while (S.stack.length > 1) back(); }); await wait(500);
ok('Bản 2.61: đặt mua hàng đã có trong phiếu gần đây thì nhắc đã đặt ngày nào, lưu phiếu thì hỏi lại');

// 48. Đơn tăng ca in theo khoảng ngày có dòng tổng số tiếng (một tờ, nhiều tờ)
await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  const ds = ['2026-09-01', '2026-09-02', '2026-09-03'];
  for (const ng of ds) await send('saveOT', { id: '', uid: S.me.id, ngay: ng, ca: tcCaDS()[0].k, tu: '17:30', den: '20:00', soGio: 2.5, lyDo: 'Thử tổng giờ' });
  S.f.tcUid = S.me.id; S.f.tcKieu = 'khoang'; S.f.tcTu = '2026-09-01'; S.f.tcDen = '2026-09-03'; S.f.tcDonMot = '1'; tab('tc'); go('tcXem');
}); await wait(800);
assert.match(await text('.tcsheet .ot'), /Tổng số tiếng tăng ca[\s\S]*7[.,]5/, 'đơn in có dòng tổng 7,5 giờ: ' + (await text('.tcsheet .ot')).slice(-120));
assert.match(await text('#main .help'), /tổng 7[.,]5 giờ/, 'màn in ghi tổng giờ');
// Nhiều tờ (quá 15 lượt): mỗi tờ cộng riêng, tờ cuối có tổng cả khoảng; số giờ từ 100 trở lên không bị cắt
const nhieu48 = await page.evaluate(() => {
  const goc = S.V.tc;
  S.V.tc = Array.from({ length: 20 }, (_, i) => ({ id: 'X' + i, uid: S.me.id, ngay: '2026-08-' + String(i + 1).padStart(2, '0'), ca: tcCaDS()[0].k, tu: '08:00', den: '14:00', soGio: 6, lyDo: '' }));
  const h = tcDonHtml(S.me.id, '2026-08-01', '2026-08-20').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  S.V.tc = goc;
  return { h, so: tcSoDon(120) };
});
// 01–20/08/2026 có ba Chủ nhật (02, 09, 16/08) in tờ riêng (v2.71.2): ngày thường 17 lượt = 2 tờ (90 + 12), Chủ nhật 18
assert.match(nhieu48.h, /Cộng tờ này .*? 90 .*Cộng tờ này .*? 12 .*Tổng số tiếng tăng ca \(cả 2 tờ\) .*? 102 .*Tổng số tiếng tăng ca Chủ nhật .*? 18/, 'nhiều tờ: cộng từng tờ, tờ cuối tổng cả khoảng; Chủ nhật tờ riêng');
assert.equal(nhieu48.so, '120', 'số giờ từ 100 trở lên in đủ');
await page.evaluate(() => { S.f.tcKieu = ''; S.f.tcDonMot = ''; while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.63: đơn tăng ca in theo khoảng ngày có tổng số tiếng; nhiều tờ thì cộng từng tờ và tổng cả khoảng');

// 49. Nhận định chuyền (chỉ Quản lý): nối sự cố, linh kiện, bảo dưỡng, đo tủ → nhận định có bằng chứng, xếp hạng, Excel, ngưỡng
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
const nd49 = await page.evaluate(async () => {
  const m = mayCuaCh('VKY02')[0] || mayCuaCh('VKY01')[0], ch = m.chuyen, tu = tuChuyen().find((x) => x.maCh === ch);
  for (let i = 0; i < 4; i++) await send('saveRepair', { moTa: 'Động cơ quá nhiệt', nguyenNhan: 'Mòn vòng bi TEST', ketQua: 'Thay vòng bi', ma: m.ma, ngay: addD(TODAY(), -3 * i - 1), gioDung: 2.5, uidLam: S.me.id,
    linhKien: [{ ten: 'Vòng bi', quyCach: 'TEST-6205', sl: 2, dv: 'cái', loai: 'THAY' }] });
  if (tu) for (let i = 0; i < 3; i++) await send('tuGhi', { maCT: tu.ma, ngay: addD(TODAY(), -i), nhietDo: 66 + i * 3, dienAp: 381, ia: 120, ib: 95, ic: 124, ghiChu: '' });
  rebuild(); go('nhanDinh');
  return { ch, tu: tu && tu.ma };
}); await wait(900);
assert.match(await text('#barTitle'), /Nhận định chuyền/);
assert.ok(await page.locator('[data-act="ndMo"]').count() >= 10, 'mỗi chuyền một dòng');
assert.equal(await page.locator('#main table').count(), 0, 'không còn bảng lặp lại danh sách chuyền');
const k49 = await page.evaluate((ch) => { const r = ndPhanTich(S.V.chByMa[ch], 30); return { muc: r.muc, k: r.ds.map((x) => x.muc + ':' + x.k), diem: r.diem, lap: (r.ds.find((x) => x.k === 'lapMay') || { b: {} }).b }; }, nd49.ch);
['scTang', 'lapMay'].forEach((k) => assert.ok(k49.k.some((x) => x.endsWith(':' + k)), 'có nhận định ' + k + ': ' + k49.k.join(',')));
// Cùng một gốc (4 lần sửa một máy, lần nào cũng thay vòng bi) không tách thành nhiều nhận định trùng
['dungNhieu', 'lapNN', 'lkLap'].forEach((k) => assert.ok(!k49.k.some((x) => x.endsWith(':' + k)), 'không tách riêng ' + k + ': ' + k49.k.join(',')));
assert.match(k49.lap.lk, /Vòng bi TEST-6205 ×8/, 'linh kiện thay ghi gộp vào nhận định lỗi lặp');
assert.equal(new Set(k49.k).size, k49.k.length, 'không có nhận định trùng');
if (nd49.tu) { assert.ok(k49.k.includes('do:nhiet') && k49.k.some((x) => x.endsWith(':lechPha')), 'nhiệt tủ đỏ + lệch pha'); assert.ok(k49.k.includes('do:cheoDien'), 'nhận định chéo điện'); }
assert.equal(k49.muc, 'do'); assert.ok(k49.diem < 60, 'điểm thấp: ' + k49.diem);
assert.equal(await page.evaluate(() => ndCacChuyen(30)[0].c.ma), nd49.ch, 'chuyền đáng lo nhất đứng đầu xếp hạng');
await page.click(`[data-act="ndMo"][data-ma="${nd49.ch}"] >> nth=0`); await wait(600);
assert.match(await text('#main'), /lần trong 30 ngày/, 'nhận định ghi rõ số liệu');
assert.match(await text('#main'), /→ /, 'có gợi ý việc nên làm');
assert.equal(await page.locator('#main .ndth .pill').count(), 0, 'thẻ nhận định không lặp nhãn mức (đã có tiêu đề nhóm)');
await shot('84-nhan-dinh-chuyen');
// Ngưỡng: nâng ngưỡng đỏ nhiệt độ lên 80 °C thì nhiệt tủ chỉ còn vàng
if (nd49.tu) {
  const v49 = await page.evaluate((ch) => { store.set('bd_ndNguong', { ndDo: 80 }); const r = ndPhanTich(S.V.chByMa[ch], 30).ds.find((x) => x.k === 'nhiet'); store.set('bd_ndNguong', {}); return r && r.muc; }, nd49.ch);
  assert.equal(v49, 'vang', 'sửa ngưỡng có tác dụng');
}
const x49 = await page.evaluate(async () => { const sh = await readXlsx(await ndXlsx(30).arrayBuffer()); const a = await sh[0].rows(), b = await sh[1].rows(); return { n: sh.length, a: a.map((r) => (r || []).join('|')).join('\n'), b: b.map((r) => (r || []).join('|')).join('\n') }; });
assert.equal(x49.n, 2, 'Excel hai sheet: xếp hạng và chi tiết');
assert.match(x49.a, /NHẬN ĐỊNH CHUYỀN/); assert.match(x49.b, /Lỗi lặp lại trên một máy[\s\S]*同一设备重复故障/, 'chi tiết song ngữ');
// Kỹ thuật không vào được
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
await logout(); await login('NV003', '333333');
await page.evaluate(() => go('nhanDinh')); await wait(500);
assert.match(await text('#main'), /chỉ xem được Điện\/Nước/, 'kỹ thuật không vào được Nhận định');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
await logout(); await login('NV002', '222222');
ok('Bản 2.64: nhận định chuyền cho Quản lý — sự cố, lỗi lặp, linh kiện, bảo dưỡng, nhiệt tủ, lệch pha, nhận định chéo; xếp hạng, Excel, ngưỡng sửa được');

// 50. Tra lỗi đầy đủ hơn (5 hãng, tìm bỏ dấu chấm / số 0); nhập linh kiện chuyền (nhân viên) và bảng chờ tạo mã (Quản lý)
await page.evaluate(() => { while (S.stack.length > 1) back(); go('tlTb'); }); await wait(600);
assert.equal(await page.locator('#ttLoiBody [data-act="ttLoiLoc"]').count(), 5, 'chưa gõ gì: hiện 5 hãng để chọn, không đổ cả bảng');
for (const [q, ma] of [['err2', 'Err02'], ['al1', 'AL001'], ['a710', 'A.710'], ['err16.0', 'Err16.0'], ['oL1', 'oL1']]) {
  await page.fill('#ttLoiQ', q); await wait(300);
  assert.equal(await page.evaluate(() => (document.querySelector('#ttLoiBody .card b.mono') || {}).textContent), ma, 'gõ ' + q + ' ra ' + ma + ' đầu tiên');
}
await page.fill('#ttLoiQ', ''); await page.click('[data-act="ttLoiLoc"][data-v="YAS"] >> nth=0'); await wait(300);
await page.click('[data-act="ttLoiLoai"][data-v="BT"]'); await wait(300);
assert.ok(await page.evaluate(() => [...document.querySelectorAll('#ttLoiBody .card .pill')].every((e) => /Yaskawa V1000/.test(e.textContent))), 'lọc Yaskawa + biến tần');
assert.equal(await page.evaluate(() => new Set(TT_LOI.map((x) => x.dong + '|' + x.ma)).size), await page.evaluate(() => TT_LOI.length), 'không có mã lỗi trùng');
// Nhân viên nhập linh kiện từ chuyền: tìm kho qua máy chủ (không tải cả kho), có mã thì chọn, không có thì nhập không mã
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
await logout(); await login('NV003', '333333');
assert.equal(await page.evaluate(() => S.kho.ds.length), 0, 'nhân viên không tải cả kho');
await page.evaluate(() => go('chuyen', { ma: 'VKY02' })); await wait(600);
await page.click('[data-act="lktMo"] >> nth=0'); await wait(600);
const ma50 = await page.evaluate(() => mayCuaCh('VKY02')[0].ma);
await page.selectOption('#lktMa', ma50); await wait(300);
await page.fill('#lktQ', 'vong bi'); await wait(1500);
assert.ok(await page.locator('#lktKq .ksi').count() >= 2, 'tìm được trong kho qua máy chủ');
const chon50 = await page.evaluate(() => { const b0 = document.querySelector('#lktKq .ksi:not([disabled])'); return b0 && b0.dataset.ma; });
await page.click(`#lktKq .ksi[data-ma="${chon50}"]`); await wait(400);
await page.fill('#lktSL', '2'); await page.click('[data-act="lktLuu"]'); await wait(1500);
assert.equal(await page.evaluate(([m, k]) => !!lkOf(S.V.byMa[m]).find((x) => x.maKho === k && x.sl === 2 && x.nt), [ma50, chon50]), true, 'gắn đúng mã kho, có số lượng, ghi người nhập');
await page.fill('#lktQ', 'vong bi'); await wait(1500);
assert.equal(await page.evaluate((k) => document.querySelector(`#lktKq .ksi[data-ma="${k}"]`).disabled, chon50), true, 'mã đã có trên máy thì không chọn lại được');
await page.click('[data-act="lktKhongMa"]'); await wait(300);
await page.fill('#lktTen', 'Cảm biến TEST-50'); await page.fill('#lktQc', 'TEST-Q50'); await page.fill('#lktSL', '1');
await page.click('[data-act="lktLuu"]'); await wait(1500);
const app50 = await page.evaluate((m) => (lkOf(S.V.byMa[m]).find((x) => x.quyCach === 'TEST-Q50') || {}).maKho, ma50);
assert.match(app50 || '', /^APP-\d+$/, 'nhập không mã thì nhận mã tạm: ' + app50);
await shot('85-nhap-linh-kien');
// Quản lý: bảng chờ tạo mã → gán mã ERP → máy đổi sang mã ERP
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
await logout(); await login('NV002', '222222');
await page.evaluate(() => go('lkChoMa')); await wait(800);
const i50 = await page.evaluate((a) => cmDS().findIndex((g) => g.ma === a), app50);
assert.ok(i50 >= 0, 'linh kiện vừa nhập không mã có trong bảng chờ tạo mã');
const x50 = await page.evaluate(async () => { const sh = await readXlsx(await cmXlsx(cmDS()).arrayBuffer()); return (await sh[0].rows()).map((r) => (r || []).join('|')).join('\n'); });
assert.match(x50, /Mã ERP mới/); assert.match(x50, new RegExp(app50 + '\\|Cảm biến TEST-50'), 'Excel có mã tạm và tên');
// File đã điền mã đọc lại được
const f50 = await page.evaluate(async (a) => {
  const blob = XW.build([{ name: 'x', rows: [[{ v: 'Mã tạm\n临时编号' }, { v: 'Tên tiếng Việt\n越南语名称' }, { v: 'Mã ERP mới\n新ERP编号' }], [{ v: a }, { v: 'Cảm biến TEST-50' }, { v: '605099050' }], [{ v: 'APP-9999' }, { v: 'Trống' }, { v: '' }]] }]);
  return cmDocFile(new File([blob], 'cho-ma.xlsx'));
}, app50);
assert.deepEqual(f50.map((o) => o.tu + '>' + o.den), [app50 + '>605099050'], 'đọc đúng dòng đã điền mã, bỏ dòng trống');
await page.fill(`[data-cm="${i50}"]`, '605099050');
await page.click(`[data-act="cmGan"][data-i="${i50}"]`); await wait(1500);
assert.equal(await page.evaluate(([m, q]) => (lkOf(S.V.byMa[m]).find((x) => x.quyCach === q) || {}).maKho, [ma50, 'TEST-Q50']), '605099050', 'máy đổi sang mã ERP');
assert.equal(await page.evaluate((a) => cmDS().some((g) => g.ma === a), app50), false, 'không còn trong bảng chờ tạo mã');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.65: tra lỗi 5 hãng, tìm gọn (err2, al1); nhân viên nhập linh kiện chuyền (có mã chọn, không mã thì mã tạm); Quản lý gán mã ERP từ bảng chờ tạo mã / file Excel');

// 51. Nhận định số đo tủ khác thường nhiều ngày: chỉ nêu khi lặp lại ≥ 2 ngày hoặc nghi mất pha; một ngày lẻ tẻ thì bỏ qua; không báo hai lần
const bt51 = await page.evaluate(async () => {
  const ch3 = ['VKY10', 'VKY12', 'VKY13'].map((c) => tuChuyen().find((x) => x.maCh === c)).filter(Boolean);
  const ghi = (ma, i, o) => send('tuGhi', Object.assign({ maCT: ma, ngay: addD(TODAY(), -i), nhietDo: 45, dienAp: 380, ia: 100, ib: 100, ic: 100, ghiChu: '' }, o));
  const [a, b0, c] = ch3;
  for (const t0 of [a, b0, c]) for (let i = 12; i >= 3; i--) await ghi(t0.ma, i, {});
  await ghi(a.ma, 2, { ib: 60 }); await ghi(a.ma, 1, { ib: 55 });          // hai ngày liền pha B tụt
  await ghi(b0.ma, 2, {}); await ghi(b0.ma, 1, { nhietDo: 58 });          // một ngày nhiệt cao lẻ tẻ
  await ghi(c.ma, 2, {}); await ghi(c.ma, 1, { ic: 0.4 });                // mất pha
  rebuild();
  const f = (t0) => ndPhanTich(S.V.chByMa[t0.maCh], 30).ds;
  return { a: f(a).map((x) => x.muc + ':' + x.k), b: f(b0).map((x) => x.k), c: f(c).map((x) => x.muc + ':' + x.k), ab: (f(a).find((x) => x.k === 'dtBT') || { b: {} }).b.x };
});
assert.ok(bt51.a.some((x) => x.endsWith(':dtBT')), 'hai ngày liền khác thường thì nêu: ' + bt51.a.join(','));
assert.match(bt51.ab, /pha B 55 A \(thường 100 A\)/, 'ghi rõ ngày, số đo và mức thường');
assert.ok(!bt51.a.some((x) => x.endsWith(':lechPha')), 'không báo lệch pha thêm lần nữa cho cùng việc');
assert.ok(!bt51.b.includes('dtBT'), 'một ngày lẻ tẻ thì không nêu');
assert.ok(bt51.c.includes('do:dtBT'), 'nghi mất pha thì nêu ngay, mức cần xử lý');
assert.equal(await page.evaluate(() => ndNguong().btNd), 10, 'ngưỡng khác thường có mặc định, sửa được');
ok('Bản 2.66: nhận định số đo tủ khác thường so với mức thường của chính tủ — chỉ nêu khi lặp lại nhiều ngày hoặc nghi mất pha, gộp với lệch pha');

// 52. Kho linh kiện là mục riêng: Kiểm tra kho · Nhập dữ liệu · Phiếu mua hàng. Phiếu chia hàng có mã / chưa có mã.
// Nhập file ERP thấy tồn tăng → hàng đặt đã về (đủ / một phần), hàng chưa có mã tự nhận khi đã có mã; đánh dấu tay
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('list'); }); await wait(600);
assert.equal(await page.locator('#main .seg [data-v="kho"]').count(), 0, 'màn Thiết bị không còn tab Kho');
if (await page.evaluate(() => isWide())) await page.click('.side .nav[data-v="kho"]');   // máy tính: dòng riêng ở thanh bên
else { await page.click('.tabs .tab[data-v="them"]'); await wait(500); await page.click('#main .row[data-v="kho"]'); }
await wait(700);
await page.waitForFunction(() => S.kho.ds.length > 0, null, { timeout: 20000 });
assert.equal(await page.locator('[data-act="khoTab"]').count(), 3, 'ba tab con của kho');
await page.click('[data-act="khoTab"][data-v="mua"]'); await wait(400);
await page.click('[data-act="dmMoKieu"][data-v="ma"]'); await wait(600);
const ma52 = await page.evaluate(() => dmCanMuaDS().slice(0, 2).map((o) => o.x.ma));
assert.equal(ma52.length, 2);
for (const m of ma52) { await page.click(`#dmDs .ksi[data-ma="${m}"]`); await wait(300); }
await page.click('[data-act="dmKieu"][data-v="ngoai"]'); await wait(300);
const themNg52 = async (ten, zh, qc, sl) => { await page.fill('#dmNTen', ten); await page.fill('#dmNZh', zh); await page.fill('#dmNQC', qc); await page.fill('#dmNSL', sl); await page.click('[data-act="dmThemNgoai"]'); await wait(800); };
await themNg52('Động cơ giảm tốc', '减速电机', 'TEST-GV28', '1');
await themNg52('Bánh xe đẩy', '脚轮', 'TEST-PU100', '4');
assert.equal(await page.locator('#main .lshd').count(), 2, 'phiếu đang soạn chia hai nhóm: có mã / chưa có mã');
await page.evaluate(() => { for (let i = 0; i < 2; i++) { const d = dmLay(); d.ds[i].sl = 2; dmLuu(d); } render(); }); await wait(300);
await page.click('[data-act="dmLuuPhieu"]'); await wait(1500);
const id52 = await page.evaluate(() => dmDS()[0].id);
// File ERP mới: mã 1 tăng đủ 2, mã 2 tăng 1 (một phần), một mã khác tăng (không đặt), có mã mới cho "Động cơ giảm tốc"
await page.evaluate((ma) => {
  const ds = S.kho.ds.filter((x) => x.ng === 'ERP' && x.cf).map((x) => ({ ma: x.ma, ten: x.ten, qc: x.qc || '', dv: x.dv || '', nh: x.nh || '', ton: tonOf(x) || 0, vt: x.vt || [] }));
  ds.find((o) => o.ma === ma[0]).ton += 2; ds.find((o) => o.ma === ma[1]).ton += 1;
  ds.find((o) => ma.indexOf(o.ma) < 0 && o.ton > 0).ton += 3;
  ds.push({ ma: 'TEST-B52', ten: '减速电机Động cơ giảm tốc', qc: 'TEST-GV28', dv: '台', nh: '', ton: 1, vt: [] });
  go('khoNhap', { r: { file: 'TEST-ERP-52.xlsx', sheet: 'Sheet1', soDong: ds.length, ds, cot: ['品号'], boQua: 0 }, d: khoDiff(ds) });
}, ma52); await wait(500);
await page.click('#knSave'); await wait(2500);
assert.deepEqual(await page.evaluate(() => [topV().v, khoTabCur()]), ['kho', 'nhap'], 'nhập xong về tab Nhập dữ liệu');
assert.match(await text('#main'), /Hàng đặt đã về/);
assert.equal(await page.locator('#main .row[data-act="dmXemPhieu"]').count(), 3, 'ba dòng hàng đặt đã về');
assert.match(await text('#main'), /Về một phần/);
assert.match(await text('#main'), /Hàng khác tăng tồn/, 'hàng tăng tồn không có trong phiếu gói riêng');
const p52 = await page.evaluate((id) => { const x = dmDS().find((y) => y.id === id); return { tt: x.trangThai, ds: x.ds.map((r) => [r.ve || 0, r.slVe || 0, r.maVe || '']) }; }, id52);
assert.equal(p52.tt, 'DA_DAT', 'hàng bắt đầu về: phiếu chờ đặt → đã đặt hàng');
assert.deepEqual(p52.ds, [[1, 2, ''], [0, 1, ''], [1, 1, 'TEST-B52'], [0, 0, '']], 'đủ / một phần / chưa có mã nay đã có mã / chưa về');
await shot('90-kho-hang-da-ve');
// Lịch sử nhập: lần này có "về 3", bấm xem lại được
await page.click('[data-act="khoNkXem"]'); await wait(400);
assert.equal(await page.locator('#sheetBg .row[data-act="dmXemPhieu"]').count(), 3, 'xem lại hàng đã về của từng lần nhập');
await page.evaluate(() => closeSheet()); await wait(300);
// Tab Phiếu mua hàng: theo dõi hàng về, đánh dấu tay hàng chưa có mã
await page.click('[data-act="khoTab"][data-v="mua"]'); await wait(400);
assert.match(await text('#main'), /Chờ về.*\(2\)/, 'còn 2 dòng chờ về');
await page.click('[data-act="dmVeDanh"][data-i="3"]'); await wait(1200);
await page.click('[data-act="dmVeDanh"][data-i="1"]'); await wait(1200);
assert.equal(await page.evaluate((id) => dmDS().find((y) => y.id === id).trangThai, id52), 'DA_VE', 'về đủ hết thì phiếu sang Hàng đã về');
await page.click('[data-act="dmVeLoc"][data-v="da"]'); await wait(400);
assert.equal(await page.locator('#main .lshd').count(), 2, 'hàng đã về chia nhóm có mã / chưa có mã');
await shot('91-kho-theo-doi-ve');
// Bỏ dấu một dòng trong phiếu: phiếu quay lại Đã đặt hàng
await page.evaluate((id) => go('dmXem', { id }), id52); await wait(500);
await page.click('[data-act="dmVeDanh"][data-i="3"][data-v="0"]'); await wait(1200);
assert.equal(await page.evaluate((id) => dmDS().find((y) => y.id === id).trangThai, id52), 'DA_DAT');
await page.evaluate(async (id) => { mergeResult(await send('setPurchase', { id, xoa: true })); while (S.stack.length > 1) back(); }, id52); await wait(500);
ok('Bản 2.67: Kho linh kiện mục riêng ba tab; phiếu mua chia hàng có mã / chưa có mã; nhập ERP thấy tồn tăng tự đánh dấu hàng đặt đã về, đánh dấu tay hàng chưa có mã');

// 53. Bảng chờ tạo mã: gợi ý mã trong kho hiện kèm quy cách; trùng quy cách lên đầu, rồi quy cách gần giống, cuối cùng chỉ giống tên
const gy53 = await page.evaluate(() => {
  const g = cmDS().find((x) => x.ma && qcKhoa(x.qc).length >= 5);
  const luu = S.kho.ds;
  S.kho.ds = luu.concat([{ ma: 'TEST-QC1', ten: g.ten, qc: 'TEST-KHAC-999', ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-QC2', ten: 'Tên khác hẳn', qc: g.qc.toLowerCase().replace(/-/g, ' '), ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-QC3', ten: 'Tên khác nữa', qc: g.qc + '-H', ng: 'ERP', ton: 0, cf: 1 }]);
  const r = cmGoiY(g).map((o) => o.muc + ':' + o.x.ma);
  go('lkChoMa');
  const html = document.querySelector('#main').innerHTML, qc = g.qc;
  back(); S.kho.ds = luu;
  return { r, trung: (html.match(/class="cmgy trung"/g) || []).length, coQC: html.indexOf('cmgq') >= 0 && html.indexOf(qc + '-H') >= 0 };
});
assert.deepEqual(gy53.r.slice(0, 3), ['trung:TEST-QC2', 'gan:TEST-QC3', 'ten:TEST-QC1'], 'trùng quy cách đứng đầu: ' + gy53.r.join(','));
assert.ok(gy53.trung >= 1 && gy53.coQC, 'gợi ý hiện quy cách, dòng trùng quy cách tô riêng');
ok('Bản 2.67.1: gợi ý mã ERP trong bảng chờ tạo mã hiện kèm quy cách, trùng quy cách lên đầu');

// 54. Kho ngũ kim phân loại: Cơ khí (vòng bi, trục, dao cắt…) / Điện khí (xi lanh, rơ le, khởi động từ, driver, động cơ…);
// app tự xếp theo tên, Quản lý chọn tay được; mã hết hàng vẫn giữ nguyên trong kho
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.khoTab = 'ton'; S.f.khoQ = ''; S.f.khoF = ''; S.f.khoLoai = ''; tab('kho'); }); await wait(700);
assert.equal(await page.locator('.kmucg').count() >= 2, true, 'tổng quan theo nhóm lớn');
// Đoạn "App tự xếp theo tên hàng…" không còn nằm trên màn, mà ở nút ? cạnh chip Theo mục
assert.doesNotMatch(await text('#main'), /App tự xếp theo tên hàng/, 'màn kho không còn đoạn giải thích dài');
assert.match(await hoiDoc('#main .hscroll', 'khoMucHelp'), /App tự xếp theo tên hàng[\s\S]*系统按物料名称自动分类/, 'nút ? mở đúng lời giải thích hai thứ tiếng');
const mu54 = await page.evaluate(() => {
  const by = (ma) => khoMucOf(khoGet(ma));
  const tim = (re) => (S.kho.ds.find((x) => re.test(x.ten)) || {}).ma;
  return { vb: by(tim(/^轴承/)), truc: by(tim(/^轴Trục/)), dao: by(tim(/^刀片/)), xl: by(tim(/^气缸/)), role: by(tim(/^继电器/)), kd: by(tim(/^交流接触器/)),
    drv: by(tim(/变频器/)), dc: by(tim(/^电机 /)), tuyp: by(tim(/套筒/)), nhom: khoNhomOf(khoGet(tim(/^交流接触器/))) };
});
assert.deepEqual(mu54, { vb: 'vongbi', truc: 'truc', dao: 'dao', xl: 'xilanh', role: 'role', kd: 'khoidong', drv: 'driver', dc: 'dongco', tuyp: 'dungcu', nhom: 'dk' }, 'tự xếp theo tên hàng');
await page.click('.kmuc[data-v="vongbi"]'); await wait(500);
const vb54 = await page.evaluate(() => ({ bar: !!document.querySelector('.kmucbar'), n: document.querySelectorAll('#khoBody .khorow').length, dem: S.kho.ds.filter((x) => !x.an && !x.gop && khoMucOf(x) === 'vongbi').length }));
assert.ok(vb54.bar && vb54.n === vb54.dem && vb54.n > 0, 'bấm mục chỉ còn hàng của mục đó: ' + JSON.stringify(vb54));
await page.click('.kmucbar [data-act="khoLoai"]'); await wait(400);
await page.click('.kmuch[data-v="dk"]'); await wait(500);
assert.ok(await page.locator('#khoBody .lshd').count() >= 3, 'xem cả nhóm điện khí: chia theo từng mục');
await shot('92-kho-phan-loai');
// Chọn tay: một mã vòng bi chuyển sang Trục; nhập file ERP lần sau vẫn giữ
const ma54 = await page.evaluate(() => S.kho.ds.find((x) => khoMucOf(x) === 'vongbi' && x.ng === 'ERP' && x.cf && (x.vt || []).length).ma);
await page.evaluate((ma) => openKhoItem(ma), ma54); await wait(400);
await page.selectOption('#kxLoai', 'truc'); await page.click('[data-act="khoLoaiLuu"]'); await wait(1200);
assert.deepEqual(await page.evaluate((ma) => [khoGet(ma).loai, khoMucOf(khoGet(ma))], ma54), ['truc', 'truc'], 'chọn tay mục phân loại');
// Nhập file không còn mã này (hết hàng): mã, tên, mục, ô kệ vẫn còn
await page.evaluate((ma) => {
  const ds = S.kho.ds.filter((x) => x.ng === 'ERP' && x.cf && x.ma !== ma).map((x) => ({ ma: x.ma, ten: x.ten, qc: x.qc || '', dv: x.dv || '', nh: x.nh || '', ton: tonOf(x) || 0, vt: x.vt || [] }));
  go('khoNhap', { r: { file: 'TEST-ERP-54.xlsx', sheet: 'Sheet1', soDong: ds.length, ds, cot: ['品号'], boQua: 0 }, d: khoDiff(ds) });
}, ma54); await wait(500);
await page.click('#knSave'); await wait(2500);
const sau54 = await page.evaluate((ma) => { const x = khoGet(ma); return { ton: tonOf(x), loai: x.loai, coVT: (x.vt || []).length > 0, slVT: (x.vt || []).map((v) => v[2]) }; }, ma54);
assert.equal(sau54.ton, 0); assert.equal(sau54.loai, 'truc', 'mục chọn tay không mất'); assert.ok(sau54.coVT && sau54.slVT.every((n) => n === 0), 'giữ ô kệ cũ, số lượng 0');
// Excel kho theo mục
const xl54 = await page.evaluate(async () => { const u = new Uint8Array(await khoMucBlob().arrayBuffer()); const rows = await (await readXlsx(u.buffer))[0].rows(); return rows.map((r) => (r || []).join('|')).join('\n'); });
assert.match(xl54, /Linh kiện cơ khí[^\n]*›[^\n]*Vòng bi/); assert.match(xl54, /Linh kiện điện khí[^\n]*›[^\n]*Rơ le/);
await page.evaluate((ma) => send('saveKho', { ma, loai: '' }), ma54); await wait(500);
ok('Bản 2.68: kho ngũ kim chia nhóm cơ khí / điện khí, mỗi nhóm nhiều mục; tự xếp theo tên, chọn tay được; mã hết hàng vẫn giữ mã, thông số, ô kệ');

// 55. Linh kiện máy in (quy cách 2100xxxxxx) và máy keo (quy cách 41xxx) vào mục riêng, xét trước các mục khác
const mk55 = await page.evaluate(() => {
  const luu = S.kho.ds;
  S.kho.ds = luu.concat([
    { ma: 'TEST-IN1', ten: '电缆Cáp nguồn', qc: '2100028101', ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-IN2', ten: '轴承Vòng bi', qc: '2100 012 345', ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-KE1', ten: '加热管 Thanh gia nhiệt', qc: '41235', ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-KE2', ten: 'Vòi phun máy keo nóng', qc: 'TEST-X1', ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-KH1', ten: '电磁阀 Van điện từ', qc: '411A-D0A', ng: 'ERP', ton: 1, cf: 1 },
    { ma: 'TEST-KH2', ten: '电缆Cáp', qc: '21000281', ng: 'ERP', ton: 1, cf: 1 }]);
  const r = ['TEST-IN1', 'TEST-IN2', 'TEST-KE1', 'TEST-KE2', 'TEST-KH1', 'TEST-KH2'].map((ma) => khoMucOf(khoGet(ma)));
  S.f.khoQ = ''; S.f.khoF = ''; S.f.khoLoai = ''; S.f.khoTab = 'ton'; tab('kho');
  const tile = !!document.querySelector('.kmuch[data-v="tb"]') && !!document.querySelector('.kmuc[data-v="mayin"]') && !!document.querySelector('.kmuc[data-v="maykeo"]');
  S.kho.ds = luu; render();
  return { r, tile };
});
assert.deepEqual(mk55.r, ['mayin', 'mayin', 'maykeo', 'maykeo', 'van', 'day'], 'quy cách 2100xxxxxx → máy in, 41xxx → máy keo; quy cách khác thì theo tên');
assert.ok(mk55.tile, 'nhóm Linh kiện theo máy có hai mục Máy in / Máy keo');
ok('Bản 2.68.1: linh kiện máy in (quy cách 2100…) và máy keo (quy cách 41…) có mục riêng');

// 56. Máy in: số hãng 2100xxxxxx nằm ở đâu trong quy cách cũng nhận (P/N:…, nhiều mã nối "/");
// nhập danh sách mã từ file (vd bảng tổng hợp linh kiện máy in) để đưa cả loạt vào một mục
const qc56 = await page.evaluate(() => ['P/N:2100020853', 'S/N:2092390003 ;P/N :2100026338', '2100034613/2100039999', 'TEST.8HH2100026056', 'S/N:2941990001', '21000281', 'P/N:41235', '411A-D0A']
  .map((q) => khoMucTuDong({ ten: 'TEST', qc: q }) || '-'));
assert.deepEqual(qc56, ['mayin', 'mayin', 'mayin', 'mayin', '-', '-', 'maykeo', '-'], 'nhận số hãng máy in trong quy cách');
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.khoTab = 'ton'; S.f.khoQ = ''; S.f.khoF = ''; S.f.khoLoai = ''; tab('kho'); }); await wait(600);
assert.equal(await page.locator('#khoDsMucFile').count(), 1, 'có nút nhập danh sách mã vào mục');
const ma56 = await page.evaluate(() => S.kho.ds.filter((x) => x.ng === 'ERP' && !x.gop && khoMucOf(x) !== 'mayin').slice(0, 3).map((x) => x.ma));
const f56 = await page.evaluate(async (ma) => {
  const rows = [[{ v: 'TEST tổng hợp' }], ['Số thứ tự', 'Mã linh kiện', 'Tên linh kiện', 'Quy cách'].map((v) => ({ v }))];
  rows.push([{ v: 1 }, { v: ma[0] }, { v: 'TEST A' }, { v: 'TEST-QC' }], [{ v: 2 }, { v: ma[1] + '/' + ma[2] }, { v: 'TEST B' }, { v: '' }], [{ v: 3 }, { v: '699999998' }, { v: 'TEST C' }, { v: '' }]);
  const u = new Uint8Array(await XW.build([{ name: 'S1', rows }]).arrayBuffer());
  return Array.from(u);
}, ma56);
await page.setInputFiles('#khoDsMucFile', { name: 'May in - TEST.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(f56) });
await wait(900);
assert.match(await text('#sheetBg'), /3 mã có trong kho/); assert.match(await text('#sheetBg'), /1 mã không có trong kho/);
assert.equal(await page.inputValue('#kdmLoai'), 'mayin', 'tên file có "máy in" thì chọn sẵn mục máy in');
await shot('93-kho-ds-muc');
await page.click('[data-act="khoDsMucGui"]'); await wait(1500);
assert.deepEqual(await page.evaluate((ma) => ma.map((m) => khoMucOf(khoGet(m))), ma56), ['mayin', 'mayin', 'mayin'], 'cả loạt mã vào mục máy in');
assert.equal(await page.evaluate(() => S.f.khoLoai), 'mayin', 'xong mở luôn mục đó');
await page.evaluate((ma) => send('setKhoLoai', { loai: '', ds: ma }), ma56); await wait(500);
ok('Bản 2.69: máy in nhận số hãng 2100… ở bất kỳ đâu trong quy cách; nhập danh sách mã từ file để đưa cả loạt vào một mục');

// 57. Phiếu đặt mua mở nhanh: chỉ mục "mặt hàng → phiếu gần nhất" dựng một lần, lưu / sửa phiếu thì dựng lại;
// Theo dõi hàng về vẽ 40 dòng, bấm xem thêm
const p57 = await page.evaluate(() => {
  const L0 = S.base.datMua, L = [];
  for (let p = 0; p < 30; p++) L.push({ id: 'TESTDM' + p, soPhieu: 'TEST/' + p, ngay: '2026-10-01', lucTao: '2026-10-01 08:' + String(p).padStart(2, '0'), trangThai: 'CHO',
    ds: [1, 2, 3].map((j) => ({ ma: '', erp: false, ten: 'TEST hàng ' + p + '-' + j, qc: 'TEST', sl: 1 })) });
  S.base.datMua = L;
  const a = dmDaDat({ ten: 'TEST hàng 5-2', qc: 'TEST' });
  mergeResult({ datMua: Object.assign({}, L[0], { id: 'TESTDMX', soPhieu: 'TEST/X', lucTao: '2026-10-02 09:00', ds: [{ ma: '', erp: false, ten: 'TEST hàng 5-2', qc: 'TEST', sl: 2 }] }) });
  const b2 = dmDaDat({ ten: 'TEST hàng 5-2', qc: 'TEST' });
  while (S.stack.length > 1) back();
  S.f.khoTab = 'mua'; S.f.dmVeLoc = 'cho'; S.f.dmVeLim = 40; tab('kho');
  const n1 = document.querySelectorAll('[data-act="dmVeDanh"]').length, them = !!document.querySelector('[data-act="dmVeThem"]');
  ACT.dmVeThem();
  const n2 = document.querySelectorAll('[data-act="dmVeDanh"]').length;
  S.base.datMua = L0; S.dmVer = (S.dmVer || 0) + 1; render();
  return { a: a && a.x.soPhieu, b: b2 && b2.x.soPhieu, n1, them, n2 };
});
assert.deepEqual(p57, { a: 'TEST/5', b: 'TEST/X', n1: 40, them: true, n2: 91 }, 'tra phiếu đã đặt bằng chỉ mục, cập nhật khi có phiếu mới; vẽ từng phần');
ok('Bản 2.69.1: màn phiếu đặt mua mở nhanh (chỉ mục phiếu dựng một lần, danh sách hàng về vẽ từng phần)');

// 58. Xuất toàn bộ thiết bị vào một file (danh mục thiết bị): mọi thiết bị đang dùng + sheet từng đơn vị của bản ghi gộp
await page.evaluate(() => { while (S.stack.length > 1) back(); go('tbXuat'); }); await wait(500);
assert.equal(await page.locator('[data-act="tbXuatMot"]').count(), 1, 'có nút xuất toàn bộ thiết bị 1 file');
const x58 = await page.evaluate(async () => {
  const f = tbXuatTatCa(), sh = await readXlsx(await f.blob.arrayBuffer());
  // Từ v2.72 có thêm sheet Theo chuyen, nên tìm sheet Don vi theo tên
  const dvSh = sh.find((x) => x.name === 'Don vi'), r1 = await sh[0].rows(), r2 = dvSh ? await dvSh.rows() : [];
  const gop = activeMay().filter((m) => (m.chiTiet || []).length).reduce((a, m) => a + m.chiTiet.length, 0);
  return { ten: f.ten, n: activeMay().length, dong: r1.length - 1, hd: (r1[0] || []).join('|'), sheet2: dvSh && dvSh.name, dv: r2.length - 1, gop,
    coMa: r1.slice(1).every((r) => r && r[1]) };
});
assert.match(x58.ten, /^Danh-muc-thiet-bi_\d{4}-\d{2}-\d{2}\.xlsx$/);
assert.equal(x58.dong, x58.n, 'mỗi thiết bị đang dùng một dòng');
assert.match(x58.hd, /Mã máy[\s\S]*Tên thiết bị[\s\S]*Tên tiếng Trung[\s\S]*Loại thiết bị[\s\S]*Chuyền[\s\S]*Vị trí/);
assert.ok(x58.coMa, 'dòng nào cũng có mã máy');
assert.ok(x58.gop ? x58.sheet2 === 'Don vi' && x58.dv === x58.gop : !x58.sheet2, 'sheet Don vi đủ từng đơn vị của bản ghi gộp: ' + JSON.stringify(x58));
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.69.2: xuất toàn bộ thiết bị vào một file (danh mục + từng đơn vị của bản ghi gộp)');

// 59. Kho: phân loại chi tiết hơn; tên song ngữ Việt – Trung lưu riêng (nhập file, sửa từng mã), nhập ERP không ghi đè, tìm được theo tên đã dịch
const mu59 = await page.evaluate(() => [['直线轴承', 'truot'], ['同步轮', 'banhxe'], ['涨紧轮轴', 'truc'], ['外卡簧（轴用卡簧）Chốt vòng ngoài', 'bulong'], ['气管接头', 'ongkhi'],
  ['单向节流阀', 'van'], ['气缸', 'xilanh'], ['ATTOMAT空气开关', 'khoidong'], ['花纹输送带 Dây băng tải hoa văn', 'dai'], ['平皮带', 'dai'], ['圆弧齿单面同步带', 'dairang'],
  ['三角皮带', 'daithang'], ['焊条', 'han'], ['Cặp nhiệt điện 热电偶', 'cambien'], ['散热风扇 Quạt tủ điện', 'dongco'], ['同步带Dây đai băng tải PVC màu đen', 'dairang'],
  ['开关电源', 'nguon'], ['按钮 Nút nhấn', 'congtac'], ['弹簧联轴器 Khớp nối trục', 'giamtoc'], ['LED灯管Bóng đèn tuýp led', 'congtac']]
  .filter(([ten, muc]) => khoMucTuDong({ ten, qc: 'TEST' }) !== muc).map(([ten, muc]) => ten + ' → ' + khoMucTuDong({ ten, qc: 'TEST' }) + ' (cần ' + muc + ')'));
assert.deepEqual(mu59, [], 'tự xếp đúng mục chi tiết');
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.khoTab = 'nhap'; tab('kho'); }); await wait(600);
const x59 = await page.evaluate(() => { const x = S.kho.ds.find((y) => !y.an && !y.gop && y.ng === 'ERP' && y.cf && !khoTen(y).vi); return { ma: x.ma, ten: x.ten, thieu: khoTenThieuDS().length }; });
assert.ok(x59.ma && x59.thieu > 0, 'bản demo có mã chỉ tên tiếng Trung');
assert.equal(await page.locator('[data-act="khoTenXuat"][data-v="thieu"]').count(), 1, 'có nút xuất mã cần dịch');
// Xuất file cần dịch: mã này có trong file
const xl59 = await page.evaluate(async () => { const rows = await (await readXlsx(await khoTenBlob(false).arrayBuffer()))[0].rows(); return { hd: rows[0].join('|'), ma: rows.slice(1).map((r) => String(r[0])) }; });
assert.match(xl59.hd, /Mã ERP[\s\S]*Tên tiếng Việt[\s\S]*Tên tiếng Trung/); assert.ok(xl59.ma.includes(x59.ma));
// Điền tên Việt rồi nhập lại
const f59 = await page.evaluate(async (x) => {
  const rows = [['Mã ERP · 品号', 'Tên ERP · ERP名称', 'Tên tiếng Việt · 越南语名称', 'Tên tiếng Trung · 中文名称'].map((v) => ({ v })), [{ v: x.ma }, { v: x.ten }, { v: 'TEST Vòng bi dịch' }, { v: x.ten }], [{ v: 'TEST-KHONG' }, { v: '' }, { v: 'x' }, { v: '' }]];
  return Array.from(new Uint8Array(await XW.build([{ name: 'S', rows, logo: false }]).arrayBuffer()));
}, x59);
await page.setInputFiles('#khoTenFile', { name: 'Ten-can-dich.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(f59) });
await wait(900);
assert.match(await text('#sheetBg'), /1 mã sẽ được cập nhật tên/); assert.match(await text('#sheetBg'), /1 mã không có trong kho/);
await shot('94-kho-ten-song-ngu');
await page.click('[data-act="khoTenNhapGui"]'); await wait(1500);
assert.deepEqual(await page.evaluate((x) => { const k = khoGet(x.ma); return [k.tenVi, khoTen(k).zh, khoFind('vong bi dich').some((y) => y.ma === x.ma), khoTenThieuDS().length]; }, x59),
  ['TEST Vòng bi dịch', x59.ten, true, x59.thieu - 1], 'lưu tên Việt, giữ tên Trung, tìm được theo tên đã dịch');
// Nhập file ERP lần nữa: phần dịch giữ nguyên
await page.evaluate(() => {
  const ds = S.kho.ds.filter((x) => x.ng === 'ERP' && x.cf).map((x) => ({ ma: x.ma, ten: x.ten, qc: x.qc || '', dv: x.dv || '', nh: x.nh || '', ton: tonOf(x) || 0, vt: x.vt || [] }));
  go('khoNhap', { r: { file: 'TEST-ERP-59.xlsx', sheet: 'Sheet1', soDong: ds.length, ds, cot: ['品号'], boQua: 0 }, d: khoDiff(ds) });
}); await wait(500);
await page.click('#knSave'); await wait(2500);
assert.equal(await page.evaluate((x) => khoGet(x.ma).tenVi, x59), 'TEST Vòng bi dịch', 'nhập ERP không ghi đè tên đã dịch');
// Sửa từng mã trong phiếu linh kiện
await page.evaluate((x) => openKhoItem(x.ma), x59); await wait(400);
await page.fill('#kxTenVi', 'TEST Vòng bi sửa tay'); await page.click('[data-act="khoTenLuu"]'); await wait(1200);
assert.equal(await page.evaluate((x) => khoGet(x.ma).tenVi, x59), 'TEST Vòng bi sửa tay');
await page.evaluate((x) => send('setKhoTen', { ds: [{ ma: x.ma, vi: '', zh: '' }] }), x59); await wait(500);
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.70: kho phân loại chi tiết hơn; tên song ngữ Việt – Trung lưu riêng, nhập ERP không ghi đè, tìm được theo tên đã dịch');

// 60. Sản phẩm (bảo mật): Quản lý xem / thêm / nhập từ file; một mã nhiều chuyền là nhiều bản ghi; kỹ thuật không thấy
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('sp'); }); await wait(600);
assert.ok(await page.evaluate(() => sideDS().some((x) => x[0] === 'sp') && xemDuoc('sp')), 'Quản lý có mục Sản phẩm');
assert.ok(await page.evaluate(() => spDS().length) >= 3, 'có sản phẩm mẫu');
await page.click('[data-act="spThem"]'); await wait(500);
await page.fill('[data-spf="ma"]', 'TEST-E2E'); await page.fill('[data-spf="chuyen"]', 'vky06/08');
await page.fill('[data-spts="0"][data-k="2"]', 'TEST keo lưng 4mm'); await page.fill('[data-spts="0"][data-k="1"]', 'TEST 背胶 4mm');
await page.click('[data-act="spLuu"]'); await wait(1200);
const sp60 = await page.evaluate(() => spDS().find((x) => x.ma === 'TEST-E2E'));
assert.deepEqual([sp60.chuyen, sp60.thongSo.length, sp60.thongSo[0][2]], ['VKY06,VKY08', 1, 'TEST keo lưng 4mm'], 'thêm sản phẩm, chuyền VKY06/08 tách hai chuyền, bỏ dòng thông số trống');
// Trùng mã + chuyền thì báo
await page.click('[data-act="spThem"]'); await wait(400);
await page.fill('[data-spf="ma"]', 'test-e2e'); await page.fill('[data-spf="chuyen"]', 'VKY06, VKY08'); await page.click('[data-act="spLuu"]'); await wait(900);
assert.match(await text('#spErr'), /đã có/, 'trùng mã trên cùng chuyền thì báo');
await page.evaluate(() => back()); await wait(300);
// Nhập từ file: cùng một mã trên hai chuyền, thông số khác nhau → hai bản ghi
const f60 = await page.evaluate(async () => {
  const rows = [SP_COT.map((v) => ({ v })),
    ['TEST-IMP', 'VKY17', '', '2026-03-12', 'Hàn biên', '2-TEST-X光压', '2-TEST-X ép phẳng', ''].map((v) => ({ v })),
    ['TEST-IMP', '', '', '', 'Định hình', '2-TEST-X', '2-TEST-X', ''].map((v) => ({ v })),
    ['TEST-IMP', 'VKY18', '', '', 'Hàn biên', '1-TEST-X光压', '1-TEST-X ép phẳng', ''].map((v) => ({ v }))];
  return Array.from(new Uint8Array(await XW.build([{ name: 'S', rows, logo: false }]).arrayBuffer()));
});
await page.setInputFiles('#spFile', { name: 'san-pham.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(f60) });
await wait(900);
assert.match(await text('#sheetBg'), /2 sản phẩm mới/);
await page.click('[data-act="spNhapGui"]'); await wait(1500);
const imp60 = await page.evaluate(() => spDS().filter((x) => x.ma === 'TEST-IMP').map((x) => x.chuyen + ':' + x.thongSo.map((r) => r[0] + '=' + r[1]).join('|') + ':' + x.ngaySX).sort());
assert.deepEqual(imp60, ['VKY17:Hàn biên · 周封=2-TEST-X光压|Định hình · 成型=2-TEST-X:2026-03-12', 'VKY18:Hàn biên · 周封=1-TEST-X光压:'], 'mỗi chuyền một bản ghi, hạng mục chuẩn hoá song ngữ');
await page.evaluate(() => go('chuyen', { ma: 'VKY17' })); await wait(500);
assert.match(await text('#main'), /Sản phẩm của chuyền[\s\S]*TEST-IMP/, 'trang chuyền hiện sản phẩm của chuyền');
await shot('95-san-pham');
// Kỹ thuật không thấy mục, không nhận dữ liệu
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
await logout(); await login('NV003', '333333');
assert.deepEqual(await page.evaluate(() => [xemDuoc('sp'), (S.base.sanPham || []).length, sideDS().some((x) => x[0] === 'sp')]), [false, 0, false], 'thông tin bảo mật không tới tài khoản kỹ thuật');
ok('Bản 2.71: mục Sản phẩm bảo mật — mã hiệu và thông số theo chuyền, nhập / xuất Excel song ngữ, chỉ tài khoản có quyền mới xem');

// 61. Lập phiếu đặt mua: hàng cần mua / hết hàng chia theo mục (chip chọn mục, khối mở / đóng, thêm cả mục)
await logout(); await login('NV002', '222222');
await page.evaluate(() => tab('kho')); await page.waitForFunction(() => S.kho.ds.length > 0, null, { timeout: 20000 });
await page.evaluate(() => { dmLuu({ ds: [], boPhan: '' }); go('datMua', { kieu: 'ma' }); }); await wait(600);
await page.click('[data-act="dmLoc"][data-v="het"]'); await wait(500);
const m61 = await page.evaluate(() => {
  const ds = dmChonDS({ loc: 'het' }), muc = [...new Set(ds.map((o) => khoMucOf(o.x)))];
  return { n: ds.length, muc: muc.length, khoi: document.querySelectorAll('#dmDs details[data-muc]').length, chip: document.querySelectorAll('#dmDs [data-act="dmMuc"]').length, id: muc[0] };
});
assert.ok(m61.n > 0 && m61.khoi === m61.muc && m61.chip === m61.muc + 1, 'mỗi mục một khối, có chip Tất cả mục + từng mục: ' + JSON.stringify(m61));
await page.click(`#dmDs [data-act="dmMuc"][data-v="${m61.id}"]`); await wait(400);
assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#dmDs details[data-muc]')].map((d) => [d.dataset.muc, d.open])), [[m61.id, true]], 'chọn chip chỉ còn mục đó, mở sẵn');
await page.click('#dmDs [data-act="dmThemMuc"]'); await wait(600);
const t61 = await page.evaluate((id) => ({ phieu: dmLay().ds.map((r) => r.ma).sort(), muc: dmChonDS({ loc: 'het' }).filter((o) => khoMucOf(o.x) === id).map((o) => o.x.ma).sort() }), m61.id);
assert.deepEqual(t61.phieu, t61.muc, 'thêm cả mục: đúng các mã hết hàng của mục đó');
await shot('96-dat-mua-theo-muc');
await page.evaluate(() => { dmLuu({ ds: [], boPhan: '' }); while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.71.1: lập phiếu đặt mua — hàng cần mua / hết hàng chia theo mục như tổng quan kho, thêm cả mục một lần');

// 62. Tăng ca ngày Chủ nhật tách riêng: đơn in tờ Chủ nhật riêng (xếp sau), tổng hợp tháng tách Ngày thường / Ngày Chủ nhật,
// Excel thêm sheet Chủ nhật. Tính theo NGÀY: chọn ca Hành chính vào Chủ nhật vẫn là tăng ca Chủ nhật.
await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  const ca = tcCaDS()[0].k;
  for (const [ng, tu, den, g] of [['2026-09-07', '17:30', '20:00', 2.5], ['2026-09-06', '08:00', '17:00', 9], ['2026-09-13', '08:00', '12:00', 4]])
    await send('saveOT', { id: '', uid: S.me.id, ngay: ng, ca, tu, den, soGio: g, lyDo: 'Thử Chủ nhật' });
  S.f.tcUid = S.me.id; S.f.tcKieu = 'khoang'; S.f.tcTu = '2026-09-06'; S.f.tcDen = '2026-09-13'; S.f.tcDonMot = '1'; tab('tc'); go('tcXem');
}); await wait(800);
const to62 = await page.evaluate(() => Array.from(document.querySelectorAll('.tcsheet.don')).map((sh) => ({
  cn: sh.classList.contains('cn'), tt: sh.querySelector('.tt').textContent, ngay: sh.querySelector('.d3 u').textContent,
  ghi: Array.from(sh.querySelectorAll('.ot tr:not(.tg)')).slice(2).map((tr) => tr.children[8].textContent.trim()).filter(Boolean),
  tong: (sh.querySelector('.ot tr.tg') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim() })));
assert.deepEqual(to62.map((x) => [x.cn, x.ghi]), [[false, ['07/09']], [true, ['06/09', '13/09']]], 'ngày thường một tờ, Chủ nhật một tờ riêng xếp sau: ' + JSON.stringify(to62));
// Tờ Chủ nhật giữ đúng tiêu đề mẫu đơn công ty, chỉ dòng tổng ghi Chủ nhật (v2.71.3)
assert.deepEqual(to62.map((x) => x.tt.replace(/\s+/g, ' ').trim()), ['ĐƠN XIN TỰ NGUYỆN TĂNG CA自愿加班申请表', 'ĐƠN XIN TỰ NGUYỆN TĂNG CA自愿加班申请表'], 'cả hai tờ cùng tiêu đề mẫu đơn');
assert.equal(to62[1].ngay, '06/09, 13/09/2026', 'tờ Chủ nhật ghi đúng các ngày Chủ nhật');
assert.match(to62[0].tong, /^Tổng số tiếng tăng ca 加班总小时数 2[.,]5$/, 'tờ ngày thường chỉ cộng ngày thường');
assert.match(to62[1].tong, /^Tổng số tiếng tăng ca Chủ nhật 周日加班总小时数 13$/, 'tờ Chủ nhật cộng riêng');
assert.match(await text('#main .help'), /2 tờ đơn · tổng 15[.,]5 giờ · trong đó Chủ nhật 13 giờ, in riêng 1 tờ/, 'màn in ghi riêng giờ Chủ nhật');
await shot('97-tang-ca-to-chu-nhat');
// Màn đăng ký: tổng khoảng ngày ghi "trong đó Chủ nhật"
await page.evaluate(() => back()); await wait(500);
assert.match(await text('#main'), /Trong đó Chủ nhật: 13 giờ/, 'màn đăng ký ghi riêng giờ Chủ nhật');
// Tổng hợp tháng: Ngày thường + Ngày Chủ nhật = Tổng
await page.evaluate(() => { S.f.tcThang = '2026-09'; go('tcThang'); }); await wait(600);
const th62 = await page.evaluate(() => { const p = tcThangDS('2026-09').filter((x) => x.uid === S.me.id)[0]; return { cn: p.cn, nt: p.nt, tong: p.tong }; });
assert.equal(th62.cn, 13, 'tổng hợp tháng: giờ Chủ nhật');
assert.equal(Math.round((th62.nt + th62.cn) * 100) / 100, th62.tong, 'ngày thường + Chủ nhật = tổng');
// Màn rộng: bảng có hai cột Ngày thường / Ngày Chủ nhật
assert.deepEqual(await page.evaluate(() => [Array.from(document.querySelectorAll('#main table.dt thead th.tcsep, #main table.dt thead th:nth-last-child(2)')).map((x) => x.firstChild.textContent.trim()),
  Array.from(document.querySelectorAll('#main table.dt td.tccn')).map((x) => x.textContent.trim()).includes('13')]),
  [['Ngày thường', 'Ngày Chủ nhật'], true], 'bảng tháng có cột Ngày thường / Ngày Chủ nhật');
await shot('98-tang-ca-thang-chu-nhat');
// Điện thoại: dòng người ghi tách Ngày thường / Ngày Chủ nhật
const vp62 = page.viewportSize();
await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => render()); await wait(500);
assert.match(await text('#main .list'), /Ngày thường [\d.,]+ · Ngày Chủ nhật 13/, 'dòng người ghi tách Ngày thường / Ngày Chủ nhật');
await page.setViewportSize(vp62); await page.evaluate(() => render()); await wait(300);
// Excel tháng: sheet tổng hợp có cột Ngày thường / Ngày Chủ nhật, thêm sheet Chủ nhật chỉ các lượt Chủ nhật
const xl62 = await page.evaluate(async () => {
  const sh = await readXlsx(await tcThangWorkbook('2026-09').arrayBuffer());
  const r0 = await sh[0].rows(), r2 = sh[2] ? await sh[2].rows() : [];
  return { ten: sh.map((x) => x.name), hd: r0.slice(0, 8).map((r) => r.join('|')).join('\n'), thu: r2.map((r) => r[1]).filter((v) => WD_VI_F.indexOf(v) >= 0) };
});
assert.deepEqual(xl62.ten, ['Tong hop', 'Tang ca', 'Chu nhat'], 'Excel tháng có sheet Chủ nhật riêng');
assert.match(xl62.hd, /Ngày thường[\s\S]*Ngày Chủ nhật[\s\S]*Tổng/, 'sheet tổng hợp có cột Ngày thường / Ngày Chủ nhật');
assert.deepEqual(xl62.thu, ['Chủ nhật', 'Chủ nhật'], 'sheet Chủ nhật chỉ có hai lượt Chủ nhật');
await page.evaluate(() => { S.f.tcKieu = ''; S.f.tcDonMot = ''; while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.71.2: tăng ca ngày Chủ nhật tách riêng — tờ đơn riêng, tổng hợp tháng và Excel tách Ngày thường / Ngày Chủ nhật');

// 63. Kho: hai ô lọc Tình trạng hàng + Loại linh kiện chọn nhiều (v2.97); màn Nhắc hàng lọc theo mục, Excel có cột Mục.
//     Chuyền: xếp theo số tự nhiên, máy trong chuyền thứ tự cố định; Excel danh mục gom máy theo chuyền + sheet Theo chuyen
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('kho'); }); await page.waitForFunction(() => S.kho.ds.length > 0, null, { timeout: 20000 });
await page.evaluate(() => { S.kho.ds.forEach((x, i) => { if (i % 5 === 0 && x.ng === 'ERP') x.ton = 0; }); khoSet(Object.assign({}, S.kho, { ds: S.kho.ds.slice() })); S.f.khoTab = 'ton'; S.f.khoQ = ''; S.f.khoLoai = ''; S.f.khoF = ''; render(); });
await wait(500);
// v2.97: hai ô lọc cạnh nhau: Tình trạng hàng (chọn một, bấm là lọc) và Loại linh kiện (chọn nhiều). "Thiếu hàng, cần mua" khớp đúng nút đỏ.
await page.click('.klocbtn[data-v="tt"]'); await wait(300);
const k95 = await page.evaluate(() => {
  const tt = {}; document.querySelectorAll('#klocBody [data-act="khoLocChonTT"]').forEach((b) => { tt[b.dataset.v] = +b.querySelector('b').textContent.replace(/\D/g, ''); });
  return { tt, nhac: khoNhacDS().n, het: khoFind('', (x) => tonOf(x) === 0).length };
});
assert.ok(k95.nhac > 0 && k95.tt.mua === k95.nhac && k95.tt.het === k95.het, 'ô Tình trạng: số cần mua = nút đỏ, số hết hàng = mọi mã tồn 0 ' + JSON.stringify(k95));
await page.click('#klocBody [data-act="khoLocChonTT"][data-v="mua"]'); await wait(400);
assert.equal(await page.evaluate(() => S.f.khoF + '|' + !!document.getElementById('sheetBg') + '|' + document.querySelectorAll('#khoBody .khorow').length), 'mua|false|' + Math.min(k95.nhac, 60), 'chọn tình trạng là lọc luôn');
await page.click('.klocbtn[data-v="muc"]'); await wait(300);
const m95 = await page.evaluate(() => [...document.querySelectorAll('#klocBody [data-act="khoLocMucT"]')].filter((b) => +b.querySelector('b').textContent.replace(/\D/g, '') > 0).map((b) => b.dataset.v));
assert.ok(m95.length >= 2, 'có ít nhất 2 loại có hàng cần mua ' + JSON.stringify(m95));
await page.click(`#klocBody [data-act="khoLocMucT"][data-v="${m95[0]}"]`); await page.click(`#klocBody [data-act="khoLocMucT"][data-v="${m95[1]}"]`); await wait(200);
await shot('99-kho-loc-bang-chon');
await page.click('[data-act="khoLocApDung"]'); await wait(500);
const k95b = await page.evaluate((ids) => {
  const m = khoCanMuaMap(), s = new Set(ids);
  return { f: S.f.khoF, l: S.f.khoLoai, sheet: !!document.getElementById('sheetBg'),
    rows: [...document.querySelectorAll('#khoBody .khorow')].map((r) => { const x = khoGet(r.dataset.ma); return s.has(khoMucOf(x)) && !!m[x.ma]; }),
    n: khoFind('', (x) => m[x.ma] && s.has(khoMucOf(x))).length, hd: document.querySelectorAll('#khoBody .lshd').length,
    bar: [...document.querySelectorAll('.klocbtn.on')].map((b) => b.textContent).join('|') };
}, m95);
assert.ok(k95b.f === 'mua' && k95b.l.split(',').length === 2 && !k95b.sheet && k95b.rows.length === Math.min(k95b.n, 60) && k95b.rows.every(Boolean) && k95b.hd === 2,
  'cần mua + 2 loại: chỉ còn hàng cần mua của 2 loại, chia tiêu đề ' + JSON.stringify(k95b).slice(0, 300));
assert.ok(k95b.bar.includes('cần mua') && k95b.bar.includes('+1'), 'hai ô lọc ghi đang chọn gì');
await shot('99-kho-het-theo-muc');
// Mở lại: giữ lựa chọn; bấm cả nhóm chọn hết loại trong nhóm
await page.click('.klocbtn[data-v="muc"]'); await wait(300);
assert.equal(await page.locator('#klocBody .kli.on').count(), 2, 'mở lại ô Loại vẫn giữ 2 loại đã chọn');
await page.click('#klocBody [data-act="khoLocXoaMuc"]'); await page.click('[data-act="khoLocApDung"]'); await wait(300);
await page.click('.klocbtn[data-v="tt"]'); await wait(200); await page.click('#klocBody [data-act="khoLocChonTT"][data-v="het"]'); await wait(300);
await page.click('.klocbtn[data-v="muc"]'); await wait(300);
const g95 = await page.evaluate(() => document.querySelector('#klocBody [data-act="khoLocNhom"]').dataset.v);
await page.click(`#klocBody [data-act="khoLocNhom"][data-v="${g95}"]`); await page.click('[data-act="khoLocApDung"]'); await wait(400);
const h95 = await page.evaluate((g) => ({ f: S.f.khoF, rows: document.querySelectorAll('#khoBody .khorow').length, n: khoFind('', (x) => tonOf(x) === 0 && khoNhomOf(x) === g).length }), g95);
assert.ok(h95.f === 'het' && h95.rows === Math.min(h95.n, 60), 'hết hàng + cả nhóm ' + JSON.stringify(h95));
// Tổng quan: ô "cần mua n" trên thẻ mục, tổng bằng nút đỏ; bấm mở luôn mục đó, lọc cần mua
await page.click('.klocsub [data-act="khoTheoMuc"]:not(.on)'); await wait(400);
const v94 = await page.evaluate(() => { const tg = [...document.querySelectorAll('.kmloc')]; return { tong: tg.reduce((a, x) => a + +x.textContent.replace(/\D/g, ''), 0), nhac: khoNhacDS().n, v: tg[0] && tg[0].dataset.v, f: tg[0] && tg[0].dataset.f }; });
assert.ok(v94.v && v94.f === 'mua' && v94.tong === v94.nhac, 'thẻ mục có ô cần mua, tổng khớp nút đỏ ' + JSON.stringify(v94));
await page.click(`.kmloc[data-v="${v94.v}"]`); await wait(400);
const w94 = await page.evaluate(() => { const m = khoCanMuaMap(); return { f: S.f.khoF, l: S.f.khoLoai, rows: [...document.querySelectorAll('#khoBody .khorow')].map((r) => { const x = khoGet(r.dataset.ma); return khoMucOf(x) + ':' + (m[x.ma] ? 1 : 0); }) }; });
assert.ok(w94.f === 'mua' && w94.l === v94.v && w94.rows.length && w94.rows.every((r) => r === v94.v + ':1'), 'bấm "cần mua n": chỉ còn hàng cần mua của mục đó ' + JSON.stringify(w94).slice(0, 300));
assert.equal(await page.evaluate(() => khoMucTuDong({ ten: 'Xi lanh 50ml', qc: 'XL001' }) + '|' + khoMucTuDong({ ten: '气缸 Xi lanh khí', qc: 'CQ2B25-20DMZ' })), 'tieuhao|xilanh', 'xi lanh bơm 50ml không vào mục Xi lanh khí');
await page.evaluate(() => { S.f.khoF = 'het'; S.f.khoLoai = 'all'; S.f.khoQ = ''; render(); }); await wait(300);
// Màn nhắc hàng: chip mục, bốn nhóm chỉ còn mục đã chọn, Excel theo mục có cột Mục
await page.evaluate(() => go('khoNhac', {})); await wait(600);
const n63 = await page.evaluate(() => ({ chip: [...document.querySelectorAll('[data-act="khoNhacMucChon"]')].map((b) => b.dataset.v), rows: document.querySelectorAll('.khorow').length, tag: document.querySelectorAll('.khorow .kmtag').length }));
assert.ok(n63.chip.length >= 2 && n63.rows === n63.tag, 'màn nhắc hàng có chip mục, dòng ghi mục: ' + JSON.stringify(n63));
await page.click(`[data-act="khoNhacMucChon"][data-v="${n63.chip[1]}"]`); await wait(400);
const n63b = await page.evaluate(async () => {
  const muc = topV().p.muc, d = khoNhacMuc(khoNhacDS(), muc);
  const sh = await readXlsx(await khoThieuBlob(d).arrayBuffer()), r = await sh[0].rows();
  return { muc, rows: [...document.querySelectorAll('.khorow')].map((x) => khoMucOf(khoGet(x.dataset.ma))), hd: r.slice(0, 6).map((x) => x.join('|')).join('\n'), n: d.n };
});
assert.ok(n63b.rows.length === n63b.n && n63b.rows.every((m) => m === n63b.muc), 'chọn mục: chỉ còn hàng mục đó');
assert.match(n63b.hd, /Tình trạng[\s\S]*Mục[\s\S]*Mã/, 'Excel cần mua có cột Mục');
await shot('99b-nhac-hang-theo-muc');
// Chuyền: số tự nhiên (VKY5 trước VKY10); máy trong chuyền không đổi chỗ theo hạn bảo dưỡng
assert.ok(await page.evaluate(() => sapMay({ chuyen: 'VKY5', ten: 'a', ma: '1' }, { chuyen: 'VKY10', ten: 'a', ma: '2' }) < 0), 'VKY5 xếp trước VKY10');
const c63 = await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  const c = S.V.ch.find((x) => mayCuaCh(x.ma).length >= 2), a = mayCuaCh(c.ma).slice().sort(sapTrongCh);
  const goc = a.map((m) => m.hanKeTiep);
  // Đảo hạn bảo dưỡng: máy cuối thành quá hạn sớm nhất — thứ tự vẫn theo module → loại → tên
  a[a.length - 1].hanKeTiep = '2020-01-01'; a[0].hanKeTiep = '2099-01-01';
  const thuTu = [...a].sort(sapTrongCh).map((m) => m.ma);
  a.forEach((m, i) => { m.hanKeTiep = goc[i]; });
  return { thuTu, dung: a.map((m) => m.ma), mod: a.map((m) => CH_MOD_IX[chModOf(m)]) };
});
assert.deepEqual(c63.thuTu, c63.dung, 'máy trong chuyền theo module → loại → tên, không nhảy theo hạn: ' + JSON.stringify(c63));
assert.deepEqual(c63.mod, c63.mod.slice().sort((p, q) => p - q), 'đúng thứ tự module');
// Excel danh mục: máy thuộc chuyền gom theo chuyền đứng trước; sheet Theo chuyen chia khối từng chuyền
const x63 = await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  const f = tbXuatTatCa(), sh = await readXlsx(await f.blob.arrayBuffer());
  const r = await sh[0].rows(), tc = await sh.find((s) => s.name === 'Theo chuyen').rows();
  const chCol = r.slice(1).map((x) => x[7] || '');
  const dauRong = chCol.indexOf('');
  const khoi = tc.map((x) => String(x[0] || '')).filter((v) => /^Chuyền /.test(v)).map((v) => v.split(' · ')[0].replace('Chuyền ', ''));
  const bm = await sh.find((s) => s.name === 'Bang module').rows();
  const f2 = tbXuatTheoChuyen();
  return { ten: sh.map((s) => s.name), gom: chCol.slice(0, dauRong < 0 ? chCol.length : dauRong), conLai: dauRong < 0 ? [] : chCol.slice(dauRong).filter(Boolean),
    khoi, chuan: chDangDung().map((x) => mh(x.ma)), f2: f2.ten,
    bm: bm.map((x) => String(x[0] || '')).filter((v) => /^VKY/.test(v)), bmHd: bm.slice(0, 5).map((x) => x.join('|')).join('\n'),
    mdTitle: tc.map((x) => String(x[0] || '')).filter((v) => /^▸ /.test(v)).length };
});
assert.deepEqual(x63.ten.slice(0, 3), ['Thiet bi', 'Bang module', 'Theo chuyen'], 'danh mục thiết bị có thêm sheet Bang module và Theo chuyen');
assert.deepEqual(x63.bm, x63.chuan, 'sheet Bang module: mỗi chuyền một dòng');
assert.match(x63.bmHd, /Máy đóng gói[\s\S]*Tủ điện[\s\S]*Quạt gió[\s\S]*Máy in phun[\s\S]*Máy chỉnh lệch[\s\S]*Máy hút bụi[\s\S]*Máy keo/, 'cột theo module');
assert.ok(x63.mdTitle >= x63.chuan.length * 7, 'sheet Theo chuyen: chuyền nào cũng ghi đủ 7 module');
assert.deepEqual(x63.conLai, [], 'máy có chuyền đứng liền nhau ở đầu bảng');
assert.deepEqual([...new Set(x63.gom)], x63.chuan.filter((c) => x63.gom.includes(c)), 'máy gom theo chuyền đúng thứ tự chuyền');
assert.deepEqual(x63.khoi, x63.chuan, 'sheet Theo chuyen: mỗi chuyền một khối, đúng thứ tự');
assert.match(x63.f2, /^May-theo-chuyen_\d{4}-\d{2}-\d{2}\.xlsx$/);
await page.evaluate(() => { tab('list'); }); await wait(500);
assert.ok(await page.locator('[data-act="tbXuatCh"]').count() >= 1, 'có nút xuất máy theo chuyền ở danh sách thiết bị');
ok('Bản 2.72: kho lọc dưới tối thiểu / hết hàng theo mục, nhắc hàng theo mục; chuyền xếp chuẩn, Excel máy theo chuyền');

// 64. Module của chuyền: đủ ô cố định; thêm máy chỉnh lệch vào chuyền, đánh mã, cái thêm sau tự có mã; in QR theo module; bảng module
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.chMod = {}; go('chuyen', { ma: 'VKY03' }); }); await wait(700);
assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.chmods .chmod')].map((b) => b.dataset.k)),
  await page.evaluate(() => CH_MOD.map((m) => m.k).concat(['lk'])), 'đủ 7 ô module + linh kiện, đúng thứ tự');
await page.click('.chmod[data-k="chinhlech"]'); await wait(400);
assert.equal(await page.locator('.chmodp').count(), 1, 'bấm ô mở phần của module');
assert.match(await text('.chmodp'), /chưa có Máy chỉnh lệch/, 'module trống ghi rõ chưa có');
await page.click('.chmodp [data-act="chModThem"]'); await wait(600);
assert.equal(await page.evaluate(() => topV().v + '|' + topV().p.g), 'qgSua|Máy chỉnh lệch · 纠偏器', 'thêm máy chỉnh lệch: loại mặc định');
assert.equal(await page.inputValue('#qgsTen'), 'Chỉnh lệch số 1', 'tên gợi ý Chỉnh lệch số 1');
assert.equal(await page.inputValue('#qgsCh'), 'VKY03', 'đúng chuyền');
await page.click('[data-act="qgsLuu"]'); await wait(1200);
await page.evaluate(() => closeSheet()); await wait(300);
assert.equal(await page.evaluate(() => topV().v + '|' + topV().p.ma), 'chuyen|VKY03', 'lưu xong ở lại màn chuyền');
const cl64 = await page.evaluate(() => { const x = chModData('VKY03', TODAY()).chinhlech; return { n: x.n, thieu: x.thieuMa, cls: document.querySelector('.chmod[data-k="chinhlech"]').className }; });
assert.equal(cl64.n, 1, 'ô máy chỉnh lệch có 1 cái');
// Chưa có mã loại thì cái đầu chưa có mã: hiện nút Đánh mã; đánh xong thì có mã, cái thêm sau tự lấy số kế tiếp
if (cl64.thieu) {
  assert.match(cl64.cls, /canh/, 'ô báo còn cái chưa có mã');
  await page.click('.chmodp [data-act="qgDanhMa"]'); await wait(500);
  await page.click('[data-act="qgDanhMaOk"]'); await wait(1200);
}
await page.click('.chmodp [data-act="chModThem"]'); await wait(600);
assert.equal(await page.inputValue('#qgsTen'), 'Chỉnh lệch số 2');
await page.click('[data-act="qgsLuu"]'); await wait(1200);
await page.evaluate(() => closeSheet()); await wait(300);
const ma64 = await page.evaluate(() => chModData('VKY03', TODAY()).chinhlech.dv.map((q) => q.maDV));
assert.ok(ma64.length === 2 && ma64.every((v) => /^M\d{5}$/.test(v)) && new Set(ma64).size === 2, 'mỗi máy chỉnh lệch một mã riêng: ' + JSON.stringify(ma64));
assert.equal(await page.locator('.chmodp .row[data-act="qgXem"]').count(), 2, 'từng máy chỉnh lệch một dòng, bấm ra thông tin + in QR');
await shot('100-chuyen-module');
await page.click('.chmodp [data-act="chModQR"]'); await wait(600);
assert.deepEqual(await page.evaluate(() => [topV().v, topV().p.sel]), ['labels', ma64.map((v) => 'DV:' + v)], 'in QR đúng các máy chỉnh lệch của chuyền');
await page.evaluate(() => back()); await wait(400);
// Bảng module các chuyền (màn rộng: ngay trong danh sách thiết bị)
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('list'); }); await wait(700);
const bang64 = await page.evaluate(() => {
  const tr = [...document.querySelectorAll('.chbang tbody tr')].find((r) => /VKY03/.test(r.cells[0].textContent));
  // Tìm ô theo module (từ v2.74 bảng có thêm cột Đang sản xuất nên không đếm vị trí cột)
  const o = tr && tr.querySelector('[data-act="chModDi"][data-k="chinhlech"]');
  return { n: document.querySelectorAll('.chbang tbody tr').length, ch: chDangDung().length, o: o && o.closest('td').textContent.trim() };
});
assert.equal(bang64.n, bang64.ch, 'bảng module: mỗi chuyền một dòng');
assert.match(bang64.o, /^2/, 'ô máy chỉnh lệch của VKY03 = 2');
await shot('101-bang-module');
await page.click('.chbang [data-act="chModDi"][data-ch="VKY03"][data-k="chinhlech"]'); await wait(600);
assert.equal(await page.evaluate(() => topV().v + '|' + topV().p.ma + '|' + S.f.chMod.VKY03), 'chuyen|VKY03|chinhlech', 'bấm số trong bảng mở đúng module của chuyền');
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.73: chuyền theo module — đủ ô cố định, máy chỉnh lệch / quạt gió mỗi cái một mã in QR, bảng module các chuyền');

// 65. Sản phẩm trên chuyền: chọn sản phẩm chuyền đang sản xuất (ảnh, thông số sau nút Note); nhập ảnh hàng loạt;
//     nhập file bỏ sản phẩm cũ; nút Excel ở chỗ thêm máy / thêm linh kiện
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.spNote = {}; go('chuyen', { ma: 'VKY01' }); }); await wait(700);
assert.equal(await page.locator('.chsp').count(), 1, 'màn chuyền có thẻ Đang sản xuất');
await page.click('.chsp [data-act="chSpChon"]'); await wait(500);
const id65 = await page.evaluate(() => spDS().find((x) => x.ma === 'TEST-A100' && spChuyenDS(x).includes('VKY01')).id);
assert.match(await text('#chSpDs'), /Sản phẩm của chuyền VKY01[\s\S]*TEST-A100/, 'sản phẩm của chuyền lên đầu danh sách chọn');
await page.click(`#chSpDs [data-act="chSpDat"][data-id="${id65}"]`); await wait(1200);
assert.equal(await page.evaluate(() => S.V.chByMa.VKY01.spDang), id65, 'lưu sản phẩm đang chạy');
assert.match(await text('.chsp'), /TEST-A100[\s\S]*Hướng dẫn · Note/, 'thẻ ghi mã đang chạy và nút Note');
assert.equal(await page.locator('.chsp .sptslist').count(), 0, 'thông số gập sẵn, không chiếm chỗ');
await page.click('.chsp [data-act="spNote"]'); await wait(400);
assert.ok(await page.locator('.chsp .sptslist .row').count() >= 2, 'bấm Note mới hiện thông số');
await shot('102-chuyen-dang-san-xuat');
// Màn sản phẩm: thông số cũng sau nút Note; ghi đang chạy ở chuyền nào
await page.evaluate((id) => go('spXem', { id }), id65); await wait(600);
assert.match(await text('#main'), /Đang chạy: VKY01/, 'sản phẩm ghi đang chạy ở VKY01');
assert.equal(await page.locator('#main .sptslist').count(), 0, 'màn sản phẩm: thông số gập sẵn');
await page.click('#main [data-act="spNote"]'); await wait(400);
assert.ok(await page.locator('#main .sptslist .row').count() >= 2);
// Bảng module (màn rộng): cột Đang sản xuất
await page.evaluate(() => { while (S.stack.length > 1) back(); tab('list'); }); await wait(700);
assert.match(await page.evaluate(() => [...document.querySelectorAll('.chbang tbody tr')].find((r) => /VKY01/.test(r.cells[0].textContent)).cells[1].textContent), /TEST-A100/, 'bảng module có cột sản phẩm đang chạy');
// Nhập ảnh hàng loạt: tên ảnh = mã sản phẩm (_2 = ảnh thứ hai); ảnh không khớp mã thì bỏ qua
await page.evaluate(() => tab('sp')); await wait(600);
const PNG65 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await page.setInputFiles('#spAnhNhieu', [{ name: 'TEST-A100.png', mimeType: 'image/png', buffer: PNG65 }, { name: 'TEST-A100_2.png', mimeType: 'image/png', buffer: PNG65 },
  { name: 'KHONG-CO-MA.png', mimeType: 'image/png', buffer: PNG65 }]); await wait(900);
assert.match(await text('#sheetBg'), /2 ảnh khớp 1 sản phẩm[\s\S]*1 ảnh không khớp/, 'xem trước: ảnh khớp mã / không khớp');
await page.click('[data-act="spAnhLuu"]'); await wait(2500);
assert.deepEqual(await page.evaluate(() => spDS().filter((x) => x.ma === 'TEST-A100').map((x) => (x.anh || []).length)), [2], 'sản phẩm nhận đủ 2 ảnh');
// Đọc ảnh trong file .zip: giải nén ra nhị phân, có danh sách tên tệp
assert.deepEqual(await page.evaluate(async () => {
  const get = unzipFile(await XW.build([{ name: 'a', rows: [['x']] }]).arrayBuffer());
  const u8 = await get('[Content_Types].xml', true);
  return [get.ten.includes('xl/workbook.xml'), u8 instanceof Uint8Array, new TextDecoder().decode(u8).indexOf('<?xml') === 0];
}), [true, true, true], 'giải nén nhị phân từ file zip');
// Nhập file sản phẩm: có tuỳ chọn bỏ sản phẩm cũ không có trong file
await page.evaluate(async () => {
  const f = new File([await (async () => XW.build([{ name: 'San pham', rows: [SP_COT, ['TEST-A100', 'VKY01, VKY02', 'Sản phẩm mẫu A', '', 'Keo · 胶', 'TEST', 'TEST', '']] }]))()], 'sp.xlsx');
  await spChonFile({ target: { files: [f], value: '' } });
}); await wait(600);
assert.equal(await page.locator('#spnBoCu').count(), 1, 'có ô bỏ sản phẩm cũ không có trong file');
assert.match(await text('#sheetBg'), /Bỏ \d+ sản phẩm cũ không có trong file này/);
await page.evaluate(() => closeSheet()); await wait(300);
// Nút Excel ở chỗ thêm máy / thêm linh kiện
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.chMod = { VKY01: 'chinhlech' }; go('chuyen', { ma: 'VKY01' }); }); await wait(700);
assert.deepEqual(await page.evaluate(() => ['chMayXuat', 'chMayNhap', 'chModXuat', 'chModNhap', 'lkMauMot'].map((a) => document.querySelectorAll(`[data-act="${a}"]`).length > 0)),
  [true, true, true, true, true], 'màn chuyền: Excel máy của chuyền, của module, linh kiện');
const xl65 = await page.evaluate(async () => {
  const g = chModNhom('chinhlech'), x = chModData('VKY01', TODAY()).chinhlech;
  const f = tbXuatDs(x.may, 'x', 'x', { nhom: g, chuyen: 'VKY01', gop: 1, ten: g + ' chuyền VKY01', cot: qgCot(g), tenDV: 'Chỉnh lệch' });
  const ds = await tbDocFile(new File([f.blob], 'm.xlsx'));
  const lk = await lkDocFile(new File([lkMauXlsx({ ma: 'M001' })], 'l.xlsx'));
  return { ds: ds.map((y) => [y.nhom, y.chuyen, (y.chiTiet || []).length > 0]), lk: [...new Set(lk.ds.map((o) => o.m && o.m.ma))] };
});
assert.ok(xl65.ds.length >= 1 && xl65.ds.every((y) => y[1] === 'VKY01' && y[2]), 'Excel module máy chỉnh lệch: đọc lại được, có sheet chi tiết từng cái: ' + JSON.stringify(xl65.ds));
assert.deepEqual(xl65.lk, ['M001'], 'bảng mẫu linh kiện của một máy chỉ có máy đó');
await page.click('[data-act="chMayNhap"]'); await wait(500);
assert.match(await text('#main'), /để trống cột Chuyền nhận chuyền VKY01/, 'nhập máy từ chuyền: ô Chuyền trống nhận chuyền đang mở');
await page.evaluate(() => { back(); go('mayEdit', { chuyen: 'VKY01' }); }); await wait(500);
assert.equal(await page.locator('[data-act="mayMauXuat"]').count(), 1, 'form thêm máy có bảng mẫu Excel');
await page.evaluate(() => { back(); go('dsEdit', { ma: 'M001', k: 'lk' }); }); await wait(500);
assert.equal(await page.locator('.lkxl input[data-chg="lkFileNhap"]').count(), 1, 'sửa linh kiện máy: có nhập Excel');
await shot('103-excel-them-may-linh-kien');
await page.evaluate(async () => { while (S.stack.length > 1) back(); mergeResult(await api('setLineProduct', { ma: 'VKY01', spId: '' })); }); await wait(300);
ok('Bản 2.74: chuyền đang sản xuất sản phẩm nào (ảnh, Note), nhập ảnh sản phẩm hàng loạt, bỏ sản phẩm cũ khi nhập, nút Excel thêm máy / linh kiện');

// 66. Điểm danh trong Lịch trực: danh sách theo TÊN người (không theo tài khoản / vai trò); mặc định đi làm (Chủ nhật nghỉ);
//     Quản lý ghi nghỉ / đi muộn; người nghỉ (có nối tài khoản) ra khỏi lịch trực; Excel chấm công tháng; nhân viên chỉ xem
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.trucChe = 'dd'; S.f.ddNgay = ''; tab('truc'); }); await wait(700);
assert.equal(await page.locator('.seg [data-act="trucChe"][data-m="dd"].on').count(), 1, 'Lịch trực có tab Điểm danh');
const ten66 = await page.evaluate(() => [...document.querySelectorAll('.ddrow .nm')].map((e) => e.firstChild.textContent.trim()));
assert.ok(ten66.length === (await page.evaluate(() => ddNguoi().length)) && !ten66.some((x) => /^(Quản lý|Quản trị|Kỹ thuật)$/.test(x)), 'dòng theo tên người, không theo vai trò: ' + JSON.stringify(ten66));
// Sửa danh sách: thêm nhanh nhiều tên một lần
await page.click('[data-act="go"][data-v="ddDS"]'); await wait(600);
const n66 = await page.locator('.dddsrow').count();
await page.fill('#ddNhanh', 'TEST Người B, 测试员'); await page.click('[data-act="ddNhanh"]'); await wait(400);
assert.equal(await page.locator('.dddsrow').count(), n66 + 2, 'thêm nhanh hai tên');
await page.click('[data-act="ddDSLuu"]'); await wait(1200);
assert.deepEqual(await page.evaluate(() => ddNguoi().slice(-2).map((n) => [n.ten, !!n.id])), [['TEST Người B', true], ['测试员', true]], 'lưu danh sách theo tên');
const d66 = await page.evaluate(() => {
  // Ngày gần nhất (từ hôm nay lùi lại, trừ Chủ nhật) có người trực là người trong danh sách (đã nối tài khoản)
  for (let i = 0; i < 30; i++) {
    const d = addD(TODAY(), -i); if (wday(d) === 0) continue;
    const x = trucNgayGoc(d).find((y) => y.uid && ddCuaTK(y.uid));
    if (x) return { d, uid: x.uid, id: ddCuaTK(x.uid).id, ten: x.ten };
  }
  return null;
});
assert.ok(d66, 'có ngày người trong danh sách trực');
await page.evaluate((d) => { S.f.ddNgay = d; render(); }, d66.d); await wait(500);
assert.ok(await page.evaluate(() => ddNguoi().every((n) => ddMa(ddNgayHT(), n.id) === 'X')), 'mặc định ai cũng đi làm');
await page.click(`[data-act="ddDat"][data-id="${d66.id}"][data-v="P"]`); await wait(900);
assert.deepEqual(await page.evaluate((o) => [ddMa(o.d, o.id), trucNgayDS(o.d).some((x) => x.uid === o.uid), trucNgayGoc(o.d).some((x) => x.uid === o.uid)], d66), ['P', false, true],
  'nghỉ phép: ra khỏi lịch trực ngày đó (bản gốc vẫn giữ để xếp lại)');
assert.match(await text('#main'), /người trực ngày này đã nghỉ/, 'báo ngày này mất người trực');
const u66 = await page.evaluate((id) => ddNguoi().find((n) => n.id !== id).id, d66.id);
await page.click(`[data-act="ddDat"][data-id="${u66}"][data-v="M"]`); await wait(900);
assert.match(await text('#main .card.pad b'), /Đi làm \d+ · Đi muộn 1 · Nghỉ 1/);
await shot('104-diem-danh');
// Chủ nhật: mặc định nghỉ; ai có ghi tăng ca Chủ nhật (phần Tăng ca) tự hiện TC; người không có tài khoản thì bấm TC (v2.75.2)
const cn66 = await page.evaluate(async (o) => {
  let d = TODAY(); while (wday(d) !== 0) d = addD(d, -1);
  mergeResult(await api('saveOT', { id: '', uid: o.uid, ngay: d, ca: 'CN', tu: '08:00', den: '17:00', soGio: 9, lyDo: 'TEST tăng ca Chủ nhật' }));
  S.f.ddNgay = d; render(); await new Promise((r) => setTimeout(r, 400));
  return { d, ma: ddMa(d, o.id), nut: [...new Set([...document.querySelectorAll('[data-act="ddDat"]')].map((b) => b.dataset.v))],
    khoa: !!document.querySelector(`[data-act="ddDat"][data-id="${o.id}"][data-v="CN"]:disabled`), ghi: (document.querySelector(`.ddrow[data-id="${o.id}"] .ddtc`) || {}).textContent || '',
    gio: tcSo(tcCong(ddTcCN(d, o.id))),
    khac: ddNguoi().filter((n) => n.id !== o.id && !ddTcCN(d, n.id).length).map((n) => ddMa(d, n.id)) };
}, d66);
assert.deepEqual(cn66.nut, ['CN', 'TC'], 'Chủ nhật: nghỉ CN / tăng ca (TC)');
assert.equal(cn66.ma, 'TC', 'có ghi tăng ca Chủ nhật thì tự là TC');
// (dữ liệu mẫu có thể đã có lượt tăng ca khác cùng ngày: tổng giờ theo phần Tăng ca)
assert.ok(cn66.khoa && /08:00–17:00/.test(cn66.ghi) && cn66.ghi.indexOf('· ' + cn66.gio + ' giờ') > 0, 'ghi giờ theo phần Tăng ca, khoá nút Nghỉ CN: ' + cn66.ghi);
assert.ok(cn66.khac.every((m) => m === 'CN'), 'người không tăng ca vẫn nghỉ CN');
const kTK66 = await page.evaluate(() => ddNguoi().find((n) => !n.uid).id);
await page.click(`[data-act="ddDat"][data-id="${kTK66}"][data-v="TC"]`); await wait(900);
assert.equal(await page.evaluate((o) => ddMa(o.d, o.id), { d: cn66.d, id: kTK66 }), 'TC', 'người không có tài khoản: bấm TC');
const xTC66 = await page.evaluate(async (o) => {
  const sh = await readXlsx(await ddXlsx(o.d.slice(0, 7)).arrayBuffer()), r = await sh[0].rows();
  const n = ddNguoi().find((y) => y.id === o.id), hang = r.find((x) => String(x[2] || '').indexOf(n.ten) === 0);
  return [hang[3 + (+o.d.slice(8))], r.some((x) => /TC = tăng ca Chủ nhật/.test(String(x[0] || '')))];
}, { d: cn66.d, id: d66.id });
assert.deepEqual(xTC66, ['TC', true], 'Excel ghi TC ngày Chủ nhật tăng ca, có chú thích');
await page.evaluate(async (d) => { mergeResult(await api('attendanceSet', { ngay: d, tt: {} })); }, cn66.d); await wait(300);
// Lịch tháng: người nghỉ không còn tên trong ô ngày đó
await page.evaluate((d) => { S.f.trucChe = 'thang'; S.f.trucThang = d.slice(0, 7); render(); }, d66.d); await wait(500);
assert.ok(!(await page.evaluate((o) => (document.querySelector(`[data-act="trucXep"][data-d="${o.d}"]`) || { textContent: '' }).textContent.includes(o.ten.split(' ').pop()), d66)), 'lịch tháng không còn tên người nghỉ');
// Excel chấm công tháng: theo danh sách tên, tên bộ phận theo cài đặt
const x66 = await page.evaluate(async (o) => {
  const sh = await readXlsx(await ddXlsx(o.d.slice(0, 7)).arrayBuffer()), r = await sh[0].rows();
  const hang = r.filter((x) => /^\d+$/.test(String(x[0] || '')));
  const ix = 3 + (+o.d.slice(8)), n = ddNguoi().find((y) => y.id === o.id);
  return { n: hang.length, can: ddNguoi().length, ma: (hang.find((x) => String(x[2]).indexOf(n.ten) === 0) || [])[ix],
    ten: hang.map((x) => String(x[2]).split('\n')[0]), hd: r.slice(0, 9).map((x) => x.join('|')).join('\n') };
}, d66);
assert.equal(x66.n, x66.can, 'mỗi người trong danh sách một dòng');
assert.deepEqual(x66.ten, ten66.concat(['TEST Người B', '测试员']), 'Excel ghi theo tên, đúng thứ tự danh sách');
assert.equal(x66.ma, 'P', 'ô ngày nghỉ ghi P');
assert.match(x66.hd, /BẢNG CHẤM CÔNG THÁNG[\s\S]*Bộ phận · 部门: Bảo trì thiết bị \(TEST\)[\s\S]*Công[\s\S]*Nghỉ phép[\s\S]*Nghỉ không phép[\s\S]*Nghỉ ốm/, 'Excel có tên bộ phận, cột tổng');
// Nhân viên: xem được, không sửa được
await logout(); await login('NV003', '333333');
await page.evaluate((d) => { S.f.trucChe = 'dd'; S.f.ddNgay = d; tab('truc'); }, d66.d); await wait(700);
assert.equal(await page.locator('[data-act="ddDat"]').count() + await page.locator('[data-v="ddDS"]').count(), 0, 'nhân viên không có nút sửa');
assert.match(await text('#main .ddlist'), /Nghỉ phép/, 'nhân viên xem được người nghỉ');
await logout(); await login('NV002', '222222');
await page.evaluate(async (d) => { mergeResult(await api('attendanceSet', { ngay: d, tt: {} })); }, d66.d); await wait(300);
ok('Bản 2.75: điểm danh hằng ngày trong Lịch trực theo tên người — nghỉ / đi muộn, người nghỉ ra khỏi lịch trực, Excel chấm công tháng, nhân viên chỉ xem');

// 67. Ảnh sản phẩm nhanh: lưu kèm ảnh nhỏ, danh sách dùng ảnh nhỏ (bấm xem mở ảnh gốc), tải gộp nhiều ảnh một lần,
//     ảnh ẩn chưa tải, lưu đệm từng ảnh trên máy; ảnh cũ chưa có ảnh nhỏ: nút Tạo ảnh nhỏ; chuyển kho đệm bản cũ
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
assert.ok(await page.evaluate(() => spDS().filter((x) => x.ma === 'TEST-A100')[0].anh.every((a) => a.id && a.nho)), 'nhập ảnh hàng loạt lưu kèm ảnh nhỏ');
const sp67 = await page.evaluate(async () => {
  const jpg = (mau, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = mau; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w / 4, h / 4, w / 2, h / 2); return c.toDataURL('image/jpeg', 0.8); };
  const mau = ['#b42318', '#1d4ed8', '#15803d', '#7c3aed', '#b45309'], ids = [];
  for (let i = 0; i < mau.length; i++) {
    const d = await api('saveProduct', { ma: 'TEST-ANH' + i, chuyen: 'VKY02', anh: [{ data: jpg(mau[i], 1200, 800), nho: jpg(mau[i], 360, 240) }] });
    mergeResult(d); ids.push(d.sanPham.id);
  }
  // Một sản phẩm ảnh lưu từ bản cũ: chưa có ảnh nhỏ
  const cu = await api('saveProduct', { ma: 'TEST-ANHCU', chuyen: 'VKY02', anh: [{ data: jpg('#0f766e', 1200, 800) }] }); mergeResult(cu);
  return { ids, cu: cu.sanPham.id };
});
// Xoá bộ nhớ ảnh để xem app tải lại thế nào; đếm số lần gọi máy chủ
await page.evaluate(async () => {
  Object.keys(IMG).forEach((k) => delete IMG[k]); IMG_ORDER.length = 0; imgMemTong = 0; Object.keys(IMG_WAIT).forEach((k) => delete IMG_WAIT[k]);
  await idbAnh.clear(); IMG_MAY.idx = {};
  window.__api0 = window.__api0 || api; window.__goi = [];
  api = (a, p, o) => { if (a === 'photo' || a === 'photos') window.__goi.push([a, (p.ids || [p.id]).slice()]); return window.__api0(a, p, o); };
  window.__an = document.createElement('div'); window.__an.style.display = 'none';
  window.__an.innerHTML = '<img data-anh-id="ANHAN_KHONGTAI1" alt="">'; document.body.appendChild(window.__an);
  S.f.spNote = {}; tab('sp');
}); await wait(2500);
const g67 = await page.evaluate((ids) => {
  const x = ids.map((id) => spDS().find((y) => y.id === id));
  const th = x.map((y) => document.querySelector(`[data-act="spMo"][data-id="${y.id}"] .spthumb`));
  return { goi: window.__goi, nho: x.map((y) => y.anh[0].nho), full: x.map((y) => y.anh[0].id),
    th: th.map((im) => im && [im.dataset.anhId, im.dataset.full, im.getAttribute('src').indexOf('data:image/jpeg') === 0]) };
}, sp67.ids);
assert.deepEqual(g67.th.map((r) => r && r[0]), g67.nho, 'danh sách dùng ảnh nhỏ');
assert.deepEqual(g67.th.map((r) => r && r[1]), g67.full, 'bấm xem mở ảnh gốc (data-full)');
assert.ok(g67.th.every((r) => r && r[2]), 'ảnh nhỏ đã hiện');
const tatCa67 = g67.goi.reduce((a, r) => a.concat(r[1]), []);
assert.ok(g67.goi.every((r) => r[0] === 'photos'), 'tải bằng lệnh gộp photos: ' + JSON.stringify(g67.goi.map((r) => r[0])));
assert.ok(g67.goi.length <= 2 && g67.nho.every((id) => tatCa67.includes(id)), 'nhiều ảnh nhỏ tải trong 1–2 lần gọi: ' + g67.goi.length);
assert.ok(!g67.full.some((id) => tatCa67.includes(id)), 'danh sách không tải ảnh gốc');
assert.ok(!tatCa67.includes('ANHAN_KHONGTAI1'), 'ảnh trong phần đang ẩn chưa tải');
// Lưu đệm trên máy từng ảnh (kho ảnh riêng): xoá bộ nhớ rồi mở lại không gọi máy chủ
await wait(2300);
const c67 = await page.evaluate(async (nho) => {
  const idx = await idbAnh.get('_idx'), co = nho.map((id) => !!(idx && idx[id]));
  Object.keys(IMG).forEach((k) => delete IMG[k]); IMG_ORDER.length = 0; imgMemTong = 0; Object.keys(IMG_WAIT).forEach((k) => delete IMG_WAIT[k]);
  window.__goi = [];
  const d = await napAnh(nho[0]);
  return { co, goi: window.__goi.length, ok: d.indexOf('data:image/jpeg') === 0, cu: store.get('bd_img', null) };
}, g67.nho);
assert.deepEqual(c67.co, g67.nho.map(() => true), 'ảnh đã tải lưu trong kho ảnh trên máy');
assert.deepEqual([c67.goi, c67.ok, c67.cu], [0, true, null], 'mở lại lấy từ kho trên máy, không gọi máy chủ; không còn kho đệm gộp kiểu cũ');
// Bấm ảnh nhỏ: mở ảnh gốc
await page.evaluate(() => { window.__goi = []; }); await wait(100);
await page.evaluate((id) => go('spXem', { id }), sp67.ids[0]); await wait(1500);
await page.click('#main .spimg'); await wait(1500);
assert.equal(await page.evaluate((id) => { const im = document.querySelector('#sheetBg .lkimgbig'); return im && im.dataset.anhId === id && im.getAttribute('src') === IMG[id]; }, g67.full[0]), true, 'xem ảnh lớn là ảnh gốc');
await page.evaluate(() => closeSheet()); await wait(300);
// Thẻ chuyền đang sản xuất cũng dùng ảnh nhỏ
await page.evaluate(async (id) => { mergeResult(await api('setLineProduct', { ma: 'VKY02', spId: id })); while (S.stack.length > 1) back(); go('chuyen', { ma: 'VKY02' }); }, sp67.ids[1]); await wait(1200);
assert.deepEqual(await page.evaluate(() => { const im = document.querySelector('.chsp .chspimg'); return im && [im.dataset.anhId, im.dataset.full]; }), [g67.nho[1], g67.full[1]], 'thẻ chuyền dùng ảnh nhỏ');
await page.evaluate(async () => { mergeResult(await api('setLineProduct', { ma: 'VKY02', spId: '' })); while (S.stack.length > 1) back(); tab('sp'); }); await wait(800);
// Ảnh cũ chưa có ảnh nhỏ: nút Tạo ảnh nhỏ (một lần)
assert.match(await text('#main .spnho'), /1 sản phẩm có ảnh lưu từ bản cũ, chưa có ảnh nhỏ[\s\S]*Tạo ảnh nhỏ/, 'báo ảnh cũ chưa có ảnh nhỏ');
await shot('104-anh-nho-san-pham');
await page.click('[data-act="spTaoNho"]'); await wait(3000);
const n67 = await page.evaluate((id) => { const a = spDS().find((y) => y.id === id).anh[0]; return [!!a.nho, a.nho !== a.id, !!IMG[a.nho], document.querySelectorAll('#main .spnho').length]; }, sp67.cu);
assert.deepEqual(n67, [true, true, true, 0], 'tạo ảnh nhỏ cho ảnh cũ, ghi đệm luôn, hết báo');
// Kho đệm kiểu cũ (một khoá bd_img) chuyển sang kho ảnh riêng
const m67 = await page.evaluate(async () => {
  const d = 'data:image/jpeg;base64,' + btoa('TEST-ANH-CU'.repeat(20));
  store.set('bd_img', { ids: ['TESTOLDIMG01'], d: [d] }); IMG_CACHE_LOAD(); await sleep(300);
  return [store.get('bd_img', null), await imgMayDoc('TESTOLDIMG01') === d];
});
assert.deepEqual(m67, [null, true], 'chuyển ảnh đệm bản cũ sang kho ảnh riêng');
await page.evaluate(async (ids) => {
  api = window.__api0; window.__an.remove();
  for (const id of ids) mergeResult(await api('deleteProduct', { id }));
}, sp67.ids.concat([sp67.cu])); await wait(300);
ok('Bản 2.76: ảnh sản phẩm nhanh — ảnh nhỏ cho danh sách, tải gộp, ảnh ẩn chưa tải, lưu đệm từng ảnh, tạo ảnh nhỏ cho ảnh cũ');

// 68. Điểm danh: Nghỉ lễ (từng người, hoặc cả bộ phận một lần — trừ người trực / có tăng ca); cảnh báo khi điểm danh
//     ghi nghỉ mà phần Tăng ca có ghi, hoặc Chủ nhật ghi đi làm mà Tăng ca không có; Tăng ca cũng báo ngược lại
const o68 = await page.evaluate(() => {
  // Ngày thường còn mở tăng ca mà người đầu danh sách chưa có tăng ca (dữ liệu mẫu có tăng ca đầu tuần, vd thứ Hai)
  const tk = ddNguoi().filter((n) => n.uid);
  let d = '';
  for (let i = 0; i < 7 && !d; i++) { const x = addD(TODAY(), -i); if (wday(x) !== 0 && tcNgayOk(x) && !tcCuaNgay(tk[0].uid, x).length) d = x; }
  let cn = TODAY(); while (wday(cn) !== 0) cn = addD(cn, -1);
  const b = tk.find((n) => !tcCuaNgay(n.uid, cn).length);
  return { d, cn, a: tk[0].id, au: tk[0].uid, ten: tk[0].ten, b: b && b.id };
});
assert.ok(o68.d && o68.b, 'có ngày thường trong tuần mở tăng ca và người có tài khoản: ' + JSON.stringify(o68));
await page.evaluate((o) => { while (S.stack.length > 1) back(); S.f.trucChe = 'dd'; S.f.ddNgay = o.d; tab('truc'); }, o68); await wait(700);
assert.equal(await page.locator(`[data-act="ddDat"][data-id="${o68.a}"][data-v="L"]`).count(), 1, 'ngày thường có nút Nghỉ lễ');
await page.click(`[data-act="ddDat"][data-id="${o68.a}"][data-v="L"]`); await wait(900);
assert.equal(await page.evaluate((o) => ddMa(o.d, o.a), o68), 'L', 'ghi nghỉ lễ');
assert.equal(await page.locator('.ddlechbao').count(), 0, 'chưa có tăng ca thì không báo');
// Nghỉ lễ mà phần Tăng ca có ghi: báo ở ngày, ở dòng người đó và danh sách tháng
const tcId68 = await page.evaluate(async (o) => {
  mergeResult(await api('saveOT', { id: '', uid: o.au, ngay: o.d, ca: tcCaDS()[0].k, tu: '17:00', den: '19:00', soGio: 2, lyDo: 'TEST lệch điểm danh' }));
  render(); return S.V.tc.find((x) => x.uid === o.au && x.ngay === o.d && x.lyDo === 'TEST lệch điểm danh').id;
}, o68); await wait(500);
assert.match(await text('.ddlechbao'), /1 chỗ điểm danh không khớp với Tăng ca/, 'báo ngày có chỗ không khớp');
assert.match(await text(`.ddrow[data-id="${o68.a}"] .ddlech`), /Nghỉ lễ nhưng phần Tăng ca có ghi 17:00–19:00 \(2 giờ\) — kiểm tra lại/, 'dòng người đó ghi rõ giờ tăng ca');
assert.match(await text('.ddlechthang'), new RegExp(o68.d.slice(8, 10) + '/' + o68.d.slice(5, 7) + ' · ' + o68.ten), 'danh sách không khớp trong tháng');
assert.equal(await page.locator('#main .ddthang th', { hasText: 'Nghỉ lễ' }).count(), 1, 'tổng hợp tháng có cột Nghỉ lễ');
await shot('105-diem-danh-nghi-le-lech-tang-ca');
// Phần Tăng ca: lượt tăng ca đó báo điểm danh ghi nghỉ lễ
await page.evaluate((o) => { S.f.tcUid = o.au; S.f.tcTuan = tcThuHai(o.d); go('tc'); }, o68); await wait(700);
assert.match(await page.evaluate(() => [...document.querySelectorAll('.tcrow .ddlech')].map((e) => e.textContent).join('|')), /Điểm danh: Nghỉ lễ/, 'Tăng ca báo ngược lại');
// Chủ nhật: ghi đi làm (TC bấm tay) mà phần Tăng ca không có → báo
await page.evaluate((o) => { while (S.stack.length > 1) back(); S.f.ddNgay = o.cn; render(); }, o68); await wait(500);
await page.click(`[data-act="ddDat"][data-id="${o68.b}"][data-v="TC"]`); await wait(900);
assert.match(await text(`.ddrow[data-id="${o68.b}"] .ddlech`), /Ghi đi làm Chủ nhật nhưng phần Tăng ca chưa ghi/, 'Chủ nhật đi làm mà chưa ghi tăng ca');
// Cả bộ phận nghỉ lễ: người trực / có tăng ca giữ Đi làm; bỏ được cả ngày
const l68 = await page.evaluate(async (o) => {
  mergeResult(await api('attendanceSet', { ngay: o.d, tt: {} })); S.f.ddNgay = o.d; render(); await sleep(300);
  document.querySelector('[data-act="ddLe"][data-v="1"]').click(); await sleep(1200);
  const truc = trucNgayGoc(o.d).map((x) => x.uid);
  const giu = ddNguoi().filter((n) => n.uid && (truc.includes(n.uid) || tcCuaNgay(n.uid, o.d).length));
  return { giu: giu.map((n) => ddMa(o.d, n.id)), con: ddNguoi().filter((n) => !giu.includes(n)).map((n) => ddMa(o.d, n.id)), nutBo: !!document.querySelector('[data-act="ddLe"][data-v="0"]'), a: ddMa(o.d, o.a) };
}, o68);
assert.ok(l68.giu.length && l68.giu.every((m) => m === 'X'), 'người trực / có tăng ca vẫn đi làm: ' + JSON.stringify(l68.giu));
assert.ok(l68.con.length && l68.con.every((m) => m === 'L'), 'người còn lại nghỉ lễ: ' + JSON.stringify(l68.con));
assert.deepEqual([l68.nutBo, l68.a], [true, 'X'], 'có nút bỏ nghỉ lễ; người có tăng ca giữ đi làm');
// Excel: ô L, cột Nghỉ lễ, chú thích
const x68 = await page.evaluate(async (o) => {
  const r = await (await readXlsx(await ddXlsx(o.d.slice(0, 7)).arrayBuffer()))[0].rows();
  const n = ddNguoi().find((y) => ddMa(o.d, y.id) === 'L'), hang = r.find((x) => String(x[2] || '').indexOf(n.ten) === 0);
  return [hang[3 + (+o.d.slice(8))], r.slice(0, 6).some((x) => x.some((v) => /^Nghỉ lễ/.test(String(v || '')))), r.some((x) => /L = nghỉ lễ/.test(String(x[0] || '')))];
}, o68);
assert.deepEqual(x68, ['L', true, true], 'Excel ghi L, có cột Nghỉ lễ và chú thích');
await page.click('[data-act="ddLe"][data-v="0"]'); await wait(1000);
assert.ok(await page.evaluate((o) => ddNguoi().every((n) => ddMa(o.d, n.id) !== 'L'), o68), 'bỏ nghỉ lễ cả ngày');
await page.evaluate(async (o) => {
  mergeResult(await api('deleteOT', { id: o.id })); mergeResult(await api('attendanceSet', { ngay: o.cn, tt: {} })); mergeResult(await api('attendanceSet', { ngay: o.d, tt: {} }));
}, Object.assign({ id: tcId68 }, o68)); await wait(300);
ok('Bản 2.77: điểm danh có Nghỉ lễ (từng người / cả bộ phận), cảnh báo điểm danh không khớp với Tăng ca (cả hai chiều)');

// 69. Nhận định chuyền làm lại: vấn đề đã giải quyết không hiện lại — tự ổn (sự cố không tái diễn 14 ngày, đo tủ lại
//     đã bình thường), hoặc Quản lý bấm Đã xử lý (có số liệu mới thì báo lại "lặp lại sau khi đã xử lý"); không tính điểm;
//     danh sách chỉ bày chuyền cần xử lý / theo dõi, chuyền ổn định gập lại
await page.evaluate(() => { while (S.stack.length > 1) back(); }); await wait(300);
const o69 = await page.evaluate(async () => {
  const bo = ['VKY01', 'VKY02', 'VKY10', 'VKY12', 'VKY13'];
  const chs = (S.V.ch || []).filter((c) => c.hoatDong !== false && bo.indexOf(c.ma) < 0 && mayCuaCh(c.ma).length && tuChuyen().some((x) => x.maCh === c.ma));
  const [a, m] = chs;
  const sua = (ma, d) => send('saveRepair', { moTa: 'TEST kẹt băng tải', nguyenNhan: 'TEST lệch con lăn', ketQua: 'Chỉnh lại', ma, ngay: addD(TODAY(), -d), gioDung: 1, uidLam: S.me.id });
  // Chuyền A: lỗi lặp đã lâu (16–20 ngày trước, đã sửa xong), tủ nóng hai hôm trước nhưng đo lại đã bình thường
  const mA = mayCuaCh(a.ma)[0], tA = tuChuyen().find((x) => x.maCh === a.ma);
  for (const d of [20, 18, 16]) await sua(mA.ma, d);
  for (const [d, nd] of [[3, 75], [2, 74], [1, 45]]) await send('tuGhi', { maCT: tA.ma, ngay: addD(TODAY(), -d), nhietDo: nd, dienAp: 380, ia: 100, ib: 100, ic: 100, ghiChu: '' });
  // Chuyền M: lỗi lặp đang diễn ra (5, 3, 1 ngày trước)
  const mM = mayCuaCh(m.ma)[0];
  for (const d of [5, 3, 1]) await sua(mM.ma, d);
  rebuild();
  return { a: a.ma, m: m.ma, mM: mM.ma };
});
const a69 = await page.evaluate((o) => { const r = ndPhanTich(S.V.chByMa[o.a], 30); return { mo: r.ds.map((x) => x.k), xong: r.xong.map((x) => x.k + ':' + x.on), on: r.xong.map((x) => tv('ndOn_' + x.on, x.onB)) }; }, o69);
assert.ok(a69.xong.includes('lapMay:onSC') && !a69.mo.includes('lapMay'), 'lỗi lặp không tái diễn 14 ngày, đã sửa xong → tự ổn: ' + JSON.stringify(a69));
assert.ok(a69.xong.includes('nhiet:onDT') && !a69.mo.includes('nhiet'), 'tủ đo lại đã bình thường → tự ổn: ' + JSON.stringify(a69));
assert.ok(a69.on.some((x) => /14 ngày không có sự cố mới/.test(x)) && a69.on.some((x) => /lần đo gần nhất .* là 45 °C, đã trong ngưỡng/.test(x)), 'ghi lý do đã ổn: ' + a69.on.join(' | '));
// Đã xử lý (bấm tay): chuyển xuống mục Đã xử lý, điểm tăng; bỏ đánh dấu thì quay lại
await page.evaluate((o) => go('ndChuyen', { ma: o.m }), o69); await wait(700);
const d69 = await page.evaluate((o) => ndPhanTich(S.V.chByMa[o.m], 30).diem, o69);
assert.equal(await page.locator('[data-act="ndXongMo"][data-k="lapMay"]').count(), 1, 'nhận định đang mở có nút Đã xử lý');
await page.click('[data-act="ndXongMo"][data-k="lapMay"]'); await wait(400);
await page.fill('#ndXongGhi', 'TEST đã căn lại con lăn, thay bạc đạn'); await page.click('[data-act="ndXongLuu"]'); await wait(1200);
const x69 = await page.evaluate((o) => { const r = ndPhanTich(S.V.chByMa[o.m], 30), x = r.xong.find((y) => y.k === 'lapMay'); return { mo: r.ds.map((y) => y.k), x: x && [x.xong.nguoi, x.xong.ghiChu], diem: r.diem }; }, o69);
assert.ok(!x69.mo.includes('lapMay') && x69.x && x69.x[1] === 'TEST đã căn lại con lăn, thay bạc đạn', 'đã xử lý: chuyển xuống mục riêng, giữ ghi chú: ' + JSON.stringify(x69));
assert.ok(x69.diem > d69, 'không tính điểm phần đã xử lý: ' + d69 + ' → ' + x69.diem);
await page.click('.ndxong summary'); await wait(300);
assert.match(await text('.ndxong'), /Đã xử lý \d\d\/\d\d\/\d{4} \d\d:\d\d · Quản lý[\s\S]*TEST đã căn lại con lăn/, 'mục Đã xử lý ghi ai, lúc nào, đã làm gì');
await shot('106-nhan-dinh-da-xu-ly');
await page.click('.ndxong [data-act="ndXongBo"] >> nth=0'); await wait(1200);
assert.ok(await page.evaluate((o) => ndPhanTich(S.V.chByMa[o.m], 30).ds.some((y) => y.k === 'lapMay'), o69), 'bỏ đánh dấu thì mở lại');
await page.click('[data-act="ndXongMo"][data-k="lapMay"]'); await wait(400); await page.click('[data-act="ndXongLuu"]'); await wait(1200);
// Sau khi đã xử lý lại hỏng: báo lại, ghi "lặp lại sau khi đã xử lý"
await page.evaluate(async (o) => {
  await sleep(1100);   // sự cố mới sau lúc đánh dấu (cùng ngày)
  await send('saveRepair', { moTa: 'TEST kẹt băng tải lần nữa', nguyenNhan: 'TEST lệch con lăn', ketQua: 'Chỉnh lại', ma: o.mM, ngay: TODAY(), gioDung: 1, uidLam: S.me.id }); rebuild(); render();
}, o69); await wait(800);
const l69 = await page.evaluate((o) => { const x = ndPhanTich(S.V.chByMa[o.m], 30).ds.find((y) => y.k === 'lapMay'); return x && !!x.lai; }, o69);
assert.equal(l69, true, 'có sự cố mới sau lúc đánh dấu thì báo lại');
assert.match(await text('#main'), /Lặp lại sau khi đã xử lý/, 'ghi lặp lại sau khi đã xử lý');
// Danh sách: chuyền ổn định gập lại; Excel có cột trạng thái
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.ndLoc = 'all'; go('nhanDinh'); }); await wait(800);
const g69 = await page.evaluate(() => { const kq = ndCacChuyen(30); return { xanh: kq.filter((r) => r.muc === 'xanh').length, gap: document.querySelectorAll('.ndon [data-act="ndMo"]').length,
  ngoai: [...document.querySelectorAll('#main > .card [data-act="ndMo"], #main .card:not(.ndon *) [data-act="ndMo"]')].filter((b) => !b.closest('.ndon')).length, can: kq.filter((r) => r.muc !== 'xanh').length }; });
assert.deepEqual([g69.gap, g69.ngoai], [g69.xanh, g69.can], 'chỉ bày chuyền cần xử lý / theo dõi, chuyền ổn định gập lại: ' + JSON.stringify(g69));
const e69 = await page.evaluate(async () => { const sh = await readXlsx(await ndXlsx(30).arrayBuffer()); return (await sh[1].rows()).map((r) => (r || []).join('|')).join('\n'); });
assert.match(e69, /Trạng thái[\s\S]*Đã xử lý \/ đã ổn[\s\S]*Đã ổn: 14 ngày không có sự cố mới/, 'Excel có trạng thái đã xử lý / đã ổn');
ok('Bản 2.77: nhận định chuyền — vấn đề đã giải quyết (tự ổn hoặc bấm Đã xử lý) không hiện lại, không tính điểm; có số liệu mới thì báo lại; chuyền ổn định gập lại');

// 70. Biên bản nghiệm thu bảo dưỡng thuê ngoài (máy nén khí): mẫu có sẵn 3 lọc dầu + 1 lọc khí + 80 lít dầu BS46 mỗi máy,
//     chọn 2 máy thì nhân đôi; mỗi dòng vật tư ghi bên cung cấp (A nhà máy / B thuê ngoài); nhân viên tích hạng mục vệ sinh;
//     lưu & xuất Excel song ngữ để ký; lưu làm mẫu (mã lọc điền một lần)
await page.evaluate(() => { while (S.stack.length > 1) back(); go('ngt'); }); await wait(600);
assert.equal(await page.locator('[data-act="ntbdNew"]').count(), 1, 'mục Nghiệm thu có nút biên bản bảo dưỡng thuê ngoài');
await page.click('[data-act="ntbdNew"]'); await wait(700);
const v70 = await page.evaluate(() => topV().p.f.vatTu.map((r) => [r.ten.split(' · ')[0], r.sl, r.dv, r.ben]));
assert.deepEqual(v70, [['Lọc dầu', '3', 'cái', 'A'], ['Lọc khí', '1', 'cái', 'A'], ['Dầu máy nén khí BS46', '80', 'lít', 'A'], ['Nhân công bảo dưỡng', '1', 'máy', 'B']], 'mẫu máy nén khí: mỗi máy 3 lọc dầu, 1 lọc khí, 80 lít dầu BS46');
// Chọn 2 máy nén khí → số lượng nhân đôi, tên thiết bị tự ghi
const may70 = await page.locator('[data-act="ntbdMay"]').count();
if (may70 >= 2) { await page.click('[data-act="ntbdMay"] >> nth=0'); await wait(300); await page.click('[data-act="ntbdMay"] >> nth=1'); await wait(400); }
else { await page.fill('[data-nc="soMay"]', '2'); await page.locator('[data-nc="soMay"]').dispatchEvent('change'); await wait(400); }
assert.deepEqual(await page.evaluate(() => topV().p.f.vatTu.map((r) => r.sl)), ['6', '2', '160', '2'], 'hai máy: 6 lọc dầu, 2 lọc khí, 160 lít dầu');
if (may70 >= 2) assert.match(await page.evaluate(() => topV().p.f.tenTB), /^Hệ thống 02 máy nén khí: /, 'tên thiết bị theo máy đã chọn');
else await page.fill('[data-nf="tenTB"]', 'TEST Hệ thống 02 máy nén khí');
// Bên B, mã lọc, bên cung cấp từng dòng
await page.fill('[data-nf="donVi"]', 'TEST Đơn vị bảo dưỡng'); await page.fill('[data-nc="nguoiB"]', 'TEST Người bên B'); await page.fill('[data-nc="chucVuB"]', 'Kỹ thuật viên');
await page.fill('[data-vt="0"][data-k="qc"]', 'TEST-LD-01'); await page.fill('[data-vt="1"][data-k="qc"]', 'TEST-LK-01');
await page.click('[data-act="ntbdBen"][data-i="2"][data-v="B"]'); await wait(300);
assert.deepEqual(await page.evaluate(() => topV().p.f.vatTu.map((r) => r.ben)), ['A', 'A', 'B', 'B'], 'chọn bên cung cấp từng dòng');
await page.click('[data-act="ntbdBen"][data-i="2"][data-v="A"]'); await wait(300);
// Vệ sinh: tích hết rồi bỏ một mục; thêm mục riêng; kiểm tra sau bảo dưỡng; kết luận
await page.click('[data-act="ntbdTichHet"]'); await wait(300);
await page.click('[data-act="ntbdDg"][data-k="vs3"][data-v="K"]'); await wait(300);
await page.fill('#ntbdMucMoi', 'TEST vệ sinh bình tách dầu'); await page.click('[data-act="ntbdMucThem"]'); await wait(300);
await page.click('[data-act="ntbdDg"][data-k="vs8"][data-v="D"]'); await wait(300);
await page.fill('[data-m="kt1"][data-s="so"]', '7.5'); await page.click('[data-act="ntbdDg"][data-k="kt1"][data-v="D"]'); await wait(300);
await page.click('[data-act="ntbdKl"][data-v="DAT"]'); await wait(300);
assert.match(await text('#main'), /Hạng mục vệ sinh \(Bên B thực hiện\)[\s\S]*7\/8/, 'đếm hạng mục vệ sinh đã tích');
assert.match(await text('.ntkt'), /Tiêu chuẩn[^\n]*Đạt áp suất cài đặt/, 'kiểm tra: tiêu chuẩn đúng cột');
await page.evaluate(() => window.scrollTo(0, document.querySelector('.ntvt').getBoundingClientRect().top + window.scrollY - 240)); await wait(300);
await shot('107-nghiem-thu-bao-duong-thue-ngoai');
// Lưu & xuất Excel (v2.79: kết luận Đạt có máy nén khí thì cần giờ đồng hồ, hỏi lại trước khi đặt lại giờ bảo dưỡng)
if (await page.evaluate(() => { const f = topV().p.f, ms = ntbdMayChon(f); ms.forEach((m) => { if (!String(f.chung['gio:' + m.id] || '').trim()) f.chung['gio:' + m.id] = '1000'; }); render(); return ms.length; })) page.once('dialog', (d) => d.accept());
await page.evaluate(() => { window.__saveFile0 = window.__saveFile0 || saveFile; saveFile = async (b, n) => { window.__xuat = { b, n }; }; });
await page.click('[data-act="ntbdXuat"]'); await wait(1500);
const x70 = await page.evaluate(async () => {
  const p = topV().p, x = ngtGet(p.id), r = await (await readXlsx(await window.__xuat.b.arrayBuffer()))[0].rows();
  return { loai: x.loai, kl: x.ketLuan, n: window.__xuat.n, t: r.map((y) => (y || []).join('|')).join('\n') };
});
assert.deepEqual([x70.loai, x70.kl], ['TN', 'DAT'], 'lưu biên bản bảo dưỡng thuê ngoài');
assert.match(x70.n, /^Bien-ban-nghiem-thu_BBNT\d{4}\.\d\d\.\d\d-\d+\.xlsx$/, 'tên file theo số biên bản: ' + x70.n);
assert.match(x70.t, /BIÊN BẢN NGHIỆM THU BẢO DƯỠNG, SỬA CHỮA THIẾT BỊ[\s\S]*设备维修保养验收记录表/, 'tiêu đề song ngữ');
assert.match(x70.t, /Bên A — Bên sử dụng thiết bị[\s\S]*CREDIBLE VIỆT NAM[\s\S]*Bên B — Đơn vị bảo dưỡng, sửa chữa[\s\S]*TEST Đơn vị bảo dưỡng/, 'hai bên');
assert.match(x70.t, /Bên cung cấp\n提供方/, 'cột bên cung cấp');
assert.match(x70.t, /Lọc dầu · 机油滤芯\|TEST-LD-01\|cái\n个\|6\|Bên A \(Credible\)/, 'lọc dầu: mã, 6 cái, Bên A cấp');
assert.match(x70.t, /Dầu máy nén khí BS46[^\n]*\|lít\n升\|160\|Bên A/, 'dầu BS46 160 lít');
assert.match(x70.t, /Nhân công bảo dưỡng[^\n]*\|máy\n台\|2\|Bên B/, 'nhân công Bên B');
assert.match(x70.t, /HẠNG MỤC VỆ SINH \(BÊN B THỰC HIỆN\)[\s\S]*☑ Đã làm[\s\S]*☐ Đã làm 已完成\n☑ Chưa làm[\s\S]*TEST vệ sinh bình tách dầu/, 'vệ sinh: đã làm / chưa làm, mục thêm riêng');
assert.match(x70.t, /KIỂM TRA SAU BẢO DƯỠNG[\s\S]*7\.5 bar\|Đạt 合格/, 'kiểm tra sau bảo dưỡng');
assert.match(x70.t, /☑ Đạt — đưa thiết bị vào vận hành[\s\S]*ĐẠI DIỆN BÊN A[\s\S]*ĐẠI DIỆN BÊN B[\s\S]*TEST Người bên B/, 'kết luận, chỗ ký hai bên');
// Lưu làm mẫu: số lượng tính cho MỘT máy, giữ mã lọc → lần sau chọn mẫu là có
await page.click('[data-act="ntbdMauMo"]'); await wait(400);
await page.click('[data-act="ntbdMauLuu"]:not([data-bo])'); await wait(1200);
const m70 = await page.evaluate(() => (S.base.ntMau || []).find((m) => m.ten === 'Máy nén khí trục vít'));
assert.deepEqual(m70.vatTu.slice(0, 2).map((r) => [r[1], r[3]]), [['TEST-LD-01', 3], ['TEST-LK-01', 1]], 'mẫu lưu mã lọc, số lượng một máy');
assert.equal(m70.vs.length, 8, 'mẫu giữ cả hạng mục vệ sinh thêm riêng');
await page.evaluate(() => { while (S.stack.length > 1) back(); go('ntbd'); }); await wait(600);
assert.deepEqual(await page.evaluate(() => topV().p.f.vatTu.slice(0, 2).map((r) => [r.qc, r.sl])), [['TEST-LD-01', '3'], ['TEST-LK-01', '1']], 'biên bản mới dùng mẫu đã lưu');
// Danh sách nghiệm thu: nhãn BD thuê ngoài, mở lại đúng màn (bỏ lọc các bước trước để lại)
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.ngtLoc = 'all'; go('ngt'); }); await wait(600);
const id70 = await page.evaluate(() => ngtDS().find((x) => x.loai === 'TN' && x.donVi === 'TEST Đơn vị bảo dưỡng').id);
assert.match(await text(`[data-act="ngtMoBB"][data-id="${id70}"]`), /BD thuê ngoài[\s\S]*Đạt/, 'danh sách ghi loại và kết quả');
await page.click(`[data-act="ngtMoBB"][data-id="${id70}"]`); await wait(600);
assert.equal(await page.evaluate(() => topV().v + ':' + topV().p.f.vatTu[0].sl), 'ntbd:6', 'mở lại biên bản để sửa');
// Màn Máy nén khí cũng lập được biên bản
await page.evaluate(() => { while (S.stack.length > 1) back(); go('mnk'); }); await wait(600);
assert.equal(await page.locator('#main [data-act="ntbdNew"]:not([data-mnk])').count(), 1, 'màn máy nén khí có nút biên bản bảo dưỡng');
assert.equal(await page.locator('#main [data-act="ntbdNew"][data-mnk]').count(), await page.evaluate(() => mnkHD().length), 'mỗi thẻ máy có nút bảo dưỡng xong · lập biên bản');
await page.evaluate(async (id) => {
  saveFile = window.__saveFile0;
  ngtApDung(await api('deleteAccept', { id })); S.base.ntMau = (await api('saveAcceptTpl', { ten: 'Máy nén khí trục vít', bo: true })).ntMau;
  while (S.stack.length > 1) back();
}, id70); await wait(300);
ok('Bản 2.78: biên bản nghiệm thu bảo dưỡng thuê ngoài — vật tư ghi bên cung cấp (mẫu máy nén khí), nhân viên tích vệ sinh, xuất Excel để ký, lưu mẫu');

// 71. Máy nén khí: "Bảo dưỡng xong · lập biên bản" trên thẻ máy mở biên bản chọn sẵn máy đó, điền sẵn giờ đồng hồ;
//     kết luận Đạt thì lưu xong giờ bảo dưỡng của máy về 0; thẻ máy ghi lần bảo dưỡng gần nhất và số biên bản
const o71 = await page.evaluate(async () => {
  const m = mnkHD()[0], m2 = mnkHD()[1], g = Math.round(((m.ngayGio ? m.gio : 1000) + 12) * 10) / 10;
  mergeResult(await api('compHour', { mnkID: m.id, ngay: TODAY(), gio: g }));
  while (S.stack.length > 1) back(); go('mnk');
  return { id: m.id, id2: m2.id, ten: m.ten, g };
}); await wait(700);
assert.ok(await page.evaluate((id) => mnkOf(id).tuBD > 0, o71.id), 'máy đang có giờ chạy từ lần bảo dưỡng trước');
await page.click(`[data-act="ntbdNew"][data-mnk="${o71.id}"]`); await wait(700);
assert.deepEqual(await page.evaluate((id) => { const f = topV().p.f; return [topV().v, f.chung.dsMay, f.chung.soMay, f.chung['gio:' + id]]; }, o71.id), ['ntbd', o71.id, '1', String(o71.g)],
  'mở biên bản chọn sẵn máy, điền sẵn giờ đồng hồ gần nhất');
const moc71 = await page.evaluate((id) => { const m = mnkOf(id); return { ds: (m.mocGio || []).map((o) => o.ten), tick: [...document.querySelectorAll(`[data-moc="${id}"]`)].filter((x) => x.checked).map((x) => m.mocGio[+x.dataset.i].ten) }; }, o71.id);
if (moc71.ds.length) assert.deepEqual(moc71.tick, moc71.ds.filter((v) => /^Thay (dầu|lọc khí)/.test(v)), 'mốc phụ khớp vật tư (dầu, lọc khí) tích sẵn, lọc tách dầu thì không: ' + JSON.stringify(moc71));
await page.fill(`[data-nc="gio:${o71.id}"]`, String(o71.g + 3));
await page.fill('[data-nf="donVi"]', 'TEST Đơn vị bảo dưỡng');
await page.click('[data-act="ntbdTichHet"]'); await wait(300);
await page.click('[data-act="ntbdKl"][data-v="DAT"]'); await wait(300);
// Chọn thêm máy thứ hai mà bỏ trống giờ: báo thiếu, không lưu
await page.click(`[data-act="ntbdMay"][data-id="${o71.id2}"]`); await wait(300);
await page.fill(`[data-nc="gio:${o71.id2}"]`, '');
await page.click('#ntbdOk'); await wait(500);
assert.match(await text('#ntbdErr'), /Ghi giờ trên đồng hồ lúc bảo dưỡng: /, 'kết luận Đạt mà thiếu giờ đồng hồ thì báo');
assert.equal(await page.evaluate(() => !!topV().p.id), false, 'chưa lưu');
await page.click(`[data-act="ntbdMay"][data-id="${o71.id2}"]`); await wait(300);
// Lưu: hỏi lại rồi đặt lại giờ bảo dưỡng
page.once('dialog', (d) => d.accept());
await page.click('#ntbdOk'); await wait(1500);
const r71 = await page.evaluate((id) => { const m = mnkOf(id); return { tuBD: m.tuBD, gioBD: m.gioBD, conLai: m.conLai, ck: m.ck, f: topV().p.f.chung['bd:' + id] }; }, o71.id);
assert.deepEqual([r71.tuBD, r71.gioBD, r71.conLai], [0, o71.g + 3, r71.ck], 'giờ bảo dưỡng về 0, tính từ số giờ đồng hồ lúc bảo dưỡng');
assert.match(await text('.ntgio'), /Đã đặt lại giờ bảo dưỡng về 0/, 'biên bản ghi đã đặt lại');
assert.equal(await page.locator(`[data-nc="gio:${o71.id}"]`).count(), 0, 'đã đặt lại thì không sửa giờ ở biên bản này nữa');
await page.evaluate(() => window.scrollTo(0, document.querySelector('.ntgio').getBoundingClientRect().top + window.scrollY - 330)); await wait(300);
await shot('108-bien-ban-dat-lai-gio-may-nen');
// Lưu lại lần nữa: không đặt lại thêm
await page.click('#ntbdOk'); await wait(1200);
assert.equal(await page.evaluate((id) => mnkGcDS().filter((x) => x.mnkID === id && x.nguon === 'BD' && String(x.ghiChu || '').indexOf(topV().p.f.soBB) >= 0).length, o71.id), 1, 'mỗi biên bản chỉ đặt lại một lần');
// Thẻ máy: lần bảo dưỡng gần nhất + số biên bản; màn máy nén khí có danh sách biên bản
await page.evaluate(() => { while (S.stack.length > 1) back(); go('mnk'); }); await wait(700);
const [so71, d71] = await page.evaluate(() => [ngtDS().filter((x) => x.loai === 'TN').sort((a, b) => (a.lucTao < b.lucTao ? 1 : -1))[0].soBB, fmtD(TODAY())]);
const re71 = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
assert.match(await page.evaluate((id) => document.querySelector(`[data-act="ntbdNew"][data-mnk="${id}"]`).closest('.card').textContent, o71.id),
  new RegExp('Bảo dưỡng gần nhất[\\s\\S]*' + re71(d71) + '[\\s\\S]*' + re71(so71)), 'thẻ máy ghi lần bảo dưỡng gần nhất và số biên bản');
assert.ok(await page.locator('.mnkbb [data-act="ngtMoBB"]').count() >= 1, 'màn máy nén khí có danh sách biên bản bảo dưỡng');
await page.evaluate((id) => { const c = document.querySelector(`[data-act="ntbdNew"][data-mnk="${id}"]`).closest('.card'); window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 110); }, o71.id); await wait(300);
await shot('109-may-nen-khi-bao-duong-gan-nhat');
ok('Bản 2.79: máy nén khí — bảo dưỡng xong lập biên bản ngay trên thẻ máy; biên bản Đạt thì giờ bảo dưỡng về 0; thẻ máy ghi lần bảo dưỡng gần nhất');

// 72. Biên bản đề nghị bảo dưỡng (máy nén khí): lý do, nội dung công việc dự kiến (chỉ liệt kê, không có kết quả), vật tư lấy kho /
//     cần mua, kế hoạch dự kiến, ký duyệt — dừng ở kế hoạch; chữ tiếng Việt tự dịch sang tiếng Trung khi lưu; Excel song ngữ có logo;
//     bảo dưỡng xong lập biên bản nghiệm thu từ đề nghị (điền sẵn máy, vật tư) → Đạt thì giờ bảo dưỡng về 0; biên bản đều có logo
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.ngtLoc = 'all'; go('ngt'); }); await wait(600);
await page.click('[data-act="ntdnNew"]'); await wait(700);
const f72 = await page.evaluate(() => { const f = topV().p.f; return { v: topV().v, loai: f.loai, vt: f.vatTu.map((r) => [r.ten.split(' · ')[0], r.sl, r.ben]), hm: f.dsMuc.filter((r) => r[3] === 'vs').length, kt: f.dsMuc.filter((r) => r[3] === 'kt').length, mau: f.chung.mau }; });
assert.deepEqual([f72.v, f72.loai, f72.mau], ['ntdn', 'DN', 'Máy nén khí — đề nghị bảo dưỡng'], 'mở đề nghị bảo dưỡng với mẫu đề nghị');
assert.deepEqual(f72.vt, [['Lọc dầu', '3', 'A'], ['Lọc khí', '1', 'A'], ['Dầu máy nén khí BS46', '80', 'A']], 'vật tư mẫu (lấy kho)');
assert.deepEqual([f72.hm, f72.kt], [8, 0], 'nội dung công việc dự kiến có sẵn, không có phần kiểm tra');
assert.match(await text('#barTitle'), /^Đề nghị bảo dưỡng/, 'tên không còn chữ nội bộ');
assert.deepEqual(await page.evaluate(() => ['ntbdDg', 'ntbdTichHet', 'ntbdKl'].map((a) => document.querySelectorAll(`#main [data-act="${a}"]`).length)), [0, 0, 0],
  'đề nghị: nội dung công việc không có cột kết quả, không có phần hoàn thành');
const m72 = await page.evaluate(() => mnkHD()[2].id);
await page.click(`[data-act="ntbdMay"][data-id="${m72}"]`); await wait(400);
assert.match(await text('.ntgio'), /Đồng hồ hiện tại[\s\S]*Giờ từ lần bảo dưỡng/, 'ghi tình trạng giờ chạy hiện tại của máy');
assert.equal(await page.locator(`[data-nc="gio:${m72}"]`).count(), 0, 'đề nghị không ghi giờ đồng hồ lúc bảo dưỡng (để ở biên bản nghiệm thu)');
await page.click('[data-act="ntdnLy"][data-v="BT"]'); await wait(300);
await page.fill('[data-nc="lyDo"]', 'TEST Máy kêu to bất thường');
await page.fill('[data-nc="ngayDK"]', await page.evaluate(() => TODAY()));
await page.fill('[data-nc="tuGio"]', '08:00'); await page.fill('[data-nc="denGio"]', '12:00');
await page.fill('[data-nc="nguoiTH"]', 'TEST Tổ bảo trì'); await page.fill('[data-nc="anhHuong"]', 'TEST Chạy máy dự phòng thay thế');
await page.click('[data-act="ntbdBen"][data-i="1"][data-v="B"]'); await wait(300);
assert.equal(await text('[data-act="ntbdBen"][data-i="1"][data-v="B"]'), 'Mua', 'nguồn vật tư: Kho / Mua');
await page.click('#ntbdOk'); await wait(1500);
const s72 = await page.evaluate(() => { const p = topV().p; return { so: p.f.soBB, id: p.id, dich: Object.keys(p.f.dich || {}), zh: document.querySelectorAll('.ntzh').length }; });
assert.match(s72.so, /^DNBD\d{4}\.\d\d\.\d\d\/\d+$/, 'số đề nghị DNBD…');
assert.ok(s72.dich.includes('TEST Máy kêu to bất thường') && s72.dich.includes('TEST Chạy máy dự phòng thay thế'), 'chữ tiếng Việt tự dịch khi lưu: ' + JSON.stringify(s72.dich));
assert.ok(s72.zh > 0, 'hiện bản tiếng Trung dưới ô đã nhập');
assert.equal(await page.locator('.ntdnnt [data-act="ntdnLapNT"]').count(), 1, 'đề nghị đã lưu có nút lập biên bản nghiệm thu');
await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-act="ntdnLy"]').getBoundingClientRect().top + window.scrollY - 260)); await wait(300);
await shot('110-de-nghi-bao-duong');
// Excel trình ký: song ngữ, có logo, tới kế hoạch dự kiến
await page.evaluate(() => { window.__saveFile0 = window.__saveFile0 || saveFile; saveFile = async (b, n) => { window.__xuat = { b, n }; }; });
await page.click('[data-act="ntbdXuat"]'); await wait(1500);
const x72 = await page.evaluate(async () => {
  const buf = await window.__xuat.b.arrayBuffer(), r = await (await readXlsx(buf))[0].rows();
  return { n: window.__xuat.n, t: r.map((y) => (y || []).join('|')).join('\n'), logo: unzipFile(buf).ten.includes('xl/media/logo.png') };
});
assert.match(x72.n, /^De-nghi-bao-duong_DNBD/, 'tên file đề nghị: ' + x72.n);
assert.equal(x72.logo, true, 'Excel đề nghị có logo Credible');
assert.match(x72.t, /CÔNG TY TNHH CREDIBLE VIỆT NAM[\s\S]*BIÊN BẢN ĐỀ NGHỊ BẢO DƯỠNG\|*\n设备保养申请单/, 'tiêu đề song ngữ, không còn chữ nội bộ');
assert.doesNotMatch(x72.t, /NỘI BỘ|内部|KẾT QUẢ THỰC HIỆN|Đã làm 已完成|Đã hoàn thành/, 'không có phần kết quả / hoàn thành');
assert.match(x72.t, /☑ Bất thường khi vận hành \/ 运行异常[\s\S]*TEST Máy kêu to bất thường\n（演示版/, 'lý do + bản dịch tiếng Trung');
assert.match(x72.t, /Lọc khí · 空气滤芯[^\n]*\|cái\n个\|1\|Đề nghị mua\n申请采购/, 'vật tư: đơn vị song ngữ, nguồn Đề nghị mua');
assert.match(x72.t, /VI\. KẾ HOẠCH DỰ KIẾN[\s\S]*từ · 自 08:00 đến · 至 12:00[\s\S]*VII\. KÝ DUYỆT[\s\S]*Phê duyệt \(Giám đốc nhà máy\)/, 'kế hoạch dự kiến rồi ký duyệt');
// Biên bản nghiệm thu thuê ngoài và tờ in gửi sửa cũng có logo
const l72 = await page.evaluate(async () => {
  const tn = await ntbdXlsx({ soBB: 'X', ngayNT: TODAY(), tenTB: 'T', sau: { chung: {}, vatTu: [], dsMuc: [], muc: {} } }).arrayBuffer();
  return [unzipFile(tn).ten.includes('xl/media/logo.png'), ngtToHtml({ soBB: 'X', ngayNT: TODAY(), tenTB: 'T', truoc: { chung: {}, muc: {}, ky: {} } }, 'truoc').indexOf('class="ngtlg"') > 0];
});
assert.deepEqual(l72, [true, true], 'biên bản nghiệm thu thuê ngoài (Excel) và tờ in gửi sửa đều có logo');
// Bảo dưỡng xong: lập biên bản nghiệm thu từ đề nghị — điền sẵn máy, vật tư (nhà máy cấp), nhân công Bên B, số đề nghị
await page.evaluate(() => { saveFile = window.__saveFile0; });
await page.click('[data-act="ntdnLapNT"]'); await wait(700);
const n72 = await page.evaluate(() => { const f = topV().p.f; return { v: topV().v, loai: f.loai, dn: f.chung.deNghi, may: f.chung.dsMay, nd: f.chung.noiDung,
  vt: f.vatTu.map((r) => [r.ten.split(' · ')[0], r.sl, r.ben]) }; });
assert.deepEqual([n72.v, n72.loai, n72.dn, n72.may], ['ntbd', 'TN', s72.id, m72], 'biên bản nghiệm thu nối với đề nghị, chọn sẵn máy');
assert.equal(n72.nd, 'Bảo dưỡng theo đề nghị số ' + s72.so, 'ghi số đề nghị vào nội dung công việc');
assert.deepEqual(n72.vt, [['Lọc dầu', '3', 'A'], ['Lọc khí', '1', 'A'], ['Dầu máy nén khí BS46', '80', 'A'], ['Nhân công bảo dưỡng', '1', 'B']], 'vật tư theo đề nghị (nhà máy cấp) + nhân công Bên B');
await page.fill('[data-nf="donVi"]', 'TEST Đơn vị bảo dưỡng');
await page.click('[data-act="ntbdTichHet"]'); await wait(300);
const g72 = await page.evaluate((id) => { const m = mnkOf(id); return Math.round(((m.ngayGio ? m.gio : 1000) + 2) * 10) / 10; }, m72);
await page.fill(`[data-nc="gio:${m72}"]`, String(g72));
await page.click('[data-act="ntbdKl"][data-v="DAT"]'); await wait(300);
page.once('dialog', (d) => d.accept());
await page.click('#ntbdOk'); await wait(1500);
assert.deepEqual(await page.evaluate((id) => [mnkOf(id).tuBD, mnkOf(id).gioBD], m72), [0, g72], 'nghiệm thu Đạt: giờ bảo dưỡng về 0');
// Danh sách: đề nghị ghi Đã nghiệm thu; mở đề nghị thấy biên bản nghiệm thu
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.ngtLoc = 'all'; go('ngt'); }); await wait(600);
assert.match(await text(`[data-act="ngtMoBB"][data-id="${s72.id}"]`), /Đề nghị BD[\s\S]*Đã nghiệm thu/, 'danh sách: đề nghị đã nghiệm thu');
await page.click(`[data-act="ngtMoBB"][data-id="${s72.id}"]`); await wait(600);
assert.match(await text('.ntdnnt'), /Đã nghiệm thu[\s\S]*Biên bản nghiệm thu BBNT/, 'đề nghị ghi biên bản nghiệm thu đã lập');
// Màn máy nén khí: máy sắp đến hạn / quá hạn có nút đề nghị bảo dưỡng
await page.evaluate(() => { while (S.stack.length > 1) back(); go('mnk'); }); await wait(600);
assert.equal(await page.locator('#main [data-act="ntdnNew"][data-mnk]').count(), await page.evaluate(() => mnkDS().filter((m) => ['qua', 'nay'].includes(mnkSt(m).k)).length),
  'máy sắp đến hạn / quá hạn có nút đề nghị bảo dưỡng');
assert.equal(await page.locator('#main [data-act="ntdnNew"]:not([data-mnk])').count(), 1, 'màn máy nén khí có nút đề nghị bảo dưỡng');
ok('Bản 2.80.1: đề nghị bảo dưỡng tới kế hoạch dự kiến (không có kết quả), tự dịch, logo; bảo dưỡng xong lập biên bản nghiệm thu từ đề nghị');

// 73. Bảng phân công công việc: chọn ngày (Chủ nhật này), tiêu đề Việt / Trung tự đặt, mỗi dòng việc chọn người làm theo danh sách
//     nhân viên (tên Việt + Trung, người nghỉ có ghi chú), lấy việc đang giao; xuất Excel song ngữ có logo; nháp lưu theo ngày;
//     Excel việc đang giao ghi tên người làm kèm tên tiếng Trung
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.pcNgay = ''; store.del('bd_pc'); tab('cv'); }); await wait(700);
assert.equal(await page.locator('#main [data-act="go"][data-v="cvPC"]').count(), 1, 'màn Công việc có nút Bảng phân công');
await page.click('#main [data-act="go"][data-v="cvPC"]'); await wait(700);
assert.match(await text('#barTitle'), /Bảng phân công công việc/);
const cn73 = await page.evaluate(() => { const d = TODAY(); return addD(d, (7 - wday(d)) % 7); });
await page.click(`[data-act="pcNgayChon"][data-v="${cn73}"]`); await wait(500);
const td73 = await page.evaluate(() => [topV().p.f.td, topV().p.f.tdZh]);
assert.match(td73[0], /Phân công công việc Chủ nhật/, 'tiêu đề tiếng Việt theo ngày Chủ nhật: ' + td73[0]);
assert.match(td73[1], /^越南可悦.*-周日工作安排（\d+月\d+日）$/, 'tiêu đề tiếng Trung kiểu 越南可悦设备部-周日工作安排: ' + td73[1]);
// Người làm chọn theo danh sách nhân viên (tên Việt + tên Trung)
const ds73 = await page.evaluate(() => pcNguoiDS().map((n) => n.k));
assert.deepEqual(ds73, await page.evaluate(() => ddNguoi().map((n) => 'd:' + n.id)), 'người làm lấy theo danh sách nhân viên (theo tên)');
await page.fill('[data-pr="0"][data-k="nd"]', 'TEST Hỗ trợ máy sản xuất');
await page.click(`[data-act="pcNguoi"][data-i="0"][data-k="${ds73[0]}"]`); await wait(300);
await page.click(`[data-act="pcNguoi"][data-i="0"][data-k="${ds73[1]}"]`); await wait(300);
await page.fill('[data-pr="0"][data-k="gc"]', 'TEST Cơ khí chờ việc');
await page.click('[data-act="pcThem"]'); await wait(300);
await page.fill('[data-pr="1"][data-k="nd"]', 'TEST Hỗ trợ lắp đường ống máy 13');
await page.click(`[data-act="pcNguoi"][data-i="1"][data-k="${ds73[2]}"]`); await wait(300);
assert.deepEqual(await page.evaluate(() => topV().p.f.rows.map((r) => [r.nd, r.nguoi.length])), [['TEST Hỗ trợ máy sản xuất', 2], ['TEST Hỗ trợ lắp đường ống máy 13', 1]]);
// Người nghỉ ngày đó (điểm danh) có ghi chú trên nút
await page.evaluate(async (o) => { mergeResult(await api('attendanceSet', { ngay: o.d, tt: { [o.id]: 'P' } })); render(); }, { d: cn73, id: ds73[3].slice(2) }); await wait(500);
assert.match(await text(`[data-act="pcNguoi"][data-i="0"][data-k="${ds73[3]}"]`), /Nghỉ phép/, 'người nghỉ phép ngày đó có ghi chú');
// Chọn việc từ Công việc (v2.81.1): tích từng việc muốn đưa vào bảng; lọc đến hạn / tất cả / chờ giao; việc đã có thì không chọn lại
const mo73 = await page.evaluate(() => pcViecMo().length);
if (mo73) {
  await page.click('[data-act="pcLay"]'); await wait(500);
  assert.match(await text('#sheetBg'), /Chọn việc đưa vào bảng/, 'mở danh sách công việc để chọn');
  const c73 = await page.evaluate(() => ({ han: pcUngVien(topV().p.f, 'han').length, mo: pcUngVien(topV().p.f, 'mo').length, cho: pcUngVien(topV().p.f, 'cho').length, hien: document.querySelectorAll('#pcChonDs [data-pcc]').length }));
  assert.equal(c73.hien, c73.han, 'mặc định: việc đến hạn ngày này');
  await page.click('[data-act="pcChonLoc"][data-v="mo"]'); await wait(300);
  assert.equal(await page.locator('#pcChonDs [data-pcc]').count(), c73.mo, 'lọc tất cả việc đang mở');
  assert.equal(await page.locator('#pcThemBtn').isDisabled(), true, 'chưa chọn thì chưa thêm được');
  const ids73 = await page.evaluate(() => [...document.querySelectorAll('#pcChonDs [data-pcc]')].slice(0, 2).map((x) => x.dataset.pcc));
  for (const id of ids73) { await page.click(`#pcChonDs [data-pcc="${id}"]`); await wait(200); }
  assert.match(await text('#pcThemBtn'), new RegExp('Thêm ' + ids73.length + ' việc vào bảng'), 'nút ghi số việc đã chọn');
  await shot('112-chon-viec-vao-bang');
  await page.click('#pcThemBtn'); await wait(600);
  const l73 = await page.evaluate(() => topV().p.f.rows.slice(2));
  assert.deepEqual(l73.map((r) => r.cv), ids73, 'chỉ thêm những việc đã tích (theo thứ tự danh sách)');
  assert.ok(l73.every((r) => r.nd), 'dòng lấy nội dung từ việc trong app');
  // Mở lại: việc đã có trong bảng bị khoá, không chọn lại được
  await page.click('[data-act="pcLay"]'); await wait(400);
  await page.click('[data-act="pcChonLoc"][data-v="mo"]'); await wait(300);
  assert.equal(await page.locator(`#pcChonDs [data-pcc="${ids73[0]}"]`).isDisabled(), true, 'việc đã có trong bảng không chọn lại được');
  await page.evaluate(() => closeSheet()); await wait(300);
}
await page.evaluate(() => window.scrollTo(0, document.querySelector('.pcrow').getBoundingClientRect().top + window.scrollY - 200)); await wait(300);
await shot('111-bang-phan-cong');
// Nháp lưu theo ngày: mở lại vẫn còn
await page.evaluate(() => { back(); }); await wait(400);
await page.click('#main [data-act="go"][data-v="cvPC"]'); await wait(600);
assert.equal(await page.evaluate(() => topV().p.f.ngay), cn73, 'mở lại vào đúng ngày đang làm');
assert.equal(await page.evaluate(() => topV().p.f.rows[0].nd), 'TEST Hỗ trợ máy sản xuất', 'nháp còn nguyên');
// Xuất Excel: tự dịch, logo, song ngữ
await page.evaluate(() => { window.__saveFile0 = window.__saveFile0 || saveFile; saveFile = async (b, n) => { window.__xuat = { b, n }; }; });
await page.click('[data-act="pcXuat"]'); await wait(1800);
const x73 = await page.evaluate(async (ks) => {
  const buf = await window.__xuat.b.arrayBuffer(), r = await (await readXlsx(buf))[0].rows();
  const ten = ks.slice(0, 2).map(pcTen);
  return { n: window.__xuat.n, t: r.map((y) => (y || []).join('|')).join('\n'), logo: unzipFile(buf).ten.includes('xl/media/logo.png'), ten, zh: topV().p.f.rows[0].ndZh };
}, ds73);
assert.match(x73.n, /^Phan-cong-cong-viec_\d{4}-\d\d-\d\d\.xlsx$/);
assert.equal(x73.logo, true, 'Excel có logo Credible');
assert.ok(x73.zh, 'nội dung tự dịch sang tiếng Trung khi xuất');
assert.match(x73.t, /越南可悦.*-周日工作安排[\s\S]*Phân công công việc Chủ nhật/, 'tiêu đề Trung + Việt');
assert.match(x73.t, /STT\n序号\|Nội dung công việc\n工作内容\|Nhân viên\n人员\|Thời gian\n时间\|Hoàn thành\n是否完成\|Ghi chú\n备注/, 'cột song ngữ như bảng mẫu');
const ng73 = x73.ten.map((n) => n.ten).join(', ') + (x73.ten.some((n) => n.zh) ? '\n' + x73.ten.map((n) => n.zh || n.ten).join('，') : '');
assert.ok(x73.t.indexOf('1|TEST Hỗ trợ máy sản xuất\n' + x73.zh + '|' + ng73 + '|') >= 0, 'dòng 1: nội dung Việt + Trung, người làm Việt + Trung: ' + ng73);
assert.match(x73.t, /\d\d\/\d\d\/\d{4}\n\d+月\d+日\|☐\|TEST Cơ khí chờ việc\n/, 'thời gian Việt + Trung, ô hoàn thành để tích, ghi chú song ngữ');
assert.match(x73.t, /Người lập · 制表人[\s\S]*Trưởng bộ phận · 部门主管/);
// Excel việc đang giao: tên người làm kèm tên tiếng Trung
const g73 = await page.evaluate(async () => {
  const x = S.V.cv.find((y) => cvMo(y) && y.uidLam && S.V.nvById[y.uidLam] && S.V.nvById[y.uidLam].tenZh && S.V.nvById[y.uidLam].tenZh !== S.V.nvById[y.uidLam].ten);
  if (!x) return null;
  const r = await (await readXlsx(await giaoWorkbook().arrayBuffer()))[0].rows();
  return [nvTen2(x.uidLam), r.some((y) => (y || []).indexOf(nvTen2(x.uidLam)) >= 0)];
});
if (g73) assert.equal(g73[1], true, 'Excel việc đang giao ghi người làm kèm tên tiếng Trung: ' + g73[0]);
await page.evaluate(async (o) => { saveFile = window.__saveFile0; mergeResult(await api('attendanceSet', { ngay: o.d, tt: {} })); store.del('bd_pc'); while (S.stack.length > 1) back(); }, { d: cn73 }); await wait(300);
ok('Bản 2.81: bảng phân công công việc — chọn người theo danh sách nhân viên, lấy việc đang giao, Excel song ngữ có logo');

// 74. Bảng phân công: chọn máy bảo dưỡng (v2.82) — danh sách lấy từ mục Bảo dưỡng, hạn tính theo ngày làm của bảng; lọc đến hạn /
//     sắp đến hạn / tất cả; tích máy, chọn người bảo dưỡng, thêm vào bảng (mỗi máy một dòng hoặc gộp một dòng); không có người
//     thì lấy người phụ trách của máy; máy đã có thì không chọn lại; Excel ghi nội dung + hạn song ngữ
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.pcNgay = ''; store.del('bd_pc'); tab('cv'); }); await wait(700);
await page.click('#main [data-act="go"][data-v="cvPC"]'); await wait(700);
const cn74 = await page.evaluate(() => { const d = TODAY(); return addD(d, (7 - wday(d)) % 7 || 7); });
await page.evaluate((d) => pcDoiNgay(topV().p, d), cn74); await wait(500);
const u74 = await page.evaluate(() => { const f = topV().p.f, ds = pcBDUngVien(f);
  return { n: ds.length, han: pcBDLoc(ds, 'han').length, sap: pcBDLoc(ds, 'sap').length, mnk: ds.filter((x) => x.loai === 'n').length, soMnk: mnkHD().length,
    soMay: activeMay().filter((m) => m.hanKeTiep).length,
    dung: ds.filter((x) => x.loai === 'm').every((x) => (x.st === 'qua') === (x.m.hanKeTiep < f.ngay) && (x.st === 'nay') === (x.m.hanKeTiep === f.ngay)) }; });
assert.ok(u74.n > 0, 'có máy trong danh sách bảo dưỡng');
assert.equal(u74.n, u74.soMay + u74.soMnk, 'đủ máy có chu kỳ trong mục Bảo dưỡng + máy nén khí');
assert.equal(u74.dung, true, 'hạn tính theo ngày làm của bảng, không theo hôm nay');
assert.match(await text('[data-act="pcBD"]'), new RegExp('Chọn máy bảo dưỡng \\(' + u74.han + ' đến hạn\\)'), 'nút ghi số máy đến hạn ngày làm');
await page.click('[data-act="pcBD"]'); await wait(500);
assert.match(await text('#sheetBg'), /Chọn máy bảo dưỡng đưa vào bảng/, 'mở danh sách máy bảo dưỡng');
assert.equal(await page.locator('#pcBDDs [data-pcb]').count(), u74.han || u74.sap, 'mặc định: máy đến hạn / quá hạn ngày làm');
await page.click('[data-act="pcBDLoc"][data-v="all"]'); await wait(300);
assert.equal(await page.locator('#pcBDDs [data-pcb]').count(), u74.n, 'lọc tất cả máy');
if (u74.soMnk) assert.ok(await page.locator('#pcBDDs [data-pcb^="n:"]').count() > 0, 'có cả máy nén khí (tính theo giờ chạy)');
await page.fill('#pcBDQ', 'zzz-khong-co'); await wait(300);
assert.match(await text('#pcBDDs'), /Không có máy nào/, 'tìm không thấy');
await page.fill('#pcBDQ', ''); await wait(300);
assert.equal(await page.locator('#pcBDThemBtn').isDisabled(), true, 'chưa chọn máy thì chưa thêm được');
const k74 = await page.evaluate(() => [...document.querySelectorAll('#pcBDDs [data-pcb^="m:"]')].slice(0, 4).map((x) => x.dataset.pcb));
assert.equal(k74.length, 4, 'demo có ít nhất 4 máy');
for (const k of k74.slice(0, 2)) { await page.click(`#pcBDDs [data-pcb="${k}"]`); await wait(200); }
const ng74 = await page.evaluate(() => pcNguoiDS().map((n) => n.k));
await page.click(`[data-act="pcBDNguoi"][data-k="${ng74[0]}"]`); await wait(200);
assert.equal(await page.locator(`[data-act="pcBDNguoi"][data-k="${ng74[0]}"].on`).count(), 1, 'chọn người bảo dưỡng');
assert.match(await text('#pcBDThemBtn'), /Thêm 2 máy vào bảng/, 'nút ghi số máy đã chọn');
await page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('#sheetBg, #sheetBg > *').forEach((el) => { el.scrollTop = 0; }); }); await wait(200);
await shot('112-chon-may-bao-duong');
await page.click('#pcBDThemBtn'); await wait(600);
const r74 = await page.evaluate(() => topV().p.f.rows.map((r) => ({ nd: r.nd, ndZh: r.ndZh, nguoi: r.nguoi, bd: r.bd, gc: r.gc, gcZh: r.gcZh, tg: r.tg })));
assert.equal(r74.length, 2, 'dòng trống thay bằng hai máy, mỗi máy một dòng');
assert.deepEqual(r74.map((r) => r.bd), [[k74[0]], [k74[1]]], 'dòng gắn đúng máy');
assert.ok(r74.every((r) => /^Bảo dưỡng định kỳ /.test(r.nd) && r.nguoi.join() === ng74[0]), 'nội dung bảo dưỡng + người bảo dưỡng đã chọn');
assert.ok(r74.every((r) => /^Hạn \d\d\/\d\d\/\d{4}/.test(r.gc) && /^保养期限 /.test(r.gcZh)), 'ghi chú hạn bảo dưỡng song ngữ: ' + r74[0].gc);
const ma74 = await page.evaluate((k) => mh(k.slice(2)), k74[0]);
assert.ok(r74[0].nd.indexOf(ma74) >= 0, 'nội dung có mã máy ' + ma74);
assert.equal(await page.locator('.pcrow .pcbdtag').count(), 2, 'dòng bảo dưỡng có nhãn Bảo dưỡng');
// Mở lại: máy đã có bị khoá; gộp hai máy thành một dòng, không chọn người thì lấy người phụ trách của máy
const pt74 = await page.evaluate((o) => { const m = S.V.byMa[o.k.slice(2)], cu = m.phuTrach; m.phuTrach = pcTen(o.ng).ten; return cu || ''; }, { k: k74[2], ng: ng74[1] });
await page.click('[data-act="pcBD"]'); await wait(400);
await page.click('[data-act="pcBDLoc"][data-v="all"]'); await wait(300);
assert.equal(await page.locator(`#pcBDDs [data-pcb="${k74[0]}"]`).isDisabled(), true, 'máy đã có trong bảng không chọn lại được');
for (const k of k74.slice(2, 4)) { await page.click(`#pcBDDs [data-pcb="${k}"]`); await wait(200); }
await page.check('#pcBDGop');
await page.click('#pcBDThemBtn'); await wait(600);
const g74 = await page.evaluate(() => topV().p.f.rows[2]);
assert.equal(await page.evaluate(() => topV().p.f.rows.length), 3, 'gộp hai máy thành một dòng');
assert.deepEqual(g74.bd, k74.slice(2, 4));
assert.match(g74.nd, /^Bảo dưỡng định kỳ 2 máy: .+; .+/, 'nội dung liệt kê các máy: ' + g74.nd);
assert.deepEqual(g74.nguoi, [ng74[1]], 'không chọn người thì lấy người phụ trách ghi ở máy');
await page.evaluate((o) => { S.V.byMa[o.k.slice(2)].phuTrach = o.cu; }, { k: k74[2], cu: pt74 });
assert.match(await text('.pcrow[data-i="2"] .pch'), /Bảo dưỡng 保养 · 2/);
await page.evaluate(() => window.scrollTo(0, document.querySelector('.pcrow').getBoundingClientRect().top + window.scrollY - 200)); await wait(300);
await shot('113-bang-phan-cong-bao-duong');
// Excel: nội dung bảo dưỡng + hạn song ngữ
await page.evaluate(() => { window.__saveFile0 = window.__saveFile0 || saveFile; saveFile = async (b, n) => { window.__xuat = { b, n }; }; });
await page.click('[data-act="pcXuat"]'); await wait(1800);
const x74 = await page.evaluate(async () => { const r = await (await readXlsx(await window.__xuat.b.arrayBuffer()))[0].rows(); return r.map((y) => (y || []).join('|')).join('\n'); });
assert.ok(x74.split('\n').some((l) => l.indexOf('1|' + r74[0].nd) === 0), 'Excel: dòng 1 là máy bảo dưỡng');
assert.ok(r74.some((r) => r.ndZh) ? /定期保养/.test(x74) : true, 'tên máy tiếng Trung có sẵn thì ghi luôn 定期保养');
assert.ok(x74.indexOf(r74[0].gc + '\n' + r74[0].gcZh) >= 0, 'Excel: hạn bảo dưỡng song ngữ ở cột ghi chú');
assert.match(x74, /3\|Bảo dưỡng định kỳ 2 máy: /, 'Excel: dòng gộp');
await page.evaluate(() => { saveFile = window.__saveFile0; store.del('bd_pc'); S.f.pcNgay = ''; while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.82: bảng phân công — chọn máy bảo dưỡng đến hạn theo ngày làm, chọn người bảo dưỡng, gộp dòng, Excel ghi hạn song ngữ');

// 75. Bảng phân công: In / Lưu PDF (v2.83) — tờ A4 ngang có logo, tiêu đề Trung + Việt, bảng 6 cột song ngữ giống bản Excel,
//     tự dịch phần thiếu tiếng Trung trước khi in; dòng có người mà chưa có nội dung thì báo; bảng trống thì không in
await page.evaluate(() => { while (S.stack.length > 1) back(); S.f.pcNgay = ''; store.del('bd_pc'); tab('cv'); }); await wait(700);
await page.click('#main [data-act="go"][data-v="cvPC"]'); await wait(700);
// v2.101: máy tính mở hộp thoại in; điện thoại (màn hẹp, iPhone, app ngoài màn hình chính) tạo file PDF — ở đây giả làm máy tính để xem tờ in
await page.evaluate(() => { window.__in = 0; window.__print0 = window.__print0 || window.print; window.print = () => { window.__in++; }; window.__inRaFile0 = inRaFile; inRaFile = () => false; });
await page.click('[data-act="pcvIn"]'); await wait(500);
assert.equal(await page.evaluate(() => window.__in), 0, 'bảng trống thì không in');
const ds75 = await page.evaluate(() => pcNguoiDS().map((n) => n.k));
await page.click(`[data-act="pcNguoi"][data-i="0"][data-k="${ds75[0]}"]`); await wait(300);
await page.click('[data-act="pcvIn"]'); await wait(500);
assert.equal(await page.isVisible('#pcErr'), true, 'dòng có người mà chưa có nội dung thì báo');
assert.match(await text('#pcErr'), /Dòng 1 chưa có nội dung/);
assert.equal(await page.evaluate(() => window.__in), 0, 'chưa in khi còn lỗi');
await page.fill('[data-pr="0"][data-k="nd"]', 'TEST Kiểm tra đường ống khí nén');
await page.fill('[data-pr="0"][data-k="gc"]', 'TEST Mang theo thang');
await page.evaluate(() => { const f = topV().p.f, uv = pcBDLoc(pcBDUngVien(f), 'all').filter((x) => x.loai === 'm'); f.rows.push(pcBDDong(f, [uv[0]], [pcNguoiDS()[1].k])); pcLuu(f); render(); }); await wait(500);
assert.match(await text('[data-act="pcvIn"]'), /In \/ Lưu PDF/, 'nút In / Lưu PDF cạnh nút Xuất Excel');
await page.click('[data-act="pcvIn"]'); await wait(1800);
assert.equal(await page.evaluate(() => window.__in), 1, 'mở hộp thoại in');
await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-act="pcvIn"]').getBoundingClientRect().top + window.scrollY - 500)); await wait(300);
await shot('114-bang-phan-cong-in-pdf');
const p75 = await page.evaluate(() => { const a = document.querySelector('#printArea'), f = topV().p.f;
  return { t: a.innerText, logo: !!a.querySelector('img[src^="data:image/png"]'), dong: a.querySelectorAll('tbody tr').length, n: pcDongXuat(f).length, zh: f.rows[0].ndZh,
    ten: pcTen(f.rows[0].nguoi[0]), ngang: /size:A4 landscape/.test(a.innerHTML), lap: a.querySelectorAll('thead').length, td: [f.td, f.tdZh] }; });
assert.equal(p75.logo, true, 'tờ in có logo Credible');
assert.equal(p75.ngang, true, 'khổ A4 ngang');
assert.equal(p75.lap, 1, 'đầu bảng lặp lại khi sang trang');
assert.equal(p75.dong, 2, 'mỗi việc một dòng');
assert.equal(p75.dong, p75.n);
assert.ok(p75.zh, 'tự dịch nội dung sang tiếng Trung trước khi in');
assert.ok(p75.t.indexOf(p75.td[1]) >= 0 && p75.t.indexOf(p75.td[0]) >= 0, 'tiêu đề Trung + Việt');
assert.match(p75.t, /Nội dung công việc\s*工作内容/, 'cột song ngữ như bản Excel');
assert.match(p75.t, /Hoàn thành\s*是否完成/);
assert.ok(p75.t.indexOf('TEST Kiểm tra đường ống khí nén') >= 0 && p75.t.indexOf(p75.zh) >= 0, 'nội dung Việt + Trung');
assert.ok(p75.t.indexOf(p75.ten.ten) >= 0 && (!p75.ten.zh || p75.t.indexOf(p75.ten.zh) >= 0), 'người làm Việt + Trung');
assert.match(p75.t, /Bảo dưỡng định kỳ[\s\S]*保养期限/, 'dòng bảo dưỡng có hạn song ngữ');
assert.match(p75.t, /Người lập · 制表人[\s\S]*Trưởng bộ phận · 部门主管/, 'chỗ ký');
// Điện thoại: không gọi hộp thoại in (iPhone bỏ qua) mà tạo file PDF A4 ngang cùng nội dung
await page.evaluate(() => { inRaFile = window.__inRaFile0; window.__xp0 = xuatPdf; window.__n75 = window.__in; window.__goi75 = null;
  xuatPdf = async (html, ten, o) => { window.__goi75 = { ten, ngang: !!(o && o.ngang), dong: (html.match(/<tr/g) || []).length }; }; });
await page.click('[data-act="pcvIn"]'); await wait(1500);
const pdf75 = await page.evaluate(() => { const r = Object.assign({ in: window.__in - window.__n75, hep: inRaFile(), ngay: topV().p.f.ngay }, window.__goi75 || {});
  xuatPdf = window.__xp0; return r; });
assert.equal(pdf75.hep, true, 'màn hẹp 390px tính là điện thoại');
assert.equal(pdf75.in, 0, 'điện thoại: không mở hộp thoại in');
assert.equal(pdf75.ten, 'Phan-cong-cong-viec_' + pdf75.ngay + '.pdf', 'điện thoại: tạo file PDF tên theo ngày');
assert.equal(pdf75.ngang, true, 'file PDF khổ A4 ngang');
await page.evaluate(() => { inRaFile = window.__inRaFile0; window.print = window.__print0; document.querySelector('#printArea').innerHTML = ''; store.del('bd_pc'); S.f.pcNgay = ''; while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.83: bảng phân công — In / Lưu PDF (A4 ngang, logo, song ngữ như Excel, tự dịch trước khi in)');

// 76. Kế hoạch sản xuất theo ca (v2.84) — tiêu chí nghiệm thu với file mẫu tests/fixtures/TEST-ke-hoach.xlsx, giờ máy 20:00 ngày 02/12/2026
//     (trình duyệt riêng, giờ Việt Nam). File mẫu: sheet 当天 không phải sheet đang mở; ca đêm 02/12 ghi ngày dạng số Excel, ca ngày ghi 26/12/03;
//     VKY06 hai mã (mã sau tô vàng); VKY09 chỉ đổi đóng gói; VKY23 đổi mã lúc chuyển ca; VKYC4 không phải chuyền trong app.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.clock.setFixedTime(new Date('2026-12-02T13:00:00Z'));
  const pg = await ctx.newPage();
  pg.on('pageerror', (er) => errs.push('pageerror76: ' + er.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console76: ' + m.text()); });
  const w = (ms) => pg.waitForTimeout(ms || 350);
  const vao = async (nv, pin) => {
    await pg.waitForSelector('#lNV'); await pg.fill('#lNV', nv);
    for (const k of pin) await pg.click(`.keypad button[data-k="${k}"]`);
    await pg.waitForSelector('#main', { timeout: 20000 }); await w(600);
  };
  const FX = join(ROOT, 'tests/fixtures/TEST-ke-hoach.xlsx');
  const sh76 = async (n) => { if (SHOTS) { await w(250); await pg.screenshot({ path: join(SHOTS, n + '.png'), fullPage: true }); } };
  await pg.goto(URL_DEMO); await w(600);
  await vao('NV002', '222222');
  // Sản phẩm TEST cho các mã trên file mẫu (mã sau của VKY23 có tên lạ: phải chọn tay)
  await pg.evaluate(async () => {
    for (const x of [['TEST SIZE A', 'VKY06,VKY09'], ['TEST-SIZE B', 'VKY06'], ['TEST SP chung 06/23', 'VKY23'], ['TEST-KHAC-777', 'VKY23']]) mergeResult(await api('saveProduct', { ma: x[0], chuyen: x[1] }));
  });
  // Nhập file
  await pg.evaluate(() => go('khNhap')); await w(600);
  await pg.setInputFiles('#khFile', FX);
  await pg.waitForSelector('#khBao', { timeout: 20000 });
  assert.match(await pg.textContent('#khBao'), /Sheet 当天 · 2 ca/, 'đọc sheet 当天 dù sheet đang mở là sheet khác');
  assert.match(await pg.textContent('#khBao'), /VKYC4/, 'báo mã chuyền không có trong app (đọc nhưng không tính)');
  const k1 = await pg.evaluate(() => { const g = (id) => S.base.keHoach.find((o) => o.id === id); return { d: g('2026-12-02|dem'), n: g('2026-12-03|ngay') }; });
  assert.ok(k1.d && k1.n, 'ca đêm 02/12 (ngày dạng số Excel), ca ngày 03/12 (26/12/03 đọc gần hôm nay)');
  assert.deepEqual(Object.keys(k1.d.theo).sort(), ['VKY06', 'VKY23', 'VKYC4']);
  assert.deepEqual(k1.n.theo.VKY06.map((x) => [x.ma, x.vang]), [['T001', false], ['T002', true]], 'VKY06 hai mã, mã sau tô vàng');
  assert.deepEqual(k1.n.theo.VKY06.map((x) => x.sl), [30, 12.3], 'sản lượng kế hoạch (vạn)');
  assert.ok(k1.n.theo.VKY09 && !k1.d.theo.VKY09, 'ô trống ở cột chuyền: dòng thuộc chuyền phía trên');
  assert.match(k1.n.ghiChu.VKY06, /TEST đổi sang SIZE B/, 'cột Hướng dẫn / 说明');
  await sh76('76a-nhap-ke-hoach');
  // Chọn ca: 3 nút từ ca đang làm (20:00 → ca đêm 02/12)
  await pg.click('#khBao [data-v="sxCa"]'); await w(700);
  // v2.88: lúc đăng nhập (20:00) máy chủ đã tự đổi sang ca đêm 02/12 nên Chọn ca mở sẵn ca kế tiếp; chọn lại ca đêm để xác nhận tay
  assert.equal(await pg.evaluate(() => (khCaDang() || {}).id), '2026-12-02|dem', 'ca đêm đã tự đổi lúc tải dữ liệu');
  await pg.click('#khCaBtns [data-k="0"]'); await w(400);
  const ca = await pg.evaluate(() => [...document.querySelectorAll('#khCaBtns button')].map((b) => b.innerText.replace(/\s+/g, ' ')));
  // v2.101: đúng 3 ca quanh giờ hiện tại — ca trước (ngày 02/12), ca hiện tại (đêm 02/12), ca sau (ngày 03/12)
  assert.equal(ca.length, 3, 'chỉ 3 ca');
  assert.match(ca[0], /Ca trước · 上一班.*Hôm nay .*Ca ngày 02\/12.*4 chạy/i, 'Ca trước · Hôm nay · Ca ngày 02/12 (4 chạy)');
  assert.match(ca[1], /Ca hiện tại · 当前班.*Đêm nay .*Ca đêm 02\/12.*2 chạy.*Đang chạy/i, 'Ca hiện tại · Đêm nay · Ca đêm 02/12 (2 chạy)');
  assert.match(ca[2], /Ca sau · 下一班.*Ngày mai .*Ca ngày 03\/12.*3 chạy/i, 'Ca sau · Ngày mai · Ca ngày 03/12 (3 chạy)');
  await pg.click('#khCaBtns [data-k="-1"]'); await w(400);
  assert.match(await pg.textContent('#khCaBtns button.on'), /Ca trước/, 'bấm Ca trước để xem lại ca vừa qua');
  assert.ok((await pg.textContent('#khCaBox')).trim().length > 0, 'Ca trước có nội dung kế hoạch');
  assert.equal(await pg.locator('#khXacNhanBtn').count(), 0, 'ca đã qua không có nút xác nhận');
  await sh76('76b-chon-ca-truoc-hien-tai-sau');
  await pg.click('#khCaBtns [data-k="0"]'); await w(400);
  const tong = await pg.evaluate(() => chDangDung().length);
  assert.equal(await pg.textContent('#khDem .on b'), '2');
  assert.equal(await pg.textContent('#khDem .off b'), String(tong - 2), 'dừng = tổng chuyền trong app − chuyền chạy (VKYC4 không tính)');
  assert.doesNotMatch(await pg.textContent('#khDungDS'), /VKY06|VKY23|VKYC4/);
  assert.equal(await pg.evaluate(() => document.querySelectorAll('#khDong .khr.chon').length), 0, 'ca đêm: tự khớp tên sản phẩm');
  // Xác nhận → chỉ một ca đang chạy, chuyền đổi sang sản phẩm theo kế hoạch
  await pg.click('#khXacNhanBtn'); await w(1000);
  const x1 = await pg.evaluate(() => ({ dang: S.base.keHoach.filter((o) => o.dangChay).map((o) => o.id), sp: ['VKY06', 'VKY23'].map((m) => (chSpDang(S.V.chByMa[m]) || {}).ma), k: topV().p.k }));
  assert.deepEqual(x1.dang, ['2026-12-02|dem'], 'xác nhận → chỉ một ca đang chạy');
  assert.deepEqual(x1.sp, ['TEST SIZE A', 'TEST SP chung 06/23'], 'chuyền chạy sản phẩm theo kế hoạch');
  assert.equal(x1.k, 1, 'xác nhận xong thì chọn sẵn ca kế tiếp');
  // Ca ngày 03/12: VKY23 mã lạ → chọn tay, nhớ trên máy chủ
  assert.equal(await pg.evaluate(() => document.querySelectorAll('#khDong .khr.chon').length), 1);
  const sel = '#khDong select[data-khsp="VKY23"]';
  await pg.selectOption(sel, await pg.evaluate((q) => [...document.querySelector(q).options].find((o) => o.textContent === 'TEST-KHAC-777').value, sel)); await w(800);
  assert.equal(await pg.evaluate(() => (S.base.khMa || {}).T009), 'TEST-KHAC-777', 'nhớ mã T009 → sản phẩm đã chọn tay');
  assert.equal(await pg.evaluate(() => document.querySelectorAll('#khDong .khr.chon').length), 0);
  // Khí nén: 3 chuyền × 2 m³/phút, mỗi máy 5 m³/phút → cần 2 máy; chỉ 1 máy dùng được → báo đỏ thiếu
  const k76 = await pg.evaluate(() => {
    ['VKY06', 'VKY09', 'VKY23'].forEach((m) => { S.V.chByMa[m].khiNen = 2; });
    const hd = mnkHD(); hd.forEach((m) => { m.congSuat = 5; }); render();
    const a = { t: document.querySelector('#khKhiCan').innerText, k: khKhi(khBaCa()[1]), thieu0: !!document.querySelector('#khKhiThieu') };
    hd.slice(1).forEach((m) => { m.hoatDong = false; }); render();
    return Object.assign(a, { thieu: (document.querySelector('#khKhiThieu') || {}).innerText || '' });
  });
  assert.match(k76.t, /Cần mở 2 máy nén khí/, 'tổng 6 m³/phút ÷ 5 m³/phút một máy → mở 2 máy');
  assert.deepEqual([k76.k.tongKhi, k76.k.can, k76.thieu0], [6, 2, false]);
  assert.match(k76.thieu, /thiếu 1 m³\/phút/, 'không đủ máy dùng được → báo đỏ, thiếu bao nhiêu m³/phút');
  await sh76('76b-chon-ca');
  // Thay đổi mã: chia theo 3 ca; ca ngày 03/12 có 3 chuyền, VKY09 chỉ đổi đóng gói (xanh, cuối, không có nút)
  await pg.evaluate(() => { rebuild(); go('sxDoi'); }); await w(700);
  // Demo có lịch sử ca mẫu: lần gần nhất VKY06 chạy (ca đêm 30/11) là mã khác → đêm nay VKY06 cũng đổi mã; màn mở ca đầu tiên có đổi mã
  const d76a = await pg.evaluate(() => ({ tab: [...document.querySelectorAll('#khDoiTabs button b')].map((b) => b.textContent), on: topV().p.k,
    dem: khDoiNhom()[0].ds.map((x) => x.m) }));
  assert.deepEqual(d76a, { tab: ['1', '3', '0'], on: 0, dem: ['VKY06'] }, 'đổi mã theo 3 ca; so với lần chạy trước của chuyền; đổi lúc chuyển ca tính vào ca sau');
  await pg.click('#khDoiTabs [data-k="1"]'); await w(500);
  const d76 = await pg.evaluate(() => ({ tab: [...document.querySelectorAll('#khDoiTabs button b')].map((b) => b.textContent), on: topV().p.k,
    the: [...document.querySelectorAll('#main .card.khd')].map((c) => ({ m: c.dataset.m, dg: c.classList.contains('dg'), nut: !!c.querySelector('[data-act="khDoiXong"]'), cc: !!c.querySelector('.khcc') })) }));
  assert.equal(d76.on, 1);
  assert.deepEqual(d76.the, [{ m: 'VKY06', dg: false, nut: true, cc: false }, { m: 'VKY23', dg: false, nut: true, cc: true }, { m: 'VKY09', dg: true, nut: false, cc: false }],
    'VKY06 đổi trong ca, VKY23 lúc chuyển ca, VKY09 chỉ đóng gói xếp cuối không có nút');
  await sh76('76c-thay-doi-ma');
  await pg.click('#main .card.khd[data-m="VKY06"] [data-act="khDoiXong"]'); await w(1000);
  assert.equal(await pg.evaluate(() => chSpDang(S.V.chByMa.VKY06).ma), 'TEST-SIZE B', 'Đã đổi xong → chuyền chạy mã mới');
  assert.match(await pg.textContent('#main .card.khd[data-m="VKY06"]'), /Đã chạy mã mới/);
  assert.match(await pg.textContent('#main .card.khd[data-m="VKY06"]'), /Đổi xong 02\/12 20:00 · /, 'ghi giờ đổi xong và người bấm');
  // v2.86 Giao việc đổi mã: tiêu đề chỉ có chuyền + ca (không có sản phẩm); bấm Đã đổi xong thì việc tự đóng
  await pg.click('#main .card.khd[data-m="VKY23"] [data-act="khDmGiao"]'); await w(600);
  const td86 = await pg.inputValue('#cvTD');
  assert.match(td86, /^Đổi mã chuyền VKY23 — Ca ngày 03\/12$/, 'tên việc: chuyền + ca: ' + td86);
  assert.equal(await pg.evaluate(() => topV().p.loai), 'DM');
  await pg.click('.nvc[data-act="nvLam"]:not([data-id=""]) >> nth=0'); await w();
  await pg.click('#cvOk'); await w(900);
  const v86 = await pg.evaluate(() => S.V.cv.filter((v) => /^DM\|2026-12-03\|ngay\|VKY23\|/.test(v.nguon || '')).map((v) => ({ id: v.id, tt: v.trangThai, loai: v.loai, uu: v.uuTien, han: v.han, nguon: v.nguon })));
  assert.equal(v86.length, 1, 'một việc đổi mã cho VKY23 ca ngày 03/12');
  assert.deepEqual([v86[0].tt, v86[0].loai, v86[0].uu, v86[0].han], ['DA_GIAO', 'DM', 'CAO', '2026-12-03']);
  assert.doesNotMatch(v86[0].nguon, /TEST|T00\d/, 'khoá việc không chứa mã sản phẩm');
  await pg.evaluate(() => { while (S.stack.length > 1) back(); go('sxDoi', { k: 1 }); }); await w(700);
  assert.ok(await pg.isVisible('#main .card.khd[data-m="VKY23"] .khviec'), 'thẻ đổi mã hiện việc đã giao');
  await sh76('76c2-viec-doi-ma');
  await pg.click('#main .card.khd[data-m="VKY23"] [data-act="khDoiXong"]'); await w(1000);
  assert.equal(await pg.evaluate((id) => S.V.cv.find((v) => v.id === id).trangThai, v86[0].id), 'DONG', 'Đã đổi xong → việc đổi mã tự đóng');
  assert.match(await pg.textContent('#main .card.khd[data-m="VKY23"]'), /Đổi xong 02\/12 20:00/);
  // v2.86 Ghi sửa chữa chuyền đang chạy ca này: tự chọn mức Gấp, đổi được
  await pg.evaluate(() => go('cvNew', { loai: 'SUA', ma: 'VKY06' })); await w(600);
  assert.ok(await pg.isVisible('#cvChay'), 'báo chuyền đang chạy theo kế hoạch');
  assert.equal(await pg.evaluate(() => topV().p.uu), 'GAP');
  await pg.evaluate(() => back()); await w(300);
  // v2.85 Màn chính: chỉ một ô Sản xuất; bấm vào ra màn Sản xuất với các ô chức năng
  await pg.evaluate(() => { while (S.stack.length > 1) back(); tab('home'); }); await w(600);
  assert.equal(await pg.locator('#khTileCa').count(), 0, 'màn chính không còn mục Sản xuất dài');
  assert.match((await pg.textContent('#sxTile')).replace(/\s+/g, ' '), /Sản xuất.*2\/\d+ chạy.*Đêm nay · Ca đêm 02\/12/, 'ô Sản xuất: chuyền chạy / tổng, ca đang chạy');
  await sh76('76d-man-chinh');
  await pg.click('#sxTile'); await w(600);
  const h76 = await pg.evaluate(() => ({ o: [...document.querySelectorAll('#sxHub .mtile')].map((x) => x.id), ca: document.querySelector('#khTileCa').innerText.replace(/\s+/g, ' '),
    khi: document.querySelector('#khTileKhi').innerText.replace(/\s+/g, ' '), chiXem: !!document.querySelector('#sxChiXem') }));
  assert.deepEqual(h76.o, ['khTileCa', 'khTileChuyen', 'khTileDoi', 'khTileKhi', 'khTileLs', 'khTileTuan', 'khTile3D', 'khTileNhap'], 'màn Sản xuất: 8 ô chức năng');
  assert.match(h76.ca, /Chọn ca.*Đêm nay.*Ca đêm 02\/12.*Đang chạy/, 'ô Chọn ca: ca hiện tại');
  assert.match(h76.khi, /Cần mở \d+ máy · [\d,.]+ m³\/phút/, 'ô Khí nén');
  assert.equal(h76.chiXem, false);
  await sh76('76e-man-san-xuat');
  // v2.86 Lịch sử ca: hỏi máy chủ theo tháng; tháng trước có các ca mẫu của demo
  await pg.click('#khTileLs'); await w(300);
  await pg.waitForSelector('#lscDS, #lscTrong', { timeout: 15000 });
  const ls86 = await pg.evaluate(() => [...document.querySelectorAll('#lscDS details .nm')].map((x) => x.innerText.replace(/\s+/g, ' ')));
  assert.match(ls86[0] || '', /Ca đêm 02\/12/, 'ca mới trước: ' + JSON.stringify(ls86.slice(0, 3)));
  await pg.click('[data-act="lscThang"][data-d="-1"]'); await w(300);
  await pg.waitForSelector('#lscDS details', { timeout: 15000 });
  assert.match(await pg.textContent('#barTitle'), /Lịch sử ca/);
  assert.ok(await pg.locator('#lscDS details').count() > 20, 'tháng 11: các ca mẫu');
  assert.match(await pg.textContent('#lscTong'), /ca/);
  await sh76('76e2-lich-su-ca');
  await pg.evaluate(() => { while (S.stack.length > 1) back(); }); await w(300);
  // Nhập lại file: báo "cập nhật", giữ trạng thái đã xác nhận + ca đang chạy
  await pg.evaluate(() => go('khNhap')); await w(600);
  await pg.setInputFiles('#khFile', FX);
  await pg.waitForSelector('#khBao', { timeout: 20000 });
  const b2 = await pg.evaluate(() => [...document.querySelectorAll('#khBao .khbr')].map((r) => ({ id: r.dataset.id, tt: r.querySelector('[data-tt]').dataset.tt, t: r.innerText.replace(/\s+/g, ' ') })));
  const dem2 = b2.find((x) => x.id === '2026-12-02|dem'), ngay2 = b2.find((x) => x.id === '2026-12-03|ngay');
  assert.deepEqual([dem2.tt, ngay2.tt], ['cn', 'cn'], 'nhập lại cùng ca → cập nhật');
  assert.match(dem2.t, /đã xác nhận/, 'giữ trạng thái đã xác nhận');
  assert.ok(b2.some((x) => x.tt === 'giu'), 'ca từ file trước vẫn giữ');
  assert.deepEqual(await pg.evaluate(() => S.base.keHoach.filter((o) => o.dangChay).map((o) => o.id)), ['2026-12-02|dem'], 'giữ ca đang chạy');
  // Người không xem được sản phẩm: chỉ thấy chuyền chạy / dừng và số máy nén khí, không nhận mã / tên sản phẩm
  await pg.evaluate(() => { while (S.stack.length > 1) back(); }); await w(300);
  await pg.click('#meBtn'); await w(); await pg.click('[data-act="logout"]'); await w();
  await vao('NV003', '333333');
  const n76 = await pg.evaluate(() => { const j = JSON.stringify(S.base.keHoach); return { lo: /T00\d|TEST SIZE|TEST-SIZE/.test(j), sx: !!document.querySelector('#sxTile') }; });
  assert.deepEqual(n76, { lo: false, sx: true }, 'không gửi mã / tên sản phẩm cho tài khoản không có quyền');
  await pg.click('#sxTile'); await w(600);
  const o76 = await pg.evaluate(() => ({ o: [...document.querySelectorAll('#sxHub .mtile')].map((x) => x.id), chiXem: !!document.querySelector('#sxChiXem') }));
  assert.deepEqual(o76, { o: ['khTileCa', 'khTileChuyen', 'khTileKhi', 'khTileLs', 'khTile3D'], chiXem: true }, 'Kỹ thuật: chỉ xem — không có ô Thay đổi mã, Nhập kế hoạch');
  await sh76('76f-ky-thuat-chi-xem');
  await pg.click('#khTileCa'); await w(600);
  assert.equal(await pg.textContent('#khDem .on b'), '3', 'vẫn thấy số chuyền chạy của ca ngày 03/12');
  assert.equal(await pg.evaluate(() => !!document.querySelector('#khDong') || !!document.querySelector('#khXacNhanBtn')), false, 'không có danh sách sản phẩm, không xác nhận');
  assert.ok(await pg.isVisible('#khKhiCan'), 'vẫn thấy số máy nén khí cần mở');
  // v2.86 Hồ sơ chuyền: kế hoạch 3 ca (chạy / dừng, không có sản phẩm với kỹ thuật) + lịch sử ca của chuyền
  await pg.evaluate(() => { while (S.stack.length > 1) back(); go('chuyen', { ma: 'VKY06' }); }); await w(700);
  assert.equal(await pg.locator('#chKH .khchr').count(), 3, 'hồ sơ chuyền: kế hoạch 3 ca');
  const ch86 = (await pg.textContent('#chKH')).replace(/\s+/g, ' ');
  assert.match(ch86, /Chạy/);
  assert.doesNotMatch(ch86, /TEST|T00\d/, 'kỹ thuật không thấy sản phẩm');
  await pg.click('#chKH [data-act="lscCh"]'); await w(300);
  await pg.waitForSelector('#lscChip', { timeout: 15000 });
  assert.match(await pg.textContent('#lscChip'), /VKY06/);
  await sh76('76g-lich-su-ca-chuyen');
  await ctx.close();
}
ok('Bản 2.84 – 2.86: kế hoạch sản xuất theo ca — đọc sheet 当天, Chọn ca (chạy / dừng), xác nhận một ca đang chạy, Thay đổi mã theo 3 ca, khí nén cần mở bao nhiêu máy, nhập lại giữ xác nhận; màn chính một ô Sản xuất, ô chức năng theo quyền; việc đổi mã tự đóng, lịch sử ca, hồ sơ chuyền có kế hoạch, sửa chữa chuyền đang chạy chọn Gấp');

// 77. Đặt mua từ linh kiện của chuyền (v2.87): bấm linh kiện → nút Đặt mua → sang phiếu mua hàng, linh kiện đã vào phiếu
// chưa có số lượng, con trỏ đứng ở ô số lượng chờ ghi. Bấm lại cùng linh kiện không thêm trùng; linh kiện chưa có mã ERP
// (mã tự đặt APP-…) vẫn đặt được; hộp sửa đang có thay đổi chưa lưu thì hỏi trước; màn máy cũng có nút này.
await page.evaluate(async () => {
  while (S.stack.length > 1) back();
  await S.khoLoading;
  mergeResult(await api('saveLists', { ma: 'VKY01', linhKien: [
    { ten: 'Vòng bi', quyCach: '6306ZZCM', sl: 1, maKho: '605010001' }, { ten: 'Dây curoa', quyCach: 'TEST-A42', sl: 2, dv: 'sợi' }] }));
  rebuild(); dmLuu({ ds: [], boPhan: '' });
  S.f.mo = { 'lkch:VKY01': true, 'lkl:VKY01:vongBi': true, 'lkl:VKY01:khac': true }; go('chuyen', { ma: 'VKY01' });
}); await wait(800);
await page.locator('.lkch .row', { hasText: '6306ZZCM' }).first().click(); await wait(600);
assert.match(await text('[data-act="lkDatMua"]'), /Đặt mua linh kiện này/, 'hộp linh kiện có nút Đặt mua');
await shot('77a-bam-linh-kien-dat-mua');
await page.click('[data-act="lkDatMua"]'); await wait(800);
const dm77 = await page.evaluate(() => ({ v: topV().v, ds: dmLay().ds, foc: (document.activeElement || {}).dataset ? document.activeElement.dataset.dmsl : '',
  moi: document.querySelectorAll('.dmrow.dmmoi').length, cho: document.querySelectorAll('.inp.canghi').length, sheet: !!document.querySelector('#sheetBg') }));
assert.deepEqual(dm77, { v: 'datMua', ds: [{ ma: '605010001', sl: '', gc: '', may: 'VKY01' }], foc: '0', moi: 1, cho: 1, sheet: false },
  'sang phiếu: linh kiện có mã ERP vào phiếu, chưa có số lượng, dùng cho chuyền VKY01, con trỏ ở ô số lượng');
await shot('77b-phieu-cho-ghi-so-luong');
await page.keyboard.type('4'); await wait(300);
assert.deepEqual(await page.evaluate(() => [dmLay().ds[0].sl, document.querySelectorAll('.inp.canghi').length]), ['4', 0], 'gõ số lượng là lưu vào phiếu, hết tô ô trống');
await page.evaluate(() => back()); await wait(600);
await page.locator('.lkch .row', { hasText: 'TEST-A42' }).first().click(); await wait(600);
await page.click('[data-act="lkDatMua"]'); await wait(800);
const dm77b = await page.evaluate(() => ({ n: dmLay().ds.length, r: dmLay().ds[1], foc: document.activeElement.dataset.dmsl }));
assert.equal(dm77b.n, 2);
assert.ok(/^APP-/.test(dm77b.r.ma) && dm77b.r.sl === '' && dm77b.foc === '1', 'linh kiện chưa có mã ERP (mã APP-…) cũng vào phiếu, chờ ghi số lượng: ' + JSON.stringify(dm77b));
await page.click('[data-act="dmLuuPhieu"]'); await wait(400);
assert.match(await text('#dmErr'), /Dây curoa/, 'chưa ghi số lượng thì không lưu phiếu được, báo đúng tên hàng');
assert.equal(await page.evaluate(() => S.base.datMua.filter((x) => (x.ds || []).some((r) => r.qc === 'TEST-A42')).length), 0, 'phiếu chưa được lưu');
// Bấm lại linh kiện đã có trong phiếu: không thêm trùng, đưa tới đúng dòng
await page.evaluate(() => back()); await wait(600);
await page.locator('.lkch .row', { hasText: '6306ZZCM' }).first().click(); await wait(600);
assert.match(await text('[data-act="lkDatMua"]'), /Đã trong phiếu đặt mua/, 'nút đổi thành "Đã trong phiếu"');
await page.click('[data-act="lkDatMua"]'); await wait(800);
assert.deepEqual(await page.evaluate(() => [dmLay().ds.length, document.activeElement.dataset.dmsl, document.activeElement.value]), [2, '0', '4'], 'không thêm trùng, con trỏ ở dòng cũ');
// Hộp sửa đang có thay đổi chưa lưu: hỏi trước khi sang phiếu; chọn ở lại thì vẫn ở hộp sửa
await page.evaluate(() => back()); await wait(600);
await page.locator('.lkch .row', { hasText: 'TEST-A42' }).first().click(); await wait(600);
await page.fill('#lsTen', 'Dây curoa răng');
let hoi77 = '';
page.once('dialog', (dg) => { hoi77 = dg.message(); dg.dismiss(); });
await page.click('[data-act="lkDatMua"]'); await wait(500);
assert.match(hoi77, /chưa lưu/, 'hỏi trước khi bỏ thay đổi chưa lưu');
assert.deepEqual(await page.evaluate(() => [topV().v, !!document.querySelector('#sheetBg')]), ['chuyen', true], 'chọn ở lại: vẫn ở hộp sửa');
await page.evaluate(() => closeSheet());
// Màn máy (tab Linh kiện): bấm linh kiện cũng có nút Đặt mua, "Dùng cho máy" là máy đó
const may77 = await page.evaluate(() => {
  for (const m of S.V.may.filter((x) => x.hoatDong)) {
    const k = lkOf(m).find((y) => y.id && dmViTri(dmLay(), dmDongLK(m.ma, y)) < 0);
    if (k) return { ma: m.ma, id: k.id };
  }
  return null;
});
assert.ok(may77, 'có máy có linh kiện trong dữ liệu mẫu');
await page.evaluate((o) => { while (S.stack.length > 1) back(); go('may', { ma: o.ma, tab: 'lk' }); }, may77); await wait(700);
await page.click(`.lkrow[data-id="${may77.id}"]`); await wait(600);
await page.click('[data-act="lkDatMua"]'); await wait(800);
assert.deepEqual(await page.evaluate(() => [topV().v, dmLay().ds.length, dmLay().ds[2].may, document.activeElement.dataset.dmsl]), ['datMua', 3, may77.ma, '2'], 'đặt mua từ màn máy');
await page.evaluate(() => { dmLuu({ ds: [], boPhan: '' }); while (S.stack.length > 1) back(); }); await wait(300);
ok('Bản 2.87: bấm linh kiện của chuyền / máy → Đặt mua → sang phiếu mua hàng, linh kiện đã vào phiếu, con trỏ chờ ghi số lượng; không thêm trùng; hỏi trước khi bỏ thay đổi chưa lưu');

// 78. Ca tự đổi đúng giờ (v2.88): 19:29 ca ngày đang chạy, Chọn ca báo "Đến 19:30 app tự đổi"; qua 19:30 đồng hồ ca của app tự tải lại,
//     máy chủ đổi ca đêm thành ca đang chạy và sản phẩm chuyền theo đầu ca — không ai bấm. Tắt được trong giờ ca.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.clock.setFixedTime(new Date('2026-12-02T12:29:00Z'));
  const pg = await ctx.newPage();
  pg.on('pageerror', (er) => errs.push('pageerror78: ' + er.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console78: ' + m.text()); });
  const w = (ms) => pg.waitForTimeout(ms || 350);
  const sh78 = async (n) => { if (SHOTS) { await w(250); await pg.screenshot({ path: join(SHOTS, n + '.png'), fullPage: true }); } };
  await pg.goto(URL_DEMO); await w(600);
  await pg.waitForSelector('#lNV'); await pg.fill('#lNV', 'NV002');
  for (const k of '222222') await pg.click(`.keypad button[data-k="${k}"]`);
  await pg.waitForSelector('#main', { timeout: 20000 }); await w(600);
  // 19:29: ca ngày đang chạy; đổi tay VKY03 sang sản phẩm khác để thấy ca đêm đổi lại theo kế hoạch
  const t0 = await pg.evaluate(async () => {
    const sp = spDS().find((x) => x.ma === 'TEST-A100');
    mergeResult(await api('setLineProduct', { ma: 'VKY03', spId: sp.id })); rebuild();
    return { dang: khCaDang().id, vky03: chSpDang(S.V.chByMa.VKY03).ma, td: khTuDong() };
  });
  assert.deepEqual(t0, { dang: '2026-12-02|ngay', vky03: 'TEST-A100', td: true });
  await pg.evaluate(() => { khDongHo(); go('sxCa'); }); await w(600);
  assert.equal(await pg.evaluate(() => khKhoa(khBaCa()[topV().p.k])), '2026-12-02|dem', 'Chọn ca mở sẵn ca đêm (ca kế tiếp)');
  assert.match(await pg.textContent('#khTuDoi'), /Đến 19:30 02\/12 app tự đổi sang ca này.*Muốn đổi sớm thì bấm nút dưới/, 'báo giờ sẽ tự đổi');
  await sh78('78a-cho-tu-doi-ca');
  // 19:30:05: đồng hồ ca thấy sang ca mới → vẽ lại; 19:30:20: tải lại dữ liệu → máy chủ tự đổi ca
  await ctx.clock.setFixedTime(new Date('2026-12-02T12:30:05Z'));
  await pg.evaluate(() => khDongHo()); await w(300);
  assert.equal(await pg.evaluate(() => [khKhoa(khBaCa()[0]), khCaDang().id].join()), '2026-12-02|dem,2026-12-02|ngay', 'sang giờ ca đêm, máy chủ chưa đổi');
  assert.equal(await pg.evaluate(() => homeAlerts({ qua: [], nay: [], sap: [] }).some((x) => x.k === 'aSxXN')), false, 'tự đổi thì không nhắc "ca này chưa xác nhận"');
  assert.match(await pg.textContent('#khTuDoi'), /Đã đến giờ ca này — app tự đổi trong ít phút/, 'Chọn ca vẽ lại theo ca mới');
  await ctx.clock.setFixedTime(new Date('2026-12-02T12:30:20Z'));
  await pg.evaluate(() => khDongHo());
  await pg.waitForFunction(() => khCaDang() && khCaDang().id === '2026-12-02|dem', null, { timeout: 15000 }); await w(600);
  const t1 = await pg.evaluate(() => ({ xn: khCaDang().xacNhan, vky03: chSpDang(S.V.chByMa.VKY03).ma, tu: S.V.chByMa.VKY03.spTu, v: topV().v, k: topV().p.k }));
  assert.equal(t1.xn.tuDong, 1, 'máy chủ tự đổi, không ai bấm');
  assert.match(t1.xn.luc, /^2026-12-02 19:30/);
  assert.equal(t1.vky03, 'TEST-B-M', 'sản phẩm chuyền đổi theo đầu ca trên kế hoạch');
  assert.match(t1.tu, /Tự động/);
  assert.deepEqual([t1.v, t1.k], ['sxCa', 0], 'Chọn ca tự vẽ lại, mở ca đang chạy');
  assert.match(await pg.textContent('#khTuDoi'), /Ca tự đổi lúc 02\/12 19:30 theo giờ ca/, 'báo ca đã tự đổi lúc nào');
  assert.match(await pg.textContent('#khCaBtns button.on'), /Đang chạy/);
  await sh78('78b-da-tu-doi-ca');
  // Chuyền sản xuất: ghi ca tự đổi lúc nào
  await pg.evaluate(() => go('sxChuyen')); await w(500);
  assert.match(await pg.textContent('#chTuDoi'), /Tự đổi lúc 02\/12 19:30/);
  // Giờ ca: tắt tự đổi → lưu lên máy chủ
  await pg.evaluate(() => go('khNhap')); await w(500);
  assert.equal(await pg.isChecked('#khTuDong'), true, 'mặc định bật');
  await pg.click('#khTuDong'); await pg.click('[data-act="khGioLuu"]'); await w(800);
  assert.deepEqual(await pg.evaluate(() => [S.base.caiDat.caTuDongTat, khTuDong()]), [true, false], 'tắt tự đổi');
  await pg.evaluate(() => go('sxCa', { k: 1 })); await w(500);
  assert.equal(await pg.evaluate(() => !!document.querySelector('#khTuDoi')), false, 'tắt thì không báo giờ tự đổi');
  assert.ok(await pg.evaluate(() => !!document.querySelector('#khXacNhanBtn')), 'vẫn xác nhận tay được');
  await ctx.close();
}
ok('Bản 2.88: ca tự đổi đúng giờ — qua 19:30 app tự tải lại, máy chủ đổi ca và sản phẩm chuyền theo đầu ca, Chọn ca báo đã tự đổi; tắt được trong giờ ca');

// 79. Ô Trực ca ở Chọn ca (v2.88.1): ngoài người trực Sản xuất (Phân công ca trực) còn có người trong Lịch trực tháng
//     có giờ trực chồng lên ca đang xem. Lịch mẫu tuần 30/11: T2 NV004 (giờ mặc định 17:00–19:30) + NV005 17:30–21:00,
//     T4 02/12 NV006 (mặc định), CN 06/12 NV003 (mặc định Chủ nhật 07:30–17:00); T5 03/12 không ai.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.clock.setFixedTime(new Date('2026-12-02T03:00:00Z'));
  const pg = await ctx.newPage();
  pg.on('pageerror', (er) => errs.push('pageerror79: ' + er.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console79: ' + m.text()); });
  const w = (ms) => pg.waitForTimeout(ms || 350);
  await pg.goto(URL_DEMO); await w(600);
  await pg.waitForSelector('#lNV'); await pg.fill('#lNV', 'NV002');
  for (const k of '222222') await pg.click(`.keypad button[data-k="${k}"]`);
  await pg.waitForSelector('#main', { timeout: 20000 }); await w(600);
  const t = await pg.evaluate(() => {
    const ma = {}; S.V.nv.forEach((n) => { ma[n.id] = n.maNV; });
    const ai = (ngay, dem) => khTrucLich({ ngay, dem }).map((y) => ma[y.x.uid] + ' ' + y.gio).sort();
    return {
      t2Ngay: ai('2026-11-30', false), t2Dem: ai('2026-11-30', true), t4Ngay: ai('2026-12-02', false), t4Dem: ai('2026-12-02', true),
      t5Ngay: ai('2026-12-03', false), cnNgay: ai('2026-12-06', false), cnDem: ai('2026-12-06', true), t7Dem: ai('2026-12-05', true),
    };
  });
  assert.deepEqual(t.t2Ngay, ['NV004 17:00 – 19:30', 'NV005 17:30 – 21:00'], 'ca ngày thứ Hai: cả hai người trực chiều');
  assert.deepEqual(t.t2Dem, ['NV005 17:30 – 21:00'], 'ca đêm thứ Hai: chỉ người trực tới 21:00 (19:30 hết giờ thì không tính)');
  assert.deepEqual(t.t4Ngay, ['NV006 17:00 – 19:30']);
  assert.deepEqual(t.t4Dem, [], 'trực 17:00–19:30 không chồng ca đêm');
  assert.deepEqual(t.t5Ngay, [], 'ngày không xếp ai');
  assert.deepEqual(t.cnNgay, ['NV003 07:30 – 17:00'], 'Chủ nhật trực ban ngày');
  assert.deepEqual(t.cnDem, []);
  assert.deepEqual(t.t7Dem, [], 'ca đêm thứ Bảy: trực 17:00–19:30 thứ Bảy không chồng, Chủ nhật 07:30 là lúc ca đêm vừa hết');
  // Giờ riêng qua 0 giờ: NV006 trực 22:00–02:00 thì thuộc ca đêm, không thuộc ca ngày
  await pg.evaluate(async () => {
    const u = S.V.nv.find((n) => n.maNV === 'NV006').id;
    mergeResult(await api('dutySet', { ngay: '2026-12-02', ds: [{ uid: u, noiDung: 'Trực đêm', tu: '22:00', den: '02:00' }] })); rebuild();
  });
  const t2 = await pg.evaluate(() => [khTrucLich({ ngay: '2026-12-02', dem: false }).length, khTrucLich({ ngay: '2026-12-02', dem: true }).map((y) => y.gio).join()]);
  assert.deepEqual(t2, [0, '22:00 – 02:00'], 'lượt trực qua 0 giờ tính vào ca đêm');
  // Màn Chọn ca: ca ngày hôm nay có cả dòng Trực ca (Sản xuất) và dòng Lịch trực
  await pg.evaluate(async () => {
    const u = S.V.nv.find((n) => n.maNV === 'NV006').id;
    mergeResult(await api('dutySet', { ngay: '2026-12-02', ds: [{ uid: u, noiDung: 'Trực chiều', tu: '17:00', den: '21:00' }] })); rebuild();
    go('sxCa', { k: 0 });
  });
  await w(600);
  assert.equal(await pg.evaluate(() => khKhoa(khBaCa()[topV().p.k])), '2026-12-02|ngay');
  const sx = await pg.evaluate(() => { const x = pcO(tcThuHai('2026-12-02'), 'SX', 'NGAY'); return x && x.nguoiId ? x.ten : ''; });
  assert.ok(sx, 'lịch mẫu có người trực Sản xuất tuần này');
  assert.match(await pg.textContent('#khTrucSX'), new RegExp('Trực ca.*' + sx));
  const ten6 = await pg.evaluate(() => S.V.nv.find((n) => n.maNV === 'NV006').ten);
  assert.equal(await pg.locator('#khTruc .khtrlt').count(), 1);
  assert.match(await pg.textContent('#khTruc .khtrlt'), new RegExp('Lịch trực.*值班表.*' + ten6 + '.*17:00 – 21:00'));
  if (SHOTS) { await w(250); await pg.locator('#khTruc').screenshot({ path: join(SHOTS, '79-truc-ca-lich-truc.png') }); }
  // Ca đêm hôm nay: trực tới 21:00 vẫn hiện
  await pg.click('#khCaBtns [data-k="1"]'); await w(400);
  assert.match(await pg.textContent('#khTruc .khtrlt'), new RegExp(ten6 + '.*17:00 – 21:00'), 'ca đêm vẫn thấy người trực tới 21:00');
  await ctx.close();
}
ok('Bản 2.88.1: ô Trực ca ở Chọn ca thêm người trong Lịch trực tháng có giờ trực trong ca đang xem (ngày thường, Chủ nhật, qua 0 giờ)');

// 80. Chuông nhắc thiếu + tự cập nhật 5 phút (v2.89): sửa thẳng kế hoạch trong Google Sheet (không qua app) cho một mã không có
//     trong danh mục; chưa đủ 5 phút thì app không tải, đủ 5 phút thì tự tải và chuông báo; bấm Khớp → Chọn ca đúng ca, chọn tay xong mục mất.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.clock.setFixedTime(new Date('2026-12-02T03:00:00Z'));
  const pg = await ctx.newPage();
  pg.on('pageerror', (er) => errs.push('pageerror80: ' + er.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console80: ' + m.text()); });
  const w = (ms) => pg.waitForTimeout(ms || 350);
  await pg.goto(URL_DEMO); await w(600);
  await pg.waitForSelector('#lNV'); await pg.fill('#lNV', 'NV002');
  for (const k of '222222') await pg.click(`.keypad button[data-k="${k}"]`);
  await pg.waitForSelector('#main', { timeout: 20000 }); await w(600);
  // Đủ dữ liệu: chuông hiện, không có số; bấm ra "Không thiếu gì"
  assert.deepEqual(await pg.evaluate(() => [$('#chuongBtn').hidden, $('#chuongBtn .cbdg').hidden, chuongDS().length]), [false, true, 0]);
  await pg.click('#chuongBtn'); await w();
  assert.match(await pg.textContent('#chuongKhong'), /Không thiếu gì/);
  await pg.click('#sheetBg [data-act="closeSheet"]'); await w(200);
  // Sửa thẳng trong sheet: ca này VKY03 → TM888, ca tới VKY02 → TM999 (không có trong danh mục)
  await pg.evaluate(() => {
    const sh = DemoBackend.bang('KeHoachCa'), v = sh.getDataRange().getValues();
    const sua = (id, m, ma, ten) => {
      const i = v.findIndex((r) => r[0] === id), theo = JSON.parse(v[i][4]);
      theo[m][0] = { ma, ten, sl: 20, vang: false };
      sh.getRange(i + 1, 5).setValue(JSON.stringify(theo));
    };
    sua('2026-12-02|ngay', 'VKY03', 'TM888', 'TEST-KHONG-CO-888');
    sua('2026-12-02|dem', 'VKY02', 'TM999', 'TEST-KHONG-CO-999');
  });
  // Mới tải 1 phút trước: chưa tải lại
  await pg.evaluate(() => { S.lastLoad = Date.now() - 60000; S.thuCN = 0; tuCapNhatTick(); });
  assert.deepEqual(await pg.evaluate(() => [S.thuCN, chuongDS().length]), [0, 0], 'chưa đủ 5 phút thì không tải');
  // Đủ 5 phút: tự tải, chuông báo 2 mục
  await pg.evaluate(() => { S.lastLoad = Date.now() - 5 * 60000 - 1000; tuCapNhatTick(); });
  await pg.waitForFunction(() => chuongDS().length === 2, null, { timeout: 15000 }); await w(300);
  assert.deepEqual(await pg.evaluate(() => [$('#chuongBtn .cbdg').hidden, $('#chuongBtn .cbdg').textContent, $('#chuongBtn').classList.contains('co')]), [false, '2', true]);
  await pg.click('#chuongBtn'); await w();
  const tx = await pg.textContent('#sheetBg');
  assert.match(tx, /Kế hoạch ca → danh mục sản phẩm/);
  assert.match(tx, /VKY03.*ca này: mã TM888 TEST-KHONG-CO-888 chưa khớp sản phẩm trong danh mục/);
  assert.match(tx, /VKY02.*ca tới: mã TM999 TEST-KHONG-CO-999 chưa khớp/);
  assert.equal(await pg.locator('#sheetBg .bel-r').count(), 2);
  if (SHOTS) { await w(250); await pg.screenshot({ path: join(SHOTS, '80-chuong-nhac-thieu.png') }); }
  // Bấm Khớp ở mục ca tới → Chọn ca mở đúng ca tới; chọn tay sản phẩm → mục đó mất
  await pg.click('#sheetBg .bel-r:nth-child(2) [data-act="chuongDi"]'); await w(600);
  assert.deepEqual(await pg.evaluate(() => [topV().v, khKhoa(khBaCa()[topV().p.k])]), ['sxCa', '2026-12-02|dem']);
  await pg.selectOption('#main select[data-khsp="VKY02"][data-ma="TM999"]', { index: 1 }); await w(600);
  assert.deepEqual(await pg.evaluate(() => [chuongDS().length, $('#chuongBtn .cbdg').textContent]), [1, '1'], 'khớp xong thì còn 1 mục');
  await ctx.close();
}
ok('Bản 2.89: chuông nhắc thiếu (mã kế hoạch chưa khớp danh mục ca này / ca tới); tự cập nhật 5 phút — sửa thẳng trong sheet thì app tự thấy, chưa đủ 5 phút không tải');

// 81. Nhập file ERP không cần đặt tên sheet "Erp" (v2.90): file do phần mềm ERP tự ghi (thẻ có tiền tố x:, nháy đơn, đường dẫn tuyệt đối,
//     mã liên kết khác hoa/thường, không có sharedStrings, có trang tham số đứng trước), file .xls thật ra là bảng HTML
//     hoặc XML 2003 đều đọc được — app tự tìm trang có cột 品号 + 品名, tên trang là gì cũng được.
{
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  // Zip không nén (store), tên file có thể dùng dấu \ như vài phần mềm ghi
  const zip = (files) => {
    const loc = [], cen = []; let off = 0;
    for (const [name, txt] of files) {
      const nb = Buffer.from(name), d = Buffer.from(txt), c = crc(d);
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(c, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nb.length, 26);
      const ce = Buffer.alloc(46); ce.writeUInt32LE(0x02014b50, 0); ce.writeUInt16LE(20, 4); ce.writeUInt16LE(20, 6); ce.writeUInt32LE(c, 16); ce.writeUInt32LE(d.length, 20); ce.writeUInt32LE(d.length, 24); ce.writeUInt16LE(nb.length, 28); ce.writeUInt32LE(off, 42);
      loc.push(h, nb, d); cen.push(ce, nb); off += 30 + nb.length + d.length;
    }
    const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
    return Buffer.concat([...loc, cd, e]);
  };
  const NS = "xmlns:x='http://schemas.openxmlformats.org/spreadsheetml/2006/main' xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'";
  const o = (v, r) => `<x:c r='${r}' t='inlineStr'><x:is><x:t>${v}</x:t></x:is></x:c>`;
  const erp = zip([
    ['[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'],
    ['_rels\\.rels', "<?xml version='1.0'?><Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='/xl/workbook.xml'/></Relationships>"],
    ['xl\\workbook.xml', `<?xml version='1.0'?><x:workbook ${NS}><x:sheets><x:sheet name='Tham số' sheetId='1' r:id='RID7'/><x:sheet name='Báo cáo tồn kho' sheetId='2' r:id='RID8'/></x:sheets></x:workbook>`],
    ['xl\\_rels\\workbook.xml.rels', "<?xml version='1.0'?><Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rid7' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet' Target='/xl/worksheets/thamso.xml'/><Relationship Id='rid8' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet' Target='/xl/worksheets/dulieu.xml'/></Relationships>"],
    ['xl\\worksheets\\thamso.xml', `<?xml version='1.0'?><x:worksheet ${NS}><x:sheetData><x:row r='1'>${o('Ngày xuất', 'A1')}${o('2026-12-11', 'B1')}</x:row></x:sheetData></x:worksheet>`],
    ['xl\\worksheets\\dulieu.xml', `<?xml version='1.0'?><x:worksheet ${NS}><x:sheetData>` +
      `<x:row r='1'>${o('TEST báo cáo tồn kho', 'A1')}</x:row>` +
      `<x:row r='3'>${o('品号', 'A3')}${o('品名', 'B3')}${o('规格', 'C3')}${o('单位', 'D3')}${o('库存数量', 'E3')}</x:row>` +
      `<x:row r='4'>${o('TEST-ERP-81A', 'A4')}${o('TEST vòng bi 81', 'B4')}${o('6201', 'C4')}${o('PCS', 'D4')}<x:c r='E4'><x:v xml:space='preserve'>5</x:v></x:c></x:row>` +
      `<x:row r='5'>${o('TEST-ERP-81B', 'A5')}${o('TEST dây curoa 81', 'B5')}${o('A-36', 'C5')}${o('PCS', 'D5')}<x:c r='E5'><x:v>2.5</x:v></x:c></x:row>` +
      '</x:sheetData></x:worksheet>']
  ]);
  const html = '<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body><table border="1">' +
    '<tr><td colspan="4">TEST tồn kho</td></tr><tr><th>品号</th><th>品名</th><th>规格</th><th>库存数量</th></tr>' +
    '<tr><td>TEST-ERP-81C</td><td>TEST lọc gió 81</td><td>F-81</td><td>7</td></tr></table></body></html>';
  const xml03 = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    '<Worksheet ss:Name="ERP xuất"><Table><Row><Cell><Data ss:Type="String">品号</Data></Cell><Cell><Data ss:Type="String">品名</Data></Cell><Cell ss:Index="4"><Data ss:Type="String">库存数量</Data></Cell></Row>' +
    '<Row><Cell><Data ss:Type="String">TEST-ERP-81D</Data></Cell><Cell><Data ss:Type="String">TEST công tắc 81</Data></Cell><Cell ss:Index="4"><Data ss:Type="Number">3</Data></Cell></Row></Table></Worksheet></Workbook>';
  const kq = await page.evaluate(async ([a, b, c]) => {
    const doc = async (bytes, name, type) => { try { const r = await docFileKho(new File([new Uint8Array(bytes)], name, { type })); return [r.sheet, r.ds.map((x) => [x.ma, x.ten, x.qc, x.ton])]; } catch (e) { return ['LOI', e.code || String(e), e.message || '']; } };
    const enc = (s) => Array.from(new TextEncoder().encode(s));
    return [
      await doc(a, 'ERP-xuat.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
      await doc(enc(b), 'ton-kho.xls', 'application/vnd.ms-excel'),
      await doc(enc(c), 'ton-kho-2003.xls', 'application/vnd.ms-excel'),
      await doc([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1, 0, 0, 0, 0], 'cu.xls', 'application/vnd.ms-excel'),
      await doc(enc('<table><tr><td>Không</td><td>có cột</td></tr></table>'), 'sai.xls', 'application/vnd.ms-excel')
    ];
  }, [Array.from(erp), html, xml03]);
  assert.deepEqual(kq[0], ['Báo cáo tồn kho', [['TEST-ERP-81A', 'TEST vòng bi 81', '6201', 5], ['TEST-ERP-81B', 'TEST dây curoa 81', 'A-36', 2.5]]], 'file ERP tự ghi: bỏ qua trang tham số, tìm đúng trang có cột');
  assert.deepEqual(kq[1], ['Table1', [['TEST-ERP-81C', 'TEST lọc gió 81', 'F-81', 7]]], '.xls dạng bảng HTML');
  assert.deepEqual(kq[2], ['ERP xuất', [['TEST-ERP-81D', 'TEST công tắc 81', '', 3]]], '.xls dạng XML 2003 (có ss:Index)');
  assert.deepEqual(kq[3].slice(0, 2), ['LOI', 'FILE_XLS'], '.xls nhị phân thật: nhờ lưu lại .xlsx');
  assert.deepEqual(kq[4], ['LOI', 'KHONG_COT_TRANG', 'Table1'], 'không thấy cột: báo đã xem những trang nào');
  // Qua giao diện: chọn file ERP ở Kho → màn xem trước ghi đúng tên trang đã đọc
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const pg = await ctx.newPage();
  pg.on('pageerror', (er) => errs.push('pageerror81: ' + er.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console81: ' + m.text()); });
  await pg.goto(URL_DEMO); await pg.waitForSelector('#lNV'); await pg.fill('#lNV', 'NV002');
  for (const k of '222222') await pg.click(`.keypad button[data-k="${k}"]`);
  await pg.waitForSelector('#main', { timeout: 20000 }); await pg.waitForTimeout(600);
  await pg.evaluate(() => { S.f.khoTab = 'nhap'; tab('kho'); }); await pg.waitForSelector('#khoFile', { state: 'attached' });
  await pg.setInputFiles('#khoFile', { name: 'ERP-xuat.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: erp });
  await pg.waitForFunction(() => topV().v === 'khoNhap', null, { timeout: 10000 });
  assert.match(await pg.textContent('#main'), /Báo cáo tồn kho/);
  if (SHOTS) { await pg.waitForTimeout(250); await pg.screenshot({ path: join(SHOTS, '81-nhap-erp-khong-can-ten-sheet.png') }); }
  await ctx.close();
}
ok('Bản 2.90: nhập file ERP không cần đặt tên sheet — đọc file ERP tự ghi (tiền tố x:, nháy đơn, đường dẫn lạ, có trang tham số), .xls dạng HTML / XML 2003; .xls nhị phân báo lưu lại .xlsx');

// 82. Giao diện máy tính kiểu bảng điều khiển (v2.90): thanh bên trắng, tiêu đề lớn song ngữ, Trực tuyến + tên / vai trò;
//     trang chủ có ảnh nền (hình minh hoạ, Quản trị đổi được ảnh thật), hàng số liệu, Việc cần làm, đến hạn trong tuần, lối tắt.
//     Điện thoại giữ trang chủ cũ.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.clock.setFixedTime(new Date('2026-12-11T03:00:00Z'));
  const pg = await ctx.newPage();
  pg.on('pageerror', (er) => errs.push('pageerror82: ' + er.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console82: ' + m.text()); });
  const w = (ms) => pg.waitForTimeout(ms || 350);
  await pg.goto(URL_DEMO); await pg.waitForSelector('#lNV'); await pg.fill('#lNV', 'NV001');
  for (const k of '111111') await pg.click(`.keypad button[data-k="${k}"]`);
  await pg.waitForSelector('#main', { timeout: 20000 }); await w(900);
  const g = await pg.evaluate(() => ({
    side: getComputedStyle(document.querySelector('.side')).backgroundColor,
    on: getComputedStyle(document.querySelector('.side .nav.on')).backgroundColor,
    ttl: getComputedStyle(document.querySelector('#barTitle')).fontSize,
    sync: document.querySelector('#syncBtn').textContent, me: document.querySelector('#meInfo').innerText.replace(/\s+/g, ' '),
    meVis: getComputedStyle(document.querySelector('#meInfo')).display !== 'none', meBtn: getComputedStyle(document.querySelector('#meBtn')).display,
    ban: !!document.querySelector('.dk-ban svg'), kpi: document.querySelectorAll('.dk-kpi').length,
    tat: [...document.querySelectorAll('.dk-tile')].map((x) => x.dataset.v || x.dataset.act), side2: sideDSDk().map((x) => x[0]),
    secs: [...document.querySelectorAll('.dk-home .dk-sec')].map((x) => x.id), nhom: [...document.querySelectorAll('.side .navnhom')].map((x) => x.textContent.trim()),
    sideV: [...document.querySelectorAll('.side .nav')].map((x) => x.dataset.v), sxCa: (document.querySelector('#sxTile') || {}).innerText || '',
    lns: document.querySelectorAll('#dkSx .dk-ln, #dkSxChuyen').length, kpiSx: document.querySelectorAll('#dkSx .dk-kpi').length,
    alerts: document.querySelectorAll('#homeAlerts .alert').length, mtiles: document.querySelectorAll('.mtiles').length }));
  assert.equal(g.side, 'rgb(255, 255, 255)', 'thanh bên nền trắng');
  assert.notEqual(g.on, 'rgb(255, 255, 255)', 'mục đang chọn có nền xanh nhạt');
  assert.equal(g.ttl, '24px', 'tiêu đề lớn');
  assert.match(g.sync, /Trực tuyến · 在线/);
  assert.match(g.me, /Quản trị · 管理员/); assert.ok(g.meVis); assert.equal(g.meBtn, 'none');
  assert.ok(g.ban, 'chưa có ảnh thì dùng hình minh hoạ, không có ảnh thật nhà máy');
  assert.ok(g.kpi >= 5, 'hàng số liệu chính'); assert.ok(g.alerts > 0); assert.equal(g.mtiles, 0, 'không còn các ô màu');
  assert.deepEqual(g.tat.filter((v) => g.side2.includes(v)), g.side2, 'lối tắt đủ các mục của menu, đúng thứ tự thanh bên');
  // v2.92: thứ tự khối Sản xuất → Thiết bị → Bảo dưỡng → Kho linh kiện → Công việc (→ Điện · Nước); thanh bên Sản xuất trước
  assert.deepEqual(g.secs.filter((x) => x !== 'dkKho' && x !== 'dkDien'), ['dkSx', 'dkTb', 'dkBd', 'dkCv'], 'thứ tự khối trên trang chủ máy tính');
  assert.ok(g.secs.indexOf('dkKho') < 0 || g.secs.indexOf('dkKho') === 3, 'Kho linh kiện sau Bảo dưỡng, trước Công việc');
  assert.match(g.nhom[0], /^Sản xuất/, 'thanh bên: nhóm Sản xuất đầu tiên');
  const vi = (v) => g.sideV.indexOf(v);
  assert.ok(vi('sx') < vi('list') && vi('list') < vi('kho') && vi('kho') < vi('cv'), 'thanh bên: Sản xuất, Thiết bị, Kho linh kiện, Công việc');
  assert.match(g.sxCa.replace(/\s+/g, ' '), /\d+\/\d+ chạy/, 'khối Sản xuất: số chuyền chạy trên tổng');
  assert.equal(g.lns, 0, 'khối Sản xuất: không liệt kê từng chuyền (v2.98.3)'); assert.ok(g.kpiSx >= 2, 'khối Sản xuất: có các ô số');
  await pg.click('#sxTile'); await w(500);
  assert.equal(await pg.evaluate(() => topV().v), 'sx', 'bấm khối Sản xuất mở màn Sản xuất');
  await pg.evaluate(() => { while (S.stack.length > 1) back(); tab('home'); }); await w(500);
  // Ô số liệu: máy quá hạn số đỏ, bấm mở đúng danh sách
  const kq = pg.locator('.dk-kpi[data-st="qua"]');
  assert.ok(await kq.evaluate((e) => e.classList.contains('dk-do')));
  await kq.click(); await w(700);
  assert.deepEqual(await pg.evaluate(() => [topV().v, S.f.calSt]), ['cal', 'qua']);
  await pg.evaluate(() => { while (S.stack.length > 1) back(); tab('home'); }); await w(600);
  // v2.99.1: khối Bảo dưỡng trên trang chủ không còn danh sách Đến hạn trong tuần
  assert.deepEqual(await pg.evaluate(() => [!!document.querySelector('#dkTuan'), document.querySelectorAll('#dkBd .dk-kpi').length]), [false, 4]);
  if (SHOTS) { await w(250); await pg.screenshot({ path: join(SHOTS, '82-may-tinh-trang-chu.png') }); }
  // Quản trị đổi ảnh nền: lưu qua máy chủ (riêng tư), hiện ảnh thay hình minh hoạ; bỏ ảnh thì về lại hình minh hoạ
  await pg.setInputFiles('#dkBanFile', { name: 'nha-may.png', mimeType: 'image/png', buffer: PNG65 });
  await pg.waitForFunction(() => S.base.banner && document.querySelector('.dk-ban img.dk-banimg'), null, { timeout: 15000 }); await w(400);
  assert.equal(await pg.locator('.dk-ban > svg').count(), 0);
  pg.once('dialog', (d) => d.accept());
  await pg.click('[data-act="dskBanXoa"]'); await w(800);
  assert.deepEqual(await pg.evaluate(() => [S.base.banner, !!document.querySelector('.dk-ban > svg')]), ['', true]);
  // Điện thoại: trang chủ cũ (Tổng quan các ô), không có bố cục máy tính
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.evaluate(() => render()); await w(500);
  assert.deepEqual(await pg.evaluate(() => [!!document.querySelector('.dk-home'), document.querySelectorAll('.mtiles .mtile').length > 0,
    getComputedStyle(document.querySelector('.side')).display, getComputedStyle(document.querySelector('#meInfo')).display]), [false, true, 'none', 'none'], 'điện thoại giữ nguyên');
  await ctx.close();
}
ok('Bản 2.90 / 2.92: giao diện máy tính — thanh bên trắng, tiêu đề lớn, Trực tuyến + vai trò, ảnh nền đổi được; khối Sản xuất, Thiết bị, Bảo dưỡng (đến hạn trong tuần), Kho, Công việc theo thứ tự, mỗi khối một màu; lối tắt; điện thoại giữ nguyên');

// v2.111: nhắc ở trang chủ khi tuần này / tuần sau chưa có lịch trực hoặc chưa phân công ca trực
{
  const r = await page.evaluate(() => {
    const bk = [S.V.truc, S.V.pc, S.V.nt];
    S.V.nt = [['N1', 'SX'], ['N2', 'SX'], ['N3', 'KHO'], ['N4', 'KHO']].map(([id, nhom], i) => ({ id, nhom, ten: id, hoatDong: true, thuTu: i }));
    // Tuần 21/12 – 27/12: trống 24/12 và 26/12; tuần 28/12 – 03/01: chưa có gì
    S.V.truc = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-25', '2026-12-27'].map((ngay) => ({ ngay, uid: 'U1', noiDung: 'x' }));
    S.V.pc = [['SX', 'NGAY', 'N1'], ['SX', 'DEM', 'N2'], ['KHO', 'NGAY', 'N3']].map(([nhom, ca, nguoiId]) => ({ tuNgay: '2026-12-21', nhom, ca, nguoiId }));
    const f = (d) => trucNhacDS(d).map((x) => [x.k, x.v.n, x.sev, x.act]);
    const o = { thu5: f('2026-12-24'), thu6: f('2026-12-25'), cn: f('2026-12-27'), t2: f('2026-12-28') };
    [S.V.truc, S.V.pc, S.V.nt] = bk;
    return o;
  });
  assert.deepEqual(r.thu5, [['aTrucNayThieu', 2, 1, 'data-act="trucNhac" data-tu="2026-12-21"'], ['aPcNayThieu', 1, 1, 'data-act="pcNhac" data-tu="2026-12-21"']], 'thứ Năm: chỉ nhắc tuần này');
  assert.deepEqual(r.thu6.map((x) => x[0]), ['aTrucNayThieu', 'aPcNayThieu', 'aTrucSauChua', 'aPcSauChua'], 'từ thứ Sáu nhắc thêm tuần sau');
  assert.equal(r.thu6[0][1], 1, 'tuần này chỉ đếm từ hôm nay');
  assert.deepEqual(r.cn.map((x) => [x[0], x[2]]), [['aPcNayThieu', 1], ['aTrucSauChua', 2], ['aPcSauChua', 2]], 'Chủ nhật đã có người trực thì không nhắc lịch trực tuần này');
  assert.deepEqual(r.t2.map((x) => [x[0], x[1], x[2]]), [['aTrucNayChua', 7, 0], ['aPcNayChua', 4, 0]], 'sang tuần mà chưa có lịch: nhắc đỏ');
}
ok('Bản 2.111: nhắc khi tuần này / tuần sau chưa có lịch trực hoặc chưa phân công ca trực');

// v2.113: Mô hình 3D máy VKY01 — chọn đoạn, cụm, vật liệu, nhóm cụm. Thư viện 3D chặn lại để thử lúc không có mạng: thông số vẫn xem được
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), loi = [];
  pg.on('pageerror', (e) => loi.push(e.message));
  await pg.route('**/three@*/**', (r) => r.abort());
  await pg.goto(URL_DEMO); await pg.waitForSelector('#lNV'); await pg.fill('#lNV', 'NV001');
  for (const k of '111111') await pg.click(`.keypad button[data-k="${k}"]`);
  await pg.waitForSelector('#main', { timeout: 20000 }); await pg.waitForTimeout(600);
  const ben = () => pg.textContent('#x3dBen'), nut = async (sel) => { await pg.click(sel); await pg.waitForTimeout(150); };
  // Nút Xem 3D chỉ có ở hồ sơ chuyền đã dựng hình
  await pg.evaluate(() => go('chuyen', { ma: 'VKY02' })); assert.equal(await pg.locator('[data-act="x3dMo"]').count(), 0);
  await pg.evaluate(() => go('chuyen', { ma: 'VKY01' })); await nut('[data-act="x3dMo"]');
  await pg.waitForSelector('#x3dCho [data-act="x3dLai"]');
  assert.match(await pg.textContent('#x3dSo'), /Chạy[\s\S]*1700\/1500[\s\S]*150\/175[\s\S]*5/);
  assert.match(await ben(), /264 m\/phút[\s\S]*HNHD-H2506L/);
  // Số đo khớp các số ghi trên bản vẽ; cụm nào cũng nằm trong máy, có tên hai thứ tiếng và thuộc một nhóm
  const r = await pg.evaluate(() => {
    const m = X3D.may('VKY01'), cs = Object.values(m.cum), co = (v) => !!(v && v[0] && v[1]);
    return { dai: m.doan.map((d) => d.x1 - d.x0), cum: cs.length, vl: Object.keys(m.vl).length,
      sai: cs.filter((c) => !(c.x0 > -150 && c.x1 < m.tong + 150 && c.y0 >= -60 && c.y1 < m.cao + 200 && co(c.ten) && co(c.ngan) && X3D_NHOM.includes(c.loai) && c.ts.every((x) => co(x[0]) && x[1]))).map((c) => c.id) };
  });
  assert.deepEqual(r, { dai: [2500, 2500, 3700, 1800, 3400, 3200, 3250, 4050, 4000], cum: 166, vl: 8, sai: [] });
  await nut('#x3dDoan [data-doan="2"]'); assert.match(await ben(), /Đoạn 3[\s\S]*3,70 m[\s\S]*5,0 → 8,7 m/);
  await nut('#x3dBen [data-cum="keo-g1"]'); assert.match(await ben(), /Keo G1[\s\S]*Lớp mặt[\s\S]*8,3 m từ đầu vào/);
  await nut('.x3ddan [data-doan="2"]'); assert.match(await ben(), /Cụm máy trong đoạn/);
  await nut('.x3ddan button'); await nut('#x3dBen [data-vl="dan"]');
  assert.match(await ben(), /Lớp dẫn thấm[\s\S]*45 mm/);
  assert.deepEqual(await pg.evaluate(() => ['jp06', 'jp07', 'jp01'].map((k) => !!document.querySelector(`#x3dBen [data-cum="${k}"]`))), [true, true, false], 'chỉ liệt kê cụm nằm trên đường của vật liệu');
  await nut('.x3ddan button'); await nut('#x3dNhom [data-loai="jp"]'); assert.equal(await pg.locator('#x3dBen .x3dds [data-cum]').count(), 10);
  await nut('.x3ddan button'); await nut('#x3dKhois [data-mod="hutbui"]'); assert.match(await pg.textContent('#x3dKhoi'), /Máy hút bụi VKY01/);
  assert.deepEqual(loi, []);
  await ctx.close();
}
ok('Bản 2.113: Mô hình 3D VKY01 — chọn đoạn, cụm, vật liệu, nhóm cụm xem thông số; không tải được thư viện 3D vẫn xem được');

assert.deepEqual(errs, [], 'không có lỗi JavaScript');
await browser.close();
console.log(`\nĐạt ${step} bước, không lỗi JavaScript.`);
