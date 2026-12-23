// ===================== Máy 3D · 设备3D — phần dựng hình (v2.113) =====================
// Dựng máy theo số đo lấy từ bản vẽ; không biết gì về dữ liệu app. Màn VIEWS.x3d trong app.html đưa dữ liệu vào bằng X3D.dat().
// Mỗi máy một file khai riêng src/may3d-<mã chuyền>.js, điền vào X3D_MAY; tools/build.mjs ghép tất cả vào app.
// Cần window.THREE (three.js r147) và THREE.OrbitControls đã nạp sẵn.
//
// Trục của máy, đơn vị mm: x dọc máy (nguyên liệu vào ở x = 0), y từ mặt sàn lên, z từ mặt tấm lưng ra phía người vận hành.
// Tâm sản phẩm cách tấm lưng 250 mm (ghi "C250 / 中心250" trên bản vẽ Haina).
const X3D_MAY = {};

const X3D = (function () {
  const RAD = Math.PI / 180, C0 = 250, MM = 0.001;
  const MAU = {
    lung: '#CDD1D4', lung2: '#BFC4C8', cot: '#A3AAB0', noc: '#B6BCC1', be: '#81898F', nhom: '#DDE1E4', thep: '#A2A9AF', thep2: '#B9BFC4', den: '#3A4046', cao: '#474B50',
    xanh: '#2C6BD1', vang: '#E3A41C', cam: '#E27A2B', trang: '#F3F5F6', tu: '#D9DDE0', dai: '#3F7F8A', curoa: '#2D3236', kinh: '#A9C9EE', coc: '#7FB4E8', luc: '#23A455', do: '#D93025'
  };
  const NHAN = '#1F6FEB';
  let T, R, scene, cam, ctl, goc, lopNhan, sun, hemi, may = null, may3 = null, L = {}, nhD = [], nhC = {}, nen = null, vatDai = null, vatDaiMo = null;
  let D = {}, bay = null, chay = 0, cuoi = 0, pha = 0, ban = true, keo = false, bong = false, gon = false, khoa = '', gocNhin = '', chonGoi = null;
  const it = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Bộ chi tiết: mỗi hàm thêm vài khối đơn giản (hộp, trụ, dải) vào danh sách; hop / tru gộp lại vẽ một lần ----------
  // Đoạn tiếp tuyến từ vòng a sang vòng b. r > 0: tâm nằm bên trái hướng đi (quấn ngược kim đồng hồ), r < 0: bên phải, r = 0: điểm gãy.
  function tiep(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), k = Math.max(-1, Math.min(1, (a[2] - b[2]) / (d || 1))), c = Math.sqrt(1 - k * k), ux = dx / (d || 1), uy = dy / (d || 1);
    const tx = c * ux - k * uy, ty = c * uy + k * ux;
    return [[a[0] + a[2] * ty, a[1] - a[2] * tx], [b[0] + b[2] * ty, b[1] - b[2] * tx]];
  }
  // Danh sách lô [x, y, ±r] → đường gấp khúc ôm qua các lô. kin: vòng kín (dây đai)
  function tuyen(ds, kin) {
    const n = ds.length, m = kin ? n : n - 1, seg = [], p = [];
    for (let i = 0; i < m; i++) seg.push(tiep(ds[i], ds[(i + 1) % n]));
    const cung = (q, a, b) => {                                        // cung ôm lô q từ điểm a tới điểm b
      if (!q[2]) return;
      const g0 = Math.atan2(a[1] - q[1], a[0] - q[0]), r = Math.abs(q[2]); let g = Math.atan2(b[1] - q[1], b[0] - q[0]) - g0;
      if (q[2] > 0) while (g < -1e-6) g += 2 * Math.PI; else while (g > 1e-6) g -= 2 * Math.PI;
      if (Math.abs(g) > 6.2) return;
      const k = Math.ceil(Math.abs(g) / 0.26);
      for (let i = 1; i < k; i++) p.push([q[0] + r * Math.cos(g0 + g * i / k), q[1] + r * Math.sin(g0 + g * i / k)]);
    };
    seg.forEach((s, i) => { if (i) cung(ds[i], seg[i - 1][1], s[0]); p.push(s[0], s[1]); });
    if (kin) { cung(ds[0], seg[n - 1][1], seg[0][0]); p.push(seg[0][0].slice()); }
    const o = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.5);
    let s = 0; o.forEach((q, i) => { if (i) s += Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]); q[2] = s; });
    return o;
  }

  function boDo(m) {
    const o = { hop: [], kinh: [], tru: [], tang: [], cuon: [], qhop: [], qtru: [], banh: [], dai: [], sp: [], kep: [], cum: {} };
    let cum = '', vl = '', nenO = 0;
    const doanCua = (x) => { const i = m.doan.findIndex((d) => x < d.x1); return i < 0 ? m.doan.length - 1 : i; };
    const mo = (x0, x1, y0, y1, z1) => { const c = o.cum[cum]; if (!c) return; c.x0 = Math.min(c.x0, x0); c.x1 = Math.max(c.x1, x1); c.y0 = Math.min(c.y0, y0); c.y1 = Math.max(c.y1, y1); c.z1 = Math.max(c.z1, z1); };
    const them = (ds, b, rx, ry) => { b.cum = cum; b.vl = vl; b.nen = nenO; b.d = doanCua(b.x); ds.push(b); mo(b.x - rx, b.x + rx, b.y - ry, b.y + ry, b.z + b.sz / 2); };
    const dir = (g) => [Math.cos(g * RAD), Math.sin(g * RAD)];
    const k = {
      // Cụm máy chọn được: mọi khối dựng trong f thuộc cụm này. ts: thông số [[khoá chữ, giá trị], …]
      cum(id, loai, ngan, ten, ma, ts, f) { o.cum[id] = { id, loai, ngan, ten, ma, ts: ts || [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z1: 0 }; const cu = cum; cum = id; f(); cum = cu; const c = o.cum[id]; c.d = doanCua((c.x0 + c.x1) / 2); },
      // Khung, tấm lưng, bệ: chạm vào thì chọn đoạn
      nen(f) { nenO = 1; f(); nenO = 0; },
      hop(x0, x1, y0, y1, z0, z1, c, kinh) { them(kinh ? o.kinh : o.hop, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, sx: x1 - x0, sy: y1 - y0, sz: z1 - z0, g: 0, c }, (x1 - x0) / 2, (y1 - y0) / 2); },
      // Hộp xoay g độ trong mặt đứng, khai theo tâm
      hopG(x, y, z0, z1, sx, sy, g, c, kinh) { const [a, b] = dir(g).map(Math.abs); them(kinh ? o.kinh : o.hop, { x, y, z: (z0 + z1) / 2, sx, sy, sz: z1 - z0, g: g * RAD, c }, (sx * a + sy * b) / 2, (sx * b + sy * a) / 2); },
      // Thanh nối hai điểm, bề dày trong mặt đứng là day
      thanh(xa, ya, xb, yb, z0, z1, day, c, kinh) { k.hopG((xa + xb) / 2, (ya + yb) / 2, z0, z1, Math.hypot(xb - xa, yb - ya), day, Math.atan2(yb - ya, xb - xa) / RAD, c, kinh); },
      // Trụ có trục vuông góc tấm lưng
      tru(x, y, z0, z1, d, c) { them(d >= 130 ? o.tang : o.tru, { x, y, z: (z0 + z1) / 2, sx: d / 2, sy: d / 2, sz: z1 - z0, tr: 1, c }, d / 2, d / 2); },
      // Trụ nằm trong mặt đứng (thân xi lanh, ống)
      ong(xa, ya, xb, yb, z, d, c) {
        const g = Math.atan2(yb - ya, xb - xa), l = Math.hypot(xb - xa, yb - ya), a = Math.abs(Math.cos(g)), b = Math.abs(Math.sin(g));
        them(d >= 130 ? o.tang : o.tru, { x: (xa + xb) / 2, y: (ya + yb) / 2, z, sx: l, sy: d / 2, sz: d, g, tr: 2, c }, (l * a + d * b) / 2, (l * b + d * a) / 2);
      },
      // Phần quay thấy được: khai toạ độ tương đối so với tâm. chieu 1: ngược kim đồng hồ; n: số miếng một vòng;
      // theo: [tên đoạn đường, góc miếng vào bánh] để má trên bánh khớp với miếng
      quay(x, y, chieu, n, theo) {
        const i = o.banh.push({ x, y, chieu, n, theo }) - 1;
        return {
          hop: (dx, dy, z0, z1, sx, sy, g, c) => o.qhop.push({ i, x: dx, y: dy, z: (z0 + z1) / 2, sx, sy, sz: z1 - z0, g: g * RAD, c, cum, vl, d: doanCua(x) }),
          tru: (dx, dy, z0, z1, d, c) => o.qtru.push({ i, x: dx, y: dy, z: (z0 + z1) / 2, sx: d / 2, sy: d / 2, sz: z1 - z0, tr: 1, c, cum, vl, d: doanCua(x) })
        };
      },
      // Dải mềm qua các lô: vật liệu, băng tải, dây đai. rong: bề rộng, hoặc [z0, z1, z0', z1'] khi bề rộng đổi từ đầu tới cuối dải.
      // u.buoc: một bước sản phẩm dài bao nhiêu mm (để dải chạy khớp sản phẩm), u.im: dải đứng yên (cuộn chờ)
      dai(ds, rong, c, u = {}) {
        const p = tuyen(ds.map((q) => [q[0], q[1], q[2] ? q[2] + Math.sign(q[2]) * (u.hoi || 1.5) : 0]), u.kin), z = u.z || C0, r = rong.length ? rong : [z - rong / 2, z + rong / 2];
        o.dai.push({ p, r: r.length > 2 ? r : r.concat(r), c, cum, vl: u.vl || '', buoc: u.im ? 0 : u.buoc || m.buoc, d: doanCua(p[0][0]) });
        if (!u.vl) p.forEach((q) => mo(q[0], q[0], q[1], q[1], r[1]));
      },

      // --- Chi tiết lặp lại trên máy ---
      // Con lăn dẫn Ø50 trên giá hình viên thuốc, g: hướng của giá (độ)
      lan(x, y, g, l = 150) {
        const [ux, uy] = dir(g), bx = x + 80 * ux, by = y + 80 * uy;
        k.thanh(x, y, bx, by, 0, 14, 50, 'thep'); k.tru(x, y, 0, 14, 50, 'thep'); k.tru(bx, by, 0, 14, 50, 'thep');
        k.tru(x, y, 14, C0 + l / 2 + 9, 17, 'thep'); k.tru(x, y, C0 - l / 2, C0 + l / 2, 50, 'nhom');
      },
      // Lô trơn có gối đỡ
      lo(x, y, d, l = 150, c = 'nhom') { k.tru(x, y, 0, 26, Math.max(66, d * 0.85), 'thep'); k.tru(x, y, 26, C0 + l / 2 + 12, Math.min(36, d * 0.45), 'thep'); k.tru(x, y, C0 - l / 2, C0 + l / 2, d, c); },
      // Lô kéo Ø118 bọc cao su, lô ép Ø100 đẩy bằng xi lanh theo hướng h (độ); e: tâm lô ép nếu lệch
      loKeo(x, y, h, l = 150, e) {
        const [ux, uy] = dir(h), px = e ? e[0] : x + 109 * ux, py = e ? e[1] : y + 109 * uy, a = C0 - l / 2, b = C0 + l / 2, q = (t) => [px + t * ux, py + t * uy];
        k.thanh(x - 80 * ux, y - 80 * uy, ...q(92), 0, 18, 152, 'thep2');
        k.tru(x, y, 18, a - 4, 76, 'den'); k.tru(x, y, a, b, 118, 'cao'); k.tru(x, y, b, b + 14, 42, 'thep'); k.tru(px, py, a, b, 100, 'nhom');
        [[a - 16, a - 4], [b + 4, b + 16]].forEach(([z0, z1]) => k.thanh(px - 24 * ux, py - 24 * uy, ...q(82), z0, z1, 54, 'thep'));
        k.hopG(...q(88), a - 16, b + 16, 22, 78, h, 'thep'); k.hopG(...q(150), C0 - 42, C0 + 42, 102, 74, h, 'xanh'); k.ong(...q(201), ...q(228), C0, 30, 'den');
      },
      // Lô kéo Ø118 với lô ép Ø66 trên tay đòn, chốt tay ở c, xi lanh khí ở phía sau chốt
      loKeoTay(x, y, e, c, l = 150) {
        const a = C0 - l / 2, b = C0 + l / 2, g = Math.atan2(c[1] - y, c[0] - x), ux = Math.cos(g), uy = Math.sin(g);
        k.tru(x, y, 0, 20, 150, 'thep2'); k.tru(x, y, 20, a - 4, 76, 'den'); k.tru(x, y, a, b, 118, 'cao'); k.tru(x, y, b, b + 14, 42, 'thep');
        k.tru(e[0], e[1], a, b, 66, 'cao'); k.tru(c[0], c[1], 0, b + 14, 40, 'thep'); k.tru(c[0], c[1], 0, 22, 90, 'thep2');
        [[a - 15, a - 3], [b + 3, b + 15]].forEach(([z0, z1]) => k.thanh(e[0], e[1], c[0], c[1], z0, z1, 40, 'thep'));
        k.ong(c[0] + 34 * ux, c[1] + 34 * uy, c[0] + 130 * ux, c[1] + 130 * uy, 90, 50, 'xanh'); k.ong(c[0] + 130 * ux, c[1] + 130 * uy, c[0] + 152 * ux, c[1] + 152 * uy, 90, 26, 'den');
      },
      // Tay đòn lực căng: trục ở (x, y), lô Ø38 ở (lx, ly)
      tay(x, y, lx, ly) {
        k.hop(x - 66, x + 66, y + 24, y + 92, 0, 78, 'den'); k.tru(x, y, 0, 70, 107, 'thep'); k.tru(x, y, 70, 166, 60, 'nhom');
        k.thanh(x, y, lx, ly, 148, 163, 30, 'thep'); k.tru(lx, ly, 146, 330, 38, 'nhom');
      },
      // Cụm lọc – giảm áp khí
      frl(...ds) {
        ds.forEach(([x, y]) => {
          k.hop(x - 23, x + 23, y - 36, y + 42, 6, 62, 'trang'); k.hop(x - 52, x + 52, y + 8, y + 22, 22, 44, 'thep'); k.ong(x, y - 36, x, y - 90, 34, 40, 'coc');
          k.ong(x, y + 42, x, y + 68, 34, 34, 'xanh'); k.hop(x - 19, x + 19, y + 98, y + 120, 0, 38, 'den');
        });
      },
      // Khay / tấm che sâu w trên hai giá đỡ
      tam(x0, x1, y, w) {
        k.hop(x0, x1, y - 4, y + 2, 0, w, 'kinh', 1);
        [0.2, 0.8].forEach((t) => { const x = x0 + (x1 - x0) * t; k.hop(x - 24, x + 24, y - 132, y - 10, 0, 12, 'thep'); k.tru(x, y - 32, 12, w * 0.75, 28, 'thep'); });
      },
      // Hộp nút bấm: chạy (xanh), dừng (đỏ)
      nut(...ds) { ds.forEach(([x, y]) => { k.hop(x - 42, x + 42, y - 80, y + 80, 0, 58, 'tu'); k.tru(x, y + 32, 58, 70, 28, 'luc'); k.tru(x, y - 30, 58, 74, 34, 'do'); }); },
      // Mặt bích mô tơ
      moto(...ds) { ds.forEach(([x, y]) => { k.hop(x - 94, x + 94, y - 75, y + 75, 0, 12, 'thep2'); k.hop(x - 47, x + 47, y - 47, y + 47, 12, 74, 'den'); k.tru(x, y, 74, 88, 62, 'thep'); }); },
      quat(x, y, d) { k.tru(x, y, 0, 130, d, 'thep2'); k.tru(x, y, 130, 136, d * 0.74, 'den'); },
      // Miệng hút: thân ống ở (x, y), phễu tới (a, b)
      phieu(x, y, d, a, b, w = 60) { k.tru(x, y, 0, 300, d, 'thep2'); k.tru(x, y, 300, 306, d * 0.7, 'den'); k.thanh(x, y, a, b, 150, 290, w, 'kinh', 1); },
      // Cuộn vật liệu c trên trục xả. chieu: 1 ngược kim đồng hồ, -1 thuận, 0 đứng yên (cuộn chờ)
      cuon(x, y, d, w, c, chieu = 1, lk = 165) {
        k.tru(x, y, 0, 40, lk * 1.15, 'thep2'); k.tru(x, y, 40, C0 - w / 2 - 2, 78, 'thep');
        vl = c; them(o.cuon, { x, y, z: C0, sx: d / 2, sy: d / 2, sz: w, tr: 1, c, q: { chieu, r: d / 2 } }, d / 2, d / 2); vl = '';
        k.tru(x, y, C0 + w / 2, C0 + w / 2 + 10, lk, 'den'); k.tru(x, y, C0 + w / 2 + 10, C0 + w / 2 + 46, 78, 'thep');
        const b = k.quay(x, y, chieu, 2 * Math.PI * (d / 2) / m.buoc); for (let i = 0; i < 3; i++) { const [u, v] = dir(i * 120); b.hop(60 * u, 60 * v, C0 + w / 2 + 10, C0 + w / 2 + 18, 26, 12, i * 120, 'nhom'); }
      },
      // Bộ nối cuộn: hai má kẹp, khe giữa cho vật liệu đi xuống. loai 'A': tấm đứng có hộp trên; 'B': tấm ngang có thanh trượt
      noi(x, y, loai) {
        if (loai === 'A') {
          k.hop(x - 178, x + 178, y - 172, y + 173, 0, 18, 'thep2'); k.hop(x - 183, x + 183, y + 176, y + 254, 0, 330, 'tu');
          [-1, 1].forEach((s) => { k.hop(x + s * 72 - 46, x + s * 72 + 46, y - 60, y + 62, 60, 350, 'den'); k.hop(x + s * 72 - 40, x + s * 72 + 40, y + 62, y + 150, 100, 300, 'xanh'); k.tru(x + s * 28, y + 14, 60, 335, 34, 'nhom'); k.hop(x + s * 28 - 11, x + s * 28 + 11, y - 160, y - 62, 150, 340, 'thep'); k.hop(x + s * 128 - 40, x + s * 128 + 40, y - 40, y + 40, 18, 210, 'thep'); });
        } else {
          k.hop(x - 195, x + 195, y - 160, y + 85, 0, 18, 'thep2'); k.hop(x - 240, x + 240, y - 22, y + 24, 330, 356, 'thep');
          [-1, 1].forEach((s) => { k.hop(x + s * 104 - 66, x + s * 104 + 66, y - 74, y + 74, 40, 330, 'den'); k.hop(x + s * 118 - 40, x + s * 118 + 40, y - 40, y + 44, 330, 372, 'xanh'); k.tru(x + s * 27, y + 74, 60, 335, 34, 'nhom'); k.hop(x + s * 32 - 8, x + s * 32 + 8, y - 70, y + 50, 150, 340, 'nhom'); });
        }
      },
      // Giàn trữ kiểu tay đòn: 11 lô cố định chéo, 10 lô trên tay treo ở (x, y). s = 1: lô cố định bên trái, xi lanh bên phải
      gianTay(x, y, s) {
        k.hop(x - 107, x + 107, y - 410, y + 82, 0, 24, 'thep2'); [-1, 1].forEach((t) => k.hop(x + t * 92 - 14, x + t * 92 + 14, y - 410, y + 82, 24, 120, 'thep'));
        k.tru(x, y, 24, 150, 118, 'den'); k.tru(x, y, 150, 366, 78, 'nhom');
        [[150, 162], [338, 350]].forEach(([a, b]) => { k.hop(x - 38, x + 38, y - 500, y + 40, a, b, 'thep'); k.hop(x - 22, x + 22, y - 1218, y - 500, a, b, 'thep'); k.thanh(x - s * 380, y - 460, x - s * 712, y - 1068, a, b, 46, 'thep2'); });
        for (let i = 0; i < 10; i++) k.tru(x, y - 1194 + i * 64.8, 162, 338, 43, 'nhom');
        for (let i = 0; i < 11; i++) { const u = x - s * (723 - 32.6 * i), v = y - 1046 + 56 * i; k.tru(u, v, 162, 338, 43, 'nhom'); if (i % 5 === 0) k.tru(u, v, 0, 162, 30, 'thep'); }
        k.ong(x + s * 6, y - 286, x + s * 232, y - 262, 200, 24, 'nhom'); k.ong(x + s * 232, y - 262, x + s * 612, y - 256, 200, 78, 'xanh'); k.hop(x + s * 632 - 26, x + s * 632 + 26, y - 292, y - 220, 0, 230, 'thep');
      },
      // Trạm hai lô chồng (dao / ép): yt, yd tâm lô trên, dưới. u: { w: bề rộng khung, y0, y1: chân và đỉnh khung, xl: đỉnh xi lanh, d: đường kính lô, dao: số gờ nổi }
      tram(x, yt, yd, u) {
        const w = u.w / 2, d = u.d || 168;
        k.hop(x - w - 42, x + w + 42, u.y0, u.y0 + 46, 20, 480, 'be'); k.hop(x - w, x + w, u.y1 - 52, u.y1, 30, 470, 'be');
        [[44, 92], [408, 456]].forEach(([a, b]) => {
          [-1, 1].forEach((s) => k.hop(x + s * (w - 18) - 18, x + s * (w - 18) + 18, u.y0 + 46, u.y1 - 52, a, b, 'thep'));
          [yt, yd].forEach((y) => { k.hop(x - w + 38, x + w - 38, y - 62, y + 62, a + 5, b - 5, 'thep2'); if (a > 200) k.tru(x, y, b - 5, b + 4, 96, 'den'); });
        });
        [[yt, -1], [yd, 1]].forEach(([y, c]) => {
          k.tru(x, y, -40, 474, 56, 'thep'); k.tru(x, y, 96, 404, d, 'nhom'); [104, 380].forEach((z) => k.tru(x, y, z, z + 16, d + 7, 'thep'));
          const q = k.quay(x, y, c, 3); for (let i = 0; i < (y === yt ? 3 : 0); i++) { const [p, r] = dir(i * 120); q.hop(p * d / 2, r * d / 2, 190, 310, 5, 100, i * 120, 'den'); }
        });
        k.hop(x - 58, x + 58, u.y1, u.xl, 130, 370, 'xanh'); k.hop(x - 22, x + 22, 0, u.y0, 225, 285, 'be'); k.hop(x - 60, x + 60, 0, 14, 195, 315, 'be');
      },
      // Bánh chuyển Ø d có n má hút, quay chiều c
      banh(x, y, d, n, c, theo, rong = 190) {
        const r = d / 2, a = C0 - rong / 2, b = C0 + rong / 2, q = k.quay(x, y, c, n, theo);
        k.tru(x, y, 0, 60, d * 0.55, 'thep2'); k.tru(x, y, 60, a, 110, 'thep'); k.tru(x, y, a, b, d - 16, 'thep2'); k.tru(x, y, b, b + 8, d * 0.72, 'nhom'); k.tru(x, y, b + 8, b + 30, 100, 'thep');
        for (let i = 0; i < n; i++) { const g = (i + 0.5) * 360 / n, [u, v] = dir(g); q.hop(u * (r - 4), v * (r - 4), a + 4, b - 4, 8, 2 * Math.PI * r / n * 0.86, g, 'cao'); }
        for (let i = 0; i < 6; i++) { const [u, v] = dir(i * 60); q.tru(u * d * 0.27, v * d * 0.27, b + 8, b + 14, d * 0.075, 'den'); }
      },
      // Dây đai kín qua các puly [x, y, d]; s = -1: chạy thuận kim đồng hồ (mặt trên sang phải), 1: ngược lại
      dayDai(ds, s, w, z, c = 'curoa', buoc) { k.dai(ds.map((p) => [p[0], p[1], s * p[2] / 2]), w, c, { kin: 1, z, buoc }); },
      // Băng tải: puly theo thứ tự băng chạy (d < 0: lô tì mặt ngoài, vẽ riêng; d >= 100: lô kéo, vẽ riêng), s như trên, w: bề rộng; hut: tâm các hộp hút chân không [x, y, góc]; khung: thanh thân băng [xa, ya, xb, yb, dày]
      bang(ds, s, w, u = {}) {
        k.dayDai(ds, s, w, C0, u.c || 'dai', u.buoc);
        const a = C0 - w / 2, b = C0 + w / 2;
        ds.forEach(([x, y, d]) => { if (d > 0 && d < 100) { k.tru(x, y, a - 4, b + 4, d, 'nhom'); k.tru(x, y, 0, b + 22, Math.min(26, d * 0.5), 'thep'); } });
        if (u.khung) { const [x0, y0, x1, y1, h] = u.khung; [[a - 14, a - 4], [b + 4, b + 14]].forEach(([p, q]) => k.thanh(x0, y0, x1, y1, p, q, h, 'thep2')); k.thanh(x0, y0, x1, y1, a, b, h * 0.45, 'thep'); }
        (u.hut || []).forEach(([x, y, g]) => { k.hopG(x, y, a - 60, b + 26, 122, 52, g || 0, 'thep'); k.hopG(x, y, b + 26, b + 32, 82, 26, g || 0, 'den'); k.tru(x, y, 0, a - 60, 76, 'den'); });
        (u.goi || []).forEach(([x, y]) => { k.hop(x - 36, x + 36, y - 52, y + 52, 0, 70, 'thep'); k.tru(x, y - 90, 0, 60, 40, 'den'); });
      },
      // Đầu băng tải: puly nhỏ ở (x, y) trên tay xoay có gốc ở (a, b)
      dau(x, y, a, b) { [[176, 188], [312, 324]].forEach(([p, q]) => k.thanh(x, y, a, b, p, q, 34, 'thep')); k.tru(a, b, 0, 330, 40, 'thep'); k.tru(a, b, 324, 346, 84, 'thep2'); },
      // Lô căng Ø72 trong hộp trượt 225 × 75, g: hướng từ hộp ra lô (độ)
      cang(x, y, g = 0, l = 150) {
        const [u, v] = dir(g), a = C0 - l / 2, b = C0 + l / 2, X = x - 58 * u, Y = y - 58 * v;
        k.hopG(X, Y, 0, a - 22, 190, 56, g, 'thep'); [[a - 22, a - 10], [b + 10, b + 22]].forEach(([p, q]) => k.hopG(X, Y, p, q, 225, 75, g, 'thep2'));
        k.tru(x, y, a - 10, b + 10, 72, 'nhom'); k.ong(X - 104 * u, Y - 104 * v, X + 4 * u, Y + 4 * v, C0, 46, 'xanh');
      },
      // Giá đỡ thân băng: khối kẹp và trục ren, h = 1 nằm phía trên mặt y, -1 nằm phía dưới
      gia(x, y, h) {
        const c = (a, b) => [Math.min(y + h * a, y + h * b), Math.max(y + h * a, y + h * b)];
        k.hop(x - 37, x + 37, ...c(0, 69), C0 - 60, C0 + 60, 'thep2'); k.ong(x, y + h * 69, x, y + h * 124, C0, 20, 'thep'); k.hop(x - 30, x + 30, ...c(88, 108), 0, C0 + 30, 'thep');
      },
      // Camera: hộp máy ảnh 84 × 212 tâm (x, y), ngàm điện phía t (±1), đèn dài 145 tâm (xd, yd), hộp nhỏ phía bên kia dải ở (xn, yn). hai: đèn chia hai thanh hai bên dải
      camera(x, y, t, xd, yd, xn, yn, hai) {
        const h = Math.sign(yd - y);
        k.hop(x - 42, x + 42, y - 106, y + 106, C0 - 48, C0 + 48, 'trang'); k.hop(x + t * 66 - 24, x + t * 66 + 24, y - 84, y + 66, C0 - 24, C0 + 24, 'den'); k.tru(x, y - h * 40, 0, C0 - 48, 34, 'thep'); k.ong(x, y + h * 106, x, y + h * 130, C0, 48, 'den');
        (hai ? [[C0 - 128, C0 - 92], [C0 + 92, C0 + 128]] : [[C0 - 78, C0 + 78]]).forEach(([a, b]) => k.hop(xd - 73, xd + 73, yd - 25, yd + 25, a, b, 'tu')); [-58, 58].forEach((u) => k.tru(xd + u, yd, 0, C0 - (hai ? 128 : 78), 16, 'thep'));
        k.hop(xn - 36, xn + 36, yn - 24, yn + 24, C0 - 46, C0 + 46, 'den'); k.tru(xn, yn, 0, C0 - 46, 20, 'thep');
      },
      // Bộ chỉnh lệch biên: hai lô trên Ø58 cách nhau 168 mm, tâm x, cao y; thân và mô tơ ở dưới
      lech(x, y, l = 172) {
        const a = C0 - l / 2, b = C0 + l / 2;
        k.hop(x - 105, x + 105, y - 228, y - 34, 0, 18, 'thep2'); k.hop(x - 62, x + 62, y - 172, y - 44, 18, 210, 'cam'); k.hop(x - 44, x + 44, y - 156, y - 62, 210, 226, 'den'); k.tru(x - 78, y - 112, 18, 90, 48, 'thep');
        [[a - 14, a], [b, b + 14]].forEach(([p, q]) => k.hop(x - 118, x + 118, y - 28, y + 28, p, q, 'cam'));
        [-84, 84].forEach((s) => { k.tru(x + s, y, a, b, 58, 'nhom'); k.hop(x + s * 1.02 - 14, x + s * 1.02 + 14, y - 205, y - 168, 60, b - 16, 'den'); }); k.hop(x - 40, x + 40, y - 34, y - 22, 60, 160, 'thep');
      },
      // Cụm keo: bơm Ø153 ở b, vòng luồn ống keo Ø107 ở l, đầu keo 124 × 98 tâm s = [x, y, hướng miệng keo (độ)]
      keo(b, l, s) {
        const [u, v] = dir(s[2]);
        k.hop(b[0] - 157, b[0] + 157, b[1] - 160, b[1] - 29, 0, 12, 'thep2'); [-45, 45].forEach((t) => k.hop(b[0] + t - 14, b[0] + t + 14, b[1] - 145, b[1] - 80, 12, 40, 'thep'));
        k.tru(b[0], b[1], 0, 26, 153, 'thep2'); k.tru(b[0], b[1], 26, 160, 124, 'den'); k.hop(b[0] - 46, b[0] + 46, b[1] - 34, b[1] + 34, 160, 236, 'vang');
        l.forEach(([x, y]) => { k.tru(x, y, 0, 24, 107, 'thep2'); k.tru(x, y, 24, 28, 72, 'den'); k.thanh(x, y, b[0] + (x < b[0] ? -50 : 50), b[1] - 40, 28, 62, 34, 'den'); });
        k.hopG(s[0], s[1], 170, 330, 124, 98, s[2], 'vang'); k.hopG(s[0] + 71 * u, s[1] + 71 * v, 182, 318, 18, 42, s[2], 'thep'); k.hopG(s[0] - 80 * u, s[1] - 80 * v, 195, 305, 36, 56, s[2], 'den'); k.tru(s[0] - 20 * u, s[1] - 20 * v, 0, 170, 44, 'thep');
        k.thanh(b[0], b[1], s[0] - 92 * u, s[1] - 92 * v, 200, 226, 26, 'den');
      },
      // Miếng chạy theo đường p. buoc: khoảng cách hai miếng; kt: [dài dọc đường, dày, rộng]; u.z: tâm theo bề sâu; u.noi: nhô khỏi đường;
      // u.xoay [đầu, cuối]: độ xoay quanh trục vuông góc mặt dải; u.dau: bắt đầu một luồng mới; u.ten: đặt tên đoạn;
      // u.gap [tên đoạn, x]: luồng phụ, tới cuối đường thì gặp đúng miếng của đoạn đó tại x.
      // u.theo: không phải sản phẩm mà là má kẹp của máy, chạy cùng nhịp với đoạn có tên đó
      sanPham(p, buoc, kt, c, u = {}) { (u.theo ? o.kep : o.sp).push({ p: tuyen(p), buoc, kt, c, z: u.z || C0, noi: u.noi || 0, xoay: u.xoay, dau: !!u.dau, gap: u.gap, ten: u.ten, theo: u.theo, d: doanCua(p[0][0]), cum, vl: '' }); }
    };
    m.dung(k);
    Object.values(o.cum).forEach((c) => { c.vl = Object.keys(m.vl).filter((v) => c.ts.some((r) => r[1] === m.vl[v].ten)); });   // cụm nằm trên đường của vật liệu nào
    // Nối nhịp: miếng rời đoạn trước đúng lúc vào đoạn sau; má kẹp và bánh quay khớp với miếng nằm trên nó
    let l = 0; const ten = {};
    const toi = (s, x) => { const i = Math.max(1, s.p.findIndex((q) => q[0] >= x)), a = s.p[i - 1], b = s.p[i]; return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); };
    o.sp.forEach((s) => {
      s.l = s.p[s.p.length - 1][2]; if (s.dau) l = 0; if (s.gap) { const t = ten[s.gap[0]]; l = t.lech + toi(t, s.gap[1]) / t.buoc - s.l / s.buoc; }
      s.lech = l; l += s.l / s.buoc; if (s.ten) ten[s.ten] = s;
    });
    o.kep.forEach((s) => { s.l = s.p[s.p.length - 1][2]; s.lech = ten[s.theo].lech; });
    o.banh.forEach((w) => { w.g0 = w.theo ? w.theo[1] * RAD - (w.chieu * ten[w.theo[0]].lech + 0.5) * 2 * Math.PI / w.n : 0; });
    return o;
  }

  // ---------- Khung cảnh ----------
  function khoiTao() {
    T = window.THREE; T.ColorManagement.legacyMode = false;
    goc = document.createElement('div'); goc.className = 'x3dgoc';
    R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = T.sRGBEncoding; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    goc.appendChild(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
    lopNhan = document.createElement('div'); lopNhan.className = 'x3dnhan'; goc.appendChild(lopNhan);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, 0.3, 160);
    hemi = new T.HemisphereLight('#FFFFFF', '#8D97A3', 0.22); scene.add(hemi);
    sun = new T.DirectionalLight('#FFF8EE', 0.4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; scene.add(sun, sun.target);
    scene.environment = moiTruong();
    taoCtl();
    // Chạm (không kéo) → chọn cụm / vật liệu / đoạn
    let d = null;
    R.domElement.addEventListener('pointerdown', (e) => { d = d ? { huy: 1 } : { x: e.clientX, y: e.clientY }; });
    R.domElement.addEventListener('pointercancel', () => { d = null; keo = false; });
    window.addEventListener('pointerup', (e) => {
      const b = d; d = null;
      if (!b || b.huy || !R || e.target !== R.domElement || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 7) return;
      const k = trung(e.clientX, e.clientY); if (chonGoi && k) chonGoi(k);
    });
    // Mất WebGL (iPhone thu hồi bộ nhớ khi app nằm nền): dựng lại từ đầu ở lần gắn sau
    R.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const cha = goc && goc.parentNode; huy(); if (cha) cha.dispatchEvent(new CustomEvent('x3dmat', { bubbles: true })); });
    if (window.ResizeObserver) new ResizeObserver(() => { if (doCo()) { canh(false); ve(); } }).observe(goc);
    document.addEventListener('visibilitychange', () => hen());
  }
  // Phòng sáng nhẹ để kim loại có ánh, dựng ngay trong máy nên không phải tải ảnh
  function moiTruong() {
    const s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1), rac = [g];
    const tam = (x, y, z, a, b, c, sang) => { const v = new T.MeshBasicMaterial({ color: new T.Color(sang, sang, sang), side: T.DoubleSide }), q = new T.Mesh(g, v); q.position.set(x, y, z); q.scale.set(a, b, c); s.add(q); rac.push(v); };
    tam(0, 0, 0, 20, 12, 20, 0.62); tam(0, -5.8, 0, 19, 0.2, 19, 0.35); tam(-4, 5.6, 2, 3, 0.2, 14, 3.2); tam(4, 5.6, 2, 3, 0.2, 14, 3.2); tam(0, 1, 9.6, 14, 3, 0.2, 1.5);
    const p = new T.PMREMGenerator(R), e = p.fromScene(s, 0.035).texture; p.dispose(); rac.forEach((x) => x.dispose()); return e;
  }
  function taoCtl() {
    const cu = ctl && ctl.target; if (ctl) ctl.dispose();
    ctl = new T.OrbitControls(cam, R.domElement); keo = false; if (cu) ctl.target.copy(cu);
    ctl.enableDamping = false; ctl.maxPolarAngle = 1.565; ctl.screenSpacePanning = true; ctl.zoomSpeed = 1.2; cheDo();
    ctl.addEventListener('change', () => { giu(); ban = true; hen(); });
    ctl.addEventListener('start', () => { bay = null; keo = true; });
    ctl.addEventListener('end', () => { keo = false; });
    if (cu) ctl.update();
  }
  // Nhìn thẳng: kéo là trượt dọc máy như xem bản vẽ; bình thường kéo là xoay
  // Ống kính dài (góc nhìn 8°) cho gần giống hình chiếu trên bản vẽ; đổi ống kính thì lùi máy quay để hình không giật.
  function cheDo() {
    if (!ctl) return; const p = !!D.thang, f = p ? 8 : 26;
    if (cam.fov !== f) { const k = Math.tan(cam.fov * RAD / 2) / Math.tan(f * RAD / 2); cam.position.sub(ctl.target).multiplyScalar(k).add(ctl.target); cam.fov = f; cam.near = p ? 2 : 0.3; cam.far = p ? 700 : 160; cam.updateProjectionMatrix(); }
    ctl.minDistance = p ? 4 : 1; ctl.maxDistance = p ? 500 : 90; ctl.enableRotate = !p; ctl.mouseButtons.LEFT = p ? T.MOUSE.PAN : T.MOUSE.ROTATE; ctl.touches.ONE = p ? T.TOUCH.PAN : T.TOUCH.ROTATE;
    if (L.thuoc) { const h = L.thuoc.geometry.parameters.height; nen.visible = !p; L.thuoc.rotation.x = p ? 0 : -Math.PI / 2; L.thuoc.position.set(may.dai0 / 2, p ? -h / 2 - 30 : 2, p ? 130 : 1450); }
  }
  // Không để kéo lạc ra ngoài máy
  function giu() {
    if (!may) return; const t = ctl.target, v = new T.Vector3(Math.min(may.tong * MM + 0.5, Math.max(-0.5, t.x)), Math.min(may.cao * MM + 0.2, Math.max(0, t.y)), Math.min(1.2, Math.max(-1, t.z))).sub(t);
    if (v.lengthSq() > 1e-9) { t.add(v); cam.position.add(v); }
  }
  function don() { if (may3) { scene.remove(may3); may3.traverse((m) => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach((v) => { if (v.map) v.map.dispose(); v.dispose(); }); if (m.isInstancedMesh) m.dispose(); }); may3 = null; } L = {}; }
  function huy() { if (ctl) ctl.dispose(); if (R) R.dispose(); if (goc) goc.remove(); R = goc = scene = ctl = may3 = null; keo = false; khoa = gocNhin = ''; L = {}; nhD = []; nhC = {}; may = null; }
  function doCo() {
    if (!goc || !goc.isConnected) return false;
    const w = goc.clientWidth, h = goc.clientHeight; if (!w || !h) return false;
    if (goc._w === w && goc._h === h) return false;
    goc._w = w; goc._h = h; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); return true;
  }

  // ---------- Dựng lưới ----------
  const Q = () => (Q.q = Q.q || { m: new T.Matrix4(), v: new T.Vector3(), s: new T.Vector3(), q: new T.Quaternion(), e: new T.Euler(), z: new T.Vector3(0, 0, 1) });
  // Trụ chuẩn: bán kính 1, cao 1, trục z. tr = 2: trục nằm theo hướng g trong mặt đứng
  function maTran(b, m) {
    const q = Q();
    if (b.tr === 2) { q.e.set(0, Math.PI / 2, 0); q.q.setFromAxisAngle(q.z, b.g).multiply(new T.Quaternion().setFromEuler(q.e)); q.s.set(b.sy, b.sy, b.sx); }
    else { q.q.setFromAxisAngle(q.z, b.g || 0); q.s.set(b.sx, b.sy, b.sz); }
    return m.compose(q.v.set(b.x, b.y, b.z), q.q, q.s);
  }
  function vanMay(rong, cao, ve2) { const c = document.createElement('canvas'); c.width = rong; c.height = cao; ve2(c.getContext('2d'), rong, cao); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  function dung() {
    don(); const m = may; may3 = new T.Group(); may3.scale.setScalar(MM); scene.add(may3);
    const tao = (ten, ds, geo, mat, u = {}) => {
      if (!ds.length) { geo.dispose(); return; }
      const x = new T.InstancedMesh(geo, mat, ds.length), a = new T.Matrix4(), c = new T.Color('#fff'); x.frustumCulled = false; x.userData.ds = ds;
      ds.forEach((b, i) => { x.setMatrixAt(i, maTran(b, a)); x.setColorAt(i, c); }); x.castShadow = !u.khongBong; x.receiveShadow = !u.trong; if (u.trong) x.renderOrder = 3;
      L[ten] = x; may3.add(x);
    };
    const hop = () => new T.BoxGeometry(1, 1, 1), tru = (n) => new T.CylinderGeometry(1, 1, 1, n).rotateX(Math.PI / 2), vat = (r, k, u) => new T.MeshStandardMaterial(Object.assign({ roughness: r, metalness: k, envMapIntensity: 0.62 }, u));
    tao('hop', m.hop, hop(), vat(0.55, 0.15)); tao('tru', m.tru, tru(18), vat(0.36, 0.42)); tao('tang', m.tang, tru(48), vat(0.4, 0.35));
    tao('kinh', m.kinh, hop(), vat(0.15, 0, { transparent: true, opacity: 0.32, depthWrite: false }), { trong: 1, khongBong: 1 });
    // Cuộn vật liệu: mặt bên có vân các lớp quấn
    const van = vanMay(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let r = 14; r < 128; r += 3) { g.strokeStyle = `rgba(60,70,90,${0.07 + 0.09 * ((r * 7) % 5) / 5})`; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(60,70,90,.5)'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 2); g.stroke(); });
    tao('cuon', m.cuon, tru(72), [vat(0.9, 0), vat(0.9, 0, { map: van }), vat(0.9, 0, { map: van })]);
    tao('qhop', m.qhop, hop(), vat(0.5, 0.2), { khongBong: 1 }); tao('qtru', m.qtru, tru(14), vat(0.5, 0.2), { khongBong: 1 });
    // Mọi dải mềm (vật liệu, băng tải, dây đai) chung một lưới; màu theo đỉnh, vân chạy dọc dải mỗi bước sản phẩm một vạch
    const P = [], N = [], U = [], I = [], kh = []; let n = 0;
    m.dai.forEach((d) => {
      const p = d.p, a = I.length / 3, v0 = n, dl = p[p.length - 1][2] || 1;
      p.forEach((q, i) => {
        const x = p[Math.max(0, i - 1)], y = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(y[0] - x[0], y[1] - x[1]) || 1, nx = -(y[1] - x[1]) / l, ny = (y[0] - x[0]) / l;
        [0, 1].forEach((j) => { P.push(q[0], q[1], d.r[j] + (d.r[j + 2] - d.r[j]) * q[2] / dl); N.push(nx, ny, 0); U.push(d.buoc ? q[2] / d.buoc : 0.4, j); }); if (i) I.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2;
      });
      kh.push({ a, b: I.length / 3, v0, v1: n, c: d.c, cum: d.cum, vl: d.vl, d: d.d });
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(I);
    const vach = vanMay(64, 8, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(30,45,70,.38)'; c.fillRect(0, 0, 5, h); }); vach.wrapS = T.RepeatWrapping;
    const dai = new T.Mesh(g, new T.MeshStandardMaterial({ map: vach, vertexColors: true, side: T.DoubleSide, roughness: 0.75, metalness: 0 })); dai.castShadow = dai.receiveShadow = true; dai.frustumCulled = false; dai.userData.kh = kh; L.dai = dai; may3.add(dai);
    // Sản phẩm: miếng bo góc
    const s = new T.Shape(), e = 0.22; s.moveTo(-0.5 + e, -0.5); s.lineTo(0.5 - e, -0.5); s.quadraticCurveTo(0.5, -0.5, 0.5, -0.5 + e); s.lineTo(0.5, 0.5 - e); s.quadraticCurveTo(0.5, 0.5, 0.5 - e, 0.5); s.lineTo(-0.5 + e, 0.5); s.quadraticCurveTo(-0.5, 0.5, -0.5, 0.5 - e); s.lineTo(-0.5, -0.5 + e); s.quadraticCurveTo(-0.5, -0.5, -0.5 + e, -0.5);
    const gs = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.5).rotateX(Math.PI / 2);
    [['sp', m.sp], ['kep', m.kep]].forEach(([ten, ds]) => {
      const dem = []; ds.forEach((x) => { x.n = Math.ceil(x.l / x.buoc) + 1; for (let j = 0; j < x.n; j++) dem.push(x); });
      const x = new T.InstancedMesh(gs, new T.MeshStandardMaterial({ roughness: 0.8, metalness: 0 }), Math.max(1, dem.length)), c = new T.Color(); x.frustumCulled = false; x.userData.ds = dem; x.userData.sp = ds; x.receiveShadow = true;
      dem.forEach((q, j) => x.setColorAt(j, c.set('#fff'))); if (!dem.length) x.count = 0; L[ten] = x; may3.add(x);
    });
    // Nền xưởng nhạt dần ra mép, và thước kích thước từng đoạn vẽ trên sàn như trên bản vẽ
    const nhoa = vanMay(512, 160, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; [[0, 0, w, 0, 0.075], [0, 0, 0, h, 0.24]].forEach(([x0, y0, x1, y1, m2]) => { const g2 = c.createLinearGradient(x0, y0, x1, y1); [[0, 0], [m2, 1], [1 - m2, 1], [1, 0]].forEach(([p, o]) => g2.addColorStop(p, `rgba(0,0,0,${o})`)); c.fillStyle = g2; c.fillRect(0, 0, w, h); }); });
    const W = m.tong + 5000, san = new T.Mesh(new T.PlaneGeometry(W, 9000), vat(0.95, 0, { envMapIntensity: 0.3, transparent: true, depthWrite: false, map: nhoa })); san.rotation.x = -Math.PI / 2; san.position.set(m.tong / 2, -2, 0); san.receiveShadow = true; nen = san; may3.add(san);
    const k = 4096 / (m.dai0 + 800), thuoc = vanMay(4096, 128, (c) => {
      c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; c.font = '700 50px "IBM Plex Mono",ui-monospace,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      m.doan.forEach((d) => {
        const a = (d.x0 + 400) * k, b = (d.x1 + 400) * k; c.beginPath(); c.moveTo(a, 0); c.lineTo(a, 70); c.moveTo(b, 0); c.lineTo(b, 70); c.moveTo(a, 34); c.lineTo(b, 34); c.stroke();
        [[a, 1], [b, -1]].forEach(([x, s2]) => { c.beginPath(); c.moveTo(x, 34); c.lineTo(x + s2 * 22, 24); c.lineTo(x + s2 * 22, 44); c.fill(); }); c.fillText(String(d.x1 - d.x0), (a + b) / 2, 92);
      });
    });
    const th = new T.Mesh(new T.PlaneGeometry(m.dai0 + 800, (m.dai0 + 800) / 32), new T.MeshBasicMaterial({ map: thuoc, transparent: true, depthWrite: false })); th.rotation.x = -Math.PI / 2; th.position.set(m.dai0 / 2, 2, 1450); L.thuoc = th; may3.add(th);
    // Bóng đổ phủ vừa chiều dài máy
    const X = m.tong * MM, Y = m.cao * MM; sun.target.position.set(X / 2, Y / 2, 0); sun.position.set(X / 2 - 3, Y / 2 + 7, 15);
    Object.assign(sun.shadow.camera, { left: -X / 2 - 1.5, right: X / 2 + 1.5, top: 2.9, bottom: -2.9, near: 1, far: 34 }); sun.shadow.camera.updateProjectionMatrix();
    taoNhan(); bong = true;
  }

  // ---------- Nhãn chữ ----------
  function taoNhan() {
    lopNhan.textContent = ''; nhD = []; nhC = {};
    // Nhãn hai dòng: chữ Việt, dưới là chữ Trung
    const the = (cha, loai, chu) => { const e = document.createElement(loai); if (chu) e.textContent = chu; cha.appendChild(e); return e; };
    const nutN = (cls, chu, so, f) => { const b = the(lopNhan, 'button'); b.type = 'button'; b.className = cls; if (so) the(b, 'b', so); const t = the(b, 'span'); the(t, 'span', chu[0]); if (chu[1] !== chu[0]) the(t, 'small', chu[1]).lang = 'zh-CN'; b.addEventListener('click', f); return b; };
    may.doan.forEach((d, i) => nhD.push({ el: nutN('x3dl', d.ngan, String(i + 1), () => chonGoi && chonGoi({ doan: i })), p: new T.Vector3((d.x0 + d.x1) / 2 * MM, (d.cao + 90) * MM, 0) }));
    // Số nhỏ được giữ chỗ trước khi nhãn chen nhau
    const uu = { cat: 0, xa: 1, gap: 1, xep: 1, banh: 2, loai: 2, keo: 3, jp: 3, cam: 3, tru: 4, noi: 5, bang: 5, khac: 5, tay: 7, lk: 8, hut: 9, khi: 9 };
    Object.values(may.cum).forEach((c) => { nhC[c.id] = { el: nutN('x3dm', c.ngan, '', () => chonGoi && chonGoi({ cum: c.id })), p: new T.Vector3((c.x0 + c.x1) / 2 * MM, (c.y1 + 12) * MM, Math.min(c.z1, 420) * MM), uu: uu[c.loai], d: c.d, id: c.id, loai: c.loai, vl: c.vl }; });
  }
  function datNhan() {
    const w = goc._w, h = goc._h, v = new T.Vector3(), px = h / (2 * Math.tan(cam.fov * RAD / 2) * cam.position.distanceTo(ctl.target)), sau = cam.position.z < 0;   // px: số điểm ảnh cho 1 m
    // Chỗ đã có chữ: nút bấm app đặt trên hình, rồi tới từng nhãn
    const da = [...goc.parentNode.children].filter((e) => e !== goc).map((e) => ({ x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight, w: e.offsetWidth, h: e.offsetHeight }));
    goc.classList.toggle('gon', gon || w < 600 || (!!D.thang && px < 60));     // chật: nhãn đoạn chỉ còn số
    const dat = (x, muon, ghim) => {                                   // trả về true: muốn hiện mà hết chỗ
      let hien = muon, het = false; if (hien) { v.copy(x.p).project(cam); hien = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1.06; }
      if (hien) {
        x.w = x.el.offsetWidth || x.w || 60; x.h = x.el.offsetHeight || x.h || 20;
        const nx = Math.min(w - x.w / 2 - 2, Math.max(x.w / 2 + 2, (v.x + 1) / 2 * w)); let y = Math.max(x.h + 2, (1 - v.y) / 2 * h);
        const dung2 = () => da.find((q) => Math.abs(q.x - nx) < (q.w + x.w) / 2 + 3 && y > q.y - q.h - 2 && y - x.h - 2 < q.y);
        // Nhãn chồng nhau: đẩy lên một chút, vẫn chồng thì ẩn (phóng to sẽ hiện)
        for (let i = 0; i < 3; i++) { const b = dung2(); if (!b) break; y = b.y - b.h - 3; }
        if ((dung2() || y < x.h) && !ghim) { hien = false; het = true; } else { da.push({ x: nx, y, w: x.w, h: x.h }); x.el.style.transform = `translate(${nx.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
      }
      x.el.style.visibility = hien ? 'visible' : 'hidden'; return het;
    };
    const c = D.chon || {}, gan = px > 105 && !sau;
    if (c.cum && nhC[c.cum]) dat(nhC[c.cum], true, true);
    // Nhãn đoạn: không đủ chỗ cho tên của mọi đoạn thì tất cả chuyển sang số, giữ vậy tới lần canh góc nhìn sau để khỏi nhấp nháy khi xoay
    const n0 = da.length, datDoan = () => nhD.filter((x, i) => dat(x, D.nhan && px < 330 && !(gan && c.doan === i) && !c.cum && !c.loai && !c.vl)).length;
    if (datDoan() && !bay && !goc.classList.contains('gon')) { gon = true; goc.classList.add('gon'); da.length = n0; datDoan(); }
    Object.values(nhC).filter((x) => x.id !== c.cum).sort((a, b) => a.uu - b.uu || a.p.x - b.p.x).forEach((x) => dat(x, D.nhan && !c.cum && (c.loai ? c.loai === x.loai : c.vl ? x.vl.includes(c.vl) && (x.uu < 7 || px > 380) : gan && (x.uu < 7 || px > 380) && (c.doan === undefined || c.doan === x.d))));
  }

  // ---------- Màu theo lựa chọn ----------
  function to() {
    const c = D.chon || {}, bg = new T.Color(D.toi ? '#101824' : '#E9EEF5'), mo2 = new T.Color(D.toi ? '#2A3546' : '#D5DCE6'), nh = new T.Color(NHAN), a = new T.Color(), hs = {};
    scene.background = bg; nen.material.color.set(D.toi ? '#1A2433' : '#C9D2DD'); L.thuoc.material.color.set(D.toi ? '#8FA3BF' : '#51617A'); hemi.intensity = D.toi ? 0.12 : 0.22; sun.intensity = D.toi ? 0.34 : 0.4;
    const noi = (k) => { a.getHSL(hs); if (hs.s < 0.25) a.lerp(nh, k); return a; };      // phần có màu giữ màu thật, phần xám ngả xanh
    const mau = (x) => {
      a.set(MAU[x.c] || (may.vl[x.c] || {}).mau || x.c); if (D.toi) a.multiplyScalar(0.82);
      if (c.cum || c.loai) { if (x.cum && (c.cum ? x.cum === c.cum : may.cum[x.cum].loai === c.loai)) noi(c.cum ? 0.36 : 0.55); else a.lerp(mo2, x.vl ? 0.55 : 0.68); }
      else if (c.vl) { if (!x.vl) a.lerp(mo2, 0.62); else if (x.vl !== c.vl) a.lerp(mo2, 0.72); }
      else if (c.doan !== undefined && x.d !== c.doan && !x.vl) a.lerp(mo2, 0.6);
      return a;
    };
    ['hop', 'tru', 'tang', 'kinh', 'cuon', 'qhop', 'qtru', 'sp', 'kep'].forEach((k) => { const x = L[k]; if (!x) return; x.userData.ds.forEach((b, i) => x.setColorAt(i, mau(b))); x.instanceColor.needsUpdate = true; });
    const v = L.dai.geometry.attributes.color, an = !D.vatLieu;
    L.dai.userData.kh.forEach((x) => { mau(x); for (let i = x.v0; i < x.v1; i++) v.setXYZ(i, a.r, a.g, a.b); }); v.needsUpdate = true;
    // Tắt lớp vật liệu: bỏ phần dải vật liệu, vẫn giữ băng tải và dây đai
    if (L.dai.userData.an !== an) { const g = L.dai.geometry, i0 = L.dai.userData.i0 = L.dai.userData.i0 || g.index.array.slice(), i1 = i0.slice(); if (an) L.dai.userData.kh.forEach((x) => { if (x.vl) i1.fill(0, x.a * 3, x.b * 3); }); g.index.array.set(i1); g.index.needsUpdate = true; L.dai.userData.an = an; bong = true; }
    L.sp.visible = !an; lopNhan.classList.toggle('toi', !!D.toi); duongDi(c.vl);
    nhD.forEach((x, i) => x.el.classList.toggle('on', c.doan === i && !c.cum)); Object.values(nhC).forEach((x) => x.el.classList.toggle('on', c.cum === x.id));
    ban = true;
  }

  // Đường đi của vật liệu đang chọn: dải mỏng nằm trong mặt đứng, vẽ đè lên mọi thứ, mũi tên theo chiều chạy
  function duongDi(id) {
    if (L.duong) { may3.remove(L.duong); L.duong.geometry.dispose(); L.duong.material.map.dispose(); L.duong.material.dispose(); L.duong = null; } if (!id) return;
    const P = [], U = [], I = [], C = [], c = new T.Color(may.vl[id].mau), w = 17; let n = 0; c.offsetHSL(0, 0.12, D.toi ? 0 : -0.16);
    may.dai.filter((d) => d.vl === id).forEach((d) => d.p.forEach((q, i) => {
      const x = d.p[Math.max(0, i - 1)], y = d.p[Math.min(d.p.length - 1, i + 1)], l = Math.hypot(y[0] - x[0], y[1] - x[1]) || 1, nx = -(y[1] - x[1]) / l * w, ny = (y[0] - x[0]) / l * w;
      [-1, 1].forEach((s, j) => { P.push(q[0] + s * nx, q[1] + s * ny, Math.max(d.r[1], d.r[3]) + 6); U.push(q[2] / 150, j); C.push(c.r, c.g, c.b); }); if (i) I.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2;
    }));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const mui = vanMay(64, 32, (k) => { k.fillStyle = '#fff'; k.fillRect(0, 0, 64, 32); k.strokeStyle = 'rgba(10,20,40,.75)'; k.lineWidth = 6; k.beginPath(); k.moveTo(24, 5); k.lineTo(38, 16); k.lineTo(24, 27); k.stroke(); }); mui.wrapS = T.RepeatWrapping;
    L.duong = new T.Mesh(g, new T.MeshBasicMaterial({ map: mui, vertexColors: true, side: T.DoubleSide, depthTest: false, transparent: true, opacity: 0.92 })); L.duong.renderOrder = 5; L.duong.frustumCulled = false; may3.add(L.duong);
  }

  // ---------- Chạm vào hình ----------
  function trung(cx, cy) {
    const r = R.domElement.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), cam);
    const h = ray.intersectObjects(['hop', 'tru', 'tang', 'cuon', 'qhop', 'dai'].map((k) => L[k]).filter(Boolean)).map((x) => {
      if (x.object === L.dai) return L.dai.userData.kh.find((q) => x.faceIndex >= q.a && x.faceIndex < q.b && !(D.vatLieu === false && q.vl)); return x.object.userData.ds[x.instanceId];
    }).filter(Boolean);
    if (!h.length) return null;
    // Con lăn, giá đỡ lẻ đứng trước cụm một chút thì vẫn lấy cụm ngay sau nó; tấm lưng, khung → chọn đoạn
    const b = h[0], sau = h.slice(1, 4).find((x) => x.cum);
    if (b.cum) return { cum: b.cum }; if (b.vl) return { vl: b.vl }; if (b.nen) return { doan: b.d };
    return sau ? { cum: sau.cum } : { doan: b.d };
  }

  // ---------- Máy quay ----------
  // Đặt máy quay vừa khít các điểm ds (mm) khi nhìn từ phương vị az, độ cao el; chừa mép [trên, phải, dưới, trái] điểm ảnh
  function khung(ds, az, el, le) {
    const h = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), r = new T.Vector3(Math.cos(az), 0, -Math.sin(az)), u = h.clone().cross(r);
    const tv = Math.tan(cam.fov * RAD / 2), th = tv * cam.aspect, W = goc._w || 800, H = goc._h || 500, t = [tv * (1 - 2 * le[0] / H), th * (1 - 2 * le[1] / W), tv * (1 - 2 * le[2] / H), th * (1 - 2 * le[3] / W)].map((x) => Math.max(0.02, x)), m = [-1e9, -1e9, -1e9, -1e9];
    ds.forEach((q) => { const p = new T.Vector3(q[0], q[1], q[2]).multiplyScalar(MM), x = p.dot(r), y = p.dot(u), s = p.dot(h); [y, x, -y, -x].forEach((v, i) => { m[i] = Math.max(m[i], v + t[i] * s); }); });
    const d = Math.max((m[0] + m[2]) / (t[0] + t[2]), (m[1] + m[3]) / (t[1] + t[3])), giua = (i) => (m[i] - t[i] * d + t[i + 2] * d - m[i + 2]) / 2;
    const vt = r.multiplyScalar(giua(1)).add(u.multiplyScalar(giua(0))).addScaledVector(h, d);
    return { vt, tam: vt.clone().addScaledVector(h, -(vt.z - C0 * MM) / h.z) };   // tâm nhìn: chỗ tia giữa chạm mặt phẳng tâm sản phẩm
  }
  function canh(muot) {
    if (!may) return; gon = false;
    const c = D.chon || {}, doc = cam.aspect < 1, th = D.thang, hop = (x0, x1, y0, y1, z0, z1) => { const o = []; [x0, x1].forEach((x) => [y0, y1].forEach((y) => [z0, z1].forEach((z) => o.push([x, y, z])))); return o; }; let b, az, el;
    const cu = c.cum && may.cum[c.cum], day = th ? -520 : 0;
    if (cu) { const x = (cu.x0 + cu.x1) / 2, y = (cu.y0 + cu.y1) / 2, w = Math.max(cu.x1 - cu.x0, 700) * 0.62 + 150, h = Math.max(cu.y1 - cu.y0, 600) * 0.6 + 120; b = hop(x - w, x + w, Math.max(0, y - h), y + h, 0, 420); az = -20; el = 12; }
    else if (c.vl && may.vl[c.vl].x) { const [p, q] = may.vl[c.vl].x; b = hop(p - 100, q + 100, 0, may.cao, 0, 420); az = doc ? -42 : -14; el = 9; }
    else if (c.doan !== undefined) { const d = may.doan[c.doan]; b = hop(d.x0 - 40, d.x1 + 40, day, d.cao, 0, 420); az = -16; el = 9; }
    else if (th && doc) b = hop(-100, 5100, day, may.cao, 0, 420);
    else { b = hop(0, may.tong, 0, 2500, -100, 420).concat(hop(5000, 8700, 0, may.cao, -100, 420), th ? [[0, day, 0]] : [[0, 0, 1700], [may.dai0, 0, 1700]]); az = -Math.min(60, Math.max(30, 74 - cam.aspect * 20)); el = doc ? 18 : 16; }
    if (th) az = el = 0;
    const k = khung(b, az * RAD, el * RAD, D.le || [46, 14, 14, 14]);
    if (!muot || it) { bay = null; cam.position.copy(k.vt); ctl.target.copy(k.tam); ctl.update(); ban = true; hen(); return; }
    bay = { t: 0, v0: cam.position.clone(), t0: ctl.target.clone(), v1: k.vt, t1: k.tam }; hen();
  }

  // ---------- Vẽ và chuyển động (chậm hơn thật nhiều lần để nhìn kịp; pha tính bằng số sản phẩm) ----------
  function dong() {
    const q = Q(), a = new T.Matrix4(), b = new T.Matrix4();
    ['qhop', 'qtru'].forEach((k) => {
      const x = L[k]; if (!x) return;
      x.userData.ds.forEach((e, i) => { const w = may.banh[e.i]; a.makeRotationZ(w.g0 + w.chieu * 2 * Math.PI * pha / w.n).setPosition(w.x, w.y, 0); x.setMatrixAt(i, a.multiply(maTran(e, b))); }); x.instanceMatrix.needsUpdate = true;
    });
    if (L.cuon) { L.cuon.userData.ds.forEach((e, i) => { e.g = e.q.chieu * pha * may.may.buoc / e.q.r; L.cuon.setMatrixAt(i, maTran(e, b)); }); L.cuon.instanceMatrix.needsUpdate = true; }
    L.dai.material.map.offset.x = -(pha % 1); if (L.duong) L.duong.material.map.offset.x = -(pha * 1.5 % 1);
    const vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3(0, 0, 1);
    ['sp', 'kep'].forEach((ten) => {
      const luoi = L[ten]; let i = 0;
      luoi.userData.sp.forEach((s) => {
        const f = ((pha - s.lech) % 1 + 1) % 1; let j = 1;
        for (let n = 0; n < s.n; n++) {
          const u = (n + f) * s.buoc;
          if (u > s.l) { b.makeScale(0, 0, 0); luoi.setMatrixAt(i++, b); continue; }
          while (j < s.p.length - 1 && s.p[j][2] < u) j++;
          const p0 = s.p[j - 1], p1 = s.p[j], t = (u - p0[2]) / ((p1[2] - p0[2]) || 1), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
          vx.set((p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l, 0); vy.set(-vx.y, vx.x, 0); b.makeBasis(vx, vy, vz);
          if (s.xoay) b.multiply(a.makeRotationY((s.xoay[0] + (s.xoay[1] - s.xoay[0]) * Math.min(1, Math.max(0, (u / s.l - 0.12) / 0.76))) * RAD));
          q.v.set(p0[0] + (p1[0] - p0[0]) * t + vy.x * s.noi, p0[1] + (p1[1] - p0[1]) * t + vy.y * s.noi, s.z); b.scale(q.s.set(s.kt[0], s.kt[1], s.kt[2])).setPosition(q.v); luoi.setMatrixAt(i++, b);
        }
      });
      luoi.instanceMatrix.needsUpdate = true;
    });
  }
  function ve() { if (!may3) return; dong(); if (bong) { R.shadowMap.needsUpdate = true; bong = false; } R.render(scene, cam); if (ban) datNhan(); ban = false; }
  function hen() { if (!chay && goc && goc.isConnected && !document.hidden) chay = requestAnimationFrame(vong); }
  function vong(t) {
    chay = 0;
    if (!goc || !goc.isConnected || document.hidden) return;      // rời màn thì tự dừng, không tốn pin
    if (bay) {
      bay.t = Math.min(1, bay.t + Math.min(50, t - (bay.luc || t)) / 700); bay.luc = t; const b = bay, e = 1 - Math.pow(1 - b.t, 3);
      cam.position.lerpVectors(b.v0, b.v1, e); ctl.target.lerpVectors(b.t0, b.t1, e); ctl.update(); ban = true; if (b.t >= 1) bay = null;
    }
    const cd = !!D.chay;
    if (ban || (cd && t - cuoi > 30)) { if (cd) pha = (pha + Math.min(100, t - cuoi) / 1000 * 1.6) % 27720; cuoi = t; ve(); }
    if (bay || cd) hen();
  }

  const nap = {};
  return {
    hoTro() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } },
    // Số liệu một máy (đoạn, cụm, vật liệu) để màn hình ghi thông số, không cần WebGL
    may(ma) {
      if (!X3D_MAY[ma]) return null;
      if (!nap[ma]) { const m = X3D_MAY[ma]; nap[ma] = Object.assign(boDo(m), { ma, may: m, doan: m.doan, vl: m.vl, dai0: m.dai, tong: m.tong, cao: m.cao, buoc: m.buoc }); }
      return nap[ma];
    },
    // Gắn vào ô chứa. d: { ma, chon: { doan | cum | vl | loai }, nhan, vatLieu, thang, chay, toi, khiChon, le }
    dat(cho, d) {
      if (!R) khoiTao();
      const k = d.ma, g = JSON.stringify([d.ma, d.chon, !!d.thang]), dau = khoa !== k, doiGoc = gocNhin !== g;
      D = d; chonGoi = d.khiChon;
      if (goc.parentNode !== cho) { if (keo) taoCtl(); cho.appendChild(goc); }
      if (dau) { may = this.may(d.ma); dung(); khoa = k; }
      cheDo(); const co = doCo(); to(); gocNhin = g;
      if (dau || co || doiGoc) canh(!dau && !co);
      ve(); hen();
    },
    canhLai() { canh(true); },
    thu(k) { if (!R) return; const v = cam.position.clone().sub(ctl.target).multiplyScalar(k); bay = null; cam.position.copy(ctl.target).add(v); ctl.update(); ban = true; hen(); },
    // Đang giữ tay trên hình: app hoãn vẽ lại màn cho tới lần sau
    get dangKeo() { return keo; },
    get soLenh() { return R ? R.info.render.calls : 0; },
    // Cho kiểm thử: vị trí nhãn, ảnh chụp thẳng để so với bản vẽ
    _: { get cam() { return cam; }, get ctl() { return ctl; }, get R() { return R; }, get scene() { return scene; }, get L() { return L; }, trung }
  };
})();
