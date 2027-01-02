/**
 * CREDIBLE CMMS — CÔNG VIỆC · BẢO DƯỠNG · ĐIỆN NƯỚC · KHO LINH KIỆN · 设备管理 — máy chủ (Google Apps Script)
 * Dữ liệu lưu trong chính Google Sheet chứa script này (mỗi bảng một trang).
 *
 * Cài đặt lần đầu:
 *   1. Mở Google Sheet mới → Tiện ích mở rộng → Apps Script → dán toàn bộ file này → Lưu.
 *   2. Chọn hàm caiDatBanDau → Chạy → cấp quyền (Nâng cao → Đi tới … → Cho phép).
 *   3. Triển khai → Tùy chọn triển khai mới → Ứng dụng web; Thực thi với: Tôi; Truy cập: Bất kỳ ai.
 *   4. Chép link ứng dụng web (…/exec) dán vào app.
 * Tài khoản mẫu (mã nhân viên / PIN): NV001 / 111111 Quản trị · NV002 / 222222 Quản lý · NV003 / 333333 Kỹ thuật
 * (đổi PIN ngay sau khi cài).
 *
 * Nâng cấp từ bản cũ: dán đè file này → Lưu → Triển khai → Quản lý triển khai → bút chì → Phiên bản mới → Triển khai.
 * Các trang tự thêm cột mới; tiêu thụ điện của các kỳ cũ được tính và lưu một lần khi app tải dữ liệu.
 * Người dùng cũ chưa có mã nhân viên thì dùng mã ID (U001, U002…) hoặc chỉ nhập PIN như trước.
 *
 * Số điện từ file Excel (DL_EXCEL ở cuối file) tự nhập một lần khi app tải dữ liệu lần đầu.
 * Muốn nhập lại tay: chọn hàm nhapLaiSoDienExcel → Chạy (số đã có không bị ghi đè, không tạo trùng).
 */
var PHIEN_BAN = '2.113.0';
var TZ = 'Asia/Ho_Chi_Minh';
var HAN_PHIEN_NGAY = 30;           // đăng nhập giữ 30 ngày
var LUI_TOI_DA = 366;              // xác nhận lùi ngày tối đa

// Cột mới luôn thêm vào CUỐI mỗi trang để sheet cũ vẫn đọc đúng (capNhatTieuDe tự ghi lại dòng tiêu đề).
var BANG = {
  // Chuyen: mã chuyền sản xuất máy này thuộc về (vd VKY01), để trống nếu không thuộc chuyền nào
  // MaHT: mã hiển thị do nhà máy tự đặt (vd QTN-16). Ma là mã hệ thống, không đổi, tem QR in theo Ma
  May: ['Ma', 'Ten', 'TenPhu', 'Nhom', 'ViTri', 'ChuKy', 'HanKeTiep', 'NoiDung', 'HoatDong', 'CapNhat', 'HangMuc', 'LinhKien',
    'PhuTrach', 'NgayDuaVao', 'Chuyen', 'MaHT', 'Khoi', 'ThongSo', 'Xoa', 'ChiTiet'],
  // Chuyền sản xuất (theo Sổ cái quản lý cơ sở vật chất VKY-PR-E01-03). Sửa trực tiếp trên sheet hoặc trong app (Quản lý)
  // KhiNen: lượng khí nén chuyền đó dùng, m³/phút — để tính cần bật mấy máy nén khí
  // LinhKien (JSON): linh kiện của THÂN dây chuyền — driver, servo, biến tần, module PLC, xi lanh…
  // Những thứ này không thuộc máy con nào (máy in phun, hút bụi…) nên gắn thẳng vào chuyền.
  Chuyen: ['Ma', 'Ten', 'TenZh', 'MaTaiSan', 'QuyCach', 'NhaSX', 'TinhNang', 'TocDoChuan', 'TocDoThucTe', 'ViTri', 'SoXuatXuong',
    'NgaySX', 'NgayCaiTao', 'NgayVN', 'GhiChu', 'HoatDong', 'CapNhat', 'MaHT', 'KhiNen', 'LinhKien', 'SpDang', 'SpTu'],
  LichSu: ['ID', 'Ma', 'TenMay', 'Ngay', 'DenHan', 'NguoiLam', 'GhiChu', 'NguoiXacNhan', 'ThoiGian', 'TrangThai', 'OpId', 'UID', 'Huy', 'ChiTiet'],
  NguoiDung: ['ID', 'Ten', 'VaiTro', 'PinHash', 'Email', 'HoatDong', 'NgayTao', 'MaNV', 'TenZh', 'MaThe', 'BoPhan', 'BoPhanZh', 'ChucVu', 'Quyen'],
  TangCa: ['ID', 'UID', 'Ngay', 'Ca', 'Tu', 'Den', 'SoGio', 'LyDo', 'LyDoDich', 'NguoiTao', 'UIDTao', 'LucTao', 'Xoa', 'CapNhat'],
  // Loai: cao (cao áp, nhiều mã OBIS) · ha (tủ tổng hạ áp) · nhanh (công tơ nhánh) · nuoc (đồng hồ nước, m³)
  // Cha: mã công tơ cấp trên (công tơ nhánh nằm sau công tơ nhánh khác thì không cộng lần nữa vào tổng nhánh)
  // NguongTang / NguongGiam: % lệch so với bình quân ngày 3 kỳ trước thì coi là bất thường (trống = theo cài đặt chung)
  // SoChuSo: số chữ số trên mặt công tơ (để tính khi quay vòng về 0) · BatBuocAnh: 1 = bắt buộc chụp ảnh khi ghi
  CongTo: ['Ma', 'Ten', 'SoCongTo', 'ViTri', 'HeSo', 'ThongSo', 'HoatDong', 'GhiChu', 'CapNhat', 'Loai',
    'Cha', 'Nhom', 'NguongTang', 'NguongGiam', 'SoChuSo', 'BatBuocAnh'],
  // Mỗi công tơ, mỗi kỳ lưu CẢ chỉ số lúc ghi (GiaTri) VÀ lượng tiêu thụ riêng của kỳ (TieuThu, TieuThuKy).
  // TieuThu (JSON theo mã): {tt: tiêu thụ đã nhân hệ số, raw: chênh lệch chỉ số, cs0: chỉ số kỳ trước, ky0: kỳ trước,
  //   ngay: số ngày, gop: số kỳ bị thiếu ở giữa, heSo, cach: THUONG | QUAY_VONG | THAY_CT | MOC (mốc mới, không tính)}
  // KyTruoc / CSTruoc / TieuThuKy: bản sao của mã chính (1.8.0) để đọc trực tiếp trên sheet.
  // TrangThai: OK · HUY (đã xoá) · CHO_DUYET (ngoại lệ chờ Quản lý duyệt, chưa cộng vào tổng)
  // NgoaiLe (JSON): {loai: GIAM_THAY_CT | GIAM_QUAY_VONG | GIAM_KHAC | CAO | THAP, lyDo, pct, csCuCuoi, csMoiDau, duyet}
  ChiSo: ['ID', 'Ky', 'MaCT', 'GiaTri', 'NguoiGhi', 'ThoiGian', 'GhiChu', 'UID', 'TrangThai', 'OpId', 'SuaLuc',
    'KyTruoc', 'CSTruoc', 'TieuThuKy', 'TieuThu', 'LucGhi', 'Anh', 'NgoaiLe', 'NguoiSua', 'Nguon'],
  // TonCu: tồn của chính mã này qua 12 lần nhập file gần nhất, cũ → mới, cách nhau dấu phẩy (lần cuối = tồn hiện tại).
  // Mốc thời gian của các lần nhập lưu chung ở KHO_META.moc, nên mỗi dòng chỉ giữ dãy số cho nhẹ.
  KhoLK: ['Ma', 'Ten', 'QuyCach', 'Dv', 'Nhom', 'Ton', 'ViTri', 'Nguon', 'ConFile', 'CapNhat', 'GhiChu', 'GopVao', 'An', 'TonMin', 'TonCu', 'Loai', 'TenVi', 'TenZh'],
  // Nhật ký nhập file kho: mỗi lần nhập một dòng, giữ lại hết để đối chiếu về sau
  NhapKho: ['ID', 'Luc', 'Nguoi', 'File', 'SoDong', 'SoMa', 'Moi', 'DoiTon', 'Het', 'VeLai', 'Gop', 'Ver', 'Tang', 'Ve'],
  // Nhật ký sửa đổi (audit): giá trị trước / sau, người sửa, thời gian, lý do
  NhatKy: ['ID', 'ThoiGian', 'UID', 'Nguoi', 'HanhDong', 'Bang', 'Khoa', 'Truoc', 'Sau', 'LyDo'],
  // Công việc giao cho nhân viên (chỉ người có tài khoản trong app). ID do máy tạo việc sinh ra (ghi được khi chưa có mạng).
  // TrangThai: CHO_GIAO · DA_GIAO · DANG_LAM · TAM_HOAN · XONG (chờ Quản lý kiểm tra) · DONG · HUY
  // Loai: SUA (sửa chữa: thêm NguyenNhan, PhutDung = số phút dừng máy) · VS (vệ sinh) · LAP (lắp đặt / di dời) · CT (cải tiến) · HT (hỗ trợ sản xuất) · BD (bảo dưỡng) · KHAC
  // UuTien: GAP · CAO · TB · UIDPhu (JSON): người làm cùng · LapLai: mã việc lặp lại đã sinh ra việc này
  // …Dich: bản dịch tự động Việt ↔ Trung của tên việc, mô tả, kết quả, nguyên nhân (sửa tay được)
  CongViec: ['ID', 'So', 'TieuDe', 'MoTa', 'Loai', 'UuTien', 'Ma', 'Han', 'TrangThai', 'UIDLam', 'NguoiLam', 'UIDPhu',
    'NguoiGiao', 'UIDGiao', 'LucGiao', 'NguoiTao', 'UIDTao', 'LucTao', 'LucBatDau', 'LucXong', 'KetQua', 'LinhKien',
    'AnhTao', 'AnhXong', 'CanKiemTra', 'NguoiKiemTra', 'LucKiemTra', 'LapLai', 'OpId', 'CapNhat', 'NhatKy', 'NguyenNhan', 'PhutDung',
    'TieuDeDich', 'MoTaDich', 'KetQuaDich', 'NguyenNhanDich', 'Nguon', 'DvMay'],
  // Việc lặp lại: mỗi ngày (khi app tải dữ liệu và lúc nhắc hằng ngày) tự sinh việc vào CongViec
  // Kieu: ngay (hằng ngày) · tuan (Ngay = các thứ 0–6, 0 = Chủ nhật) · thang (Ngay = các ngày trong tháng) · TaoDen: đã sinh việc đến ngày
  // Hai kiểu giao:
  //  - MỘT VIỆC CHO CẢ NHÓM: UIDLam = người làm chính, UIDPhu (JSON) = những người làm cùng
  //  - MỖI NGƯỜI MỘT VIỆC: DsGiao (JSON) = [{uid, ma}] — mỗi dòng sinh ra một việc riêng, ai máy nấy (như check sheet)
  ViecLap: ['ID', 'TieuDe', 'MoTa', 'Loai', 'UuTien', 'Ma', 'Kieu', 'Ngay', 'UIDLam', 'CanKiemTra', 'HoatDong', 'TaoDen', 'NguoiTao', 'CapNhat',
    'TieuDeDich', 'MoTaDich', 'UIDPhu', 'DsGiao'],
  // Tài liệu của máy / chuyền: Ma = mã máy hoặc mã chuyền (để trống là chưa gán) · Kieu: TEP (tệp) · ANH (ảnh) · LINK (liên kết)
  // Nhom: HDSD · BANVE · QUYTRINH · KIEMDINH · ANH · KHAC · FileId: mã tệp trên Drive
  // AnhNho: ảnh thu nhỏ (thư mục ảnh của app) · DaiDien = 1: ảnh đại diện của máy · Xoa = 1: đã xoá khỏi danh mục
  // DuongDan: đường dẫn thư mục trên Drive · Nguon: APP (app tải lên) · DRIVE (tài liệu có sẵn, app không chép và không xoá)
  // ConTrenDrive = 0: lần quét gần nhất không còn thấy tệp · HienHanh = 1: bản đang dùng của máy đó, nhóm đó · LucQuet: lần quét gần nhất
  TaiLieu: ['ID', 'Ma', 'Ten', 'Nhom', 'Kieu', 'FileId', 'Mime', 'KichThuoc', 'Url', 'DaiDien', 'AnhNho', 'NguoiTao', 'UIDTao', 'LucTao', 'Xoa', 'CapNhat',
    'DuongDan', 'Nguon', 'ConTrenDrive', 'HienHanh', 'LucQuet'],
  // Lịch trực tuần: mỗi NGƯỜI một dòng, một ngày xếp được nhiều người. UID = người trong app.
  // NoiDung / NoiDungDich: nội dung trực của riêng người đó ngày đó, Quản lý nhập, tự dịch Việt ↔ Trung (sửa tay được)
  // Tu / Den: giờ trực của riêng lượt đó (HH:MM). Để trống là theo giờ mặc định trong Cài đặt
  // (ngày thường một giờ, Chủ nhật một giờ), vì có người trực 17:00–19:00, có người 17:30–21:00.
  LichTruc: ['Ngay', 'UID', 'Ten', 'NoiDung', 'NoiDungDich', 'Nguoi', 'CapNhat', 'Tu', 'Den'],
  // Người trực ca (bảng phân công ca trực) — danh sách riêng, không phải tài khoản dùng app
  // Nhom: SX (sản xuất) · KHO (kho ngũ kim) · ThuTu: thứ tự luân phiên · HoatDong = 0: đã nghỉ, không xếp nữa
  // Cap: số hiệu cặp trực (hai người cùng số là một cặp, trực chung 2 tuần rồi đổi ca cho nhau); 0 = chưa ghép cặp
  NguoiTruc: ['ID', 'Ten', 'TenZh', 'DienThoai', 'Nhom', 'ThuTu', 'HoatDong', 'CapNhat', 'Cap'],
  // Bảng phân công ca trực từng tuần: TuNgay = thứ Hai của tuần · Ca: NGAY · DEM (giờ theo giờ ca Sản xuất, mặc định 7h30–19h30 / 19h30–7h30)
  // Tên và số điện thoại lưu luôn theo người đã chọn, để bảng tuần cũ không đổi khi danh sách đổi
  PhanCa: ['TuNgay', 'Nhom', 'Ca', 'NguoiID', 'Ten', 'TenZh', 'DienThoai', 'Nguoi', 'CapNhat'],
  // Điểm danh hằng ngày (v2.75): mỗi ngày một dòng. TrangThai (JSON) {uid: mã} chỉ ghi người KHÁC mặc định —
  // ngày thường mặc định đi làm, Chủ nhật mặc định nghỉ tuần. Mã: X đi làm (Chủ nhật) · M đi muộn · P nghỉ phép ·
  // KP nghỉ không phép · O nghỉ ốm · TC tăng ca Chủ nhật (người có ghi tăng ca Chủ nhật app tự hiện TC).
  // Người nghỉ (P / KP / O) không còn trong lịch trực của ngày đó.
  DiemDanh: ['Ngay', 'TrangThai', 'GhiChu', 'Nguoi', 'CapNhat'],
  NhanDinhXong: ['Khoa', 'Chuyen', 'Loai', 'Luc', 'Nguoi', 'GhiChu', 'Bo'],
  // Sổ kiểm định thiết bị. NghiemNgat = 1: thuộc danh mục máy, thiết bị có yêu cầu nghiêm ngặt về an toàn, vệ sinh lao động.
  // Ma: mã máy / chuyền trong danh mục (để trống nếu thiết bị không nằm trong danh mục máy, vd xe nâng, bình khí).
  // KetQua: DAT · KHONG_DAT · CHUA (chưa kiểm định lần nào) · ChuKy: số tháng giữa hai lần kiểm định
  // LichSu (JSON): các lần đã kiểm định [{ngay, hetHan, donVi, soGiay, ketQua, nguoi, luc, gc}]
  KiemDinh: ['ID', 'Ten', 'TenZh', 'Loai', 'Ma', 'SoHieu', 'NhaSX', 'NamSX', 'ThongSo', 'ViTri', 'NghiemNgat',
    'DonViKD', 'SoGiayKD', 'NgayKD', 'NgayHetHan', 'ChuKy', 'KetQua', 'NgayKhaiBao', 'GhiChu', 'GhiChuDich',
    'HoatDong', 'LichSu', 'NguoiTao', 'UIDTao', 'LucTao', 'CapNhat', 'SoTem', 'ThuocTB'],
  // Ghi chú mã lỗi của riêng nhà máy (bảng tra lỗi dựng sẵn nằm trong app, không lưu ở đây).
  // Hang: BT (biến tần) · SV (servo / driver) · KHAC
  MaLoi: ['ID', 'Hang', 'Dong', 'Ma', 'TenLoi', 'TenLoiDich', 'CachXuLy', 'CachXuLyDich', 'HoatDong',
    'NguoiTao', 'UIDTao', 'LucTao', 'CapNhat'],
  // Biên bản nghiệm thu động cơ / quạt gió gửi đơn vị ngoài sửa chữa.
  // Một dòng giữ CẢ HAI phần của một lần gửi sửa: Truoc (trước khi sửa) và Sau (nghiệm thu sau sửa), chung một số biên bản.
  // So: BBNT + năm.tháng.ngày / số thứ tự trong ngày, vd BBNT2026.10.08/3 — máy chủ tự đánh số, không trùng.
  // Truoc / Sau (JSON): { chung: {...}, muc: { mã mục: {so, A, B, C, gc, dg: D | K | NA} }, vanBan, vanBanDich, ky: {...}, ketLuan: DAT | CHUA | CHO }
  NghiemThu: ['ID', 'SoBB', 'NgayNT', 'STT', 'Ma', 'TenTB', 'DonVi', 'CvId', 'Truoc', 'Sau', 'KetLuan',
    'NguoiTao', 'UIDTao', 'LucTao', 'CapNhat', 'Xoa', 'DvMay', 'Loai'],
  // Máy nén khí: mỗi máy một dòng. Danh sách riêng vì nhà máy chỉ có MỘT mã máy "Phòng máy nén khí"
  // trong danh mục, còn giờ chạy thì tính cho từng máy.
  // Ma: mã máy trong danh mục (để trống được) · MaCT: mã công tơ nhánh của máy đó (để trống được)
  // BienTan = 1: máy chạy biến tần (mỗi ngày chỉ chạy MỘT trong các máy biến tần)
  // ChuKyGio: số giờ chạy giữa hai lần bảo dưỡng (3000 h) · GioBD: số giờ trên đồng hồ lúc bảo dưỡng gần nhất
  // MocGio (JSON): các mốc phụ [{ten, tenZh, ck, gio}] — ck = chu kỳ giờ, gio = số giờ lúc làm gần nhất
  // CongSuat: lượng khí máy đó cấp được, m³/phút (máy nhà máy 27 m³/phút)
  MayNen: ['ID', 'Ten', 'TenZh', 'Ma', 'MaCT', 'BienTan', 'ChuKyGio', 'GioBD', 'MocGio', 'ThuTu',
    'HoatDong', 'GhiChu', 'NguoiTao', 'CapNhat', 'CongSuat'],
  // Số giờ chạy đọc trên đồng hồ của máy nén khí (cộng dồn, không được giảm).
  // Nguon: GHI (ghi tay) · DOI (ghi lúc đổi máy chạy trong tuần) · BD (ghi lúc bảo dưỡng, đặt lại mốc giờ)
  GioChay: ['ID', 'Ngay', 'MnkID', 'Gio', 'Nguon', 'UID', 'Nguoi', 'Luc', 'GhiChu', 'OpId', 'CapNhat', 'Xoa'],
  // Lịch luân phiên máy nén khí theo tuần: TuNgay = thứ Hai · DsChay (JSON) = danh sách ID máy chạy tuần đó
  // DsChuyen (JSON): các chuyền sản xuất chạy tuần đó — cộng lượng khí để biết cần mấy máy
  LichMNK: ['TuNgay', 'DsChay', 'Nguoi', 'UID', 'GhiChu', 'CapNhat', 'DsChuyen'],
  // Số đo tủ điện nhánh: mỗi tủ mỗi ngày một dòng. MaCT = mã công tơ của lộ đó (E10…E25).
  // NhietDo = chỗ nóng nhất đo được (°C) · DienAp (V) · IA/IB/IC = dòng điện ba pha (A).
  // Ô nào không đo thì để trống, không ghi 0, để biểu đồ không bị kéo xuống.
  DoTu: ['ID', 'Ngay', 'MaCT', 'NhietDo', 'DienAp', 'IA', 'IB', 'IC', 'NguoiDo', 'UID', 'GhiChu', 'OpId', 'Luc', 'CapNhat', 'Xoa'],
  // Phiếu đề nghị mua hàng đã lập (v2.60). SoPhieu: DNMH + năm.tháng.ngày / số thứ tự trong ngày, máy chủ tự đánh.
  // DsHang (JSON): ảnh chụp từng dòng lúc lưu [{ma, erp, ten, tenZh, qc, dv, ton, tonMin, sl, may, mayTen, gc}]
  // — kho đổi sau này thì phiếu cũ vẫn in ra đúng như lúc lập. TrangThai: CHO (chờ đặt) · DA_DAT · DA_VE
  DatMua: ['ID', 'SoPhieu', 'Ngay', 'STT', 'BoPhan', 'DsHang', 'SoMH', 'TrangThai', 'GhiChu', 'NguoiTao', 'UIDTao', 'LucTao', 'CapNhat', 'Xoa'],
  // Sản phẩm của công ty (v2.71) — thông tin bảo mật, chỉ tài khoản có quyền xemsp mới nhận.
  // Ma: mã hiệu sản phẩm. Chuyen: các chuyền chạy sản phẩm, ngăn bằng dấu phẩy. Một mã chạy nhiều chuyền mà thông số
  // (khuôn hàn biên, định hình…) khác nhau thì mỗi chuyền một bản ghi: cặp Ma + Chuyen là duy nhất.
  // ThongSo (JSON): [[nhãn, giá trị tiếng Trung, giá trị tiếng Việt]] theo thứ tự. Anh (JSON): [{id}] ảnh bản vẽ trên Drive (riêng tư).
  SanPham: ['ID', 'Ma', 'Nhom', 'Chuyen', 'ThongSo', 'NgaySX', 'GhiChu', 'Anh', 'NguoiSua', 'CapNhat', 'Xoa'],
  // Kế hoạch sản xuất theo ca (v2.84) — cùng cột với bảng KeHoachCa của app Ghi chú & Tài liệu.
  // ID = "yyyy-MM-dd|ngay" hoặc "yyyy-MM-dd|dem". Theo (JSON): {"VKY01":[{ma,ten,sl,vang}]} — sản phẩm từng chuyền theo biểu,
  // vang = ô mã tô vàng = sản phẩm ĐƯỢC ĐỔI SANG (quy tắc ô vàng: xem khDoiSeqS). XacNhan (JSON): {luc,nguoi,ds:[{m,ten}]}. DangChay = 1: ca đang chạy (chỉ một ca).
  KeHoachCa: ['ID', 'Ngay', 'Dem', 'Nhan', 'Theo', 'GhiChu', 'Tep', 'XacNhan', 'DangChay', 'CapNhat', 'OpId'],
  // Mã trên biểu kế hoạch → sản phẩm đã chọn tay. Lưu TÊN sản phẩm (cột Ma của SanPham), không lưu ID vì ID mỗi app khác nhau.
  KhMa: ['ID', 'SanPham', 'CapNhat'],
  // Kế hoạch tuần (v2.110) — biểu 周生产排程表, chỉ là DỰ KIẾN: không đổi ca, không đổi sản phẩm đang chạy.
  // Mỗi dòng một ca: ID = "yyyy-MM-dd|ngay" / "yyyy-MM-dd|dem". Theo (JSON) như KeHoachCa: {"VKY01":[{ma,ten,vang}]}.
  // Nhập lại file là thay toàn bộ bảng (kế hoạch tuần mới nhất luôn đúng hơn bản cũ).
  KeHoachTuan: ['ID', 'Ngay', 'Dem', 'Theo', 'Tep', 'Sheet', 'Nguoi', 'CapNhat']
};
var COT_SO = { May: ['ChuKy', 'HoatDong'], LichSu: [], NguoiDung: ['HoatDong'], CongTo: ['HeSo', 'HoatDong'], ChiSo: [], KhoLK: [], NhatKy: [],
  CongViec: ['So', 'CanKiemTra', 'PhutDung'], ViecLap: ['CanKiemTra', 'HoatDong'], TaiLieu: ['KichThuoc', 'DaiDien', 'Xoa', 'ConTrenDrive', 'HienHanh'],
  NguoiTruc: ['ThuTu', 'HoatDong', 'Cap'], KiemDinh: ['NamSX', 'ChuKy', 'NghiemNgat', 'HoatDong'], MaLoi: ['HoatDong'], NghiemThu: ['STT', 'Xoa'],
  NhapKho: ['SoDong', 'SoMa', 'Moi', 'DoiTon', 'Het', 'VeLai', 'Gop', 'Tang'],
  MayNen: ['BienTan', 'ChuKyGio', 'GioBD', 'ThuTu', 'HoatDong', 'CongSuat'], GioChay: ['Gio'], LichMNK: [],
  DoTu: ['NhietDo', 'DienAp', 'IA', 'IB', 'IC'], DatMua: ['STT', 'SoMH', 'Xoa'], SanPham: ['Xoa'], KeHoachCa: ['Dem', 'DangChay'], KhMa: [], KeHoachTuan: ['Dem'] };
// Cột số có định dạng riêng (giữ phần thập phân khi xem trên sheet)
var COT_DD = { ChiSo: { CSTruoc: '#,##0.###', TieuThuKy: '#,##0.###' },
  MayNen: { GioBD: '#,##0.#', CongSuat: '#,##0.##' }, GioChay: { Gio: '#,##0.#' }, Chuyen: { KhiNen: '#,##0.##' },
  DoTu: { NhietDo: '#,##0.#', DienAp: '#,##0.#', IA: '#,##0.#', IB: '#,##0.#', IC: '#,##0.#' } };

// Thông số công tơ (mã OBIS). Quản trị sửa được trong app (lưu ở Script Properties THONG_SO).
// tich = true: chỉ số cộng dồn → tiêu thụ = (kỳ này − kỳ trước) × hệ số nhân.
var THONG_SO_MAC_DINH = [
  { ma: '1.8.0', ten: 'Tổng kWh chiều giao (A+)', zh: '正向有功总电量', dv: 'kWh', tich: true },
  { ma: '1.8.1', ten: 'Giờ bình thường (BT)', zh: '平段电量', dv: 'kWh', tich: true },
  { ma: '1.8.2', ten: 'Giờ cao điểm (CĐ)', zh: '峰段电量', dv: 'kWh', tich: true },
  { ma: '1.8.3', ten: 'Giờ thấp điểm (TĐ)', zh: '谷段电量', dv: 'kWh', tich: true },
  { ma: '2.8.0', ten: 'Tổng kWh chiều nhận (A−)', zh: '反向有功总电量', dv: 'kWh', tich: true },
  { ma: '3.8.0', ten: 'Vô công chiều giao (R+)', zh: '正向无功总电量', dv: 'kvarh', tich: true },
  { ma: '4.8.0', ten: 'Vô công chiều nhận (R−)', zh: '反向无功总电量', dv: 'kvarh', tich: true }
];

var VAI_TRO = { admin: 'Quản trị · 管理员', quanly: 'Quản lý · 主管', kythuat: 'Kỹ thuật · 技术员' };
var QUYEN = {
  xacnhan: ['admin', 'quanly', 'kythuat'],
  ghiviec: ['admin', 'quanly'],     // ghi việc mới: chỉ Quản lý, Quản trị. Kỹ thuật làm việc được giao và ghi sửa chữa.
  may: ['admin', 'quanly'],
  huy: ['admin', 'quanly'],
  nguoidung: ['admin'],
  caidat: ['admin'],
  thongso: ['admin'],
  khoaky: ['admin', 'quanly'],      // khoá / mở lại kỳ điện, duyệt ngoại lệ, sửa số kỳ đã khoá
  nhatky: ['admin', 'quanly'],
  xemhet: ['admin', 'quanly'],      // xem mọi mục; tài khoản khác chỉ Điện/Nước, Sửa chữa, Bảo dưỡng
  giaoviec: ['admin', 'quanly'],    // giao việc, kiểm tra việc xong, việc lặp lại
  tailieu: ['admin', 'quanly'],     // xem, mở, sắp xếp tài liệu; tài khoản khác chỉ thấy ảnh đại diện của máy
  // Tám quyền xem dữ liệu thiết bị. Vai trò đặt mặc định, từng tài khoản bật / tắt đè lên được
  // (cột Quyen trong trang NguoiDung). Thứ tự ở đây là thứ tự hiện trên màn phân quyền.
  xemsx: ['admin', 'quanly', 'kythuat'],
  xemhcd: ['admin', 'quanly', 'kythuat'],
  tsmay: ['admin', 'quanly', 'kythuat'],
  xuattb: ['admin', 'quanly'],
  suatb: ['admin', 'quanly'],
  xemkho: ['admin', 'quanly', 'kythuat'],
  baocao: ['admin', 'quanly'],
  kiemdinh: ['admin', 'quanly'],
  // Sản phẩm (thông tin bảo mật): mặc định Quản lý, Quản trị; mở riêng cho từng tài khoản được
  xemsp: ['admin', 'quanly'],
  suasp: ['admin', 'quanly'],
  // Sản xuất (v2.85): xem = ô Sản xuất (ca đang chạy, chuyền chạy / dừng, số máy nén khí cần mở);
  // điều hành = nhập kế hoạch, xác nhận ca, chọn sản phẩm cho mã lạ, giờ ca (biểu có tên sản phẩm: cần thêm quyền xem sản phẩm)
  xemkh: ['admin', 'quanly', 'kythuat'],
  dieukh: ['admin', 'quanly']
};
// Chỉ các quyền này mới đặt riêng cho từng người; các quyền khác luôn theo vai trò
var QUYEN_RIENG = ['xemsx', 'xemhcd', 'tsmay', 'xuattb', 'suatb', 'xemkho', 'baocao', 'kiemdinh', 'xemsp', 'suasp', 'xemkh', 'dieukh'];
function quyenSach(v) {
  var o = {}, n = v && typeof v === 'object' ? v : {};
  QUYEN_RIENG.forEach(function (k) { if (n[k] === true || n[k] === false) o[k] = n[k]; });
  return o;
}
var HANH_DONG_GHI = ['confirm', 'undo', 'saveMachine', 'importMachines', 'deleteMachines', 'saveSpot', 'saveLine', 'saveRepair', 'deleteRepair', 'backupNow', 'backupCfg', 'backupRestore', 'archiveRun',
  'saveOT', 'deleteOT', 'saveProfile', 'saveOTCfg',
  'docUpload', 'docLink', 'docDelete', 'docCover', 'docFolder', 'docFolderMap', 'docScan', 'docAssign', 'docCurrent', 'saveGiaDien', 'saveSanLuong', 'saveUser', 'changePin', 'notifySave',
  'saveReading', 'deleteReading', 'saveMeter', 'saveParams', 'saveLists', 'importKho', 'saveKho', 'saveKhoCfg', 'importMin',
  'lockPeriod', 'unlockPeriod', 'approveReading', 'confirmAbnormal', 'saveDienCfg',
  'saveTask', 'updateTask', 'assignTasks', 'saveRecurring', 'saveInspect', 'doInspect', 'deleteInspect', 'importInspect', 'saveFault', 'deleteFault', 'saveAccept', 'deleteAccept',
  'dutySet', 'shiftSet', 'shiftRotate', 'shiftPeople', 'dutyCopy', 'dutyCfg',
  'compSave', 'compHour', 'compHourDel', 'compWeek', 'compRotate', 'compMakeMay', 'savePurchase', 'setPurchase', 'addPart', 'assignPartCode', 'setKhoLoai', 'setKhoTen',
  'saveProduct', 'deleteProduct', 'importProducts', 'khImport', 'khConfirm', 'khMap', 'khGioCa'];

var CAI_DAT_MAC_DINH = {
  nhacTruoc: 3, gio: 7, tgBat: false, tgToken: '', tgChat: '', tgTen: '',
  wwBat: false, wwUrl: '', wwTen: '',               // robot nhóm WeChat Work · 企业微信群机器人
  mailBat: false, baoXong: false, linkApp: '',
  baoViec: true,                     // báo lên Telegram khi giao việc
  baoSX: true,                       // tin nhắc hằng ngày có phần Sản xuất (v2.86)
  trucTu: '17:00', trucDen: '19:30',       // giờ trực mặc định ngày thường
  trucCnTu: '07:30', trucCnDen: '17:00',   // giờ trực mặc định Chủ nhật
  // Danh sách người điểm danh của bộ phận (v2.75.1): ghi theo TÊN người, không theo tài khoản (tài khoản có thể đặt
  // theo vai trò). [{id, ten, tenZh, maThe, chucVu, uid}] — uid: tài khoản app của người đó (nếu có) để người nghỉ
  // ra khỏi lịch trực. ddBoPhan / ddBoPhanZh: tên bộ phận in trên bảng chấm công.
  ddNguoi: [], ddBoPhan: '', ddBoPhanZh: '',
  saoLuuTat: false,                  // true = tắt sao lưu tự động hằng đêm
  maLoai: {},                        // chữ loại theo nhóm: { 'Quạt gió · 风机': 'Q' } → mã máy Q23001 (chữ + 2 số chuyền + 3 số thứ tự)
  // Giá điện sản xuất EVN, cấp 22 kV – dưới 110 kV, chưa VAT (QĐ 1279/QĐ-BCT, từ 10/05/2025). Quản lý sửa trong app khi EVN đổi giá.
  giaDien: [{ tu: '2025-05-10', bt: 1833, cd: 3398, td: 1190 }],
  vatDien: 8,                        // % thuế GTGT trên hoá đơn điện
  sanLuong: {},                      // { 'yyyy-mm': số sản phẩm của tháng } để tính điện trên 1.000 sản phẩm
  dvSanLuong: 'sản phẩm',
  nguongTang: 50, nguongGiam: 50,    // % lệch bình quân ngày so với 3 kỳ trước → cảnh báo bất thường
  khoGanHet: 1,                      // tồn còn bao nhiêu thì coi là GẦN HẾT (linh kiện chưa đặt tồn kho an toàn)
  khoPhanTram: 15,                   // linh kiện có tồn kho an toàn: báo THIẾU khi tồn tụt xuống dưới bao nhiêu % mức an toàn
  // Ca làm việc ghi trên đơn tăng ca (mẫu giấy 自愿加班申请单). Giờ chỉ là gợi ý điền sẵn, Quản lý sửa trong app.
  caTangCa: [
    { k: 'HC', ten: 'Hành chính', zh: '行政班', tu: '17:30', den: '19:30' },
    { k: 'NGAY', ten: 'Ca ngày', zh: '日班', tu: '20:00', den: '22:00' },
    { k: 'DEM', ten: 'Ca đêm', zh: '夜班', tu: '06:00', den: '08:00' },
    { k: 'CN', ten: 'Chủ nhật', zh: '周日班', tu: '08:00', den: '17:00' }
  ],
  gioTCThang: 40,                    // giờ tăng ca tối đa một tháng (Bộ luật Lao động 2019)
  gioTCNam: 200,                     // giờ tăng ca tối đa một năm
  caNgayTu: '07:30', caDemTu: '19:30', // giờ bắt đầu ca ngày / ca đêm (kế hoạch sản xuất theo ca)
  caTuDongTat: false                   // true = không tự đổi ca theo giờ, chỉ đổi khi bấm xác nhận
};

var MAU_MAY = [
  ["M001", "喷印机 VKY01", "Máy in phun · 喷印机", 20, "2026-10-12"],
  ["M002", "喷印机 VKY06", "Máy in phun · 喷印机", 20, "2026-10-09"],
  ["M003", "喷印机 VKY08", "Máy in phun · 喷印机", 20, "2026-10-10"],
  ["M004", "喷印机 VKY09", "Máy in phun · 喷印机", 20, "2026-09-27"],
  ["M005", "喷印机 VKY16", "Máy in phun · 喷印机", 20, "2026-10-09"],
  ["M006", "喷印机 VKY17", "Máy in phun · 喷印机", 20, "2026-10-10"],
  ["M007", "喷印机 VKY18", "Máy in phun · 喷印机", 20, "2026-09-27"],
  ["M008", "喷印机 VKY21", "Máy in phun · 喷印机", 20, "2026-10-12"],
  ["M009", "喷印机 VKY23", "Máy in phun · 喷印机", 20, "2026-09-26"],
  ["M010", "喷印机 Kho ngũ kim", "Máy in phun · 喷印机", 60, "2026-10-01"],
  ["M011", "打包机Máy đóng bao 01", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M012", "打包机Máy đóng bao 02", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M013", "打包机Máy đóng bao 03", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M014", "打包机Máy đóng bao 04", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M015", "打包机Máy đóng bao 05", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M016", "打包机Máy đóng bao 06", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M017", "打包机Máy đóng bao 07", "Máy đóng bao · 打包机", 45, "2026-11-07"],
  ["M018", "Máy hút bụi VKY01", "Máy hút bụi · 吸尘器", 45, "2026-09-28"],
  ["M019", "Máy hút bụi VKY02", "Máy hút bụi · 吸尘器", 45, "2026-09-28"],
  ["M020", "Máy hút bụi VKY03", "Máy hút bụi · 吸尘器", 45, "2026-09-28"],
  ["M021", "Máy hút bụi VKY04", "Máy hút bụi · 吸尘器", 45, "2026-09-28"],
  ["M022", "Máy hút bụi VKY06", "Máy hút bụi · 吸尘器", 45, "2026-09-28"],
  ["M023", "Máy hút bụi VKY08", "Máy hút bụi · 吸尘器", 45, "2026-09-28"],
  ["M024", "Máy hút bụi VKY09", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M025", "Máy hút bụi VKY10", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M026", "Máy hút bụi VKY12", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M027", "Máy hút bụi VKY13", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M028", "Máy hút bụi VKY15", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M029", "Máy hút bụi VKY16", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M030", "Máy hút bụi VKY17", "Máy hút bụi · 吸尘器", 45, "2026-10-01"],
  ["M031", "空调01车间", "Điều hòa · 空调", 30, "2026-10-05"],
  ["M032", "空调02车间", "Điều hòa · 空调", 30, "2026-10-06"],
  ["M033", "Máy băm phế + Máy ép phế xưởng 1", "Máy băm, ép phế · 废料机", 20, "2026-10-01"],
  ["M034", "Máy băm phế + Máy ép phế xưởng 2", "Máy băm, ép phế · 废料机", 20, "2026-10-01"],
  ["M035", "Máy bơm khu vực XLNT", "Bơm nước · 水泵", 45, "2026-10-03"],
  ["M036", "Bơm nước khu vực cầu công", "Bơm nước · 水泵", 40, "2026-10-04"],
  ["M037", "Máy phát điện và phòng điện", "Điện · 电力", 30, "2026-10-06"],
  ["M038", "Phòng máy nén khí", "Khí nén · 空压机", 15, "2026-10-07"],
  ["M039", "电柜一号车间Tủ điện xưởng 1", "Điện · 电力", 15, "2026-09-24"],
  ["M040", "电柜二号车间Tủ điện xưởng 2", "Điện · 电力", 15, "2026-10-07"],
];
var MAU_LS = [
  ["M001", "2026-09-06", "裴文终", "已经保养"],
  ["M009", "2026-09-06", "裴文终", "已经保养"],
  ["M002", "2026-09-19", "裴文终", "已经保养"],
  ["M005", "2026-09-19", "裴文终", "已经保养"],
  ["M006", "2026-09-20", "裴文终", "已经保养"],
  ["M003", "2026-09-20", "裴文终", "已经保养"],
  ["M008", "2026-09-22", "裴文终", "已经保养"],
  ["M001", "2026-09-22", "裴文终", "已经保养"],
  ["M038", "2026-09-22", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M040", "2026-09-22", "Đỗ Văn Hồng, 阿杰", "已经保养"],
  ["M011", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M012", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M013", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M014", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M015", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M016", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
  ["M017", "2026-09-23", "Lê Minh Tiến, Nguyễn tuấn", "已经保养"],
];

// ===================== Điểm vào =====================
function doGet() {
  return traVe({ ok: true, data: { app: 'lich-bao-duong', phienBan: PHIEN_BAN } });
}

function doPost(e) {
  var req;
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (x) { return traVe({ ok: false, code: 'YEU_CAU', message: 'Yêu cầu không hợp lệ' }); }
  return traVe(xuLy(req));
}

function traVe(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

var TIN_CHO = [];
var DA_TIEU_DE = {};  // trang đã kiểm dòng tiêu đề trong lần chạy này

function xuLy(req) {
  TIN_CHO = []; DA_TIEU_DE = {}; DU_COT = {}; DICH_LOI = false;
  var kq, lock = null;
  try {
    req = req || {};
    var a = String(req.action || '');
    if (HANH_DONG_GHI.indexOf(a) >= 0) {
      lock = LockService.getScriptLock();
      if (!lock.tryLock(25000)) throw loi('BAN', 'Máy chủ đang bận · 服务器繁忙');
    }
    kq = { ok: true, data: dieuHuong(a, req.payload || {}, req) };
  } catch (e) {
    kq = { ok: false, code: (e && e.code) || 'LOI', message: String((e && e.message) || e) };
    if (e && e.data !== undefined) kq.data = e.data;
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (x) { /* bỏ qua */ } }
  }
  guiTinCho();
  return kq;
}

function dieuHuong(a, p, req) {
  if (a === 'ping') return { phienBan: PHIEN_BAN };
  if (a === 'login') return dangNhap(p, req.device);
  var u = xacThuc(req.token);
  switch (a) {
    case 'data':
      try { nhapSoDienExcel(); } catch (e) { console.log('nhapSoDienExcel: ' + (e && e.message || e)); }
      try { nangCapLanDau(); } catch (e) { console.log('nangCapLanDau: ' + (e && e.message || e)); }
      try { taoViecLap(false); } catch (e) { console.log('taoViecLap: ' + (e && e.message || e)); }
      try { dichBu(8, false); } catch (e) { console.log('dichBu: ' + (e && e.message || e)); }
      try { tuDongDoiCa(false); } catch (e) { console.log('tuDongDoiCa: ' + (e && e.message || e)); }
      return layDuLieu(u);
    case 'history': return {
      lichSu: docLichSu().filter(function (x) { return x.ngay.slice(0, 4) === String(p.nam); }).map(sachLS),
      chiSo: docChiSo().filter(function (x) { return x.ky.slice(0, 4) === String(p.nam) && x.trangThai !== 'HUY'; }).map(sachCS),
      luuTru: luuTruCongKhai(docLuuTru()[String(p.nam)])
    };
    case 'confirm': canQuyen(u, 'xacnhan'); return xacNhan(u, p, s(req.opId));
    case 'undo': return huyXacNhan(u, p);
    case 'saveMachine': canQuyen(u, 'may'); return luuMay(u, p);
    case 'importMachines': canQuyen(u, 'may'); canQuyen(u, 'suatb'); return nhapThietBi(u, p);
    case 'saveMaLoai': canQuyen(u, 'may'); canQuyen(u, 'suatb'); return luuMaLoai(u, p);
    case 'unitCodes': canQuyen(u, 'may'); canQuyen(u, 'suatb'); return danhMaDV(u, p);
    case 'saveUnit': canQuyen(u, 'may'); canQuyen(u, 'suatb'); return luuDonVi(u, p);
    case 'translate': return dichNhieu(p);
    case 'deleteMachines': canQuyen(u, 'may'); canQuyen(u, 'suatb'); return xoaThietBi(u, p);
    case 'saveSpot': canQuyen(u, 'xacnhan'); return luuViTriMay(u, p);
    case 'saveLine': canQuyen(u, 'may'); return luuChuyen(u, p);
    case 'setLineProduct': canQuyen(u, 'xemsp'); return chonSpChuyen(u, p);
    // Kế hoạch sản xuất theo ca: quyền điều hành sản xuất; biểu có tên sản phẩm nên cần thêm quyền xem sản phẩm
    case 'khImport': canQuyen(u, 'dieukh'); canQuyen(u, 'xemsp'); return nhapKeHoach(u, p, s(req.opId));
    case 'khConfirm': canQuyen(u, 'dieukh'); canQuyen(u, 'xemsp'); return xacNhanCa(u, p);
    case 'khMap': canQuyen(u, 'dieukh'); canQuyen(u, 'xemsp'); return luuKhMa(u, p);
    case 'khGioCa': canQuyen(u, 'dieukh'); return luuGioCa(u, p);
    case 'khTuanImport': canQuyen(u, 'dieukh'); canQuyen(u, 'xemsp'); return nhapKeHoachTuan(u, p);
    case 'shiftHistory': canQuyen(u, 'xemkh'); return { lichSuCa: lichSuCa(p, coQuyen(u, 'xemsp')) };
    case 'saveLists': canQuyen(u, 'may'); return luuDanhSach(u, p);
    case 'catalogFind': canQuyen(u, 'xemkho'); return khoTim(p);
    case 'addPart': canQuyen(u, 'xacnhan'); return themLKMot(u, p);
    case 'assignPartCode': canQuyen(u, 'may'); return ganMaERP(u, p);
    case 'users': canQuyen(u, 'nguoidung'); return { users: dsNguoiDung().map(congKhaiAdmin) };
    case 'saveUser': canQuyen(u, 'nguoidung'); return luuNguoiDung(u, p);
    case 'changePin': return doiPin(u, p);
    case 'notifyGet': canQuyen(u, 'caidat'); return layCaiDatBaoTin();
    case 'notifySave': canQuyen(u, 'caidat'); return luuCaiDatBaoTin(p);
    case 'notifyChats': canQuyen(u, 'caidat'); return timNhomTelegram(p);
    case 'notifyTest': canQuyen(u, 'caidat'); return guiThu();
    case 'saveReading': canQuyen(u, 'xacnhan'); return ghiChiSo(u, p, s(req.opId));
    case 'deleteReading': return xoaChiSo(u, p);
    case 'approveReading': canQuyen(u, 'khoaky'); return duyetChiSo(u, p);
    case 'confirmAbnormal': canQuyen(u, 'khoaky'); return xacNhanBatThuong(u, p);
    case 'lockPeriod': canQuyen(u, 'khoaky'); return khoaKy(u, p);
    case 'unlockPeriod': canQuyen(u, 'khoaky'); return moKhoaKy(u, p);
    case 'saveDienCfg': canQuyen(u, 'caidat'); return luuCauHinhDien(u, p);
    case 'docUpload': canQuyen(u, 'tailieu'); return taiLenTaiLieu(u, p);
    case 'docLink': canQuyen(u, 'tailieu'); return themLienKet(u, p);
    case 'docDelete': canQuyen(u, 'tailieu'); return xoaTaiLieu(u, p);
    case 'docCover': canQuyen(u, 'tailieu'); return datDaiDien(u, p);
    case 'docGet': canQuyen(u, 'tailieu'); return layTaiLieu(p);
    case 'docFolder': canQuyen(u, 'tailieu'); return datThuMucTL(u, p);
    case 'docFolderMap': canQuyen(u, 'tailieu'); return datNhomThuMuc(u, p);
    case 'docScan': canQuyen(u, 'tailieu'); return quetDrive(u, p);
    case 'docAssign': canQuyen(u, 'tailieu'); return ganTaiLieu(u, p);
    case 'docCurrent': canQuyen(u, 'tailieu'); return datHienHanh(u, p);
    case 'docInfo': canQuyen(u, 'tailieu'); return { tlInfo: tlThongTin() };
    case 'saveGiaDien': canQuyen(u, 'may'); return luuGiaDien(u, p);
    case 'saveSanLuong': canQuyen(u, 'may'); return luuSanLuong(u, p);
    case 'backupInfo': canQuyen(u, 'caidat'); try { datLichSaoLuu(); } catch (e) { /* chưa cấp quyền ScriptApp */ } return thongTinSaoLuu();
    case 'backupNow': canQuyen(u, 'caidat'); saoLuu('Sao lưu tay · ' + u.ten); return thongTinSaoLuu();
    case 'backupCfg': canQuyen(u, 'caidat'); return caiSaoLuu(u, p);
    case 'backupRestore': canQuyen(u, 'caidat'); return khoiPhuc(u, p);
    case 'archiveInfo': canQuyen(u, 'caidat'); return { nam: demLuuTru(), luuTru: docLuuTru() };
    case 'archiveRun': canQuyen(u, 'caidat'); return luuTruNam(u, p);
    case 'saveBanner': canQuyen(u, 'caidat'); return luuBanner(u, p);
    case 'photo': return docAnh(p);
    case 'photos': return docNhieuAnh(p);
    case 'productThumbs': canQuyen(u, 'xemsp'); canQuyen(u, 'suasp'); return spAnhNhoLo(u, p);
    case 'audit': canQuyen(u, 'nhatky'); return docNhatKy(p);
    case 'saveMeter': canQuyen(u, 'may'); return luuCongTo(u, p);
    case 'saveParams': canQuyen(u, 'thongso'); return luuThongSo(p);
    case 'catalog': canQuyen(u, 'xemhet'); return layKho();
    case 'importKho': canQuyen(u, 'may'); return nhapKho(u, p);
    case 'saveKho': canQuyen(u, 'may'); return luuKho(u, p);
    case 'setKhoLoai': canQuyen(u, 'may'); return khoDatLoai(u, p);
    case 'setKhoTen': canQuyen(u, 'may'); return khoDatTen(u, p);
    case 'savePurchase': canQuyen(u, 'xemhet'); return luuDatMua(u, p);
    case 'saveProduct': canQuyen(u, 'xemsp'); canQuyen(u, 'suasp'); return luuSanPham(u, p);
    case 'deleteProduct': canQuyen(u, 'xemsp'); canQuyen(u, 'suasp'); return xoaSanPham(u, p);
    case 'importProducts': canQuyen(u, 'xemsp'); canQuyen(u, 'suasp'); return nhapSanPham(u, p);
    case 'setPurchase': canQuyen(u, 'xemhet'); return suaDatMua(u, p);
    case 'saveKhoCfg': canQuyen(u, 'may'); return luuKhoCfg(u, p);
    case 'saveInspect': canQuyen(u, 'may'); return luuKiemDinh(u, p);
    case 'doInspect': canQuyen(u, 'may'); return ghiKiemDinh(u, p);
    case 'deleteInspect': canQuyen(u, 'may'); return xoaKiemDinh(u, p);
    case 'importInspect': canQuyen(u, 'may'); return nhapKiemDinh(u, p);
    case 'saveFault': canQuyen(u, 'may'); return luuMaLoi(u, p);
    case 'deleteFault': canQuyen(u, 'may'); return xoaMaLoi(u, p);
    case 'saveAccept': canQuyen(u, 'xacnhan'); return luuNghiemThu(u, p);
    case 'deleteAccept': canQuyen(u, 'xacnhan'); return xoaNghiemThu(u, p);
    case 'saveAcceptTpl': canQuyen(u, 'xacnhan'); canQuyen(u, 'giaoviec'); return luuNTMau(u, p);
    case 'importMin': canQuyen(u, 'may'); return nhapTonMin(u, p);
    case 'saveTask': canQuyen(u, 'ghiviec'); return luuCongViec(u, p, s(req.opId));
    case 'updateTask': canQuyen(u, 'xacnhan'); return capNhatCongViec(u, p, s(req.opId));
    case 'saveOT': return luuTangCa(u, p, s(req.opId));
    case 'deleteOT': return xoaTangCa(u, p);
    case 'saveProfile': return luuHoSo(u, p);
    case 'saveOTCfg': canQuyen(u, 'may'); return luuCaTangCa(u, p);
    case 'saveRepair': canQuyen(u, 'xacnhan'); return luuSuaChua(u, p, s(req.opId));
    case 'deleteRepair': canQuyen(u, 'xacnhan'); return xoaSuaChua(u, p);
    case 'assignTasks': canQuyen(u, 'giaoviec'); return giaoNhieuViec(u, p, s(req.opId));
    case 'saveRecurring': canQuyen(u, 'giaoviec'); return luuViecLap(u, p);
    case 'dutySet': canQuyen(u, 'giaoviec'); return luuLichTruc(u, p);
    case 'attendanceSet': canQuyen(u, 'giaoviec'); return luuDiemDanh(u, p);
    case 'lineInsightDone': canQuyen(u, 'xemhet'); return luuNDXong(u, p);
    case 'attendancePeople': canQuyen(u, 'giaoviec'); return luuNguoiDD(u, p);
    case 'shiftSet': canQuyen(u, 'giaoviec'); return luuPhanCa(u, p);
    case 'shiftRotate': canQuyen(u, 'giaoviec'); return luanPhienTuan(u, p);
    case 'shiftPeople': canQuyen(u, 'giaoviec'); return luuNguoiTruc(u, p);
    case 'dutyCopy': canQuyen(u, 'giaoviec'); return chepLichTruc(u, p);
    case 'dutyCfg': canQuyen(u, 'giaoviec'); return luuGioTruc(u, p);
    // Máy nén khí: danh sách do Quản lý sửa; giờ chạy và đổi máy trong tuần thì kỹ thuật cũng ghi được
    case 'compSave': canQuyen(u, 'may'); return luuMayNen(u, p);
    case 'tuGhi': canQuyen(u, 'xacnhan'); return ghiDoTu(u, p, s(req.opId));
    case 'tuXoa': canQuyen(u, 'giaoviec'); return xoaDoTu(u, p);
    case 'compHour': canQuyen(u, 'xacnhan'); return ghiGioChay(u, p, s(req.opId));
    case 'compHourDel': canQuyen(u, 'giaoviec'); return xoaGioChay(u, p);
    case 'compWeek': canQuyen(u, 'xacnhan'); return luuLichMNK(u, p);
    case 'compRotate': canQuyen(u, 'xacnhan'); return goiYLichMNK(u, p);
    case 'compMakeMay': canQuyen(u, 'may'); return taoMayTuMNK(u, p);
  }
  throw loi('KHONG_HIEU', 'Máy chủ chưa hiểu yêu cầu này: ' + a);
}

// ===================== Tiện ích =====================
function loi(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
// Mã bản ghi mới: đánh số tăng dần trong cùng một giây, không bốc số ngẫu nhiên.
// Hai bản ghi trùng mã sẽ mở nhầm, xoá nhầm, hoặc bị từ chối với lỗi "Trùng mã".
// daCo: bản đồ các mã đang dùng; hàm tự đánh dấu mã vừa cấp nên gọi nhiều lần trong một lượt vẫn khác nhau.
function idMoi(tien, daCo) {
  var dau = tien + Utilities.formatDate(bayGio(), TZ, 'yyMMddHHmmss'), i = 1, id;
  do { id = dau + (i < 1000 ? ('00' + i).slice(-3) : i); i++; } while (daCo[id]);
  daCo[id] = 1;
  return id;
}
function dsIdCo(ds) { var o = {}; ds.forEach(function (x) { o[x.id] = 1; }); return o; }
function s(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function pad2(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
function hd(v) { return !(v === 0 || v === '0' || v === false || String(v).toUpperCase() === 'FALSE'); }
// Ngược với hd: ô trống nghĩa là chưa bật. Dùng cho cờ Xoa, vì mặc định phải là chưa xoá.
function co(v) { return v === 1 || v === '1' || v === true || String(v).toUpperCase() === 'TRUE'; }
function catChu(v, n) { return s(v).replace(/\s+/g, ' ').slice(0, n); }
function catNhieuDong(v, n) { return s(v).replace(/\r/g, '').slice(0, n); }
// Chặn chữ bắt đầu bằng = + - @ bị Google Sheets hiểu là công thức
function anToan(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }
function bayGio() { return new Date(Date.now() + (typeof __clock !== 'undefined' ? __clock.off : 0)); }
function homNayStr() { return Utilities.formatDate(bayGio(), TZ, 'yyyy-MM-dd'); }
function thoiGianStr() { return Utilities.formatDate(bayGio(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function ngayStr(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var t = s(v), m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]);
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return m[3] + '-' + pad2(m[2]) + '-' + pad2(m[1]);
  return '';
}
function tgStr(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss') : s(v); }
function hopLeNgay(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  var x = new Date(d + 'T00:00:00Z');
  return !isNaN(x.getTime()) && x.toISOString().slice(0, 10) === d && d >= '2000-01-01' && d <= '2100-12-31';
}
function congNgay(d, n) { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function soNgay(a, b) { return Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 86400000); }
function ngayVN(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
function hex(b) { return b.map(function (x) { var h = ((x + 256) % 256).toString(16); return h.length < 2 ? '0' + h : h; }).join(''); }

// ===================== Trang tính =====================
var DU_COT = {};      // trang đã đủ số cột trong lần chạy này
function trang(ten) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(ten);
  if (!sh) {
    sh = ss.insertSheet(ten);
    var cot = BANG[ten];
    // Trang mới của Google Sheet chỉ có 26 cột (A–Z): bảng nhiều cột hơn thì thêm cột trước
    if (sh.getMaxColumns() < cot.length) sh.insertColumnsAfter(sh.getMaxColumns(), cot.length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, cot.length).setValues([cot]).setFontWeight('bold').setBackground('#16211F').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    cot.forEach(function (c, i) {
      sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat(dinhDangCot(ten, c));
    });
  } else if (!DU_COT[ten]) {
    // Trang cũ được thêm cột mới ở cuối (vd CongViec v2.2 → v2.3) có thể vượt quá số cột đang có
    if (sh.getMaxColumns() < BANG[ten].length) sh.insertColumnsAfter(sh.getMaxColumns(), BANG[ten].length - sh.getMaxColumns());
  }
  DU_COT[ten] = 1;
  return sh;
}
function laSo(ten, c) { return (COT_SO[ten] || []).indexOf(c) >= 0; }
function dinhDangCot(ten, c) { return (COT_DD[ten] || {})[c] || (laSo(ten, c) ? '0' : '@'); }
function dinhDang(ten) { return BANG[ten].map(function (c) { return dinhDangCot(ten, c); }); }
function docTho(ten) {
  var sh = trang(ten), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, BANG[ten].length).getValues();
}
function themNhieu(ten, rows) {
  if (!rows.length) return;
  var sh = trang(ten), r = sh.getLastRow() + 1, can = r + rows.length - 1;
  if (can > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), can - sh.getMaxRows() + 200);
  var dd = dinhDang(ten).slice(0, rows[0].length);
  sh.getRange(r, 1, rows.length, rows[0].length)
    .setNumberFormats(rows.map(function () { return dd; })).setValues(rows);
}
function themDong(ten, arr) { themNhieu(ten, [arr]); }
function suaDong(ten, r, arr) {
  trang(ten).getRange(r, 1, 1, arr.length).setNumberFormats([dinhDang(ten).slice(0, arr.length)]).setValues([arr]);
}

// ----- Máy -----
// Khối thiết bị: SX = thiết bị sản xuất (nằm trong các chuyền), HCD = thiết bị phụ trợ.
// Để trống với máy cũ chưa phân khối; app tự đoán theo nhóm khi hiển thị.
var KHOI_MAY = { SX: 'Thiết bị sản xuất · 生产设备', HCD: 'Thiết bị phụ trợ · 辅助设备' };
function khoiHopLe(v) { var k = s(v).toUpperCase(); return KHOI_MAY[k] ? k : ''; }
// So tên bỏ dấu, bỏ khoảng trắng thừa — để nhận ra chuyền bị nhập lại thành máy dù gõ khác nhau
function chuanTen(v) {
  return s(v).toLowerCase().replace(/[àáảãạăằắẳẵặâầấẩẫậ]/g, 'a').replace(/[èéẻẽẹêềếểễệ]/g, 'e')
    .replace(/[ìíỉĩị]/g, 'i').replace(/[òóỏõọôồốổỗộơờớởỡợ]/g, 'o').replace(/[ùúủũụưừứửữự]/g, 'u')
    .replace(/[ỳýỷỹỵ]/g, 'y').replace(/đ/g, 'd').replace(/[^a-z0-9\u4e00-\u9fff]+/g, '');
}
// Thông số kỹ thuật: [[nhãn, giá trị], ...] — mỗi loại máy một bộ nhãn riêng, không ép vào khuôn chung.
// Giữ nguyên thứ tự người nhập để xuất Excel ra đúng cột như bảng gốc của nhà máy.
function thongSoSach(v) {
  if (!Array.isArray(v)) return [];
  var out = [];
  for (var i = 0; i < v.length && out.length < 40; i++) {
    var o = v[i];
    var nhan = catChu(Array.isArray(o) ? o[0] : (o && o.nhan), 60);
    var gt = catNhieuDong(Array.isArray(o) ? o[1] : (o && o.giaTri), 2000);
    if (nhan) out.push([nhan, gt]);
  }
  return out;
}
// Chi tiết: bản ghi gộp (quạt gió của một chuyền, máy keo của một chuyền) giữ danh sách
// từng đơn vị con ở đây — [{cot: [[nhãn, giá trị], ...]}] — để mở ra xem được từng cái.
function chiTietSach(v) {
  if (!Array.isArray(v)) return [];
  var out = [];
  for (var i = 0; i < v.length && out.length < 200; i++) {
    var hang = thongSoSach(Array.isArray(v[i]) ? v[i] : (v[i] && v[i].cot));
    if (hang.length) out.push({ cot: hang });
  }
  return out;
}
function mayTuDong(r, i) {
  return {
    ma: s(r[0]), ten: s(r[1]), tenPhu: s(r[2]), nhom: s(r[3]), viTri: s(r[4]),
    chuKy: Math.round(Number(r[5])) || 0, hanKeTiep: ngayStr(r[6]), noiDung: s(r[7]),
    hoatDong: hd(r[8]), capNhat: tgStr(r[9]), hangMuc: docJson(r[10], []), linhKien: docJson(r[11], []),
    phuTrach: s(r[12]), ngayDuaVao: ngayStr(r[13]), chuyen: s(r[14]).toUpperCase(), maHT: s(r[15]),
    khoi: khoiHopLe(r[16]), thongSo: docJson(r[17], []), xoa: co(r[18]),
    chiTiet: docJson(r[19], []), _r: i + 2
  };
}
function mayThanhDong(m) {
  return [m.ma, anToan(m.ten), anToan(m.tenPhu), anToan(m.nhom), anToan(m.viTri), m.chuKy, m.hanKeTiep,
    anToan(m.noiDung), m.hoatDong ? 1 : 0, m.capNhat,
    m.hangMuc && m.hangMuc.length ? JSON.stringify(m.hangMuc) : '', m.linhKien && m.linhKien.length ? JSON.stringify(m.linhKien) : '',
    anToan(m.phuTrach || ''), m.ngayDuaVao || '', m.chuyen || '', anToan(m.maHT || ''),
    m.khoi || '', m.thongSo && m.thongSo.length ? JSON.stringify(m.thongSo) : '', m.xoa ? 1 : 0,
    m.chiTiet && m.chiTiet.length ? JSON.stringify(m.chiTiet) : ''];
}
function docJson(v, macDinh) {
  var t = s(v); if (!t) return macDinh;
  try { var o = JSON.parse(t); return o === null || o === undefined ? macDinh : o; } catch (e) { return macDinh; }
}
function dsMay() { return docTho('May').map(mayTuDong).filter(function (m) { return m.ma && !m.xoa; }); }
// Kể cả máy đã xoá — chỉ dùng khi cần tìm lại đúng dòng trong sheet
function dsMayHet() { return docTho('May').map(mayTuDong).filter(function (m) { return m.ma; }); }
// Máy mà tài khoản này được xem. Khối nào bị tắt thì máy khối đó không rời máy chủ,
// và không có quyền xem thông số thì bảng thông số cũng không được gửi đi.
function mayChoXem(u) {
  var sx = coQuyen(u, 'xemsx'), hcd = coQuyen(u, 'xemhcd'), ts = coQuyen(u, 'tsmay');
  return dsMay().filter(function (m) {
    var k = khoiCuaMay(m);
    return k === 'SX' ? sx : hcd;
  }).map(function (m) {
    var o = sachMay(m);
    if (!ts) { o.thongSo = []; o.chiTiet = []; }
    return o;
  });
}
// Máy cũ chưa khai khối thì đoán theo tên nhóm, để việc phân quyền không bỏ sót máy nào
var KHOI_DOAN_SX = /chuy[eề]n|d[aâ]y chuy|đ[oó]ng g[oó]i|in phun|keo|d[aá]n th[uù]ng|kim lo[aạ]i|mi[eệ]ng t[uú]i|生产线|包装|喷印|胶机|封箱|封口|金属/i;
// Quạt gió, hút bụi… tuy gắn theo chuyền nhưng là thiết bị phụ trợ, nên phải so khối này trước
var KHOI_DOAN_HCD = /qu[aạ]t|h[uú]t b[uụ]i|đ[oó]ng bao|[eé]p ki[eệ]n|n[eé]n kh[ií]|kh[ií] n[eé]n|s[aấ]y kh[ií]|b[ìi]nh ch[uứ]a|đi[eề]u h[oò]a|tr[aạ]m đi[eệ]n|bi[eế]n [aá]p|c[aá]p đi[eệ]n|b[oơ]m|pccc|b[aă]m|ph[eế]|th[oổ]i b[uụ]i|đi[eệ]n|风机|吸尘|打包|空压|干燥|储气|空调|变电|变压|电缆|水泵|消防|废料|风淋|电力/i;
function khoiCuaMay(m) {
  if (m.khoi === 'SX' || m.khoi === 'HCD') return m.khoi;
  var n = (m.nhom || '') + ' ' + (m.ten || '');
  if (KHOI_DOAN_HCD.test(n)) return 'HCD';
  if (KHOI_DOAN_SX.test(n)) return 'SX';
  return m.chuyen ? 'SX' : 'HCD';
}
function timMay(ma) { ma = s(ma).toUpperCase(); return dsMay().filter(function (m) { return m.ma === ma; })[0] || null; }
function sachMay(m) {
  return { ma: m.ma, ten: m.ten, tenPhu: m.tenPhu, nhom: m.nhom, viTri: m.viTri, chuKy: m.chuKy,
    hanKeTiep: m.hanKeTiep, noiDung: m.noiDung, hoatDong: m.hoatDong, capNhat: m.capNhat,
    hangMuc: m.hangMuc || [], linhKien: m.linhKien || [], phuTrach: m.phuTrach || '', ngayDuaVao: m.ngayDuaVao || '', chuyen: m.chuyen || '',
    maHT: m.maHT || '', khoi: m.khoi || '', thongSo: m.thongSo || [], chiTiet: m.chiTiet || [] };
}
// Mã hiển thị: tối đa 30 ký tự, không trùng mã hệ thống hay mã hiển thị của máy/chuyền khác (không phân biệt hoa thường)
function kiemMaHT(v, maGoc) {
  v = catChu(v, 30);
  if (!v) return '';
  if (/[<>"'`\\]/.test(v)) throw loi('MA_HT_SAI', 'Mã hiển thị có ký tự không hợp lệ · 显示编号含无效字符');
  var k = v.toUpperCase(), goc = s(maGoc).toUpperCase();
  var tatCa = dsMay();
  var trung = tatCa.concat(dsChuyen()).filter(function (x) {
    return x.ma !== goc && (x.ma === k || s(x.maHT).toUpperCase() === k);
  })[0];
  if (trung) throw loi('MA_HT_TRUNG', trung.ma);
  var dv = maDVDung(tatCa)[k];                    // trùng mã của một quạt trong bản ghi gộp
  if (dv) throw loi('MA_HT_TRUNG', dv);
  return v;
}
// ----- Chuyền sản xuất -----
var CH_KHOA = ['ma', 'ten', 'tenZh', 'maTaiSan', 'quyCach', 'nhaSX', 'tinhNang', 'tocDoChuan', 'tocDoThucTe', 'viTri', 'soXuatXuong',
  'ngaySX', 'ngayCaiTao', 'ngayVN', 'ghiChu'];
function chTuDong(r, i) {
  var o = { _r: i + 2 };
  CH_KHOA.forEach(function (k, j) { o[k] = s(r[j]); });
  o.ma = o.ma.toUpperCase(); o.hoatDong = s(r[15]) === '' ? true : hd(r[15]); o.capNhat = tgStr(r[16]); o.maHT = s(r[17]);
  o.khiNen = s(r[18]) === '' ? '' : (Number(r[18]) || 0);
  o.linhKien = docJson(r[19], []);
  // Sản phẩm chuyền đang sản xuất (v2.74): lưu ID sản phẩm, không lưu mã — dữ liệu chuyền gửi cho mọi tài khoản,
  // còn mã / thông số sản phẩm chỉ tài khoản có quyền "Xem sản phẩm" mới nhận được
  o.spDang = s(r[20]); o.spTu = s(r[21]);
  return o;
}
function chThanhDong(o) {
  return CH_KHOA.map(function (k) { return anToan(o[k] || ''); })
    .concat([o.hoatDong === false ? 0 : 1, o.capNhat || '', anToan(o.maHT || ''),
      o.khiNen === '' || o.khiNen === undefined ? '' : o.khiNen,
      o.linhKien && o.linhKien.length ? JSON.stringify(o.linhKien) : '', o.spDang || '', o.spTu || '']);
}
function dsChuyen() { return docTho('Chuyen').map(chTuDong).filter(function (x) { return x.ma; }); }
function sachCh(o) {
  var x = {};
  CH_KHOA.forEach(function (k) { x[k] = o[k] || ''; });
  x.hoatDong = o.hoatDong !== false; x.maHT = o.maHT || '';
  x.khiNen = o.khiNen === '' || o.khiNen === undefined ? '' : o.khiNen;
  x.linhKien = o.linhKien || [];
  x.spDang = o.spDang || ''; x.spTu = o.spTu || '';
  return x;
}
// Chọn sản phẩm chuyền đang sản xuất (spId rỗng = bỏ chọn). Ghi nhật ký để tra lại chuyền chạy mã nào, từ khi nào.
function chonSpChuyen(u, p) {
  var ma = s(p.ma).toUpperCase(), x = dsChuyen().filter(function (c) { return c.ma === ma; })[0];
  if (!x) throw loi('KHONG_CO_CHUYEN', 'Không tìm thấy chuyền · 找不到产线');
  var id = s(p.spId);
  if (id) {
    capNhatTieuDe('SanPham');
    if (!docSanPham().some(function (y) { return y.id === id && !y.xoa; })) throw loi('KHONG_CO', 'Không tìm thấy sản phẩm · 找不到产品');
  }
  capNhatTieuDe('Chuyen');
  var cu = x.spDang || '';
  // Đổi mã xong (v2.86): đóng luôn việc đổi mã đã giao cho đúng lần đổi này
  var dong = /^DM\|/.test(s(p.dm)) ? dongViecDoiMa(s(p.dm).slice(0, 120), ma, u).map(sachCV) : [];
  if (cu === id) return { chuyen: sachCh(x), dsCongViec: dong };
  x.spDang = id; x.spTu = id ? thoiGianStr() + (u.ten ? ' · ' + catChu(u.ten, 60) : '') : '';
  x.capNhat = thoiGianStr();
  suaDong('Chuyen', x._r, chThanhDong(x));
  ghiNhatKy(u, 'DOI_SP_CHUYEN', 'Chuyen', ma, cu, id, 'Đổi sản phẩm đang sản xuất · 更换在产产品');
  return { chuyen: sachCh(x), dsCongViec: dong };
}
// "Đã đổi xong" ở Thay đổi mã (v2.86): đóng việc đổi mã đang mở của lần đổi đó (giống xác nhận bảo dưỡng đóng việc bảo dưỡng).
// Ghi người bấm, giờ xong và thời gian đổi tính từ lúc giao việc (quá 12 giờ thì không ghi — giao từ trước ca).
function dongViecDoiMa(nguon, ma, u) {
  var out = [], bay = thoiGianStr();
  docCongViec().forEach(function (v) {
    if (v.nguon !== nguon || CV_MO.indexOf(v.trangThai) < 0) return;
    capNhatTieuDe('CongViec');
    var bd = v.lucBatDau || v.lucGiao || '', phut = bd ? phutGiua(bd, bay) : -1, gio = bay.slice(11, 16);
    var mat = phut > 0 && phut <= 12 * 60 ? phut : -1;
    v.trangThai = 'DONG'; v.lucXong = bay; v.capNhat = bay;
    if (!v.lucBatDau) v.lucBatDau = bay;
    v.ketQua = 'Đã đổi xong chuyền ' + ma + ' lúc ' + gio + ' — ' + u.ten + (mat > 0 ? ' · mất ' + mat + ' phút' : '');
    v.ketQuaDich = ma + ' 产线已换料 ' + gio + ' — ' + u.ten + (mat > 0 ? ' · 用时' + mat + '分钟' : '');
    v.nhatKy.push({ b: 'xong', luc: bay, uid: u.id, nguoi: u.ten, gc: v.ketQua, op: '' });
    suaDong('CongViec', v._r, cvThanhDong(v));
    out.push(v);
  });
  return out;
}
// ===================== Kế hoạch sản xuất theo ca (v2.84) =====================
// File kế hoạch hằng ngày được đọc ngay trên điện thoại (chỉ giải nén sheet 当天); máy chủ chỉ lưu kết quả theo ca.
// Nhập lại file chỉ thay kế hoạch các ca có trong file; ca đã xác nhận (XacNhan) và ca đang chạy (DangChay) được giữ.
// Giữ 7 ngày gần nhất để xem lại ca trước.
var KH_GIU_NGAY = 7;
var KHC_KHOA = ['id', 'ngay', 'dem', 'nhan', 'theo', 'ghiChu', 'tep', 'xacNhan', 'dangChay', 'capNhat', 'opId'];
var KH_CHUYEN = /^V[A-Z]{0,3}\d{1,3}$/;
function khcTuDong(r, i) {
  var o = { _r: i + 2 };
  KHC_KHOA.forEach(function (k, j) { var v = r[j]; o[k] = k === 'ngay' ? ngayStr(v) : v instanceof Date ? tgStr(v) : s(v); });
  return o;
}
function khcThanhDong(x) {
  return KHC_KHOA.map(function (k) { return k === 'dem' || k === 'dangChay' ? (Number(x[k]) ? 1 : 0) : anToan(s(x[k])); });
}
function docKeHoachCa() { return docTho('KeHoachCa').map(khcTuDong).filter(function (x) { return x.id; }); }
function hanKeHoach() { return Utilities.formatDate(new Date(bayGio().getTime() - KH_GIU_NGAY * 86400000), TZ, 'yyyy-MM-dd'); }
// xemSp = false: chỉ gửi số dòng của từng chuyền (biết chuyền chạy hay dừng), không gửi mã / tên sản phẩm, ghi chú
function sachKHC(x, xemSp) {
  var theo = docJson(x.theo, {}), xn = docJson(x.xacNhan, null);
  var o = { id: x.id, ngay: x.ngay, dem: !!Number(x.dem), nhan: x.nhan, tep: x.tep, dangChay: !!Number(x.dangChay), capNhat: x.capNhat };
  if (xemSp) { o.theo = theo; o.ghiChu = docJson(x.ghiChu, {}); o.xacNhan = xn; return o; }
  o.theo = {};
  Object.keys(theo).forEach(function (m) { o.theo[m] = (Array.isArray(theo[m]) ? theo[m] : []).map(function () { return {}; }); });
  o.ghiChu = {}; o.xacNhan = xn ? { luc: xn.luc, nguoi: xn.nguoi, tuDong: xn.tuDong ? 1 : 0, ds: [], thieu: Array.isArray(xn.thieu) ? xn.thieu : [] } : null;
  return o;
}
// Ca gần đây (v2.86): bảng giữ mọi ca (xem Lịch sử ca) nên khi tải dữ liệu không đọc hết cột Theo (nặng) của mọi dòng:
// đọc cột Ngày cả bảng, rồi chỉ đọc đoạn dòng từ ca đầu tiên đến ca cuối cùng trong 7 ngày. Dòng không theo thứ ngày
// (vd app Ghi chú gộp ca cũ vào cuối bảng) vẫn đúng, chỉ đọc nhiều hơn.
function docKeHoachCaGan() {
  var sh = trang('KeHoachCa'), n = sh.getLastRow();
  if (n < 2) return [];
  var han = hanKeHoach(), dau = -1, cuoi = -1;
  sh.getRange(2, 2, n - 1, 1).getValues().forEach(function (r, i) { if (ngayStr(r[0]) >= han) { if (dau < 0) dau = i; cuoi = i; } });
  if (dau < 0) return [];
  return sh.getRange(dau + 2, 1, cuoi - dau + 1, BANG.KeHoachCa.length).getValues()
    .map(function (r, i) { return khcTuDong(r, dau + i); }).filter(function (x) { return x.id && x.ngay >= han; });
}
function dsKeHoach(xemSp) {
  var han = hanKeHoach();
  return docKeHoachCaGan().filter(function (x) { return x.ngay >= han; }).map(function (x) { return sachKHC(x, xemSp); })
    .sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : (a.dem ? 1 : 0) - (b.dem ? 1 : 0); });
}
// ===== Lịch sử ca (v2.86) =====
// KeHoachCa không xoá dòng nào (app chỉ nhận 7 ngày gần nhất) nên tra lại được mọi ca đã nhập. Màn Lịch sử ca hỏi theo tháng:
// mỗi ca → chuyền chạy theo kế hoạch, tổng sản lượng (vạn), đã xác nhận chưa, chuyền có đổi mã.
// Tên sản phẩm chỉ gửi cho tài khoản có quyền xem sản phẩm. Tối đa 400 ngày mỗi lần hỏi.
var LSC_TOI_DA = 400;
function lichSuCa(p, xemSp) {
  var den = hopLeNgay(ngayStr(p.den)) ? ngayStr(p.den) : homNayStr();
  var tu = hopLeNgay(ngayStr(p.tu)) ? ngayStr(p.tu) : congNgay(den, -30);
  if (tu > den) { var t0 = tu; tu = den; den = t0; }
  if (soNgay(den, tu) > LSC_TOI_DA) tu = congNgay(den, -LSC_TOI_DA);
  var truoc = congNgay(tu, -2);   // thêm 2 ngày trước để biết ca đầu khoảng có đổi mã không
  var ds = docKeHoachCa().filter(function (x) { return x.ngay >= truoc && x.ngay <= den; }).map(function (x) {
    return { id: x.id, ngay: x.ngay, dem: !!Number(x.dem), theo: docJson(x.theo, {}), xn: docJson(x.xacNhan, null) };
  }).sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : (a.dem ? 1 : 0) - (b.dem ? 1 : 0); });
  var doi = khDoiMaS(ds), out = [];
  ds.forEach(function (o, i) {
    if (o.ngay < tu) return;
    var r = { id: o.id, ngay: o.ngay, dem: o.dem, chay: [], sl: 0, xn: !!o.xn, doi: [] };
    if (o.xn) { r.xnLuc = s(o.xn.luc); r.xnChay = (Array.isArray(o.xn.ds) ? o.xn.ds : []).length; }
    Object.keys(o.theo || {}).forEach(function (m) {
      var a = Array.isArray(o.theo[m]) ? o.theo[m] : [];
      if (!a.length) return;
      r.chay.push(m);
      a.forEach(function (y) { var v = Number(y && y.sl); if (v > 0) r.sl += v; });
      if (xemSp) (r.sp = r.sp || {})[m] = a.map(function (y) { return catChu(s(y && y.ten) || s(y && y.ma), 80); });
    });
    r.sl = Math.round(r.sl * 10) / 10;
    doi.forEach(function (d) { if (d.i === i && !d.dongGoi && r.doi.indexOf(d.m) < 0) r.doi.push(d.m); });
    r.chay.sort();
    out.push(r);
  });
  return out.reverse();
}
// ===== Kế hoạch tuần (v2.110) =====
var KHT_KHOA = ['id', 'ngay', 'dem', 'theo', 'tep', 'sheet', 'nguoi', 'capNhat'];
var KHT_TOI_DA = 400;   // số ca tối đa mỗi lần nhập (≈ 200 ngày)
// Ca từ 7 ngày trước trở đi. Chưa có trang KeHoachTuan thì không tạo (chỉ tạo khi nhập lần đầu)
function dsKeHoachTuan() {
  if (!SpreadsheetApp.getActive().getSheetByName('KeHoachTuan')) return [];
  var han = hanKeHoach();
  return docTho('KeHoachTuan').map(function (r) {
    var o = {};
    KHT_KHOA.forEach(function (k, j) { var v = r[j]; o[k] = k === 'ngay' ? ngayStr(v) : v instanceof Date ? tgStr(v) : s(v); });
    return o;
  }).filter(function (x) { return x.id && x.ngay >= han; }).map(function (x) {
    return { id: x.id, ngay: x.ngay, dem: !!Number(x.dem), theo: docJson(x.theo, {}), tep: x.tep, sheet: x.sheet, nguoi: x.nguoi, capNhat: x.capNhat };
  }).sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : (a.dem ? 1 : 0) - (b.dem ? 1 : 0); });
}
function nhapKeHoachTuan(u, p) {
  var ds = Array.isArray(p.ca) ? p.ca : [];
  if (!ds.length || ds.length > KHT_TOI_DA) throw loi('THIEU', 'File kế hoạch tuần không có ca nào · 周计划文件没有班次');
  var han = hanKeHoach(), tep = catChu(p.tep, 120), sheet = catChu(p.sheet, 60), bay = thoiGianStr(), gap = {}, rows = [];
  ds.forEach(function (x) {
    x = x || {};
    var ng = ngayStr(x.ngay);
    if (!hopLeNgay(ng) || ng < han) return;
    var dem = !!x.dem, id = ng + (dem ? '|dem' : '|ngay');
    if (gap[id]) return;
    var theo = khTheoSach(x.theo);
    Object.keys(theo).forEach(function (m) { theo[m] = theo[m].map(function (y) { return { ma: y.ma, ten: y.ten, vang: y.vang }; }); });
    if (!Object.keys(theo).length) return;
    gap[id] = 1;
    rows.push([id, ng, dem ? 1 : 0, anToan(JSON.stringify(theo)), anToan(tep), anToan(sheet), anToan(u.ten), bay]);
  });
  if (!rows.length) throw loi('THIEU', 'Không có ca nào từ 7 ngày trước trở đi · 没有近7天及以后的班次');
  rows.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  var sh = trang('KeHoachTuan'), n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, BANG.KeHoachTuan.length).clearContent();
  themNhieu('KeHoachTuan', rows);
  ghiNhatKy(u, 'NHAP_KE_HOACH_TUAN', 'KeHoachTuan', tep, '', rows.length + ' ca · sheet ' + sheet, 'Nhập kế hoạch tuần · 导入周计划');
  return { keHoachTuan: dsKeHoachTuan() };
}
function mapKhMa() {
  var o = {};
  docTho('KhMa').forEach(function (r) { if (s(r[0]) && s(r[1])) o[s(r[0])] = s(r[1]); });
  return o;
}
// Sản phẩm từng chuyền của một ca: chỉ nhận mã chuyền dạng VKY01, mỗi chuyền tối đa 20 dòng
function khTheoSach(t) {
  var o = {}, n = 0;
  if (!t || typeof t !== 'object') return o;
  Object.keys(t).forEach(function (k) {
    var m = s(k).toUpperCase();
    if (!KH_CHUYEN.test(m) || n >= 80 || !Array.isArray(t[k])) return;
    var ds = t[k].slice(0, 20).map(function (y) {
      y = y || {};
      var sl = Number(y.sl);
      return { ma: catChu(y.ma, 40), ten: catChu(y.ten, 120), sl: s(y.sl) !== '' && isFinite(sl) ? Math.round(sl * 10) / 10 : '', vang: !!y.vang };
    }).filter(function (y) { return y.ma || y.ten; });
    if (ds.length) { o[m] = ds; n++; }
  });
  return o;
}
function nhapKeHoach(u, p, op) {
  var ds = Array.isArray(p.ca) ? p.ca : [];
  if (!ds.length || ds.length > 6) throw loi('THIEU', 'File kế hoạch không có ca nào · 计划文件没有班次');
  capNhatTieuDe('KeHoachCa');
  var bang = docKeHoachCa(), bay = thoiGianStr(), them = [], tep = catChu(p.tep, 120), bao = [];
  var gc = {};
  if (p.ghiChu && typeof p.ghiChu === 'object') Object.keys(p.ghiChu).slice(0, 80).forEach(function (k) {
    var m = s(k).toUpperCase(); if (KH_CHUYEN.test(m) && s(p.ghiChu[k])) gc[m] = catNhieuDong(p.ghiChu[k], 400);
  });
  var ghiChu = JSON.stringify(gc);
  if (ghiChu.length > 20000) ghiChu = '{}';
  ds.forEach(function (c) {
    var ngay = s(c && c.ngay); if (!hopLeNgay(ngay)) return;
    var dem = c.dem ? 1 : 0, id = ngay + (dem ? '|dem' : '|ngay'), theo = JSON.stringify(khTheoSach(c.theo));
    if (theo.length > 45000) throw loi('QUA_DAI', 'Kế hoạch một ca quá dài · 单班计划过长');
    var cu = bang.filter(function (x) { return x.id === id; })[0];
    var x = { id: id, ngay: ngay, dem: dem, nhan: catChu(c.nhan, 60), theo: theo, ghiChu: ghiChu, tep: tep,
      xacNhan: cu ? cu.xacNhan : '', dangChay: cu ? cu.dangChay : 0, capNhat: bay, opId: op || '' };
    if (cu) suaDong('KeHoachCa', cu._r, khcThanhDong(x)); else them.push(khcThanhDong(x));
    bao.push({ id: id, moi: !cu });
  });
  if (!bao.length) throw loi('THIEU', 'File kế hoạch không có ca nào có ngày · 计划文件的班次没有日期');
  if (them.length) themNhieu('KeHoachCa', them);
  ghiNhatKy(u, 'NHAP_KE_HOACH', 'KeHoachCa', tep, '', bao.map(function (x) { return x.id; }).join(', '), 'Nhập kế hoạch sản xuất · 导入生产计划');
  // Kế hoạch mới có thể có ca đang tới giờ: lần tải dữ liệu / lần chạy lịch kế tiếp xem lại ngay
  CacheService.getScriptCache().remove('CA_TU_DONG');
  try { if (!docCaiDat().caTuDongTat) datLichDoiCa(); } catch (e) { console.log('datLichDoiCa: ' + (e && e.message || e)); }
  return { keHoach: dsKeHoach(true), khBao: bao };
}
// Xác nhận chạy ca: ca này thành ca đang chạy (bỏ cờ ở ca khác), đổi sản phẩm đang chạy của các chuyền đổi,
// lưu lúc xác nhận + sản phẩm từng chuyền lúc đó (để xem lại khi đã sang ca sau)
function xacNhanCa(u, p) {
  var id = s(p.id), bang = docKeHoachCa(), x = bang.filter(function (y) { return y.id === id; })[0];
  if (!x) throw loi('KHONG_CO', 'Không thấy ca trong kế hoạch · 计划中找不到该班次');
  var ds = (Array.isArray(p.ds) ? p.ds : []).slice(0, 80).map(function (y) { return { m: catChu(y && y.m, 20).toUpperCase(), ten: catChu(y && y.ten, 120) }; })
    .filter(function (y) { return y.m; });
  // Đổi sản phẩm đang chạy theo kế hoạch: chuyền + ID sản phẩm (chuyền / sản phẩm không có thì bỏ qua)
  var doi = Array.isArray(p.doi) ? p.doi.slice(0, 80) : [], dsCh = [];
  if (doi.length) {
    capNhatTieuDe('Chuyen'); capNhatTieuDe('SanPham');
    var chs = dsChuyen(), sp = {};
    docSanPham().forEach(function (y) { if (!y.xoa) sp[y.id] = y; });
    var nhan = catChu(p.nhan || id, 60);
    doi.forEach(function (d) {
      var ma = s(d && d.m).toUpperCase(), spId = s(d && d.spId), c = chs.filter(function (y) { return y.ma === ma; })[0];
      if (!c || !sp[spId] || c.spDang === spId) return;
      var cu = c.spDang || '';
      c.spDang = spId; c.spTu = thoiGianStr() + (u.ten ? ' · ' + catChu(u.ten, 60) : ''); c.capNhat = thoiGianStr();
      suaDong('Chuyen', c._r, chThanhDong(c));
      ghiNhatKy(u, 'DOI_SP_CHUYEN', 'Chuyen', ma, cu, spId, 'Theo kế hoạch ' + nhan + ' · 按生产计划');
      dsCh.push(sachCh(c));
    });
  }
  bang.forEach(function (y) {
    if (y.id !== id && Number(y.dangChay)) { y.dangChay = 0; suaDong('KeHoachCa', y._r, khcThanhDong(y)); }
  });
  x.dangChay = 1; x.xacNhan = JSON.stringify({ luc: thoiGianStr(), nguoi: catChu(u && u.ten, 60), ds: ds }); x.capNhat = thoiGianStr();
  suaDong('KeHoachCa', x._r, khcThanhDong(x));
  ghiNhatKy(u, 'XAC_NHAN_CA', 'KeHoachCa', id, '', dsCh.length + ' chuyền đổi sản phẩm', 'Xác nhận chạy ca · 确认班次');
  CacheService.getScriptCache().remove('CA_TU_DONG');
  try { if (!docCaiDat().caTuDongTat) datLichDoiCa(); } catch (e) { console.log('datLichDoiCa: ' + (e && e.message || e)); }
  return { keHoach: dsKeHoach(true), dsChuyen: dsCh };
}
// ===== Tự đổi ca theo giờ (v2.88) =====
// Đến giờ bắt đầu ca (giờ ca chung, mặc định 07:30 / 19:30) mà ca đó có kế hoạch thì ca đó thành ca đang chạy, không cần ai bấm.
// Sản phẩm đang chạy của từng chuyền đổi theo sản phẩm đầu ca trên kế hoạch, khớp tên đúng như app làm khi bấm tay:
// mã đã chọn tay trước đây (KhMa) → trùng tên → đuôi trùng → nhiều chữ / số chung. Chuyền không khớp được thì giữ nguyên
// sản phẩm, ghi vào danh sách "chưa khớp" để Quản lý chọn tay ở Chọn ca. Chuyền dừng ca này thì không động tới.
// Chạy theo lịch 5 phút một lần (tuDongDoiCaLich) và mỗi lần có người tải dữ liệu. Ca sau đã được xác nhận sớm thì không đổi ngược lại.
var CA_TU_DONG = 'Tự động · 自动';
function caTheoGio(luc, cd) {
  var d = s(luc).slice(0, 10), hm = s(luc).slice(11, 16), a = cd.caNgayTu || '07:30', b = cd.caDemTu || '19:30';
  if (hm >= a && hm < b) return { ngay: d, dem: 0 };
  return { ngay: hm >= b ? d : congNgay(d, -1), dem: 1 };
}
// Ca a bắt đầu sau ca b
function caSau(a, b) { return a.ngay > b.ngay || (a.ngay === b.ngay && Number(a.dem) > Number(b.dem)); }
function khLineS(m) { m = s(m).toUpperCase(); return /^\d{1,3}$/.test(m) ? 'VKY' + (m.length < 2 ? '0' + m : m) : m; }
function khChuanS(x) { return s(x).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/NONWING/g, 'NOWING'); }
function khTokS(x) { return s(x).toUpperCase().replace(/NON?[\s\-_]*WING/g, 'NOWING').match(/[A-Z]+|\d+/g) || []; }
function duoiS(a, b) { return a.length >= b.length && a.slice(a.length - b.length) === b; }
function khKhopS(ten, ds) {
  var k = khChuanS(ten); if (!k || !ds.length) return null;
  var m = ds.filter(function (x) { return khChuanS(x.ma) === k; }); if (m.length) return m[0];
  m = ds.filter(function (x) { var c = khChuanS(x.ma); return c.length >= 4 && k.length >= 4 && (duoiS(c, k) || duoiS(k, c)); });
  if (m.length === 1) return m[0];
  var tk = [], so;
  khTokS(ten).forEach(function (a) { if (tk.indexOf(a) < 0) tk.push(a); });
  so = tk.filter(function (a) { return /^\d+$/.test(a); });
  var sc = ds.map(function (x) {
    var tx = {}; khTokS(x.ma).forEach(function (a) { tx[a] = 1; });
    return { x: x, s: so.some(function (n) { return !tx[n]; }) ? 0 : tk.filter(function (a) { return tx[a]; }).length };
  }).filter(function (o) { return o.s >= 2; }).sort(function (a, b) { return b.s - a.s; });
  return sc.length && (sc.length === 1 || sc[0].s > sc[1].s) ? sc[0].x : null;
}
// Sản phẩm trong danh mục cho một dòng trên biểu (chuyền m), như app (khSpCho): mã đã nhớ → trùng tên → khớp gần đúng trong sản phẩm của chuyền
// (chuyền chưa gắn sản phẩm nào thì cả danh mục)
function khSpChoS(m, x, all, nho) {
  var cua = all.filter(function (y) { return s(y.chuyen).split(',').indexOf(m) >= 0; }), tatCa = cua.length ? cua : all;
  var kn = khChuanS(x && x.ma ? nho[s(x.ma)] : '');
  if (kn) {
    var a = tatCa.filter(function (y) { return khChuanS(y.ma) === kn; })[0] || all.filter(function (y) { return khChuanS(y.ma) === kn; })[0];
    if (a) return a;
  }
  // Trùng tên ở chuyền khác vẫn hơn gần đúng trong chuyền (tự đổi không có người xem lại)
  var k = khChuanS(x && x.ten), trung = function (y) { return khChuanS(y.ma) === k; };
  var dung = k && (tatCa.filter(trung)[0] || all.filter(trung)[0]);
  return dung || khKhopS(x && x.ten, tatCa);
}
// Đổi sang ca x: sản phẩm các chuyền theo đầu ca, ca x thành ca đang chạy (bỏ cờ ở ca khác), ghi lúc đổi + "Tự động"
function doiCaTheoKH(x, bang) {
  var theo = docJson(x.theo, {}), nho = mapKhMa(), all = docSanPham().filter(function (y) { return !y.xoa; });
  // Ca liền trước (theo ngày, ca ngày trước ca đêm): chuyền đã chạy mã vàng của ca trước mà ca này chỉ ghi lại mã cũ thì giữ mã vàng
  var khoa = function (y) { return s(y.ngay) + (Number(y.dem) ? '|2' : '|1'); }, kx = khoa(x), truoc = null;
  bang.forEach(function (y) { if (khoa(y) < kx && (!truoc || khoa(y) > khoa(truoc))) truoc = y; });
  var theoTr = truoc ? docJson(truoc.theo, {}) : {};
  var bay = thoiGianStr(), ds = [], thieu = [], doi = [];
  capNhatTieuDe('Chuyen');
  dsChuyen().filter(function (c) { return c.hoatDong !== false; }).forEach(function (c) {
    var m = khLineS(c.ma), dong = Array.isArray(theo[m]) ? theo[m] : [];
    if (!dong.length) return;                                            // chuyền dừng ca này: giữ nguyên
    // Đầu ca = mã đầu tiên không tô vàng (ô vàng là sản phẩm ĐỔI SANG, xem quy tắc ô vàng ở khDoiSeqS).
    // Chuyền đã chạy sản phẩm của một ô vàng trong ca này (đã đổi xong) thì giữ, không quay về mã cũ.
    var khop = function (y) { if (!y || !y.vang) return false; var v = khSpChoS(m, y, all, nho); return !!(v && v.id === c.spDang); };
    var goc = dong.filter(function (y) { return y && !y.vang; })[0] || dong[0];
    var daDoi = c.spDang ? dong.filter(khop)[0] : null;
    var tr = Array.isArray(theoTr[m]) ? theoTr[m] : [];
    for (var k = 1; c.spDang && !daDoi && goc && !goc.vang && k < tr.length; k++) {
      if (khop(tr[k]) && tr[k - 1] && !tr[k - 1].vang && tr[k - 1].ma === goc.ma) daDoi = tr[k];
    }
    var dau = daDoi || goc;
    var sp = khSpChoS(m, dau, all, nho);
    ds.push({ m: m, ten: sp ? sp.ma : catChu(dau && dau.ten, 120) });
    if (!sp) { thieu.push(m); return; }
    if (c.spDang === sp.id) return;
    var cu = c.spDang || '';
    c.spDang = sp.id; c.spTu = bay + ' · ' + CA_TU_DONG; c.capNhat = bay;
    suaDong('Chuyen', c._r, chThanhDong(c));
    ghiNhatKy(null, 'DOI_SP_CHUYEN', 'Chuyen', c.ma, cu, sp.id, 'Tự đổi theo kế hoạch ' + (x.nhan || x.id) + ' · 按生产计划自动切换');
    doi.push(c.ma);
  });
  bang.forEach(function (y) { if (y.id !== x.id && Number(y.dangChay)) { y.dangChay = 0; suaDong('KeHoachCa', y._r, khcThanhDong(y)); } });
  x.dangChay = 1; x.capNhat = bay;
  x.xacNhan = JSON.stringify({ luc: bay, nguoi: CA_TU_DONG, tuDong: 1, ds: ds, thieu: thieu });
  suaDong('KeHoachCa', x._r, khcThanhDong(x));
  ghiNhatKy(null, 'XAC_NHAN_CA', 'KeHoachCa', x.id, '', doi.length + ' chuyền đổi sản phẩm' + (thieu.length ? ' · chưa khớp: ' + thieu.join(', ') : ''),
    'Tự đổi ca theo giờ · 按时间自动换班');
  return { id: x.id, doi: doi, thieu: thieu };
}
// Trả null khi không phải đổi. Ca theo giờ đã xử lý thì nhớ 10 phút (CacheService) để lần tải dữ liệu sau khỏi đọc lại bảng.
function tuDongDoiCa(choLau) {
  var cd = docCaiDat();
  if (cd.caTuDongTat) return null;
  var o = caTheoGio(thoiGianStr(), cd), id = o.ngay + (o.dem ? '|dem' : '|ngay'), cache = CacheService.getScriptCache();
  if (cache.get('CA_TU_DONG') === id) return null;
  var canDoi = function (bang) {
    var x = bang.filter(function (y) { return y.id === id; })[0], dang = bang.filter(function (y) { return Number(y.dangChay); })[0];
    return x && !(dang && (dang.id === id || caSau(dang, x))) ? x : null;
  };
  if (!canDoi(docKeHoachCaGan())) {
    cache.put('CA_TU_DONG', id, 600);                 // ca này chưa có kế hoạch / đã chạy: nhập kế hoạch, xác nhận ca thì xoá nhớ
    return null;
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(choLau ? 20000 : 3000)) return null;   // đang có người ghi: lần sau đổi
  try {
    var bang = docKeHoachCa(), x = canDoi(bang);     // đọc lại trong khoá: hai người tải cùng lúc thì chỉ đổi một lần
    var kq = x ? doiCaTheoKH(x, bang) : null;
    cache.put('CA_TU_DONG', id, 600);
    return kq;
  } finally { lock.releaseLock(); }
}
// Lịch 5 phút một lần (đặt khi nhập kế hoạch / xác nhận ca / nâng cấp): ca đổi đúng giờ cả khi không ai mở app
function tuDongDoiCaLich() {
  try { tuDongDoiCa(true); } catch (e) { console.log('tuDongDoiCa: ' + (e && e.message || e)); }
}
function datLichDoiCa() {
  var co = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tuDongDoiCaLich'; });
  if (!co) ScriptApp.newTrigger('tuDongDoiCaLich').timeBased().everyMinutes(5).create();
}
function boLichDoiCa() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tuDongDoiCaLich') ScriptApp.deleteTrigger(t); });
}
function luuKhMa(u, p) {
  var ma = catChu(p.ma, 40), sp = catChu(p.sanPham, 40);
  if (!ma) throw loi('THIEU', 'Thiếu mã · 缺少料号');
  capNhatTieuDe('KhMa');
  var r = docTho('KhMa'), i = -1;
  r.forEach(function (x, j) { if (s(x[0]) === ma) i = j; });
  var dong = [anToan(ma), anToan(sp), thoiGianStr()];
  if (i >= 0) suaDong('KhMa', i + 2, dong); else themDong('KhMa', dong);
  var o = {}; o[ma] = sp;
  return { khMa: o };
}
// Giờ bắt đầu ca ngày / ca đêm (HH:mm)
function luuGioCa(u, p) {
  var gio = function (v) { var m = /^(\d{1,2}):(\d{2})$/.exec(s(v)); return m && +m[1] < 24 && +m[2] < 60 ? ('0' + (+m[1])).slice(-2) + ':' + m[2] : ''; };
  var a = gio(p.caNgayTu), b = gio(p.caDemTu);
  if (!a || !b || a >= b) throw loi('GIO_SAI', 'Giờ ca không hợp lệ (ca ngày phải bắt đầu trước ca đêm) · 班次时间无效');
  var cd = docCaiDat(), truoc = cd.caNgayTu + '–' + cd.caDemTu + (cd.caTuDongTat ? ' · tắt tự đổi' : '');
  cd.caNgayTu = a; cd.caDemTu = b;
  if (p.tuDong !== undefined) cd.caTuDongTat = p.tuDong === false;   // tắt: ca chỉ đổi khi Quản lý bấm xác nhận
  ghiCaiDat(cd);
  ghiNhatKy(u, 'GIO_CA', 'CaiDat', 'caNgayTu', truoc, a + '–' + b + (cd.caTuDongTat ? ' · tắt tự đổi' : ''), 'Đổi giờ bắt đầu ca · 修改班次时间');
  CacheService.getScriptCache().remove('CA_TU_DONG');
  try { if (cd.caTuDongTat) boLichDoiCa(); else datLichDoiCa(); } catch (e) { console.log('lichDoiCa: ' + (e && e.message || e)); }
  return { caiDat: { caNgayTu: a, caDemTu: b, caTuDongTat: !!cd.caTuDongTat } };
}

// Lần đầu: tạo 16 chuyền từ sổ cái, xếp máy in phun (喷印机 VKYxx) và máy hút bụi (Máy hút bụi VKYxx) vào chuyền cùng số. Chạy lại không trùng, không đè máy đã xếp.
function napChuyen() {
  if (typeof DL_CHUYEN === 'undefined') return 0;
  trang('Chuyen'); capNhatTieuDe('Chuyen'); capNhatTieuDe('May');
  var co = {}, moi = [], bay = thoiGianStr();
  dsChuyen().forEach(function (x) { co[x.ma] = 1; });
  DL_CHUYEN.forEach(function (r) {
    if (co[r[0]]) return;
    var o = {}; CH_KHOA.forEach(function (k, j) { o[k] = r[j] === undefined || r[j] === null ? '' : String(r[j]); });
    o.hoatDong = true; o.capNhat = bay;
    o.khiNen = DL_KHI_NEN[r[0]] === undefined ? '' : DL_KHI_NEN[r[0]];
    moi.push(chThanhDong(o)); co[r[0]] = 1;
  });
  if (moi.length) themNhieu('Chuyen', moi);
  var n = 0;
  dsMay().forEach(function (m) {
    var k = /(?:喷印机|máy hút bụi)\s*VKY\s*0*(\d+)/i.exec(m.ten);
    if (!k || m.chuyen) return;
    var ma = 'VKY' + ('0' + k[1]).slice(-2);
    if (!co[ma]) return;
    m.chuyen = ma; suaDong('May', m._r, mayThanhDong(m)); n++;
  });
  return moi.length + n;
}
function luuChuyen(u, p) {
  var ma = s(p.ma).toUpperCase(), ds = dsChuyen(), x = ds.filter(function (c) { return c.ma === ma; })[0];
  if (!/^[A-Z0-9._()-]{1,20}$/.test(ma)) throw loi('MA_SAI', 'Mã chuyền không hợp lệ · 产线编号无效');
  capNhatTieuDe('Chuyen');
  var moi = !x; if (moi) x = { ma: ma };
  CH_KHOA.forEach(function (k) { if (k !== 'ma' && p[k] !== undefined) x[k] = catChu(p[k], k === 'ghiChu' ? 500 : 200); });
  if (p.hoatDong !== undefined) x.hoatDong = p.hoatDong !== false;
  if (p.maHT !== undefined) x.maHT = kiemMaHT(p.maHT, ma);
  if (p.khiNen !== undefined) {
    var kn = s(p.khiNen);
    if (kn === '') x.khiNen = '';
    else {
      var v = Number(kn);
      if (isNaN(v) || v < 0 || v > 10000) throw loi('KHI_NEN_SAI', 'Lượng khí nén không hợp lệ · 用气量无效');
      x.khiNen = Math.round(v * 100) / 100;
    }
  }
  x.capNhat = thoiGianStr();
  if (moi) themDong('Chuyen', chThanhDong(x)); else suaDong('Chuyen', x._r, chThanhDong(x));
  return { chuyen: sachCh(x) };
}

// ----- Lịch sử -----
function lsTuDong(r, i) {
  return {
    id: s(r[0]), ma: s(r[1]), tenMay: s(r[2]), ngay: ngayStr(r[3]), denHan: ngayStr(r[4]),
    nguoi: s(r[5]), ghiChu: s(r[6]), xacNhan: s(r[7]), thoiGian: tgStr(r[8]),
    trangThai: s(r[9]) || 'OK', opId: s(r[10]), uid: s(r[11]), huy: s(r[12]), chiTiet: docJson(r[13], null), _r: i + 2
  };
}
function lsThanhDong(x) {
  return [x.id, x.ma, anToan(x.tenMay), x.ngay, x.denHan, anToan(x.nguoi), anToan(x.ghiChu), anToan(x.xacNhan),
    x.thoiGian, x.trangThai, x.opId, x.uid, anToan(x.huy), x.chiTiet ? JSON.stringify(x.chiTiet) : ''];
}
function docLichSu() { return docTho('LichSu').map(lsTuDong).filter(function (x) { return x.id && x.ma; }); }
function sachLS(x) {
  return { id: x.id, ma: x.ma, tenMay: x.tenMay, ngay: x.ngay, denHan: x.denHan, nguoi: x.nguoi,
    ghiChu: x.ghiChu, xacNhan: x.xacNhan, thoiGian: x.thoiGian, trangThai: x.trangThai, uid: x.uid, huy: x.huy,
    chiTiet: x.chiTiet || null };
}

// ----- Người dùng -----
// Mã nhân viên (MaNV) dùng để đăng nhập cùng PIN. Người dùng cũ chưa có mã thì dùng ID (U001…).
function maNVHopLe(v) { v = s(v).toUpperCase().replace(/\s+/g, ''); return /^[A-Z0-9._-]{1,20}$/.test(v) ? v : ''; }
function ndTuDong(r, i) {
  var id = s(r[0]);
  return { id: id, ten: s(r[1]), vaiTro: s(r[2]), pinHash: s(r[3]), email: s(r[4]),
    hoatDong: hd(r[5]), ngayTao: tgStr(r[6]), maNV: maNVHopLe(r[7]) || id.toUpperCase(), tenZh: s(r[8]),
    maThe: s(r[9]), boPhan: s(r[10]), boPhanZh: s(r[11]), chucVu: s(r[12]),
    quyen: quyenSach(docJson(r[13], {})), _r: i + 2 };
}
function ndThanhDong(x) {
  return [x.id, anToan(x.ten), x.vaiTro, x.pinHash, x.email, x.hoatDong ? 1 : 0, x.ngayTao, x.maNV || '', anToan(x.tenZh || ''),
    anToan(x.maThe || ''), anToan(x.boPhan || ''), anToan(x.boPhanZh || ''), anToan(x.chucVu || ''),
    x.quyen && Object.keys(x.quyen).length ? JSON.stringify(x.quyen) : ''];
}
// Thông tin in trên đơn tăng ca
function hoSoTC(x) { return { maThe: x.maThe || '', boPhan: x.boPhan || '', boPhanZh: x.boPhanZh || '', chucVu: x.chucVu || '' }; }
function dsNguoiDung() { return docTho('NguoiDung').map(ndTuDong).filter(function (x) { return x.id; }); }
function congKhai(u) {
  return { id: u.id, ten: u.ten, vaiTro: u.vaiTro, maNV: u.maNV, tenZh: u.tenZh || '', maThe: u.maThe || '', boPhan: u.boPhan || '', boPhanZh: u.boPhanZh || '', chucVu: u.chucVu || '' };
}
function congKhaiAdmin(u) {
  return { id: u.id, ten: u.ten, vaiTro: u.vaiTro, email: u.email, hoatDong: u.hoatDong, ngayTao: u.ngayTao, maNV: u.maNV, tenZh: u.tenZh || '',
    maThe: u.maThe || '', boPhan: u.boPhan || '', boPhanZh: u.boPhanZh || '', chucVu: u.chucVu || '', quyen: u.quyen || {} };
}
// Quyền thực tế của tài khoản đang đăng nhập, để app ẩn đúng những mục không được xem
function quyenCua(u) {
  var o = {};
  QUYEN_RIENG.forEach(function (k) { o[k] = coQuyen(u, k); });
  return o;
}

// ===================== Đăng nhập =====================
function thuocTinh(k) {
  var p = PropertiesService.getScriptProperties(), v = p.getProperty(k);
  if (!v) { v = Utilities.getUuid() + Utilities.getUuid(); p.setProperty(k, v); }
  return v;
}
function bamPin(pin) {
  return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, thuocTinh('SALT') + '|' + pin, Utilities.Charset.UTF_8));
}
function kyTen(base, pinHash) {
  var sig = Utilities.computeHmacSha256Signature(base + '.' + pinHash, thuocTinh('TOKEN_KEY'));
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '').slice(0, 32);
}
function taoToken(u) {
  var base = u.id + '.' + (bayGio().getTime() + HAN_PHIEN_NGAY * 86400000);
  return base + '.' + kyTen(base, u.pinHash);
}
function xacThuc(token) {
  var p = s(token).split('.');
  if (p.length !== 3 || !(Number(p[1]) > bayGio().getTime())) throw loi('HET_PHIEN', 'Hết phiên đăng nhập · 登录已过期');
  var u = dsNguoiDung().filter(function (x) { return x.id === p[0]; })[0];
  if (!u || !u.hoatDong || kyTen(p[0] + '.' + p[1], u.pinHash) !== p[2]) throw loi('HET_PHIEN', 'Hết phiên đăng nhập · 登录已过期');
  return u;
}
// Đăng nhập: mã nhân viên + PIN 6 số. Bỏ trống mã nhân viên thì chỉ nhận khi PIN đó là của đúng một người
// (giữ cho người dùng bản cũ đăng nhập được). PIN không còn bắt buộc khác nhau giữa các người dùng.
function dangNhap(p, device) {
  var pin = s(p.pin), maNV = maNVHopLe(p.maNV), cache = CacheService.getScriptCache();
  var kMay = 'sai_' + s(device).slice(0, 60), nMay = Number(cache.get(kMay)) || 0, nAll = Number(cache.get('sai_all')) || 0;
  var kNV = maNV ? 'sai_nv_' + maNV : '', nNV = kNV ? Number(cache.get(kNV)) || 0 : 0;
  if (nMay >= 5 || nNV >= 5) throw loi('KHOA', 'Sai PIN nhiều lần, thử lại sau 5 phút');
  if (nAll >= 30) throw loi('KHOA_HT', 'Hệ thống tạm khoá 10 phút');
  var h = /^\d{6}$/.test(pin) ? bamPin(pin) : '';
  var ds = h ? dsNguoiDung().filter(function (x) { return x.hoatDong && x.pinHash === h && (!maNV || x.maNV === maNV); }) : [];
  if (!maNV && ds.length > 1) throw loi('CAN_MA_NV', 'Nhập mã nhân viên · 请输入员工编号');
  var u = ds[0];
  if (!u) {
    cache.put(kMay, String(nMay + 1), 300);
    if (kNV) cache.put(kNV, String(nNV + 1), 300);
    cache.put('sai_all', String(nAll + 1), 600);
    throw loi('PIN_SAI', 'Mã nhân viên hoặc PIN không đúng · 员工编号或PIN错误');
  }
  cache.remove(kMay); if (kNV) cache.remove(kNV);
  return { token: taoToken(u), me: congKhai(u), quyen: quyenCua(u) };
}
function coQuyen(u, q) {
  // Quyền riêng của tài khoản đè lên mặc định của vai trò; không khai thì theo vai trò
  var r = u && u.quyen;
  if (r && QUYEN_RIENG.indexOf(q) >= 0 && (r[q] === true || r[q] === false)) return r[q];
  return (QUYEN[q] || []).indexOf(u.vaiTro) >= 0;
}
function canQuyen(u, q) { if (!coQuyen(u, q)) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限'); }

// ===================== Dữ liệu =====================
// Quản lý, Quản trị xem mọi việc. Tài khoản khác (kỹ thuật): việc của mình (tạo / làm / làm cùng) và mọi việc Sửa chữa, Bảo dưỡng
function xemViec(u, x) {
  if (coQuyen(u, 'xemhet')) return true;
  if (x.uidLam === u.id || x.uidTao === u.id || (x.uidPhu || []).indexOf(u.id) >= 0) return true;
  return x.loai === 'SUA' || x.loai === 'BD';
}
// ===================== Tăng ca =====================
// Mỗi người đăng ký tăng ca của mình. Quản lý, Quản trị xem và ghi hộ được cho mọi người.
// Đơn in theo tuần (thứ Hai → Chủ nhật) đúng mẫu giấy 自愿加班申请单, tổng hợp theo tháng.
function tcTuDong(r, i) {
  return { id: s(r[0]), uid: s(r[1]), ngay: ngayStr(r[2]), ca: s(r[3]), tu: s(r[4]), den: s(r[5]), soGio: Number(r[6]) || 0,
    lyDo: s(r[7]), lyDoDich: s(r[8]), nguoiTao: s(r[9]), uidTao: s(r[10]), lucTao: tgStr(r[11]), xoa: hd(r[12]), capNhat: tgStr(r[13]), _r: i + 2 };
}
function tcThanhDong(x) {
  return [x.id, x.uid, x.ngay, x.ca, x.tu, x.den, x.soGio, anToan(x.lyDo), anToan(x.lyDoDich), anToan(x.nguoiTao), x.uidTao, x.lucTao, x.xoa ? 1 : 0, x.capNhat];
}
function docTangCa() { return docTho('TangCa').map(tcTuDong).filter(function (x) { return x.id && x.uid; }); }
function sachTC(x) {
  return { id: x.id, uid: x.uid, ngay: x.ngay, ca: x.ca, tu: x.tu, den: x.den, soGio: x.soGio,
    lyDo: x.lyDo, lyDoDich: x.lyDoDich, nguoiTao: x.nguoiTao, uidTao: x.uidTao, lucTao: x.lucTao };
}
function laGio(t) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s(t)); }
// Số giờ tăng ca: đến giờ trừ từ giờ, qua 0 giờ vẫn đúng. Không trừ giờ nghỉ.
function gioTC(tu, den) {
  var a = Number(tu.slice(0, 2)) * 60 + Number(tu.slice(3, 5)), b = Number(den.slice(0, 2)) * 60 + Number(den.slice(3, 5));
  var p = b - a; if (p <= 0) p += 24 * 60;
  return Math.round(p / 60 * 100) / 100;
}
function dsCaTC() {
  var ds = docCaiDat().caTangCa;
  return ds && ds.length ? ds : CAI_DAT_MAC_DINH.caTangCa;
}
// Nhân viên chỉ ghi / sửa tăng ca trong khoảng [thứ Hai tuần trước … hôm nay]:
// mỗi thứ Hai là tuần cũ nhất tự khoá lại, và không ghi trước cho ngày mai được.
// Quản lý, Quản trị (quyền xemhet) không bị khoá — ai ghi sai tuần cũ thì báo Quản lý sửa hộ.
function tcMoTu(homNay) { return congNgay(trucThuHai(homNay), -7); }
function tcKhoa(u, ngay) {
  if (coQuyen(u, 'xemhet')) return;
  var homNay = homNayStr();
  if (ngay > homNay) throw loi('TC_TUONG_LAI', 'Chưa ghi trước cho ngày chưa tới · 不能提前登记未来日期');
  if (ngay < tcMoTu(homNay)) throw loiDL('TC_DA_KHOA', 'Tuần này đã khoá, nhờ Quản lý sửa · 该周已锁定，请管理人员修改', { tu: tcMoTu(homNay) });
}
function luuTangCa(u, p, opId) {
  var ds = docTangCa(), id = s(p.id).toUpperCase();
  var x = id ? ds.filter(function (r) { return r.id === id && !r.xoa; })[0] : null;
  if (id && !x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (opId && !x) {
    var cu = ds.filter(function (r) { return r.id === 'TC' + opId.toUpperCase().slice(-18); })[0];
    if (cu) return { dup: true, tangCa: sachTC(cu) };
  }
  // Ghi cho người khác: chỉ Quản lý, Quản trị
  var uid = s(p.uid) || (x ? x.uid : u.id);
  if (uid !== u.id && !coQuyen(u, 'xemhet')) throw loi('KHONG_QUYEN', 'Chỉ ghi tăng ca của mình · 只能登记本人加班');
  if (x && x.uid !== u.id && !coQuyen(u, 'xemhet')) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  var nvs = dsNguoiDung();
  if (!nvs.some(function (n) { return n.id === uid; })) throw loi('KHONG_CO_NV', 'Không tìm thấy nhân viên · 找不到员工');
  var ngay = ngayStr(p.ngay);
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  if (x) tcKhoa(u, x.ngay);          // bản ghi cũ phải còn trong khoảng sửa được
  tcKhoa(u, ngay);                   // ngày mới cũng phải nằm trong khoảng đó
  var ca = s(p.ca) || 'HC';
  if (!dsCaTC().some(function (c) { return c.k === ca; })) throw loi('CA_SAI', 'Ca làm việc không hợp lệ · 班次无效');
  var tu = s(p.tu), den = s(p.den);
  if (!laGio(tu) || !laGio(den)) throw loi('GIO_SAI', 'Giờ không hợp lệ · 时间无效');
  if (tu === den) throw loi('GIO_SAI', 'Giờ không hợp lệ · 时间无效');
  var gio = soHoacRong(p.soGio);
  if (gio === '' ) gio = gioTC(tu, den);
  if (!(gio > 0 && gio <= 24)) throw loi('GIO_TC_SAI', 'Số tiếng tăng ca phải trong khoảng 0 – 24 · 加班工时须在0–24之间');
  gio = Math.round(Number(gio) * 100) / 100;
  var ly = x ? dichKhiSua(catNhieuDong(p.lyDo, 300).trim(), x.lyDo, x.lyDoDich, p.lyDoDich) : songNgu(catNhieuDong(p.lyDo, 300).trim(), p.lyDoDich);
  var bay = thoiGianStr(), moi = !x;
  capNhatTieuDe('TangCa');
  if (moi) {
    x = { id: opId ? 'TC' + opId.toUpperCase().slice(-18) : idMoi('TC', dsIdCo(ds)),
      uid: uid, nguoiTao: u.ten, uidTao: u.id, lucTao: bay, xoa: false };
  }
  x.uid = uid; x.ngay = ngay; x.ca = ca; x.tu = tu; x.den = den; x.soGio = gio;
  x.lyDo = ly[0]; x.lyDoDich = ly[1]; x.capNhat = bay;
  if (moi) themDong('TangCa', tcThanhDong(x)); else suaDong('TangCa', x._r, tcThanhDong(x));
  ghiNhatKy(u, moi ? 'GHI_TANG_CA' : 'SUA_TANG_CA', 'TangCa', x.id, '', ngay + ' ' + tu + '-' + den + ' ' + gio + 'h', '');
  return { tangCa: sachTC(x) };
}
function xoaTangCa(u, p) {
  var x = docTangCa().filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (x.xoa) return { xoaTC: x.id };
  if (x.uid !== u.id && !coQuyen(u, 'xemhet')) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  tcKhoa(u, x.ngay);
  capNhatTieuDe('TangCa');
  x.xoa = true; x.capNhat = thoiGianStr();
  suaDong('TangCa', x._r, tcThanhDong(x));
  ghiNhatKy(u, 'XOA_TANG_CA', 'TangCa', x.id, x.ngay + ' ' + x.tu + '-' + x.den, '', catChu(p.lyDo, 200));
  return { xoaTC: x.id };
}
// Mỗi người tự sửa thông tin in trên đơn của mình (mã số thẻ, bộ phận, chức vụ)
function luuCaTangCa(u, p) {
  var ds = [], ten = {};
  (p.ca || []).forEach(function (c) {
    var k = s(c.k).toUpperCase().slice(0, 8), t = catChu(c.ten, 40);
    if (!k || !t || ten[k]) return;
    if (!laGio(c.tu) || !laGio(c.den)) throw loi('GIO_SAI', 'Giờ không hợp lệ · 时间无效');
    ten[k] = 1;
    ds.push({ k: k, ten: t, zh: catChu(c.zh, 40), tu: s(c.tu), den: s(c.den) });
  });
  if (!ds.length) throw loi('CAN_CA', 'Cần ít nhất một ca làm việc · 至少需要一个班次');
  var th = Math.round(Number(p.gioTCThang)), nam = Math.round(Number(p.gioTCNam));
  var cd = docCaiDat();          // đọc rồi sửa, không ghi đè cả khối cài đặt
  cd.caTangCa = ds;
  if (th > 0 && th <= 400) cd.gioTCThang = th;
  if (nam > 0 && nam <= 2000) cd.gioTCNam = nam;
  ghiCaiDat(cd);
  ghiNhatKy(u, 'SUA_CA_TANG_CA', 'CaiDat', 'caTangCa', '', ds.length + ' ca', '');
  return { caiDat: { caTangCa: ds, gioTCThang: docCaiDat().gioTCThang, gioTCNam: docCaiDat().gioTCNam } };
}
function luuHoSo(u, p) {
  var ds = dsNguoiDung(), x = ds.filter(function (d) { return d.id === u.id; })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  capNhatTieuDe('NguoiDung');
  if (p.maThe !== undefined) x.maThe = catChu(p.maThe, 30);
  if (p.boPhan !== undefined) x.boPhan = catChu(p.boPhan, 60);
  if (p.boPhanZh !== undefined) x.boPhanZh = catChu(p.boPhanZh, 60);
  if (p.chucVu !== undefined) x.chucVu = catChu(p.chucVu, 60);
  if (p.boPhan !== undefined && !s(p.boPhanZh) && x.boPhan) x.boPhanZh = songNgu(x.boPhan)[1];
  suaDong('NguoiDung', x._r, ndThanhDong(x));
  return { me: congKhai(x) };
}
function layDuLieu(u) {
  var homNay = homNayStr(), tu = (Number(homNay.slice(0, 4)) - 1) + '-01-01';
  var cd = docCaiDat();
  return {
    homNay: homNay,
    thoiGian: thoiGianStr(),
    may: mayChoXem(u),
    chuyen: dsChuyen().map(sachCh),
    lichSu: docLichSu().filter(function (x) { return x.ngay >= tu; }).map(sachLS),
    nguoiDung: dsNguoiDung().filter(function (x) { return x.hoatDong; }).map(function (x) { return x.ten; }),
    congTo: dsCongTo().map(sachCT),
    thongSo: docThongSo(),
    chiSo: docChiSo().filter(function (x) { return x.ky >= tu && x.trangThai !== 'HUY'; }).map(sachCS),
    caiDat: coQuyen(u, 'may')
      ? { nhacTruoc: cd.nhacTruoc, nguongTang: cd.nguongTang, nguongGiam: cd.nguongGiam, giaDien: cd.giaDien, vatDien: cd.vatDien, sanLuong: cd.sanLuong, dvSanLuong: cd.dvSanLuong,
        caTangCa: dsCaTC(), gioTCThang: cd.gioTCThang, gioTCNam: cd.gioTCNam, khoGanHet: cd.khoGanHet, khoPhanTram: cd.khoPhanTram,
        trucTu: cd.trucTu || TRUC_TU, trucDen: cd.trucDen || TRUC_DEN, trucCnTu: cd.trucCnTu || TRUC_CN_TU, trucCnDen: cd.trucCnDen || TRUC_CN_DEN, maLoai: cd.maLoai || {},
        ddNguoi: ddNguoiGui(cd.ddNguoi), ddBoPhan: cd.ddBoPhan || '', ddBoPhanZh: cd.ddBoPhanZh || '', caNgayTu: cd.caNgayTu, caDemTu: cd.caDemTu, caTuDongTat: !!cd.caTuDongTat }
      : { nhacTruoc: cd.nhacTruoc, nguongTang: cd.nguongTang, nguongGiam: cd.nguongGiam,
        caTangCa: dsCaTC(), gioTCThang: cd.gioTCThang, gioTCNam: cd.gioTCNam, khoGanHet: cd.khoGanHet, khoPhanTram: cd.khoPhanTram,
        trucTu: cd.trucTu || TRUC_TU, trucDen: cd.trucDen || TRUC_DEN, trucCnTu: cd.trucCnTu || TRUC_CN_TU, trucCnDen: cd.trucCnDen || TRUC_CN_DEN,
        ddNguoi: ddNguoiGui(cd.ddNguoi), ddBoPhan: cd.ddBoPhan || '', ddBoPhanZh: cd.ddBoPhanZh || '', caNgayTu: cd.caNgayTu, caDemTu: cd.caDemTu, caTuDongTat: !!cd.caTuDongTat },
    taiLieu: tlChoNguoi(u),
    tlInfo: coQuyen(u, 'tailieu') ? tlThongTinNhe() : null,
    khoaKy: docKhoaKy(),
    banner: s(PropertiesService.getScriptProperties().getProperty(BANNER_KEY)),
    congViec: docCongViec().filter(function (x) { return (CV_MO.indexOf(x.trangThai) >= 0 || x.trangThai === 'XONG' || x.lucTao >= tu) && xemViec(u, x); }).map(sachCV),
    viecLap: coQuyen(u, 'xemhet') ? docViecLap().map(sachCV) : [],
    tangCa: docTangCa().filter(function (x) { return !x.xoa && x.ngay >= tu && (coQuyen(u, 'xemhet') || x.uid === u.id); }).map(sachTC),
    lichTruc: docLichTruc().filter(function (x) { return x.ngay >= tu && (x.uid || x.noiDung); }).map(sachLT),
    // Ai cũng xem được điểm danh (để biết ai nghỉ, ai trực); chỉ Quản lý sửa
    diemDanh: docDiemDanh().filter(function (x) { return x.ngay >= tu; }).map(sachDD),
    ndXong: coQuyen(u, 'xemhet') ? docNDXong().filter(function (x) { return !x.bo && String(x.luc).slice(0, 10) >= tu; }).map(sachNDX) : [],
    nguoiTruc: docNguoiTruc().map(sachNT),
    phanCa: docPhanCa().filter(function (x) { return x.tuNgay >= tu; }).map(sachPC),
    nhanVien: dsNguoiDung().filter(function (x) { return x.hoatDong; }).map(function (x) {
      var o = { id: x.id, ten: x.ten, tenZh: x.tenZh, vaiTro: x.vaiTro, maNV: x.maNV };
      if (coQuyen(u, 'xemhet')) { o.maThe = x.maThe || ''; o.boPhan = x.boPhan || ''; o.boPhanZh = x.boPhanZh || ''; o.chucVu = x.chucVu || ''; }
      return o;
    }),
    kho: coQuyen(u, 'xemhet') ? khoTomTat() : null,
    kiemDinh: coQuyen(u, 'may') ? docKiemDinh().map(sachKD) : [],
    maLoi: coQuyen(u, 'may') ? docMaLoi().map(sachML) : [],
    nghiemThu: docNghiemThu().filter(function (x) { return !x.xoa && x.ngayNT >= tu; }).map(sachNGT),
    ntMau: coQuyen(u, 'xacnhan') ? docNTMau() : [],
    datMua: coQuyen(u, 'xemhet') ? docDatMua().filter(function (x) { return !x.xoa && x.ngay >= tu; }).map(sachDM) : [],
    // Sản phẩm: thông tin bảo mật, chỉ gửi cho tài khoản có quyền xem sản phẩm
    sanPham: coQuyen(u, 'xemsp') ? docSanPham().filter(function (x) { return !x.xoa; }).map(sachSP) : [],
    mayNen: docMayNen().map(sachMNK),
    gioChay: docGioChay().filter(function (x) { return x.ngayGhi >= tu; }).map(sachGC),
    doTu: docDoTu().filter(function (x) { return x.ngayGhi >= tu; }).map(sachDT),
    lichMNK: docLichMNK().filter(function (x) { return x.tuNgay >= tu; }).map(sachLMNK),
    // Kế hoạch theo ca: người có quyền xem sản xuất biết chuyền nào chạy / dừng (để tính máy nén khí);
    // mã, tên sản phẩm chỉ gửi người xem được sản phẩm
    keHoach: coQuyen(u, 'xemkh') ? dsKeHoach(coQuyen(u, 'xemsp')) : [],
    khMa: coQuyen(u, 'xemsp') ? mapKhMa() : {},
    // Kế hoạch tuần (dự kiến): có tên sản phẩm nên chỉ gửi người xem được sản xuất và sản phẩm
    keHoachTuan: coQuyen(u, 'xemkh') && coQuyen(u, 'xemsp') ? dsKeHoachTuan() : [],
    me: congKhai(u),
    quyen: quyenCua(u),
    phienBan: PHIEN_BAN
  };
}

// ===================== Lịch trực · 值班表 =====================
// Hai phần tách riêng nhau:
//  1. LỊCH TRỰC TUẦN: mỗi ngày xếp được nhiều người có tài khoản trong app, mỗi người một giờ trực riêng.
//     Nội dung trực do Quản lý nhập, mỗi người mỗi ngày một nội dung riêng, tự dịch Việt ↔ Trung (sửa tay được).
//  2. PHÂN CÔNG CA TRỰC (值班排班表): ca ngày / ca đêm × SẢN XUẤT · KHO NGŨ KIM, đúng mẫu bảng giấy của nhà máy.
//     Người trực ca là danh sách riêng (trang NguoiTruc), KHÔNG phải tài khoản dùng app và không dính tới công việc.
//     Mỗi tuần xếp tay từng ô, hoặc bấm luân phiên: lấy người kế tiếp trong danh sách, tiếp nối tuần trước.
// Cả hai phần: ai cũng xem được (để biết ai trực, gọi số nào); chỉ Quản lý, Quản trị (quyền giaoviec) mới xếp.
// Giờ trực mặc định — sửa được trong app (Cài đặt), vì mỗi người một khung giờ khác nhau
var TRUC_TU = '17:00', TRUC_DEN = '19:30';         // ngày thường
var TRUC_CN_TU = '07:30', TRUC_CN_DEN = '17:00';   // Chủ nhật
var PC_NHOM = ['SX', 'KHO'];
var PC_CA = ['NGAY', 'DEM'];
var NT_TOI_DA = 60;                          // số người tối đa trong danh sách trực ca
// Danh sách người trực ca mẫu (tên TEST, số điện thoại giả): chỉ nhập khi trang NguoiTruc còn trống, trang đã có người thì không động tới.
// Danh sách thật nhập trong app (Lịch trực → Phân công ca trực → Sửa danh sách) hoặc ngay trên trang NguoiTruc.
// [nhóm, tên, tên tiếng Trung, điện thoại, số cặp] — 0 = chưa ghép cặp
var MAU_NGUOI_TRUC = [
  ['SX', 'TEST Trực SX 1', 'TEST 生产值班1', '0900000001', 1],
  ['SX', 'TEST Trực SX 2', 'TEST 生产值班2', '0900000002', 1],
  ['SX', 'TEST Trực SX 3', 'TEST 生产值班3', '0900000003', 2],
  ['SX', 'TEST Trực SX 4', 'TEST 生产值班4', '0900000004', 2],
  ['SX', 'TEST Trực SX 5', 'TEST 生产值班5', '0900000005', 3],
  ['SX', 'TEST Trực SX 6', 'TEST 生产值班6', '0900000006', 3],
  ['SX', 'TEST Trực SX 7', 'TEST 生产值班7', '0900000007', 0],
  ['KHO', 'TEST Trực kho 1', 'TEST 仓库值班1', '0900000008', 0],
  ['KHO', 'TEST Trực kho 2', 'TEST 仓库值班2', '0900000009', 0]
];
// Thứ Hai của tuần chứa ngày d
function trucThuHai(d) { return congNgay(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7)); }
function laThuHai(d) { return hopLeNgay(d) && trucThuHai(d) === d; }

// ----- Lịch trực tuần -----
function ltTuDong(r, i) {
  return { ngay: ngayStr(r[0]), uid: s(r[1]), ten: s(r[2]), noiDung: s(r[3]), noiDungDich: s(r[4]),
    nguoi: s(r[5]), capNhat: tgStr(r[6]), tu: gioHM(r[7]), den: gioHM(r[8]), _r: i + 2 };
}
function ltThanhDong(x) {
  return [x.ngay, x.uid, anToan(x.ten), anToan(x.noiDung), anToan(x.noiDungDich), anToan(x.nguoi), x.capNhat,
    x.tu || '', x.den || ''];
}
// Ô giờ trên Google Sheet có thể là chữ "17:00" hoặc là Date (sheet tự nhận là giờ)
function gioHM(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, TZ, 'HH:mm');
  var t = s(v);
  if (!t) return '';
  var k = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!k) return '';
  if (Number(k[1]) > 23 || Number(k[2]) > 59) return '';
  return ('0' + k[1]).slice(-2) + ':' + k[2];
}
function docLichTruc() { return docTho('LichTruc').map(ltTuDong).filter(function (x) { return x.ngay; }); }
// ----- Điểm danh (v2.75) -----
var DD_MA = ['X', 'M', 'VS', 'P', 'KP', 'O', 'TC', 'L'];   // TC: tăng ca Chủ nhật (chỉ ghi ngày Chủ nhật, v2.75.2); L: nghỉ lễ (ngày thường, v2.77); VS: về sớm (v2.112)
function docDiemDanh() {
  return docTho('DiemDanh').map(function (r, i) {
    return { _r: i + 2, ngay: ngayStr(r[0]), tt: docJson(r[1], {}), ghiChu: s(r[2]), nguoi: s(r[3]), capNhat: tgStr(r[4]) };
  }).filter(function (x) { return x.ngay; });
}
// ----- Nhận định chuyền: đánh dấu "Đã xử lý" (v2.77) -----
// Mỗi nhận định có khoá ổn định (chuyền|loại|đối tượng). Đánh dấu thì app ẩn nhận định đó cho tới khi có số liệu mới
// sau lúc đánh dấu (sự cố mới, đo tủ vẫn vượt ngưỡng…). Lưu chung để mọi tài khoản Quản lý thấy như nhau.
function docNDXong() {
  return docTho('NhanDinhXong').map(function (r, i) {
    return { _r: i + 2, khoa: s(r[0]), chuyen: s(r[1]), loai: s(r[2]), luc: r[3] instanceof Date ? tgStr(r[3]) : s(r[3]), nguoi: s(r[4]), ghiChu: s(r[5]), bo: s(r[6]) !== '' && hd(r[6]) };
  }).filter(function (x) { return x.khoa; });
}
function sachNDX(x) { var o = { khoa: x.khoa, chuyen: x.chuyen, loai: x.loai, luc: x.luc, nguoi: x.nguoi, ghiChu: x.ghiChu }; if (x.bo) o.bo = true; return o; }
function luuNDXong(u, p) {
  var khoa = catChu(p.khoa, 200);
  if (!/^[^|<>"]+\|[A-Za-z]+(\|[^<>"]*)?$/.test(khoa)) throw loi('THIEU_MA', 'Nhận định không hợp lệ · 分析无效');
  capNhatTieuDe('NhanDinhXong');
  var x = docNDXong().filter(function (y) { return y.khoa === khoa; })[0];
  var o = { khoa: khoa, chuyen: catChu(p.chuyen || (x && x.chuyen), 40), loai: catChu(p.loai || (x && x.loai), 30), luc: thoiGianStr(),
    nguoi: catChu(u.ten, 60), ghiChu: p.bo ? (x ? x.ghiChu : '') : catNhieuDong(p.ghiChu, 300), bo: !!p.bo };
  var dong = [o.khoa, o.chuyen, o.loai, o.luc, o.nguoi, anToan(o.ghiChu), o.bo ? 1 : ''];
  if (x) suaDong('NhanDinhXong', x._r, dong); else themDong('NhanDinhXong', dong);
  ghiNhatKy(u, o.bo ? 'BO_ND_XONG' : 'ND_XONG', 'NhanDinhXong', khoa, x ? sachNDX(x) : '', o.ghiChu, 'Nhận định chuyền · 产线分析');
  return { ndXong: sachNDX(o) };
}

// Lưu danh sách người điểm danh: theo tên; giữ ID cũ để điểm danh đã ghi không lạc người
function luuNguoiDD(u, p) {
  var tk = {}, ids = {}, ds = [], n0 = Date.now(), cu = {};
  dsNguoiDung().forEach(function (n) { tk[n.id] = 1; });
  (docCaiDat().ddNguoi || []).forEach(function (n) { if (n && n.id && n.nghiTu) cu[n.id] = n.nghiTu; });
  (Array.isArray(p.ds) ? p.ds : []).slice(0, 200).forEach(function (o, i) {
    var ten = catChu(o && o.ten, 60).replace(/\s+/g, ' ').trim();
    if (!ten) return;
    var id = s(o.id);
    if (!/^DD[A-Za-z0-9]{1,20}$/.test(id) || ids[id]) id = 'DD' + (n0 + i).toString(36).toUpperCase();
    ids[id] = 1;
    var x = { id: id, ten: ten, tenZh: catChu(o.tenZh, 60), maThe: catChu(o.maThe, 30), chucVu: catChu(o.chucVu, 60), uid: tk[s(o.uid)] ? s(o.uid) : '' };
    var nt = ngayStr(o.nghiTu);
    if (o.nghiTu && hopLeNgay(nt)) x.nghiTu = nt; else if (cu[id]) x.nghiTu = cu[id];
    ds.push(x);
  });
  var cd = docCaiDat(), gui = ddNguoiGui(ds, true);
  cd.ddNguoi = gui.map(function (n) { var x = {}; Object.keys(n).forEach(function (f) { if (f !== 'nghi') x[f] = n[f]; }); return x; });
  if (p.boPhan !== undefined) cd.ddBoPhan = catChu(p.boPhan, 80);
  if (p.boPhanZh !== undefined) cd.ddBoPhanZh = catChu(p.boPhanZh, 80);
  ghiCaiDat(cd);
  ghiNhatKy(u, 'DS_DIEM_DANH', 'CaiDat', 'ddNguoi', '', ds.map(function (x) { return x.ten; }).join(', '), 'Danh sách điểm danh · 考勤名单');
  return { caiDat: { ddNguoi: gui, ddBoPhan: cd.ddBoPhan, ddBoPhanZh: cd.ddBoPhanZh } };
}
// v2.107: đánh dấu nghi = true cho người đã nghỉ việc để app bỏ khỏi các ô chọn người (bảng cũ vẫn giữ tên):
// nối với tài khoản đã khoá (Đang hoạt động tắt), hoặc chưa nối tài khoản mà trùng tên một tài khoản đã khoá /
// một người trực đã tick Đã nghỉ (và không có tài khoản / người trực nào cùng tên còn làm).
// nghiTu: ngày đầu tiên máy chủ thấy người đó đã nghỉ (lưu lại) — điểm danh từ ngày này trở đi không còn họ,
// các ngày trước vẫn giữ. Làm lại (mở lại tài khoản) thì xoá nghiTu. dangLuu: đang lưu danh sách, khỏi ghi riêng.
function ddNguoiGui(ds, dangLuu) {
  ds = Array.isArray(ds) ? ds : [];
  if (!ds.length) return ds;
  var homNay = homNayStr(), doi = false;
  var tk = {}, nghiTen = {}, conTen = {};
  dsNguoiDung().forEach(function (n) {
    tk[n.id] = n.hoatDong;
    (n.hoatDong ? conTen : nghiTen)[boDau(n.ten)] = 1;
  });
  docNguoiTruc().forEach(function (n) { (n.hoatDong ? conTen : nghiTen)[boDau(n.ten)] = 1; });
  var out = ds.map(function (n) {
    var o = {}, k = boDau(n.ten);
    Object.keys(n).forEach(function (f) { if (f !== 'nghi') o[f] = n[f]; });
    var nghi = n.uid && tk[n.uid] !== undefined ? !tk[n.uid] : !!(nghiTen[k] && !conTen[k]);
    if (nghi) { o.nghi = true; if (!o.nghiTu) { o.nghiTu = homNay; doi = true; } }
    else if (o.nghiTu) { delete o.nghiTu; doi = true; }
    return o;
  });
  if (doi && !dangLuu) {
    var cd = docCaiDat(), moi = {};
    out.forEach(function (n) { moi[n.id] = n; });
    cd.ddNguoi = (cd.ddNguoi || []).map(function (n) {
      var m = n && moi[n.id], x = {};
      if (!m) return n;
      Object.keys(n).forEach(function (f) { if (f !== 'nghiTu') x[f] = n[f]; });
      if (m.nghiTu) x.nghiTu = m.nghiTu;
      return x;
    });
    ghiCaiDat(cd);
  }
  return out;
}
function sachDD(x) { return { ngay: x.ngay, tt: x.tt || {}, ghiChu: x.ghiChu || '', nguoi: x.nguoi || '', capNhat: x.capNhat || '' }; }
// Lưu trạng thái cả ngày: tt = {uid: mã}. Mã trùng mặc định thì bỏ (ngày thường X), để sheet chỉ còn ngoại lệ.
function luuDiemDanh(u, p) {
  var ngay = ngayStr(p.ngay);
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  capNhatTieuDe('DiemDanh');
  var co = {}, tt = {}, vao = p.tt && typeof p.tt === 'object' ? p.tt : {};
  dsNguoiDung().forEach(function (n) { co[n.id] = 1; });
  (docCaiDat().ddNguoi || []).forEach(function (n) { co[n.id] = 1; });
  var cn = new Date(ngay + 'T00:00:00Z').getUTCDay() === 0;
  Object.keys(vao).slice(0, 500).forEach(function (k) {
    var v = s(vao[k]).toUpperCase();
    if (!co[k] || DD_MA.indexOf(v) < 0 || (!cn && (v === 'X' || v === 'TC')) || (cn && v === 'L')) return;
    tt[k] = v;
  });
  var x = docDiemDanh().filter(function (r) { return r.ngay === ngay; })[0], cu = x ? x.tt : {};
  var o = { ngay: ngay, tt: tt, ghiChu: p.ghiChu !== undefined ? catNhieuDong(p.ghiChu, 300) : x ? x.ghiChu : '', nguoi: catChu(u.ten, 60), capNhat: thoiGianStr() };
  var dong = [ngay, JSON.stringify(tt), o.ghiChu, o.nguoi, o.capNhat];
  if (x) suaDong('DiemDanh', x._r, dong); else themDong('DiemDanh', dong);
  ghiNhatKy(u, 'DIEM_DANH', 'DiemDanh', ngay, cu, tt, 'Điểm danh · 考勤');
  return { diemDanh: sachDD(o) };
}
function sachLT(x) {
  return { ngay: x.ngay, uid: x.uid, ten: x.ten, noiDung: x.noiDung, noiDungDich: x.noiDungDich,
    nguoi: x.nguoi, capNhat: x.capNhat, tu: x.tu || '', den: x.den || '' };
}
// Giờ trực mặc định của một ngày: Chủ nhật một giờ, ngày thường một giờ
function trucGioMD(ngay, cd) {
  var c = cd || docCaiDat();
  var cn = new Date(ngay + 'T00:00:00Z').getUTCDay() === 0;
  return cn ? { tu: c.trucCnTu || TRUC_CN_TU, den: c.trucCnDen || TRUC_CN_DEN }
    : { tu: c.trucTu || TRUC_TU, den: c.trucDen || TRUC_DEN };
}
var TRUC_TOI_DA_NGAY = 6;        // số người trực tối đa trong một ngày

// Xếp người trực của MỘT NGÀY. Một ngày xếp được nhiều người, mỗi người MỘT DÒNG
// và một nội dung trực riêng (khoá là Ngay + UID).
//  - Cách gọi mới: p.ds = [{uid, noiDung, noiDungDich}] — thay cả ngày bằng danh sách này.
//  - Cách gọi cũ (app bản trước còn lưu trên máy): p.uid / p.noiDung cho cả ngày.
//    Gửi uid rỗng = bỏ trống ngày. Chỉ gửi noiDung = sửa nội dung của người đầu tiên.
// Dòng thừa không xoá (xoá làm trôi số dòng của các dòng sau) mà để trống, lúc đọc bỏ qua.
function luuLichTruc(u, p) {
  var ngay = ngayStr(p.ngay);
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  var ds = docLichTruc();
  var cua = ds.filter(function (r) { return r.ngay === ngay; });
  var coNguoi = cua.filter(function (r) { return r.uid || r.noiDung; });
  var gui;
  if (p.ds) {
    gui = (p.ds || []).slice(0, TRUC_TOI_DA_NGAY).map(function (o) {
      return { uid: s(o.uid), noiDung: o.noiDung, noiDungDich: o.noiDungDich, tu: o.tu, den: o.den };
    });
  } else {
    var dau = coNguoi[0] || null;
    if (p.uid === undefined) {
      // Chỉ sửa nội dung, giữ nguyên người đang xếp
      gui = [{ uid: dau ? dau.uid : '', noiDung: p.noiDung, noiDungDich: p.noiDungDich,
        tu: p.tu !== undefined ? p.tu : (dau ? dau.tu : ''), den: p.den !== undefined ? p.den : (dau ? dau.den : '') }];
      if (dau && p.noiDung === undefined) gui[0].noiDung = dau.noiDung;
      gui = gui.concat(coNguoi.slice(1).map(function (r) {
        return { uid: r.uid, noiDung: r.noiDung, noiDungDich: r.noiDungDich, tu: r.tu, den: r.den, _giu: r };
      }));
    } else {
      gui = [{ uid: s(p.uid), noiDung: p.noiDung === undefined && dau ? dau.noiDung : p.noiDung,
        noiDungDich: p.noiDung === undefined && dau ? dau.noiDungDich : p.noiDungDich,
        tu: p.tu !== undefined ? p.tu : (dau ? dau.tu : ''), den: p.den !== undefined ? p.den : (dau ? dau.den : '') }];
    }
  }
  // Bỏ trùng người, bỏ dòng rỗng hoàn toàn
  var daCo = {}, loc = [];
  gui.forEach(function (o) {
    var uid = s(o.uid);
    if (uid && daCo[uid]) return;
    if (!uid && !s(o.noiDung) && !s(o.noiDungDich)) return;
    if (uid) daCo[uid] = 1;
    loc.push(o);
  });
  var nv = dsNguoiDung(), tenCua = {};
  nv.forEach(function (n) { tenCua[n.id] = n.ten; });
  loc.forEach(function (o) {
    if (o.uid && tenCua[o.uid] === undefined) throw loi('KHONG_CO_NV', 'Không tìm thấy nhân viên · 找不到员工');
  });
  var bay = thoiGianStr(), cuTxt = coNguoi.map(function (r) { return r.ten || '—'; }).join(', ');
  capNhatTieuDe('LichTruc');
  // Dùng lại đúng dòng của người cũ để nội dung đã dịch không phải dịch lại
  var theoUid = {};
  cua.forEach(function (r) { if (r.uid) theoUid[r.uid] = r; });
  var con = cua.slice(), moi = [], ra = [];
  loc.forEach(function (o) {
    var x = o._giu || (o.uid ? theoUid[o.uid] : null);
    // Chưa có dòng riêng thì dùng lại dòng trống, hoặc dòng của người không còn trực ngày đó nữa
    if (!x) {
      for (var i = 0; i < con.length; i++) {
        var r0 = con[i];
        if (r0._dung || (r0.uid && daCo[r0.uid])) continue;
        x = r0; break;
      }
    }
    var them = !x;
    if (them) x = { ngay: ngay, uid: '', ten: '', noiDung: '', noiDungDich: '' };
    else x._dung = 1;
    var ndCu = x.noiDung, ndzCu = x.noiDungDich;
    x.uid = o.uid; x.ten = o.uid ? tenCua[o.uid] : '';
    // Giờ trực của riêng lượt này; để trống là theo giờ mặc định của ngày đó
    var gtu = gioHM(o.tu), gden = gioHM(o.den);
    if (s(o.tu) && !gtu) throw loi('GIO_SAI', 'Giờ trực không hợp lệ · 值班时间无效');
    if (s(o.den) && !gden) throw loi('GIO_SAI', 'Giờ trực không hợp lệ · 值班时间无效');
    if (gtu && gden && gtu === gden) throw loi('GIO_SAI', 'Giờ trực không hợp lệ · 值班时间无效');
    x.tu = gtu; x.den = gden;
    if (o.noiDung !== undefined) {
      var nd = catNhieuDong(o.noiDung, 500).trim();
      var h = them ? songNgu(nd, o.noiDungDich) : dichKhiSua(nd, ndCu, ndzCu, o.noiDungDich);
      x.noiDung = h[0]; x.noiDungDich = h[1];
    } else if (o.noiDungDich !== undefined) {
      x.noiDungDich = catNhieuDong(o.noiDungDich, 500).trim();
    }
    x.nguoi = u.ten; x.capNhat = bay;
    if (them) { moi.push(x); } else { suaDong('LichTruc', x._r, ltThanhDong(x)); }
    ra.push(x);
  });
  // Dòng cũ không dùng nữa thì để trống, giữ lại số dòng
  con.forEach(function (r) {
    if (r._dung || ra.indexOf(r) >= 0) return;
    if (!r.uid && !r.noiDung && !r.noiDungDich) return;
    r.uid = ''; r.ten = ''; r.noiDung = ''; r.noiDungDich = ''; r.tu = ''; r.den = ''; r.nguoi = u.ten; r.capNhat = bay;
    suaDong('LichTruc', r._r, ltThanhDong(r));
  });
  if (moi.length) themNhieu('LichTruc', moi.map(ltThanhDong));
  ghiNhatKy(u, 'XEP_LICH_TRUC', 'LichTruc', ngay, cuTxt,
    ra.map(function (x) { return x.ten || '—'; }).join(', '), '');
  return { trucNgays: [ngay], dsLichTruc: ra.map(sachLT) };
}

// Giờ trực mặc định: ngày thường và Chủ nhật. Lượt nào đã ghi giờ riêng thì không đụng tới.
function luuGioTruc(u, p) {
  var c = docCaiDat(), truoc = { trucTu: c.trucTu, trucDen: c.trucDen, trucCnTu: c.trucCnTu, trucCnDen: c.trucCnDen };
  var doi = false;
  [['tu', 'trucTu'], ['den', 'trucDen'], ['cnTu', 'trucCnTu'], ['cnDen', 'trucCnDen']].forEach(function (k) {
    if (p[k[0]] === undefined) return;
    var g = gioHM(p[k[0]]);
    if (!g) throw loi('GIO_SAI', 'Giờ trực không hợp lệ · 值班时间无效');
    c[k[1]] = g; doi = true;
  });
  if (!doi) throw loi('GIO_SAI', 'Không có gì để lưu · 没有要保存的内容');
  if (c.trucTu === c.trucDen || c.trucCnTu === c.trucCnDen) throw loi('GIO_SAI', 'Giờ trực không hợp lệ · 值班时间无效');
  ghiCaiDat(c);
  ghiNhatKy(u, 'SUA_GIO_TRUC', 'CaiDat', 'truc', truoc,
    { trucTu: c.trucTu, trucDen: c.trucDen, trucCnTu: c.trucCnTu, trucCnDen: c.trucCnDen }, '');
  return { caiDat: { trucTu: c.trucTu, trucDen: c.trucDen, trucCnTu: c.trucCnTu, trucCnDen: c.trucCnDen } };
}

// Chép cả tuần lịch trực (người trực + nội dung trực) sang mấy tuần kế tiếp.
// ghiDe = false: chỉ điền vào ngày chưa xếp ai, không đụng ngày đã có người.
function chepLichTruc(u, p) {
  var tu = ngayStr(p.tuNgay);
  if (!laThuHai(tu)) throw loi('TUAN_SAI', 'Tuần không hợp lệ · 周次无效');
  var soTuan = Math.round(Number(p.soTuan)) || 1;
  if (!(soTuan >= 1 && soTuan <= 12)) throw loi('SO_SAI', 'Chép được tối đa 12 tuần · 最多复制12周');
  var ghiDe = p.ghiDe !== false, ds = docLichTruc(), theoNgay = {};
  ds.forEach(function (x) { (theoNgay[x.ngay] = theoNgay[x.ngay] || []).push(x); });
  var coNguoi = function (a) { return (a || []).filter(function (r) { return r.uid || r.noiDung; }); };
  // Mỗi ngày nguồn có thể có nhiều người, chép sang cả danh sách
  var nguon = [];
  for (var i = 0; i < 7; i++) {
    var a0 = coNguoi(theoNgay[congNgay(tu, i)]);
    if (a0.length) {
      nguon.push({ i: i, ds: a0.map(function (r) {
        return { uid: r.uid, ten: r.ten, noiDung: r.noiDung, noiDungDich: r.noiDungDich, tu: r.tu, den: r.den };
      }) });
    }
  }
  if (!nguon.length) throw loi('TUAN_TRONG', 'Tuần này chưa xếp ai · 本周尚未安排');
  capNhatTieuDe('LichTruc');
  var bay = thoiGianStr(), moi = [], out = [], ngays = [], n = 0;
  for (var w = 1; w <= soTuan; w++) {
    var dau = congNgay(tu, 7 * w);
    nguon.forEach(function (o) {
      var ngay = congNgay(dau, o.i), cu = theoNgay[ngay] || [];
      if (!ghiDe && coNguoi(cu).length) return;
      ngays.push(ngay);
      // Dùng lại dòng cũ của ngày đó, thiếu thì thêm, thừa thì để trống
      o.ds.forEach(function (g, k) {
        var x = cu[k];
        var them = !x;
        if (them) { x = { ngay: ngay }; cu.push(x); }
        x.uid = g.uid; x.ten = g.ten; x.noiDung = g.noiDung; x.noiDungDich = g.noiDungDich;
        x.tu = g.tu || ''; x.den = g.den || '';
        x.nguoi = u.ten; x.capNhat = bay;
        if (them) moi.push(x); else suaDong('LichTruc', x._r, ltThanhDong(x));
        out.push(x); n++;
      });
      for (var k2 = o.ds.length; k2 < cu.length; k2++) {
        var r2 = cu[k2];
        if (!r2._r || (!r2.uid && !r2.noiDung && !r2.noiDungDich)) continue;
        r2.uid = ''; r2.ten = ''; r2.noiDung = ''; r2.noiDungDich = ''; r2.tu = ''; r2.den = ''; r2.nguoi = u.ten; r2.capNhat = bay;
        suaDong('LichTruc', r2._r, ltThanhDong(r2));
      }
      theoNgay[ngay] = cu;
    });
  }
  if (moi.length) themNhieu('LichTruc', moi.map(ltThanhDong));
  if (!n) throw loi('KHONG_CO', 'Các tuần đó đã xếp đủ rồi · 这些周已排满');
  ghiNhatKy(u, 'CHEP_LICH_TRUC', 'LichTruc', tu, '', soTuan + ' tuần · ' + n + ' lượt trực', '');
  return { trucNgays: ngays, dsLichTruc: out.map(sachLT), n: n };
}

// ----- Người trực ca (danh sách riêng) -----
function ntTuDong(r, i) {
  return { id: s(r[0]), ten: s(r[1]), tenZh: s(r[2]), dienThoai: s(r[3]), nhom: s(r[4]),
    thuTu: Math.round(Number(r[5])) || 0, hoatDong: hd(r[6]), capNhat: tgStr(r[7]),
    cap: Math.round(Number(r[8])) || 0, _r: i + 2 };
}
function ntThanhDong(x) {
  return [x.id, anToan(x.ten), anToan(x.tenZh), anToan(x.dienThoai), x.nhom, x.thuTu, x.hoatDong ? 1 : 0, x.capNhat, x.cap || 0];
}
function docNguoiTruc() { return docTho('NguoiTruc').map(ntTuDong).filter(function (x) { return x.id && x.ten; }); }
function sachNT(x) {
  return { id: x.id, ten: x.ten, tenZh: x.tenZh, dienThoai: x.dienThoai, nhom: x.nhom, thuTu: x.thuTu, hoatDong: x.hoatDong, cap: x.cap || 0 };
}
function pcNhom(v) { v = s(v).toUpperCase(); return PC_NHOM.indexOf(v) >= 0 ? v : 'SX'; }
function pcCa(v) { v = s(v).toUpperCase(); return PC_CA.indexOf(v) >= 0 ? v : ''; }
function soDT(v) { return s(v).replace(/[^\d+ .()-]/g, '').slice(0, 20); }
// Người trực của một nhóm theo thứ tự luân phiên (mặc định chỉ người còn làm)
function ntNhom(ds, nhom, caHet) {
  return ds.filter(function (x) { return x.nhom === nhom && (caHet || x.hoatDong); })
    .sort(function (a, b) { return (a.thuTu - b.thuTu) || (a.ten < b.ten ? -1 : 1); });
}
// Lưu cả danh sách. Người không còn trong danh sách gửi lên thì ĐÁNH DẤU NGỪNG (nghỉ việc), không xoá dòng,
// để bảng phân công các tuần cũ vẫn còn tên.
function luuNguoiTruc(u, p) {
  var cu = docNguoiTruc(), theoId = {}, daCo = dsIdCo(cu), bay = thoiGianStr();
  cu.forEach(function (x) { theoId[x.id] = x; });
  var gui = (p.ds || []).slice(0, NT_TOI_DA), con = {}, moi = [], sua = [], n = 0;
  gui.forEach(function (o) {
    var ten = catChu(o.ten, 60);
    if (!ten) return;
    var x = theoId[s(o.id).toUpperCase()];
    if (!x) x = { id: idMoi('NT', daCo), _moi: true };
    if (con[x.id]) return;
    con[x.id] = 1; n++;
    x.ten = ten; x.tenZh = catChu(o.tenZh, 60); x.dienThoai = soDT(o.dienThoai);
    x.nhom = pcNhom(o.nhom); x.thuTu = n; x.hoatDong = o.hoatDong !== false; x.capNhat = bay;
    var cp = Math.round(Number(o.cap)) || 0;
    x.cap = cp > 0 && cp <= 99 ? cp : 0;
    if (x._moi) moi.push(x); else sua.push(x);
  });
  if (!n) throw loi('CAN_NGUOI', 'Cần ít nhất một người trực · 至少需要一名值班人');
  cu.forEach(function (x) { if (!con[x.id] && x.hoatDong) { x.hoatDong = false; x.capNhat = bay; sua.push(x); } });
  capNhatTieuDe('NguoiTruc');
  sua.forEach(function (x) { suaDong('NguoiTruc', x._r, ntThanhDong(x)); });
  if (moi.length) themNhieu('NguoiTruc', moi.map(ntThanhDong));
  ghiNhatKy(u, 'SUA_NGUOI_TRUC', 'NguoiTruc', '', cu.length + ' người', n + ' người', '');
  return { nguoiTruc: docNguoiTruc().map(sachNT), ntFull: true };
}
// Nhập danh sách lần đầu (trang còn trống). Chạy khi cài đặt và khi nâng cấp.
function napNguoiTruc() {
  if (docNguoiTruc().length) return 0;
  var bay = thoiGianStr(), n = 0;
  themNhieu('NguoiTruc', MAU_NGUOI_TRUC.map(function (m) {
    n++;
    return ['NT' + (1000 + n), m[1], m[2], m[3], m[0], n, 1, bay, m[4] || 0];
  }));
  return n;
}

// ----- Phân công ca trực theo tuần -----
function pcTuDong(r, i) {
  return { tuNgay: ngayStr(r[0]), nhom: s(r[1]), ca: s(r[2]), nguoiId: s(r[3]), ten: s(r[4]), tenZh: s(r[5]),
    dienThoai: s(r[6]), nguoi: s(r[7]), capNhat: tgStr(r[8]), _r: i + 2 };
}
function pcThanhDong(x) {
  return [x.tuNgay, x.nhom, x.ca, x.nguoiId, anToan(x.ten), anToan(x.tenZh), anToan(x.dienThoai), anToan(x.nguoi), x.capNhat];
}
function docPhanCa() { return docTho('PhanCa').map(pcTuDong).filter(function (x) { return x.tuNgay && x.nhom && x.ca; }); }
function sachPC(x) {
  return { tuNgay: x.tuNgay, nhom: x.nhom, ca: x.ca, nguoiId: x.nguoiId, ten: x.ten, tenZh: x.tenZh,
    dienThoai: x.dienThoai, nguoi: x.nguoi, capNhat: x.capNhat };
}
function pcKhoa(x) { return x.tuNgay + '|' + x.nhom + '|' + x.ca; }
// Ghi một ô của bảng (một tuần, một nhóm, một ca). ng = null là bỏ trống ô đó.
function pcDat(ds, tuNgay, nhom, ca, ng, u, bay) {
  var k = tuNgay + '|' + nhom + '|' + ca, x = null;
  ds.forEach(function (r) { if (pcKhoa(r) === k) x = r; });
  var moi = !x;
  if (moi) x = { tuNgay: tuNgay, nhom: nhom, ca: ca };
  x.nguoiId = ng ? ng.id : '';
  x.ten = ng ? ng.ten : '';
  x.tenZh = ng ? ng.tenZh : '';
  x.dienThoai = ng ? ng.dienThoai : '';
  x.nguoi = u.ten; x.capNhat = bay;
  if (moi) { themDong('PhanCa', pcThanhDong(x)); ds.push(x); } else suaDong('PhanCa', x._r, pcThanhDong(x));
  return x;
}
function luuPhanCa(u, p) {
  var tuNgay = ngayStr(p.tuNgay);
  if (!laThuHai(tuNgay)) throw loi('TUAN_SAI', 'Tuần không hợp lệ · 周次无效');
  var nhom = pcNhom(p.nhom), ca = pcCa(p.ca);
  if (!ca) throw loi('CA_SAI', 'Ca không hợp lệ · 班次无效');
  var id = s(p.id).toUpperCase(), ng = null;
  if (id) {
    ng = docNguoiTruc().filter(function (x) { return x.id === id; })[0];
    if (!ng) throw loi('KHONG_CO', 'Không tìm thấy người trực · 找不到值班人');
    if (ng.nhom !== nhom) throw loi('KHAC_NHOM', 'Người này thuộc nhóm khác · 此人属于其他组');
  }
  capNhatTieuDe('PhanCa');
  var x = pcDat(docPhanCa(), tuNgay, nhom, ca, ng, u, thoiGianStr());
  ghiNhatKy(u, 'XEP_CA_TRUC', 'PhanCa', pcKhoa(x), '', x.ten || '(bỏ trống)', '');
  return { phanCa: [sachPC(x)] };
}
// Tuần gần nhất TRƯỚC tuần này đã xếp nhóm đó: { NGAY: mã người, DEM: mã người }
function pcTuanTruoc(ds, tuNgay, nhom) {
  var tuan = '';
  ds.forEach(function (x) { if (x.nhom === nhom && x.nguoiId && x.tuNgay < tuNgay && x.tuNgay > tuan) tuan = x.tuNgay; });
  if (!tuan) return null;
  var o = { tuan: tuan };
  ds.forEach(function (x) { if (x.nhom === nhom && x.tuNgay === tuan) o[x.ca] = x.nguoiId; });
  return o;
}
// Danh sách CẶP trực của một nhóm: hai người cùng số cặp là một cặp, xếp theo thứ tự luân phiên.
// Người chưa ghép cặp (cap = 0) hoặc cặp lẻ người thì không xếp tự động, Quản lý chọn tay.
function pcCapDS(ng) {
  var theo = {}, thuTu = [];
  ng.forEach(function (x) {
    if (!x.cap) return;
    if (!theo[x.cap]) { theo[x.cap] = []; thuTu.push(x.cap); }
    theo[x.cap].push(x);
  });
  var ds = [];
  thuTu.forEach(function (c) { if (theo[c].length === 2) ds.push(theo[c]); });
  return ds;
}
// Các tuần đã xếp của một nhóm TRƯỚC tuần tuNgay, tuần gần nhất đứng đầu: [{ tuan, NGAY: mã người, DEM: mã người }]
function pcLichSu(ds, tuNgay, nhom) {
  var theo = {};
  ds.forEach(function (x) {
    if (x.nhom !== nhom || !x.nguoiId || x.tuNgay >= tuNgay) return;
    if (!theo[x.tuNgay]) theo[x.tuNgay] = { tuan: x.tuNgay };
    theo[x.tuNgay][x.ca] = x.nguoiId;
  });
  return Object.keys(theo).sort().reverse().map(function (k) { return theo[k]; });
}
// Cặp trực hai tuần liền, tuần sau đổi ca cho nhau; hết hai tuần thì sang cặp ĐÃ NGHỈ LÂU NHẤT (v2.113).
// Trước đây cứ lấy cặp có số kế tiếp, nên khi tổ đang quay 1 → 3 → 2 thì sau cặp 2 lại ra cặp 3 (vừa trực xong),
// còn cặp 1 bị bỏ. Nay xem lịch sử: cặp chưa trực bao giờ được xếp trước (theo thứ tự cặp), rồi tới cặp trực lâu nhất.
// Trong một cặp, ca luôn đổi so với lần trực gần nhất của chính cặp đó (ai ca ngày lần trước thì lần này ca đêm).
// ls = pcLichSu(...): các tuần đã xếp trước đó, gần nhất đứng đầu.
function pcTiepTheoCap(caps, ls) {
  var trong = function (cap, o) {
    if (!o) return false;
    return cap.some(function (x) { return x.id === o.NGAY || x.id === o.DEM; });
  };
  var viTri = function (o) { for (var i = 0; i < caps.length; i++) if (trong(caps[i], o)) return i; return -1; };
  // Đổi ca so với tuần o của cặp đó; cặp chưa trực bao giờ thì người thứ nhất ca ngày
  var doiCa = function (cap, o) {
    var a = o && (o.NGAY === cap[0].id || o.DEM === cap[1].id) ? 1 : 0;
    return { NGAY: cap[a], DEM: cap[1 - a] };
  };
  var lanCuoi = function (cap) { for (var k = 0; k < ls.length; k++) if (trong(cap, ls[k])) return k; return -1; };
  var i = viTri(ls[0]);
  if (i >= 0 && viTri(ls[1]) !== i) return doiCa(caps[i], ls[0]);   // mới trực một tuần → vẫn cặp này, đổi ca
  var chon = -1, xa = -2;
  caps.forEach(function (cap, j) {
    if (j === i && caps.length > 1) return;                          // cặp vừa trực đủ hai tuần thì nghỉ
    var k = lanCuoi(cap), d = k < 0 ? Infinity : k;                   // chưa trực bao giờ = nghỉ lâu nhất
    if (d > xa) { xa = d; chon = j; }
  });
  var cap = caps[chon], k2 = lanCuoi(cap);
  return doiCa(cap, k2 >= 0 ? ls[k2] : null);
}
// Người kế tiếp: mỗi ca dịch xuống một người so với tuần trước (ai trực ca đêm tuần trước thì tuần sau trực ca ngày).
// Chưa có tuần nào thì lấy hai người đầu danh sách.
function pcTiepTheo(ng, truoc) {
  var n = ng.length;
  var viTri = function (id) { for (var i = 0; i < n; i++) if (ng[i].id === id) return i; return -1; };
  if (!truoc) return { NGAY: ng[0], DEM: ng[n > 1 ? 1 : 0] };
  var a = (viTri(truoc.NGAY) + 1) % n, b = (viTri(truoc.DEM) + 1) % n;
  if (n > 1 && a === b) b = (b + 1) % n;
  return { NGAY: ng[a], DEM: ng[b] };
}
function luanPhienTuan(u, p) {
  var tuNgay = ngayStr(p.tuNgay);
  if (!laThuHai(tuNgay)) throw loi('TUAN_SAI', 'Tuần không hợp lệ · 周次无效');
  var nts = docNguoiTruc(), ds = docPhanCa(), bay = thoiGianStr(), out = [];
  capNhatTieuDe('PhanCa');
  PC_NHOM.forEach(function (nhom) {
    var ng = ntNhom(nts, nhom);
    if (!ng.length) return;
    var caps = pcCapDS(ng);
    var chon = caps.length ? pcTiepTheoCap(caps, pcLichSu(ds, tuNgay, nhom)) : pcTiepTheo(ng, pcTuanTruoc(ds, tuNgay, nhom));
    PC_CA.forEach(function (ca) { out.push(sachPC(pcDat(ds, tuNgay, nhom, ca, chon[ca], u, bay))); });
  });
  if (!out.length) throw loi('CAN_NGUOI', 'Chưa có người trong danh sách trực ca · 值班人名单为空');
  ghiNhatKy(u, 'LUAN_PHIEN_CA', 'PhanCa', tuNgay, '', out.map(function (x) { return x.nhom + '/' + x.ca + ': ' + x.ten; }).join(' · '), '');
  return { phanCa: out };
}

// ===================== Máy nén khí · 空压机 =====================
// Mỗi ngày nhà máy chỉ chạy 3 máy thường + 1 máy biến tần (máy 3 và máy 6 có biến tần, chạy một trong hai).
// Danh sách máy nén khí để riêng: trong danh mục máy chỉ có một mã "Phòng máy nén khí", còn giờ chạy
// thì phải theo từng máy. Giờ chạy đọc trên đồng hồ của máy, cộng dồn nên không được giảm.
// Tới ChuKyGio giờ (3000 h) kể từ lần bảo dưỡng trước là đến hạn bảo dưỡng.
var MNK_TOI_DA = 30;             // số máy nén khí tối đa trong danh sách
var MNK_CK_GIO = 3000;           // chu kỳ bảo dưỡng theo giờ chạy, mặc định
var MNK_CONG_SUAT = 27;          // lượng khí một máy cấp được, m³/phút
var MNK_NHAC_GIO = 200;          // còn bao nhiêu giờ nữa thì nhắc sắp đến hạn
var MNK_THUONG = 3;              // mỗi ngày chạy mấy máy thường
var MNK_BT = 1;                  // mỗi ngày chạy mấy máy biến tần
var MNK_MOC_TOI_DA = 10;         // số mốc phụ tối đa của một máy
var MNK_NGUON = ['GHI', 'DOI', 'BD'];

var MNK_KHOA = ['id', 'ten', 'tenZh', 'ma', 'maCT', 'bienTan', 'chuKyGio', 'gioBD', 'mocGio', 'thuTu',
  'hoatDong', 'ghiChu', 'nguoiTao', 'capNhat', 'congSuat'];
var GC_KHOA = ['id', 'ngayGhi', 'mnkID', 'gio', 'nguon', 'uid', 'nguoi', 'luc', 'ghiChu', 'opId', 'capNhat', 'xoa'];
var LMNK_KHOA = ['tuNgay', 'dsChay', 'nguoi', 'uid', 'ghiChu', 'capNhat', 'dsChuyen'];

// ===================== Số đo tủ điện nhánh =====================
var DT_KHOA = ['id', 'ngayGhi', 'maCT', 'nhietDo', 'dienAp', 'ia', 'ib', 'ic',
  'nguoi', 'uid', 'ghiChu', 'opId', 'luc', 'capNhat', 'xoa'];
var DT_SO = ['nhietDo', 'dienAp', 'ia', 'ib', 'ic'];
// Ô để trống phải giữ nguyên là trống: Number('') ra 0, vẽ biểu đồ sẽ tụt xuống 0 sai hẳn.
function soHoacRong(v) { return s(v) === '' ? '' : (isNaN(Number(v)) ? '' : Number(v)); }
function docDoTu() {
  return docTho('DoTu').map(function (r, i) {
    var o = obTuDong(DT_KHOA, r, i);
    DT_SO.forEach(function (k) { o[k] = soHoacRong(o[k]); });
    return o;
  }).filter(function (x) { return x.id && x.maCT && x.ngayGhi && !x.xoa; });
}
function sachDT(x) {
  return { id: x.id, ngay: x.ngayGhi, maCT: x.maCT, nhietDo: x.nhietDo, dienAp: x.dienAp,
    ia: x.ia, ib: x.ib, ic: x.ic, nguoi: x.nguoi, uid: x.uid, ghiChu: x.ghiChu, luc: x.luc };
}
function dtThanhDong(x) { return obThanhDong(DT_KHOA, x); }
// Mỗi tủ mỗi ngày một dòng: ghi lại cùng ngày thì đè lên dòng cũ, không sinh dòng thứ hai.
function ghiDoTu(u, p, opId) {
  var ds = docDoTu();
  if (opId) {
    var cu = ds.filter(function (x) { return x.opId === opId; })[0];
    if (cu) return { dup: true, ban: sachDT(cu), doTu: [sachDT(cu)] };
  }
  var maCT = s(p.maCT).toUpperCase();
  if (!dsCongTo().filter(function (c) { return c.ma === maCT; })[0]) {
    throw loi('KHONG_CO_CONG_TO', 'Không tìm thấy tủ / công tơ này · 找不到该配电柜/电表');
  }
  var ngay = ngayStr(p.ngay) || homNayStr();
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  if (ngay > homNayStr()) throw loi('NGAY_TUONG_LAI', 'Không ghi số đo cho ngày mai · 不能填写未来日期');
  var so = {}, coSo = false;
  DT_SO.forEach(function (k) {
    var v = soHoacRong(p[k]);
    if (v === '') { so[k] = ''; return; }
    if (k === 'nhietDo' && (v < -20 || v > 300)) throw loi('ND_SAI', 'Nhiệt độ phải trong khoảng -20 đến 300 °C · 温度须在 -20 至 300 °C 之间');
    if (k === 'dienAp' && (v < 0 || v > 1000)) throw loi('U_SAI', 'Điện áp phải trong khoảng 0 đến 1000 V · 电压须在 0 至 1000 V 之间');
    if (k !== 'nhietDo' && k !== 'dienAp' && (v < 0 || v > 10000)) throw loi('I_SAI', 'Dòng điện phải trong khoảng 0 đến 10000 A · 电流须在 0 至 10000 A 之间');
    so[k] = v; coSo = true;
  });
  if (!coSo) throw loi('CAN_SO_DO', 'Chưa nhập số đo nào · 未填写任何测量值');
  capNhatTieuDe('DoTu');
  var luc = thoiGianStr();
  var x = ds.filter(function (r) { return r.maCT === maCT && r.ngayGhi === ngay; })[0];
  var truoc = x ? sachDT(x) : null;
  if (x) {
    DT_SO.forEach(function (k) { x[k] = so[k]; });
    x.nguoi = u.ten; x.uid = u.id; x.ghiChu = catChu(p.ghiChu, 200);
    x.opId = s(opId); x.luc = luc; x.capNhat = luc;
    suaDong('DoTu', x._r, dtThanhDong(x));
    ghiNhatKy(u, 'SUA_DO_TU', 'DoTu', x.id, JSON.stringify(truoc), JSON.stringify(sachDT(x)), '');
  } else {
    x = { id: idMoi('DT', dsIdCo(ds)), ngayGhi: ngay, maCT: maCT, nguoi: u.ten, uid: u.id,
      ghiChu: catChu(p.ghiChu, 200), opId: s(opId), luc: luc, capNhat: luc, xoa: '' };
    DT_SO.forEach(function (k) { x[k] = so[k]; });
    themDong('DoTu', dtThanhDong(x));
  }
  return { ban: sachDT(x), doTu: [sachDT(x)] };
}
function xoaDoTu(u, p) {
  var ds = docDoTu(), id = s(p.id).toUpperCase();
  var x = ds.filter(function (r) { return r.id === id; })[0];
  if (!x) throw loi('KHONG_CO_GHI', 'Không tìm thấy lần đo này · 找不到该记录');
  capNhatTieuDe('DoTu');
  x.xoa = 1; x.capNhat = thoiGianStr();
  suaDong('DoTu', x._r, dtThanhDong(x));
  ghiNhatKy(u, 'XOA_DO_TU', 'DoTu', id, x.maCT + ' ' + x.ngayGhi, '', catChu(p.lyDo, 200));
  return { xoaDoTu: id };
}

function docMayNen() {
  return docTho('MayNen').map(function (r, i) { return obTuDong(MNK_KHOA, r, i); }).filter(function (x) { return x.id && x.ten; });
}
function docGioChay() {
  return docTho('GioChay').map(function (r, i) { return obTuDong(GC_KHOA, r, i); })
    .filter(function (x) { return x.id && x.mnkID && x.ngayGhi && !x.xoa; });
}
function docLichMNK() {
  return docTho('LichMNK').map(function (r, i) { return obTuDong(LMNK_KHOA, r, i); }).filter(function (x) { return x.tuNgay; });
}
function sachMNK(x) {
  return { id: x.id, ten: x.ten, tenZh: x.tenZh, ma: x.ma, maCT: x.maCT, bienTan: x.bienTan,
    chuKyGio: x.chuKyGio, gioBD: x.gioBD, mocGio: x.mocGio, thuTu: x.thuTu, hoatDong: x.hoatDong,
    ghiChu: x.ghiChu, capNhat: x.capNhat, congSuat: x.congSuat || MNK_CONG_SUAT };
}
function sachGC(x) {
  return { id: x.id, ngay: x.ngayGhi, mnkID: x.mnkID, gio: x.gio, nguon: x.nguon,
    uid: x.uid, nguoi: x.nguoi, luc: x.luc, ghiChu: x.ghiChu };
}
function sachLMNK(x) {
  return { tuNgay: x.tuNgay, dsChay: x.dsChay, nguoi: x.nguoi, uid: x.uid, ghiChu: x.ghiChu,
    capNhat: x.capNhat, dsChuyen: x.dsChuyen || [] };
}
function mnkThanhDong(x) { return obThanhDong(MNK_KHOA, x); }
function gcThanhDong(x) { return obThanhDong(GC_KHOA, x); }
function lmnkThanhDong(x) { return obThanhDong(LMNK_KHOA, x); }

// Các mốc phụ của một máy (dầu 3000 h, lọc khí 2000 h, lọc tách dầu 6000 h…)
function mnkMoc(a) {
  return (a || []).slice(0, MNK_MOC_TOI_DA).map(function (o) {
    return { ten: catChu(o && o.ten, 60), tenZh: catChu(o && o.tenZh, 60),
      ck: Math.max(0, Math.round(Number(o && o.ck) || 0)), gio: Math.max(0, Number(o && o.gio) || 0) };
  }).filter(function (o) { return o.ten && o.ck > 0; });
}
// Giờ chạy mới nhất của từng máy: { mnkID: {gio, ngay} }
function mnkGioMoi(gc) {
  var o = {};
  (gc || docGioChay()).forEach(function (x) {
    if (!o[x.mnkID] || x.ngayGhi > o[x.mnkID].ngay || (x.ngayGhi === o[x.mnkID].ngay && x.gio >= o[x.mnkID].gio)) {
      o[x.mnkID] = { gio: x.gio, ngay: x.ngayGhi };
    }
  });
  return o;
}
// Lưu cả danh sách máy nén khí. Máy không còn gửi lên thì ĐÁNH DẤU NGỪNG, không xoá dòng,
// để giờ chạy đã ghi của máy đó vẫn còn.
function luuMayNen(u, p) {
  var cu = docMayNen(), theoId = {}, daCo = dsIdCo(cu), bay = thoiGianStr();
  cu.forEach(function (x) { theoId[x.id] = x; });
  capNhatTieuDe('MayNen');
  var gui = (p.ds || []).slice(0, MNK_TOI_DA), con = {}, moi = [], sua = [], n = 0;
  gui.forEach(function (o) {
    var ten = catChu(o.ten, 60);
    if (!ten) return;
    var x = theoId[s(o.id).toUpperCase()];
    if (!x) x = { id: idMoi('MNK', daCo), nguoiTao: u.ten, _moi: true };
    if (con[x.id]) return;
    con[x.id] = 1; n++;
    x.ten = ten; x.tenZh = catChu(o.tenZh, 60); x.ghiChu = catChu(o.ghiChu, 200);
    x.ma = s(o.ma).toUpperCase().slice(0, 20); x.maCT = s(o.maCT).toUpperCase().slice(0, 20);
    x.bienTan = !!o.bienTan;
    x.chuKyGio = Math.max(0, Math.round(Number(o.chuKyGio) || 0)) || MNK_CK_GIO;
    x.congSuat = Math.max(0, Number(o.congSuat) || 0) || MNK_CONG_SUAT;
    x.gioBD = Math.max(0, Number(o.gioBD) || 0);
    x.mocGio = mnkMoc(o.mocGio);
    x.thuTu = Math.round(Number(o.thuTu) || 0) || n;
    x.hoatDong = o.hoatDong === undefined ? true : !!o.hoatDong;
    x.capNhat = bay;
    if (x._moi) moi.push(x); else sua.push(x);
  });
  if (!n) throw loi('CAN_MAY_NEN', 'Cần ít nhất một máy nén khí · 至少需要一台空压机');
  cu.forEach(function (x) {
    if (con[x.id] || !x.hoatDong) return;
    x.hoatDong = false; x.capNhat = bay; sua.push(x);
  });
  if (moi.length) themNhieu('MayNen', moi.map(mnkThanhDong));
  sua.forEach(function (x) { suaDong('MayNen', x._r, mnkThanhDong(x)); });
  ghiNhatKy(u, 'LUU_MAY_NEN', 'MayNen', '', String(cu.length), String(n), '');
  return { mayNen: docMayNen().map(sachMNK) };
}
// Tạo mã máy trong danh mục cho những máy nén khí chưa có mã, rồi nối mã lại vào bảng máy nén khí.
// Nhà máy vốn chỉ có MỘT mã "Phòng máy nén khí". Mỗi máy một mã thì mỗi máy có hồ sơ riêng, tem QR
// riêng, tài liệu và lịch bảo dưỡng theo ngày riêng; giờ chạy vẫn đếm ở bảng MayNen.
// Máy nào trong danh mục đã trùng tên thì NỐI vào mã đó, không tạo thêm mã trùng.
function taoMayTuMNK(u, p) {
  var mn = docMayNen().filter(function (x) { return x.hoatDong && !x.ma; });
  if (!mn.length) throw loi('DU_MA_MAY', 'Máy nén khí nào cũng đã có mã máy · 每台空压机都已有设备编号');
  var chuKy = Math.round(Number(p.chuKy)) || 0;
  if (!(chuKy >= 1 && chuKy <= 3650)) throw loi('CHU_KY_SAI', 'Chu kỳ 1–3650 ngày · 周期 1–3650 天');
  var han = ngayStr(p.hanKeTiep) || homNayStr();
  if (!hopLeNgay(han)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  var ds = dsMay(), theoTen = {};
  ds.forEach(function (y) { if (y.hoatDong) theoTen[y.ten.toLowerCase()] = y; });
  var nhom = catChu(p.nhom, 60) || 'Khí nén · 空压机';
  var viTri = catChu(p.viTri, 120), noiDung = catNhieuDong(p.noiDung, 1000);
  var bay = thoiGianStr();
  capNhatTieuDe('May'); capNhatTieuDe('MayNen');
  var mayMoi = [], noi = [], sua = [];
  mn.forEach(function (x) {
    var co = theoTen[x.ten.toLowerCase()];
    if (co) { x.ma = co.ma; noi.push(co.ma); } else {
      var m = { ma: maMoi(ds, nhom, ''), ten: x.ten, tenPhu: x.tenZh, nhom: nhom, viTri: viTri, chuKy: chuKy,
        hanKeTiep: han, noiDung: noiDung, hoatDong: true, hangMuc: [], linhKien: [],
        phuTrach: '', ngayDuaVao: '', chuyen: '', maHT: '', capNhat: bay };
      ds.push(m); theoTen[m.ten.toLowerCase()] = m; mayMoi.push(m);
      x.ma = m.ma;
    }
    x.capNhat = bay; sua.push(x);
  });
  if (mayMoi.length) themNhieu('May', mayMoi.map(mayThanhDong));
  sua.forEach(function (x) { suaDong('MayNen', x._r, mnkThanhDong(x)); });
  ghiNhatKy(u, 'TAO_MAY_NEN_KHI', 'May', '', '', mayMoi.map(function (m) { return m.ma + ' ' + m.ten; }).join(' · '), '');
  return { dsMay: mayMoi.map(sachMay), mayNen: docMayNen().map(sachMNK),
    themMa: mayMoi.map(function (m) { return m.ma; }), noiMa: noi };
}
// Ghi số giờ trên đồng hồ của một máy. bd = true: đây là lần bảo dưỡng, đặt lại mốc giờ.
function ghiGioChay(u, p, opId) {
  var gc = docGioChay();
  if (opId) {
    var cu = gc.filter(function (x) { return x.opId === opId; })[0];
    if (cu) return { dup: true, ban: sachGC(cu), mayNen: docMayNen().map(sachMNK) };
  }
  var ds = docMayNen(), id = s(p.mnkID).toUpperCase();
  var m = ds.filter(function (x) { return x.id === id; })[0];
  if (!m) throw loi('KHONG_CO_MAY_NEN', 'Không tìm thấy máy nén khí · 找不到空压机');
  var ngay = ngayStr(p.ngay) || homNayStr(), gio = mnkKiemGio(gc, id, ngay, p.gio);
  capNhatTieuDe('GioChay');
  var nguon = MNK_NGUON.indexOf(s(p.nguon).toUpperCase()) >= 0 ? s(p.nguon).toUpperCase() : 'GHI';
  if (p.bd) nguon = 'BD';
  var x = { id: idMoi('GC', dsIdCo(gc)), ngayGhi: ngay, mnkID: id, gio: gio, nguon: nguon,
    uid: u.id, nguoi: u.ten, luc: thoiGianStr(), ghiChu: catChu(p.ghiChu, 200), opId: s(opId), capNhat: thoiGianStr(), xoa: '' };
  themDong('GioChay', gcThanhDong(x));
  if (p.bd) {
    capNhatTieuDe('MayNen');
    var moc = mnkMoc(p.moc === undefined ? m.mocGio : p.moc);
    if (p.mocLam && p.mocLam.length) {
      moc = moc.map(function (o, i) { return p.mocLam.indexOf(i) >= 0 ? { ten: o.ten, tenZh: o.tenZh, ck: o.ck, gio: gio } : o; });
    }
    m.gioBD = gio; m.mocGio = moc; m.capNhat = thoiGianStr();
    suaDong('MayNen', m._r, mnkThanhDong(m));
    ghiNhatKy(u, 'BAO_DUONG_MAY_NEN', 'MayNen', m.id, '', String(gio) + ' h', catChu(p.ghiChu, 200));
  }
  return { ban: sachGC(x), gioChay: [sachGC(x)], mayNen: docMayNen().map(sachMNK) };
}
// Kiểm số giờ trên đồng hồ của một máy nén khí ở một ngày: không ghi ngày mai, không nhỏ hơn lần ghi trước,
// không lớn hơn lần ghi sau. Trả số giờ, sai thì báo lỗi.
function mnkKiemGio(gc, id, ngay, v) {
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  if (ngay > homNayStr()) throw loi('NGAY_TUONG_LAI', 'Không ghi giờ cho ngày mai · 不能填写未来日期');
  if (s(v) === '') throw loi('CAN_GIO', 'Cần ghi số giờ trên đồng hồ · 请填写运行小时数');
  var gio = Number(v);
  if (isNaN(gio) || gio < 0) throw loi('GIO_SAI', 'Số giờ không hợp lệ · 运行小时数无效');
  var truoc = null, sau = null;
  gc.forEach(function (x) {
    if (x.mnkID !== id) return;
    if (x.ngayGhi <= ngay && (!truoc || x.ngayGhi > truoc.ngayGhi)) truoc = x;
    if (x.ngayGhi > ngay && (!sau || x.ngayGhi < sau.ngayGhi)) sau = x;
  });
  if (truoc && gio < truoc.gio) {
    throw loi('GIO_GIAM', 'Giờ chạy không được giảm: ngày ' + ngayVN(truoc.ngayGhi) + ' đã ghi '
      + truoc.gio + ' h · 运行小时数不能减少：' + truoc.ngayGhi + ' 已记录 ' + truoc.gio + ' 小时');
  }
  if (sau && gio > sau.gio) {
    throw loi('GIO_VUOT', 'Giờ chạy vượt lần ghi sau: ngày ' + ngayVN(sau.ngayGhi) + ' đã ghi '
      + sau.gio + ' h · 超过后一次记录：' + sau.ngayGhi + ' 已记录 ' + sau.gio + ' 小时');
  }
  return gio;
}
function xoaGioChay(u, p) {
  var gc = docGioChay(), id = s(p.id).toUpperCase();
  var x = gc.filter(function (r) { return r.id === id; })[0];
  if (!x) throw loi('KHONG_CO_GHI', 'Không tìm thấy lần ghi giờ · 找不到该记录');
  capNhatTieuDe('GioChay');
  x.xoa = 1; x.capNhat = thoiGianStr();
  suaDong('GioChay', x._r, gcThanhDong(x));
  ghiNhatKy(u, 'XOA_GIO_CHAY', 'GioChay', id, String(x.gio) + ' h ' + x.ngayGhi, '', catChu(p.lyDo, 200));
  return { xoa: id };
}
// Số máy nén khí cần bật = tổng lượng khí các chuyền đang chạy ÷ công suất một máy, làm tròn lên.
// Không cộng dự phòng; phần trăm tải trả về để người xếp tự cân.
// dsCh rỗng = tính cho TẤT CẢ chuyền còn hoạt động.
function mnkTinhCan(ds, dsCh, chs) {
  var cs = (ds || []).filter(function (x) { return x.hoatDong; });
  var mot = cs.length ? (cs[0].congSuat || MNK_CONG_SUAT) : MNK_CONG_SUAT;
  var chon = {}, co = (dsCh || []).length > 0;
  (dsCh || []).forEach(function (m) { chon[s(m).toUpperCase()] = 1; });
  var tong = 0, nCh = 0, thieu = [];
  (chs || dsChuyen()).forEach(function (c) {
    if (!c.hoatDong) return;
    if (co && !chon[c.ma]) return;
    nCh++;
    if (c.khiNen === '' || c.khiNen === undefined) thieu.push(c.ma);
    else tong += Number(c.khiNen) || 0;
  });
  tong = Math.round(tong * 100) / 100;
  var can = mot > 0 ? Math.ceil(tong / mot) : 0;
  return { soChuyen: nCh, tongKhi: tong, motMay: mot, can: can, thieu: thieu,
    tai: can > 0 ? Math.round((tong / (can * mot)) * 100) : 0 };
}

// Máy chạy trong tuần: nhiều nhất một máy biến tần, còn lại là máy thường
function mnkChonHopLe(ds, dsChay) {
  var theoId = {}, ra = [], bt = 0, th = 0;
  ds.forEach(function (x) { theoId[x.id] = x; });
  (dsChay || []).forEach(function (v) {
    var m = theoId[s(v).toUpperCase()];
    if (!m || !m.hoatDong || ra.indexOf(m.id) >= 0) return;
    if (m.bienTan) bt++; else th++;
    ra.push(m.id);
  });
  if (bt > MNK_BT) throw loi('NHIEU_BIEN_TAN', 'Mỗi ngày chỉ chạy ' + MNK_BT + ' máy biến tần · 每天只运行 '
    + MNK_BT + ' 台变频空压机');
  var toiDa = ds.filter(function (x) { return x.hoatDong && !x.bienTan; }).length;
  if (th > toiDa) throw loi('NHIEU_MAY_THUONG', 'Chỉ có ' + toiDa + ' máy thường · 只有 ' + toiDa + ' 台普通空压机');
  return ra;
}
function lmnkDat(ds, tuNgay, dsChay, u, ghiChu, dsCh) {
  var x = null, bay = thoiGianStr();
  ds.forEach(function (r) { if (r.tuNgay === tuNgay) x = r; });
  var moi = !x;
  if (moi) x = { tuNgay: tuNgay, dsChuyen: [] };
  x.dsChay = dsChay; x.nguoi = u.ten; x.uid = u.id;
  if (dsCh !== undefined) {
    var co = {};
    dsChuyen().forEach(function (c) { co[c.ma] = 1; });
    x.dsChuyen = (dsCh || []).map(function (m) { return s(m).toUpperCase(); })
      .filter(function (m, i, a) { return co[m] && a.indexOf(m) === i; }).slice(0, 100);
  }
  if (ghiChu !== undefined) x.ghiChu = catChu(ghiChu, 200);
  x.capNhat = bay;
  capNhatTieuDe('LichMNK');
  if (moi) { themDong('LichMNK', lmnkThanhDong(x)); ds.push(x); } else suaDong('LichMNK', x._r, lmnkThanhDong(x));
  return x;
}
function luuLichMNK(u, p) {
  var tuNgay = ngayStr(p.tuNgay);
  if (!laThuHai(tuNgay)) throw loi('TUAN_SAI', 'Tuần không hợp lệ · 周次无效');
  var ds = docMayNen(), chon = mnkChonHopLe(ds, p.dsChay);
  var x = lmnkDat(docLichMNK(), tuNgay, chon, u, p.ghiChu, p.dsChuyen);
  ghiNhatKy(u, 'LICH_MAY_NEN', 'LichMNK', tuNgay, '', chon.join(','), '');
  return { lichMNK: [sachLMNK(x)], tinh: mnkTinhCan(ds, x.dsChuyen) };
}
// Gợi ý máy chạy tuần tới: máy nào ít giờ kể từ lần bảo dưỡng trước thì chạy trước,
// máy tuần trước đã chạy thì xếp sau (để các máy mòn đều và không dồn bảo dưỡng vào cùng một tuần).
function goiYLichMNK(u, p) {
  var tuNgay = ngayStr(p.tuNgay);
  if (!laThuHai(tuNgay)) throw loi('TUAN_SAI', 'Tuần không hợp lệ · 周次无效');
  var ds = docMayNen().filter(function (x) { return x.hoatDong; });
  if (!ds.length) throw loi('CAN_MAY_NEN', 'Chưa có máy nén khí trong danh sách · 空压机名单为空');
  var moi = mnkGioMoi(), lich = docLichMNK(), truoc = null;
  lich.forEach(function (r) { if (r.tuNgay < tuNgay && (!truoc || r.tuNgay > truoc.tuNgay)) truoc = r; });
  var daChay = {};
  ((truoc && truoc.dsChay) || []).forEach(function (v) { daChay[v] = 1; });
  var diem = function (x) {
    var g = moi[x.id] ? moi[x.id].gio : x.gioBD;
    return Math.max(0, g - x.gioBD);
  };
  var xep = function (a, b) {
    return (diem(a) - diem(b)) || ((daChay[a.id] ? 1 : 0) - (daChay[b.id] ? 1 : 0))
      || (a.thuTu - b.thuTu) || (a.ten < b.ten ? -1 : 1);
  };
  // Số máy cần: theo lượng khí nén của các chuyền chạy tuần đó. Chưa khai lượng khí thì
  // giữ nếp cũ của nhà máy: 3 máy thường + 1 máy biến tần.
  var dsCh = p.dsChuyen !== undefined ? p.dsChuyen : ((truoc && truoc.dsChuyen) || []);
  var tinh = mnkTinhCan(ds, dsCh);
  var soBT = Math.min(MNK_BT, ds.filter(function (x) { return x.bienTan; }).length);
  var soTh;
  if (tinh.tongKhi > 0) {
    soBT = Math.min(soBT, tinh.can);
    soTh = Math.max(0, tinh.can - soBT);
  } else {
    soTh = MNK_THUONG;
  }
  var thuong = ds.filter(function (x) { return !x.bienTan; }).sort(xep).slice(0, soTh);
  var bt = ds.filter(function (x) { return x.bienTan; }).sort(xep).slice(0, soBT);
  var chon = thuong.concat(bt).map(function (x) { return x.id; });
  if (p.luu === false) return { goiY: chon, tinh: tinh };
  var x = lmnkDat(docLichMNK(), tuNgay, chon, u, p.ghiChu, p.dsChuyen);
  ghiNhatKy(u, 'GOI_Y_MAY_NEN', 'LichMNK', tuNgay, '', chon.join(','), '');
  return { lichMNK: [sachLMNK(x)], goiY: chon, tinh: tinh };
}

// ===================== Xác nhận bảo dưỡng =====================
function xacNhan(u, p, opId) {
  var ls = docLichSu();
  if (opId) {
    var cu = ls.filter(function (x) { return x.opId === opId; })[0];
    if (cu) { var m0 = timMay(cu.ma); return { dup: true, ban: sachLS(cu), may: m0 ? sachMay(m0) : null }; }
  }
  var m = timMay(p.ma);
  if (!m) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  if (!m.hoatDong) throw loi('MAY_NGUNG', 'Máy đã ngừng theo dõi · 设备已停用');
  capNhatTieuDe('LichSu'); capNhatTieuDe('May');
  var ngay = ngayStr(p.ngay), homNay = homNayStr();
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  if (ngay > homNay) throw loi('NGAY_TUONG_LAI', 'Không xác nhận trước ngày · 不能确认未来日期');
  if (soNgay(homNay, ngay) > LUI_TOI_DA) throw loi('NGAY_QUA_XA', 'Ngày quá xa · 日期太久');
  var trung = ls.filter(function (x) { return x.ma === m.ma && x.ngay === ngay && x.trangThai !== 'HUY'; })[0];
  if (trung) throw loi('DA_XAC_NHAN', trung.nguoi || trung.xacNhan);
  var cuoi = '';
  ls.forEach(function (x) { if (x.ma === m.ma && x.trangThai !== 'HUY' && x.ngay > cuoi) cuoi = x.ngay; });
  var moiNhat = !cuoi || ngay > cuoi;
  var chiTiet = sachChiTiet(p.chiTiet);
  var gan = ganLKDaDung(m, chiTiet ? chiTiet.lk : [], u, ngay, 'Thêm khi bảo dưỡng · 保养时添加');
  var x = {
    id: idMoi('LS', dsIdCo(ls)),
    ma: m.ma, tenMay: m.ten, ngay: ngay, denHan: moiNhat ? m.hanKeTiep : '',
    nguoi: catChu(p.nguoi, 150) || u.ten, ghiChu: catNhieuDong(p.ghiChu, 500), xacNhan: u.ten,
    thoiGian: thoiGianStr(), trangThai: 'OK', opId: opId, uid: u.id, huy: '', chiTiet: chiTiet
  };
  themDong('LichSu', lsThanhDong(x));
  if (moiNhat) m.hanKeTiep = congNgay(ngay, m.chuKy);
  if (moiNhat || gan.doiMay) {
    m.capNhat = x.thoiGian;
    suaDong('May', m._r, mayThanhDong(m));
  }
  TIN_CHO.push({ loai: 'xong', may: m, ban: x });
  return { ban: sachLS(x), may: sachMay(m), kho: gan.kho ? khoLuuMoi(gan.kho) : null, dsCongViec: dongViecBaoDuong(m, x, u).map(sachCV) };
}
// Xác nhận bảo dưỡng thì đóng luôn các việc "bảo dưỡng" đang giao cho máy đó
function dongViecBaoDuong(m, ls, u) {
  var out = [];
  docCongViec().forEach(function (v) {
    if (v.loai !== 'BD' || v.ma !== m.ma || CV_MO.indexOf(v.trangThai) < 0) return;
    capNhatTieuDe('CongViec');
    v.trangThai = 'DONG'; v.lucXong = ls.thoiGian; v.capNhat = ls.thoiGian;
    if (!v.lucBatDau) v.lucBatDau = ls.thoiGian;
    v.ketQua = 'Đã xác nhận bảo dưỡng ngày ' + ngayVN(ls.ngay) + ' — ' + ls.nguoi;
    v.ketQuaDich = '已确认保养 ' + ngayVN(ls.ngay) + ' — ' + ls.nguoi;
    v.nhatKy.push({ b: 'xong', luc: ls.thoiGian, uid: u.id, nguoi: u.ten, gc: v.ketQua, op: '' });
    suaDong('CongViec', v._r, cvThanhDong(v));
    out.push(v);
  });
  return out;
}

// Linh kiện đã dùng khi bảo dưỡng / sửa chữa (lk đã qua sachChiTiet, bị sửa tại chỗ):
// - gõ tên tay nhưng máy đã có linh kiện trùng tên → dùng mã sẵn có để thống kê không bị tách đôi
// - mã kho lấy theo linh kiện của máy (linh kiện cũ chưa gắn thì gắn luôn); linh kiện chưa có trong kho thì tự thêm vào kho
// - linh kiện mới thì thêm vào bảng linh kiện của máy
// Trả { kho: kho đã nạp (null nếu không dùng), doiMay: true nếu phải ghi lại dòng máy }
// chiKhoCoSan = true: linh kiện gõ tay mà kho chưa có thì chỉ ghi trong bản ghi, không thêm vào danh sách của máy
function ganLKDaDung(m, lk, u, ngay, nguon, chiKhoCoSan) {
  var r = { kho: null, doiMay: false };
  if (!lk || !lk.length) return r;
  var lkMay = {}, theoTen = {};
  (m.linhKien || []).forEach(function (k) { lkMay[k.id] = k; theoTen[k.ten.toLowerCase()] = k.id; });
  lk.forEach(function (k) { if (!lkMay[k.id] && theoTen[k.ten.toLowerCase()]) k.id = theoTen[k.ten.toLowerCase()]; });
  r.kho = khoNap();
  var cu = [];
  lk.forEach(function (k) { var c = lkMay[k.id]; if (c && !c.maKho && cu.indexOf(c) < 0) cu.push(c); });
  if (cu.length) { ganKho(cu, ghiChuThem(m.ma, u), r.kho); r.doiMay = true; }
  lk.forEach(function (k) { var c = lkMay[k.id]; if (c) k.maKho = c.maKho; });
  ganKho(lk.filter(function (k) { return !lkMay[k.id]; }), ghiChuThem(m.ma, u), r.kho);
  m.linhKien = m.linhKien || [];
  var co = {}, khoMoi = {};
  m.linhKien.forEach(function (k) { co[k.id] = 1; });
  if (chiKhoCoSan && r.kho && r.kho.moi) r.kho.moi.forEach(function (it) { khoMoi[it.ma] = 1; });
  lk.forEach(function (k) {
    if (co[k.id] || m.linhKien.length >= TOI_DA_LK) return;
    if (chiKhoCoSan && k.maKho && khoMoi[k.maKho]) return;
    co[k.id] = 1; r.doiMay = true;
    var o = { id: k.id, ten: k.ten, quyCach: k.quyCach, dv: k.dv, sl: '', ghiChu: nguon + ' ' + ngayVN(ngay) + ' · ' + u.ten };
    if (k.maKho) o.maKho = k.maKho;
    m.linhKien.push(o);
  });
  return r;
}

function huyXacNhan(u, p) {
  var ls = docLichSu(), id = s(p.id);
  var x = ls.filter(function (r) { return r.id === id; })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var m = timMay(x.ma);
  if (x.trangThai === 'HUY') return { ban: sachLS(x), may: m ? sachMay(m) : null, daHuy: true };
  var cuaMinh = x.uid === u.id && x.thoiGian.slice(0, 10) === homNayStr();
  if (!coQuyen(u, 'huy') && !cuaMinh) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  var lyDo = catChu(p.lyDo, 200);
  capNhatTieuDe('LichSu'); capNhatTieuDe('May');
  x.trangThai = 'HUY';
  x.huy = u.ten + ' · ' + thoiGianStr() + (lyDo ? ' · ' + lyDo : '');
  suaDong('LichSu', x._r, lsThanhDong(x));
  if (m) {
    var moiNhat = '';
    ls.forEach(function (r) { if (r.ma === x.ma && r.trangThai !== 'HUY' && r.id !== x.id && r.ngay > moiNhat) moiNhat = r.ngay; });
    if (x.ngay > moiNhat) {
      m.hanKeTiep = x.denHan || (moiNhat ? congNgay(moiNhat, m.chuKy) : m.hanKeTiep);
      m.capNhat = thoiGianStr();
      suaDong('May', m._r, mayThanhDong(m));
    }
  }
  return { ban: sachLS(x), may: m ? sachMay(m) : null };
}

// ===================== Thời gian, ảnh (dùng chung) =====================
var SC_ANH_TOI_DA = 4;
// 'yyyy-MM-dd HH:mm[:ss]' hoặc 'yyyy-MM-ddTHH:mm' (ô chọn giờ của iPhone) → 'yyyy-MM-dd HH:mm:ss'; sai → ''
function tgHopLe(v) {
  var m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(s(v));
  if (!m || !hopLeNgay(m[1]) || +m[2] > 23 || +m[3] > 59 || (m[4] && +m[4] > 59)) return '';
  return m[1] + ' ' + m[2] + ':' + m[3] + ':' + (m[4] || '00');
}
function msTG(t) { return Date.parse(t.replace(' ', 'T') + 'Z'); }
function phutGiua(a, b) { return Math.max(0, Math.round((msTG(b) - msTG(a)) / 60000)); }
// Thời điểm do người dùng nhập: không ở tương lai (cho lệch đồng hồ 10 phút), không lùi quá LUI_TOI_DA ngày
function scKiemTG(v, macDinh) {
  var t = v === undefined || v === null || s(v) === '' ? macDinh : tgHopLe(v);
  if (!t) throw loi('TG_SAI', 'Thời gian không hợp lệ · 时间无效');
  var bay = thoiGianStr();
  if (msTG(t) > msTG(bay) + 10 * 60000) throw loi('NGAY_TUONG_LAI', 'Thời gian ở tương lai · 时间不能晚于现在');
  if (msTG(bay) - msTG(t) > LUI_TOI_DA * 86400000) throw loi('NGAY_QUA_XA', 'Ngày quá xa · 日期太久');
  return t;
}
function anhSC(anh, ten, loai) {
  return sachAnh((Array.isArray(anh) ? anh : []).slice(0, SC_ANH_TOI_DA).map(function (a) {
    return a ? { loai: loai, data: a.data, id: a.id } : null;
  }), ten);
}

// ===================== Tự dịch Việt ↔ Trung (Google Dịch có sẵn trong Apps Script, không cần khoá) =====================
// Gõ tiếng Việt → dịch sang tiếng Trung; gõ tiếng Trung → dịch sang tiếng Việt; gõ sẵn "Việt · 中文" → tách đôi, không dịch.
// Dịch lỗi (hết hạn mức trong ngày, Google bận…) KHÔNG chặn việc lưu: bản dịch để trống, ghi dấu DICH_THIEU,
// rồi dịch bù khi app tải dữ liệu (sau ít nhất 1 giờ) hoặc lúc nhắc hằng ngày.
var DICH_LOI = false;      // trong lần chạy này dịch đã lỗi → không gọi tiếp
var CJK_RE = /[㐀-鿿豈-﫿]/g;
var CHU_RE = /[A-Za-zÀ-ỹ]/g;
var VI_DAU_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi;
// "chữ gốc · bản dịch" (tiếng Việt trước) cho tin nhắn Telegram / email
function hai(goc, dich) {
  goc = s(goc); dich = s(dich);
  if (!dich || dich === goc) return goc;
  return laTiengTrung(goc) && !laTiengTrung(dich) ? dich + ' · ' + goc : goc + ' · ' + dich;
}
function demKyTu(t, re) { var m = String(t || '').match(re); return m ? m.length : 0; }
function laTiengTrung(t) { var c = demKyTu(t, CJK_RE); return c > 0 && c * 2 >= demKyTu(t, CHU_RE); }
// Có cần dịch không: có chữ thật (bỏ qua mã như M001, VKY03, số), và chưa viết sẵn cả hai thứ tiếng
function canDich(t) {
  t = s(t);
  var chu = t.replace(/\S*\d\S*/g, ' ');
  if (!t || !(demKyTu(chu, CJK_RE) >= 1 || demKyTu(chu, CHU_RE) >= 2)) return false;
  return !(demKyTu(t, CJK_RE) >= 2 && demKyTu(t, VI_DAU_RE) >= 2);
}
function giaiMa(t) { return String(t).replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }
function dichChu(t) {
  t = s(t);
  if (DICH_LOI || !canDich(t)) return '';
  var zh = laTiengTrung(t);
  try {
    return s(giaiMa(LanguageApp.translate(t, zh ? 'zh-CN' : 'vi', zh ? 'vi' : 'zh-CN', { contentType: 'text' }))).slice(0, 2000);
  } catch (e) {
    DICH_LOI = true;
    try { PropertiesService.getScriptProperties().setProperty('DICH_THIEU', thoiGianStr()); } catch (x) { /* bỏ qua */ }
    console.log('dichChu: ' + (e && e.message || e));
    return '';
  }
}
// Dịch một loạt chữ ngắn cho app (vd tên hàng chưa có mã trong phiếu đặt mua): tối đa 40 dòng, mỗi dòng 200 ký tự
function dichNhieu(p) {
  var ds = Array.isArray(p.ds) ? p.ds.slice(0, 40) : [];
  return { dich: ds.map(function (t) { return dichChu(catChu(t, 200)); }) };
}
// Chữ người dùng gõ → [chữ gốc, bản dịch]
function songNgu(t, dichTay) {
  t = s(t);
  if (!t) return ['', ''];
  if (s(dichTay)) return [t, s(dichTay).slice(0, 2000)];
  var i = t.indexOf(' · ');
  if (i > 0) {
    var a = t.slice(0, i).trim(), b = t.slice(i + 3).trim();
    if (a && b && laTiengTrung(a) !== laTiengTrung(b)) return [a, b];
  }
  return [t, dichChu(t)];
}
// Khi sửa: gửi kèm bản dịch = sửa tay (dùng luôn, không dịch đè); gửi bản dịch rỗng = nhờ dịch lại;
// không gửi: chữ gốc đổi (hoặc chưa có bản dịch) thì dịch lại, còn không thì giữ nguyên.
function dichKhiSua(moi, cuGoc, cuDich, dichGui) {
  if (dichGui !== undefined && dichGui !== null) return s(dichGui) ? [s(moi), s(dichGui).slice(0, 2000)] : songNgu(moi);
  if (s(moi) === s(cuGoc) && (s(cuDich) || !canDich(moi))) return [s(cuGoc), s(cuDich)];
  return songNgu(moi);
}
var DICH_TRUONG = [['tieuDe', 'tieuDeDich'], ['moTa', 'moTaDich'], ['ketQua', 'ketQuaDich'], ['nguyenNhan', 'nguyenNhanDich']];
var DICH_GC = ['hoan', 'tralai', 'huy', 'giahan'];
// Dịch bù những chỗ còn thiếu bản dịch (việc của 60 ngày gần đây + việc lặp lại). Trả số lần đã gọi dịch.
function dichBu(max, khongCho) {
  var ps = PropertiesService.getScriptProperties(), dau = ps.getProperty('DICH_THIEU');
  if (!dau) return 0;
  if (!khongCho && msTG(thoiGianStr()) - msTG(dau) < 3600000) return 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return 0;
  var n = 0, tu = congNgay(homNayStr(), -60);
  try {
    var thieu = function (o, k) { return canDich(o[k[0]]) && !s(o[k[1]]); };
    docCongViec().forEach(function (x) {
      if (n >= max || DICH_LOI || x.trangThai === 'HUY' || (x.lucTao || '').slice(0, 10) < tu) return;
      var doi = false;
      DICH_TRUONG.forEach(function (k) {
        if (n >= max || DICH_LOI || !thieu(x, k)) return;
        n++; var d = dichChu(x[k[0]]); if (d) { x[k[1]] = d; doi = true; }
      });
      x.nhatKy.forEach(function (e) {
        if (n >= max || DICH_LOI || DICH_GC.indexOf(e.b) < 0 || !thieu(e, ['gc', 'gcDich'])) return;
        n++; var d = dichChu(e.gc); if (d) { e.gcDich = d; doi = true; }
      });
      if (doi) { capNhatTieuDe('CongViec'); suaDong('CongViec', x._r, cvThanhDong(x)); }
    });
    docViecLap().forEach(function (v) {
      var doi = false;
      DICH_TRUONG.slice(0, 2).forEach(function (k) {
        if (n >= max || DICH_LOI || !thieu(v, k)) return;
        n++; var d = dichChu(v[k[0]]); if (d) { v[k[1]] = d; doi = true; }
      });
      if (doi) { capNhatTieuDe('ViecLap'); suaDong('ViecLap', v._r, vlThanhDong(v)); }
    });
    if (!DICH_LOI && n < max) ps.deleteProperty('DICH_THIEU');     // đã dịch hết
    return n;
  } finally { lock.releaseLock(); }
}
// Chạy tay trong trình soạn Apps Script để thử dịch (lần đầu Google có thể hỏi cấp quyền)
function thuDich() { return LanguageApp.translate('Thay bóng đèn xưởng 2', 'vi', 'zh-CN') + ' | ' + LanguageApp.translate('更换水泵密封圈', 'zh-CN', 'vi'); }
// Chạy tay để dịch mọi việc còn thiếu bản dịch (vd sau khi Google hết hạn mức nhiều ngày)
function dichLaiTatCa() { PropertiesService.getScriptProperties().setProperty('DICH_THIEU', thoiGianStr()); return dichBu(400, true); }

// ===================== Công việc (giao việc) =====================
var CV_LOAI = { SUA: 1, VS: 0, LAP: 1, CT: 1, HT: 0, BD: 0, KHAC: 1, DM: 0 };   // 1 = mặc định cần Quản lý kiểm tra khi xong
// DM (v2.86) = việc đổi mã sản phẩm giao từ màn Thay đổi mã; Nguon = 'DM|ngày|ca|chuyền|mã băm' — không chứa mã, tên sản phẩm
var CV_UU = ['GAP', 'CAO', 'TB'];
var CV_MO = ['CHO_GIAO', 'DA_GIAO', 'DANG_LAM', 'TAM_HOAN'];
var TEN_TT_CV = { CHO_GIAO: 'Chờ giao · 待派工', DA_GIAO: 'Đã giao · 已派工', DANG_LAM: 'Đang làm · 进行中', TAM_HOAN: 'Tạm hoãn · 暂停',
  XONG: 'Xong, chờ kiểm tra · 已完成待检查', DONG: 'Đã xong · 已完成', HUY: 'Đã huỷ · 已取消' };
var CV_KHOA = ['id', 'so', 'tieuDe', 'moTa', 'loai', 'uuTien', 'ma', 'han', 'trangThai', 'uidLam', 'nguoiLam', 'uidPhu',
  'nguoiGiao', 'uidGiao', 'lucGiao', 'nguoiTao', 'uidTao', 'lucTao', 'lucBatDau', 'lucXong', 'ketQua', 'linhKien',
  'anhTao', 'anhXong', 'canKiemTra', 'nguoiKiemTra', 'lucKiemTra', 'lapLai', 'opId', 'capNhat', 'nhatKy', 'nguyenNhan', 'phutDung',
  'tieuDeDich', 'moTaDich', 'ketQuaDich', 'nguyenNhanDich', 'nguon', 'dvMay'];
// dvMay: đơn vị cụ thể trong bản ghi gộp (vd "Quạt số 3" của bản ghi quạt gió chuyền VKY01) đem đi sửa
// nguon: 'SC' = bản ghi sửa chữa (Ghi sửa chữa), chỉ lưu làm lịch sử, không hiện trong danh sách công việc
var VL_KHOA = ['id', 'tieuDe', 'moTa', 'loai', 'uuTien', 'ma', 'kieu', 'ngay', 'uidLam', 'canKiemTra', 'hoatDong', 'taoDen', 'nguoiTao', 'capNhat',
  'tieuDeDich', 'moTaDich', 'uidPhu', 'dsGiao'];
var CV_JSON = { uidPhu: 1, linhKien: 1, anhTao: 1, anhXong: 1, nhatKy: 1, dsGiao: 1, lichSu: 1, mocGio: 1, dsChay: 1, dsChuyen: 1 };
var CV_BOOL = { canKiemTra: 1, hoatDong: 1, nghiemNgat: 1, bienTan: 1 };
var CV_NGAY = { han: 1, taoDen: 1, ngayKD: 1, ngayHetHan: 1, ngayKhaiBao: 1, ngayGhi: 1, tuNgay: 1 };
// Cột số (giữ cả phần thập phân, vd 1234.5 giờ chạy)
var CV_SO = { chuKyGio: 1, gioBD: 1, gio: 1, thuTu: 1, congSuat: 1 };
function obTuDong(khoa, r, i) {
  var o = { _r: i + 2 };
  khoa.forEach(function (k, j) {
    var v = r[j];
    if (CV_JSON[k]) o[k] = docJson(v, []);
    else if (CV_BOOL[k]) o[k] = s(v) !== '' && hd(v);
    else if (CV_NGAY[k]) o[k] = ngayStr(v);
    else if (k === 'so') o[k] = Math.round(Number(v)) || 0;
    else if (CV_SO[k]) o[k] = Number(v) || 0;
    else if (k === 'phutDung') o[k] = s(v) === '' ? '' : Math.round(Number(v)) || 0;
    else o[k] = v instanceof Date ? tgStr(v) : s(v);
  });
  return o;
}
function obThanhDong(khoa, x) {
  return khoa.map(function (k) {
    var v = x[k];
    if (CV_JSON[k]) return v && v.length ? (k === 'nhatKy' ? catJson(v) : JSON.stringify(v)) : '';
    if (CV_BOOL[k]) return v ? 1 : 0;
    if (v === undefined || v === null) return '';
    return typeof v === 'string' ? anToan(v) : v;
  });
}
function cvThanhDong(x) { return obThanhDong(CV_KHOA, x); }
function vlThanhDong(x) { return obThanhDong(VL_KHOA, x); }
function docCongViec() { return docTho('CongViec').map(function (r, i) { return obTuDong(CV_KHOA, r, i); }).filter(function (x) { return x.id; }); }
function docViecLap() { return docTho('ViecLap').map(function (r, i) { return obTuDong(VL_KHOA, r, i); }).filter(function (x) { return x.id; }); }
function sachCV(x) {
  var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_r') o[k] = x[k]; });
  if (!o.nguon && o.trangThai && laBanGhiSC(x)) o.nguon = 'SC';
  return o;
}
// Bản ghi từ "Ghi sửa chữa" (bản 2.6.0 chưa có cột Nguon: nhận theo dòng nhật ký đầu)
function laBanGhiSC(x) { return x.nguon === 'SC' || (x.loai === 'SUA' && x.nhatKy && x.nhatKy[0] && x.nhatKy[0].gc === 'Ghi sửa chữa'); }
function timNV(id, ds) {
  id = s(id); if (!id) return null;
  return (ds || dsNguoiDung()).filter(function (n) { return n.id === id && n.hoatDong; })[0] || null;
}
function soLonNhat(ds) { var so = 0; ds.forEach(function (x) { if (x.so > so) so = x.so; }); return so; }
function idCV(v, tien) { v = s(v).toUpperCase(); return new RegExp('^' + tien + '[A-Z0-9]{6,30}$').test(v) ? v : ''; }
// Đọc các trường chung của việc / việc lặp lại từ yêu cầu
function cvTruong(p, nvs) {
  var tieuDe = catChu(p.tieuDe, 200);
  if (!tieuDe) throw loi('CAN_TIEU_DE', 'Cần ghi tên việc · 请填写工作名称');
  var ma = s(p.ma).toUpperCase();
  // Thiết bị: mã máy, hoặc mã chuyền sản xuất (việc sửa chữa ghi theo chuyền = máy chính)
  if (ma && !timMay(ma) && !dsChuyen().some(function (c) { return c.ma === ma; })) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  var lam = s(p.uidLam) ? timNV(p.uidLam, nvs) : null;
  if (s(p.uidLam) && !lam) throw loi('KHONG_CO_NV', 'Không tìm thấy nhân viên · 找不到员工');
  var phu = [];
  (Array.isArray(p.uidPhu) ? p.uidPhu : []).forEach(function (id) {
    var n = timNV(id, nvs);
    if (n && (!lam || n.id !== lam.id) && phu.indexOf(n) < 0 && phu.length < 5) phu.push(n);
  });
  var loai = CV_LOAI.hasOwnProperty(p.loai) ? p.loai : 'KHAC', uu = CV_UU.indexOf(p.uuTien) >= 0 ? p.uuTien : 'TB';
  return { tieuDe: tieuDe, moTa: catNhieuDong(p.moTa, 1000).trim(), loai: loai, uuTien: uu, ma: ma, lam: lam, phu: phu,
    canKiemTra: p.canKiemTra === undefined || p.canKiemTra === null ? !!CV_LOAI[loai] || uu === 'GAP' : !!p.canKiemTra };
}
function giaoCho(x, lam, phu, u, bay, op) {
  x.uidLam = lam.id; x.nguoiLam = lam.ten; x.uidPhu = phu.map(function (n) { return n.id; });
  x.nguoiGiao = u.ten; x.uidGiao = u.id; x.lucGiao = bay;
  if (x.trangThai === 'CHO_GIAO') x.trangThai = 'DA_GIAO';
  if (!x.lucBatDau) x.lucBatDau = bay;          // giao việc là bắt đầu luôn, không phải bấm "Bắt đầu" nữa
  x.nhatKy.push({ b: 'giao', luc: bay, uid: u.id, nguoi: u.ten, gc: lam.ten + (phu.length ? ' + ' + phu.map(function (n) { return n.ten; }).join(', ') : ''), op: op || '' });
}

// Ghi việc mới hoặc sửa việc. Kỹ thuật ghi việc → "Chờ giao"; Quản lý ghi kèm người làm → "Đã giao".
function luuCongViec(u, p, opId) {
  var ds = docCongViec(), id = s(p.id).toUpperCase();
  if (opId) {
    var cu = ds.filter(function (r) { return r.opId === opId || r.nhatKy.some(function (n) { return n.op === opId; }); })[0];
    if (cu) return { dup: true, congViec: sachCV(cu) };
  }
  var x = id ? ds.filter(function (r) { return r.id === id; })[0] : null;
  var quanLy = coQuyen(u, 'giaoviec'), nvs = dsNguoiDung(), f = cvTruong(p, nvs), bay = thoiGianStr();
  var han = s(p.han) ? ngayStr(p.han) : '';
  if (han && !hopLeNgay(han)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  capNhatTieuDe('CongViec');
  if (!x) {
    // Việc đổi mã (v2.86): mỗi lần đổi mã của một ca chỉ có một việc — giao lại thì trả việc đã có
    var nguonDM = /^DM\|[0-9A-Za-z|\-]{1,100}$/.test(s(p.nguon)) ? s(p.nguon) : '';
    if (nguonDM) {
      var trungDM = ds.filter(function (r) { return r.nguon === nguonDM && r.trangThai !== 'HUY'; })[0];
      if (trungDM) return { dup: true, congViec: sachCV(trungDM) };
    }
    id = idCV(id, 'CV') || idMoi('CV', dsIdCo(ds));
    // Bản dịch gửi kèm (vd app điền sẵn khi giao bảo dưỡng máy có tên tiếng Trung) thì dùng luôn, không thì tự dịch
    var so = soLonNhat(ds) + 1, td = dichKhiSua(f.tieuDe, '', '', p.tieuDeDich), mt = dichKhiSua(f.moTa, '', '', p.moTaDich);
    x = { id: id, so: so, tieuDe: td[0], tieuDeDich: td[1], moTa: mt[0], moTaDich: mt[1], ketQuaDich: '', nguyenNhanDich: '',
      loai: f.loai, uuTien: f.uuTien, ma: f.ma, han: han, trangThai: 'CHO_GIAO',
      uidLam: '', nguoiLam: '', uidPhu: [], nguoiGiao: '', uidGiao: '', lucGiao: '', nguoiTao: u.ten, uidTao: u.id, lucTao: bay,
      lucBatDau: '', lucXong: '', ketQua: '', linhKien: [], anhTao: anhSC(p.anh, 'cv' + so, 'TRUOC'), anhXong: [],
      canKiemTra: f.canKiemTra, nguoiKiemTra: '', lucKiemTra: '', lapLai: '', opId: opId, capNhat: bay, nguyenNhan: '', phutDung: '',
      nhatKy: [{ b: 'tao', luc: bay, uid: u.id, nguoi: u.ten, gc: '', op: opId }] };
    if (nguonDM) x.nguon = nguonDM;
    // Kỹ thuật tự ghi việc mình làm (vd máy hỏng, sửa luôn): giao cho chính mình
    if (!quanLy && p.tuLam) { var minh = timNV(u.id, nvs); if (minh) { f.lam = minh; f.phu = []; quanLy = true; } }
    if (f.lam && quanLy) {
      giaoCho(x, f.lam, f.phu, u, bay, '');
      TIN_CHO.push({ loai: 'giao', ds: [x], lam: f.lam, phu: f.phu, boi: u.ten });
    }
    themDong('CongViec', cvThanhDong(x));
    return { congViec: sachCV(x) };
  }
  // Việc đã huỷ thì không sửa nữa. Việc đã đóng chỉ Quản lý sửa được — để chữa lại nội dung
  // nhân viên ghi khi xong (ghi thiếu, ghi sai máy, sai chính tả). Nhật ký vẫn giữ dấu vết người sửa.
  if (x.trangThai === 'HUY' || (x.trangThai === 'DONG' && !quanLy)) throw loiDL('SAI_TRANG_THAI', TEN_TT_CV[x.trangThai], { congViec: sachCV(x) });
  if (!quanLy && !(x.uidTao === u.id && x.trangThai === 'CHO_GIAO')) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  var truoc = { tieuDe: x.tieuDe, han: x.han, uidLam: x.uidLam, uuTien: x.uuTien };
  var td = dichKhiSua(f.tieuDe, x.tieuDe, x.tieuDeDich, p.tieuDeDich), mt = dichKhiSua(f.moTa, x.moTa, x.moTaDich, p.moTaDich);
  ['loai', 'uuTien', 'ma', 'canKiemTra'].forEach(function (k) { x[k] = f[k]; });
  x.tieuDe = td[0]; x.tieuDeDich = td[1]; x.moTa = mt[0]; x.moTaDich = mt[1];
  x.han = han;
  x.anhTao = x.anhTao.concat(anhSC(p.anh, 'cv' + x.so, 'TRUOC')).slice(0, SC_ANH_TOI_DA);
  // Quản lý chữa lại nội dung đã ghi khi xong việc: kết quả, nguyên nhân, giờ dừng máy.
  // Chỉ nhận khi app gửi kèm, để màn sửa việc đang mở không xoá trắng mấy ô này.
  var daXong = x.trangThai === 'XONG' || x.trangThai === 'DONG';
  if (quanLy && daXong) {
    if (p.ketQua !== undefined) {
      var kqM = catNhieuDong(p.ketQua, 1000).trim();
      if (!kqM) throw loi('CAN_KET_QUA', 'Cần ghi kết quả · 请填写工作结果');
      var kqD = dichKhiSua(kqM, x.ketQua, x.ketQuaDich, p.ketQuaDich);
      x.ketQua = kqD[0]; x.ketQuaDich = kqD[1];
    }
    if (p.nguyenNhan !== undefined) {
      var nnD = dichKhiSua(catNhieuDong(p.nguyenNhan, 1000).trim(), x.nguyenNhan, x.nguyenNhanDich, p.nguyenNhanDich);
      x.nguyenNhan = nnD[0]; x.nguyenNhanDich = nnD[1];
    }
    if (p.gioDung !== undefined) {
      var gioM = soHoacRong(p.gioDung);
      x.phutDung = gioM !== '' && gioM >= 0 && gioM <= 24 * 60 ? Math.round(gioM * 60) : '';
    }
  }
  x.nhatKy.push({ b: 'sua', luc: bay, uid: u.id, nguoi: u.ten, gc: '', op: opId });
  if (quanLy && p.uidLam !== undefined) {
    if (f.lam && (f.lam.id !== x.uidLam || f.phu.map(function (n) { return n.id; }).join() !== x.uidPhu.join())) {
      giaoCho(x, f.lam, f.phu, u, bay, '');
      TIN_CHO.push({ loai: 'giao', ds: [x], lam: f.lam, phu: f.phu, boi: u.ten });
    } else if (!f.lam && x.uidLam && x.trangThai === 'DA_GIAO') {
      x.uidLam = ''; x.nguoiLam = ''; x.uidPhu = []; x.trangThai = 'CHO_GIAO';
    }
  }
  x.capNhat = bay;
  suaDong('CongViec', x._r, cvThanhDong(x));
  if (truoc.uidLam !== x.uidLam || truoc.han !== x.han) ghiNhatKy(u, 'sua', 'CongViec', x.id, truoc, { tieuDe: x.tieuDe, han: x.han, uidLam: x.uidLam, uuTien: x.uuTien }, '');
  return { congViec: sachCV(x) };
}

// Giao nhiều việc cho một người (Quản lý). Giao lại việc đang làm cũng được.
function giaoNhieuViec(u, p, opId) {
  var ids = (Array.isArray(p.ids) ? p.ids : []).map(function (v) { return s(v).toUpperCase(); }).slice(0, 60);
  if (!ids.length) throw loi('KHONG_CO', 'Chưa chọn việc · 未选择工作');
  var ds = docCongViec(), nvs = dsNguoiDung();
  var lam = timNV(p.uidLam, nvs);
  if (!lam) throw loi('KHONG_CO_NV', 'Chọn người làm · 请选择执行人');
  var chon = ds.filter(function (x) { return ids.indexOf(x.id) >= 0; });
  if (opId && chon.length && chon.every(function (x) { return x.nhatKy.some(function (n) { return n.op === opId; }); })) return { dup: true, dsCongViec: chon.map(sachCV) };
  var phu = cvTruong({ tieuDe: '-', uidLam: lam.id, uidPhu: p.uidPhu }, nvs).phu;
  var han = s(p.han) ? ngayStr(p.han) : '';
  if (han && !hopLeNgay(han)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  capNhatTieuDe('CongViec');
  var bay = thoiGianStr(), out = [];
  chon.forEach(function (x) {
    if (CV_MO.indexOf(x.trangThai) < 0) return;
    if (han) x.han = han;
    giaoCho(x, lam, phu, u, bay, opId);
    x.capNhat = bay;
    suaDong('CongViec', x._r, cvThanhDong(x));
    out.push(x);
  });
  if (out.length) TIN_CHO.push({ loai: 'giao', ds: out, lam: lam, phu: phu, boi: u.ten });
  return { dsCongViec: out.map(sachCV) };
}

// Các bước: batdau · hoan (tạm hoãn) · xong · kiemtra / tralai (Quản lý) · huy · giao (giao một việc)
function capNhatCongViec(u, p, opId) {
  var ds = docCongViec(), id = s(p.id).toUpperCase();
  var x = ds.filter(function (r) { return r.id === id; })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy việc · 找不到工作');
  if (opId && x.nhatKy.some(function (n) { return n.op === opId; })) return { dup: true, congViec: sachCV(x) };
  var b = s(p.buoc), bay = thoiGianStr(), gc = catChu(p.ghiChu, 300), tra = {}, hanCu = null;
  var quanLy = coQuyen(u, 'giaoviec'), laNguoiLam = x.uidLam === u.id || x.uidPhu.indexOf(u.id) >= 0;
  function phai(tt) {
    if (tt.indexOf(x.trangThai) < 0) throw loiDL('SAI_TRANG_THAI', TEN_TT_CV[x.trangThai] || x.trangThai, { congViec: sachCV(x) });
  }
  function canLam() { if (!laNguoiLam && !quanLy) throw loi('KHONG_QUYEN', 'Việc này giao cho người khác · 此工作已派给他人'); }
  capNhatTieuDe('CongViec');
  if (b === 'batdau') {
    canLam(); phai(['DA_GIAO', 'TAM_HOAN']);
    x.trangThai = 'DANG_LAM';
    if (!x.lucBatDau) x.lucBatDau = bay;
  } else if (b === 'hoan') {
    canLam(); phai(['DA_GIAO', 'DANG_LAM']);
    if (!gc) throw loi('CAN_LY_DO', 'Cần ghi lý do tạm hoãn · 请填写暂停原因');
    x.trangThai = 'TAM_HOAN';
  } else if (b === 'xong') {
    canLam(); phai(['DA_GIAO', 'DANG_LAM', 'TAM_HOAN']);
    var kq = catNhieuDong(p.ketQua, 1000).trim();
    if (!kq) throw loi('CAN_KET_QUA', 'Cần ghi kết quả · 请填写工作结果');
    var lucXong = scKiemTG(p.lucXong, bay);
    var ct = sachChiTiet({ lk: p.linhKien }), lk = ct ? ct.lk : [];
    var m = x.ma ? timMay(x.ma) : null;
    var gan = m ? ganLKDaDung(m, lk, u, lucXong.slice(0, 10), 'Thêm khi làm việc · 工作时添加') : { kho: null, doiMay: false };
    if (!m && lk.length) { var kho = khoNap(); ganKho(lk, 'Dùng cho việc #' + x.so + ' · ' + u.ten, kho); gan.kho = kho; }
    var kqD = songNgu(kq), nnD = songNgu(catNhieuDong(p.nguyenNhan, 1000).trim());
    x.ketQua = kqD[0]; x.ketQuaDich = kqD[1]; x.nguyenNhan = nnD[0]; x.nguyenNhanDich = nnD[1];
    x.linhKien = lk; x.lucXong = lucXong; x.anhXong = anhSC(p.anh, 'cv' + x.so, 'SAU');
    var gio = soHoacRong(p.gioDung);
    x.phutDung = gio !== '' && gio >= 0 && gio <= 24 * 60 ? Math.round(gio * 60) : '';
    if (!x.lucBatDau) x.lucBatDau = lucXong;
    if (x.canKiemTra && !quanLy) x.trangThai = 'XONG';
    else { x.trangThai = 'DONG'; if (x.canKiemTra) { x.nguoiKiemTra = u.ten; x.lucKiemTra = bay; } }
    if (gan.doiMay) { m.capNhat = bay; suaDong('May', m._r, mayThanhDong(m)); tra.may = sachMay(m); }
    if (gan.kho) tra.kho = khoLuuMoi(gan.kho);
  } else if (b === 'kiemtra') {
    canQuyen(u, 'giaoviec'); phai(['XONG']);
    x.trangThai = 'DONG'; x.nguoiKiemTra = u.ten; x.lucKiemTra = bay;
  } else if (b === 'tralai') {
    canQuyen(u, 'giaoviec'); phai(['XONG']);
    if (!gc) throw loi('CAN_LY_DO', 'Cần ghi lý do trả lại · 请填写退回原因');
    x.trangThai = 'DANG_LAM';
  } else if (b === 'giao') {
    canQuyen(u, 'giaoviec'); phai(CV_MO);
    var nvs = dsNguoiDung(), f = cvTruong({ tieuDe: '-', uidLam: p.uidLam, uidPhu: p.uidPhu }, nvs);
    if (!f.lam) throw loi('KHONG_CO_NV', 'Chọn người làm · 请选择执行人');
    giaoCho(x, f.lam, f.phu, u, bay, opId);
    TIN_CHO.push({ loai: 'giao', ds: [x], lam: f.lam, phu: f.phu, boi: u.ten });
    x.capNhat = bay;
    suaDong('CongViec', x._r, cvThanhDong(x));
    return { congViec: sachCV(x) };
  } else if (b === 'giahan') {
    // Gia hạn việc quá hạn: Quản lý bấm thẳng ở dòng việc, khỏi phải mở màn sửa việc.
    // Chỉ nới ra, không rút lại — rút hạn là sửa kế hoạch, làm trong màn sửa việc.
    canQuyen(u, 'giaoviec'); phai(CV_MO);
    var hanMoi = ngayStr(p.han);
    if (!hopLeNgay(hanMoi)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
    if (hanMoi < homNayStr()) throw loi('HAN_SAI', 'Hạn mới không được trước hôm nay · 新期限不能早于今天');
    if (x.han && hanMoi <= x.han) throw loi('HAN_SAI', 'Hạn mới phải sau hạn cũ · 新期限必须晚于原期限');
    hanCu = x.han || '';
    x.han = hanMoi;
  } else if (b === 'huy') {
    var cuaMinh = x.uidTao === u.id && x.trangThai === 'CHO_GIAO';
    if (!cuaMinh && !quanLy) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
    phai(CV_MO.concat(['XONG']));
    if (!gc && !cuaMinh) throw loi('CAN_LY_DO', 'Cần ghi lý do huỷ · 请填写取消原因');
    ghiNhatKy(u, 'huy', 'CongViec', x.id, { trangThai: x.trangThai, tieuDe: x.tieuDe }, { trangThai: 'HUY' }, gc);
    x.trangThai = 'HUY';
  } else {
    throw loi('KHONG_HIEU', 'Bước không hợp lệ: ' + b);
  }
  x.capNhat = bay;
  var gcD = gc && DICH_GC.indexOf(b) >= 0 ? songNgu(gc) : [gc, ''];
  var ghi = { b: b, luc: bay, uid: u.id, nguoi: u.ten, gc: gcD[0], gcDich: gcD[1], op: opId };
  // Gia hạn ghi rõ dời từ ngày nào sang ngày nào, để sau còn soát lại
  if (hanCu !== null) { ghi.hanCu = hanCu; ghi.hanMoi = x.han; }
  x.nhatKy.push(ghi);
  if (b === 'xong' && x.trangThai === 'DONG' && x.canKiemTra) x.nhatKy.push({ b: 'kiemtra', luc: bay, uid: u.id, nguoi: u.ten, gc: '', op: '' });
  suaDong('CongViec', x._r, cvThanhDong(x));
  tra.congViec = sachCV(x);
  return tra;
}

// ----- Ghi sửa chữa (theo bảng 疑难故障处理过程及分析): ghi một lần, lưu luôn thành việc đã xong -----
// Mô tả sự cố → TieuDe (+ MoTa nếu dài), Phân tích nguyên nhân → NguyenNhan, Kết quả xử lý → KetQua (nhiều dòng). Không cần ai xác nhận.
function luuSuaChua(u, p, opId) {
  var ds = docCongViec();
  if (opId) {
    var cu = ds.filter(function (r) { return r.opId === opId; })[0];
    if (cu) return { dup: true, congViec: sachCV(cu) };
  }
  var moTa = catNhieuDong(p.moTa, 1000).trim(), nn = catNhieuDong(p.nguyenNhan, 1000).trim(), kq = catNhieuDong(p.ketQua, 1000).trim();
  if (!moTa) throw loi('CAN_MO_TA', 'Cần ghi mô tả sự cố · 请填写问题描述');
  if (!kq) throw loi('CAN_KET_QUA', 'Cần ghi kết quả · 请填写工作结果');
  // Chặn ở máy chủ nữa, vì bản ghi lưu lúc mất mạng được xếp hàng rồi gửi lên sau,
  // không đi qua phần kiểm tra của app.
  if (!nn) throw loi('CAN_NGUYEN_NHAN', 'Cần ghi nguyên nhân · 请填写原因');
  if (!s(p.ma)) throw loi('CAN_MAY', 'Cần chọn thiết bị · 请选择设备');
  var nvs = dsNguoiDung(), quanLy = coQuyen(u, 'giaoviec');
  var f = cvTruong({ tieuDe: moTa.replace(/\s+/g, ' '), ma: p.ma, uidLam: s(p.uidLam) || (quanLy ? '' : u.id), uidPhu: p.uidPhu }, nvs);
  if (!f.lam) throw loi('CAN_NGUOI_LAM', 'Cần chọn người làm · 请选择执行人');
  var ngay = s(p.ngay) ? ngayStr(p.ngay) : homNayStr();
  if (!hopLeNgay(ngay) || ngay > homNayStr()) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  var bay = thoiGianStr(), luc = ngay === homNayStr() ? bay : ngay + ' 17:00:00';
  var id = idCV(p.id, 'CV') || idMoi('CV', dsIdCo(ds));
  if (ds.some(function (r) { return r.id === id; })) throw loi('TRUNG', 'Trùng mã việc · 工作编号重复');
  capNhatTieuDe('CongViec');
  var td = songNgu(catChu(moTa, 200)), mt = moTa.length > 200 ? songNgu(moTa) : ['', ''], nnD = songNgu(nn), kqD = songNgu(kq);
  var gio = soHoacRong(p.gioDung);
  // Linh kiện thay: app từ v2.11.3 gửi danh sách có mã kho và số lượng; bản ghi cũ đang chờ gửi vẫn là chữ nhiều dòng
  var lk, gan = { kho: null, doiMay: false }, may = null;
  if (Array.isArray(p.linhKien)) {
    var ctLK = sachChiTiet({ lk: p.linhKien });
    lk = ctLK ? ctLK.lk : [];
    may = f.ma ? timMay(f.ma) : null;
    if (lk.length) {
      // Thiết bị là máy: linh kiện kho đã có thì thêm vào danh sách của máy; gõ tay kho chưa có thì chỉ nằm trong bản ghi.
      // Thiết bị là chuyền (hoặc không gắn): chỉ ghi vào kho, không có danh sách linh kiện để thêm.
      if (may) gan = ganLKDaDung(may, lk, u, ngay, 'Thêm khi sửa chữa · 维修时添加', true);
      else { gan.kho = khoNap(); ganKho(lk, 'Dùng khi sửa chữa · ' + u.ten, gan.kho); }
    }
  } else {
    lk = String(p.linhKien || '').split('\n').map(function (t) { return catChu(t, 120); }).filter(Boolean).slice(0, 30)
      .map(function (t, i) { return { id: 'LKSC' + (i + 1), ten: t, quyCach: '', dv: '', sl: '', loai: 'THAY' }; });
  }
  var x = { id: id, so: soLonNhat(ds) + 1, tieuDe: td[0], tieuDeDich: td[1], moTa: mt[0], moTaDich: mt[1], loai: 'SUA', uuTien: 'TB', ma: f.ma, han: ngay,
    trangThai: 'DONG', uidLam: '', nguoiLam: '', uidPhu: [], nguoiGiao: '', uidGiao: '', lucGiao: '', nguoiTao: u.ten, uidTao: u.id, lucTao: bay,
    lucBatDau: luc, lucXong: luc, ketQua: kqD[0], ketQuaDich: kqD[1], nguyenNhan: nnD[0], nguyenNhanDich: nnD[1], linhKien: lk, anhTao: [], anhXong: anhSC(p.anh, 'sc', 'SAU'),
    canKiemTra: false, nguoiKiemTra: '', lucKiemTra: '', lapLai: '', opId: opId, capNhat: bay, nguon: 'SC', dvMay: catChu(p.dvMay, 80),
    phutDung: gio !== '' && gio >= 0 && gio <= 24 * 60 ? Math.round(gio * 60) : '',
    nhatKy: [{ b: 'tao', luc: bay, uid: u.id, nguoi: u.ten, gc: 'Ghi sửa chữa', gcDich: '记录维修', op: opId }] };
  if (f.lam) { x.uidLam = f.lam.id; x.nguoiLam = f.lam.ten; x.uidPhu = f.phu.map(function (n) { return n.id; }); x.nguoiGiao = u.ten; x.uidGiao = u.id; x.lucGiao = bay; }
  x.nhatKy.push({ b: 'xong', luc: luc, uid: u.id, nguoi: u.ten, gc: '', op: '' });
  themDong('CongViec', cvThanhDong(x));
  var tra = { congViec: sachCV(x) };
  if (gan.doiMay && may) { may.capNhat = bay; suaDong('May', may._r, mayThanhDong(may)); tra.may = sachMay(may); }
  if (gan.kho) tra.kho = khoLuuMoi(gan.kho);
  return tra;
}

// Xoá bản ghi sửa chữa: Quản lý xoá được mọi bản ghi, người khác chỉ xoá bản mình ghi. Đánh dấu HUY, giữ dòng trên sheet để tra lại.
function xoaSuaChua(u, p) {
  var x = docCongViec().filter(function (r) { return r.id === s(p.id); })[0];
  if (!x || !laBanGhiSC(x)) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (x.trangThai === 'HUY') return { congViec: sachCV(x) };
  if (!coQuyen(u, 'giaoviec') && x.uidTao !== u.id) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  capNhatTieuDe('CongViec');
  var bay = thoiGianStr();
  x.trangThai = 'HUY'; x.nguon = 'SC'; x.capNhat = bay;
  x.nhatKy.push({ b: 'xoa', luc: bay, uid: u.id, nguoi: u.ten, gc: catChu(p.lyDo, 200), op: '' });
  suaDong('CongViec', x._r, cvThanhDong(x));
  ghiNhatKy(u, 'XOA_SUA_CHUA', 'CongViec', x.id, x.tieuDe, '', catChu(p.lyDo, 200));
  return { congViec: sachCV(x) };
}

// ----- Việc lặp lại -----
function ngayKhop(vl, d) {
  if (vl.kieu === 'ngay') return true;
  var so = s(vl.ngay).split(',').map(function (v) { return Math.round(Number(v)); });
  if (vl.kieu === 'tuan') return so.indexOf(new Date(d + 'T00:00:00Z').getUTCDay()) >= 0;
  var day = +d.slice(8, 10), cuoi = cuoiThang(+d.slice(0, 4), +d.slice(5, 7));
  return so.some(function (n) { return n === day || (n > cuoi && day === cuoi); });
}
// Sinh việc từ một mẫu lặp lại cho các ngày (TaoDen, hôm nay], bù tối đa 7 ngày. Mã việc cố định theo mẫu + ngày nên không tạo trùng.
// Danh sách mã máy của một dòng giao: nhận cả dạng cũ (một mã) và dạng mới (nhiều mã, check sheet vài máy)
function vlMaDs(v) {
  var ra = [];
  (Array.isArray(v) ? v : String(v === undefined || v === null ? '' : v).split(',')).forEach(function (m) {
    m = s(m).toUpperCase();
    if (m && ra.indexOf(m) < 0) ra.push(m);
  });
  return ra;
}
// Một dòng giao sinh ra những việc nào: mỗi máy một việc; không chọn máy nào thì theo máy chung của mẫu
function vlGiaoDS(vl, nvs) {
  var ra = [];
  (vl.dsGiao || []).forEach(function (g) {
    var nv = timNV(g && g.uid, nvs);
    if (!nv) return;
    var mas = vlMaDs(g && g.ma);
    if (!mas.length) mas = [s(vl.ma)];
    mas.forEach(function (m) { if (ra.length < VL_VIEC_TOI_DA) ra.push({ nv: nv, ma: m }); });
  });
  return ra;
}
// Việc do mẫu sinh ra mà chưa ai động tới: còn chờ giao hoặc đã giao, chưa bắt đầu, nhật ký chỉ có dòng lặp và giao
function vlChuaDung(x) {
  return (x.trangThai === 'CHO_GIAO' || x.trangThai === 'DA_GIAO') && !x.lucXong &&
    (x.nhatKy || []).every(function (n) { return n.b === 'lap' || n.b === 'giao'; });
}
// Mẫu vừa sửa: cập nhật việc đã sinh nhưng chưa ai làm, kể cả người làm. Trả về 'giao' nếu vừa giao cho người mới.
function vlDongBo(x, vl, lam, phu, ma, bay) {
  var doi = '', dat = function (k, v) { if (x[k] !== v) { x[k] = v; doi = doi || 'sua'; } };
  dat('tieuDe', vl.tieuDe); dat('tieuDeDich', vl.tieuDeDich || '');
  dat('moTa', vl.moTa); dat('moTaDich', vl.moTaDich || '');
  dat('loai', vl.loai); dat('uuTien', vl.uuTien); dat('ma', s(ma)); dat('canKiemTra', !!vl.canKiemTra);
  var idPhu = phu.map(function (n) { return n.id; }).join(',');
  if (lam) {
    if (x.uidLam !== lam.id || (x.uidPhu || []).join(',') !== idPhu) {
      giaoCho(x, lam, phu, { id: '', ten: vl.nguoiTao }, bay, '');
      doi = 'giao';
    }
  } else if (x.uidLam) {
    x.uidLam = ''; x.nguoiLam = ''; x.uidPhu = []; x.nguoiGiao = ''; x.uidGiao = ''; x.lucGiao = ''; x.trangThai = 'CHO_GIAO';
    x.nhatKy.push({ b: 'giao', luc: bay, uid: '', nguoi: vl.nguoiTao, gc: 'Chưa giao · 未派工', op: '' });
    doi = 'sua';
  }
  if (doi) x.capNhat = bay;
  return doi;
}
// Sinh việc từ một mẫu lặp lại cho các ngày (TaoDen, hôm nay], bù tối đa 7 ngày. Mã việc cố định theo mẫu + ngày nên không tạo trùng.
// Mẫu sửa lại trong ngày thì việc của hôm nay đổi theo (nếu chưa ai làm); việc thừa do bớt người thì huỷ.
function taoTuMau(vl, homNay, cvs, nvs) {
  var tu = congNgay(vl.taoDen || congNgay(homNay, -1), 1), min = congNgay(homNay, -6);
  var out = [], sua = [], bao = [], so = soLonNhat(cvs), bay = thoiGianStr();
  if (tu < min) tu = min;
  var theoId = {};
  cvs.forEach(function (x) { theoId[x.id] = x; });
  var lam = timNV(vl.uidLam, nvs);
  // Những người làm cùng: bỏ người đã nghỉ và người trùng với người làm chính
  var phu = [];
  (vl.uidPhu || []).forEach(function (id) {
    var n = timNV(id, nvs);
    if (n && (!lam || n.id !== lam.id) && phu.indexOf(n) < 0) phu.push(n);
  });
  // Mỗi người một việc: mỗi máy của mỗi dòng trong DsGiao sinh ra một việc riêng, ai máy nấy
  var giao = vlGiaoDS(vl, nvs);
  var tien = 'CVL' + vl.id.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  for (var d = tu, g2 = 0; d <= homNay && g2 < 40; d = congNgay(d, 1), g2++) {
    if (!ngayKhop(vl, d)) continue;
    var ngayId = tien + d.replace(/-/g, ''), canCo = {}, soDong = giao.length || 1;
    for (var k = 0; k < soDong; k++) {
      var id = giao.length ? ngayId + ('0' + (k + 1)).slice(-2) : ngayId;
      var nvK = giao.length ? giao[k].nv : lam, phuK = giao.length ? [] : phu, maK = giao.length ? giao[k].ma : vl.ma;
      canCo[id] = 1;
      var cu = theoId[id];
      if (cu) {
        if (vlChuaDung(cu)) {
          var doi = vlDongBo(cu, vl, nvK, phuK, maK, bay);
          if (doi) sua.push(cu);
          if (doi === 'giao' && nvK) bao.push({ nv: nvK, phu: phuK, x: cu });
        }
        continue;
      }
      so++;
      var x = { id: id, so: so, tieuDe: vl.tieuDe, tieuDeDich: vl.tieuDeDich || '', moTa: vl.moTa, moTaDich: vl.moTaDich || '',
        ketQuaDich: '', nguyenNhanDich: '', loai: vl.loai, uuTien: vl.uuTien, ma: maK, han: d, trangThai: 'CHO_GIAO',
        uidLam: '', nguoiLam: '', uidPhu: [], nguoiGiao: '', uidGiao: '', lucGiao: '', nguoiTao: vl.nguoiTao, uidTao: '', lucTao: bay,
        lucBatDau: '', lucXong: '', ketQua: '', linhKien: [], anhTao: [], anhXong: [], canKiemTra: vl.canKiemTra, nguoiKiemTra: '', lucKiemTra: '',
        lapLai: vl.id, opId: '', capNhat: bay, nguyenNhan: '', phutDung: '', nhatKy: [{ b: 'lap', luc: bay, uid: '', nguoi: vl.nguoiTao, gc: '', op: '' }] };
      if (nvK) { giaoCho(x, nvK, phuK, { id: '', ten: vl.nguoiTao }, bay, ''); bao.push({ nv: nvK, phu: phuK, x: x }); }
      cvs.push(x); theoId[id] = x; out.push(x);
    }
    // Mẫu đổi cách giao hoặc bớt người: việc thừa của ngày đó, chưa ai động tới, thì huỷ
    cvs.forEach(function (x) {
      if (x.lapLai !== vl.id || x.han !== d || canCo[x.id] || !vlChuaDung(x)) return;
      x.trangThai = 'HUY'; x.capNhat = bay;
      x.nhatKy.push({ b: 'xoa', luc: bay, uid: '', nguoi: vl.nguoiTao, gc: 'Mẫu lặp lại đã đổi · 重复模板已更改', op: '' });
      sua.push(x);
    });
  }
  if (out.length || sua.length) capNhatTieuDe('CongViec');
  if (out.length) themNhieu('CongViec', out.map(cvThanhDong));
  sua.forEach(function (x) { suaDong('CongViec', x._r, cvThanhDong(x)); });
  // Báo tin giao việc như khi Quản lý giao tay: mỗi người một tin, gộp các việc của người đó
  var nhom = {}, thuTu = [];
  bao.forEach(function (b) {
    if (!nhom[b.nv.id]) { nhom[b.nv.id] = { loai: 'giao', ds: [], lam: b.nv, phu: b.phu, boi: 'Việc lặp lại · 重复工作' }; thuTu.push(b.nv.id); }
    nhom[b.nv.id].ds.push(b.x);
  });
  thuTu.forEach(function (k) { TIN_CHO.push(nhom[k]); });
  vl.taoDen = homNay;
  suaDong('ViecLap', vl._r, vlThanhDong(vl));
  return out.concat(sua);
}

function taoViecLap(coLock) {
  var homNay = homNayStr();
  if (!docViecLap().some(function (v) { return v.hoatDong && v.taoDen < homNay; })) return [];
  var lock = null;
  if (!coLock) { lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return []; }
  try {
    var cvs = docCongViec(), nvs = dsNguoiDung(), out = [];
    capNhatTieuDe('ViecLap');
    docViecLap().forEach(function (v) { if (v.hoatDong && v.taoDen < homNay) out = out.concat(taoTuMau(v, homNay, cvs, nvs)); });
    return out;
  } finally { if (lock) lock.releaseLock(); }
}
function luuViecLap(u, p) {
  var ds = docViecLap(), id = s(p.id), x = id ? ds.filter(function (r) { return r.id === id; })[0] : null;
  var nvs = dsNguoiDung(), f = cvTruong(p, nvs), homNay = homNayStr(), bay = thoiGianStr();
  var kieu = ['ngay', 'tuan', 'thang'].indexOf(p.kieu) >= 0 ? p.kieu : 'tuan', ngay = '';
  if (kieu !== 'ngay') {
    var max = kieu === 'tuan' ? 6 : 31, min = kieu === 'tuan' ? 0 : 1, so = [];
    String(p.ngay === undefined ? '' : p.ngay).split(/[,;\s]+/).forEach(function (v) {
      if (v === '') return;
      var n = Math.round(Number(v)); if (n >= min && n <= max && so.indexOf(n) < 0) so.push(n);
    });
    if (!so.length) throw loi('CAN_NGAY_LAP', 'Chọn ngày lặp lại · 请选择重复日期');
    ngay = so.sort(function (a, b) { return a - b; }).join(',');
  }
  capNhatTieuDe('ViecLap');
  var td = x ? dichKhiSua(f.tieuDe, x.tieuDe, x.tieuDeDich, p.tieuDeDich) : songNgu(f.tieuDe);
  var mt = x ? dichKhiSua(f.moTa, x.moTa, x.moTaDich, p.moTaDich) : songNgu(f.moTa);
  // Mỗi người một việc: mỗi dòng một người, kèm những thiết bị người đó phụ trách (để trống thì theo thiết bị chung của mẫu)
  var dsGiao = [], viTriGiao = {}, chs = null;
  (Array.isArray(p.dsGiao) ? p.dsGiao : []).forEach(function (g) {
    var nv = timNV(s(g && g.uid), nvs);
    if (!nv) return;
    var at = viTriGiao[nv.id];
    if (at === undefined) {
      if (dsGiao.length >= VL_GIAO_TOI_DA) return;
      at = viTriGiao[nv.id] = dsGiao.length;
      dsGiao.push({ uid: nv.id, ma: [] });
    }
    vlMaDs(g && g.ma).forEach(function (ma) {
      if (dsGiao[at].ma.length >= VL_MAY_TOI_DA || dsGiao[at].ma.indexOf(ma) >= 0) return;
      if (!chs) chs = dsChuyen();
      if (!timMay(ma) && !chs.some(function (c) { return c.ma === ma; })) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
      dsGiao[at].ma.push(ma);
    });
  });
  var tongGiao = 0;
  dsGiao.forEach(function (g) { tongGiao += g.ma.length || 1; });
  if (tongGiao > VL_VIEC_TOI_DA) throw loi('QUA_NHIEU_VIEC', 'Tối đa ' + VL_VIEC_TOI_DA + ' việc mỗi ngày · 每天最多 ' + VL_VIEC_TOI_DA + ' 项');
  var o = { tieuDe: td[0], tieuDeDich: td[1], moTa: mt[0], moTaDich: mt[1], loai: f.loai, uuTien: f.uuTien, ma: f.ma, kieu: kieu, ngay: ngay,
    uidLam: dsGiao.length ? '' : (f.lam ? f.lam.id : ''),
    uidPhu: !dsGiao.length && f.lam ? f.phu.map(function (n) { return n.id; }) : [],
    dsGiao: dsGiao, canKiemTra: f.canKiemTra, hoatDong: p.hoatDong !== false, capNhat: bay };
  if (!x) {
    x = Object.assign({ id: idMoi('VL', dsIdCo(ds)), taoDen: congNgay(homNay, -1), nguoiTao: u.ten }, o);
    themDong('ViecLap', vlThanhDong(x));
    x = docViecLap().filter(function (r) { return r.id === x.id; })[0];
  } else {
    var batLai = !x.hoatDong && o.hoatDong;
    Object.keys(o).forEach(function (k) { x[k] = o[k]; });
    if (batLai) x.taoDen = congNgay(homNay, -1);      // bật lại: không sinh bù những ngày đã tắt
    suaDong('ViecLap', x._r, vlThanhDong(x));
  }
  // Mẫu vừa sửa: việc đã sinh hôm nay phải đổi theo mẫu (người làm, máy, tiêu đề) nên cho sinh lại hôm nay.
  // Mẫu lâu ngày chưa chạy thì giữ nguyên TaoDen để vẫn sinh bù những ngày đã qua.
  if (x.hoatDong && x.taoDen >= homNay) x.taoDen = congNgay(homNay, -1);
  var moi = x.hoatDong && x.taoDen < homNay ? taoTuMau(x, homNay, docCongViec(), nvs) : [];
  return { viecLap: sachCV(x), dsCongViec: moi.map(sachCV) };
}

// ===================== Kiểm định thiết bị · 设备检定 =====================
// Sổ riêng cho thiết bị phải kiểm định kỹ thuật an toàn định kỳ, trong đó có nhóm có yêu cầu
// NGHIÊM NGẶT về an toàn, vệ sinh lao động (xe nâng, nồi hơi, bình chịu áp lực, palăng, thang máy…).
// Thiết bị nào đã có trong danh mục máy thì nối bằng cột Ma; thiết bị không có trong danh mục vẫn ghi được.
// Chỉ Quản lý, Quản trị (quyền may) xem và sửa.
// SoTem: số tem kiểm định dán trên thiết bị — thợ đọc trên tem là ra ngay hồ sơ.
// ThuocTB: thiết bị mẹ (vd áp kế và van an toàn gắn trên bình chứa khí nén nào).
var KD_KHOA = ['id', 'ten', 'tenZh', 'loai', 'ma', 'soHieu', 'nhaSX', 'namSX', 'thongSo', 'viTri', 'nghiemNgat',
  'donViKD', 'soGiayKD', 'ngayKD', 'ngayHetHan', 'chuKy', 'ketQua', 'ngayKhaiBao', 'ghiChu', 'ghiChuDich',
  'hoatDong', 'lichSu', 'nguoiTao', 'uidTao', 'lucTao', 'capNhat', 'soTem', 'thuocTB'];
var KD_KQ = ['DAT', 'KHONG_DAT', 'CHUA'];
var KD_LICH_SU_TOI_DA = 30;
// Nhóm thiết bị theo danh mục có yêu cầu nghiêm ngặt về an toàn, vệ sinh lao động của Bộ LĐ-TB&XH.
// nn = 1: mặc định thuộc nhóm nghiêm ngặt. ck: chu kỳ kiểm định thường gặp (tháng) — sửa lại được cho từng thiết bị.
var KD_LOAI = [
  { k: 'NOI_HOI', vi: 'Nồi hơi, nồi đun nước nóng', zh: '锅炉、热水锅炉', nn: 1, ck: 24 },
  { k: 'BINH_AL', vi: 'Bình chịu áp lực', zh: '压力容器', nn: 1, ck: 36 },
  { k: 'DUONG_ONG', vi: 'Hệ thống đường ống hơi, nước nóng', zh: '蒸汽、热水管道系统', nn: 1, ck: 36 },
  { k: 'HE_LANH', vi: 'Hệ thống lạnh', zh: '制冷系统', nn: 1, ck: 36 },
  { k: 'CHAI_KHI', vi: 'Chai, bình chứa khí', zh: '气瓶、储气罐', nn: 1, ck: 36 },
  { k: 'CAN_TRUC', vi: 'Cần trục, cầu trục, cổng trục', zh: '起重机、桥式起重机', nn: 1, ck: 36 },
  { k: 'PA_LANG', vi: 'Palăng, tời nâng tải', zh: '葫芦、提升卷扬机', nn: 1, ck: 36 },
  { k: 'XE_NANG', vi: 'Xe nâng hàng, xe nâng người', zh: '叉车、高空作业车', nn: 1, ck: 24 },
  { k: 'SAN_NANG', vi: 'Sàn nâng, bàn nâng', zh: '升降平台', nn: 1, ck: 24 },
  { k: 'THANG_MAY', vi: 'Thang máy', zh: '电梯', nn: 1, ck: 36 },
  { k: 'THANG_CUON', vi: 'Thang cuốn, băng tải chở người', zh: '自动扶梯、自动人行道', nn: 1, ck: 36 },
  { k: 'MAY_HAN', vi: 'Thiết bị hàn hơi', zh: '气焊设备', nn: 1, ck: 36 },
  { k: 'NEN_KHI', vi: 'Máy nén khí', zh: '空压机', nn: 0, ck: 36 },
  { k: 'DIEN', vi: 'Thiết bị điện, hệ thống chống sét', zh: '电气设备、防雷系统', nn: 0, ck: 12 },
  { k: 'PCCC', vi: 'Thiết bị phòng cháy chữa cháy', zh: '消防设备', nn: 0, ck: 12 },
  { k: 'DO_LUONG', vi: 'Thiết bị đo lường phải hiệu chuẩn', zh: '需校准的计量设备', nn: 0, ck: 12 },
  { k: 'VAN_AT', vi: 'Van an toàn', zh: '安全阀', nn: 1, ck: 12 },
  { k: 'AP_KE', vi: 'Áp kế', zh: '压力表', nn: 0, ck: 12 },
  { k: 'DC_DIEN', vi: 'Dụng cụ an toàn điện', zh: '电气安全用具', nn: 0, ck: 6 },
  { k: 'KHAC', vi: 'Khác', zh: '其他', nn: 0, ck: 12 }
];
function kdLoaiOf(k) {
  k = s(k).toUpperCase();
  for (var i = 0; i < KD_LOAI.length; i++) if (KD_LOAI[i].k === k) return KD_LOAI[i];
  return null;
}
function kdThanhDong(x) { return obThanhDong(KD_KHOA, x); }
function docKiemDinh() { return docTho('KiemDinh').map(function (r, i) { return obTuDong(KD_KHOA, r, i); }).filter(function (x) { return x.id; }); }
function sachKD(x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_r') o[k] = x[k]; }); return o; }
// Hạn kiểm định kế tiếp = ngày kiểm định + chu kỳ (tháng), lùi một ngày cho đúng "đến hết ngày…"
function kdHetHan(ngay, thang) {
  if (!hopLeNgay(ngay) || !(thang > 0)) return '';
  var y = +ngay.slice(0, 4), m = +ngay.slice(5, 7), d = +ngay.slice(8, 10);
  var tong = (y * 12 + (m - 1)) + Math.round(thang), y2 = Math.floor(tong / 12), m2 = tong % 12 + 1;
  var cuoi = cuoiThang(y2, m2);
  var ngay2 = y2 + '-' + ('0' + m2).slice(-2) + '-' + ('0' + Math.min(d, cuoi)).slice(-2);
  return congNgay(ngay2, -1);
}
function kdTruong(p) {
  var ten = catChu(p.ten, 120);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên thiết bị · 请输入设备名称');
  var lo = kdLoaiOf(p.loai);
  if (!lo) throw loi('KD_LOAI_SAI', 'Loại thiết bị không hợp lệ · 设备类别无效');
  var ma = s(p.ma).toUpperCase();
  if (ma && !timMay(ma) && !dsChuyen().some(function (c) { return c.ma === ma; })) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  var ck = Math.round(Number(p.chuKy));
  if (!(ck >= 1 && ck <= 120)) ck = lo.ck;
  var nam = s(p.namSX) === '' ? '' : Math.round(Number(p.namSX));
  if (nam !== '' && !(nam >= 1950 && nam <= 2100)) throw loi('NAM_SX_SAI', 'Năm sản xuất không hợp lệ · 出厂年份无效');
  return { ten: ten, loai: lo.k, ma: ma, soHieu: catChu(p.soHieu, 80), nhaSX: catChu(p.nhaSX, 120), namSX: nam,
    thongSo: catChu(p.thongSo, 200), viTri: catChu(p.viTri, 120), chuKy: ck,
    soTem: catChu(p.soTem, 60), thuocTB: catChu(p.thuocTB, 80),
    nghiemNgat: p.nghiemNgat === undefined || p.nghiemNgat === null ? !!lo.nn : !!p.nghiemNgat };
}
function luuKiemDinh(u, p) {
  var ds = docKiemDinh(), id = s(p.id), x = id ? ds.filter(function (r) { return r.id === id; })[0] : null;
  if (id && !x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var f = kdTruong(p), bay = thoiGianStr();
  capNhatTieuDe('KiemDinh');
  var tenZh = x ? dichKhiSua(f.ten, x.ten, x.tenZh, p.tenZh) : songNgu(f.ten, p.tenZh);
  var gcGoc = catNhieuDong(p.ghiChu, 500).trim();
  var gc = x ? dichKhiSua(gcGoc, x.ghiChu, x.ghiChuDich, p.ghiChuDich) : songNgu(gcGoc, p.ghiChuDich);
  var kb = s(p.ngayKhaiBao) ? ngayStr(p.ngayKhaiBao) : (x ? x.ngayKhaiBao : '');
  if (kb && !hopLeNgay(kb)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  var moi = !x;
  if (moi) x = { id: idMoi('KD', dsIdCo(ds)), ngayKD: '', ngayHetHan: '', ketQua: 'CHUA', soGiayKD: '', donViKD: '',
    lichSu: [], nguoiTao: u.ten, uidTao: u.id, lucTao: bay };
  x.ten = f.ten; x.tenZh = tenZh[1] || ''; x.loai = f.loai; x.ma = f.ma; x.soHieu = f.soHieu;
  x.nhaSX = f.nhaSX; x.namSX = f.namSX; x.thongSo = f.thongSo; x.viTri = f.viTri;
  x.nghiemNgat = f.nghiemNgat; x.ngayKhaiBao = kb;
  x.soTem = f.soTem; x.thuocTB = f.thuocTB;
  x.ghiChu = gc[0]; x.ghiChuDich = gc[1];
  x.hoatDong = p.hoatDong !== false;
  // Đổi chu kỳ thì hạn kế tiếp tính lại theo lần kiểm định gần nhất
  if (x.chuKy !== f.chuKy || !x.ngayHetHan) { x.chuKy = f.chuKy; if (x.ngayKD) x.ngayHetHan = kdHetHan(x.ngayKD, x.chuKy); }
  x.capNhat = bay;
  if (moi) themDong('KiemDinh', kdThanhDong(x)); else suaDong('KiemDinh', x._r, kdThanhDong(x));
  ghiNhatKy(u, moi ? 'THEM_KIEM_DINH' : 'SUA_KIEM_DINH', 'KiemDinh', x.id, '', x.ten, '');
  return { kiemDinh: sachKD(x) };
}
// Ghi một lần kiểm định: cập nhật giấy chứng nhận đang có hiệu lực và đẩy lần cũ vào lịch sử
function ghiKiemDinh(u, p) {
  var ds = docKiemDinh(), x = ds.filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var ngay = ngayStr(p.ngayKD);
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  if (ngay > homNayStr()) throw loi('NGAY_TUONG_LAI', 'Chưa ghi trước cho ngày chưa tới · 不能提前登记未来日期');
  var kq = KD_KQ.indexOf(s(p.ketQua)) >= 0 ? s(p.ketQua) : 'DAT';
  if (kq === 'CHUA') throw loi('KD_KQ_SAI', 'Chọn kết quả kiểm định · 请选择检定结果');
  var ck = Math.round(Number(p.chuKy));
  if (!(ck >= 1 && ck <= 120)) ck = x.chuKy;
  var dv = catChu(p.donViKD, 150), sg = catChu(p.soGiayKD, 80);
  if (!dv) throw loi('KD_THIEU_DV', 'Chưa nhập đơn vị kiểm định · 请填写检定单位');
  var hh = s(p.ngayHetHan) ? ngayStr(p.ngayHetHan) : kdHetHan(ngay, ck);
  if (hh && !hopLeNgay(hh)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  if (hh && hh < ngay) throw loi('NGAY_SAI', 'Hạn kiểm định phải sau ngày kiểm định · 有效期须晚于检定日期');
  var bay = thoiGianStr();
  capNhatTieuDe('KiemDinh');
  var gcD = songNgu(catNhieuDong(p.ghiChu, 300).trim());
  var tem = catChu(p.soTem, 60);
  x.lichSu = (x.lichSu || []).concat([{ ngay: ngay, hetHan: kq === 'DAT' ? hh : '', donVi: dv, soGiay: sg, ketQua: kq,
    tem: tem, nguoi: u.ten, luc: bay, gc: gcD[0], gcDich: gcD[1] }]);
  x.lichSu.sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0; });
  if (x.lichSu.length > KD_LICH_SU_TOI_DA) x.lichSu = x.lichSu.slice(0, KD_LICH_SU_TOI_DA);
  x.ngayKD = ngay; x.donViKD = dv; x.soGiayKD = sg; x.ketQua = kq; x.chuKy = ck;
  if (tem) x.soTem = tem;                          // tem mới dán lên thiết bị sau mỗi lần kiểm định
  x.ngayHetHan = kq === 'DAT' ? hh : '';          // không đạt thì không có hạn, phải kiểm định lại
  x.capNhat = bay;
  suaDong('KiemDinh', x._r, kdThanhDong(x));
  ghiNhatKy(u, 'GHI_KIEM_DINH', 'KiemDinh', x.id, '', x.ten + ' · ' + ngay + ' · ' + kq, '');
  return { kiemDinh: sachKD(x) };
}
function xoaKiemDinh(u, p) {
  var x = docKiemDinh().filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (!x.hoatDong) return { kiemDinh: sachKD(x) };
  capNhatTieuDe('KiemDinh');
  x.hoatDong = false; x.capNhat = thoiGianStr();
  suaDong('KiemDinh', x._r, kdThanhDong(x));
  ghiNhatKy(u, 'XOA_KIEM_DINH', 'KiemDinh', x.id, x.ten, '', catChu(p.lyDo, 200));
  return { kiemDinh: sachKD(x) };
}
// Nhập danh sách thiết bị kiểm định từ file Excel.
// Ghép theo Số hiệu (serial) trong cùng một loại: đã có thì cập nhật, chưa có thì thêm.
// Dòng nào có Ngày kiểm định và Đơn vị kiểm định thì ghi luôn một lần kiểm định.
function nhapKiemDinh(u, p) {
  var rows = Array.isArray(p.ds) ? p.ds.slice(0, 300) : [];
  if (!rows.length) throw loi('KHONG_CO_DONG', 'File không có dòng nào đọc được · 文件中没有可读取的行');
  var ds = docKiemDinh(), bay = thoiGianStr(), homNay = homNayStr();
  capNhatTieuDe('KiemDinh');
  var boQua = 0, kdMoi = 0, idCo = dsIdCo(ds);
  // Một thiết bị có thể xuất hiện nhiều dòng (mỗi đợt kiểm định một dòng), nên gom sửa lại
  // rồi mới ghi một lần. Trước đây ghi ngay từng dòng: thiết bị vừa thêm trong cùng lần nhập
  // chưa có số dòng (_r), dòng sau của nó gọi suaDong với _r rỗng là hỏng cả lần nhập.
  var moiDs = [], suaDs = [], daCham = {};
  rows.forEach(function (r) {
    var ten = catChu(r && r.ten, 120), lo = kdLoaiOf(r && r.loai);
    if (!ten || !lo) { boQua++; return; }
    var soHieu = catChu(r.soHieu, 80);
    // Ghép theo số hiệu; không có số hiệu thì ghép theo tên trong cùng loại
    var x = ds.filter(function (v) {
      return v.loai === lo.k && (soHieu ? v.soHieu === soHieu : v.ten === ten && !v.soHieu);
    })[0];
    var moi = !x;
    if (moi) {
      x = { id: idMoi('KD', idCo), ten: ten, tenZh: '', loai: lo.k, ma: '', soHieu: '', nhaSX: '', namSX: '',
        thongSo: '', viTri: '', soTem: '', thuocTB: '', nghiemNgat: !!lo.nn, donViKD: '', soGiayKD: '', ngayKD: '', ngayHetHan: '',
        chuKy: lo.ck, ketQua: 'CHUA', ngayKhaiBao: '', ghiChu: '', ghiChuDich: '', hoatDong: true,
        lichSu: [], nguoiTao: u.ten, uidTao: u.id, lucTao: bay };
      idCo[x.id] = 1; ds.push(x); moiDs.push(x); daCham[x.id] = 'moi';
    } else if (!daCham[x.id]) { suaDs.push(x); daCham[x.id] = 'sua'; }
    x.ten = ten; x.loai = lo.k;
    if (soHieu) x.soHieu = soHieu;
    if (s(r.nhaSX)) x.nhaSX = catChu(r.nhaSX, 120);
    if (s(r.thongSo)) x.thongSo = catChu(r.thongSo, 200);
    if (s(r.viTri)) x.viTri = catChu(r.viTri, 120);
    if (s(r.soTem)) x.soTem = catChu(r.soTem, 60);
    if (s(r.thuocTB)) x.thuocTB = catChu(r.thuocTB, 80);
    if (s(r.ghiChu)) { var gc = songNgu(catNhieuDong(r.ghiChu, 500).trim()); x.ghiChu = gc[0]; x.ghiChuDich = gc[1]; }
    var nam = Math.round(Number(r.namSX));
    if (nam >= 1950 && nam <= 2100) x.namSX = nam;
    var ck = Math.round(Number(r.chuKy));
    if (ck >= 1 && ck <= 120) x.chuKy = ck;
    if (r.nghiemNgat !== undefined && r.nghiemNgat !== '') x.nghiemNgat = !!r.nghiemNgat;
    var ma = s(r.ma).toUpperCase();
    if (ma && (timMay(ma) || dsChuyen().some(function (c) { return c.ma === ma; }))) x.ma = ma;
    // Một lần kiểm định kèm theo dòng
    var ngay = s(r.ngayKD) ? ngayStr(r.ngayKD) : '';
    var dv = catChu(r.donViKD, 150), sg = catChu(r.soGiayKD, 80);
    if (ngay && hopLeNgay(ngay) && ngay <= homNay && dv) {
      var kq = KD_KQ.indexOf(s(r.ketQua).toUpperCase()) >= 0 ? s(r.ketQua).toUpperCase() : 'DAT';
      if (kq === 'CHUA') kq = 'DAT';
      var trung = (x.lichSu || []).some(function (h) { return h.ngay === ngay && h.soGiay === sg; });
      if (!trung) {
        var hh = kq === 'DAT' ? (s(r.ngayHetHan) ? ngayStr(r.ngayHetHan) : kdHetHan(ngay, x.chuKy)) : '';
        x.lichSu = (x.lichSu || []).concat([{ ngay: ngay, hetHan: hh, donVi: dv, soGiay: sg, ketQua: kq,
          nguoi: u.ten, luc: bay, gc: 'Nhập từ file · 文件导入', gcDich: '' }]);
        x.lichSu.sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0; });
        if (x.lichSu.length > KD_LICH_SU_TOI_DA) x.lichSu = x.lichSu.slice(0, KD_LICH_SU_TOI_DA);
        kdMoi++;
        // Chỉ nhận làm giấy đang hiệu lực nếu mới hơn lần đang ghi
        if (!x.ngayKD || ngay >= x.ngayKD) { x.ngayKD = ngay; x.donViKD = dv; x.soGiayKD = sg; x.ketQua = kq; x.ngayHetHan = hh; }
      }
    }
    x.hoatDong = true; x.capNhat = bay;
  });
  // Ghi một lần cho mỗi thiết bị, dù nó có bao nhiêu dòng trong file
  if (moiDs.length) themNhieu('KiemDinh', moiDs.map(kdThanhDong));
  suaDs.forEach(function (x) { suaDong('KiemDinh', x._r, kdThanhDong(x)); });
  var them = moiDs.length, sua = suaDs.length;
  var ra = moiDs.concat(suaDs).map(sachKD);
  ghiNhatKy(u, 'NHAP_KIEM_DINH', 'KiemDinh', '', '', 'Thêm ' + them + ', sửa ' + sua + ', bỏ qua ' + boQua, '');
  return { dsKiemDinh: ra, nhapKD: { them: them, sua: sua, boQua: boQua, lanKD: kdMoi } };
}

// Thiết bị quá hạn / sắp hết hạn kiểm định — dùng cho trang chủ và tin nhắn nhắc hằng ngày
function kdSapHet(homNay, truoc) {
  var qua = [], sap = [], chua = [];
  docKiemDinh().forEach(function (x) {
    if (!x.hoatDong) return;
    var o = { id: x.id, ten: x.ten, loai: x.loai, ma: x.ma, nghiemNgat: x.nghiemNgat, hetHan: x.ngayHetHan, ketQua: x.ketQua };
    if (!x.ngayHetHan || x.ketQua !== 'DAT') { chua.push(o); return; }
    var d = soNgay(x.ngayHetHan, homNay);
    o.d = d;
    if (d < 0) qua.push(o); else if (d <= truoc) sap.push(o);
  });
  var xep = function (a, b) { return (a.d || 0) - (b.d || 0); };
  qua.sort(xep); sap.sort(xep);
  return { qua: qua, sap: sap, chua: chua };
}

// ----- Ghi chú mã lỗi của nhà máy -----
// Bảng tra lỗi biến tần / servo dựng sẵn nằm trong app. Đây là phần nhà máy tự ghi thêm:
// mã lỗi chưa có trong bảng, hoặc cách xử lý thực tế đã làm ở xưởng. Chỉ Quản lý, Quản trị (quyền may).
var ML_KHOA = ['id', 'hang', 'dong', 'ma', 'tenLoi', 'tenLoiDich', 'cachXuLy', 'cachXuLyDich', 'hoatDong',
  'nguoiTao', 'uidTao', 'lucTao', 'capNhat'];
var ML_HANG = ['BT', 'SV', 'KHAC'];
function mlThanhDong(x) { return obThanhDong(ML_KHOA, x); }
function docMaLoi() { return docTho('MaLoi').map(function (r, i) { return obTuDong(ML_KHOA, r, i); }).filter(function (x) { return x.id; }); }
function sachML(x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_r') o[k] = x[k]; }); return o; }
function luuMaLoi(u, p) {
  var ds = docMaLoi(), id = s(p.id), x = id ? ds.filter(function (r) { return r.id === id; })[0] : null;
  if (id && !x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var ma = catChu(p.ma, 40).toUpperCase();
  if (!ma) throw loi('ML_THIEU_MA', 'Chưa nhập mã lỗi · 请输入故障代码');
  var xl = catNhieuDong(p.cachXuLy, 1000).trim();
  if (!xl) throw loi('CAN_KET_QUA', 'Chưa ghi cách xử lý · 请填写处理方法');
  var bay = thoiGianStr(), moi = !x;
  capNhatTieuDe('MaLoi');
  var ten = catChu(p.tenLoi, 150);
  var tenD = x ? dichKhiSua(ten, x.tenLoi, x.tenLoiDich, p.tenLoiDich) : songNgu(ten, p.tenLoiDich);
  var xlD = x ? dichKhiSua(xl, x.cachXuLy, x.cachXuLyDich, p.cachXuLyDich) : songNgu(xl, p.cachXuLyDich);
  if (moi) x = { id: idMoi('ML', dsIdCo(ds)), nguoiTao: u.ten, uidTao: u.id, lucTao: bay };
  x.hang = ML_HANG.indexOf(s(p.hang)) >= 0 ? s(p.hang) : 'KHAC';
  x.dong = catChu(p.dong, 60); x.ma = ma;
  x.tenLoi = tenD[0]; x.tenLoiDich = tenD[1];
  x.cachXuLy = xlD[0]; x.cachXuLyDich = xlD[1];
  x.hoatDong = p.hoatDong !== false; x.capNhat = bay;
  if (moi) themDong('MaLoi', mlThanhDong(x)); else suaDong('MaLoi', x._r, mlThanhDong(x));
  ghiNhatKy(u, moi ? 'THEM_MA_LOI' : 'SUA_MA_LOI', 'MaLoi', x.id, '', x.ma, '');
  return { maLoi: sachML(x) };
}
function xoaMaLoi(u, p) {
  var x = docMaLoi().filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (!x.hoatDong) return { maLoi: sachML(x) };
  capNhatTieuDe('MaLoi');
  x.hoatDong = false; x.capNhat = thoiGianStr();
  suaDong('MaLoi', x._r, mlThanhDong(x));
  ghiNhatKy(u, 'XOA_MA_LOI', 'MaLoi', x.id, x.ma, '', '');
  return { maLoi: sachML(x) };
}

// ===================== Nghiệm thu sửa chữa ngoài · 外修验收 =====================
// Một dòng giữ cả hai phần của một lần gửi sửa: TRƯỚC khi sửa và SAU khi sửa, chung một số biên bản.
// Số biên bản do máy chủ đánh: BBNT + năm.tháng.ngày / số thứ tự trong ngày.
var NGT_KHOA = ['id', 'soBB', 'ngayNT', 'stt', 'ma', 'tenTB', 'donVi', 'cvId', 'truoc', 'sau', 'ketLuan',
  'nguoiTao', 'uidTao', 'lucTao', 'capNhat', 'xoa', 'dvMay', 'loai'];
// Loai: '' = gửi đi sửa ngoài (biên bản trước / sau); 'TN' = bảo dưỡng, sửa chữa thuê ngoài tại nhà máy (v2.78):
// một phần (lưu ở Sau) có bảng vật tư ghi bên nào cung cấp, hạng mục vệ sinh bên thuê ngoài làm, kiểm tra sau bảo dưỡng
// CHO: quạt / động cơ sửa xong đã về nhưng chưa lắp vào máy được — các mục cần chạy thử để N/A, kiểm tra sau
var NGT_KL = ['DAT', 'CHUA', 'CHO'];
var NGT_CHU_TOI_DA = 2000;         // mỗi ô chữ trong biên bản
// Truoc / Sau là object (không phải mảng) nên obThanhDong dùng chung không ghi được — đọc ghi riêng ở đây.
function ngtThanhDong(x) {
  return NGT_KHOA.map(function (k) {
    if (k === 'truoc' || k === 'sau') return x[k] ? JSON.stringify(x[k]) : '';
    if (k === 'xoa') return x[k] ? 1 : 0;
    var v = x[k];
    if (v === undefined || v === null) return '';
    return typeof v === 'string' ? anToan(v) : v;
  });
}
function ngtTuDong(r, i) {
  var o = { _r: i + 2 };
  NGT_KHOA.forEach(function (k, j) {
    var v = r[j];
    if (k === 'truoc' || k === 'sau') o[k] = s(v) ? docJson(v, null) : null;
    else if (k === 'xoa') o[k] = s(v) !== '' && hd(v);
    else if (k === 'ngayNT') o[k] = ngayStr(v);
    else if (k === 'stt') o[k] = Math.round(Number(v)) || 0;
    else o[k] = s(v);
  });
  return o;
}
function docNghiemThu() { return docTho('NghiemThu').map(ngtTuDong).filter(function (x) { return x.id; }); }
function sachNGT(x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_r') o[k] = x[k]; }); return o; }
// Biên bản nghiệm thu: BBNT…; đề nghị bảo dưỡng nội bộ (v2.80): DNBD…
function ngtSoBB(ngay, stt, loai) {
  return (loai === 'DN' ? 'DNBD' : 'BBNT') + ngay.slice(0, 4) + '.' + ngay.slice(5, 7) + '.' + ngay.slice(8, 10) + '/' + stt;
}
var NGT_LOAI = ['TN', 'DN'];
// Số thứ tự trong ngày: lấy số lớn nhất đã có của ngày đó rồi cộng một, kể cả biên bản đã xoá
function ngtSttMoi(ds, ngay) {
  var m = 0;
  ds.forEach(function (x) { var v = Math.round(Number(x.stt)) || 0; if (x.ngayNT === ngay && v > m) m = v; });
  return m + 1;
}
// Làm sạch một phần biên bản: chỉ giữ đúng những khoá app gửi lên, cắt chữ cho khỏi phình sheet
function ngtSachPhan(v) {
  if (!v || typeof v !== 'object') return null;
  var chung = {}, muc = {}, ky = {};
  var cat = function (t) { return catNhieuDong(t, NGT_CHU_TOI_DA).trim(); };
  Object.keys(v.chung || {}).slice(0, 40).forEach(function (k) { chung[s(k).slice(0, 30)] = cat(v.chung[k]); });
  Object.keys(v.muc || {}).slice(0, 60).forEach(function (k) {
    var o = v.muc[k] || {}, r = {};
    ['so', 'A', 'B', 'C'].forEach(function (f) { if (s(o[f]) !== '') r[f] = catChu(o[f], 30); });
    if (s(o.gc) !== '') r.gc = catChu(o.gc, 300);
    if (o.dg === 'D' || o.dg === 'K' || o.dg === 'NA') r.dg = o.dg;   // NA: chưa kiểm tra được
    muc[s(k).slice(0, 30)] = r;
  });
  Object.keys(v.ky || {}).slice(0, 10).forEach(function (k) { ky[s(k).slice(0, 30)] = catChu(v.ky[k], 120); });
  var vb = cat(v.vanBan), vbD = s(v.vanBanDich);
  var kl = NGT_KL.indexOf(s(v.ketLuan)) >= 0 ? s(v.ketLuan) : '';
  // Biên bản bảo dưỡng thuê ngoài (v2.78): bảng vật tư (ben: A = bên sử dụng / nhà máy, B = đơn vị thuê ngoài cung cấp)
  // và danh sách hạng mục đi kèm biên bản (vệ sinh / kiểm tra) để in đúng những mục đã tích
  var vt = [], dm = [];
  (Array.isArray(v.vatTu) ? v.vatTu : []).slice(0, 40).forEach(function (r) {
    if (!r || typeof r !== 'object') return;
    var ten = catChu(r.ten, 150);
    if (!ten) return;
    var o = { ten: ten, qc: catChu(r.qc, 80), dv: catChu(r.dv, 20), sl: catChu(r.sl, 20), ben: r.ben === 'B' ? 'B' : 'A', gc: catChu(r.gc, 200) };
    var moi = Number(r.moi);
    if (moi > 0 && moi < 100000) o.moi = moi;
    vt.push(o);
  });
  (Array.isArray(v.dsMuc) ? v.dsMuc : []).slice(0, 40).forEach(function (r) {
    if (!Array.isArray(r)) return;
    var k = s(r[0]).slice(0, 30), ten = catChu(r[1], 150);
    if (!k || !ten) return;
    dm.push([k, ten, catChu(r[2], 150), r[3] === 'kt' ? 'kt' : 'vs', catChu(r[4], 150), catChu(r[5], 150), catChu(r[6], 20)]);
  });
  // Tab chưa ai ghi gì thì coi như chưa có phần đó, đừng tạo phần rỗng
  var coGi = vb || kl || vt.length || dm.length ||
    Object.keys(chung).some(function (k) { return chung[k] !== ''; }) ||
    Object.keys(ky).some(function (k) { return ky[k] !== ''; }) ||
    Object.keys(muc).some(function (k) { return Object.keys(muc[k]).length > 0; });
  if (!coGi) return null;
  var ra = { chung: chung, muc: muc, ky: ky, vanBan: vb, vanBanDich: vbD, ketLuan: kl };
  if (vt.length) ra.vatTu = vt;
  if (dm.length) ra.dsMuc = dm;
  return ra;
}
function luuNghiemThu(u, p) {
  var ds = docNghiemThu(), id = s(p.id), x = id ? ds.filter(function (r) { return r.id === id; })[0] : null;
  if (id && !x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (x && x.uidTao !== u.id && !coQuyen(u, 'giaoviec')) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  var ma = s(p.ma).toUpperCase();
  if (ma && !timMay(ma) && !dsChuyen().some(function (c) { return c.ma === ma; })) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  var ten = catChu(p.tenTB, 150);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên thiết bị · 请输入设备名称');
  var ngay = s(p.ngayNT) ? ngayStr(p.ngayNT) : (x ? x.ngayNT : homNayStr());
  if (!hopLeNgay(ngay)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  var bay = thoiGianStr(), moi = !x;
  capNhatTieuDe('NghiemThu');
  if (moi) {
    var stt = ngtSttMoi(ds, ngay), loai0 = NGT_LOAI.indexOf(s(p.loai)) >= 0 ? s(p.loai) : '';
    x = { id: idMoi('NT', dsIdCo(ds)), ngayNT: ngay, stt: stt, soBB: ngtSoBB(ngay, stt, loai0),
      nguoiTao: u.ten, uidTao: u.id, lucTao: bay, xoa: false, truoc: null, sau: null };
  } else if (ngay !== x.ngayNT) {
    // Đổi ngày thì đánh lại số cho đúng ngày mới
    x.ngayNT = ngay; x.stt = ngtSttMoi(ds.filter(function (r) { return r.id !== x.id; }), ngay); x.soBB = ngtSoBB(ngay, x.stt, x.loai);
  }
  x.ma = ma; x.tenTB = ten; x.donVi = catChu(p.donVi, 150); x.cvId = s(p.cvId).toUpperCase();
  if (p.dvMay !== undefined) x.dvMay = catChu(p.dvMay, 80);   // quạt nào trong bản ghi gộp của chuyền
  if (moi || p.loai !== undefined) x.loai = NGT_LOAI.indexOf(s(p.loai)) >= 0 ? s(p.loai) : (x.loai || '');
  // Chỉ ghi đè phần nào app gửi lên, để hai người ghi hai phần không đạp lên nhau
  // Máy nén khí đã đặt lại giờ theo biên bản này (khoá chung "bd:<mã máy nén>"): máy chủ giữ, app gửi thiếu cũng không mất
  var bdCu = {}, sauCu = x.sau;
  if (x.sau && x.sau.chung) Object.keys(x.sau.chung).forEach(function (k) { if (k.indexOf('bd:') === 0) bdCu[k] = x.sau.chung[k]; });
  if (p.truoc !== undefined) x.truoc = ngtSachPhan(p.truoc);
  if (p.sau !== undefined) x.sau = ngtSachPhan(p.sau);
  if (x.sau) Object.keys(bdCu).forEach(function (k) { x.sau.chung[k] = bdCu[k]; });
  if (x.sau && NGT_LOAI.indexOf(x.loai) >= 0) ntDich(x, sauCu);
  x.ketLuan = (x.sau && x.sau.ketLuan) || '';
  // Biên bản bảo dưỡng máy nén khí kết luận Đạt (v2.79): giờ bảo dưỡng của từng máy về 0, tính từ số giờ trên đồng hồ
  // lúc bảo dưỡng. Mỗi máy một lần cho mỗi biên bản. Kiểm hết số giờ trước rồi mới ghi, sai một máy thì không ghi gì.
  var bdMoi = [];
  if (NGT_LOAI.indexOf(x.loai) >= 0 && x.ketLuan === 'DAT' && Array.isArray(p.mnkBD) && p.mnkBD.length) {
    var gcDs = docGioChay(), dsMN = docMayNen();
    p.mnkBD.slice(0, 20).forEach(function (o) {
      var id = s(o && o.mnkID).toUpperCase();
      if (!id || bdCu['bd:' + id] !== undefined || bdMoi.some(function (b) { return b.mnkID === id; })) return;
      var mn = dsMN.filter(function (y) { return y.id === id; })[0];
      if (!mn) throw loi('KHONG_CO_MAY_NEN', 'Không tìm thấy máy nén khí · 找不到空压机');
      try { bdMoi.push({ mnkID: id, gio: mnkKiemGio(gcDs, id, x.ngayNT, o.gio), mocLam: Array.isArray(o.mocLam) ? o.mocLam : [] }); }
      catch (e) { e.message = mn.ten + ': ' + e.message; throw e; }
    });
  }
  x.capNhat = bay;
  var gcMoi = [];
  bdMoi.forEach(function (b) {
    var r = ghiGioChay(u, { mnkID: b.mnkID, ngay: x.ngayNT, gio: b.gio, bd: true, mocLam: b.mocLam, ghiChu: 'Bảo dưỡng theo biên bản ' + x.soBB + ' · 按验收单保养' }, '');
    gcMoi.push(r.ban);
    x.sau.chung['bd:' + b.mnkID] = String(b.gio);
  });
  if (moi) themDong('NghiemThu', ngtThanhDong(x)); else suaDong('NghiemThu', x._r, ngtThanhDong(x));
  ghiNhatKy(u, moi ? 'THEM_NGHIEM_THU' : 'SUA_NGHIEM_THU', 'NghiemThu', x.id, '', x.soBB + ' · ' + x.tenTB, '');
  var ra = { nghiemThu: sachNGT(x) };
  if (gcMoi.length) { ra.gioChay = gcMoi; ra.mayNen = docMayNen().map(sachMNK); }
  return ra;
}
// Chữ tiếng Việt người dùng gõ trong biên bản (bảo dưỡng thuê ngoài / đề nghị bảo dưỡng nội bộ) → tiếng Trung (v2.80).
// Lưu sau.dich = {chữ gốc: bản dịch}; chữ không đổi thì dùng lại bản cũ, không gọi dịch lại. Chữ đã viết sẵn hai thứ tiếng
// ("Lọc dầu · 机油滤芯"), chữ tiếng Trung, mã số thì bỏ qua. Mỗi lần lưu dịch tối đa 60 câu.
var NT_DICH_CHUNG = ['noiDung', 'chucVuA', 'chucVuB', 'diaDiem', 'boPhan', 'chucVuDN', 'lyDo', 'anhHuong', 'nguoiTH'];
function ntDich(x, cu) {
  var sau = x.sau, cuD = (cu && cu.dich) || {}, d = {}, n = 0;
  var them = function (t) {
    t = s(t).trim();
    if (!t || d[t] !== undefined || !canDich(t) || laTiengTrung(t)) return;
    var i = t.indexOf(' · ');
    if (i > 0 && laTiengTrung(t.slice(i + 3)) !== laTiengTrung(t.slice(0, i))) return;
    if (cuD[t] !== undefined) { d[t] = cuD[t]; return; }
    if (n >= 60) return;
    n++;
    var z = dichChu(t);
    if (z) d[t] = z;
  };
  them(x.tenTB);
  NT_DICH_CHUNG.forEach(function (k) { them(sau.chung[k]); });
  (sau.vatTu || []).forEach(function (r) { them(r.ten); them(r.gc); });
  (sau.dsMuc || []).forEach(function (r) { if (!s(r[2])) them(r[1]); if (s(r[4]) && !s(r[5])) them(r[4]); });
  Object.keys(sau.muc || {}).forEach(function (k) { them((sau.muc[k] || {}).gc); });
  them(sau.vanBan);
  sau.dich = d;
}
// ----- Mẫu biên bản bảo dưỡng thuê ngoài (v2.78) -----
// Mỗi mẫu: vật tư cho MỘT máy [tên, mã/quy cách, đơn vị, số lượng, bên cấp A/B], hạng mục vệ sinh [vi, zh],
// kiểm tra sau bảo dưỡng [vi, zh, tiêu chuẩn vi, tiêu chuẩn zh, đơn vị]. Lưu ở Script Properties (ngắn, ≤ 9 KB).
function docNTMau() {
  try { var v = JSON.parse(PropertiesService.getScriptProperties().getProperty('NT_MAU') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function luuNTMau(u, p) {
  var ten = catChu(p.ten, 80);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên mẫu · 请输入模板名称');
  var ds = docNTMau().filter(function (x) { return x.ten !== ten; });
  if (!p.bo) {
    var m = { ten: ten, tenZh: catChu(p.tenZh, 80), vatTu: [], vs: [], kt: [], nguoi: catChu(u.ten, 60), capNhat: thoiGianStr() };
    (Array.isArray(p.vatTu) ? p.vatTu : []).slice(0, 30).forEach(function (r) {
      if (!Array.isArray(r) || !catChu(r[0], 150)) return;
      m.vatTu.push([catChu(r[0], 150), catChu(r[1], 80), catChu(r[2], 20), Math.max(0, Math.round((Number(r[3]) || 0) * 1000) / 1000), r[4] === 'B' ? 'B' : 'A']);
    });
    (Array.isArray(p.vs) ? p.vs : []).slice(0, 30).forEach(function (r) { if (Array.isArray(r) && catChu(r[0], 150)) m.vs.push([catChu(r[0], 150), catChu(r[1], 150)]); });
    (Array.isArray(p.kt) ? p.kt : []).slice(0, 30).forEach(function (r) {
      if (Array.isArray(r) && catChu(r[0], 150)) m.kt.push([catChu(r[0], 150), catChu(r[1], 150), catChu(r[2], 150), catChu(r[3], 150), catChu(r[4], 20)]);
    });
    ds.unshift(m);
  }
  ds = ds.slice(0, 20);
  var j = JSON.stringify(ds);
  // Script Properties: mỗi giá trị tối đa 9 KB (tính theo byte UTF-8)
  if (encodeURIComponent(j).replace(/%[0-9A-F]{2}/g, 'x').length > 8800) throw loi('MAU_DAI', 'Mẫu quá dài, bớt mẫu cũ hoặc bớt dòng · 模板过长，请删除旧模板或减少行数');
  PropertiesService.getScriptProperties().setProperty('NT_MAU', j);
  ghiNhatKy(u, p.bo ? 'XOA_MAU_NT' : 'LUU_MAU_NT', 'NghiemThu', ten, '', '', 'Mẫu biên bản bảo dưỡng thuê ngoài · 外包保养验收模板');
  return { ntMau: ds };
}
function xoaNghiemThu(u, p) {
  var x = docNghiemThu().filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (x.uidTao !== u.id && !coQuyen(u, 'giaoviec')) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  if (x.xoa) return { nghiemThu: sachNGT(x) };
  capNhatTieuDe('NghiemThu');
  x.xoa = true; x.capNhat = thoiGianStr();
  suaDong('NghiemThu', x._r, ngtThanhDong(x));
  ghiNhatKy(u, 'XOA_NGHIEM_THU', 'NghiemThu', x.id, x.soBB, '', catChu(p.lyDo, 200));
  return { nghiemThu: sachNGT(x) };
}

// ===================== Phiếu đề nghị mua hàng đã lập · 请购单 (v2.60) =====================
// App soạn phiếu trên máy, bấm Lưu thì phiếu vào danh sách ở đây (dùng chung mọi máy), app xoá bản nháp
// để lập phiếu mới. Mỗi dòng hàng lưu nguyên ảnh chụp lúc lập.
var DM_KHOA = ['id', 'soPhieu', 'ngay', 'stt', 'boPhan', 'ds', 'soMH', 'trangThai', 'ghiChu', 'nguoiTao', 'uidTao', 'lucTao', 'capNhat', 'xoa'];
var DM_TT = ['CHO', 'DA_DAT', 'DA_VE'];
function dmThanhDong(x) {
  return DM_KHOA.map(function (k) {
    if (k === 'ds') return x.ds && x.ds.length ? JSON.stringify(x.ds) : '';
    if (k === 'xoa') return x.xoa ? 1 : 0;
    var v = x[k];
    if (v === undefined || v === null) return '';
    return typeof v === 'string' ? anToan(v) : v;
  });
}
function dmTuDong(r, i) {
  var o = { _r: i + 2 };
  DM_KHOA.forEach(function (k, j) {
    var v = r[j];
    if (k === 'ds') o[k] = docJson(v, []);
    else if (k === 'xoa') o[k] = s(v) !== '' && hd(v);
    else if (k === 'ngay') o[k] = ngayStr(v);
    else if (k === 'stt' || k === 'soMH') o[k] = Math.round(Number(v)) || 0;
    else o[k] = v instanceof Date ? tgStr(v) : s(v);
  });
  return o;
}
function docDatMua() { return docTho('DatMua').map(dmTuDong).filter(function (x) { return x.id; }); }
function sachDM(x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_r') o[k] = x[k]; }); return o; }
function dmHangSach(ds) {
  var out = [];
  (Array.isArray(ds) ? ds : []).slice(0, 200).forEach(function (r) {
    if (!r) return;
    var sl = soHoacRong(r.sl), ten = catChu(r.ten, 150);
    if (!ten || !(sl > 0)) return;
    out.push({ ma: catChu(r.ma, 40), erp: r.erp === true, ten: ten, tenZh: catChu(r.tenZh, 150), qc: catChu(r.qc, 120), dv: catChu(r.dv, 20),
      ton: soHoacRong(r.ton), tonMin: soHoacRong(r.tonMin), sl: sl, may: catChu(r.may, 30).toUpperCase(), mayTen: catNhieuDong(r.mayTen, 300), gc: catChu(r.gc, 150) });
  });
  return out;
}
function luuDatMua(u, p) {
  var ds = docDatMua(), hang = dmHangSach(p.ds);
  if (!hang.length) throw loi('DM_TRONG', 'Phiếu chưa có hàng nào (tên và số lượng > 0) · 请购单没有物料');
  var ngay = homNayStr(), stt = 0;
  ds.forEach(function (x) { if (x.ngay === ngay && x.stt > stt) stt = x.stt; });
  stt++;
  var bay = thoiGianStr();
  var x = { id: idMoi('DM', dsIdCo(ds)), soPhieu: 'DNMH' + ngay.slice(0, 4) + '.' + ngay.slice(5, 7) + '.' + ngay.slice(8, 10) + '/' + stt,
    ngay: ngay, stt: stt, boPhan: catChu(p.boPhan, 60), ds: hang, soMH: hang.length, trangThai: 'CHO', ghiChu: catChu(p.ghiChu, 200),
    nguoiTao: u.ten, uidTao: u.id, lucTao: bay, capNhat: bay, xoa: false };
  capNhatTieuDe('DatMua');
  themDong('DatMua', dmThanhDong(x));
  ghiNhatKy(u, 'LAP_PHIEU_MUA', 'DatMua', x.id, '', x.soPhieu + ' · ' + hang.length + ' mặt hàng', '');
  return { datMua: sachDM(x) };
}
// Đổi trạng thái (chờ đặt → đã đặt → đã về), ghi chú, hoặc xoá phiếu
function suaDatMua(u, p) {
  var x = docDatMua().filter(function (r) { return r.id === s(p.id); })[0];
  if (!x || x.xoa) throw loi('KHONG_CO', 'Không tìm thấy phiếu · 找不到请购单');
  var cu = x.trangThai;
  if (p.xoa === true) x.xoa = true;
  if (p.trangThai !== undefined) {
    if (DM_TT.indexOf(s(p.trangThai)) < 0) throw loi('SAI_TRANG_THAI', s(p.trangThai));
    x.trangThai = s(p.trangThai);
  }
  if (p.ghiChu !== undefined) x.ghiChu = catChu(p.ghiChu, 200);
  // Đánh dấu tay một dòng đã về / chưa về (hàng chưa có mã, hoặc sửa lại khi tồn tăng không phải do hàng đặt về)
  if (p.dong !== undefined && p.dong !== null) {
    var i = Math.round(Number(p.dong.i)), r = (x.ds || [])[i];
    if (!(i >= 0) || !r) throw loi('KHONG_CO', 'Không tìm thấy dòng hàng · 找不到该物料行');
    if (p.dong.ve === true) {
      r.ve = 1; r.tay = 1; r.ngayVe = homNayStr();
      if (!(Number(r.slVe) >= Number(r.sl))) r.slVe = Number(r.sl) || 0;
    } else {
      delete r.ve; delete r.tay; delete r.slVe; delete r.ngayVe; delete r.maVe;
    }
    var du = x.ds.every(function (y) { return y.ve === 1; });
    if (du) x.trangThai = 'DA_VE';
    else if (x.trangThai === 'DA_VE') x.trangThai = 'DA_DAT';
  }
  // Cả phiếu đánh "Hàng đã về": các dòng cũng về đủ. Đổi phiếu đã về sang trạng thái khác: bỏ dấu đã về của các dòng
  if (p.trangThai !== undefined && p.dong === undefined) {
    if (x.trangThai === 'DA_VE') (x.ds || []).forEach(function (r) { if (r.ve !== 1) { r.ve = 1; r.tay = 1; r.ngayVe = r.ngayVe || homNayStr(); } });
    else if (cu === 'DA_VE') (x.ds || []).forEach(function (r) { delete r.ve; delete r.tay; delete r.slVe; delete r.ngayVe; delete r.maVe; });
  }
  x.capNhat = thoiGianStr();
  capNhatTieuDe('DatMua');
  suaDong('DatMua', x._r, dmThanhDong(x));
  ghiNhatKy(u, x.xoa ? 'XOA_PHIEU_MUA' : 'SUA_PHIEU_MUA', 'DatMua', x.id, { trangThai: cu }, { trangThai: x.trangThai }, x.soPhieu);
  return { datMua: sachDM(x) };
}

// ===================== Sản phẩm (v2.71) =====================
// Mã hiệu sản phẩm + thông số cần biết (keo, ép hoa, hàn biên, định hình, lõi bông…) theo chuyền.
// Bảo mật: chỉ gửi cho tài khoản có quyền xemsp; sửa cần thêm suasp. Ảnh bản vẽ để riêng tư trên Drive.
var SP_KHOA = ['id', 'ma', 'nhom', 'chuyen', 'thongSo', 'ngaySX', 'ghiChu', 'anh', 'nguoiSua', 'capNhat', 'xoa'];
var SP_TS_TOI_DA = 40, SP_ANH_TOI_DA = 3, SP_NHAP_TOI_DA = 1000;
function spThanhDong(x) {
  return SP_KHOA.map(function (k) {
    if (k === 'thongSo') return x.thongSo && x.thongSo.length ? JSON.stringify(x.thongSo) : '';
    if (k === 'anh') return x.anh && x.anh.length ? JSON.stringify(x.anh) : '';
    if (k === 'xoa') return x.xoa ? 1 : 0;
    var v = x[k];
    return v === undefined || v === null ? '' : typeof v === 'string' ? anToan(v) : v;
  });
}
function spTuDong(r, i) {
  var o = { _r: i + 2 };
  SP_KHOA.forEach(function (k, j) {
    var v = r[j];
    if (k === 'thongSo' || k === 'anh') o[k] = docJson(v, []) || [];
    else if (k === 'xoa') o[k] = s(v) !== '' && hd(v);
    else if (k === 'ngaySX') o[k] = ngayStr(v);
    else o[k] = v instanceof Date ? tgStr(v) : s(v);
  });
  return o;
}
function docSanPham() { return docTho('SanPham').map(spTuDong).filter(function (x) { return x.id && x.ma; }); }
function sachSP(x) { var o = {}; SP_KHOA.forEach(function (k) { if (k !== 'xoa' || x.xoa) o[k] = x[k]; }); return o; }
function spMaHopLe(v) { v = catChu(v, 40).replace(/\s+/g, ' ').trim(); return v && !/[<>"]/.test(v) ? v : ''; }
// "VKY06/08, VKY12" → "VKY06,VKY08,VKY12" (VKY06/08 là hai chuyền dùng chung một trang)
function spChuyen(v) {
  var out = [];
  String(Array.isArray(v) ? v.join(',') : v || '').toUpperCase().split(/[,;，、\s]+/).forEach(function (t) {
    if (!t) return;
    var m = /^([A-Z]+)(\d+)((?:\/\d+)+)$/.exec(t);
    var ds = m ? [m[1] + m[2]].concat(m[3].split('/').filter(Boolean).map(function (n) { return m[1] + (n.length < m[2].length ? m[2].slice(0, m[2].length - n.length) + n : n); })) : [t];
    ds.forEach(function (c) { c = catChu(c, 20); if (c && out.indexOf(c) < 0) out.push(c); });
  });
  return out.slice(0, 30).join(',');
}
function spThongSo(ds) {
  var out = [];
  (Array.isArray(ds) ? ds : []).slice(0, SP_TS_TOI_DA).forEach(function (r) {
    if (!Array.isArray(r)) return;
    var k = catChu(r[0], 60), zh = catNhieuDong(r[1], 600), vi = catNhieuDong(r[2], 600);
    if (k && (zh || vi)) out.push([k, zh, vi]);
  });
  return out;
}
// Mỗi ảnh: {id, nho} — nho là ảnh nhỏ (~360px, ~25 KB) để danh sách / thẻ chuyền tải nhanh; bấm xem mới tải ảnh gốc (v2.76)
var SP_ANH_NHO_TOI_DA = 200000;   // ký tự dataURL ảnh nhỏ
function spAnhIdHopLe(v) { v = s(v); return /^[A-Za-z0-9_-]{10,80}$/.test(v) ? v : ''; }
function spAnhNhoLuu(d, ten) {
  d = String(d || '');
  if (d.indexOf('data:image/') !== 0 || d.length > SP_ANH_NHO_TOI_DA) return '';
  var r = luuAnhDrive(d, ten);
  return r ? r.id : '';
}
function spAnh(anh, ma) {
  var out = [], goc = 'SP_' + ma.replace(/[^\w.-]+/g, '_') + '_';
  (Array.isArray(anh) ? anh : []).slice(0, SP_ANH_TOI_DA).forEach(function (a, i) {
    if (!a) return;
    var o = null;
    if (a.data && String(a.data).indexOf('data:') === 0) { var r = luuAnhDrive(a.data, goc + (i + 1) + '.jpg'); if (r) o = { id: r.id }; }
    else if (spAnhIdHopLe(a.id)) o = { id: s(a.id) };
    if (!o) return;
    var nho = spAnhIdHopLe(a.nho) || spAnhNhoLuu(a.nho, goc + (i + 1) + '_nho.jpg');
    if (nho) o.nho = nho;
    out.push(o);
  });
  return out;
}
// Tạo ảnh nhỏ cho ảnh đã lưu từ bản cũ: app tải ảnh gốc, thu nhỏ rồi gửi lên theo lô.
// ds = [{id: ID sản phẩm, nho: [dataURL | '' theo thứ tự ảnh]}]. Chỉ điền chỗ còn thiếu, không đụng ảnh gốc.
function spAnhNhoLo(u, p) {
  var vao = Array.isArray(p.ds) ? p.ds.slice(0, 60) : [];
  if (!vao.length) return { dsSanPham: [] };
  capNhatTieuDe('SanPham');
  var theoId = {}, sua = [];
  docSanPham().forEach(function (x) { if (!x.xoa) theoId[x.id] = x; });
  vao.forEach(function (o) {
    var x = o && theoId[s(o.id)];
    if (!x || !Array.isArray(o.nho)) return;
    var doi = false;
    (x.anh || []).forEach(function (a, i) {
      if (!a || !a.id || a.nho || !o.nho[i]) return;
      var n = spAnhNhoLuu(o.nho[i], 'SP_' + x.ma.replace(/[^\w.-]+/g, '_') + '_' + (i + 1) + '_nho.jpg');
      if (n) { a.nho = n; doi = true; }
    });
    if (doi && sua.indexOf(x) < 0) sua.push(x);
  });
  sua.forEach(function (x) { suaDong('SanPham', x._r, spThanhDong(x)); });
  if (sua.length) ghiNhatKy(u, 'ANH_NHO_SAN_PHAM', 'SanPham', '', '', sua.length + ' sản phẩm', '');
  return { dsSanPham: sua.map(sachSP) };
}
function spGan(x, p, u) {
  if (p.nhom !== undefined) x.nhom = catChu(p.nhom, 60);
  if (p.chuyen !== undefined) x.chuyen = spChuyen(p.chuyen);
  if (p.thongSo !== undefined) x.thongSo = spThongSo(p.thongSo);
  if (p.ngaySX !== undefined) { var n = ngayStr(p.ngaySX); x.ngaySX = n && hopLeNgay(n) ? n : ''; }
  if (p.ghiChu !== undefined) x.ghiChu = catNhieuDong(p.ghiChu, 1000);
  if (p.anh !== undefined) x.anh = spAnh(p.anh, x.ma);
  x.nguoiSua = u.ten; x.capNhat = thoiGianStr();
}
function luuSanPham(u, p) {
  var ma = spMaHopLe(p.ma);
  if (!ma) throw loi('THIEU_MA', 'Chưa nhập mã sản phẩm · 请输入产品型号');
  capNhatTieuDe('SanPham');
  var ds = docSanPham(), x = p.id ? ds.filter(function (y) { return y.id === s(p.id) && !y.xoa; })[0] : null;
  if (p.id && !x) throw loi('KHONG_CO', 'Không tìm thấy sản phẩm · 找不到产品');
  var chMoi = p.chuyen !== undefined ? spChuyen(p.chuyen) : x ? x.chuyen : '';
  var trung = ds.filter(function (y) { return !y.xoa && y.ma.toUpperCase() === ma.toUpperCase() && y.chuyen === chMoi && (!x || y.id !== x.id); })[0];
  if (trung) throw loi('SP_TRUNG', ma + (chMoi ? ' · ' + chMoi : ''));
  var moi = !x;
  if (moi) x = { id: idMoi('SP', dsIdCo(ds)), ma: ma, nhom: '', chuyen: '', thongSo: [], ngaySX: '', ghiChu: '', anh: [], xoa: false };
  var cu = moi ? '' : { ma: x.ma, chuyen: x.chuyen, thongSo: x.thongSo };
  x.ma = ma;
  spGan(x, p, u);
  if (moi) themDong('SanPham', spThanhDong(x)); else suaDong('SanPham', x._r, spThanhDong(x));
  ghiNhatKy(u, moi ? 'THEM_SAN_PHAM' : 'SUA_SAN_PHAM', 'SanPham', x.id, cu, { ma: x.ma, chuyen: x.chuyen, thongSo: x.thongSo.length }, '');
  return { sanPham: sachSP(x) };
}
function xoaSanPham(u, p) {
  capNhatTieuDe('SanPham');
  var x = docSanPham().filter(function (y) { return y.id === s(p.id) && !y.xoa; })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy sản phẩm · 找不到产品');
  x.xoa = true; x.nguoiSua = u.ten; x.capNhat = thoiGianStr();
  suaDong('SanPham', x._r, spThanhDong(x));
  ghiNhatKy(u, 'XOA_SAN_PHAM', 'SanPham', x.id, '', x.ma, '');
  return { sanPham: sachSP(x) };
}
// Nhập cả loạt từ file: ds = [{ma, nhom, chuyen, thongSo, ngaySX, ghiChu}], khớp theo mã + chuyền (không phân biệt hoa thường).
// File không ghi chuyền thì khớp theo mã nếu mã đó chỉ có một bản ghi. Đã có: cập nhật các trường gửi lên
// (thông số thay cả bảng); chưa có: thêm. Ảnh không đụng tới.
function nhapSanPham(u, p) {
  var vao = Array.isArray(p.ds) ? p.ds : [];
  if (!vao.length) throw loi('KHO_TRONG', 'File không có sản phẩm nào · 文件中没有产品');
  if (vao.length > SP_NHAP_TOI_DA) throw loi('KHO_NHIEU', 'Quá nhiều dòng · 行数太多 (> ' + SP_NHAP_TOI_DA + ')');
  capNhatTieuDe('SanPham');
  var ds = docSanPham(), theoMa = {}, them = [], sua = [], tk = { moi: 0, sua: 0, boQua: 0 }, ids = dsIdCo(ds);
  ds.forEach(function (x) { if (!x.xoa) (theoMa[x.ma.toUpperCase()] = theoMa[x.ma.toUpperCase()] || []).push(x); });
  vao.forEach(function (o) {
    var ma = spMaHopLe(o && o.ma);
    if (!ma) { tk.boQua++; return; }
    var ch = s(o.chuyen) ? spChuyen(o.chuyen) : null, cung = theoMa[ma.toUpperCase()] || [];
    var x = ch !== null ? cung.filter(function (y) { return y.chuyen === ch; })[0] : cung.length === 1 ? cung[0] : null;
    if (!x) {
      x = { id: idMoi('SP', ids), ma: ma, nhom: '', chuyen: ch || '', thongSo: [], ngaySX: '', ghiChu: '', anh: [], xoa: false };
      (theoMa[ma.toUpperCase()] = cung).push(x); them.push(x); tk.moi++;
    } else if (sua.indexOf(x) < 0 && them.indexOf(x) < 0) { sua.push(x); tk.sua++; }
    var q = { nhom: o.nhom, chuyen: o.chuyen, thongSo: o.thongSo, ngaySX: o.ngaySX, ghiChu: o.ghiChu };
    Object.keys(q).forEach(function (k) { if (q[k] === undefined || q[k] === null || (k !== 'thongSo' && s(q[k]) === '')) delete q[k]; });
    spGan(x, q, u);
  });
  if (them.length) themNhieu('SanPham', them.map(spThanhDong));
  sua.forEach(function (x) { suaDong('SanPham', x._r, spThanhDong(x)); });
  ghiNhatKy(u, 'NHAP_SAN_PHAM', 'SanPham', '', '', tk.moi + ' mới · ' + tk.sua + ' sửa', catChu(p.file, 120));
  return { tk: tk, dsSanPham: them.concat(sua).map(sachSP) };
}

// ===================== Danh mục máy =====================
function luuMay(u, p) {
  var ten = catChu(p.ten, 120);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên · 请输入名称');
  // Chu kỳ 0 = không theo dõi bảo dưỡng. Máy loại này chỉ nằm trong sổ thiết bị,
  // không vào lịch bảo dưỡng và không bị nhắc quá hạn.
  var chuKy = Math.round(Number(p.chuKy)) || 0;
  if (chuKy && !(chuKy >= 1 && chuKy <= 3650)) throw loi('CHU_KY_SAI', 'Chu kỳ 1–3650 ngày');
  var han = chuKy ? ngayStr(p.hanKeTiep) : '';
  if (chuKy && !hopLeNgay(han)) throw loi('NGAY_SAI', 'Ngày không hợp lệ · 日期无效');
  var ds = dsMay(), m = null;
  if (p.ma) {
    m = ds.filter(function (x) { return x.ma === s(p.ma).toUpperCase(); })[0];
    if (!m) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  }
  var hoatDong = p.hoatDong !== false;
  var trung = ds.filter(function (x) {
    return x.hoatDong && x.ten.toLowerCase() === ten.toLowerCase() && (!m || x.ma !== m.ma);
  })[0];
  if (trung && hoatDong) throw loi('TEN_TRUNG', trung.ma);
  var moi = !m;
  capNhatTieuDe('May');
  if (moi) m = { ma: maMoi(dsMayHet(), catChu(p.nhom, 60), p.chuyen, p.chuMa), hangMuc: [], linhKien: [] };
  m.ten = ten; m.tenPhu = catChu(p.tenPhu, 120); m.nhom = catChu(p.nhom, 60); m.viTri = catChu(p.viTri, 120);
  m.chuKy = chuKy; m.hanKeTiep = han; m.noiDung = catNhieuDong(p.noiDung, 1000); m.hoatDong = hoatDong;
  if (p.phuTrach !== undefined) m.phuTrach = catChu(p.phuTrach, 120);
  if (p.ngayDuaVao !== undefined) { var nd = ngayStr(p.ngayDuaVao); m.ngayDuaVao = hopLeNgay(nd) ? nd : ''; }
  if (p.chuyen !== undefined) {
    var ch = s(p.chuyen).toUpperCase();
    if (ch && !dsChuyen().some(function (c) { return c.ma === ch; })) throw loi('KHONG_CO_CHUYEN', 'Không tìm thấy chuyền · 找不到产线');
    m.chuyen = ch;
  }
  if (p.maHT !== undefined) m.maHT = kiemMaHT(p.maHT, m ? m.ma : '');
  if (p.khoi !== undefined) m.khoi = khoiHopLe(p.khoi);
  if (p.thongSo !== undefined) m.thongSo = thongSoSach(p.thongSo);
  if (p.chiTiet !== undefined) m.chiTiet = chiTietSach(p.chiTiet);
  m.capNhat = thoiGianStr();
  if (moi) themDong('May', mayThanhDong(m)); else suaDong('May', m._r, mayThanhDong(m));
  return { may: sachMay(m), moi: moi };
}
// Nhân viên kỹ thuật đứng tại máy sửa lại vị trí cho đúng — không cần quyền sửa hồ sơ máy.
// Chỉ đổi đúng ô vị trí, mọi thứ khác giữ nguyên.
function luuViTriMay(u, p) {
  var ma = s(p.ma).toUpperCase();
  var m = dsMay().filter(function (x) { return x.ma === ma; })[0];
  if (!m) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  var cu = m.viTri || '';
  m.viTri = catChu(p.viTri, 120);
  if (m.viTri === cu) return { may: sachMay(m) };
  m.capNhat = thoiGianStr();
  capNhatTieuDe('May');
  suaDong('May', m._r, mayThanhDong(m));
  ghiNhatKy(u, 'sua', 'May', m.ma, { viTri: cu }, { viTri: m.viTri }, 'Sửa vị trí · 修改位置');
  return { may: sachMay(m) };
}

// Xoá hẳn thiết bị khỏi danh sách. Chỉ cho xoá máy chưa dính gì tới dữ liệu đã ghi:
// còn lịch sử bảo dưỡng, công việc, chỉ số công tơ hay bản ghi kiểm định thì giữ lại,
// vì xoá đi là mất dấu những bản ghi đó trỏ về đâu — trường hợp ấy dùng "Ngừng theo dõi".
function xoaThietBi(u, p) {
  var ds = Array.isArray(p.ma) ? p.ma : [p.ma];
  ds = ds.map(function (x) { return s(x).toUpperCase(); }).filter(Boolean).slice(0, 100);
  if (!ds.length) throw loi('KHONG_CO', 'Chưa chọn máy nào · 未选择设备');
  var may = dsMayHet(), bay = thoiGianStr();
  var dungLS = {}, dungCV = {}, dungKD = {};
  docLichSu().forEach(function (x) { if (x.trangThai !== 'HUY') dungLS[s(x.ma).toUpperCase()] = 1; });
  docCongViec().forEach(function (x) { if (x.ma) dungCV[s(x.ma).toUpperCase()] = 1; });
  docKiemDinh().forEach(function (x) { if (x.ma) dungKD[s(x.ma).toUpperCase()] = 1; });
  var xong = [], giu = [];
  ds.forEach(function (ma) {
    var m = may.filter(function (x) { return x.ma === ma && !x.xoa; })[0];
    if (!m) { giu.push({ ma: ma, vi: 'Không tìm thấy máy', zh: '找不到设备' }); return; }
    if (dungLS[ma]) { giu.push({ ma: ma, ten: m.ten, vi: 'Còn lịch sử bảo dưỡng — dùng Ngừng theo dõi', zh: '仍有保养记录——请改用停用' }); return; }
    if (dungCV[ma]) { giu.push({ ma: ma, ten: m.ten, vi: 'Còn công việc gắn với máy này — dùng Ngừng theo dõi', zh: '仍有关联工作——请改用停用' }); return; }
    if (dungKD[ma]) { giu.push({ ma: ma, ten: m.ten, vi: 'Còn bản ghi kiểm định — dùng Ngừng theo dõi', zh: '仍有检验记录——请改用停用' }); return; }
    m.xoa = true; m.hoatDong = false; m.capNhat = bay;
    suaDong('May', m._r, mayThanhDong(m));
    ghiNhatKy(u, 'xoa', 'May', m.ma, { ten: m.ten, nhom: m.nhom }, {}, 'Xoá thiết bị · 删除设备');
    xong.push({ ma: m.ma, ten: m.ten });
  });
  if (!xong.length && giu.length === 1) throw loi('XOA_DUOC_KHONG', giu[0].vi + ' · ' + giu[0].zh);
  return { xoa: xong.length, giu: giu, mayXoa: xong.map(function (x) { return x.ma; }), dsMay: mayChoXem(u) };
}

// Nhập thiết bị từ file Excel, mỗi loại một file. Khớp theo Mã máy, không có thì khớp theo
// Mã thiết bị nhà máy (MaHT), vẫn không có thì thêm mới. p.xemTruoc = true thì chỉ đếm, không ghi.
function nhapThietBi(u, p) {
  var dong = Array.isArray(p.rows) ? p.rows : [];
  if (!dong.length) throw loi('KHONG_CO', 'File không có dòng thiết bị nào · 文件中没有设备行');
  if (dong.length > 500) throw loi('QUA_NHIEU', 'Mỗi lần nhập tối đa 500 thiết bị · 每次最多导入500台');
  var ds = dsMay(), bay = thoiGianStr(), chs = dsChuyen();
  // Chuyền sản xuất đã là một bản ghi riêng trong app; nhập lại thành máy sẽ thành hai thứ
  // trùng nhau, và chuyền hiện cả trong danh sách máy của chính nó.
  var laChuyen = {};
  chs.forEach(function (c) {
    laChuyen[s(c.ma).toUpperCase()] = c;
    if (c.maHT) laChuyen[s(c.maHT).toUpperCase()] = c;
    [c.ten, c.tenZh].forEach(function (t) { if (s(t)) laChuyen['T:' + chuanTen(t)] = c; });
  });
  var theoMa = {}, theoHT = {};
  ds.forEach(function (x) {
    theoMa[x.ma] = x;
    if (x.maHT) theoHT[x.maHT.toUpperCase()] = x;
  });
  // Đánh mã mới dựa trên cả máy đã xoá, để không cấp lại mã của dòng cũ còn nằm trong sheet
  var them = [], sua = [], loi1 = [], canhBao = [], maCap = dsMayHet();
  // Mã đã cấp cho dòng trước trong cùng file (v2.101.0): trước đây hai dòng cùng một mã hiển thị
  // (vd hai dây cùng ghi VKY-XL-023) đều lọt qua vì kiểm trùng chỉ nhìn các máy đã có trong sheet
  var htLo = {};
  for (var i = 0; i < dong.length; i++) {
    var r = dong[i] || {}, stt = i + 1;
    var ten = catChu(r.ten, 120);
    if (!ten) { loi1.push({ dong: stt, vi: 'Thiếu tên thiết bị', zh: '缺少设备名称' }); continue; }
    var cu = (r.ma && theoMa[s(r.ma).toUpperCase()]) || (r.maHT && theoHT[s(r.maHT).toUpperCase()]) || null;
    if (!cu) {
      var ch0 = laChuyen[s(r.maHT).toUpperCase()] || laChuyen['T:' + chuanTen(ten)];
      if (ch0) {
        loi1.push({ dong: stt, vi: 'Đây là chuyền ' + ch0.ma + ', đã có sẵn trong app — không nhập thành máy',
          zh: '这是产线 ' + ch0.ma + '，应用中已有，不作为设备导入' });
        continue;
      }
    }
    var ch = s(r.chuyen).toUpperCase();
    if (ch && !chs.some(function (c) { return c.ma === ch; })) {
      loi1.push({ dong: stt, vi: 'Không có chuyền ' + ch, zh: '找不到产线 ' + ch });
      continue;
    }
    var ck = Math.round(Number(r.chuKy)) || 0;
    if (ck && !(ck >= 1 && ck <= 3650)) { loi1.push({ dong: stt, vi: 'Chu kỳ phải từ 1 đến 3650 ngày', zh: '周期须为1–3650天' }); continue; }
    var m = cu;
    if (!m) {
      m = { ma: maMoi(maCap, catChu(r.nhom, 60), ch, r.chuMa, (r.chiTiet || []).length > 0), hangMuc: [], linhKien: [], noiDung: '', phuTrach: '', ngayDuaVao: '',
        chuKy: 0, hanKeTiep: '', hoatDong: true, _moi: true };
      maCap.push(m);
    }
    m.ten = ten;
    m.tenPhu = catChu(r.tenPhu, 120);
    m.nhom = catChu(r.nhom, 60);
    m.viTri = catChu(r.viTri, 120);
    m.chuyen = ch;
    m.khoi = khoiHopLe(r.khoi);
    m.thongSo = thongSoSach(r.thongSo);
    m.chiTiet = chiTietSach(r.chiTiet);
    // Có chu kỳ thì đặt lại; để trống thì máy cũ giữ nguyên chu kỳ đang chạy,
    // còn máy mới coi như thiết bị chỉ ghi sổ (cáp điện, bình chứa khí) — không nhắc bảo dưỡng.
    if (ck) {
      m.chuKy = ck;
      if (!m.hanKeTiep || !hopLeNgay(m.hanKeTiep)) m.hanKeTiep = congNgay(homNayStr(), ck);
    }
    // Ô chu kỳ ghi đúng số 0 (app gửi tatBD) = tắt theo dõi bảo dưỡng: chỉ ghi sổ (quạt gió, cáp điện…)
    else if (r.tatBD === true) { m.chuKy = 0; m.hanKeTiep = ''; }
    if (r.maHT !== undefined && s(r.maHT)) {
      var kHT = s(r.maHT).toUpperCase(), cuHT = m.maHT || '';
      try {
        if (htLo[kHT] && htLo[kHT] !== m.ma) throw loi('MA_HT_TRUNG', htLo[kHT]);
        m.maHT = kiemMaHT(r.maHT, m.ma);
      } catch (e) {
        m.maHT = m._moi ? '' : cuHT;
        canhBao.push({ dong: stt, vi: 'Mã ' + s(r.maHT) + ' trùng với máy khác — ' + (m._moi ? 'cấp mã mới' : 'giữ mã cũ'),
          zh: '编号 ' + s(r.maHT) + ' 与其他设备重复——' + (m._moi ? '分配新编号' : '保留原编号') });
      }
    }
    if (m.maHT) htLo[s(m.maHT).toUpperCase()] = m.ma;
    // Mã riêng của từng quạt gõ trong file: trùng mã của máy / quạt khác (hoặc lặp trong cùng bản ghi) thì bỏ,
    // để ganMaDVThieu cấp số kế tiếp thay vì để hai quạt cùng một mã
    if ((m.chiTiet || []).length) {
      var maKhac = {};
      maCap.forEach(function (x) {
        if (x === m || x.ma === m.ma) return;      // maCap giữ bản sao cũ của chính máy đang cập nhật
        maKhac[s(x.ma).toUpperCase()] = 1; if (x.maHT) maKhac[s(x.maHT).toUpperCase()] = 1;
        (x.chiTiet || []).forEach(function (ct) { var v = maDV(ct); if (v) maKhac[v] = 1; });
      });
      Object.keys(htLo).forEach(function (k) { if (htLo[k] !== m.ma) maKhac[k] = 1; });
      m.chiTiet = m.chiTiet.map(function (ct) {
        var v = maDV(ct);
        if (!v || !maKhac[v]) { if (v) maKhac[v] = 1; return ct; }
        canhBao.push({ dong: stt, vi: 'Mã ' + v + ' (' + (tenDV(ct) || '?') + ') trùng — cấp mã mới', zh: '编号 ' + v + ' 重复——分配新编号' });
        return { cot: (ct.cot || []).filter(function (kv) { return s(kv[0]) !== KHOA_MA_DV; }) };
      });
    }
    ganMaDVThieu(m, maCap);       // quạt mới thêm vào bản ghi gộp đã đánh mã thì tự lấy số kế tiếp
    m.capNhat = bay;
    (m._moi ? them : sua).push(m);
  }
  if (p.xemTruoc) {
    return { xemTruoc: true, them: them.length, capNhat: sua.length, loi: loi1, canhBao: canhBao,
      mau: them.concat(sua).slice(0, 8).map(function (m) { return { ma: m.ma, ten: m.ten, nhom: m.nhom, moi: !!m._moi }; }) };
  }
  if (!them.length && !sua.length) throw loi('KHONG_CO', 'Không có dòng nào nhập được · 没有可导入的行');
  capNhatTieuDe('May');
  if (them.length) themNhieu("May", them.map(mayThanhDong));
  sua.forEach(function (m) { suaDong('May', m._r, mayThanhDong(m)); });
  ghiNhatKy(u, 'nhap', 'May', '', {}, { them: them.length, capNhat: sua.length }, 'Nhập thiết bị từ file · 从文件导入设备');
  return { them: them.length, capNhat: sua.length, loi: loi1, canhBao: canhBao, dsMay: mayChoXem(u) };
}

// ===================== Mục kiểm tra, linh kiện của máy =====================
// HangMuc: [{id, ten, kieu: 'OK' (Đạt/Lỗi) | 'SO' (số đo), dv, min, max}]
// LinhKien: [{id, ten, quyCach, dv, sl (số lượng lắp trên máy), ghiChu, anh (id file Drive), maKho (mã ERP),
//             viTriMay (vị trí lắp trên máy), mucDo (thap | tb | cao: mức độ quan trọng)}]
// LichSu.ChiTiet: {kt: [{id, ten, kq: DAT|LOI, gc}], so: [{id, ten, v, dv, min, max, vuot}], lk: [{id, ten, quyCach, dv, sl, loai: THAY|BOSUNG}], anh: [{loai: TRUOC|SAU, id, ten}]}
// ===================== ẢNH ĐÍNH KÈM · 附件照片 =====================
// Ảnh lưu trên Google Drive (folder LichBaoDuong_Anh trong Drive của chủ sheet), để riêng tư.
// Trong sheet chỉ lưu id file. Nếu Drive lỗi: fallback lưu base64 đã nén (cờ b64=1).
var ANH_FOLDER_KEY = 'ANH_FOLDER_ID';
var ANH_TOI_DA_CT = 8;
function anhFolder() {
  var ps = PropertiesService.getScriptProperties();
  var id = ps.getProperty(ANH_FOLDER_KEY);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* id cũ hết hiệu lực → tạo lại */ } }
  var f = DriveApp.createFolder('LichBaoDuong_Anh');
  ps.setProperty(ANH_FOLDER_KEY, f.getId());
  return f;
}
// dataUrl = 'data:image/jpeg;base64,....' ; trả về {id, ten} hoặc null nếu lỗi
function luuAnhDrive(dataUrl, ten) {
  try {
    var p = String(dataUrl || '').split(',');
    if (p.length < 2) return null;
    var bytes = Utilities.base64Decode(p[1]);
    if (!bytes || bytes.length < 100) return null;
    var blob = Utilities.newBlob(bytes, 'image/jpeg', ten);
    // Ảnh để RIÊNG TƯ (không chia sẻ link). App xem ảnh qua máy chủ (hành động 'photo'), cần đăng nhập.
    var file = anhFolder().createFile(blob);
    return { id: file.getId(), ten: ten };
  } catch (e) {
    return null;
  }
}
// Ảnh nền trang chủ trên máy tính (v2.90): Quản trị tải ảnh nhà máy lên ngay trong app. Ảnh lưu RIÊNG TƯ trong folder ảnh
// của chủ sheet (không công khai, không nằm trên GitHub); app đọc qua hành động 'photo' như ảnh đính kèm, cần đăng nhập.
var BANNER_KEY = 'BANNER_ID';
function luuBanner(u, p) {
  var ps = PropertiesService.getScriptProperties(), cu = s(ps.getProperty(BANNER_KEY)), moi = '';
  if (!p.xoa) {
    var r = luuAnhDrive(p.data, 'anh_nen_trang_chu.jpg');
    if (!r) throw loi('ANH_LOI', 'Không lưu được ảnh · 无法保存图片');
    moi = r.id;
    ps.setProperty(BANNER_KEY, moi);
  } else ps.deleteProperty(BANNER_KEY);
  if (cu && cu !== moi) { try { DriveApp.getFileById(cu).setTrashed(true); } catch (e) { /* đã xoá tay */ } }
  ghiNhatKy(u, 'SUA_CAI_DAT', 'CaiDat', 'banner', cu, moi, '');
  return { banner: moi };
}
// Chuẩn hoá mảng ảnh: [{loai, data|id, ten}] → [{loai, id, ten}] (hoặc fallback data cắt nhỏ)
function sachAnh(anh, tenGoc) {
  var out = [];
  (Array.isArray(anh) ? anh : []).slice(0, ANH_TOI_DA_CT).forEach(function (a, i) {
    if (!a) return;
    var loai = a.loai === 'SAU' ? 'SAU' : 'TRUOC';
    var ten = (tenGoc || 'anh') + '_' + (i + 1) + '_' + loai + '.jpg';
    if (a.data && String(a.data).indexOf('data:') === 0) {
      var r = luuAnhDrive(a.data, ten);
      if (r) out.push({ loai: loai, id: r.id, ten: ten });
      else {
        var d = String(a.data); if (d.length > 18000) d = d.slice(0, 18000);
        out.push({ loai: loai, data: d, ten: ten, b64: 1 });
      }
    } else if (a.id) {
      out.push({ loai: loai, id: String(a.id).slice(0, 80), ten: ten });
    }
  });
  return out;
}
var TOI_DA_DS = 60;
// Linh kiện được nhiều hơn hạng mục: thân một dây chuyền có thể tới hơn trăm món (driver, servo,
// biến tần, module PLC, xi lanh). Cả danh sách nằm trong MỘT ô của Google Sheet, giới hạn 50 000 ký
// tự, mỗi món khoảng 140 ký tự JSON nên 200 món vẫn còn xa mức đó.
var TOI_DA_LK = 200;
function idHopLe(v, tien) {
  v = s(v);
  return /^[A-Za-z0-9_-]{1,24}$/.test(v) ? v : tien + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}
function soHoacRong(v) {
  if (v === '' || v === null || v === undefined) return '';
  var x = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return isFinite(x) ? x : '';
}
function sachHangMuc(ds) {
  var out = [], thay = {};
  (Array.isArray(ds) ? ds : []).slice(0, TOI_DA_DS).forEach(function (h) {
    if (!h) return;
    var ten = catChu(h.ten, 120);
    if (!ten) return;
    var id = idHopLe(h.id, 'HM');
    if (thay[id]) id = idHopLe('', 'HM');
    thay[id] = 1;
    var o = { id: id, ten: ten, kieu: h.kieu === 'SO' ? 'SO' : 'OK' };
    if (o.kieu === 'SO') { o.dv = catChu(h.dv, 12); o.min = soHoacRong(h.min); o.max = soHoacRong(h.max); }
    out.push(o);
  });
  return out;
}
function sachLinhKien(ds) {
  var out = [], thay = {};
  (Array.isArray(ds) ? ds : []).slice(0, TOI_DA_LK).forEach(function (k) {
    if (!k) return;
    var ten = catChu(k.ten, 120);
    if (!ten) return;
    var id = idHopLe(k.id, 'LK');
    if (thay[id]) id = idHopLe('', 'LK');
    thay[id] = 1;
    var sl = soHoacRong(k.sl);
    var o = { id: id, ten: ten, quyCach: catChu(k.quyCach, 80), dv: catChu(k.dv, 12), sl: sl !== '' && sl >= 0 ? sl : '', ghiChu: catChu(k.ghiChu, 160) };
    var mk = maKhoHopLe(k.maKho);
    if (mk) o.maKho = mk;
    var vt = catChu(k.viTriMay, 80);
    if (vt) o.viTriMay = vt;
    var nh = catChu(k.nhom, 40);     // loại linh kiện: Xi lanh, Động cơ servo, Biến tần…
    if (nh) o.nhom = nh;
    if (k.mucDo === 'thap' || k.mucDo === 'tb' || k.mucDo === 'cao') o.mucDo = k.mucDo;
    var nt = catChu(k.nt, 60), lt = ngayStr(k.lt);     // ai thêm, ngày thêm (nhập linh kiện từ chuyền)
    if (nt) o.nt = nt;
    if (lt && hopLeNgay(lt)) o.lt = lt;
    var anhId = '';
    if (k.anhData && String(k.anhData).indexOf('data:') === 0) {
      var ra = luuAnhDrive(k.anhData, 'lk_' + id + '.jpg');
      if (ra) anhId = ra.id;
    } else if (k.anh && String(k.anh).indexOf('data:') !== 0) {
      anhId = String(k.anh).slice(0, 80);
    }
    if (anhId) o.anh = anhId;
    out.push(o);
  });
  return out;
}
function sachChiTiet(ct) {
  if (!ct || typeof ct !== 'object') return null;
  var kt = [], so = [], lk = [];
  (Array.isArray(ct.kt) ? ct.kt : []).slice(0, 100).forEach(function (h) {
    if (!h || (h.kq !== 'DAT' && h.kq !== 'LOI')) return;
    var ten = catChu(h.ten, 120);
    if (ten) kt.push({ id: idHopLe(h.id, 'HM'), ten: ten, kq: h.kq, gc: catChu(h.gc, 200) });
  });
  (Array.isArray(ct.so) ? ct.so : []).slice(0, 100).forEach(function (h) {
    if (!h) return;
    var ten = catChu(h.ten, 120), v = soHoacRong(h.v);
    if (!ten || v === '') return;
    var mn = soHoacRong(h.min), mx = soHoacRong(h.max);
    so.push({ id: idHopLe(h.id, 'HM'), ten: ten, v: v, dv: catChu(h.dv, 12), min: mn, max: mx,
      vuot: (mn !== '' && v < mn) || (mx !== '' && v > mx) });
  });
  (Array.isArray(ct.lk) ? ct.lk : []).slice(0, 50).forEach(function (k) {
    if (!k) return;
    var ten = catChu(k.ten, 120), sl = soHoacRong(k.sl);
    if (!ten || sl === '' || !(sl > 0) || sl > 1e6) return;
    var o = { id: idHopLe(k.id, 'LK'), ten: ten, quyCach: catChu(k.quyCach, 80), dv: catChu(k.dv, 12), sl: sl, loai: k.loai === 'BOSUNG' ? 'BOSUNG' : 'THAY' };
    var mk = maKhoHopLe(k.maKho);
    if (mk) o.maKho = mk;
    lk.push(o);
  });
  if (!kt.length && !so.length && !lk.length && !(ct.anh && ct.anh.length)) return null;
  var o = { kt: kt, so: so, lk: lk };
  var anh = sachAnh(ct.anh, 'bd');
  if (anh.length) o.anh = anh;
  return o;
}
// Chép danh sách sang máy khác: giữ id cũ của máy đích khi trùng tên (để thống kê không đứt)
function chepTheoTen(nguon, dich, tien) {
  var theo = {}, dung = {};
  (dich || []).forEach(function (x) { theo[s(x.ten).toLowerCase()] = x.id; });
  return nguon.map(function (x) {
    var o = JSON.parse(JSON.stringify(x)), id = theo[s(x.ten).toLowerCase()];
    o.id = id && !dung[id] ? id : (!dung[x.id] ? x.id : idHopLe('', tien));
    dung[o.id] = 1;
    return o;
  });
}
function luuDanhSach(u, p) {
  var ma = s(p.ma).toUpperCase();
  var ds = dsMay(), m = ds.filter(function (x) { return x.ma === ma; })[0];
  // Mã của một chuyền thì lưu vào chuyền: linh kiện thân dây chuyền không thuộc máy con nào
  if (!m) {
    var c = dsChuyen().filter(function (x) { return x.ma === ma || (x.maHT && x.maHT.toUpperCase() === ma); })[0];
    if (c) return luuLKChuyen(u, p, c);
  }
  if (!m) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  capNhatTieuDe('May');
  var hm = p.hangMuc !== undefined ? sachHangMuc(p.hangMuc) : null;
  var lk = p.linhKien !== undefined ? sachLinhKien(p.linhKien) : null;
  var luc = thoiGianStr(), doi = [], kho = null;
  // Linh kiện chưa có trong kho linh kiện: tự thêm vào kho (nguồn APP)
  if (lk && lk.length) { kho = khoNap(); ganKho(lk, ghiChuThem(m.ma, u), kho); }
  function ghi(x, laNguon) {
    if (hm) x.hangMuc = laNguon ? hm : chepTheoTen(hm, x.hangMuc, 'HM');
    if (lk) {
      var moiLK = laNguon ? lk : chepTheoTen(lk, x.linhKien, 'LK');
      ghiNhatKyLienKet(u, x, x.linhKien || [], moiLK);
      x.linhKien = moiLK;
    }
    x.capNhat = luc;
    suaDong('May', x._r, mayThanhDong(x));
    doi.push(sachMay(x));
  }
  ghi(m, true);
  if (p.caNhom && m.nhom) {
    ds.forEach(function (x) { if (x.ma !== m.ma && x.hoatDong && x.nhom === m.nhom) ghi(x, false); });
  }
  return { may: doi[0], dsMay: doi, kho: kho ? khoLuuMoi(kho) : null };
}

// ===================== Nhập linh kiện chuyền (v2.65) =====================
// Nhân viên đứng tại chuyền: tìm linh kiện trong kho → có thì chọn đúng mã; không có thì nhập không mã
// (máy chủ cấp mã tạm APP-…). Quản lý xem bảng "chờ tạo mã", tạo mã trong ERP rồi gán lại — mọi máy,
// mọi chuyền đang dùng mã tạm đó đổi sang mã ERP một lượt.
// Tìm trong kho cho tài khoản không tải cả kho về máy: tối đa 20 mã, mọi từ gõ vào đều phải khớp
function khoTim(p) {
  var q = s(p.q), qd = boDau(q), toks = q.toLowerCase().split(/\s+/).map(boDau).filter(Boolean);
  if (qd.length < 2) return { ds: [] };
  var ra = [];
  docKho().forEach(function (x) {
    if (!khoHien(x)) return;
    var h = boDau(x.ma) + '|' + boDau(x.ten) + '|' + boDau(x.qc);
    if (!toks.every(function (t) { return h.indexOf(t) >= 0; })) return;
    ra.push({ d: boDau(x.ma) === qd ? 0 : boDau(x.qc) === qd ? 1 : x.ng === 'ERP' ? 2 : 3, x: x });
  });
  ra.sort(function (a, b) { return a.d - b.d || (a.x.ten < b.x.ten ? -1 : 1); });
  return { ds: ra.slice(0, 20).map(function (o) { return sachKho(o.x); }), them: Math.max(0, ra.length - 20) };
}
// Thêm MỘT linh kiện vào máy hoặc thân chuyền (nhân viên làm được, chỉ thêm, không sửa / xoá dòng có sẵn)
function themLKMot(u, p) {
  var ma = s(p.ma).toUpperCase();
  var m = dsMay().filter(function (x) { return x.ma === ma; })[0];
  var c = m ? null : dsChuyen().filter(function (x) { return x.ma === ma; })[0];
  if (!m && !c) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  var cu = (m || c).linhKien || [], kho = khoNap(), x = null, mk = s(p.maKho);
  if (mk) {
    x = kho.by[mk];
    var vong = 0;
    while (x && x.gop && kho.by[x.gop] && vong++ < 5) x = kho.by[x.gop];
    if (!x) throw loi('KHONG_CO_MA_KHO', 'Không có mã này trong kho · 库存中无此编号');
  }
  var ten = catChu(p.ten, 120) || (x ? catChu(x.ten, 120) : ''), qc = catChu(p.quyCach, 80) || (x ? catChu(x.qc, 80) : '');
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên linh kiện · 请输入零件名称');
  var sl = soHoacRong(p.sl);
  if (sl !== '' && !(sl >= 0 && sl <= 1e5)) throw loi('SO_SAI', 'Số lượng không hợp lệ · 数量无效');
  // Đã có trên máy này rồi (cùng mã kho, hoặc cùng tên + quy cách) thì báo, không thêm trùng
  var khoa = khoaLK(ten, qc), trung = cu.filter(function (k) { return (x && k.maKho === x.ma) || khoaLK(k.ten, k.quyCach) === khoa; })[0];
  if (trung) throw loi('LK_DA_CO', trung.ten + (trung.quyCach ? ' · ' + trung.quyCach : ''));
  var moi = { id: '', ten: ten, quyCach: qc, dv: catChu(p.dv, 12) || (x ? x.dv : ''), sl: sl, maKho: x ? x.ma : '',
    viTriMay: catChu(p.viTriMay, 80), nhom: catChu(p.nhom, 40), ghiChu: catChu(p.ghiChu, 160), nt: u.ten, lt: homNayStr() };
  var kq = luuDanhSach(u, { ma: ma, linhKien: cu.concat([moi]) });
  var ds = ((kq.may || kq.chuyen || {}).linhKien || []), lk = ds[ds.length - 1] || null;
  ghiNhatKy(u, 'THEM_LK', m ? 'May' : 'Chuyen', ma + '|' + (lk ? lk.id : ''), '', ten + (qc ? ' · ' + qc : '') + (lk && lk.maKho ? ' · ' + lk.maKho : ''), '');
  kq.lkMoi = lk;
  return kq;
}
// Gán mã ERP cho mã tạm APP-…: p.ds = [{tu: 'APP-0003', den: '605010001'}]
// Mã ERP chưa có trong kho (vừa tạo trong ERP, chưa nhập lại file) thì tạo sẵn; lần nhập file ERP sau sẽ cập nhật tồn.
function ganMaERP(u, p) {
  var vao = Array.isArray(p.ds) ? p.ds.slice(0, 500) : [];
  if (!vao.length) throw loi('KHONG_CO', 'Chưa có mã nào để gán · 没有要分配的编号');
  var c = khoNap(), doi = {}, sua = [], them = [], luc = thoiGianStr();
  vao.forEach(function (o) {
    var tu = s(o.tu), den = maKhoHopLe(o.den), x = c.by[tu];
    if (!x) throw loi('KHONG_CO', 'Không có mã ' + tu + ' · 找不到编号');
    if (!den) throw loi('MA_ERP_SAI', 'Mã ERP không hợp lệ: ' + s(o.den) + ' · ERP编号无效');
    if (den === tu || x.gop === den) return;
    if (x.ng !== 'APP') throw loi('KHO_ERP', tu + ' không phải mã tạm của app · 不是应用临时编号');
    if (/^APP-/i.test(den)) throw loi('MA_ERP_SAI', den + ' là mã tạm, không phải mã ERP · 为临时编号');
    var y = c.by[den];
    if (!y) {
      y = { ma: den, ten: x.ten, qc: x.qc, dv: x.dv, nh: x.nh, ton: '', vt: [], ng: 'ERP', cf: 0, cn: luc,
        gc: 'Mã ERP gán trong app · ' + u.ten, gop: '', an: 0, tonMin: x.tonMin === undefined ? '' : x.tonMin, tonCu: [] };
      c.by[den] = y; c.all.push(y); them.push(y);
    }
    x.gop = den; x.cn = luc; sua.push(x);
    doi[tu] = den;
  });
  // Đổi mã trên mọi máy và mọi thân chuyền đang dùng mã tạm
  var dsMayDoi = [], dsChDoi = [];
  var doiDS = function (ds) { var co = false; (ds || []).forEach(function (k) { if (k.maKho && doi[k.maKho]) { k.maKho = doi[k.maKho]; co = true; } }); return co; };
  capNhatTieuDe('May'); capNhatTieuDe('Chuyen'); capNhatTieuDe('KhoLK');
  dsMay().forEach(function (m) { if (doiDS(m.linhKien)) { m.capNhat = luc; suaDong('May', m._r, mayThanhDong(m)); dsMayDoi.push(sachMay(m)); } });
  dsChuyen().forEach(function (ch) { if (doiDS(ch.linhKien)) { ch.capNhat = luc; suaDong('Chuyen', ch._r, chThanhDong(ch)); dsChDoi.push(sachCh(ch)); } });
  sua.forEach(function (x) { suaDong('KhoLK', x._r, khoThanhDong(x)); });
  if (them.length) themNhieu('KhoLK', them.map(khoThanhDong));
  var meta = docKhoMeta(), truoc = meta.ver || '';
  meta.ver = verMoi(); meta.n = c.all.filter(khoHien).length;
  ghiKhoMeta(meta);
  ghiNhatKy(u, 'GAN_MA_ERP', 'KhoLK', '', {}, doi, '');
  return { kho: { ver: meta.ver, truoc: truoc, n: meta.n, ds: sua.concat(them).map(sachKho) }, dsMay: dsMayDoi, dsChuyen: dsChDoi, doi: Object.keys(doi).length };
}

// Linh kiện của thân dây chuyền. Chuyền không có hạng mục bảo dưỡng nên chỉ nhận linhKien.
function luuLKChuyen(u, p, c) {
  if (p.linhKien === undefined) throw loi('CAN_LINH_KIEN', 'Chuyền chỉ nhận danh sách linh kiện · 产线仅支持零件清单');
  capNhatTieuDe('Chuyen');
  var lk = sachLinhKien(p.linhKien), kho = null;
  if (lk.length) { kho = khoNap(); ganKho(lk, ghiChuThem(c.ma, u), kho); }
  ghiNhatKyLienKet(u, c, c.linhKien || [], lk);
  c.linhKien = lk;
  c.capNhat = thoiGianStr();
  suaDong('Chuyen', c._r, chThanhDong(c));
  return { chuyen: sachCh(c), kho: kho ? khoLuuMoi(kho) : null };
}

// Linh kiện của máy đổi mã ERP (liên kết, bỏ liên kết, đổi sang mã khác): ghi nhật ký, lịch sử dùng giữ nguyên theo id linh kiện
function ghiNhatKyLienKet(u, m, cu, moi) {
  var theoId = {};
  (cu || []).forEach(function (k) { theoId[k.id] = k; });
  (moi || []).forEach(function (k) {
    var c = theoId[k.id];
    if (!c) return;
    var a = c.maKho || '', b = k.maKho || '';
    if (a === b) return;
    ghiNhatKy(u, b ? (a ? 'DOI_MA_ERP' : 'LIEN_KET_ERP') : 'BO_LIEN_KET_ERP', 'May', m.ma + '|' + k.id,
      { maKho: a, ten: c.ten }, { maKho: b, ten: k.ten }, '');
  });
}

// ===== Mã máy (v2.104): chữ loại + 2 số chuyền + 3 số thứ tự =====
// Q23001 = quạt số 1 chuyền VKY23, P01001 = máy in phun chuyền VKY01, N00005 = máy nén khí không thuộc chuyền,
// số 000 = cụm của chuyền (T23000 tủ điện chuyền VKY23, Q23000 bản ghi quạt gió chuyền VKY23).
// Dùng cho mã hệ thống của máy mới và mã riêng của từng đơn vị (quạt, tủ con) trong bản ghi gộp. Mã hiển thị
// (VKY-…) gõ tay theo quy cách công ty, app không tự đặt.
// Chữ loại: đặt ở màn "Mã máy theo loại" (caiDat.maLoai = { nhóm: 'Q' }); chưa đặt thì lấy chữ dùng nhiều nhất trong loại.
var MA_LOAI_RE = /^([A-Z])(\d{2})(\d{3})$/;
var KHOA_MA_DV = 'Mã máy';
function maDV(ct) {
  var v = '';
  (ct && ct.cot || []).forEach(function (kv) { if (!v && s(kv[0]) === KHOA_MA_DV) v = s(kv[1]).toUpperCase(); });
  return v;
}
// Mọi mã đang dùng của đơn vị: { MÃ: mã bản ghi chứa nó }
function maDVDung(ds) {
  var o = {};
  ds.forEach(function (m) { (m.chiTiet || []).forEach(function (ct) { var v = maDV(ct); if (v) o[v] = m.ma; }); });
  return o;
}
// 2 số chuyền: VKY23 → 23; không thuộc chuyền → 00
function soChuyen(ch) {
  var k = /(\d{1,2})$/.exec(s(ch));
  if (!k) return '00';
  return k[1].length < 2 ? '0' + k[1] : k[1];
}
function chuCuaNhom(nhom, ds) {
  var ml = docCaiDat().maLoai || {}, c = s(ml[s(nhom)]).toUpperCase();
  if (/^[A-Z]$/.test(c)) return c;
  var dem = {}, best = '';
  ds.forEach(function (x) {
    if (x.xoa || s(x.nhom) !== s(nhom)) return;
    var k = MA_LOAI_RE.exec(s(x.ma).toUpperCase()); if (k) dem[k[1]] = (dem[k[1]] || 0) + 1;
    (x.chiTiet || []).forEach(function (ct) { var k2 = MA_LOAI_RE.exec(maDV(ct)); if (k2) dem[k2[1]] = (dem[k2[1]] || 0) + 1; });
  });
  Object.keys(dem).sort().forEach(function (k) { if (!best || dem[k] > dem[best]) best = k; });
  return best;
}
// Mọi mã đang có: mã hệ thống (kể cả máy đã xoá), mã hiển thị, mã đơn vị, mã chuyền
function maDangDung(ds) {
  var dung = {};
  ds.forEach(function (x) {
    dung[s(x.ma).toUpperCase()] = 1;
    if (x.maHT) dung[s(x.maHT).toUpperCase()] = 1;
    (x.chiTiet || []).forEach(function (ct) { var v = maDV(ct); if (v) dung[v] = 1; });
  });
  try { dsChuyen().forEach(function (c) { dung[s(c.ma).toUpperCase()] = 1; if (c.maHT) dung[s(c.maHT).toUpperCase()] = 1; }); } catch (e) { /* bỏ qua */ }
  return dung;
}
// Số kế tiếp sau số lớn nhất của cùng chữ loại + chuyền (không dùng lại số của máy đã xoá); cum: lấy 000 nếu còn trống
function maKeTiep(chu, chuyen, dung, cum) {
  var dau = chu + soChuyen(chuyen), n = 0, ma;
  if (cum && !dung[dau + '000']) return dau + '000';
  Object.keys(dung).forEach(function (v) { var k = MA_LOAI_RE.exec(v); if (k && k[1] + k[2] === dau) n = Math.max(n, Number(k[3])); });
  do {
    n++;
    if (n > 999) throw loi('QUA_NHIEU', 'Chuyền này đã quá 999 mã ' + chu + ' · 该产线编号已超过999');
    var t = String(n); while (t.length < 3) t = '0' + t; ma = dau + t;
  } while (dung[ma]);
  return ma;
}
// Mã riêng cho một đơn vị mới (quạt, tủ con) của bản ghi gộp
function maDVMoi(nhom, chuyen, ds) { return maKeTiep(chuCuaNhom(nhom, ds) || 'M', chuyen, maDangDung(ds)); }
// Đánh mã cho từng đơn vị (quạt) của các bản ghi gộp cùng loại: theo chuyền rồi thứ tự quạt.
// Đơn vị đã có mã đúng chữ loại + số chuyền (không trùng) giữ nguyên; đơn vị khác lấy số kế tiếp của chuyền.
function danhMaDV(u, p) {
  var nhom = catChu(p.nhom, 60);
  if (!nhom) throw loi('KHONG_CO', 'Chưa chọn loại · 未选择类别');
  var tatCa = dsMayHet(), chu = s(p.maLoai).toUpperCase();
  if (chu) {
    if (!/^[A-Z]$/.test(chu)) throw loi('MA_LOAI_SAI', 'Chữ loại là một chữ cái A–Z · 类别字母须为A–Z');
    var c = docCaiDat(), ml = c.maLoai || {};
    ml[nhom] = chu; c.maLoai = ml; ghiCaiDat(c);
  } else chu = chuCuaNhom(nhom, tatCa);
  if (!chu) throw loi('MA_LOAI_SAI', 'Cần chữ loại A–Z · 需要类别字母');
  var recs = tatCa.filter(function (m) { return !m.xoa && s(m.nhom) === nhom && (m.chiTiet || []).length; })
    .sort(function (a, b) { var x = s(a.chuyen) || 'ZZZ', y = s(b.chuyen) || 'ZZZ'; return x < y ? -1 : x > y ? 1 : (a.ten < b.ten ? -1 : 1); });
  if (!recs.length) throw loi('KHONG_CO', 'Không có bản ghi gộp nào của loại này · 该类别没有合并记录');
  var laRec = {}; recs.forEach(function (m) { laRec[m.ma] = 1; });
  // Mã đã bị chiếm ở chỗ khác: mã hệ thống, mã hiển thị, mã chuyền, mã đơn vị của bản ghi không nằm trong đợt này
  var dung = {};
  tatCa.forEach(function (m) {
    dung[m.ma.toUpperCase()] = 1;
    var hk = s(m.maHT).toUpperCase(); if (hk) dung[hk] = 1;
    if (!laRec[m.ma]) (m.chiTiet || []).forEach(function (ct) { var v = maDV(ct); if (v) dung[v] = 1; });
  });
  dsChuyen().forEach(function (c2) { dung[c2.ma.toUpperCase()] = 1; if (c2.maHT) dung[s(c2.maHT).toUpperCase()] = 1; });
  // Giữ mã cũ hợp lệ (lần xuất hiện đầu); các mã giữ lại cũng tính là đã dùng
  var giu = {};
  recs.forEach(function (m) { var dau = chu + soChuyen(m.chuyen); m.chiTiet.forEach(function (ct) {
    var v = maDV(ct), k = MA_LOAI_RE.exec(v);
    if (k && k[1] + k[2] === dau && !dung[v] && !giu[v]) { giu[v] = 'chua'; }
  }); });
  Object.keys(giu).forEach(function (v) { dung[v] = 1; });
  var bay = thoiGianStr(), doi = 0;
  recs.forEach(function (m) {
    var thay = false;
    m.chiTiet = m.chiTiet.map(function (ct) {
      var v = maDV(ct);
      if (giu[v] === 'chua') { giu[v] = 'da'; return ct; }
      var mt = maKeTiep(chu, m.chuyen, dung);
      dung[mt] = 1; thay = true; doi++;
      return { cot: [[KHOA_MA_DV, mt]].concat((ct.cot || []).filter(function (kv) { return s(kv[0]) !== KHOA_MA_DV; })) };
    });
    if (thay) { m.capNhat = bay; suaDong('May', m._r, mayThanhDong(m)); }
  });
  ghiNhatKy(u, 'DANH_MA_DON_VI', 'May', '', {}, { loai: nhom, maLoai: chu, doiMa: doi }, 'Đánh mã từng quạt · 为每台风机编号');
  return { dsMay: mayChoXem(u), doiMa: doi, caiDat: { maLoai: docCaiDat().maLoai || {} } };
}
// ===== Thêm / sửa / chuyển chuyền / bỏ một quạt trong bản ghi gộp theo chuyền (v2.56) =====
// p: { nhom, ma (bản ghi đang chứa quạt; trống = thêm mới), i (vị trí quạt trong bản ghi), chuyen (chuyền đặt quạt,
// '' = chưa gắn chuyền / dự phòng), cot: [[nhãn, giá trị]…] (không gồm "Mã máy"), xoa: true = bỏ quạt }
// Quạt đổi chuyền hoặc đổi tên thì lịch sử sửa chữa, nghiệm thu đi theo quạt; mã riêng giữ nguyên.
var KHOA_TEN_DV_RE = /^(tên|ten|name|名称)$/i;
function tenDV(ct) {
  var v = '';
  (ct && ct.cot || []).forEach(function (kv) { if (!v && KHOA_TEN_DV_RE.test(s(kv[0]))) v = s(kv[1]); });
  return v;
}
// Bản ghi gộp của một loại ở một chuyền: ưu tiên bản đang dùng có chi tiết, rồi bản đã ngừng (bỏ hết quạt trước đây)
function banGhiGop(ds, nhom, chuyen) {
  var cung = ds.filter(function (m) { return !m.xoa && s(m.nhom) === nhom && s(m.chuyen) === chuyen; });
  return cung.filter(function (m) { return m.hoatDong && (m.chiTiet || []).length; })[0] ||
    cung.filter(function (m) { return (m.chiTiet || []).length || RE_DEM_DV.test(m.ten); })[0] || null;
}
// Đuôi tên bản ghi gộp: "(5 quạt)", "(3 máy)"…
var RE_DEM_DV = /\(\s*\d+\s*([^\d()]{1,12}?)\s*\)\s*$/;
var laNhomQuat = function (nhom) { return /qu[aạ]t\s*gi[oó]|风机/i.test(s(nhom)); };
// Chữ gọi một đơn vị của loại: quạt gió → "quạt", loại khác → "máy"
function chuDV(nhom) { return laNhomQuat(nhom) ? 'quạt' : 'máy'; }
// Tên gợi ý của đơn vị kế tiếp: theo kiểu tên đang dùng nhiều nhất trong loại ("Quạt số n", "Máy keo số n"…)
function tenDVKe(dich, tatCa, nhom) {
  var dem = {}, best = '', n = 0;
  tatCa.forEach(function (m) {
    if (s(m.nhom) !== nhom) return;
    (m.chiTiet || []).forEach(function (ct) { var k = /^(.*?)\s*s[oố]\s*\d+\s*$/i.exec(tenDV(ct)); if (k && k[1]) dem[k[1]] = (dem[k[1]] || 0) + 1; });
  });
  Object.keys(dem).forEach(function (k) { if (!best || dem[k] > dem[best]) best = k; });
  if (!best) best = laNhomQuat(nhom) ? 'Quạt' : /ch[iỉ]nh l[eệ]ch|纠偏/i.test(nhom) ? 'Chỉnh lệch' : 'Máy';
  dich.chiTiet.forEach(function (ct) { var k = /s[oố]\s*(\d+)\s*$/i.exec(tenDV(ct)); if (k) n = Math.max(n, Number(k[1])); });
  return best + ' số ' + (Math.max(n, dich.chiTiet.length) + 1);
}
// Sau khi số đơn vị đổi: tên "(n quạt)", thông số Số quạt / Tổng công suất, bản ghi rỗng thì ngừng theo dõi
function capNhatGop(m) {
  var n = (m.chiTiet || []).length, kw = 0;
  m.chiTiet.forEach(function (ct) {
    (ct.cot || []).forEach(function (kv) { if (/c[oô]ng su[aấ]t|功率/i.test(s(kv[0]))) { var v = parseFloat(s(kv[1]).replace(',', '.')); if (v) kw += v; } });
  });
  m.ten = m.ten.replace(RE_DEM_DV, function (a, chu) { return '(' + n + ' ' + chu + ')'; });
  m.thongSo = (m.thongSo || []).map(function (kv) {
    if (/^s[oố] (qu[aạ]t|m[aá]y|l[uư][oợ]ng)/i.test(s(kv[0]))) return [kv[0], String(n)];
    if (/^t[oổ]ng c[oô]ng su[aấ]t/i.test(s(kv[0]))) return [kv[0], kw ? String(Math.round(kw * 10) / 10) : ''];
    return kv;
  });
  m.hoatDong = n > 0;
}
// Đổi (máy, quạt) trong lịch sử sửa chữa và biên bản nghiệm thu
function doiLichSuDV(maCu, tenCu, maMoi, tenMoi) {
  var cv = [], nt = [];
  if (maCu === maMoi && tenCu === tenMoi) return { cv: cv, nt: nt };
  docCongViec().forEach(function (x) {
    if (x.ma !== maCu || s(x.dvMay) !== tenCu) return;
    x.ma = maMoi; x.dvMay = tenMoi; suaDong('CongViec', x._r, cvThanhDong(x)); cv.push(sachCV(x));
  });
  docNghiemThu().forEach(function (x) {
    if (x.xoa || x.ma !== maCu || s(x.dvMay) !== tenCu) return;
    x.ma = maMoi; x.dvMay = tenMoi; suaDong('NghiemThu', x._r, ngtThanhDong(x)); nt.push(sachNGT(x));
  });
  return { cv: cv, nt: nt };
}
function luuDonVi(u, p) {
  var tatCa = dsMayHet(), theoMa = {};
  tatCa.forEach(function (m) { theoMa[m.ma] = m; });
  var nguon = s(p.ma) ? theoMa[s(p.ma).toUpperCase()] : null;
  if (s(p.ma) && (!nguon || nguon.xoa)) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy · 找不到设备');
  var i = Math.round(Number(p.i));
  if (nguon && !(i >= 0 && i < (nguon.chiTiet || []).length)) throw loi('KHONG_CO', 'Không tìm thấy quạt · 找不到该风机');
  var nhom = nguon ? s(nguon.nhom) : catChu(p.nhom, 60);
  if (!nhom) throw loi('KHONG_CO', 'Chưa chọn loại thiết bị · 未选择设备类别');
  var ctCu = nguon ? nguon.chiTiet[i] : null, tenCu = ctCu ? tenDV(ctCu) : '', maCu = ctCu ? maDV(ctCu) : '';
  var lichSu = function (ten) {
    return nguon && (docCongViec().some(function (x) { return x.ma === nguon.ma && s(x.dvMay) === ten && x.trangThai !== 'HUY'; }) ||
      docNghiemThu().some(function (x) { return !x.xoa && x.ma === nguon.ma && s(x.dvMay) === ten; }));
  };
  var doi = {}, bay = thoiGianStr();
  capNhatTieuDe('May');
  // --- Bỏ quạt ---
  if (p.xoa === true) {
    if (!nguon) throw loi('KHONG_CO', 'Không tìm thấy quạt · 找不到该风机');
    if (lichSu(tenCu)) throw loi('CON_LICH_SU', 'Thiết bị này đã có lịch sử sửa chữa — chuyển sang "Chưa gắn chuyền" thay vì bỏ · 该设备有维修记录，请改为“未分配产线”');
    nguon.chiTiet.splice(i, 1); capNhatGop(nguon); nguon.capNhat = bay;
    suaDong('May', nguon._r, mayThanhDong(nguon));
    ghiNhatKy(u, 'BO_DON_VI', 'May', nguon.ma, { donVi: tenCu, ma: maCu }, {}, 'Bỏ đơn vị · 移除单台设备');
    return { dsMay: [sachMay(nguon)] };
  }
  var chuyen = s(p.chuyen).toUpperCase();
  if (chuyen && !dsChuyen().some(function (c) { return c.ma === chuyen; })) throw loi('KHONG_CO_CHUYEN', 'Không tìm thấy chuyền · 找不到产线');
  var cot = thongSoSach(p.cot).filter(function (kv) { return s(kv[0]) !== KHOA_MA_DV && !KHOA_TEN_DV_RE.test(s(kv[0])); });
  // Bản ghi đích: cùng loại, đúng chuyền; chưa có thì tạo bản ghi gộp mới cho chuyền đó
  var dich = nguon && s(nguon.chuyen) === chuyen ? nguon : banGhiGop(tatCa, nhom, chuyen);
  if (!dich) {
    var mau = tatCa.filter(function (m) { return !m.xoa && s(m.nhom) === nhom; })[0] || {};
    dich = { ma: maMoi(tatCa, nhom, chuyen, '', true), hangMuc: [], linhKien: [], nhom: nhom, chuyen: chuyen, tenPhu: '', viTri: '', chuKy: 0, hanKeTiep: '',
      noiDung: '', hoatDong: true, phuTrach: '', ngayDuaVao: '', maHT: '', khoi: mau.khoi || '', chiTiet: [], _moi: true,
      ten: nhom + (chuyen ? ' chuyền ' + chuyen : ' chưa gắn chuyền') + ' (0 ' + chuDV(nhom) + ')',
      thongSo: [['Số ' + chuDV(nhom), '0'], ['Tổng công suất (kW)', '']] };
    tatCa.push(dich); theoMa[dich.ma] = dich;
  }
  // Tên quạt: gõ tay, hoặc "Quạt số n" kế tiếp trong chuyền; không trùng tên trong cùng bản ghi
  var ten = catChu(p.ten, 80);
  var laQuatCu = function (ct, j) { return dich === nguon && j === i; };
  if (!ten) {
    if (dich === nguon && tenCu) ten = tenCu;
    else ten = tenDVKe(dich, tatCa, nhom);
  }
  if (dich.chiTiet.some(function (ct, j) { return !laQuatCu(ct, j) && tenDV(ct).toLowerCase() === ten.toLowerCase(); }))
    throw loi('TEN_TRUNG_DV', 'Chuyền này đã có "' + ten + '" — đặt tên khác · 该产线已有同名设备，请改名');
  var moiCt = { cot: (maCu ? [[KHOA_MA_DV, maCu]] : []).concat([['Tên', ten]], cot) };
  if (!maCu) {
    // Đơn vị mới (quạt, tủ con…): cấp mã riêng chữ loại + số chuyền + số kế tiếp, để cái nào cũng in được QR (v2.104)
    moiCt.cot.unshift([KHOA_MA_DV, maDVMoi(nhom, chuyen, tatCa)]);
  }
  if (dich === nguon) nguon.chiTiet[i] = moiCt;
  else {
    if (nguon) { nguon.chiTiet.splice(i, 1); capNhatGop(nguon); nguon.capNhat = bay; doi[nguon.ma] = nguon; }
    dich.chiTiet.push(moiCt);
  }
  capNhatGop(dich); dich.capNhat = bay; doi[dich.ma] = dich;
  Object.keys(doi).forEach(function (k) {
    var m = doi[k];
    if (m._moi) { delete m._moi; themDong('May', mayThanhDong(m)); } else suaDong('May', m._r, mayThanhDong(m));
  });
  var ls = nguon ? doiLichSuDV(nguon.ma, tenCu, dich.ma, ten) : { cv: [], nt: [] };
  ghiNhatKy(u, nguon ? (dich === nguon ? 'SUA_DON_VI' : 'CHUYEN_DON_VI') : 'THEM_DON_VI', 'May', dich.ma,
    nguon ? { ban: nguon.ma, donVi: tenCu } : {}, { ban: dich.ma, chuyen: chuyen, donVi: ten, ma: maDV(moiCt) },
    nguon ? (dich === nguon ? 'Sửa đơn vị · 修改单台设备' : 'Chuyển sang chuyền khác · 调换产线') : 'Thêm đơn vị · 新增单台设备');
  return { dsMay: Object.keys(doi).map(function (k) { return sachMay(doi[k]); }), dsCongViec: ls.cv, dsNghiemThu: ls.nt,
    donVi: { ma: dich.ma, i: dich.chiTiet.indexOf(moiCt), maDV: maDV(moiCt), ten: ten } };
}
// Đơn vị chưa có mã (quạt thêm vào bản ghi gộp khi nhập file): cấp số kế tiếp nếu loại đã có mã loại
function ganMaDVThieu(m, pool) {
  // Loại đã có mã loại thì quạt nào cũng được cấp mã (kể cả bản ghi chưa có quạt nào có mã), để in được QR (v2.101.0)
  if (!(m.chiTiet || []).length) return;
  m.chiTiet = m.chiTiet.map(function (ct) {
    if (maDV(ct)) return ct;
    var mt = maDVMoi(m.nhom, m.chuyen, pool.concat([m]));
    var moi = { cot: [[KHOA_MA_DV, mt]].concat(ct.cot || []) };
    // cập nhật ngay để số sau không lặp
    ct.cot = moi.cot;
    return moi;
  });
}
// Lưu chữ loại của từng nhóm (A–Z). Bảng chỉ dùng cho mã máy / quạt thêm sau: không đổi mã máy đã có.
function luuMaLoai(u, p) {
  var c = docCaiDat(), ml = {}, vao = p.maLoai || {};
  if (Array.isArray(p.gan) && p.gan.length) throw loi('MA_LOAI_SAI', 'App cũ: tải lại app rồi đặt chữ loại · 旧版应用：请刷新后再设定');
  Object.keys(vao).forEach(function (k) {
    var nh = catChu(k, 60), v = s(vao[k]).toUpperCase();
    if (!nh || !v) return;
    if (!/^[A-Z]$/.test(v)) throw loi('MA_LOAI_SAI', 'Chữ loại là một chữ cái A–Z · 类别字母须为A–Z：' + nh);
    ml[nh] = v;
  });
  c.maLoai = ml; ghiCaiDat(c);
  ghiNhatKy(u, 'DAT_MA_LOAI', 'May', '', {}, { loai: Object.keys(ml).length }, 'Đặt chữ loại cho mã máy · 设定设备编号类别字母');
  return { caiDat: { maLoai: ml }, dsMay: mayChoXem(u), doiMa: 0 };
}

// Mã hệ thống cho máy mới: chữ loại (chu gửi từ form, hoặc chữ của nhóm, mặc định M) + số chuyền + số thứ tự;
// cum = bản ghi gộp của chuyền (quạt gió…) lấy số 000 nếu còn trống
function maMoi(ds, nhom, chuyen, chu, cum) {
  chu = s(chu).toUpperCase();
  if (!/^[A-Z]$/.test(chu)) chu = chuCuaNhom(nhom, ds) || 'M';
  return maKeTiep(chu, chuyen, maDangDung(ds), cum);
}

// ===================== Kho linh kiện · 备件库 =====================
// Danh mục linh kiện = file kho tải từ ERP (nhập lại mỗi tuần) + linh kiện gõ tay trong app (tự thêm, nguồn APP).
// KhoLK: Ma, Ten, QuyCach, Dv, Nhom, Ton, ViTri (JSON [[kho, ô, SL]]), Nguon (ERP|APP), ConFile (1: có trong file ERP lần nhập gần nhất),
//        CapNhat, GhiChu, GopVao (linh kiện APP đã gộp vào mã ERP trùng tên + quy cách), An (1: ẩn khỏi danh sách tìm),
//        TonMin (tồn tối thiểu: lấy từ cột 安全库存 / tồn tối thiểu của file ERP, hoặc Quản lý nhập trong app)
// Linh kiện của máy và linh kiện đã thay trong LichSu.ChiTiet gắn với kho qua trường maKho.
var VL_GIAO_TOI_DA = 30;     // số người tối đa của việc lặp lại kiểu "mỗi người một việc"
var VL_MAY_TOI_DA = 20;      // số máy tối đa một người phụ trách trong một mẫu
var VL_VIEC_TOI_DA = 60;     // số việc tối đa một mẫu sinh ra mỗi ngày
var KHO_META = 'KHO_META';
var KHO_TOI_DA = 20000;
var KHO_MOC_TOI_DA = 12;     // nhớ tồn của 12 lần nhập file gần nhất cho mỗi mã
function maKhoHopLe(v) { v = s(v); return v && v.length <= 40 && !/[\s"'<>]/.test(v) ? v : ''; }
function boDau(v) {
  var t = s(v).toLowerCase();
  try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* không có normalize */ }
  return t.replace(/đ/g, 'd').replace(/\s+/g, '');
}
function khoaLK(ten, qc) { return boDau(ten) + '|' + boDau(qc); }
function khoTuDong(r, i) {
  var ton = s(r[5]);
  return {
    ma: s(r[0]), ten: s(r[1]), qc: s(r[2]), dv: s(r[3]), nh: s(r[4]), ton: ton === '' ? '' : (Number(ton) || 0),
    vt: docJson(r[6], []), ng: s(r[7]) === 'APP' ? 'APP' : 'ERP', cf: s(r[8]) === '1' ? 1 : 0, cn: tgStr(r[9]),
    gc: s(r[10]), gop: s(r[11]), an: s(r[12]) === '1' ? 1 : 0, tonMin: soHoacRong(r[13]), tonCu: khoDayTon(r[14]), loai: khoLoaiHopLe(r[15]),
    tenVi: s(r[16]), tenZh: s(r[17]), _r: i + 2
  };
}
function khoThanhDong(x) {
  return [anToan(x.ma), anToan(x.ten), anToan(x.qc), anToan(x.dv), anToan(x.nh), x.ton === '' ? '' : String(x.ton),
    x.vt && x.vt.length ? JSON.stringify(x.vt) : '', x.ng, x.cf ? '1' : '0', x.cn, anToan(x.gc), x.gop || '', x.an ? '1' : '',
    x.tonMin === '' || x.tonMin === undefined ? '' : String(x.tonMin), (x.tonCu || []).join(','), x.loai || '',
    anToan(x.tenVi || ''), anToan(x.tenZh || '')];
}
// Mục phân loại Quản lý chọn tay cho một mã (vd "vongbi", "role"); trống = app tự xếp theo tên
function khoLoaiHopLe(v) { v = s(v).toLowerCase(); return /^[a-z0-9]{1,20}$/.test(v) ? v : ''; }
// "5,4,0,3" → [5, 4, 0, 3]; bỏ ô trống và số hỏng
function khoDayTon(v) {
  return s(v).split(',').map(function (t) { return Number(t); }).filter(function (n) { return isFinite(n); }).slice(-KHO_MOC_TOI_DA);
}
// Gửi về máy: bỏ trường trống cho gọn
function sachKho(x) {
  var o = { ma: x.ma, ten: x.ten, ng: x.ng };
  if (x.qc) o.qc = x.qc;
  if (x.dv) o.dv = x.dv;
  if (x.nh) o.nh = x.nh;
  if (x.ton !== '') o.ton = x.ton;
  if (x.vt && x.vt.length) o.vt = x.vt;
  if (x.cf) o.cf = 1;
  if (x.cn) o.cn = x.cn;
  if (x.gc) o.gc = x.gc;
  if (x.gop) o.gop = x.gop;
  if (x.an) o.an = 1;
  if (x.tonMin !== '' && x.tonMin !== undefined) o.tonMin = x.tonMin;
  if (x.tonCu && x.tonCu.length) o.tonCu = x.tonCu;
  if (x.loai) o.loai = x.loai;
  if (x.tenVi) o.tenVi = x.tenVi;
  if (x.tenZh) o.tenZh = x.tenZh;
  return o;
}
function docKho() { return docTho('KhoLK').map(khoTuDong).filter(function (x) { return x.ma; }); }
function docKhoMeta() {
  var m = docJson(PropertiesService.getScriptProperties().getProperty(KHO_META), null);
  return m && typeof m === 'object' ? m : { ver: '', n: 0, nhap: null };
}
function ghiKhoMeta(m) { PropertiesService.getScriptProperties().setProperty(KHO_META, JSON.stringify(m)); }
function khoTomTat() { var m = docKhoMeta(); return { ver: m.ver || '', n: m.n || 0, nhap: m.nhap || null }; }
function verMoi() { return Utilities.formatDate(bayGio(), TZ, 'yyyyMMddHHmmss') + Math.floor(100 + Math.random() * 900); }
function khoHien(x) { return !x.an && !x.gop; }
function layKho() {
  var m = docKhoMeta();
  return { ver: m.ver || '', nhap: m.nhap || null, moc: m.moc || [], nhatKy: docNhapKho().slice(-24).reverse(), ds: docKho().map(sachKho) };
}
// Nhật ký nhập file kho
function nkTuDong(r) {
  return { id: s(r[0]), luc: tgStr(r[1]), nguoi: s(r[2]), file: s(r[3]), soDong: Number(r[4]) || 0, soMa: Number(r[5]) || 0,
    moi: Number(r[6]) || 0, doiTon: Number(r[7]) || 0, het: Number(r[8]) || 0, veLai: Number(r[9]) || 0, gop: Number(r[10]) || 0, ver: s(r[11]),
    tang: Number(r[12]) || 0, ve: docJson(r[13], []) || [] };
}
function docNhapKho() { return docTho('NhapKho').map(nkTuDong).filter(function (x) { return x.id; }); }
function ghiChuThem(ma, u) { return 'Thêm từ máy · 从设备添加 ' + ma + ' · ' + u.ten + ' · ' + ngayVN(homNayStr()); }

// Nạp kho một lần cho mỗi yêu cầu: tra theo mã và theo tên + quy cách
function khoNap() {
  var c = { all: docKho(), by: {}, khoa: {}, n: 0, moi: [] };
  c.all.forEach(function (x) { c.by[x.ma] = x; var k = /^APP-(\d+)$/.exec(x.ma); if (k) c.n = Math.max(c.n, Number(k[1])); });
  khoLapKhoa(c);
  return c;
}
function khoLapKhoa(c) {
  c.khoa = {};
  c.all.forEach(function (x) {
    if (!khoHien(x)) return;
    var k = khoaLK(x.ten, x.qc), cu = c.khoa[k];
    if (!cu || (cu.ng === 'APP' && x.ng === 'ERP')) c.khoa[k] = x;
  });
}
// ds: [{ten, quyCach, dv, maKho?}] — có mã kho đúng thì giữ (mã đã gộp → mã ERP); chưa có thì tìm theo tên + quy cách;
// không thấy thì thêm linh kiện mới vào kho (nguồn APP, mã APP-0001…)
function ganKho(ds, ghiChu, c) {
  ds.forEach(function (k) {
    var x = k.maKho ? c.by[k.maKho] : null, vong = 0;
    while (x && x.gop && c.by[x.gop] && vong++ < 5) x = c.by[x.gop];
    if (x) { k.maKho = x.ma; return; }
    delete k.maKho;
    var f = c.khoa[khoaLK(k.ten, k.quyCach)];
    if (f) { k.maKho = f.ma; return; }
    c.n++;
    var so = String(c.n); while (so.length < 4) so = '0' + so;
    var it = { ma: 'APP-' + so, ten: k.ten, qc: k.quyCach || '', dv: k.dv || '', nh: '', ton: '', vt: [], ng: 'APP', cf: 0,
      cn: thoiGianStr(), gc: ghiChu, gop: '', an: 0, tonMin: '' };
    c.by[it.ma] = it; c.khoa[khoaLK(it.ten, it.qc)] = it; c.all.push(it); c.moi.push(it);
    k.maKho = it.ma;
  });
}
// Ghi các linh kiện vừa thêm; trả phần thay đổi để app cập nhật danh sách kho đang lưu
function khoLuuMoi(c) {
  if (!c.moi.length) return null;
  capNhatTieuDe('KhoLK');
  themNhieu('KhoLK', c.moi.map(khoThanhDong));
  var meta = docKhoMeta(), truoc = meta.ver || '';
  meta.ver = verMoi(); meta.n = c.all.filter(khoHien).length;
  ghiKhoMeta(meta);
  return { ver: meta.ver, truoc: truoc, n: meta.n, ds: c.moi.map(sachKho) };
}
function sachViTri(vt) {
  var out = [];
  (Array.isArray(vt) ? vt : []).slice(0, 60).forEach(function (v) {
    if (!Array.isArray(v)) return;
    var sl = soHoacRong(v[2]);
    out.push([catChu(v[0], 40), catChu(v[1], 30), sl === '' ? 0 : Math.round(sl * 1000) / 1000]);
  });
  return out;
}
// ===== Hàng đặt mua đã về =====
// Mỗi lần nhập file ERP: mã nào tồn tăng so với lần trước thì coi là hàng đã về. Phần tăng chia cho các dòng
// phiếu đặt mua đang chờ của mã đó, phiếu lập trước nhận trước. Dòng nhận đủ số đặt → đã về; chưa đủ → về một phần.
// Hàng chưa có mã khi đặt: khớp khi đã có mã (mã APP gộp vào mã ERP, hoặc trùng tên + quy cách với mã ERP trong file).
var DM_VE_TOI_DA = 200;      // số dòng "hàng đã về" ghi lại cho mỗi lần nhập (vừa một ô của sheet)
function dmDongVe(x, r) { return r.ve === 1 || x.trangThai === 'DA_VE'; }
function dmMaCua(r, c, erpKhoa) {
  var x = r.ma ? c.by[r.ma] : null, vong = 0;
  while (x && x.gop && c.by[x.gop] && vong++ < 5) x = c.by[x.gop];
  if (x && x.ng === 'ERP') return x.ma;
  // Không mã / mã APP chưa gộp: thử theo tên + quy cách (tên ERP thường là "中文" + tiếng Việt viết liền)
  var ten = s(r.ten), zh = s(r.tenZh), qc = s(r.qc), thu = [khoaLK(ten, qc)];
  if (zh) thu.push(khoaLK(zh + ten, qc), khoaLK(ten + zh, qc));
  for (var i = 0; i < thu.length; i++) if (erpKhoa[thu[i]]) return erpKhoa[thu[i]];
  return '';
}
function dmKhopVe(tang, c, erpKhoa, luc) {
  var out = { ve: [], dsDatMua: [] };
  if (!Object.keys(tang).length) return out;
  var ds = docDatMua().filter(function (x) { return !x.xoa && x.trangThai !== 'DA_VE'; });
  if (!ds.length) return out;
  ds.sort(function (a, b) { return s(a.lucTao) < s(b.lucTao) ? -1 : s(a.lucTao) > s(b.lucTao) ? 1 : 0; });
  var con = {}, ngay = luc.slice(0, 10);
  Object.keys(tang).forEach(function (k) { con[k] = tang[k]; });
  ds.forEach(function (x) {
    var doi = false;
    (x.ds || []).forEach(function (r, i) {
      if (!r || r.ve === 1) return;
      var ma = dmMaCua(r, c, erpKhoa);
      if (!ma || !(con[ma] > 0)) return;
      var sl = Number(r.sl) || 0, da = Number(r.slVe) || 0, can = Math.max(0, sl - da);
      if (!(can > 0)) return;
      var lay = Math.min(can, con[ma]);
      con[ma] = Math.round((con[ma] - lay) * 1000) / 1000;
      r.slVe = Math.round((da + lay) * 1000) / 1000; r.ngayVe = ngay;
      if (ma !== r.ma) r.maVe = ma;
      if (r.slVe >= sl) r.ve = 1;
      doi = true;
      if (out.ve.length < DM_VE_TOI_DA) out.ve.push({ id: x.id, so: x.soPhieu, ngay: x.ngay, i: i, ma: ma, ten: catChu(r.ten, 60), dv: catChu(r.dv, 12),
        sl: sl, slVe: r.slVe, them: lay, du: r.ve === 1 ? 1 : 0, kma: r.erp ? 0 : 1 });
    });
    if (!doi) return;
    // Hàng đã về tức là đã đặt: phiếu còn "chờ đặt hàng" thì chuyển sang "đã đặt hàng"; về đủ hết thì "hàng đã về"
    if ((x.ds || []).every(function (r) { return r.ve === 1; })) x.trangThai = 'DA_VE';
    else if (x.trangThai === 'CHO') x.trangThai = 'DA_DAT';
    x.capNhat = luc;
    capNhatTieuDe('DatMua');
    suaDong('DatMua', x._r, dmThanhDong(x));
    out.dsDatMua.push(sachDM(x));
  });
  return out;
}
// Nhập file kho ERP (app đã đọc file và gộp theo mã): thêm mã mới, cập nhật tồn / vị trí,
// mã không còn trong file → tồn 0 (không xoá, vì máy và lịch sử còn dùng)
function nhapKho(u, p) {
  var vao = Array.isArray(p.ds) ? p.ds : [];
  if (vao.length > KHO_TOI_DA) throw loi('KHO_NHIEU', 'File quá nhiều dòng · 行数太多 (> ' + KHO_TOI_DA + ')');
  var ds = [], theoMa = {};
  vao.forEach(function (x) {
    if (!x) return;
    var ma = maKhoHopLe(catChu(x.ma, 40).replace(/\s/g, ''));
    if (!ma || /^APP-/i.test(ma)) return;
    var ton = soHoacRong(x.ton); ton = ton === '' ? 0 : Math.round(ton * 1000) / 1000;
    var o = theoMa[ma], mn = soHoacRong(x.tonMin);
    if (o) { o.ton = Math.round((o.ton + ton) * 1000) / 1000; o.vt = o.vt.concat(sachViTri(x.vt)).slice(0, 60); if (mn !== '' && mn >= 0) o.tonMin = mn; return; }
    o = { ma: ma, ten: catChu(x.ten, 160), qc: catChu(x.qc, 200), dv: catChu(x.dv, 12), nh: catChu(x.nh, 20), ton: ton, vt: sachViTri(x.vt),
      tonMin: mn !== '' && mn >= 0 ? mn : undefined };
    if (!o.ten) o.ten = ma;
    theoMa[ma] = o; ds.push(o);
  });
  if (!ds.length) throw loi('KHO_TRONG', 'File không có linh kiện nào · 文件中没有零件');
  capNhatTieuDe('KhoLK');
  var c = khoNap(), luc = thoiGianStr(), soCu = c.all.length;
  var tk = { soMa: ds.length, moi: 0, doiTon: 0, doiTen: 0, het: 0, veLai: 0, gop: 0, giu: 0, themApp: 0, tang: 0, ve: 0 };
  // Tồn trước lần nhập này của từng mã có trong file (mã mới = 0) — để biết hàng nào tồn tăng, tức là hàng đã về
  var tonTruoc = {};
  ds.forEach(function (o) { var x = c.by[o.ma]; tonTruoc[o.ma] = x && x.ton !== '' ? Number(x.ton) || 0 : 0; });
  ds.forEach(function (o) {
    var x = c.by[o.ma];
    if (!x) {
      x = { ma: o.ma, ten: o.ten, qc: o.qc, dv: o.dv, nh: o.nh, ton: o.ton, vt: o.vt, ng: 'ERP', cf: 1, cn: luc, gc: '', gop: '', an: 0,
        tonMin: o.tonMin !== undefined ? o.tonMin : '' };
      c.by[o.ma] = x; c.all.push(x); tk.moi++;
      return;
    }
    // File có cột tồn tối thiểu thì lấy theo file; không có thì giữ số Quản lý đã nhập trong app
    if (o.tonMin !== undefined && o.tonMin !== x.tonMin) { x.tonMin = o.tonMin; x.cn = luc; }
    var doiTon = x.ton !== o.ton || JSON.stringify(x.vt) !== JSON.stringify(o.vt);
    var doiTen = x.ten !== o.ten || x.qc !== o.qc || x.dv !== o.dv || x.nh !== o.nh;
    var veLai = !x.cf;
    if (veLai) tk.veLai++; else if (doiTon) tk.doiTon++;
    if (doiTen) tk.doiTen++;
    if (!doiTon && !doiTen && !veLai) { tk.giu++; return; }
    x.ten = o.ten; x.qc = o.qc; x.dv = o.dv; x.nh = o.nh; x.ton = o.ton; x.vt = o.vt; x.ng = 'ERP'; x.cf = 1; x.cn = luc;
  });
  c.all.forEach(function (x) {
    // Mã không còn trong file (hết hàng): KHÔNG xoá — giữ mã, tên, quy cách, mục phân loại và ô kệ cũ (số lượng 0)
    if (x.ng === 'ERP' && x.cf && !theoMa[x.ma]) {
      x.cf = 0; x.ton = 0; x.vt = (x.vt || []).map(function (v) { return [v[0], v[1], 0]; }); x.cn = luc; tk.het++;
    }
  });
  // Linh kiện thêm trong app nay đã có trong file ERP (trùng tên + quy cách): gộp vào mã ERP
  var erpKhoa = {}, gop = {};
  ds.forEach(function (o) { var k = khoaLK(o.ten, o.qc); if (!erpKhoa[k]) erpKhoa[k] = o.ma; });
  c.all.forEach(function (x) {
    if (x.ng !== 'APP' || x.gop) return;
    var t = erpKhoa[khoaLK(x.ten, x.qc)];
    if (t) { x.gop = t; x.cn = luc; gop[x.ma] = t; tk.gop++; }
  });
  khoLapKhoa(c);
  // Cập nhật mã kho trên máy; linh kiện của máy chưa gắn kho thì gắn (hoặc thêm vào kho)
  var dsMayDoi = [];
  dsMay().forEach(function (m) {
    var lk = m.linhKien || [], doi = false;
    lk.forEach(function (k) { if (k.maKho && gop[k.maKho]) { k.maKho = gop[k.maKho]; doi = true; } });
    var chua = lk.filter(function (k) { return !k.maKho || !c.by[k.maKho]; });
    if (chua.length) { ganKho(chua, ghiChuThem(m.ma, u), c); doi = true; }
    if (doi) { m.capNhat = luc; suaDong('May', m._r, mayThanhDong(m)); dsMayDoi.push(sachMay(m)); }
  });
  tk.themApp = c.moi.length;
  // Hàng đã về: tồn tăng so với lần nhập trước. Khớp với các dòng của phiếu đặt mua đang chờ hàng.
  var tang = {};
  ds.forEach(function (o) { var d = Math.round((o.ton - tonTruoc[o.ma]) * 1000) / 1000; if (d > 0) tang[o.ma] = d; });
  tk.tang = Object.keys(tang).length;
  // Khớp phiếu hỏng (dòng phiếu lạ…) thì vẫn nhập kho bình thường, chỉ không đánh dấu hàng về lần này
  var khop = { ve: [], dsDatMua: [] };
  try { khop = dmKhopVe(tang, c, erpKhoa, luc); } catch (e) { console.error('dmKhopVe: ' + (e && e.message)); }
  tk.ve = khop.ve.length;
  // Ghi nhớ tồn của lần nhập này cho từng mã (12 lần gần nhất) để lần sau còn nhắc thiếu hàng, gần hết hàng.
  // Mã không có trong file lần này coi như tồn 0. Linh kiện gõ tay trong app không theo file nên không ghi.
  c.all.forEach(function (x) {
    if (x.ng !== 'ERP') return;
    x.tonCu = (x.tonCu || []).concat([x.ton === '' ? 0 : x.ton]).slice(-KHO_MOC_TOI_DA);
  });
  // Ghi lại cả trang một lần (nhanh hơn ghi từng dòng)
  var sh = trang('KhoLK'), rows = c.all.map(khoThanhDong), cot = BANG.KhoLK.length;
  var cu = Math.max(soCu, sh.getLastRow() - 1);
  while (rows.length < cu) rows.push(BANG.KhoLK.map(function () { return ''; }));
  if (rows.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1 - sh.getMaxRows() + 200);
  var dd = dinhDang('KhoLK');
  sh.getRange(2, 1, rows.length, cot).setNumberFormats(rows.map(function () { return dd; })).setValues(rows);
  var meta = docKhoMeta();
  meta.ver = verMoi(); meta.n = c.all.filter(khoHien).length;
  meta.nhap = { luc: luc, file: catChu(p.file, 120), nguoi: u.ten, soDong: Math.round(Number(p.soDong)) || 0,
    soMa: tk.soMa, moi: tk.moi, doiTon: tk.doiTon, het: tk.het, veLai: tk.veLai, gop: tk.gop, tang: tk.tang, ve: tk.ve };
  // Mốc của 12 lần nhập gần nhất, khớp thứ tự với dãy TonCu của từng mã
  meta.moc = (Array.isArray(meta.moc) ? meta.moc : []).concat([{ luc: luc, file: catChu(p.file, 60) }]).slice(-KHO_MOC_TOI_DA);
  ghiKhoMeta(meta);
  // Nhật ký: mỗi lần nhập một dòng, giữ lại hết
  capNhatTieuDe('NhapKho');
  var nkId = idMoi('NK', dsIdCo(docNhapKho()));
  themDong('NhapKho', [nkId, luc, anToan(u.ten), anToan(meta.nhap.file), meta.nhap.soDong,
    tk.soMa, tk.moi, tk.doiTon, tk.het, tk.veLai, tk.gop, meta.ver, tk.tang, khop.ve.length ? JSON.stringify(khop.ve) : '']);
  if (khop.ve.length) ghiNhatKy(u, 'HANG_VE', 'DatMua', '', '', khop.ve.length + ' dòng hàng đặt đã về (nhập ' + meta.nhap.file + ')', '');
  return { ver: meta.ver, nhap: meta.nhap, moc: meta.moc, tk: tk, ds: c.all.map(sachKho), dsMay: dsMayDoi,
    nhatKy: { id: nkId, luc: luc, nguoi: u.ten, file: meta.nhap.file, soDong: meta.nhap.soDong, soMa: tk.soMa, moi: tk.moi, doiTon: tk.doiTon,
      het: tk.het, veLai: tk.veLai, gop: tk.gop, ver: meta.ver, tang: tk.tang, ve: khop.ve },
    ve: khop.ve, dsDatMua: khop.dsDatMua };
}
// Nhập TỒN KHO AN TOÀN hàng loạt từ file (file mẫu của app, hoặc bảng dự phòng của nhà máy).
// Chỉ đặt lại cột TonMin, không đụng tới tồn thật — tồn thật chỉ đến từ file ERP.
// tonMin rỗng hoặc <= 0 nghĩa là CHƯA ĐẶT: xoá số cũ đi, khi đó linh kiện theo ngưỡng chung.
function nhapTonMin(u, p) {
  var vao = Array.isArray(p.ds) ? p.ds : [];
  if (!vao.length) throw loi('KHO_TRONG', 'File không có dòng nào · 文件中没有数据');
  if (vao.length > KHO_TOI_DA) throw loi('KHO_NHIEU', 'File quá nhiều dòng · 行数太多 (> ' + KHO_TOI_DA + ')');
  var muon = {}, moTa = {}, thu = 0;
  vao.forEach(function (o) {
    var ma = maKhoHopLe(catChu(o && o.ma, 40).replace(/\s/g, ''));
    if (!ma || muon[ma] !== undefined) return;
    var mn = soHoacRong(o.tonMin);
    muon[ma] = mn === '' || !(mn > 0) ? '' : Math.round(mn * 1000) / 1000;
    moTa[ma] = { ten: catChu(o.ten, 160), qc: catChu(o.qc, 200), dv: catChu(o.dv, 12), bo: o.bo === true };
    thu++;
  });
  if (!thu) throw loi('KHO_TRONG', 'File không có mã linh kiện nào · 文件中没有零件编码');
  capNhatTieuDe('KhoLK');
  var all = docKho(), tk = { soMa: thu, dat: 0, xoa: 0, giu: 0, them: 0, moTa: 0, bo: 0, dungLai: 0, khongThay: 0 }, thay = {}, luc = thoiGianStr();
  // coBo = file có cột "Bỏ theo dõi": khi đó cột đó là trạng thái, ô trống nghĩa là dùng lại
  var coBo = p.coBo === true;
  all.forEach(function (x) {
    if (muon[x.ma] === undefined) return;
    thay[x.ma] = 1;
    var m = moTa[x.ma], doi = false;
    // Quy cách / đơn vị: chỉ điền khi kho đang để trống, không ghi đè số liệu từ ERP
    if (!x.qc && m.qc && m.qc !== x.ma) { x.qc = m.qc; doi = true; tk.moTa++; }
    if (!x.dv && m.dv) { x.dv = m.dv; doi = true; }
    if (coBo && !!x.an !== m.bo) { x.an = m.bo ? 1 : 0; doi = true; if (m.bo) tk.bo++; else tk.dungLai++; }
    var moi = m.bo && coBo ? '' : muon[x.ma];
    if (String(x.tonMin) !== String(moi)) {
      if (moi === '') tk.xoa++; else tk.dat++;
      x.tonMin = moi; doi = true;
    } else if (!doi) { tk.giu++; return; }
    x.cn = luc;
  });
  // Mã chưa có trong kho: file ERP chỉ xuất dòng CÒN TỒN, nên thứ đã hết sạch thường không có trong đó.
  // Thêm vào kho với tồn 0 (ConFile = 0: ngoài file ERP) để còn nhắc mua; lần nhập ERP sau có hàng thì tự cập nhật.
  var thieu = [], themMoi = p.themMoi !== false;
  Object.keys(muon).forEach(function (ma) {
    if (thay[ma]) return;
    thieu.push(ma);
    var m = moTa[ma];
    if (!themMoi || muon[ma] === '' || (coBo && m.bo)) return;
    all.push({ ma: ma, ten: m.ten || ma, qc: m.qc && m.qc !== ma ? m.qc : '', dv: m.dv, nh: '', ton: 0, vt: [], ng: 'ERP', cf: 0, cn: luc,
      gc: 'Thêm từ file tồn an toàn · 从安全库存文件添加', gop: '', an: 0, tonMin: muon[ma], tonCu: [] });
    tk.them++;
  });
  tk.khongThay = thieu.length;
  if (tk.dat || tk.xoa || tk.them || tk.moTa || tk.bo || tk.dungLai) {
    var sh = trang('KhoLK'), rows = all.map(khoThanhDong), dd = dinhDang('KhoLK');
    if (rows.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1 - sh.getMaxRows() + 200);
    if (rows.length) sh.getRange(2, 1, rows.length, BANG.KhoLK.length).setNumberFormats(rows.map(function () { return dd; })).setValues(rows);
    var meta = docKhoMeta();
    meta.ver = verMoi(); meta.n = all.filter(khoHien).length;
    ghiKhoMeta(meta);
  }
  ghiNhatKy(u, 'NHAP_TON_AN_TOAN', 'KhoLK', '', catChu(p.file, 120),
    tk.dat + ' đặt · ' + tk.xoa + ' xoá · ' + tk.them + ' thêm mới · ' + tk.bo + ' bỏ theo dõi · ' + tk.moTa + ' thêm quy cách · '
    + tk.khongThay + ' không có trong kho', '');
  return { ver: docKhoMeta().ver, tk: tk, thieu: thieu.slice(0, 300), ds: all.map(sachKho) };
}
// Ngưỡng chung "gần hết hàng" (mặc định 1): dùng cho linh kiện chưa đặt tồn tối thiểu riêng
function luuKhoCfg(u, p) {
  var c = docCaiDat(), truoc = { khoGanHet: c.khoGanHet, khoPhanTram: c.khoPhanTram }, doi = false;
  if (p.ganHet !== undefined) {
    var n = soHoacRong(p.ganHet);
    if (n === '' || !(n >= 0 && n <= 1000)) throw loi('SO_SAI', 'Ngưỡng gần hết phải từ 0 đến 1000 · 临界库存须在0–1000之间');
    c.khoGanHet = n; doi = true;
  }
  if (p.phanTram !== undefined) {
    var pt = soHoacRong(p.phanTram);
    if (pt === '' || !(pt >= 1 && pt <= 100)) throw loi('SO_SAI', 'Phần trăm phải từ 1 đến 100 · 百分比须在1–100之间');
    c.khoPhanTram = Math.round(pt * 10) / 10; doi = true;
  }
  if (!doi) throw loi('SO_SAI', 'Không có gì để lưu · 没有要保存的内容');
  ghiCaiDat(c);
  ghiNhatKy(u, 'SUA_NGUONG_KHO', 'CaiDat', 'kho', truoc, { khoGanHet: c.khoGanHet, khoPhanTram: c.khoPhanTram }, '');
  return { caiDat: { khoGanHet: c.khoGanHet, khoPhanTram: c.khoPhanTram } };
}
// Sửa / ẩn linh kiện thêm trong app (linh kiện từ ERP thì sửa trong ERP rồi nhập lại file)
function luuKho(u, p) {
  var ma = s(p.ma), x = docKho().filter(function (r) { return r.ma === ma; })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  // Tồn tối thiểu và bỏ theo dõi đặt được cho mọi linh kiện; tên / quy cách / đơn vị của linh kiện ERP thì sửa trong ERP
  var chiMinAn = p.ten === undefined && p.qc === undefined && p.dv === undefined;   // tồn an toàn, bỏ theo dõi, mục phân loại, tên song ngữ
  if (x.ng !== 'APP' && !chiMinAn) throw loi('KHO_ERP', 'Linh kiện từ file ERP · ERP零件');
  capNhatTieuDe('KhoLK');
  if (p.tonMin !== undefined) {
    var mn = soHoacRong(p.tonMin);
    if (mn !== '' && !(mn >= 0 && mn <= 1e9)) throw loi('SO_SAI', 'Tồn tối thiểu không hợp lệ');
    if (mn !== x.tonMin) ghiNhatKy(u, 'SUA_TON_MIN', 'KhoLK', x.ma, { tonMin: x.tonMin }, { tonMin: mn }, '');
    x.tonMin = mn;
  }
  if (p.ten !== undefined) { var ten = catChu(p.ten, 160); if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên · 请输入名称'); x.ten = ten; }
  if (p.qc !== undefined) x.qc = catChu(p.qc, 200);
  if (p.dv !== undefined) x.dv = catChu(p.dv, 12);
  if (p.tenVi !== undefined || p.tenZh !== undefined) {
    var cuTen = { tenVi: x.tenVi, tenZh: x.tenZh };
    if (p.tenVi !== undefined) x.tenVi = catChu(p.tenVi, 160);
    if (p.tenZh !== undefined) x.tenZh = catChu(p.tenZh, 160);
    ghiNhatKy(u, 'SUA_TEN_LK', 'KhoLK', x.ma, cuTen, { tenVi: x.tenVi, tenZh: x.tenZh }, '');
  }
  if (p.loai !== undefined) {
    var lo = khoLoaiHopLe(p.loai);
    if (s(p.loai) && !lo) throw loi('SAI_LOAI', 'Mục phân loại không hợp lệ · 分类无效');
    if (lo !== x.loai) ghiNhatKy(u, 'SUA_LOAI_LK', 'KhoLK', x.ma, { loai: x.loai }, { loai: lo }, '');
    x.loai = lo;
  }
  if (p.an !== undefined && !!x.an !== !!p.an) {
    x.an = p.an ? 1 : 0;
    ghiNhatKy(u, p.an ? 'BO_THEO_DOI_LK' : 'DUNG_LAI_LK', 'KhoLK', x.ma, '', x.ten, catChu(p.lyDo, 200));
  }
  x.cn = thoiGianStr();
  suaDong('KhoLK', x._r, khoThanhDong(x));
  var meta = docKhoMeta(), truoc = meta.ver || '';
  meta.ver = verMoi();
  meta.n = docKho().filter(khoHien).length;
  ghiKhoMeta(meta);
  return { kho: { ver: meta.ver, truoc: truoc, n: meta.n, ds: [sachKho(x)] } };
}

// Đưa cả loạt mã vào một mục phân loại (vd danh sách linh kiện máy in của nhà máy). loai trống = trả về tự xếp.
// Mã không có trong kho thì bỏ qua, báo lại số lượng.
var KHO_LOAI_TOI_DA = 3000;
function khoDatLoai(u, p) {
  var lo = khoLoaiHopLe(p.loai);
  if (s(p.loai) && !lo) throw loi('SAI_LOAI', 'Mục phân loại không hợp lệ · 分类无效');
  var vao = Array.isArray(p.ds) ? p.ds : [];
  if (!vao.length) throw loi('KHO_TRONG', 'Danh sách không có mã nào · 清单中没有编码');
  if (vao.length > KHO_LOAI_TOI_DA) throw loi('KHO_NHIEU', 'Danh sách quá dài · 清单太长 (> ' + KHO_LOAI_TOI_DA + ')');
  var muon = {}, soMuon = 0;
  vao.forEach(function (v) { var ma = maKhoHopLe(catChu(v, 40).replace(/\s/g, '')); if (ma && !muon[ma]) { muon[ma] = 1; soMuon++; } });
  capNhatTieuDe('KhoLK');
  var all = docKho(), doi = [], thay = 0;
  all.forEach(function (x) {
    if (!muon[x.ma]) return;
    thay++;
    if (x.loai !== lo) { x.loai = lo; doi.push(x); }
  });
  if (doi.length) {
    // Chỉ ghi lại cột Loai một lần cho cả trang (nhanh hơn sửa từng dòng)
    var sh = trang('KhoLK'), cot = BANG.KhoLK.indexOf('Loai') + 1, n = sh.getLastRow() - 1;
    var rg = sh.getRange(2, cot, n, 1), v = rg.getValues();
    doi.forEach(function (x) { if (v[x._r - 2]) v[x._r - 2][0] = x.loai; });
    rg.setValues(v);
  }
  var meta = docKhoMeta(), truoc = meta.ver || '';
  if (doi.length) { meta.ver = verMoi(); meta.n = all.filter(khoHien).length; ghiKhoMeta(meta); }
  ghiNhatKy(u, 'DAT_LOAI_LK', 'KhoLK', '', '', (lo || 'tự xếp') + ' · ' + doi.length + ' mã', catChu(p.file, 120));
  return { kho: doi.length ? { ver: meta.ver, truoc: truoc, n: meta.n, ds: doi.map(sachKho) } : null,
    tk: { doi: doi.length, giu: thay - doi.length, khongCo: soMuon - thay } };
}

// Tên song ngữ cho cả loạt mã (nhập từ file): ds = [{ma, vi, zh}]. Lưu ở hai cột TenVi / TenZh riêng,
// nhập file ERP sau không ghi đè. Trường nào không gửi thì giữ nguyên; gửi chuỗi trống là xoá (về tên ERP).
function khoDatTen(u, p) {
  var vao = Array.isArray(p.ds) ? p.ds : [];
  if (!vao.length) throw loi('KHO_TRONG', 'Danh sách không có mã nào · 清单中没有编码');
  if (vao.length > KHO_LOAI_TOI_DA) throw loi('KHO_NHIEU', 'Danh sách quá dài · 清单太长 (> ' + KHO_LOAI_TOI_DA + ')');
  var muon = {}, soMuon = 0;
  vao.forEach(function (o) {
    if (!o) return;
    var ma = maKhoHopLe(catChu(o.ma, 40).replace(/\s/g, ''));
    if (!ma || muon[ma]) return;
    muon[ma] = { vi: o.vi === undefined || o.vi === null ? undefined : catChu(o.vi, 160), zh: o.zh === undefined || o.zh === null ? undefined : catChu(o.zh, 160) };
    soMuon++;
  });
  capNhatTieuDe('KhoLK');
  var all = docKho(), doi = [], thay = 0;
  all.forEach(function (x) {
    var m = muon[x.ma];
    if (!m) return;
    thay++;
    var d = false;
    if (m.vi !== undefined && m.vi !== x.tenVi) { x.tenVi = m.vi; d = true; }
    if (m.zh !== undefined && m.zh !== x.tenZh) { x.tenZh = m.zh; d = true; }
    if (d) doi.push(x);
  });
  if (doi.length) {
    // Ghi lại hai cột TenVi / TenZh một lần cho cả trang
    var sh = trang('KhoLK'), cot = BANG.KhoLK.indexOf('TenVi') + 1, n = sh.getLastRow() - 1;
    var rg = sh.getRange(2, cot, n, 2), v = rg.getValues();
    doi.forEach(function (x) { if (v[x._r - 2]) { v[x._r - 2][0] = anToan(x.tenVi || ''); v[x._r - 2][1] = anToan(x.tenZh || ''); } });
    rg.setValues(v);
  }
  var meta = docKhoMeta(), truoc = meta.ver || '';
  if (doi.length) { meta.ver = verMoi(); meta.n = all.filter(khoHien).length; ghiKhoMeta(meta); }
  ghiNhatKy(u, 'DAT_TEN_LK', 'KhoLK', '', '', doi.length + ' mã', catChu(p.file, 120));
  return { kho: doi.length ? { ver: meta.ver, truoc: truoc, n: meta.n, ds: doi.map(sachKho) } : null,
    tk: { doi: doi.length, giu: thay - doi.length, khongCo: soMuon - thay } };
}

// ===================== Người dùng =====================
function luuNguoiDung(u, p) {
  var ten = catChu(p.ten, 60);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên · 请输入名称');
  var vai = s(p.vaiTro);
  if (!VAI_TRO[vai]) throw loi('VAI_TRO_SAI', 'Vai trò không hợp lệ');
  var email = s(p.email).slice(0, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw loi('EMAIL_SAI', 'Email không hợp lệ');
  var ds = dsNguoiDung(), x = null;
  if (p.id) {
    x = ds.filter(function (d) { return d.id === s(p.id); })[0];
    if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  }
  var pin = s(p.pin);
  if (!x && !pin) throw loi('THIEU_PIN', 'Chưa nhập PIN');
  if (pin && !/^\d{6}$/.test(pin)) throw loi('PIN_6_SO', 'PIN phải đủ 6 số');
  var hash = pin ? bamPin(pin) : x.pinHash;
  // Không kiểm tra PIN trùng: báo "PIN đã có người dùng" sẽ làm lộ PIN của người khác. Đăng nhập dùng mã nhân viên + PIN.
  var maNV = s(p.maNV) ? maNVHopLe(p.maNV) : '';
  if (s(p.maNV) && !maNV) throw loi('MA_NV_SAI', 'Mã nhân viên chỉ gồm chữ, số, dấu . _ -');
  if (maNV && ds.some(function (d) { return d.maNV === maNV && (!x || d.id !== x.id); })) throw loi('MA_NV_TRUNG', maNV);
  var hoatDong = p.hoatDong !== false;
  if (x && x.vaiTro === 'admin' && (vai !== 'admin' || !hoatDong)) {
    var con = ds.filter(function (d) { return d.vaiTro === 'admin' && d.hoatDong && d.id !== x.id; }).length;
    if (!con) throw loi('ADMIN_CUOI', 'Phải còn ít nhất một Quản trị');
  }
  var moi = !x;
  if (moi) {
    var n = 0;
    ds.forEach(function (d) { var k = /^U(\d+)$/.exec(d.id); if (k) n = Math.max(n, Number(k[1])); });
    var t = String(n + 1); while (t.length < 3) t = '0' + t;
    x = { id: 'U' + t, ngayTao: thoiGianStr() };
    if (!maNV) {
      var k = 0;
      ds.forEach(function (d) { var q = /^NV(\d+)$/.exec(d.maNV); if (q) k = Math.max(k, Number(q[1])); });
      do { k++; maNV = 'NV' + ('00' + k).slice(-3); } while (ds.some(function (d) { return d.maNV === maNV; }));
    }
  }
  capNhatTieuDe('NguoiDung');
  x._hd = x.hoatDong;
  x.ten = ten; x.vaiTro = vai; x.pinHash = hash; x.email = email; x.hoatDong = hoatDong;
  if (maNV) x.maNV = maNV;
  if (p.tenZh !== undefined) x.tenZh = catChu(p.tenZh, 60);
  if (p.maThe !== undefined) x.maThe = catChu(p.maThe, 30);
  if (p.boPhan !== undefined) x.boPhan = catChu(p.boPhan, 60);
  if (p.boPhanZh !== undefined) x.boPhanZh = catChu(p.boPhanZh, 60);
  if (p.chucVu !== undefined) x.chucVu = catChu(p.chucVu, 60);
  if (p.quyen !== undefined) x.quyen = quyenSach(p.quyen);
  var doiHD = !moi && x._hd !== x.hoatDong;
  if (moi) themDong('NguoiDung', ndThanhDong(x)); else suaDong('NguoiDung', x._r, ndThanhDong(x));
  // v2.107: khoá / mở lại tài khoản thì ghi ngày nghỉ cho người nối trong danh sách điểm danh ngay hôm nay
  if (doiHD) try { ddNguoiGui(docCaiDat().ddNguoi); } catch (e) { /* lần tải dữ liệu sau sẽ ghi */ }
  return { user: congKhaiAdmin(x) };
}
function doiPin(u, p) {
  if (bamPin(s(p.cu)) !== u.pinHash) throw loi('PIN_CU_SAI', 'PIN cũ không đúng');
  var moi = s(p.moi);
  if (!/^\d{6}$/.test(moi)) throw loi('PIN_6_SO', 'PIN phải đủ 6 số');
  u.pinHash = bamPin(moi);
  suaDong('NguoiDung', u._r, ndThanhDong(u));
  return { token: taoToken(u) };
}

// ===================== Số điện =====================
// Kỳ ghi cố định: ngày 10, ngày 20 và ngày cuối tháng (28/29/30/31).
function cuoiThang(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function ngayKy(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
function laKy(d) {
  if (!hopLeNgay(d)) return false;
  var y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)), n = Number(d.slice(8, 10));
  return n === 10 || n === 20 || n === cuoiThang(y, m);
}
function kyHienTai(homNay) {
  var y = Number(homNay.slice(0, 4)), m = Number(homNay.slice(5, 7)), n = Number(homNay.slice(8, 10)), c = cuoiThang(y, m);
  if (n >= c) return ngayKy(y, m, c);
  if (n >= 20) return ngayKy(y, m, 20);
  if (n >= 10) return ngayKy(y, m, 10);
  var py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
  return ngayKy(py, pm, cuoiThang(py, pm));
}
function kyTruoc(k) {
  var y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7)), n = Number(k.slice(8, 10));
  if (n === 20) return ngayKy(y, m, 10);
  if (n === 10) { var py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; return ngayKy(py, pm, cuoiThang(py, pm)); }
  return ngayKy(y, m, 20);
}

function kyTiep(k) {
  var y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7)), n = Number(k.slice(8, 10));
  if (n === 10) return ngayKy(y, m, 20);
  if (n === 20) return ngayKy(y, m, cuoiThang(y, m));
  return m === 12 ? ngayKy(y + 1, 1, 10) : ngayKy(y, m + 1, 10);
}

// Loại công tơ: cao (cao áp, nhiều mã OBIS) · ha (tủ tổng hạ áp, cộng vào tổng hạ áp) · nhanh (công tơ nhánh sau tủ)
// · nuoc (đồng hồ nước, m³; ghi cùng 3 kỳ, không cộng vào điện)
var LOAI_CT = ['cao', 'ha', 'nhanh', 'nuoc'];
function loaiCT(v) { v = s(v); return LOAI_CT.indexOf(v) >= 0 ? v : 'cao'; }
function phanTram(v) { var x = soHoacRong(v); return x === '' || !(x > 0) || x > 10000 ? '' : Math.round(x * 10) / 10; }
function soChuSoHopLe(v) { var n = Math.round(Number(v)); return n >= 3 && n <= 12 ? n : ''; }
function ctTuDong(r, i) {
  return {
    ma: s(r[0]), ten: s(r[1]), soCongTo: s(r[2]), viTri: s(r[3]), heSo: Number(r[4]) || 1,
    thongSo: s(r[5]) ? s(r[5]).split(',').map(function (x) { return x.trim(); }).filter(Boolean) : [],
    hoatDong: hd(r[6]), ghiChu: s(r[7]), capNhat: tgStr(r[8]), loai: loaiCT(r[9]),
    cha: s(r[10]).toUpperCase(), nhom: s(r[11]), nguongTang: phanTram(r[12]), nguongGiam: phanTram(r[13]),
    soChuSo: soChuSoHopLe(r[14]), batBuocAnh: s(r[15]) === '1' ? 1 : 0, _r: i + 2
  };
}
function ctThanhDong(m) {
  return [m.ma, anToan(m.ten), anToan(m.soCongTo), anToan(m.viTri), m.heSo, (m.thongSo || []).join(','), m.hoatDong ? 1 : 0, anToan(m.ghiChu || ''),
    m.capNhat, m.loai, m.cha || '', anToan(m.nhom || ''), m.nguongTang === '' || m.nguongTang === undefined ? '' : String(m.nguongTang),
    m.nguongGiam === '' || m.nguongGiam === undefined ? '' : String(m.nguongGiam), m.soChuSo ? String(m.soChuSo) : '', m.batBuocAnh ? '1' : ''];
}
// Trang tạo từ bản cũ thiếu cột mới ở cuối: ghi lại dòng tiêu đề
function capNhatTieuDe(ten) {
  if (DA_TIEU_DE[ten]) return;
  DA_TIEU_DE[ten] = 1;
  var sh = trang(ten), cot = BANG[ten], h = sh.getRange(1, 1, 1, cot.length).getValues()[0], sai = [];
  cot.forEach(function (c, i) { if (s(h[i]) !== c) sai.push(i); });
  if (!sai.length) return;
  sh.getRange(1, 1, 1, cot.length).setValues([cot]).setFontWeight('bold').setBackground('#16211F').setFontColor('#FFFFFF');
  sai.forEach(function (i) { sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat(dinhDangCot(ten, cot[i])); });
}
function dsCongTo() { return docTho('CongTo').map(ctTuDong).filter(function (m) { return m.ma; }); }
function sachCT(m) {
  return { ma: m.ma, ten: m.ten, soCongTo: m.soCongTo, viTri: m.viTri, heSo: m.heSo, thongSo: m.thongSo,
    hoatDong: m.hoatDong, ghiChu: m.ghiChu, capNhat: m.capNhat, loai: m.loai, cha: m.cha || '', nhom: m.nhom || '',
    nguongTang: m.nguongTang, nguongGiam: m.nguongGiam, soChuSo: m.soChuSo, batBuocAnh: m.batBuocAnh };
}
function csTuDong(r, i) {
  return {
    id: s(r[0]), ky: ngayStr(r[1]), ma: s(r[2]), giaTri: docJson(r[3], {}) || {}, nguoi: s(r[4]), thoiGian: tgStr(r[5]), ghiChu: s(r[6]),
    uid: s(r[7]), trangThai: s(r[8]) || 'OK', opId: s(r[9]), suaLuc: tgStr(r[10]),
    tieuThu: docJson(r[14], null), lucGhi: tgStr(r[15]), anh: docJson(r[16], []) || [], ngoaiLe: docJson(r[17], null),
    nguoiSua: s(r[18]), nguon: s(r[19]), _r: i + 2
  };
}
// Mã chính của một lần ghi (để đưa ra các cột KyTruoc / CSTruoc / TieuThuKy đọc được trên sheet)
function maChinhCS(x) { var g = x.giaTri || {}; return g['1.8.0'] !== undefined ? '1.8.0' : Object.keys(g)[0]; }
function csThanhDong(x) {
  var mc = maChinhCS(x), c = (x.tieuThu || {})[mc] || null;
  return [x.id, x.ky, x.ma, JSON.stringify(x.giaTri), anToan(x.nguoi), x.thoiGian, anToan(x.ghiChu || ''), x.uid, x.trangThai, x.opId || '', x.suaLuc || '',
    c ? c.ky0 : '', c && c.cs0 !== undefined ? c.cs0 : '', c && typeof c.tt === 'number' ? c.tt : '',
    x.tieuThu ? JSON.stringify(x.tieuThu) : '', x.lucGhi || '', x.anh && x.anh.length ? JSON.stringify(x.anh) : '',
    x.ngoaiLe ? JSON.stringify(x.ngoaiLe) : '', anToan(x.nguoiSua || ''), x.nguon || ''];
}
function docChiSo() { return docTho('ChiSo').map(csTuDong).filter(function (x) { return x.id && x.ma && x.ky; }); }
// Phiên bản của một bản ghi: đổi mỗi khi sửa (dùng để phát hiện xung đột khi gửi lại từ máy đang offline)
function verCS(x) {
  var t = JSON.stringify(x.giaTri) + '|' + x.trangThai + '|' + (x.suaLuc || x.thoiGian), h = 0;
  for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return (x.suaLuc || x.thoiGian) + '#' + (h >>> 0).toString(36);
}
function sachCS(x) {
  return { id: x.id, ver: verCS(x), ky: x.ky, ma: x.ma, giaTri: x.giaTri, nguoi: x.nguoi, thoiGian: x.thoiGian, ghiChu: x.ghiChu,
    uid: x.uid, trangThai: x.trangThai, suaLuc: x.suaLuc, tieuThu: x.tieuThu || null, lucGhi: x.lucGhi || '',
    anh: x.anh || [], ngoaiLe: x.ngoaiLe || null, nguoiSua: x.nguoiSua || '', nguon: x.nguon || '' };
}
function docThongSo() {
  var t = PropertiesService.getScriptProperties().getProperty('THONG_SO');
  try { var a = JSON.parse(t || 'null'); if (a && a.length) return a; } catch (e) { /* dùng mặc định */ }
  return THONG_SO_MAC_DINH.map(function (x) { return { ma: x.ma, ten: x.ten, zh: x.zh, dv: x.dv, tich: x.tich }; });
}
// Công tơ hạ áp / nhánh / nước chỉ có một chỉ số (lưu dưới mã 1.8.0); cao áp dùng danh sách thông số
function thongSoCua(ct, ts) {
  if (ct.loai !== 'cao') return ['1.8.0'];
  var tatCa = (ts || docThongSo()).map(function (x) { return x.ma; });
  return ct.thongSo.length ? ct.thongSo.filter(function (m) { return tatCa.indexOf(m) >= 0; }) : tatCa;
}
// Các mã cộng dồn (dùng để tính tiêu thụ)
function maTich(ct, ts) {
  ts = ts || docThongSo();
  var tich = {};
  ts.forEach(function (x) { tich[x.ma] = x.tich !== false; });
  return thongSoCua(ct, ts).filter(function (m) { return ct.loai !== 'cao' || tich[m] !== false; });
}
function maChinhCT(ct, ts) { var a = maTich(ct, ts); return a.indexOf('1.8.0') >= 0 ? '1.8.0' : a[0]; }
function r3(v) { return Math.round(v * 1000) / 1000; }
// Số kỳ chuẩn (10, 20, cuối tháng) nằm giữa hai kỳ, không tính hai đầu
function soKyGiua(a, b) { var n = 0, k = kyTiep(a), g = 0; while (k < b && g++ < 1200) { n++; k = kyTiep(k); } return n; }

// ----- Tính tiêu thụ -----
// Tiêu thụ kỳ = (chỉ số kỳ này − chỉ số lần ghi hợp lệ gần nhất trước đó) × hệ số nhân.
// Kỳ đầu tháng lấy số cuối tháng trước (là lần ghi gần nhất). Kỳ trước bị thiếu thì tính gộp và ghi gop = số kỳ thiếu.
// Ngoại lệ chỉ số giảm: THAY_CT (thay công tơ: (số cuối công tơ cũ − kỳ trước) + (kỳ này − số đầu công tơ mới)),
// QUAY_VONG (công tơ quay về 0: (10^số chữ số − kỳ trước) + kỳ này), KHAC (lấy làm mốc mới, kỳ này không tính).
// truoc: các lần ghi trạng thái OK trước kỳ này, sắp theo kỳ tăng dần. giuHeSo: dùng lại hệ số đã lưu ở lần tính trước.
function tinhMotKy(ct, x, truoc, giuHeSo, ts) {
  var out = {}, g = (x.ngoaiLe && x.ngoaiLe.giam) || null;
  maTich(ct, ts).forEach(function (code) {
    var cur = x.giaTri[code];
    if (cur === undefined || cur === '' || cur === null) return;
    var prev = null;
    for (var i = truoc.length - 1; i >= 0; i--) if (truoc[i].giaTri && truoc[i].giaTri[code] !== undefined) { prev = truoc[i]; break; }
    if (!prev) return;                        // lần ghi đầu tiên: chỉ là mốc
    var p0 = Number(prev.giaTri[code]), c = Number(cur), cu = x.tieuThu && x.tieuThu[code];
    var hs = giuHeSo && cu && cu.heSo ? cu.heSo : ct.heSo;
    var o = { cs0: p0, ky0: prev.ky, ngay: soNgay(x.ky, prev.ky), gop: soKyGiua(prev.ky, x.ky), heSo: hs, cach: 'THUONG' };
    var raw = c - p0;
    if (raw < 0 && g) {
      if (g.loai === 'THAY_CT' && g.csCuCuoi && g.csMoiDau && g.csCuCuoi[code] !== undefined && g.csMoiDau[code] !== undefined) {
        raw = (Number(g.csCuCuoi[code]) - p0) + (c - Number(g.csMoiDau[code])); o.cach = 'THAY_CT';
      } else if (g.loai === 'QUAY_VONG' && ct.soChuSo) {
        raw = (Math.pow(10, ct.soChuSo) - p0) + c; o.cach = 'QUAY_VONG';
      } else if (g.loai === 'KHAC') {
        o.cach = 'MOC'; o.raw = null; o.tt = null; out[code] = o; return;
      }
    }
    o.raw = r3(raw); o.tt = r3(raw * hs);
    if (raw < 0) o.am = 1;                    // số cũ chưa xử lý ngoại lệ: không cộng vào tổng
    out[code] = o;
  });
  return out;
}
function theoKy(a, b) { return a.ky > b.ky ? 1 : a.ky < b.ky ? -1 : (a.thoiGian > b.thoiGian ? 1 : -1); }
// Tính lại mọi kỳ của một công tơ. Trả các bản ghi có tiêu thụ thay đổi.
// opt.heSoMoi: dùng hệ số hiện tại cho các kỳ chưa khoá (khi sửa hệ số nhân của công tơ)
function tinhLaiCT(ct, ds, opt, ts) {
  opt = opt || {};
  var arr = ds.filter(function (x) { return x.ma === ct.ma && x.trangThai !== 'HUY'; }).sort(theoKy);
  var ok = [], doi = [];
  arr.forEach(function (x) {
    var cu = JSON.stringify(x.tieuThu || null);
    var giu = !(opt.heSoMoi && !(opt.khoaDen && x.ky <= opt.khoaDen));
    x.tieuThu = tinhMotKy(ct, x, ok, giu, ts);
    if (JSON.stringify(x.tieuThu) !== cu) doi.push(x);
    if (x.trangThai === 'OK') ok.push(x);
  });
  return doi;
}
// So tiêu thụ bình quân ngày với 3 lần ghi hợp lệ trước đó (cùng mã). Trả {pct, tb (bình quân ngày)} hoặc null
function soSanhBinhQuan(x, truoc, code) {
  var t = x.tieuThu && x.tieuThu[code];
  if (!t || typeof t.tt !== 'number' || !(t.ngay > 0) || t.am) return null;
  var h = truoc.slice(-3).map(function (y) { return y.tieuThu && y.tieuThu[code]; })
    .filter(function (d) { return d && typeof d.tt === 'number' && d.ngay > 0 && !d.am && d.tt >= 0; });
  if (!h.length) return null;
  var tb = h.reduce(function (a, d) { return a + d.tt / d.ngay; }, 0) / h.length;
  if (!(tb > 0)) return null;
  return { pct: Math.round((t.tt / t.ngay / tb - 1) * 1000) / 10, tb: r3(tb) };
}
function nguongCua(ct) {
  var c = docCaiDat();
  return { tang: ct.nguongTang !== '' && ct.nguongTang !== undefined ? ct.nguongTang : c.nguongTang,
    giam: ct.nguongGiam !== '' && ct.nguongGiam !== undefined ? ct.nguongGiam : c.nguongGiam };
}

// ----- Khoá kỳ -----
// KHOA_KY = {den: kỳ đã khoá gần nhất, luc, nguoi}. Mọi kỳ từ "den" trở về trước đều đã khoá.
function docKhoaKy() {
  var o = docJson(PropertiesService.getScriptProperties().getProperty('KHOA_KY'), null);
  return o && typeof o === 'object' ? { den: ngayStr(o.den), luc: s(o.luc), nguoi: s(o.nguoi) } : { den: '', luc: '', nguoi: '' };
}
function ghiKhoaKy(o) { PropertiesService.getScriptProperties().setProperty('KHOA_KY', JSON.stringify(o)); }
function daKhoaKy(ky, khoa) { khoa = khoa || docKhoaKy(); return !!(khoa.den && ky <= khoa.den); }

// ----- Nhật ký sửa đổi -----
function catJson(o) { if (o === null || o === undefined || o === '') return ''; var t = JSON.stringify(o); return t.length > 45000 ? t.slice(0, 45000) + '…' : t; }
function ghiNhatKy(u, hanhDong, bang, khoa, truoc, sau, lyDo) {
  capNhatTieuDe('NhatKy');
  themDong('NhatKy', ['NK' + Utilities.formatDate(bayGio(), TZ, 'yyMMddHHmmss') + Math.floor(100 + Math.random() * 900), thoiGianStr(),
    u ? u.id : '', anToan(u ? u.ten : 'Hệ thống'), hanhDong, bang, anToan(s(khoa)), catJson(truoc), catJson(sau), anToan(catChu(lyDo, 300))]);
}
function docNhatKy(p) {
  var lim = Math.min(500, Math.max(1, Math.round(Number(p.lim)) || 100)), bang = s(p.bang), khoa = s(p.khoa);
  var rows = docTho('NhatKy').filter(function (r) { return s(r[0]) && (!bang || s(r[5]) === bang) && (!khoa || s(r[6]).indexOf(khoa) === 0); });
  return { ds: rows.slice(-lim).reverse().map(function (r) {
    return { id: s(r[0]), luc: tgStr(r[1]), uid: s(r[2]), nguoi: s(r[3]), hanhDong: s(r[4]), bang: s(r[5]), khoa: s(r[6]),
      truoc: docJson(r[7], s(r[7])), sau: docJson(r[8], s(r[8])), lyDo: s(r[9]) };
  }) };
}

// ----- Ảnh công tơ / ảnh bảo dưỡng: đọc qua máy chủ (file Drive để riêng tư) -----
// Trả dataURL của ảnh, hoặc '' nếu không có / không nằm trong thư mục ảnh của app
// (không cho đọc file Drive khác của chủ sheet)
function docAnhTep(id, fid) {
  id = s(id);
  if (!/^[A-Za-z0-9_-]{10,80}$/.test(id)) return '';
  var f;
  try { f = DriveApp.getFileById(id); } catch (e) { return ''; }
  var ok = false, it = f.getParents();
  while (it.hasNext()) { if (it.next().getId() === fid) { ok = true; break; } }
  if (!ok) return '';
  var b = f.getBlob();
  return 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
}
function docAnh(p) {
  var d = docAnhTep(p.id, anhFolder().getId());
  if (!d) throw loi('KHONG_CO', 'Không tìm thấy ảnh · 找不到照片');
  return { id: s(p.id), data: d };
}
// Nhiều ảnh trong một lần gọi (v2.76): mỗi lần gọi máy chủ mất ~1 giây dù ảnh nhỏ, gộp lại cho danh sách có ảnh.
// Quá ~4 MB thì dừng, phần còn lại trả trong "con" để app gọi tiếp.
var ANH_LO_TOI_DA = 30, ANH_LO_KICH_THUOC = 4000000;
function docNhieuAnh(p) {
  var ids = Array.isArray(p.ids) ? p.ids.slice(0, ANH_LO_TOI_DA) : [], fid = anhFolder().getId(), ds = [], mat = [], con = [], tong = 0;
  ids.forEach(function (id) {
    id = s(id);
    if (!id) return;
    if (tong >= ANH_LO_KICH_THUOC) { con.push(id); return; }
    var d = docAnhTep(id, fid);
    if (!d) { mat.push(id); return; }
    tong += d.length;
    ds.push({ id: id, data: d });
  });
  return { ds: ds, mat: mat, con: con };
}
function sachAnhCS(anh, tenGoc) {
  var out = [];
  (Array.isArray(anh) ? anh : []).slice(0, 3).forEach(function (a, i) {
    if (!a) return;
    if (a.data && String(a.data).indexOf('data:') === 0) {
      var r = luuAnhDrive(a.data, tenGoc + '_' + (i + 1) + '.jpg');
      if (r) out.push({ id: r.id });
    } else if (a.id && /^[A-Za-z0-9_-]{10,80}$/.test(s(a.id))) out.push({ id: s(a.id) });
  });
  return out;
}

// ----- Ghi chỉ số -----
function soMa(o, codes) {
  var r = {};
  if (!o || typeof o !== 'object') return r;
  codes.forEach(function (k) { var v = soHoacRong(o[k]); if (v !== '' && v >= 0 && v <= 1e12) r[k] = r3(v); });
  return r;
}
function loiDL(code, msg, data) { var e = loi(code, msg); e.data = data; return e; }
var LOAI_GIAM = ['THAY_CT', 'QUAY_VONG', 'KHAC'];

function ghiChiSo(u, p, opId) {
  var ds = docChiSo();
  if (opId) {
    var cu0 = ds.filter(function (x) { return x.opId === opId; })[0];
    if (cu0) return { dup: true, chiSo: sachCS(cu0) };
  }
  var ma = s(p.ma).toUpperCase(), cts = dsCongTo(), ts = docThongSo();
  var ct = cts.filter(function (x) { return x.ma === ma; })[0];
  if (!ct) throw loi('KHONG_CO_CT', 'Không tìm thấy công tơ · 找不到电表');
  if (!ct.hoatDong) throw loi('CT_NGUNG', 'Công tơ đã ngừng · 电表已停用');
  var ky = ngayStr(p.ky), homNay = homNayStr();
  if (!laKy(ky)) throw loi('KY_SAI', 'Kỳ ghi phải là ngày 10, 20 hoặc cuối tháng');
  if (ky > homNay) throw loi('NGAY_TUONG_LAI', 'Chưa đến kỳ ghi này');
  if (soNgay(homNay, ky) > LUI_TOI_DA) throw loi('NGAY_QUA_XA', 'Kỳ quá xa');
  var dung = thongSoCua(ct, ts), gt = {}, n = 0;
  Object.keys(p.giaTri || {}).forEach(function (k) {
    var v = p.giaTri[k];
    if (v === '' || v === null || v === undefined) return;
    if (dung.indexOf(k) < 0) throw loi('THONG_SO_SAI', k);
    var x = Number(v);
    if (!isFinite(x) || x < 0 || x > 1e12) throw loi('SO_SAI', k);
    gt[k] = r3(x); n++;
  });
  if (!n) throw loi('THIEU_SO', 'Chưa nhập chỉ số nào');
  capNhatTieuDe('ChiSo');
  var bay = thoiGianStr();
  var cu = ds.filter(function (x) { return x.ma === ct.ma && x.ky === ky && x.trangThai !== 'HUY'; })[0];
  // Xung đột: app gửi kèm phiên bản bản ghi nó đã thấy (goc); máy chủ đã khác thì báo để người dùng chọn
  if (p.goc !== undefined && p.goc !== null && !p.ghiDe) {
    var ver = cu ? verCS(cu) : '';
    if (s(p.goc) !== ver) throw loiDL('XUNG_DOT', 'Số này vừa được người khác ghi hoặc sửa · 数据已被他人修改', { chiSo: cu ? sachCS(cu) : null });
  }
  if (cu && !coQuyen(u, 'huy') && cu.uid !== u.id) throw loi('DA_GHI', cu.nguoi);
  var khoa = docKhoaKy(), daKhoa = daKhoaKy(ky, khoa), lyDoSua = catChu(p.lyDoSua, 200);
  if (daKhoa) {
    if (!coQuyen(u, 'khoaky')) throw loi('KY_DA_KHOA', ngayVN(ky));
    if (!lyDoSua) throw loi('CAN_LY_DO', 'Kỳ đã khoá: cần ghi lý do sửa · 已锁定，请填写修改原因');
  }
  var anh = p.anh !== undefined ? sachAnhCS(p.anh, ct.ma + '_' + ky.replace(/-/g, '')) : (cu ? cu.anh || [] : []);
  if (ct.batBuocAnh && !anh.length) throw loi('CAN_ANH', 'Công tơ này bắt buộc chụp ảnh · 此电表必须拍照');
  var truocSua = cu ? JSON.parse(JSON.stringify(sachCS(cu))) : null;
  var x = cu || { id: idMoi('CS', dsIdCo(ds)),
    ky: ky, ma: ct.ma, uid: u.id, thoiGian: bay, suaLuc: '', opId: opId };
  x.giaTri = gt; x.nguoi = catChu(p.nguoi, 150) || u.ten; x.ghiChu = catNhieuDong(p.ghiChu, 300);
  var lg = tgStr(p.lucGhi);
  x.lucGhi = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(lg) ? lg : bay;
  x.anh = anh; x.nguon = p.nguon === 'MAY_TINH' ? 'MAY_TINH' : 'APP';
  if (cu) { x.suaLuc = bay; x.nguoiSua = u.ten; if (opId) x.opId = opId; }
  // Lần ghi hợp lệ trước kỳ này (không tính chính nó)
  var truoc = ds.filter(function (r) { return r.ma === ct.ma && r.trangThai === 'OK' && r.ky < ky && r !== x; }).sort(theoKy);
  var codes = maTich(ct, ts);
  // 1. Chỉ số nhỏ hơn kỳ trước: không nhận như bản ghi thường, phải chọn loại ngoại lệ + lý do
  x.ngoaiLe = null; x.tieuThu = null;
  var thuong = tinhMotKy(ct, x, truoc, false, ts);
  var giam = codes.filter(function (k) { return thuong[k] && thuong[k].raw < 0; });
  var g = p.ngoaiLe && p.ngoaiLe.giam, nl = {};
  x.trangThai = 'OK';
  if (giam.length) {
    var tr = {};
    giam.forEach(function (k) { tr[k] = thuong[k].cs0; });
    if (!g || LOAI_GIAM.indexOf(g.loai) < 0) throw loiDL('GIAM', 'Chỉ số nhỏ hơn kỳ trước · 读数小于上期', { ma: giam, truoc: tr });
    var lyDo = catChu(g.lyDo, 200);
    if (!lyDo) throw loi('CAN_LY_DO', 'Cần ghi lý do · 请填写原因');
    var o = { loai: g.loai, lyDo: lyDo };
    if (g.loai === 'THAY_CT') {
      o.csCuCuoi = soMa(g.csCuCuoi, giam); o.csMoiDau = soMa(g.csMoiDau, giam);
      giam.forEach(function (k) {
        if (o.csCuCuoi[k] === undefined || o.csMoiDau[k] === undefined) throw loi('THIEU_THAY_CT', k);
        if (o.csCuCuoi[k] < tr[k] || gt[k] < o.csMoiDau[k]) throw loi('THAY_CT_SAI', k);
      });
    }
    if (g.loai === 'QUAY_VONG' && !ct.soChuSo) throw loi('CHUA_SO_CHU_SO', 'Chưa khai báo số chữ số của công tơ · 未设置电表位数');
    nl.giam = o;
    if (coQuyen(u, 'khoaky')) nl.duyet = { kq: 'DUYET', nguoi: u.ten, luc: bay, tu: 1 };
    else x.trangThai = 'CHO_DUYET';
  }
  if (nl.giam) x.ngoaiLe = nl;
  x.tieuThu = tinhMotKy(ct, x, truoc, false, ts);
  // 2. Tiêu thụ lệch nhiều so với bình quân ngày 3 kỳ trước: cảnh báo, người ghi phải xác nhận đã kiểm tra lại
  var mc = maChinhCT(ct, ts), bq = soSanhBinhQuan(x, truoc, mc), ng = nguongCua(ct);
  if (bq && (bq.pct > ng.tang || bq.pct < -ng.giam)) {
    var huong = bq.pct > 0 ? 'CAO' : 'THAP';
    if (!p.xacNhanBatThuong) throw loiDL('BAT_THUONG', 'Tiêu thụ bất thường · 用量异常', { pct: bq.pct, huong: huong, tb: bq.tb, nguong: ng, tt: x.tieuThu[mc].tt, ngay: x.tieuThu[mc].ngay });
    x.ngoaiLe = x.ngoaiLe || {};
    x.ngoaiLe.batThuong = { huong: huong, pct: bq.pct, tb: bq.tb, lyDo: catChu(p.ngoaiLe && p.ngoaiLe.batThuongLyDo, 200) };
  }
  // 3. Kỳ sau dùng số này làm kỳ trước → tính lại cả công tơ
  if (!cu) ds.push(x);
  var doi = tinhLaiCT(ct, ds, {}, ts).filter(function (r) { return r !== x; });
  if (cu) suaDong('ChiSo', x._r, csThanhDong(x)); else themDong('ChiSo', csThanhDong(x));
  doi.forEach(function (r) { suaDong('ChiSo', r._r, csThanhDong(r)); if (daKhoaKy(r.ky, khoa)) ghiNhatKy(u, 'TINH_LAI', 'ChiSo', r.ma + '|' + r.ky, null, r.tieuThu, 'Do sửa kỳ ' + ngayVN(ky)); });
  var khoaNK = ct.ma + '|' + ky;
  if (cu) ghiNhatKy(u, daKhoa ? 'SUA_SAU_KHOA' : 'SUA_CHI_SO', 'ChiSo', khoaNK, truocSua, sachCS(x), lyDoSua);
  if (nl.giam) ghiNhatKy(u, x.trangThai === 'CHO_DUYET' ? 'NGOAI_LE_CHO_DUYET' : 'NGOAI_LE_TU_DUYET', 'ChiSo', khoaNK, null, x.ngoaiLe, nl.giam.lyDo);
  return { chiSo: sachCS(x), dsChiSo: doi.map(sachCS), sua: !!cu };
}
function xoaChiSo(u, p) {
  var ds = docChiSo(), x = ds.filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var cuaMinh = x.uid === u.id && x.thoiGian.slice(0, 10) === homNayStr();
  if (!coQuyen(u, 'huy') && !cuaMinh) throw loi('KHONG_QUYEN', 'Không có quyền · 无权限');
  var khoa = docKhoaKy(), lyDo = catChu(p.lyDo, 200);
  if (daKhoaKy(x.ky, khoa)) {
    if (!coQuyen(u, 'khoaky')) throw loi('KY_DA_KHOA', ngayVN(x.ky));
    if (!lyDo) throw loi('CAN_LY_DO', 'Kỳ đã khoá: cần ghi lý do · 已锁定，请填写原因');
  }
  var doi = [];
  if (x.trangThai !== 'HUY') {
    capNhatTieuDe('ChiSo');
    var truoc = JSON.parse(JSON.stringify(sachCS(x)));
    x.trangThai = 'HUY'; x.suaLuc = thoiGianStr() + ' · ' + u.ten; x.nguoiSua = u.ten;
    suaDong('ChiSo', x._r, csThanhDong(x));
    var ct = dsCongTo().filter(function (c) { return c.ma === x.ma; })[0];
    if (ct) {
      doi = tinhLaiCT(ct, ds, {}).filter(function (r) { return r !== x; });
      doi.forEach(function (r) { suaDong('ChiSo', r._r, csThanhDong(r)); });
    }
    ghiNhatKy(u, 'XOA_CHI_SO', 'ChiSo', x.ma + '|' + x.ky, truoc, null, lyDo);
  }
  return { chiSo: sachCS(x), xoa: true, dsChiSo: doi.map(sachCS) };
}
// Quản lý duyệt / từ chối ngoại lệ (chỉ số giảm do thay công tơ, quay vòng, lý do khác)
function duyetChiSo(u, p) {
  var ds = docChiSo(), x = ds.filter(function (r) { return r.id === s(p.id); })[0];
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (x.trangThai !== 'CHO_DUYET') throw loi('KHONG_CHO_DUYET', 'Bản ghi không ở trạng thái chờ duyệt · 不是待审核状态');
  var dongY = p.duyet !== false, lyDo = catChu(p.lyDo, 200);
  if (!dongY && !lyDo) throw loi('CAN_LY_DO', 'Cần ghi lý do từ chối · 请填写拒绝原因');
  capNhatTieuDe('ChiSo');
  var truoc = JSON.parse(JSON.stringify(sachCS(x))), bay = thoiGianStr();
  x.ngoaiLe = x.ngoaiLe || {};
  x.ngoaiLe.duyet = { kq: dongY ? 'DUYET' : 'TU_CHOI', nguoi: u.ten, luc: bay, lyDo: lyDo };
  x.trangThai = dongY ? 'OK' : 'HUY';
  x.suaLuc = bay; x.nguoiSua = u.ten;
  var ct = dsCongTo().filter(function (c) { return c.ma === x.ma; })[0];
  var doi = ct ? tinhLaiCT(ct, ds, {}).filter(function (r) { return r !== x; }) : [];
  suaDong('ChiSo', x._r, csThanhDong(x));
  doi.forEach(function (r) { suaDong('ChiSo', r._r, csThanhDong(r)); });
  ghiNhatKy(u, dongY ? 'DUYET_NGOAI_LE' : 'TU_CHOI_NGOAI_LE', 'ChiSo', x.ma + '|' + x.ky, truoc, sachCS(x), lyDo);
  return { chiSo: sachCS(x), dsChiSo: doi.map(sachCS) };
}
// Xác nhận tiêu thụ bất thường: Quản lý xem rồi xác nhận số liệu đúng (vd máy dừng cả kỳ trước, kỳ này chạy lại),
// bản ghi thôi cảnh báo. Không đổi số liệu, chỉ ghi ai xác nhận và lúc nào. bo = true thì bỏ xác nhận, cảnh báo hiện lại.
// Nhận một mã hoặc nhiều mã một lượt, vì mỗi kỳ thường có cả chục công tơ cùng bất thường.
function xacNhanBatThuong(u, p) {
  var ids = (Array.isArray(p.ids) ? p.ids : [p.id]).map(function (v) { return s(v); }).filter(function (v) { return v; }).slice(0, 200);
  if (!ids.length) throw loi('THIEU_CHON', 'Chưa chọn bản ghi nào · 未选择记录');
  var bo = p.bo === true, ghiChu = catChu(p.ghiChu, 200), bay = thoiGianStr();
  var ds = docChiSo(), theoId = {}, out = [];
  ds.forEach(function (r) { theoId[r.id] = r; });
  capNhatTieuDe('ChiSo');
  ids.forEach(function (id) {
    var x = theoId[id];
    if (!x || x.trangThai === 'HUY' || !x.ngoaiLe || !x.ngoaiLe.batThuong) return;
    if (bo === !!x.ngoaiLe.batThuong.duyet) {
      if (bo) delete x.ngoaiLe.batThuong.duyet;
      else x.ngoaiLe.batThuong.duyet = { nguoi: u.ten, uid: u.id, luc: bay, ghiChu: ghiChu };
      x.suaLuc = bay; x.nguoiSua = u.ten;
      suaDong('ChiSo', x._r, csThanhDong(x));
      out.push(sachCS(x));
    }
  });
  if (!out.length) throw loi('KHONG_CO', 'Không có bản ghi nào để xác nhận · 没有可确认的记录');
  ghiNhatKy(u, bo ? 'BO_XAC_NHAN_BT' : 'XAC_NHAN_BT', 'ChiSo', ids.slice(0, 20).join(','), null, { n: out.length }, ghiChu);
  return { dsChiSo: out, n: out.length };
}

// Công tơ chưa có số (hoặc còn chờ duyệt) ở một kỳ
function tinhTrangKy(ky, cts, ds) {
  var co = {}, cho = [];
  ds.forEach(function (x) {
    if (x.ky !== ky || x.trangThai === 'HUY') return;
    co[x.ma] = 1;
    if (x.trangThai === 'CHO_DUYET') cho.push(x.ma);
  });
  return { thieu: cts.filter(function (c) { return c.hoatDong && !co[c.ma]; }).map(function (c) { return c.ma; }), cho: cho };
}
function khoaKy(u, p) {
  var ky = ngayStr(p.ky), homNay = homNayStr();
  if (!laKy(ky)) throw loi('KY_SAI', 'Kỳ ghi phải là ngày 10, 20 hoặc cuối tháng');
  if (ky > kyHienTai(homNay)) throw loi('NGAY_TUONG_LAI', 'Chưa đến kỳ này');
  var ds = docChiSo(), cts = dsCongTo(), khoa = docKhoaKy();
  // Mọi kỳ từ kỳ đã khoá gần nhất đến kỳ này đều phải không còn ngoại lệ chờ duyệt
  var choDuyet = ds.filter(function (x) { return x.trangThai === 'CHO_DUYET' && x.ky <= ky && (!khoa.den || x.ky > khoa.den); });
  if (choDuyet.length) throw loiDL('CON_CHO_DUYET', 'Còn ngoại lệ chờ duyệt · 还有待审核的异常', { ds: choDuyet.map(sachCS) });
  var tt = tinhTrangKy(ky, cts, ds);
  if (tt.thieu.length && !p.boQuaThieu) throw loiDL('CON_THIEU', 'Còn công tơ chưa ghi · 还有电表未抄', { thieu: tt.thieu });
  var truoc = JSON.parse(JSON.stringify(khoa));
  if (!khoa.den || ky > khoa.den) khoa = { den: ky, luc: thoiGianStr(), nguoi: u.ten };
  ghiKhoaKy(khoa);
  ghiNhatKy(u, 'KHOA_KY', 'KhoaKy', ky, truoc, khoa, tt.thieu.length ? 'Thiếu ' + tt.thieu.join(', ') : '');
  return { khoaKy: khoa };
}
function moKhoaKy(u, p) {
  var ky = ngayStr(p.ky), lyDo = catChu(p.lyDo, 200), khoa = docKhoaKy();
  if (!laKy(ky)) throw loi('KY_SAI', 'Kỳ ghi phải là ngày 10, 20 hoặc cuối tháng');
  if (!lyDo) throw loi('CAN_LY_DO', 'Cần ghi lý do mở lại · 请填写原因');
  if (!daKhoaKy(ky, khoa)) return { khoaKy: khoa };
  var truoc = JSON.parse(JSON.stringify(khoa));
  khoa = { den: kyTruoc(ky), luc: thoiGianStr(), nguoi: u.ten };
  ghiKhoaKy(khoa);
  ghiNhatKy(u, 'MO_KHOA_KY', 'KhoaKy', ky, truoc, khoa, lyDo);
  return { khoaKy: khoa };
}
function luuCauHinhDien(u, p) {
  var c = docCaiDat(), truoc = { nguongTang: c.nguongTang, nguongGiam: c.nguongGiam };
  var a = phanTram(p.nguongTang), b = phanTram(p.nguongGiam);
  if (a === '' || b === '' || b > 100) throw loi('SO_SAI', 'Ngưỡng phải lớn hơn 0 (giảm tối đa 100%)');
  c.nguongTang = a; c.nguongGiam = b;
  ghiCaiDat(c);
  ghiNhatKy(u, 'SUA_CAI_DAT', 'CaiDat', 'nguong', truoc, { nguongTang: a, nguongGiam: b }, '');
  return { caiDat: { nhacTruoc: c.nhacTruoc, nguongTang: a, nguongGiam: b } };
}
function luuCongTo(u, p) {
  var ten = catChu(p.ten, 120);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên · 请输入名称');
  var heSo = Number(p.heSo);
  if (!(heSo > 0 && heSo <= 1e6)) throw loi('HE_SO_SAI', 'Hệ số nhân phải lớn hơn 0');
  var ts0 = docThongSo(), tatCa = ts0.map(function (x) { return x.ma; });
  var ts = (p.thongSo || []).map(s).filter(function (m) { return tatCa.indexOf(m) >= 0; });
  var ds = dsCongTo(), m = null;
  if (p.ma) {
    m = ds.filter(function (x) { return x.ma === s(p.ma).toUpperCase(); })[0];
    if (!m) throw loi('KHONG_CO_CT', 'Không tìm thấy công tơ · 找不到电表');
  }
  var hoatDong = p.hoatDong !== false, loai = loaiCT(p.loai);
  var trung = ds.filter(function (x) { return x.hoatDong && x.ten.toLowerCase() === ten.toLowerCase() && (!m || x.ma !== m.ma); })[0];
  if (trung && hoatDong) throw loi('TEN_TRUNG', trung.ma);
  // Công tơ cấp trên: phải có, khác chính nó, không tạo vòng
  var cha = s(p.cha).toUpperCase();
  if (cha) {
    var theo = {};
    ds.forEach(function (x) { theo[x.ma] = x; });
    if (!theo[cha] || (m && cha === m.ma)) throw loi('CHA_SAI', cha);
    var k = cha, vong = 0;
    while (k && vong++ < 50) { if (m && k === m.ma) throw loi('CHA_SAI', cha); k = theo[k] ? theo[k].cha : ''; }
  }
  capNhatTieuDe('CongTo');
  var moi = !m, truoc = m ? JSON.parse(JSON.stringify(sachCT(m))) : null;
  if (moi) {
    var n = 0;
    ds.forEach(function (x) { var q = /^E(\d+)$/.exec(x.ma); if (q) n = Math.max(n, Number(q[1])); });
    m = { ma: 'E' + pad2(n + 1) };
  }
  var doiHeSo = !moi && m.heSo !== heSo;
  m.ten = ten; m.soCongTo = catChu(p.soCongTo, 40); m.viTri = catChu(p.viTri, 120); m.heSo = heSo;
  m.loai = loai;
  m.thongSo = loai !== 'cao' || ts.length === tatCa.length ? [] : ts; m.hoatDong = hoatDong; m.ghiChu = catNhieuDong(p.ghiChu, 300);
  m.cha = cha; m.nhom = catChu(p.nhom, 60); m.nguongTang = phanTram(p.nguongTang); m.nguongGiam = phanTram(p.nguongGiam);
  m.soChuSo = soChuSoHopLe(p.soChuSo); m.batBuocAnh = p.batBuocAnh ? 1 : 0;
  m.capNhat = thoiGianStr();
  if (moi) themDong('CongTo', ctThanhDong(m)); else suaDong('CongTo', m._r, ctThanhDong(m));
  var dsCS = [];
  if (!moi) {
    ghiNhatKy(u, 'SUA_CONG_TO', 'CongTo', m.ma, truoc, sachCT(m), doiHeSo ? (p.apDungHeSoMoi ? 'Hệ số mới áp dụng cho các kỳ chưa khoá' : 'Hệ số mới áp dụng từ lần ghi sau') : '');
    if (doiHeSo && p.apDungHeSoMoi) {
      var all = docChiSo(), khoa = docKhoaKy();
      capNhatTieuDe('ChiSo');
      var doi = tinhLaiCT(m, all, { heSoMoi: true, khoaDen: khoa.den }, ts0);
      doi.forEach(function (r) { suaDong('ChiSo', r._r, csThanhDong(r)); });
      dsCS = doi.map(sachCS);
    }
  }
  return { congTo: sachCT(m), moi: moi, dsChiSo: dsCS };
}
function luuThongSo(p) {
  var ds = p.list || [], thay = {}, out = [];
  if (!ds.length) throw loi('THIEU_SO', 'Cần ít nhất một thông số');
  if (ds.length > 30) throw loi('SO_SAI', 'Tối đa 30 thông số');
  ds.forEach(function (x) {
    var ma = s(x.ma);
    if (!/^[0-9A-Za-z.\-_]{1,12}$/.test(ma)) throw loi('MA_TS_SAI', ma);
    if (thay[ma]) throw loi('MA_TS_TRUNG', ma);
    thay[ma] = 1;
    var ten = catChu(x.ten, 60);
    if (!ten) throw loi('THIEU_TEN', ma);
    out.push({ ma: ma, ten: ten, zh: catChu(x.zh, 40), dv: catChu(x.dv, 10) || 'kWh', tich: x.tich !== false });
  });
  PropertiesService.getScriptProperties().setProperty('THONG_SO', JSON.stringify(out));
  return { thongSo: out };
}
// Công tơ còn thiếu ở kỳ gần nhất (để nhắc)
function thieuSoDien(homNay) {
  var cts = dsCongTo().filter(function (m) { return m.hoatDong; });
  if (!cts.length) return null;
  var ky = kyHienTai(homNay);
  var da = {};
  docChiSo().forEach(function (x) { if (x.ky === ky && x.trangThai !== 'HUY') da[x.ma] = 1; });
  var thieu = cts.filter(function (m) { return !da[m.ma]; }).map(function (m) { return m.ten; });
  return thieu.length ? { ky: ky, thieu: thieu, tong: cts.length } : null;
}

// ----- Nâng cấp dữ liệu từ bản cũ (chạy một lần cho mỗi phiên bản, tự gọi khi app tải dữ liệu) -----
// Thêm cột mới vào các trang, tính và lưu tiêu thụ cho mọi kỳ đã ghi.
function nangCapLanDau() {
  var pr = PropertiesService.getScriptProperties();
  if (pr.getProperty('NANG_CAP') === PHIEN_BAN) return null;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (pr.getProperty('NANG_CAP') === PHIEN_BAN) return null;
    Object.keys(BANG).forEach(function (t) { trang(t); capNhatTieuDe(t); });
    var n = tinhLaiTatCa();
    // Việc ghi từ bản trước chưa có bản dịch: đánh dấu để dịch dần (dichBu, mỗi lần tải dữ liệu vài việc)
    if (!pr.getProperty('DICH_THIEU')) pr.setProperty('DICH_THIEU', '2000-01-01 00:00:00');
    napChuyen();
    try { napNguoiTruc(); } catch (e) { console.log('napNguoiTruc: ' + (e && e.message || e)); }
    try { datLichSaoLuu(); } catch (e) { console.log('datLichSaoLuu: ' + (e && e.message || e)); }
    // Đã dùng kế hoạch ca: đặt lịch tự đổi ca (v2.88)
    try { if (trang('KeHoachCa').getLastRow() > 1 && !docCaiDat().caTuDongTat) datLichDoiCa(); } catch (e) { console.log('datLichDoiCa: ' + (e && e.message || e)); }
    pr.setProperty('NANG_CAP', PHIEN_BAN);
    return 'Đã nâng cấp lên ' + PHIEN_BAN + ' · tính lại ' + n + ' kỳ';
  } finally { lock.releaseLock(); }
}
// Tính lại tiêu thụ mọi công tơ, ghi cả trang một lần. Chạy tay được trong trình soạn Apps Script.
function tinhLaiTatCa() {
  var raw = docTho('ChiSo');
  if (!raw.length) return 0;
  var ds = raw.map(csTuDong).filter(function (x) { return x.id && x.ma && x.ky; }), ts = docThongSo(), n = 0;
  dsCongTo().forEach(function (ct) { n += tinhLaiCT(ct, ds, {}, ts).length; });
  var cot = BANG.ChiSo.length;
  var rows = raw.map(function (r) { var a = r.slice(0, cot); while (a.length < cot) a.push(''); return a; });
  ds.forEach(function (x) { rows[x._r - 2] = csThanhDong(x); });
  var dd = dinhDang('ChiSo');
  trang('ChiSo').getRange(2, 1, rows.length, cot).setNumberFormats(rows.map(function () { return dd; })).setValues(rows);
  return n;
}

// ---------- Nhập số điện từ file Excel (DL_EXCEL ở cuối file) ----------
// Chạy một lần (đánh dấu ở Script Properties NHAP_EXCEL). Công tơ khớp theo tên (phần tiếng Việt);
// số đã có ở cùng công tơ + kỳ, hoặc đã từng nhập rồi xoá, thì bỏ qua → chạy lại không tạo trùng.
var NHAP_EXCEL = 'NHAP_EXCEL';
function khoaTen(t) { return s(t).split(' · ')[0].toLowerCase().replace(/\s+/g, ' '); }
// truocKy (chỉ bản xem thử): bỏ các kỳ từ kỳ này trở đi, để còn kỳ trống cho người thử ghi số
function nhapSoDienExcel(batBuoc, truocKy) {
  if (typeof DL_EXCEL === 'undefined' || !DL_EXCEL.ct || !DL_EXCEL.ct.length) return null;
  var pr = PropertiesService.getScriptProperties();
  if (!batBuoc && pr.getProperty(NHAP_EXCEL)) return null;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (!batBuoc && pr.getProperty(NHAP_EXCEL)) return null;
    trang('CongTo'); trang('ChiSo'); capNhatTieuDe('CongTo'); capNhatTieuDe('ChiSo');
    var ds = dsCongTo(), theoTen = {}, n = 0, luc = thoiGianStr(), moi = [];
    ds.forEach(function (c) {
      var k = khoaTen(c.ten);
      if (!theoTen[k] || (c.hoatDong && !theoTen[k].hoatDong)) theoTen[k] = c;
      var x = /^E(\d+)$/.exec(c.ma); if (x) n = Math.max(n, Number(x[1]));
    });
    var maCua = DL_EXCEL.ct.map(function (r) {
      var c = theoTen[khoaTen(r[0])];
      if (!c) {
        n++;
        c = { ma: 'E' + pad2(n), ten: r[0], soCongTo: '', viTri: '', heSo: r[2], thongSo: [], hoatDong: !!r[3], ghiChu: r[4] || '', capNhat: luc, loai: loaiCT(r[1]) };
        moi.push(ctThanhDong(c));
        theoTen[khoaTen(r[0])] = c;
      }
      return c.ma;
    });
    if (moi.length) themNhieu('CongTo', moi);
    var daCo = {};
    docChiSo().forEach(function (x) { daCo[x.id] = 1; if (x.trangThai !== 'HUY') daCo[x.ma + '|' + x.ky] = 1; });
    var rows = [];
    DL_EXCEL.ct.forEach(function (r, i) {
      r[5].forEach(function (v, j) {
        if (v === null || v === undefined || (truocKy && DL_EXCEL.ky[j] >= truocKy)) return;
        var ky = DL_EXCEL.ky[j], ma = maCua[i], id = 'CSX' + ma + ky.replace(/-/g, '');
        if (daCo[id] || daCo[ma + '|' + ky]) return;
        daCo[id] = daCo[ma + '|' + ky] = 1;
        rows.push(csThanhDong({ id: id, ky: ky, ma: ma, giaTri: { '1.8.0': v }, nguoi: 'Nhập từ Excel · Excel导入',
          thoiGian: ky + ' 00:00:00', ghiChu: (DL_EXCEL.gc && DL_EXCEL.gc[i + '|' + j]) || (DL_EXCEL.gk && DL_EXCEL.gk[j]) || '', uid: 'EXCEL', trangThai: 'OK', opId: '', suaLuc: '', nguon: 'EXCEL' }));
      });
    });
    if (rows.length) { themNhieu('ChiSo', rows); tinhLaiTatCa(); }
    pr.setProperty(NHAP_EXCEL, luc + ' · ' + moi.length + ' công tơ, ' + rows.length + ' chỉ số');
    return 'Đã nhập ' + moi.length + ' công tơ mới, ' + rows.length + ' chỉ số · 已导入' + moi.length + '块电表、' + rows.length + '条读数';
  } finally { lock.releaseLock(); }
}

// Chạy tay trong trình soạn Apps Script (chọn hàm này → Chạy) để nhập lại phần còn thiếu
function nhapLaiSoDienExcel() { return nhapSoDienExcel(true); }

// ----- Nhập công việc cũ từ Excel (DL_CU). Chạy tay MỘT lần trong Apps Script; chạy lại không tạo trùng -----
// Tạo tài khoản cho người có tên trong bảng (PIN ngẫu nhiên, in ở Nhật ký thực thi), rồi nhập việc đúng người làm, hạn, trạng thái.
// Bảng cũ không ghi ngày xong: việc đã xong lấy ngày xong = hạn hoàn thành.
function nhapDuLieuCu() {
  if (typeof DL_CU === 'undefined') return 'Không có dữ liệu cũ';
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    ['NguoiDung', 'CongViec'].forEach(function (t) { trang(t); capNhatTieuDe(t); });
    var nvs = dsNguoiDung(), bay = thoiGianStr(), nguoi = {}, pinMoi = [], soU = 0, soNV = 0;
    nvs.forEach(function (d) {
      var k = /^U(\d+)$/.exec(d.id); if (k) soU = Math.max(soU, Number(k[1]));
      k = /^NV(\d+)$/.exec(d.maNV); if (k) soNV = Math.max(soNV, Number(k[1]));
    });
    var coMa = function (m) { return nvs.some(function (d) { return d.maNV === m; }); };
    DL_CU.nv.forEach(function (r) {
      var c = nvs.filter(function (d) { return (r[1] && d.maNV === r[1]) || khoaTen(d.ten) === khoaTen(r[2]) || (r[3] && d.tenZh === r[3]); })[0];
      if (!c) {
        var ma = r[1] && !coMa(r[1]) ? r[1] : '';
        while (!ma || coMa(ma)) { soNV++; ma = 'NV' + ('00' + soNV).slice(-3); }
        soU++;
        var pin = String(Math.floor(100000 + Math.random() * 900000));
        c = { id: 'U' + ('00' + soU).slice(-3), ten: r[2], vaiTro: r[4], pinHash: bamPin(pin), email: '', hoatDong: true, ngayTao: bay, maNV: ma, tenZh: r[3] };
        themDong('NguoiDung', ndThanhDong(c)); nvs.push(c);
        pinMoi.push(ma + ' · ' + r[2] + ' · PIN ' + pin);
      }
      nguoi[r[0]] = c;
    });
    var ds = docCongViec(), co = {}, so = soLonNhat(ds), rows = [], NGUON = 'Nhập từ Excel · Excel导入';
    ds.forEach(function (x) { co[x.id] = 1; });
    function viecMoi(id, tieuDe, ai, luc, han, loai) {
      var lam = nguoi[ai[0]], phu = ai.slice(1).map(function (k) { return nguoi[k]; });
      var td = songNgu(catChu(tieuDe, 200)), mt = s(tieuDe).length > 200 ? songNgu(catChu(tieuDe, 2000)) : ['', ''];
      so++;
      return { id: id, so: so, tieuDe: td[0], tieuDeDich: td[1], moTa: mt[0], moTaDich: mt[1], ketQuaDich: '', nguyenNhanDich: '',
        loai: loai, uuTien: 'TB', ma: '', han: han, trangThai: 'DA_GIAO', uidLam: lam.id, nguoiLam: lam.ten,
        uidPhu: phu.map(function (n) { return n.id; }), nguoiGiao: NGUON, uidGiao: '', lucGiao: luc, nguoiTao: NGUON, uidTao: '', lucTao: luc,
        lucBatDau: '', lucXong: '', ketQua: '', linhKien: [], anhTao: [], anhXong: [], canKiemTra: false, nguoiKiemTra: '', lucKiemTra: '',
        lapLai: '', opId: '', capNhat: bay, nguyenNhan: '', phutDung: '',
        nhatKy: [{ b: 'tao', luc: luc, uid: '', nguoi: NGUON, gc: '', op: '' },
          { b: 'giao', luc: luc, uid: '', nguoi: NGUON, gc: lam.ten + (phu.length ? ' + ' + phu.map(function (n) { return n.ten; }).join(', ') : ''), op: '' }] };
    }
    function buoc(x, b, luc, gc, gcDich) {
      x.nhatKy.push({ b: b, luc: luc, uid: x.uidLam, nguoi: x.nguoiLam, gc: gc || '', gcDich: gcDich || '', op: '' });
    }
    var nCV = 0, nSC = 0;
    DL_CU.cv.forEach(function (r) {
      var id = 'CVCU' + ('00' + r[0]).slice(-3);
      if (co[id]) return;
      var bd = r[3] + ' 08:00:00', x = viecMoi(id, r[1], r[2], bd, r[4], r[6]);
      x.trangThai = r[5]; x.lucBatDau = bd; buoc(x, 'batdau', bd);
      if (r[5] === 'DONG') { x.lucXong = (r[4] >= r[3] ? r[4] : r[3]) + ' 17:00:00'; buoc(x, 'xong', x.lucXong); }
      if (r[5] === 'TAM_HOAN') buoc(x, 'hoan', bd, 'Tạm dừng (theo bảng Excel cũ)', '暂停（按旧Excel表）');
      rows.push(cvThanhDong(x)); nCV++;
    });
    DL_CU.sc.forEach(function (r, i) {
      var id = 'CVSC' + r[0].replace(/-/g, '') + (i + 1);
      if (co[id]) return;
      var tu = r[0] + ' ' + r[4] + ':00', den = r[0] + ' ' + r[5] + ':00', x = viecMoi(id, r[1] + ': ' + r[2], [r[8]], tu, r[0], 'SUA');
      var kq = songNgu(r[3]), kt = nguoi.CHUNG;
      x.trangThai = 'DONG'; x.lucBatDau = tu; x.lucXong = den; x.ketQua = kq[0]; x.ketQuaDich = kq[1];
      x.phutDung = phutGiua(tu, den);
      if (r[6]) x.linhKien = [{ id: '', ten: r[6], quyCach: r[7] || '', dv: '', sl: 1, loai: 'THAY' }];
      buoc(x, 'batdau', tu); buoc(x, 'xong', den);
      if (kt) { x.canKiemTra = true; x.nguoiKiemTra = kt.ten; x.lucKiemTra = den; x.nhatKy.push({ b: 'kiemtra', luc: den, uid: kt.id, nguoi: kt.ten, gc: '', op: '' }); }
      rows.push(cvThanhDong(x)); nSC++;
    });
    if (rows.length) themNhieu('CongViec', rows);
    var kq = 'Đã nhập ' + nCV + ' việc, ' + nSC + ' việc sửa chữa, tạo ' + pinMoi.length + ' tài khoản';
    console.log(kq);
    if (pinMoi.length) console.log('Tài khoản mới (ghi lại PIN, đưa cho từng người):\n' + pinMoi.join('\n'));
    return kq;
  } finally { lock.releaseLock(); }
}

// Số liệu cho BẢN XEM THỬ (không chạy trên máy chủ thật):
// số hạ áp / nhánh thật từ DL_EXCEL + một công tơ cao áp MẪU bám theo tổng hạ áp (+2,5% tổn hao máy biến áp)
function mauSoDien() {
  if (dsCongTo().length) return;
  var luc = thoiGianStr();
  themNhieu('CongTo', [['E01', 'Công tơ tổng cao áp · 高压总表', 'EVN 21345678', 'Trạm biến áp 22kV', 2000, '', 1,
    'Số liệu MẪU (bản xem thử) · 示例数据 · TU 22kV/110V × TI 50/5', luc, 'cao']]);
  nhapSoDienExcel(true, kyHienTai(homNayStr()));
  // Tổng hạ áp theo tháng (kWh/ngày)
  var cts = dsCongTo(), heSo = {}, laHa = {};
  cts.forEach(function (c) { heSo[c.ma] = c.heSo; laHa[c.ma] = c.loai === 'ha'; });
  var theoCT = {};
  docChiSo().forEach(function (x) { if (laHa[x.ma]) (theoCT[x.ma] = theoCT[x.ma] || []).push(x); });
  var thang = {};
  Object.keys(theoCT).forEach(function (ma) {
    var a = theoCT[ma].sort(function (p, q) { return p.ky > q.ky ? 1 : -1; });
    for (var i = 1; i < a.length; i++) {
      var d = (a[i].giaTri['1.8.0'] - a[i - 1].giaTri['1.8.0']) * heSo[ma];
      if (d >= 0) thang[a[i].ky.slice(0, 7)] = (thang[a[i].ky.slice(0, 7)] || 0) + d;
    }
  });
  var ks = Object.keys(thang).sort();
  if (!ks.length) return;
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function r2(x) { return Math.round(x * 100) / 100; }
  var ky = DL_EXCEL.ky[0], cuoi = kyHienTai(homNayStr()), v = { '1.8.1': 21050, '1.8.2': 7400, '1.8.3': 9950, '2.8.0': 0.62, '3.8.0': 17750, '4.8.0': 10.5 };
  var nguoi = ['Lê Minh Tiến', 'Nguyễn tuấn', 'Đỗ Văn Hồng'], rows = [], j = 0, gt0 = {};
  gt0['1.8.0'] = r2(v['1.8.1'] + v['1.8.2'] + v['1.8.3']); Object.keys(v).forEach(function (k) { gt0[k] = v[k]; });
  rows.push(['CSE01' + ky.replace(/-/g, ''), ky, 'E01', JSON.stringify(gt0), nguoi[0], ky + ' 08:10:00', '', 'U003', 'OK', '', '']);
  while (ky < cuoi) {
    var sau = ky; ky = kyTiep(sau);
    j++;
    var ym = ky.slice(0, 7), cs = thang[ym] !== undefined ? ym : ks[ks.length - 1];
    var y0 = Number(cs.slice(0, 4)), m0 = Number(cs.slice(5, 7));
    var kwh = thang[cs] / cuoiThang(y0, m0) * soNgay(ky, sau) * 1.025 * (0.99 + rnd() * 0.02) / 2000;
    var mth = Number(ky.slice(5, 7)), q = (mth === 3 || mth === 7) ? 0.54 : 0.44 + rnd() * 0.04;
    var bt = 0.55 + rnd() * 0.03, cd = 0.19 + rnd() * 0.02;
    v['1.8.1'] = r2(v['1.8.1'] + kwh * bt); v['1.8.2'] = r2(v['1.8.2'] + kwh * cd); v['1.8.3'] = r2(v['1.8.3'] + kwh * (1 - bt - cd));
    v['3.8.0'] = r2(v['3.8.0'] + kwh * q); v['4.8.0'] = r2(v['4.8.0'] + rnd() * 0.002);
    var gt = {};
    gt['1.8.0'] = r2(v['1.8.1'] + v['1.8.2'] + v['1.8.3']);
    Object.keys(v).forEach(function (k) { gt[k] = v[k]; });
    rows.push(['CSE01' + ky.replace(/-/g, ''), ky, 'E01', JSON.stringify(gt), nguoi[j % 3], ky + ' 08:' + pad2(10 + (j % 40)) + ':00', '', 'U003', 'OK', '', '']);
  }
  themNhieu('ChiSo', rows);
}

// ===================== TÀI LIỆU MÁY · 设备资料 =====================
// Hai nguồn tài liệu:
//   APP   — tệp tải lên từ app, nằm trong thư mục Drive của tài khoản chạy app (mặc định "CMMS_TaiLieu").
//   DRIVE — tài liệu nhà máy đã có sẵn trên Drive: app chỉ ghi mã tệp vào danh mục, không chép và không xoá tệp gốc.
// Thư mục gốc lưu ở Script Properties TL_FOLDER_ID (Quản lý dán link thư mục trong app). Thư mục có thể nằm trên
// Drive của tài khoản khác, chỉ cần chia sẻ cho tài khoản chạy app (Người xem là đủ để đọc, Người chỉnh sửa để tải lên).
// Bản đồ "thư mục → nhóm tài liệu" lưu ở TL_FOLDER_MAP, lần quét gần nhất ở TL_QUET_LUC.
// Chỉ Quản trị và Quản lý xem được tài liệu; tài khoản khác chỉ nhận ảnh đại diện của máy.
var TL_KEY = 'TL_FOLDER_ID', TL_MAP_KEY = 'TL_FOLDER_MAP', TL_QUET_KEY = 'TL_QUET_LUC';
var TL_TOI_DA = 10 * 1024 * 1024;              // tệp tải lên từ app
var TL_MO_TOI_DA = 8 * 1024 * 1024;            // mở trong app qua máy chủ; lớn hơn thì mở bằng link Drive
var TL_QUET_TOI_DA = 300, TL_SAU_TOI_DA = 8;   // mỗi lần quét nhận tối đa 300 tệp mới, đi sâu tối đa 8 cấp thư mục
var TL_NHOM = ['HDSD', 'BANVE', 'QUYTRINH', 'KIEMDINH', 'ANH', 'KHAC'];
// Chỉ nhận loại tệp an toàn để xem trên điện thoại (không nhận HTML, SVG, tệp chạy được)
var TL_MIME = {
  'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'text/plain': 'txt', 'text/csv': 'csv',
  'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx'
};
// Từ khoá đoán nhóm theo tên tệp và tên thư mục. Chữ Việt bỏ dấu, viết hoa, cách nhau bằng khoảng trắng.
// Từ Latin chỉ nhận khi đứng riêng (tránh "QTN-16" thành Quy trình), từ tiếng Trung nhận cả khi lẫn trong tên.
var TL_TU_KHOA = [
  ['KIEMDINH', ['KIEM DINH', 'KIEMDINH', 'HIEU CHUAN', 'HIEUCHUAN', 'CHUNG NHAN', 'CHUNG CHI', 'GIAY PHEP', 'CALIBRATION', 'CERTIFICATE'],
    ['检验', '检定', '校准', '合格证', '检测报告']],
  ['HDSD', ['HDSD', 'HUONG DAN SU DUNG', 'HUONG DAN VAN HANH', 'HUONG DAN', 'HUONGDAN', 'MANUAL', 'USER GUIDE', 'CATALOGUE', 'CATALOG'],
    ['说明书', '使用说明', '操作手册', '操作说明']],
  ['BANVE', ['BAN VE', 'BANVE', 'DRAWING', 'SO DO DIEN', 'SO DO', 'LAYOUT', 'DWG', 'DXF'],
    ['图纸', '圖紙', '电路图', '接线图', '布置图']],
  ['QUYTRINH', ['SOP', 'QUY TRINH', 'QUYTRINH', 'HUONG DAN CONG VIEC', 'TIEU CHUAN', 'BAO DUONG', 'BAO TRI', 'KIEM TRA DINH KY'],
    ['作业指导', '作業指導', '工艺', '保养', '点检']],
  ['ANH', ['ANH', 'HINH ANH', 'HINH', 'PHOTO', 'IMAGE'], ['照片', '图片']]
];
var TL_KHOA = ['id', 'ma', 'ten', 'nhom', 'kieu', 'fileId', 'mime', 'kichThuoc', 'url', 'daiDien', 'anhNho', 'nguoiTao', 'uidTao', 'lucTao', 'xoa', 'capNhat',
  'duongDan', 'nguon', 'conTrenDrive', 'hienHanh', 'lucQuet'];
function laCo(v) { return v === true || v === 1 || s(v) === '1' || s(v).toUpperCase() === 'TRUE'; }
function tlTuDong(r, i) {
  var o = { _r: i + 2 };
  TL_KHOA.forEach(function (k, j) { o[k] = r[j] instanceof Date ? tgStr(r[j]) : s(r[j]); });
  o.kichThuoc = Number(o.kichThuoc) || 0; o.daiDien = laCo(o.daiDien); o.xoa = laCo(o.xoa);
  o.nguon = o.nguon === 'DRIVE' ? 'DRIVE' : 'APP';
  // Dòng của bản cũ (v2.9–v2.11 trước khi có 5 cột mới) coi như còn trên Drive và là bản hiện hành
  o.conTrenDrive = s(r[18]) === '' ? true : laCo(o.conTrenDrive);
  o.hienHanh = s(r[19]) === '' ? true : laCo(o.hienHanh);
  return o;
}
function tlThanhDong(o) {
  return [o.id, o.ma, anToan(o.ten), o.nhom, o.kieu, o.fileId, o.mime, o.kichThuoc || 0, anToan(o.url || ''), o.daiDien ? 1 : 0, o.anhNho || '',
    anToan(o.nguoiTao || ''), o.uidTao || '', o.lucTao, o.xoa ? 1 : 0, o.capNhat,
    anToan(o.duongDan || ''), o.nguon || 'APP', o.conTrenDrive ? 1 : 0, o.hienHanh ? 1 : 0, o.lucQuet || ''];
}
function docTaiLieu() { return docTho('TaiLieu').map(tlTuDong).filter(function (x) { return x.id; }); }
// Tệp mở được ngay trong app: loại tệp xem được trên điện thoại và không quá lớn để đi qua máy chủ
function tlMoDuoc(x) { return x.kieu !== 'LINK' && !!TL_MIME[x.mime] && x.kichThuoc > 0 && x.kichThuoc <= TL_MO_TOI_DA; }
function sachTL(x) {
  return { id: x.id, ma: x.ma, ten: x.ten, nhom: x.nhom, kieu: x.kieu, mime: x.mime, kichThuoc: x.kichThuoc, url: x.kieu === 'LINK' ? x.url : '',
    daiDien: x.daiDien, anhNho: x.anhNho, nguoiTao: x.nguoiTao, uidTao: x.uidTao, lucTao: x.lucTao,
    duongDan: x.duongDan, nguon: x.nguon, conTrenDrive: x.conTrenDrive, hienHanh: x.hienHanh, moDuoc: tlMoDuoc(x) };
}
// Tài liệu gửi về app: Quản trị và Quản lý nhận cả danh mục, tài khoản khác chỉ nhận ảnh đại diện của máy
function tlChoNguoi(u) {
  var ds = docTaiLieu().filter(function (x) { return !x.xoa; });
  if (!coQuyen(u, 'tailieu')) ds = ds.filter(function (x) { return x.daiDien && x.anhNho; });
  return ds.map(sachTL);
}
// ----- Thư mục Drive -----
function tlGocId() { return s(PropertiesService.getScriptProperties().getProperty(TL_KEY)); }
// Nhận cả link thư mục Drive và mã thư mục dán trực tiếp
function tlIdTuLink(v) {
  var t = s(v);
  var m = t.match(/\/folders\/([A-Za-z0-9_-]{10,})/) || t.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  // Dán trực tiếp mã thư mục: mã của Drive dài trên 20 ký tự, chuỗi ngắn hơn coi như gõ sai
  return /^[A-Za-z0-9_-]{20,}$/.test(t) ? t : '';
}
// Mở thư mục và báo lỗi rõ ràng khi tài khoản chạy app chưa được chia sẻ
function tlMoThuMuc(id) {
  try { var f = DriveApp.getFolderById(id); f.getName(); return f; }
  catch (e) { throw loi('TL_KHONG_DOC_DUOC', 'App không đọc được thư mục này. Hãy chia sẻ thư mục cho tài khoản chạy app · 应用无法访问此文件夹，请把文件夹共享给运行应用的账号'); }
}
// Thư mục để tải tệp lên từ app: thư mục đã nối, hoặc "CMMS_TaiLieu" riêng của tài khoản chạy app
function tlFolder() {
  var ps = PropertiesService.getScriptProperties(), id = ps.getProperty(TL_KEY);
  // Thư mục đã nối mà đọc không được thì báo lỗi, không tự chuyển sang thư mục khác (kẻo mất đường dẫn đã cài)
  if (id) return tlMoThuMuc(id);
  var f = DriveApp.createFolder('CMMS_TaiLieu');
  ps.setProperty(TL_KEY, f.getId());
  return f;
}
// Địa chỉ tài khoản Google đang chạy app: thư mục trên Drive của tài khoản khác phải chia sẻ cho địa chỉ này
function tlTaiKhoan() { try { return s(Session.getEffectiveUser().getEmail()); } catch (e) { return ''; } }
function tlMap() { return docJson(PropertiesService.getScriptProperties().getProperty(TL_MAP_KEY), {}) || {}; }
function ghiTlMap(m) { PropertiesService.getScriptProperties().setProperty(TL_MAP_KEY, JSON.stringify(m || {})); }
// Số liệu danh mục, đọc từ sheet. Dùng cho lúc tải dữ liệu: mở app không phải gọi sang Drive.
function tlThongTinNhe() {
  var ds = docTaiLieu().filter(function (x) { return !x.xoa; });
  return {
    nhe: true, id: tlGocId(), taiKhoan: tlTaiKhoan(), lucQuet: s(PropertiesService.getScriptProperties().getProperty(TL_QUET_KEY)),
    dem: {
      tong: ds.length,
      drive: ds.filter(function (x) { return x.nguon === 'DRIVE'; }).length,
      chuaGanMay: ds.filter(function (x) { return !x.ma; }).length,
      mat: ds.filter(function (x) { return x.nguon === 'DRIVE' && !x.conTrenDrive; }).length
    }
  };
}
// Thông tin đầy đủ cho màn Quản trị → Tài liệu: tên thư mục, link, thư mục cấp 1 và nhóm đã gán. Có gọi sang Drive.
function tlThongTin() {
  var id = tlGocId(), map = tlMap(), ds = docTaiLieu().filter(function (x) { return !x.xoa; });
  var o = {
    id: id, ten: '', url: '', doc: false, con: [], map: map, lucQuet: s(PropertiesService.getScriptProperties().getProperty(TL_QUET_KEY)),
    taiKhoan: tlTaiKhoan(),
    dem: {
      tong: ds.length,
      drive: ds.filter(function (x) { return x.nguon === 'DRIVE'; }).length,
      chuaGanMay: ds.filter(function (x) { return !x.ma; }).length,
      mat: ds.filter(function (x) { return x.nguon === 'DRIVE' && !x.conTrenDrive; }).length
    }
  };
  if (!id) return o;
  var f;
  try { f = DriveApp.getFolderById(id); o.ten = f.getName(); o.url = f.getUrl(); o.doc = true; }
  catch (e) { return o; }
  var it = f.getFolders(), n = 0;
  while (it.hasNext() && n < 60) { var c = it.next(); n++; o.con.push({ id: c.getId(), ten: c.getName(), nhom: s(map[c.getId()]) }); }
  o.con.sort(function (a, b) { return a.ten < b.ten ? -1 : 1; });
  return o;
}
function datThuMucTL(u, p) {
  var id = tlIdTuLink(p.link);
  if (!id) throw loi('TL_LINK_SAI', 'Dán link thư mục Drive (có /folders/…) · 请粘贴云端硬盘文件夹链接');
  var f = tlMoThuMuc(id), truoc = tlGocId();
  PropertiesService.getScriptProperties().setProperty(TL_KEY, id);
  ghiNhatKy(u, 'DAT_THU_MUC_TL', 'TaiLieu', id, { id: truoc }, { id: id, ten: f.getName() }, '');
  return { tlInfo: tlThongTin() };
}
function datNhomThuMuc(u, p) {
  var map = {}, ds = Array.isArray(p.map) ? p.map : [];
  ds.forEach(function (x) {
    var id = s(x && x.id), nhom = s(x && x.nhom);
    if (id && TL_NHOM.indexOf(nhom) >= 0) map[id] = nhom;
  });
  ghiTlMap(map);
  ghiNhatKy(u, 'DAT_NHOM_THU_MUC', 'TaiLieu', '', null, map, '');
  return { tlInfo: tlThongTin() };
}
// ----- Đoán nhóm và đoán máy từ tên tệp, tên thư mục -----
// Bỏ dấu, viết hoa, mọi ký tự không phải chữ/số thành khoảng trắng, thêm khoảng trắng hai đầu để so từ đứng riêng
function tlChuan(v) {
  var t = s(v);
  try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* không có normalize */ }
  return ' ' + t.replace(/[đĐ]/g, 'D').toUpperCase().replace(/[^0-9A-Z一-鿿]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}
function tlNhomTuTen(ten, duongDan) {
  var a = tlChuan(ten), b = tlChuan(duongDan);
  for (var i = 0; i < TL_TU_KHOA.length; i++) {
    var nhom = TL_TU_KHOA[i][0], latin = TL_TU_KHOA[i][1], han = TL_TU_KHOA[i][2];
    for (var j = 0; j < latin.length; j++) { var k = ' ' + latin[j] + ' '; if (a.indexOf(k) >= 0 || b.indexOf(k) >= 0) return nhom; }
    for (var h = 0; h < han.length; h++) { if (a.indexOf(han[h]) >= 0 || b.indexOf(han[h]) >= 0) return nhom; }
  }
  return '';
}
// Mã máy và mã chuyền để đoán, cả mã hệ thống (M005, VKY01) và mã hiển thị tự đặt (H2506, QTN-16). Mã dài so trước.
function tlDsMa() {
  var ds = [];
  function them(ma, ra) { var k = tlChuan(ma).trim(); if (k && k.length >= 2) ds.push({ k: ' ' + k + ' ', ma: ra }); }
  dsMay().forEach(function (m) { them(m.ma, m.ma); if (m.maHT) them(m.maHT, m.ma); });
  dsChuyen().forEach(function (c) { them(c.ma, c.ma); if (c.maHT) them(c.maHT, c.ma); });
  ds.sort(function (a, b) { return b.k.length - a.k.length; });
  return ds;
}
function tlMaTuTen(ten, duongDan, dsMa) {
  var a = tlChuan(ten), b = tlChuan(duongDan);
  for (var i = 0; i < dsMa.length; i++) if (a.indexOf(dsMa[i].k) >= 0) return dsMa[i].ma;
  for (var j = 0; j < dsMa.length; j++) if (b.indexOf(dsMa[j].k) >= 0) return dsMa[j].ma;
  return '';
}
// ----- Quét thư mục Drive -----
// Đi hết cây thư mục, mỗi tệp chưa có trong danh mục thì thêm một dòng trỏ tới mã tệp (không chép tệp).
// Tệp đã có thì cập nhật đường dẫn và đánh dấu còn trên Drive. Tệp không gặp lại bị đánh dấu mất.
// Tài liệu đã bỏ khỏi danh mục (Xoa = 1) không được thêm lại: muốn nhận lại thì xoá dấu ở cột Xoa trên trang TaiLieu.
function quetDrive(u, p) {
  var id = tlGocId();
  if (!id) throw loi('TL_CHUA_NOI', 'Chưa nối thư mục Drive · 未连接云端硬盘文件夹');
  var goc = tlMoThuMuc(id), map = tlMap(), dsMa = tlDsMa(), bay = thoiGianStr();
  capNhatTieuDe('TaiLieu');
  var cu = docTaiLieu(), theoFile = {}, daCoId = {}, sua = [];
  cu.forEach(function (x) { if (x.fileId) theoFile[x.fileId] = x; daCoId[x.id] = 1; });

  var moi = [], gap = {}, demTep = 0, conNua = false;
  var hangDoi = [{ f: goc, duong: '', sau: 0, nhom: s(map[id]) }];
  while (hangDoi.length && !conNua) {
    var cur = hangDoi.shift(), it = cur.f.getFiles();
    while (it.hasNext()) {
      var tep = it.next();
      if (tep.isTrashed()) continue;
      demTep++;
      var fid = tep.getId();
      gap[fid] = true;
      var da = theoFile[fid];
      if (da) {
        if (!da.xoa && (da.duongDan !== cur.duong || !da.conTrenDrive)) {
          da.duongDan = cur.duong; da.conTrenDrive = true; da.lucQuet = bay; da.capNhat = bay; sua.push(da);
        }
        continue;
      }
      if (moi.length >= TL_QUET_TOI_DA) { conNua = true; break; }
      var mime = s(tep.getMimeType()).toLowerCase(), ten = catChu(s(tep.getName()).replace(/\.[^.]+$/, ''), 120) || s(tep.getName()).slice(0, 120);
      if (mime === 'application/vnd.google-apps.shortcut') continue;
      var o = tlMoi(u, '', ten, '', mime.indexOf('image/') === 0 ? 'ANH' : 'TEP');
      o.id = tlIdMoi(daCoId);
      o.ma = tlMaTuTen(tep.getName(), cur.duong, dsMa);
      o.nhom = cur.nhom || tlNhomTuTen(tep.getName(), cur.duong) || (mime.indexOf('image/') === 0 ? 'ANH' : 'KHAC');
      o.fileId = fid; o.mime = mime; o.kichThuoc = Number(tep.getSize()) || 0;
      o.duongDan = cur.duong; o.nguon = 'DRIVE'; o.conTrenDrive = true; o.hienHanh = true; o.lucQuet = bay;
      o.nguoiTao = u.ten; o.uidTao = u.id;
      moi.push(o);
    }
    if (conNua) break;
    if (cur.sau < TL_SAU_TOI_DA) {
      var fs = cur.f.getFolders();
      while (fs.hasNext()) {
        var con = fs.next(), tenCon = con.getName();
        hangDoi.push({ f: con, duong: cur.duong ? cur.duong + ' / ' + tenCon : tenCon, sau: cur.sau + 1, nhom: s(map[con.getId()]) || cur.nhom });
      }
    }
  }
  // Tệp của lần quét trước không gặp lại: đánh dấu mất, giữ nguyên dòng để không mất thông tin đã gán
  if (!conNua) {
    cu.forEach(function (x) {
      if (x.nguon === 'DRIVE' && !x.xoa && x.conTrenDrive && !gap[x.fileId]) { x.conTrenDrive = false; x.capNhat = bay; sua.push(x); }
    });
  }
  sua.forEach(function (x) { suaDong('TaiLieu', x._r, tlThanhDong(x)); });
  if (moi.length) themNhieu('TaiLieu', moi.map(tlThanhDong));
  PropertiesService.getScriptProperties().setProperty(TL_QUET_KEY, bay);
  ghiNhatKy(u, 'QUET_DRIVE', 'TaiLieu', id, null, { moi: moi.length, tep: demTep, conNua: conNua }, '');
  return { tlInfo: tlThongTin(), taiLieu: tlChoNguoi(u), tlFull: true, quet: { moi: moi.length, tep: demTep, conNua: conNua } };
}
// ----- Gán máy và nhóm hàng loạt -----
function ganTaiLieu(u, p) {
  var ids = (Array.isArray(p.ids) ? p.ids : []).map(function (v) { return s(v); }).filter(function (v) { return v; });
  if (!ids.length) throw loi('THIEU_CHON', 'Chưa chọn tài liệu nào · 未选择资料');
  var ma = s(p.ma).toUpperCase(), nhom = s(p.nhom);
  if (ma) kiemMaTL(ma);
  if (nhom && TL_NHOM.indexOf(nhom) < 0) throw loi('NHOM_SAI', 'Nhóm không hợp lệ · 分组无效');
  if (!ma && !nhom && p.ma === undefined) throw loi('THIEU_GAN', 'Chưa chọn máy hay nhóm · 未选择设备或分组');
  capNhatTieuDe('TaiLieu');
  var bay = thoiGianStr(), n = 0;
  docTaiLieu().forEach(function (x) {
    if (x.xoa || ids.indexOf(x.id) < 0) return;
    if (p.ma !== undefined) x.ma = ma;
    if (nhom) x.nhom = nhom;
    x.capNhat = bay; suaDong('TaiLieu', x._r, tlThanhDong(x)); n++;
  });
  ghiNhatKy(u, 'GAN_TAI_LIEU', 'TaiLieu', ids.slice(0, 20).join(','), null, { ma: ma, nhom: nhom, n: n }, '');
  return { taiLieu: tlChoNguoi(u), tlFull: true, tlInfo: tlThongTin(), n: n };
}
// Đánh dấu bản hiện hành: các tài liệu khác cùng máy và cùng nhóm thành bản cũ
function datHienHanh(u, p) {
  var x = timTL(p.id);
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var bay = thoiGianStr();
  docTaiLieu().forEach(function (v) {
    if (v.xoa || !v.ma || v.ma !== x.ma || v.nhom !== x.nhom) return;
    var can = v.id === x.id;
    if (v.hienHanh !== can) { v.hienHanh = can; v.capNhat = bay; suaDong('TaiLieu', v._r, tlThanhDong(v)); }
  });
  return { ma: x.ma, taiLieu: tlChoNguoi(u), tlFull: true };
}
function kiemMaTL(ma) {
  if (!ma || (!timMay(ma) && !dsChuyen().some(function (c) { return c.ma === ma; }))) throw loi('KHONG_CO_MAY', 'Không tìm thấy máy / chuyền · 找不到设备/产线');
}
function tlCua(ma) { return docTaiLieu().filter(function (x) { return x.ma === ma && !x.xoa; }).map(sachTL); }
// Mã tài liệu phải khác mọi mã đã có: trùng mã thì mở ra nhầm tài liệu khác.
// daCo là bản đồ các mã đang dùng; hàm tự đánh dấu mã vừa cấp để gọi nhiều lần trong một lượt vẫn khác nhau.
function tlIdMoi(daCo) { return idMoi('TL', daCo); }
function tlDsId() { return dsIdCo(docTaiLieu()); }
function tlMoi(u, ma, ten, nhom, kieu) {
  var bay = thoiGianStr();
  return { id: '', ma: ma, ten: ten,
    nhom: TL_NHOM.indexOf(s(nhom)) >= 0 ? s(nhom) : (kieu === 'ANH' ? 'ANH' : 'KHAC'), kieu: kieu, fileId: '', mime: '', kichThuoc: 0, url: '',
    daiDien: false, anhNho: '', nguoiTao: u.ten, uidTao: u.id, lucTao: bay, xoa: false, capNhat: bay,
    duongDan: '', nguon: 'APP', conTrenDrive: true, hienHanh: true, lucQuet: '' };
}
// Bỏ cờ ảnh đại diện của các tài liệu khác cùng máy
function boDaiDien(ma, giuId) {
  docTaiLieu().forEach(function (x) {
    if (x.ma === ma && x.daiDien && x.id !== giuId) { x.daiDien = false; x.capNhat = thoiGianStr(); suaDong('TaiLieu', x._r, tlThanhDong(x)); }
  });
}
function taiLenTaiLieu(u, p) {
  var ma = s(p.ma).toUpperCase(); kiemMaTL(ma);
  var ten = catChu(p.ten, 120);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên · 请输入名称');
  var m = String(p.data || '').match(/^data:([^;,]*)(?:;[^,;]*)*;base64,([\s\S]*)$/);
  if (!m) throw loi('TEP_SAI', 'Không đọc được tệp · 无法读取文件');
  var mime = s(m[1]).toLowerCase();
  if (!TL_MIME[mime]) throw loi('TEP_KHONG_HO_TRO', mime || '?');
  var bytes = Utilities.base64Decode(m[2]);
  if (!bytes || !bytes.length) throw loi('TEP_SAI', 'Không đọc được tệp · 无法读取文件');
  if (bytes.length > TL_TOI_DA) throw loi('TEP_QUA_LON', 'Tệp lớn hơn 10 MB · 文件超过10MB');
  capNhatTieuDe('TaiLieu');
  var kieu = mime.indexOf('image/') === 0 ? 'ANH' : 'TEP', o = tlMoi(u, ma, ten, p.nhom, kieu);
  o.id = tlIdMoi(tlDsId());
  var tenFile = ma + ' - ' + ten.replace(/[\\/:*?"<>|]/g, ' ') + '.' + TL_MIME[mime];
  try { o.fileId = tlFolder().createFile(Utilities.newBlob(bytes, mime, tenFile)).getId(); }
  catch (e) { throw loi('TL_KHONG_GHI_DUOC', 'App không ghi được vào thư mục Drive. Hãy chia sẻ thư mục với quyền Người chỉnh sửa · 应用无法写入该文件夹，请给予编辑权限'); }
  o.mime = mime; o.kichThuoc = bytes.length;
  if (kieu === 'ANH' && p.anhNho) { var a = luuAnhDrive(p.anhNho, ma + '_' + o.id + '_nho.jpg'); if (a) o.anhNho = a.id; }
  if (kieu === 'ANH' && p.daiDien) { boDaiDien(ma, o.id); o.daiDien = true; }
  themDong('TaiLieu', tlThanhDong(o));
  return { ma: ma, taiLieu: tlCua(ma), moi: sachTL(o) };
}
function themLienKet(u, p) {
  var ma = s(p.ma).toUpperCase(); kiemMaTL(ma);
  var ten = catChu(p.ten, 120), url = s(p.url).slice(0, 500);
  if (!ten) throw loi('THIEU_TEN', 'Chưa nhập tên · 请输入名称');
  if (!/^https?:\/\/[^\s<>"]+$/i.test(url)) throw loi('LINK_SAI', 'Liên kết phải bắt đầu bằng http:// hoặc https:// · 链接需以http(s)://开头');
  capNhatTieuDe('TaiLieu');
  var o = tlMoi(u, ma, ten, p.nhom, 'LINK'); o.id = tlIdMoi(tlDsId()); o.url = url;
  themDong('TaiLieu', tlThanhDong(o));
  return { ma: ma, taiLieu: tlCua(ma), moi: sachTL(o) };
}
function timTL(id) { return docTaiLieu().filter(function (x) { return x.id === s(id) && !x.xoa; })[0] || null; }
// Xoá khỏi danh mục. Tệp do app tải lên thì cho vào thùng rác Drive; tài liệu gốc của nhà máy (nguồn DRIVE) không bị xoá.
function xoaTaiLieu(u, p) {
  var x = timTL(p.id);
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  x.xoa = true; x.daiDien = false; x.hienHanh = false; x.capNhat = thoiGianStr();
  suaDong('TaiLieu', x._r, tlThanhDong(x));
  if (x.fileId && x.nguon !== 'DRIVE') { try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) { /* tệp đã mất: bỏ qua */ } }
  ghiNhatKy(u, 'XOA_TAI_LIEU', 'TaiLieu', x.id, { ma: x.ma, ten: x.ten, kieu: x.kieu, nguon: x.nguon }, null, '');
  return { ma: x.ma, taiLieu: tlChoNguoi(u), tlFull: true, tlInfo: tlThongTinNhe() };
}
function datDaiDien(u, p) {
  var x = timTL(p.id);
  if (!x) throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  if (x.kieu !== 'ANH') throw loi('KHONG_PHAI_ANH', 'Chỉ đặt ảnh làm ảnh đại diện · 只能设置照片为封面');
  if (!x.ma) throw loi('CHUA_GAN_MAY', 'Tài liệu chưa gán máy · 资料未关联设备');
  // Ảnh quét từ Drive chưa có ảnh nhỏ: app gửi kèm ảnh nhỏ đã nén để mọi người xem được ở đầu hồ sơ máy
  if (!x.anhNho && p.anhNho) { var a = luuAnhDrive(p.anhNho, x.ma + '_' + x.id + '_nho.jpg'); if (a) x.anhNho = a.id; }
  boDaiDien(x.ma, x.id);
  x.daiDien = true; x.capNhat = thoiGianStr();
  suaDong('TaiLieu', x._r, tlThanhDong(x));
  return { ma: x.ma, taiLieu: tlChoNguoi(u), tlFull: true };
}
// Mở tài liệu: tệp xem được và dưới 8 MB thì đưa nội dung về app; tệp lớn hoặc lạ (CAD, nén) thì trả link Drive
function layTaiLieu(p) {
  var x = timTL(p.id);
  if (!x || x.kieu === 'LINK') throw loi('KHONG_CO', 'Không tìm thấy · 找不到');
  var f;
  try { f = DriveApp.getFileById(x.fileId); } catch (e) { throw loi('KHONG_CO', 'Không tìm thấy tệp · 找不到文件'); }
  if (!tlTrongCay(f)) throw loi('KHONG_CO', 'Không tìm thấy tệp · 找不到文件');
  if (!tlMoDuoc(x)) return { id: x.id, ten: x.ten, mime: x.mime, link: f.getUrl() };
  return { id: x.id, ten: x.ten, mime: x.mime, data: 'data:' + x.mime + ';base64,' + Utilities.base64Encode(f.getBlob().getBytes()) };
}
// Tệp phải nằm trong thư mục tài liệu hoặc một thư mục con của nó (đi ngược lên cây cha)
function tlTrongCay(f) {
  var gocId = tlGocId();
  if (!gocId) return false;
  var da = {}, doi = [f], sau = 0;
  while (doi.length && sau <= TL_SAU_TOI_DA + 2) {
    var tiep = [];
    for (var i = 0; i < doi.length; i++) {
      var it = doi[i].getParents();
      while (it.hasNext()) {
        var cha = it.next(), id = cha.getId();
        if (id === gocId) return true;
        if (!da[id]) { da[id] = 1; tiep.push(cha); }
      }
    }
    doi = tiep; sau++;
  }
  return false;
}

// ===================== TIỀN ĐIỆN · 电费 =====================
// Giá điện theo ngày áp dụng (khi EVN đổi giá thì thêm dòng mới, giữ giá cũ để tính các kỳ trước)
function soDuong(v, max) { var n = Number(String(v === undefined || v === null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n > 0 && n <= max ? n : null; }
function luuGiaDien(u, p) {
  var c = docCaiDat(), truoc = { giaDien: c.giaDien, vatDien: c.vatDien, dvSanLuong: c.dvSanLuong };
  var ds = (Array.isArray(p.giaDien) ? p.giaDien : []).map(function (x) {
    var tu = ngayStr(x && x.tu), bt = soDuong(x && x.bt, 100000), cd = soDuong(x && x.cd, 100000), td = soDuong(x && x.td, 100000);
    if (!hopLeNgay(tu) || bt === null || cd === null || td === null) throw loi('GIA_SAI', 'Ngày áp dụng và 3 đơn giá phải hợp lệ · 生效日期和三个电价必须有效');
    return { tu: tu, bt: bt, cd: cd, td: td };
  }).sort(function (a, b) { return a.tu < b.tu ? -1 : 1; });
  if (!ds.length) throw loi('GIA_SAI', 'Cần ít nhất một bảng giá · 至少需要一个电价');
  for (var i = 1; i < ds.length; i++) if (ds[i].tu === ds[i - 1].tu) throw loi('GIA_TRUNG', ds[i].tu);
  var vat = Number(p.vatDien);
  if (!(isFinite(vat) && vat >= 0 && vat <= 20)) throw loi('SO_SAI', 'VAT 0–20%');
  c.giaDien = ds; c.vatDien = vat;
  if (p.dvSanLuong !== undefined) c.dvSanLuong = catChu(p.dvSanLuong, 30) || 'sản phẩm';
  ghiCaiDat(c);
  ghiNhatKy(u, 'SUA_CAI_DAT', 'CaiDat', 'giaDien', truoc, { giaDien: ds, vatDien: vat, dvSanLuong: c.dvSanLuong }, '');
  return { caiDat: { giaDien: c.giaDien, vatDien: c.vatDien, dvSanLuong: c.dvSanLuong, sanLuong: c.sanLuong } };
}
function luuSanLuong(u, p) {
  var c = docCaiDat(), thang = s(p.thang);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(thang)) throw loi('SO_SAI', 'Tháng không hợp lệ · 月份无效');
  var sl = s(p.sl) === '' ? null : soDuong(p.sl, 1e12);
  if (s(p.sl) !== '' && sl === null) throw loi('SO_SAI', 'Sản lượng phải là số dương · 产量须为正数');
  c.sanLuong = Object.assign({}, c.sanLuong || {});
  if (sl === null) delete c.sanLuong[thang]; else c.sanLuong[thang] = Math.round(sl);
  ghiCaiDat(c);
  return { caiDat: { sanLuong: c.sanLuong } };
}

// ===================== SAO LƯU · 备份 =====================
// Mỗi đêm (2 giờ sáng) chép mọi trang của Google Sheet sang một file mới trong thư mục Drive "CMMS_SaoLuu"
// của chủ sheet (riêng tư), giữ 30 bản gần nhất. Bản sao chỉ có dữ liệu, không kèm mã Apps Script.
var SAO_LUU_KEY = 'SAO_LUU_FOLDER_ID', SAO_LUU_GIU = 30, SAO_LUU_TEN = 'Sao lưu CMMS ', LUU_TRU_TEN = 'Lưu trữ CMMS năm ';
function saoLuuFolder() {
  var ps = PropertiesService.getScriptProperties(), id = ps.getProperty(SAO_LUU_KEY);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* thư mục đã bị xoá → tạo lại */ } }
  var f = DriveApp.createFolder('CMMS_SaoLuu');
  ps.setProperty(SAO_LUU_KEY, f.getId());
  return f;
}
function trongThuMuc(f, thuMuc) {
  var it = f.getParents(), id = thuMuc.getId();
  while (it.hasNext()) { if (it.next().getId() === id) return true; }
  return false;
}
// Chép từng trang sang file mới (không dùng makeCopy để khỏi nhân bản cả mã Apps Script)
function chepSangFileMoi(ten, cacTrang) {
  var dich = SpreadsheetApp.create(ten), dau = dich.getSheets()[0];
  try {
    if (cacTrang.length) {
      // File mới có sẵn một trang trống tên theo ngôn ngữ tài khoản ("Trang tính1", "Sheet1"…). Nếu Sheet chính cũng có trang
      // tên đó thì setName bên dưới báo trùng tên và cả bản sao lưu hỏng → đổi trang trống sang tên tạm không trùng trước.
      var co = {}, tam = '__tam', n = 0;
      cacTrang.forEach(function (sh) { co[sh.getName()] = 1; });
      while (co[tam]) tam = '__tam' + (++n);
      dau.setName(tam);
    }
    cacTrang.forEach(function (sh) { sh.copyTo(dich).setName(sh.getName()); });
    if (cacTrang.length) dich.deleteSheet(dau);
    DriveApp.getFileById(dich.getId()).moveTo(saoLuuFolder());
  } catch (e) {
    // Hỏng giữa chừng: bỏ file dở vào thùng rác, để không sót file sao lưu thiếu trang ở thư mục gốc Drive
    try { DriveApp.getFileById(dich.getId()).setTrashed(true); } catch (e2) { /* bỏ qua, báo lỗi gốc */ }
    throw e;
  }
  return dich;
}
function saoLuu(lyDo, khongDon) {
  var bay = thoiGianStr(), ten = SAO_LUU_TEN + bay.slice(0, 16) + (lyDo ? ' · ' + lyDo : '');
  var dich = chepSangFileMoi(ten, SpreadsheetApp.getActive().getSheets());
  var o = { id: dich.getId(), ten: ten, luc: bay, lyDo: lyDo || '' }, ps = PropertiesService.getScriptProperties();
  ps.setProperty('SAO_LUU_CUOI', JSON.stringify(o));
  ps.deleteProperty('SAO_LUU_LOI');
  if (!khongDon) donSaoLuu();
  return o;
}
function dsFileSaoLuu() {
  var out = [], it = saoLuuFolder().getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed() || f.getName().indexOf(SAO_LUU_TEN) !== 0) continue;
    out.push(f);
  }
  return out.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
}
function donSaoLuu() { dsFileSaoLuu().slice(SAO_LUU_GIU).forEach(function (f) { f.setTrashed(true); }); }
// Hàm chạy theo lịch hằng đêm
function saoLuuTuDong() {
  if (docCaiDat().saoLuuTat) return;
  try { saoLuu('Tự động'); } catch (e) {
    PropertiesService.getScriptProperties().setProperty('SAO_LUU_LOI', JSON.stringify({ luc: thoiGianStr(), loi: String(e && e.message || e).slice(0, 300) }));
  }
}
function datLichSaoLuu() {
  var co = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'saoLuuTuDong'; });
  if (!co) ScriptApp.newTrigger('saoLuuTuDong').timeBased().everyDays(1).atHour(2).inTimezone(TZ).create();
}
function docJsonProp(k) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(k) || 'null'); } catch (e) { return null; } }
function thongTinSaoLuu() {
  var c = docCaiDat();
  var lich = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'saoLuuTuDong'; });
  return {
    bat: !c.saoLuuTat, lich: lich, gio: 2, giu: SAO_LUU_GIU, cuoi: docJsonProp('SAO_LUU_CUOI'), loi: docJsonProp('SAO_LUU_LOI'),
    thuMuc: saoLuuFolder().getUrl(),
    ds: dsFileSaoLuu().map(function (f) {
      var ten = f.getName(), lyDo = ten.split(' · ').slice(1).join(' · ');
      return { id: f.getId(), ten: ten, luc: tgStr(f.getDateCreated()), lyDo: lyDo, url: f.getUrl() };
    })
  };
}
function caiSaoLuu(u, p) {
  var c = docCaiDat(), truoc = !c.saoLuuTat;
  c.saoLuuTat = p.bat === false;
  ghiCaiDat(c);
  if (!c.saoLuuTat) { try { datLichSaoLuu(); } catch (e) { /* chưa cấp quyền ScriptApp */ } }
  ghiNhatKy(u, 'SUA_CAI_DAT', 'CaiDat', 'saoLuu', { bat: truoc }, { bat: !c.saoLuuTat }, '');
  return thongTinSaoLuu();
}
// Khôi phục: đưa mọi bảng dữ liệu về như trong bản sao lưu. Trước đó tự sao lưu bản hiện tại để có thể quay lại.
function khoiPhuc(u, p) {
  var id = s(p.id), f = null;
  if (!p.dongY) throw loi('CAN_DONG_Y', 'Cần xác nhận trước khi khôi phục · 恢复前需确认');
  if (/^[A-Za-z0-9_-]{6,80}$/.test(id)) { try { f = DriveApp.getFileById(id); } catch (e) { f = null; } }
  if (!f || f.isTrashed() || !trongThuMuc(f, saoLuuFolder()) || f.getName().indexOf(SAO_LUU_TEN) !== 0) throw loi('KHONG_CO', 'Không tìm thấy bản sao lưu · 找不到备份');
  var nguon = SpreadsheetApp.openById(id), ss = SpreadsheetApp.getActive();
  var an = saoLuu('Trước khi khôi phục', true);
  var bang = [];
  Object.keys(BANG).forEach(function (ten) {
    var a = nguon.getSheetByName(ten); if (!a) return;
    var vals = a.getDataRange().getValues(), sh = ss.getSheetByName(ten) || ss.insertSheet(ten);
    sh.clearContents();
    if (!vals.length || !vals[0].length) return;
    if (sh.getMaxRows() < vals.length) sh.insertRowsAfter(sh.getMaxRows(), vals.length - sh.getMaxRows());
    if (sh.getMaxColumns() < vals[0].length) sh.insertColumnsAfter(sh.getMaxColumns(), vals[0].length - sh.getMaxColumns());
    sh.getRange(1, 1, vals.length, vals[0].length).setValues(vals);
    bang.push(ten);
  });
  ghiNhatKy(u, 'KHOI_PHUC', 'SaoLuu', id, { banAnToan: an.ten }, { tu: f.getName(), bang: bang }, catChu(p.lyDo, 200));
  return { ok: true, bang: bang, tu: f.getName(), banAnToan: an };
}

// ----- Lưu trữ dữ liệu cũ: chuyển các dòng của một năm (cũ hơn năm ngoái) sang file riêng để Sheet chính luôn nhẹ -----
// Chỉ chuyển lịch sử bảo dưỡng, việc đã đóng / huỷ và nhật ký. Chỉ số điện giữ lại vì cần để tính tiêu thụ các kỳ sau.
var LUU_TRU_BANG = {
  LichSu: function (r, c) { return namCua(r[c.Ngay]); },
  CongViec: function (r, c) { var tt = s(r[c.TrangThai]); return tt === 'DONG' || tt === 'HUY' ? namCua(r[c.LucXong] || r[c.LucTao]) : 0; },
  NhatKy: function (r, c) { return namCua(r[c.ThoiGian]); },
  TangCa: function (r, c) { return namCua(r[c.Ngay]); }
};
function namCua(v) { var t = v instanceof Date ? tgStr(v) : s(v); return /^\d{4}-/.test(t) ? Number(t.slice(0, 4)) : 0; }
function cotCua(ten) { var o = {}; BANG[ten].forEach(function (k, i) { o[k] = i; }); return o; }
function docLuuTru() { return docJsonProp('LUU_TRU') || {}; }
function luuTruCongKhai(x) { return x ? { luc: x.luc, dem: x.dem } : null; }
function namToiDaLuuTru() { return Number(homNayStr().slice(0, 4)) - 2; }
// Số dòng có thể chuyển, theo năm và theo bảng
function demLuuTru() {
  var max = namToiDaLuuTru(), out = {};
  Object.keys(LUU_TRU_BANG).forEach(function (ten) {
    var c = cotCua(ten);
    docTho(ten).forEach(function (r) {
      var y = LUU_TRU_BANG[ten](r, c);
      if (!y || y > max) return;
      out[y] = out[y] || {}; out[y][ten] = (out[y][ten] || 0) + 1;
    });
  });
  return out;
}
function luuTruNam(u, p) {
  var nam = Math.round(Number(p.nam)), max = namToiDaLuuTru();
  if (!(nam >= 2000 && nam <= max)) throw loi('NAM_SAI', 'Chỉ chuyển được dữ liệu năm ' + max + ' trở về trước · 只能归档' + max + '年及以前的数据');
  var ss = SpreadsheetApp.getActive(), reg = docLuuTru(), cu = reg[String(nam)], dich = null, dem = {}, an = null;
  Object.keys(LUU_TRU_BANG).forEach(function (ten) {
    var sh = ss.getSheetByName(ten); if (!sh || sh.getLastRow() < 2) return;
    var c = cotCua(ten), vals = sh.getRange(1, 1, sh.getLastRow(), BANG[ten].length).getValues(), giu = [vals[0]], di = [];
    for (var i = 1; i < vals.length; i++) { if (LUU_TRU_BANG[ten](vals[i], c) === nam) di.push(vals[i]); else giu.push(vals[i]); }
    if (!di.length) return;
    if (!an) an = saoLuu('Trước khi lưu trữ năm ' + nam);
    if (!dich) {
      if (cu) { try { dich = SpreadsheetApp.openById(cu.id); } catch (e) { dich = null; } }
      if (!dich) dich = chepSangFileMoi(LUU_TRU_TEN + nam, []);
    }
    var t = dich.getSheetByName(ten);
    if (!t) {
      t = dich.insertSheet(ten);
      if (t.getMaxColumns() < BANG[ten].length) t.insertColumnsAfter(t.getMaxColumns(), BANG[ten].length - t.getMaxColumns());
      t.getRange(1, 1, 1, BANG[ten].length).setValues([BANG[ten]]);
    }
    var r0 = Math.max(1, t.getLastRow()) + 1;
    if (t.getMaxRows() < r0 + di.length) t.insertRowsAfter(t.getMaxRows(), r0 + di.length - t.getMaxRows());
    t.getRange(r0, 1, di.length, BANG[ten].length).setValues(di);
    sh.getRange(1, 1, vals.length, BANG[ten].length).clearContent();
    sh.getRange(1, 1, giu.length, BANG[ten].length).setValues(giu);
    dem[ten] = di.length;
  });
  if (!dich) return { dem: {}, luuTru: reg, nam: demLuuTru() };
  // Bỏ trang trống mặc định của file mới
  dich.getSheets().forEach(function (sh) { if (!BANG[sh.getName()] && dich.getSheets().length > 1) dich.deleteSheet(sh); });
  var tong = (cu && cu.dem) || {};
  Object.keys(dem).forEach(function (k) { tong[k] = (tong[k] || 0) + dem[k]; });
  reg[String(nam)] = { id: dich.getId(), url: dich.getUrl(), luc: thoiGianStr(), dem: tong };
  PropertiesService.getScriptProperties().setProperty('LUU_TRU', JSON.stringify(reg));
  ghiNhatKy(u, 'LUU_TRU', 'SaoLuu', String(nam), null, { dem: dem, file: dich.getId() }, '');
  return { dem: dem, luuTru: reg, nam: demLuuTru(), banAnToan: an };
}

// ===================== Báo tin (Telegram / email) =====================
function docCaiDat() {
  var t = PropertiesService.getScriptProperties().getProperty('CAI_DAT'), o = {};
  try { o = JSON.parse(t || '{}') || {}; } catch (e) { o = {}; }
  var c = {};
  Object.keys(CAI_DAT_MAC_DINH).forEach(function (k) { c[k] = o[k] !== undefined ? o[k] : CAI_DAT_MAC_DINH[k]; });
  return c;
}
function ghiCaiDat(c) { PropertiesService.getScriptProperties().setProperty('CAI_DAT', JSON.stringify(c)); }
function docLoiBaoTin() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('BAO_TIN_LOI') || 'null'); } catch (e) { return null; }
}
function ghiLoiBaoTin(ds) {
  if (ds.length) PropertiesService.getScriptProperties().setProperty('BAO_TIN_LOI', JSON.stringify({ luc: thoiGianStr(), loi: ds.join(' | ').slice(0, 500) }));
}
function layCaiDatBaoTin() {
  var c = docCaiDat();
  var lich = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'nhacHangNgay'; }).length > 0;
  return {
    nhacTruoc: c.nhacTruoc, gio: c.gio, tgBat: c.tgBat, tgCo: !!c.tgToken, tgDuoi: c.tgToken ? c.tgToken.slice(-4) : '',
    tgChat: c.tgChat, tgTen: c.tgTen, mailBat: c.mailBat, baoXong: c.baoXong, baoViec: c.baoViec, baoSX: c.baoSX, linkApp: c.linkApp, lichBat: lich,
    wwBat: c.wwBat, wwCo: !!c.wwUrl, wwTen: c.wwTen, wwDuoi: c.wwUrl ? c.wwUrl.slice(-4) : '',
    loi: docLoiBaoTin(),
    nhanMail: dsNguoiDung().filter(function (x) { return x.hoatDong && x.email; }).map(function (x) { return x.ten + ' <' + x.email + '>'; })
  };
}
function luuCaiDatBaoTin(p) {
  var c = docCaiDat();
  if (p.nhacTruoc !== undefined) {
    var n = Math.round(Number(p.nhacTruoc));
    if (!(n >= 0 && n <= 30)) throw loi('SO_SAI', 'Số ngày 0–30');
    c.nhacTruoc = n;
  }
  if (p.gio !== undefined) {
    var g = Math.round(Number(p.gio));
    if (!(g >= 0 && g <= 23)) throw loi('SO_SAI', 'Giờ 0–23');
    c.gio = g;
  }
  ['tgBat', 'wwBat', 'mailBat', 'baoXong', 'baoViec', 'baoSX'].forEach(function (k) { if (p[k] !== undefined) c[k] = !!p[k]; });
  if (p.xoaTg) { c.tgToken = ''; c.tgChat = ''; c.tgTen = ''; c.tgBat = false; }
  if (s(p.tgToken)) c.tgToken = s(p.tgToken);
  if (p.tgChat !== undefined) { c.tgChat = s(p.tgChat); c.tgTen = catChu(p.tgTen, 80); }
  if (s(p.linkApp)) c.linkApp = s(p.linkApp).slice(0, 300);
  if (p.xoaWw) { c.wwUrl = ''; c.wwTen = ''; c.wwBat = false; }
  if (s(p.wwUrl)) {
    if (!wwHopLe(p.wwUrl)) throw loi('WW_URL_SAI', 'Địa chỉ webhook robot nhóm không đúng · 群机器人 Webhook 地址不正确');
    c.wwUrl = s(p.wwUrl).slice(0, 300);
  }
  if (p.wwTen !== undefined) c.wwTen = catChu(p.wwTen, 80);
  if (c.tgBat && (!c.tgToken || !c.tgChat)) throw loi('TG_CHUA_DU', 'Chưa đủ mã bot và nhóm Telegram');
  if (c.wwBat && !c.wwUrl) throw loi('WW_CHUA_DU', 'Chưa nhập địa chỉ webhook robot nhóm · 未填写群机器人 Webhook');
  ghiCaiDat(c);
  datLichNhac(c.gio);
  return layCaiDatBaoTin();
}
function datLichNhac(gio) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'nhacHangNgay') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('nhacHangNgay').timeBased().everyDays(1).atHour(Number(gio) || 0).inTimezone(TZ).create();
}
function goiTelegram(token, method, body) {
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body || {}), muteHttpExceptions: true
  });
  try { return JSON.parse(r.getContentText()) || {}; } catch (e) { return { ok: false, description: 'HTTP ' + r.getResponseCode() }; }
}
function timNhomTelegram(p) {
  var token = s(p.tgToken) || docCaiDat().tgToken;
  if (!token) throw loi('TG_THIEU_MA', 'Chưa nhập mã bot');
  var o = goiTelegram(token, 'getUpdates', {});
  if (!o.ok) throw loi('TG_MA_SAI', o.description || 'Mã bot không đúng');
  var thay = {}, ds = [];
  (o.result || []).forEach(function (up) {
    var msg = up.message || up.channel_post || up.edited_message || up.my_chat_member;
    var c = msg && msg.chat;
    if (!c || thay[c.id]) return;
    thay[c.id] = 1;
    ds.push({ id: String(c.id), ten: c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.username || String(c.id), nhom: c.type !== 'private' });
  });
  ds.sort(function (a, b) { return (b.nhom ? 1 : 0) - (a.nhom ? 1 : 0); });
  return { chats: ds };
}
function guiTelegram(c, text) {
  var o = goiTelegram(c.tgToken, 'sendMessage', { chat_id: c.tgChat, text: text, parse_mode: 'HTML', disable_web_page_preview: true });
  if (!o.ok && o.parameters && o.parameters.migrate_to_chat_id) {
    c.tgChat = String(o.parameters.migrate_to_chat_id);
    ghiCaiDat(c);
    o = goiTelegram(c.tgToken, 'sendMessage', { chat_id: c.tgChat, text: text, parse_mode: 'HTML', disable_web_page_preview: true });
  }
  if (!o.ok) throw new Error('Telegram: ' + (o.description || 'lỗi gửi'));
}
// ----- WeChat Work · 企业微信: robot nhóm -----
// Chỉ nhận đúng địa chỉ webhook của robot nhóm, không cho gửi dữ liệu nhà máy đi chỗ khác.
var WW_TIEN = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send';
function wwHopLe(u) { return s(u).slice(0, WW_TIEN.length) === WW_TIEN && /[?&]key=[A-Za-z0-9-]{10,}/.test(s(u)); }
// Tin đang soạn theo kiểu Telegram (HTML). WeChat Work ăn Markdown nên đổi thẻ sang Markdown rồi trả chữ về như cũ.
function mdTuHtml(t) {
  return String(t)
    .replace(/<a href="([^"]*)">([\s\S]*?)<\/a>/g, '[$2]($1)')
    .replace(/<\/?b>/g, '**')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
// WeChat Work giới hạn 4096 byte mỗi tin; chữ Việt và chữ Trung đều 3 byte nên cắt theo byte cho chắc.
function catByte(t, toiDa) {
  t = String(t);
  var b = 0, i = 0;
  for (; i < t.length; i++) {
    var c = t.charCodeAt(i);
    b += c < 128 ? 1 : c < 2048 ? 2 : 3;
    if (b > toiDa) return t.slice(0, i - 1) + '…';
  }
  return t;
}
function guiWeCom(c, text) {
  if (!wwHopLe(c.wwUrl)) throw new Error('WeChat Work: địa chỉ webhook không đúng');
  var r = UrlFetchApp.fetch(c.wwUrl, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ msgtype: 'markdown', markdown: { content: catByte(mdTuHtml(text), 3800) } }),
    muteHttpExceptions: true
  });
  var o = {};
  try { o = JSON.parse(r.getContentText()) || {}; } catch (e) { o = { errcode: -1, errmsg: 'HTTP ' + r.getResponseCode() }; }
  if (o.errcode) throw new Error('WeChat Work ' + o.errcode + ': ' + (o.errmsg || 'lỗi gửi'));
  return 'ok';
}
function guiEmail(tieuDe, text, html) {
  var ds = dsNguoiDung().filter(function (x) { return x.hoatDong && x.email; }).map(function (x) { return x.email; });
  if (!ds.length) throw new Error('Email: chưa có người nhận (nhập email ở màn Người dùng)');
  MailApp.sendEmail({ to: ds.join(','), subject: tieuDe, body: text, htmlBody: html, name: 'Lịch bảo dưỡng 设备保养' });
  return ds.length;
}
function escH(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function tomTat(homNay, nhacTruoc) {
  var t = { qua: [], nay: [], sap: [] };
  dsMay().forEach(function (m) {
    if (!m.hoatDong || !m.hanKeTiep) return;
    var d = soNgay(m.hanKeTiep, homNay);
    var o = { ma: m.ma, ten: m.ten, han: m.hanKeTiep, d: d };
    if (d < 0) t.qua.push(o); else if (d === 0) t.nay.push(o); else if (d <= nhacTruoc) t.sap.push(o);
  });
  t.qua.sort(function (a, b) { return a.d - b.d; });
  t.sap.sort(function (a, b) { return a.d - b.d; });
  t.dien = thieuSoDien(homNay);
  t.choDuyet = docChiSo().filter(function (x) { return x.trangThai === 'CHO_DUYET'; }).length;
  var cv = docCongViec().filter(function (x) { return CV_MO.indexOf(x.trangThai) >= 0; });
  t.cvQua = cv.filter(function (x) { return x.han && x.han < homNay && x.trangThai !== 'CHO_GIAO'; })
    .sort(function (a, b) { return a.han < b.han ? -1 : 1; })
    .map(function (x) { return { so: x.so, ten: hai(x.tieuDe, x.tieuDeDich), nguoi: x.nguoiLam, han: x.han }; });
  t.cvCho = cv.filter(function (x) { return x.trangThai === 'CHO_GIAO'; }).length;
  t.kd = kdSapHet(homNay, Math.max(nhacTruoc, KD_NHAC_TRUOC));   // kiểm định nhắc sớm hơn: xin lịch kiểm định mất thời gian
  return t;
}
var KD_NHAC_TRUOC = 30;          // số ngày nhắc trước khi hết hạn kiểm định
function coNhacKD(t) { return !!(t.kd && (t.kd.qua.length || t.kd.sap.length)); }
function coNhac(t) { return !!(t.qua.length || t.nay.length || t.sap.length || t.dien || t.choDuyet || (t.cvQua && t.cvQua.length) || t.cvCho || coNhacKD(t) || coNhacSX(t)); }
// ===================== v2.86: phần Sản xuất trong tin nhắc hằng ngày =====================
// Hai ca của hôm nay: số chuyền chạy / tổng, số lần đổi mã, số máy nén khí cần mở (đủ / thiếu); máy nén khí đến giờ bảo dưỡng.
// Tin gửi vào nhóm chat nên KHÔNG có mã, tên sản phẩm — chỉ số đếm.
var MNK_NHAC_GIO = 200;   // còn bao nhiêu giờ chạy thì nhắc (giống app)
function khLineS(m) { m = s(m).toUpperCase(); return /^\d{1,3}$/.test(m) ? 'VKY' + ('00' + m).slice(-Math.max(2, m.length)) : m; }
function khChuanS(x) { return s(x).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/NONWING/g, 'NOWING'); }
// QUY TẮC Ô VÀNG (Kai 21/12/2026 — hay bị nhầm, đọc kỹ): trên biểu kế hoạch, ô mã TÔ VÀNG là sản phẩm ĐƯỢC ĐỔI SANG;
// ô không vàng đứng trước nó là sản phẩm đang chạy (đổi TỪ). Chuyền chưa đổi xong thì các ngày sau biểu thường ghi lại cả cặp
// "mã cũ (không vàng) + mã vàng": đó vẫn là MỘT lần đổi cũ → mới (tính vào ca gần nhất còn ghi), KHÔNG phải đổi ngược mới → cũ
// lúc chuyển ca. Chuyền đã chạy mã vàng thì tự đổi ca giữ mã vàng, không quay về mã cũ (doiCaTheoKH).
// Các lần đổi của một chuyền từ dãy dòng đã nối theo ca ({ i, ma, ten, vang }) — giống khDoiSeq trong app. Trả [{ tu, den, i, giuaCa }]
function khDoiSeqS(seq) {
  var out = [], tr = null, cuoi = null, cho = null;
  for (var k = 0; k < seq.length; k++) {
    var x = seq[k];
    if (cho) {
      if (x.vang) {   // ca này ghi lại mã cũ rồi một ô vàng: vẫn là lần đổi chưa xong (mã vàng khác thì kế hoạch đã đổi đích) → tính ở ca này
        cho.tu = tr; cho.den = x; cho.i = x.i; cho.giuaCa = false;
        out.push(cho); cuoi = cho; cho = null; tr = x; continue;
      }
      if (x.i === cho.caGhiLai && x.ma === tr.ma) { tr = x; continue; }
      cho = null;     // ca ghi lại mã cũ mà không có ô vàng: lần đổi trước chưa làm, hoãn → không có lần đổi nào (không phải đổi ngược)
    }
    if (tr ? tr.ma !== x.ma : x.vang) {
      if (tr && tr.vang && tr.i !== x.i && !x.vang && cuoi && cuoi.den === tr && cuoi.tu && cuoi.tu.ma === x.ma) {
        out.splice(out.indexOf(cuoi), 1); cho = cuoi; cho.caGhiLai = x.i; cuoi = null; tr = x; continue;   // ca sau ghi lại mã cũ: chưa đổi
      }
      var e = { tu: tr, den: x, i: x.i, giuaCa: !!(tr && tr.i !== x.i) };
      out.push(e); cuoi = e;
    }
    tr = x;
  }
  return out;
}

// Các lần đổi mã (giống app): nối các ca theo giờ bắt đầu, đọc theo quy tắc ô vàng (khDoiSeqS).
// ds: các ca đã xếp theo giờ bắt đầu (dsKeHoach). Trả [{ m, i: chỉ số ca, dongGoi: cùng tên sản phẩm, chỉ đổi đóng gói }]
function khDoiMaS(ds) {
  var thuTu = {}, out = [];
  ds.forEach(function (o) { Object.keys(o.theo || {}).forEach(function (m) { thuTu[m] = 1; }); });
  Object.keys(thuTu).forEach(function (m) {
    var seq = [];
    ds.forEach(function (o, i) { ((o.theo || {})[m] || []).forEach(function (x) { if (x.ma || x.ten) seq.push({ i: i, ma: x.ma, ten: x.ten, vang: x.vang }); }); });
    khDoiSeqS(seq).forEach(function (e) {
      var tr = e.tu, x = e.den;
      out.push({ m: m, i: e.i, tu: tr ? tr.ma : '', den: x.ma, dongGoi: !!(tr && khChuanS(tr.ten) && khChuanS(tr.ten) === khChuanS(x.ten)) });
    });
  });
  return out;
}
// Máy nén khí: giờ chạy còn lại tới mốc bảo dưỡng (giống app: số ghi gần nhất − số lúc bảo dưỡng)
function mnkConLaiS(mn, gc) {
  return mn.filter(function (m) { return m.hoatDong; }).map(function (m) {
    var cuoi = null;
    gc.forEach(function (x) {
      if (x.mnkID !== m.id) return;
      if (!cuoi || x.ngayGhi > cuoi.ngayGhi || (x.ngayGhi === cuoi.ngayGhi && Number(x.gio) > Number(cuoi.gio))) cuoi = x;
    });
    var bd = Number(m.gioBD) || 0, gio = cuoi ? Number(cuoi.gio) || 0 : bd, ck = Number(m.chuKyGio) || MNK_CK_GIO;
    return { id: m.id, ten: m.ten, con: Math.round((ck - Math.max(0, gio - bd)) * 10) / 10 };
  });
}
function tomTatSX(homNay) {
  var o = { ca: [], mnk: { qua: [], sap: [] } };
  try {
    var ds = dsKeHoach(true), chs = dsChuyen().filter(function (c) { return c.hoatDong; }), mn = docMayNen();
    var hd = mn.filter(function (x) { return x.hoatDong; }), doi = khDoiMaS(ds);
    [false, true].forEach(function (dem) {
      var id = homNay + (dem ? '|dem' : '|ngay'), i = -1;
      ds.forEach(function (x, k) { if (x.id === id) i = k; });
      var r = { dem: dem, co: i >= 0 };
      if (i >= 0) {
        var theo = ds[i].theo || {};
        var chay = chs.filter(function (c) { return (theo[khLineS(c.ma)] || []).length; }).map(function (c) { return c.ma; });
        var tk = chay.length ? mnkTinhCan(mn, chay, chs) : { can: 0, tongKhi: 0, motMay: 0 };
        r.chay = chay.length; r.tong = chs.length; r.dangChay = !!ds[i].dangChay;
        r.doi = doi.filter(function (x) { return x.i === i && !x.dongGoi; }).length;
        r.can = tk.can; r.coMay = hd.length; r.thieu = Math.max(0, Math.round((tk.tongKhi - hd.length * tk.motMay) * 10) / 10);
      }
      o.ca.push(r);
    });
    mnkConLaiS(mn, docGioChay()).forEach(function (m) {
      if (m.con <= 0) o.mnk.qua.push(m); else if (m.con <= MNK_NHAC_GIO) o.mnk.sap.push(m);
    });
  } catch (e) { o.loi = String((e && e.message) || e); }
  return o;
}
function coNhacSX(t) { return !!(t.sx && (t.sx.ca.some(function (x) { return x.co; }) || t.sx.mnk.qua.length || t.sx.mnk.sap.length)); }
function noiDungNhac(t, homNay, c, thu) {
  var TOI_DA = 30;
  function dong(o, loai) {
    if (loai === 'qua') return o.ten + ' — quá ' + (-o.d) + ' ngày · 逾期' + (-o.d) + '天 (' + ngayVN(o.han) + ')';
    if (loai === 'sap') return ngayVN(o.han).slice(0, 5) + ' — ' + o.ten + ' (còn ' + o.d + ' ngày · 还有' + o.d + '天)';
    return o.ten;
  }
  var nhom = [
    { k: 'qua', tg: '🔴 Quá hạn · 逾期', mau: '#C8372D' },
    { k: 'nay', tg: '🟠 Hôm nay · 今天', mau: '#E4731B' },
    { k: 'sap', tg: '🔵 Sắp đến (≤' + c.nhacTruoc + ' ngày) · 即将到期', mau: '#3565B8' }
  ];
  var tieuDe = (thu ? '[Gửi thử · 测试] ' : '') + 'Nhắc bảo dưỡng · 保养提醒 ' + ngayVN(homNay) +
    ' — ' + t.qua.length + ' quá hạn, ' + t.nay.length + ' hôm nay' +
    (t.dien ? ', số điện còn ' + t.dien.thieu.length + ' công tơ' : '') +
    (t.cvQua && t.cvQua.length ? ', ' + t.cvQua.length + ' việc quá hạn' : '');
  var tg = '<b>' + (thu ? '[Gửi thử · 测试] ' : '') + '🔧 NHẮC BẢO DƯỠNG · 保养提醒</b>\n' + ngayVN(homNay) + '\n';
  var text = tieuDe + '\n';
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#16211F">' +
    '<h2 style="margin:0 0 8px">Nhắc bảo dưỡng · 保养提醒 — ' + ngayVN(homNay) + '</h2>';
  var coGi = false;
  nhom.forEach(function (g) {
    var ds = t[g.k];
    if (!ds.length) return;
    coGi = true;
    tg += '\n<b>' + g.tg + ' (' + ds.length + ')</b>\n';
    text += '\n' + g.tg + ' (' + ds.length + ')\n';
    html += '<h3 style="margin:14px 0 4px;color:' + g.mau + '">' + escH(g.tg) + ' (' + ds.length + ')</h3><ul style="margin:0;padding-left:18px">';
    ds.slice(0, TOI_DA).forEach(function (o) {
      tg += '• ' + escH(dong(o, g.k)) + '\n';
      text += '- ' + dong(o, g.k) + '\n';
      html += '<li>' + escH(dong(o, g.k)) + '</li>';
    });
    if (ds.length > TOI_DA) {
      var them = '… và ' + (ds.length - TOI_DA) + ' máy khác · 等' + (ds.length - TOI_DA) + '台';
      tg += escH(them) + '\n'; text += them + '\n'; html += '<li>' + escH(them) + '</li>';
    }
    html += '</ul>';
  });
  if (t.dien) {
    coGi = true;
    var dt = '⚡ Ghi số điện kỳ ' + ngayVN(t.dien.ky).slice(0, 5) + ' · 抄电表 — còn ' + t.dien.thieu.length + '/' + t.dien.tong + ' công tơ';
    tg += '\n<b>' + escH(dt) + '</b>\n'; text += '\n' + dt + '\n';
    html += '<h3 style="margin:14px 0 4px;color:#2F62B8">' + escH(dt) + '</h3><ul style="margin:0;padding-left:18px">';
    var TOI_DA_CT = 20;
    t.dien.thieu.slice(0, TOI_DA_CT).forEach(function (n) { tg += '• ' + escH(n) + '\n'; text += '- ' + n + '\n'; html += '<li>' + escH(n) + '</li>'; });
    if (t.dien.thieu.length > TOI_DA_CT) {
      var con = '… và ' + (t.dien.thieu.length - TOI_DA_CT) + ' công tơ khác · 等' + (t.dien.thieu.length - TOI_DA_CT) + '块电表';
      tg += escH(con) + '\n'; text += con + '\n'; html += '<li>' + escH(con) + '</li>';
    }
    html += '</ul>';
  }
  if (coNhacKD(t)) {
    coGi = true;
    var kdTD = '🛡 Kiểm định thiết bị · 设备检定 — ' + t.kd.qua.length + ' quá hạn · 逾期, ' + t.kd.sap.length + ' sắp hết hạn · 即将到期';
    tg += '\n<b>' + escH(kdTD) + '</b>\n'; text += '\n' + kdTD + '\n';
    html += '<h3 style="margin:14px 0 4px;color:#C8372D">' + escH(kdTD) + '</h3><ul style="margin:0;padding-left:18px">';
    var kdDong = function (o) {
      return (o.nghiemNgat ? '⚠ ' : '') + o.ten + ' — ' +
        (o.d < 0 ? 'quá hạn ' + (-o.d) + ' ngày · 逾期' + (-o.d) + '天' : 'còn ' + o.d + ' ngày · 还有' + o.d + '天') +
        ' (' + ngayVN(o.hetHan) + ')';
    };
    t.kd.qua.concat(t.kd.sap).slice(0, 20).forEach(function (o) {
      tg += '• ' + escH(kdDong(o)) + '\n'; text += '- ' + kdDong(o) + '\n'; html += '<li>' + escH(kdDong(o)) + '</li>';
    });
    if (t.kd.qua.length + t.kd.sap.length > 20) {
      var kdCon = '… và ' + (t.kd.qua.length + t.kd.sap.length - 20) + ' thiết bị khác · 等' + (t.kd.qua.length + t.kd.sap.length - 20) + '台';
      tg += escH(kdCon) + '\n'; text += kdCon + '\n'; html += '<li>' + escH(kdCon) + '</li>';
    }
    html += '</ul>';
  }
  if (t.choDuyet) {
    coGi = true;
    var cd = '⚠ ' + t.choDuyet + ' số điện/nước ngoại lệ chờ Quản lý duyệt · ' + t.choDuyet + '条抄表异常待审核';
    tg += '\n<b>' + escH(cd) + '</b>\n'; text += '\n' + cd + '\n'; html += '<h3 style="margin:14px 0 4px;color:#C8372D">' + escH(cd) + '</h3>';
  }
  if ((t.cvQua && t.cvQua.length) || t.cvCho) {
    coGi = true;
    var sv = '📋 Công việc · 工作: ' + (t.cvQua ? t.cvQua.length : 0) + ' quá hạn · 逾期' + (t.cvCho ? ', ' + t.cvCho + ' chưa giao · 未派工' : '');
    tg += '\n<b>' + escH(sv) + '</b>\n'; text += '\n' + sv + '\n';
    html += '<h3 style="margin:14px 0 4px;color:#C8372D">' + escH(sv) + '</h3><ul style="margin:0;padding-left:18px">';
    (t.cvQua || []).slice(0, 20).forEach(function (o) {
      var d = '#' + o.so + ' ' + o.ten + ' — ' + (o.nguoi || '?') + ' — hạn · 期限 ' + ngayVN(o.han).slice(0, 5);
      tg += '• ' + escH(d) + '\n'; text += '- ' + d + '\n'; html += '<li>' + escH(d) + '</li>';
    });
    html += '</ul>';
  }
  if (coNhacSX(t)) {
    coGi = true;
    var sxTD = '🏭 Sản xuất hôm nay · 今日生产 ' + ngayVN(homNay).slice(0, 5), sxDs = [];
    t.sx.ca.forEach(function (r) {
      var tenCa = r.dem ? 'Ca đêm · 夜班' : 'Ca ngày · 白班';
      if (!r.co) { sxDs.push(tenCa + ': chưa có kế hoạch · 暂无计划'); return; }
      sxDs.push(tenCa + ': ' + r.chay + '/' + r.tong + ' chuyền chạy · 线开' +
        (r.doi ? ' · đổi mã ' + r.doi + ' lần · 换料' + r.doi + '次' : '') +
        ' · cần mở ' + r.can + ' máy nén khí · 需开空压机' + r.can + '台' +
        (r.can > r.coMay ? ' ⚠ có ' + r.coMay + ' máy, thiếu ' + soGon(r.thieu) + ' m³/phút · 现有' + r.coMay + '台，缺' + soGon(r.thieu) + ' m³/分钟' : ''));
    });
    t.sx.mnk.qua.forEach(function (m) { sxDs.push('🔴 ' + m.ten + ' — quá giờ bảo dưỡng ' + soGon(-m.con) + ' h · 保养超时' + soGon(-m.con) + '小时'); });
    t.sx.mnk.sap.forEach(function (m) { sxDs.push('🟠 ' + m.ten + ' — còn ' + soGon(m.con) + ' h tới bảo dưỡng · 距保养还有' + soGon(m.con) + '小时'); });
    tg += '\n<b>' + escH(sxTD) + '</b>\n'; text += '\n' + sxTD + '\n';
    html += '<h3 style="margin:14px 0 4px;color:#3442C9">' + escH(sxTD) + '</h3><ul style="margin:0;padding-left:18px">';
    sxDs.forEach(function (d) { tg += '• ' + escH(d) + '\n'; text += '- ' + d + '\n'; html += '<li>' + escH(d) + '</li>'; });
    html += '</ul>';
  }
  if (!coGi) {
    var khong = 'Không có máy nào đến hạn · 没有到期的设备';
    tg += '\n' + khong + '\n'; text += '\n' + khong + '\n'; html += '<p>' + khong + '</p>';
  }
  if (c.linkApp) {
    tg += '\n👉 <a href="' + escH(c.linkApp) + '">Mở app · 打开应用</a>';
    text += '\nMở app · 打开应用: ' + c.linkApp;
    html += '<p><a href="' + escH(c.linkApp) + '">Mở app · 打开应用</a></p>';
  }
  html += '</div>';
  return { tieuDe: tieuDe, tg: tg, text: text, html: html, coGi: coGi };
}

// Trigger hằng ngày (tạo bằng datLichNhac)
function nhacHangNgay() {
  try { taoViecLap(false); } catch (e) { console.log('taoViecLap: ' + (e && e.message || e)); }
  try { guiTinCho(); } catch (e) { console.log('guiTinCho: ' + (e && e.message || e)); }   // báo tin giao việc của mẫu lặp lại
  try { dichBu(60, true); } catch (e) { console.log('dichBu: ' + (e && e.message || e)); }
  var c = docCaiDat();
  if (!c.tgBat && !c.wwBat && !c.mailBat) return;
  var homNay = homNayStr(), t = tomTat(homNay, c.nhacTruoc);
  if (c.baoSX !== false) t.sx = tomTatSX(homNay);
  if (!coNhac(t)) return;
  var nd = noiDungNhac(t, homNay, c, false), loiDs = [];
  if (c.tgBat) { try { guiTelegram(c, nd.tg); } catch (e) { loiDs.push(String(e.message || e)); } }
  if (c.wwBat) { try { guiWeCom(c, nd.tg); } catch (e) { loiDs.push(String(e.message || e)); } }
  if (c.mailBat) { try { guiEmail(nd.tieuDe, nd.text, nd.html); } catch (e) { loiDs.push(String(e.message || e)); } }
  ghiLoiBaoTin(loiDs);
}
function guiThu() {
  var c = docCaiDat();
  if (!c.tgBat && !c.wwBat && !c.mailBat) throw loi('CHUA_BAT', 'Chưa bật kênh báo tin nào');
  var homNay = homNayStr(), t = tomTat(homNay, c.nhacTruoc);
  if (c.baoSX !== false) t.sx = tomTatSX(homNay);
  var nd = noiDungNhac(t, homNay, c, true);
  var kq = { tg: null, ww: null, mail: null }, loiDs = [];
  if (c.tgBat) { try { guiTelegram(c, nd.tg); kq.tg = 'ok'; } catch (e) { kq.tg = String(e.message || e); loiDs.push(kq.tg); } }
  if (c.wwBat) { try { guiWeCom(c, nd.tg); kq.ww = 'ok'; } catch (e) { kq.ww = String(e.message || e); loiDs.push(kq.ww); } }
  if (c.mailBat) { try { kq.mail = guiEmail(nd.tieuDe, nd.text, nd.html); } catch (e) { kq.mail = String(e.message || e); loiDs.push(kq.mail); } }
  if (loiDs.length) ghiLoiBaoTin(loiDs); else PropertiesService.getScriptProperties().deleteProperty('BAO_TIN_LOI');
  return kq;
}
function soGon(v) { return String(Math.round(Number(v) * 1000) / 1000); }
function tomTatChiTiet(ct) {
  if (!ct) return '';
  var t = '';
  if (ct.kt.length) {
    var loi = ct.kt.filter(function (h) { return h.kq === 'LOI'; });
    t += 'Kiểm tra · 检查: ' + (ct.kt.length - loi.length) + '/' + ct.kt.length + ' đạt · 合格' +
      (loi.length ? '\n⚠ ' + loi.map(function (h) { return escH(h.ten + (h.gc ? ' (' + h.gc + ')' : '')); }).join('; ') : '') + '\n';
  }
  if (ct.so.length) {
    t += 'Số đo · 测量: ' + ct.so.map(function (h) { return escH(h.ten) + ' ' + soGon(h.v) + (h.dv ? ' ' + escH(h.dv) : '') + (h.vuot ? ' ⚠' : ''); }).join('; ') + '\n';
  }
  if (ct.lk.length) {
    t += 'Linh kiện · 零件: ' + ct.lk.map(function (k) { return escH(k.ten) + ' ×' + soGon(k.sl) + (k.dv ? ' ' + escH(k.dv) : '') + (k.loai === 'BOSUNG' ? ' (bổ sung · 补充)' : ''); }).join('; ') + '\n';
  }
  return t;
}
function guiTinCho() {
  if (!TIN_CHO.length) return;
  var ds = TIN_CHO; TIN_CHO = [];
  var c;
  try { c = docCaiDat(); } catch (e) { return; }
  var coTg = c.tgBat && c.tgToken && c.tgChat, coWw = c.wwBat && c.wwUrl;
  if (!coTg && !coWw) return;
  var loiDs = [];
  ds.forEach(function (tin) {
    var txt = '';
    if (tin.loai === 'xong' && c.baoXong) {
      var b = tin.ban;
      txt = '✅ <b>Đã bảo dưỡng · 已保养</b>: ' + escH(tin.may.ten) + '\n' +
        'Ngày · 日期: ' + ngayVN(b.ngay) + ' · Người làm · 执行人: ' + escH(b.nguoi) + '\n' +
        (b.ghiChu ? 'Ghi chú · 备注: ' + escH(b.ghiChu) + '\n' : '') + tomTatChiTiet(b.chiTiet) +
        'Hạn kế tiếp · 下次: ' + ngayVN(tin.may.hanKeTiep);
    } else if (tin.loai === 'giao' && c.baoViec) {
      txt = tinGiaoViec(tin, c);
    }
    if (!txt) return;
    if (coTg) { try { guiTelegram(c, txt); } catch (e) { loiDs.push(String(e.message || e)); } }
    if (coWw) { try { guiWeCom(c, txt); } catch (e) { loiDs.push(String(e.message || e)); } }
  });
  ghiLoiBaoTin(loiDs);
}
var TEN_UU_CV = { GAP: '🔴 Gấp · 紧急', CAO: '🟠 Cao · 高', TB: '' };
function tinGiaoViec(tin, c) {
  var t = '📋 <b>GIAO VIỆC · 派工</b> → ' + escH(tin.lam.ten) + (tin.phu.length ? ' + ' + escH(tin.phu.map(function (n) { return n.ten; }).join(', ')) : '') + '\n' +
      tin.ds.map(function (x) {
        return '• #' + x.so + ' ' + escH(hai(x.tieuDe, x.tieuDeDich)) + (TEN_UU_CV[x.uuTien] ? ' ' + TEN_UU_CV[x.uuTien] : '') + (x.han ? ' — hạn · 期限 ' + ngayVN(x.han).slice(0, 5) : '');
      }).join('\n') + '\nGiao bởi · 派工人: ' + escH(tin.boi);
  if (c.linkApp) t += '\n👉 <a href="' + escH(c.linkApp) + '">Mở app · 打开应用</a>';
  return t;
}
// ===================== Mục kiểm tra, linh kiện MẪU (chỉ bản xem thử) =====================
function mauKiemTra() {
  var ds = dsMay();
  if (ds.some(function (m) { return m.hangMuc.length || m.linhKien.length; })) return;
  capNhatTieuDe('May'); capNhatTieuDe('LichSu');
  var mau = {
    'Máy in phun · 喷印机': {
      hangMuc: [
        { id: 'HM01', ten: 'Vệ sinh đầu phun · 清洁喷头', kieu: 'OK' },
        { id: 'HM02', ten: 'Mức mực, dung môi · 墨水、溶剂液位', kieu: 'OK' },
        { id: 'HM03', ten: 'Ống mực, rò rỉ · 墨管、泄漏', kieu: 'OK' },
        { id: 'HM04', ten: 'Quạt, lọc gió · 风扇、空气过滤', kieu: 'OK' },
        { id: 'HM05', ten: 'Áp suất mực · 墨水压力', kieu: 'SO', dv: 'bar', min: 2.5, max: 3.5 },
        { id: 'HM06', ten: 'Nhiệt độ đầu in · 喷头温度', kieu: 'SO', dv: '°C', min: 15, max: 40 }
      ],
      linhKien: [
        { id: 'LK01', ten: 'Lọc mực chính · 主墨水过滤器', quyCach: '10 µm', dv: 'cái · 个', sl: 1, ghiChu: '' },
        { id: 'LK02', ten: 'Lọc gió · 空气过滤器', quyCach: '', dv: 'cái · 个', sl: 1, ghiChu: '' },
        { id: 'LK03', ten: 'Gioăng đầu phun · 喷头密封圈', quyCach: 'Φ12', dv: 'cái · 个', sl: 2, ghiChu: '' },
        { id: 'LK04', ten: 'Mực in · 墨水', quyCach: '500 ml', dv: 'chai · 瓶', sl: '', ghiChu: 'Vật tư tiêu hao · 耗材' },
        { id: 'LK05', ten: 'Dung môi · 溶剂', quyCach: '500 ml', dv: 'chai · 瓶', sl: '', ghiChu: 'Vật tư tiêu hao · 耗材' }
      ]
    },
    'Khí nén · 空压机': {
      hangMuc: [
        { id: 'HM01', ten: 'Mức dầu máy nén · 空压机油位', kieu: 'OK' },
        { id: 'HM02', ten: 'Xả nước bình chứa · 储气罐排水', kieu: 'OK' },
        { id: 'HM03', ten: 'Vệ sinh lọc gió · 清洁空气滤芯', kieu: 'OK' },
        { id: 'HM04', ten: 'Dây curoa · 皮带', kieu: 'OK' },
        { id: 'HM05', ten: 'Áp suất khí · 气压', kieu: 'SO', dv: 'bar', min: 6, max: 8 },
        { id: 'HM06', ten: 'Nhiệt độ khí xả · 排气温度', kieu: 'SO', dv: '°C', min: 70, max: 95 }
      ],
      linhKien: [
        { id: 'LK01', ten: 'Lọc gió · 空气滤芯', quyCach: '', dv: 'cái · 个', sl: 6, ghiChu: '1 cái/máy · 每台1个' },
        { id: 'LK02', ten: 'Lọc dầu · 机油滤芯', quyCach: '', dv: 'cái · 个', sl: 6, ghiChu: '' },
        { id: 'LK03', ten: 'Lọc tách dầu · 油分离器', quyCach: '', dv: 'cái · 个', sl: 6, ghiChu: '' },
        { id: 'LK04', ten: 'Dầu máy nén · 空压机油', quyCach: 'ISO VG46', dv: 'lít · 升', sl: 120, ghiChu: '' },
        { id: 'LK05', ten: 'Dây curoa · 皮带', quyCach: 'SPA 1250', dv: 'sợi · 条', sl: 6, ghiChu: '' }
      ]
    }
  };
  var luc = thoiGianStr();
  ds.forEach(function (m) {
    var x = mau[m.nhom];
    if (!x) return;
    m.hangMuc = JSON.parse(JSON.stringify(x.hangMuc)); m.linhKien = JSON.parse(JSON.stringify(x.linhKien));
    m.capNhat = luc;
    suaDong('May', m._r, mayThanhDong(m));
  });
  function kt(ds, loi) {
    return ds.filter(function (h) { return h.kieu === 'OK'; }).map(function (h) {
      return { id: h.id, ten: h.ten, kq: loi[h.id] ? 'LOI' : 'DAT', gc: loi[h.id] || '' };
    });
  }
  function so(ds, v) {
    return ds.filter(function (h) { return h.kieu === 'SO'; }).map(function (h, i) {
      return { id: h.id, ten: h.ten, v: v[i], dv: h.dv, min: h.min, max: h.max, vuot: v[i] < h.min || v[i] > h.max };
    });
  }
  function lk(ds, a) {
    return a.map(function (r) {
      var k = ds.filter(function (y) { return y.id === r[0]; })[0];
      return { id: k.id, ten: k.ten, quyCach: k.quyCach, dv: k.dv, sl: r[1], loai: r[2] || 'THAY' };
    });
  }
  var ip = mau['Máy in phun · 喷印机'], kn = mau['Khí nén · 空压机'];
  var ct = {
    'M001|2026-09-06': { kt: kt(ip.hangMuc, {}), so: so(ip.hangMuc, [3.1, 27]), lk: lk(ip.linhKien, [['LK04', 2, 'BOSUNG'], ['LK05', 3, 'BOSUNG']]) },
    'M009|2026-09-06': { kt: kt(ip.hangMuc, {}), so: so(ip.hangMuc, [3.0, 26]), lk: lk(ip.linhKien, [['LK05', 2, 'BOSUNG']]) },
    'M002|2026-09-19': { kt: kt(ip.hangMuc, {}), so: so(ip.hangMuc, [2.9, 28]), lk: lk(ip.linhKien, [['LK01', 1], ['LK04', 1, 'BOSUNG']]) },
    'M005|2026-09-19': { kt: kt(ip.hangMuc, { HM04: 'Quạt kêu to · 风扇噪音大' }), so: so(ip.hangMuc, [3.2, 31]), lk: lk(ip.linhKien, [['LK02', 1]]) },
    'M008|2026-09-22': { kt: kt(ip.hangMuc, {}), so: so(ip.hangMuc, [3.0, 29]), lk: [] },
    'M001|2026-09-22': { kt: kt(ip.hangMuc, { HM03: 'Ống mực nứt, đã thay · 墨管裂，已更换' }), so: so(ip.hangMuc, [2.4, 30]),
      lk: lk(ip.linhKien, [['LK01', 1], ['LK03', 2], ['LK05', 2, 'BOSUNG']]) },
    'M038|2026-09-22': { kt: kt(kn.hangMuc, {}), so: so(kn.hangMuc, [7.2, 86]), lk: lk(kn.linhKien, [['LK01', 2], ['LK04', 18, 'BOSUNG']]) }
  };
  docLichSu().forEach(function (x) {
    var c = ct[x.ma + '|' + x.ngay];
    if (!c || x.chiTiet) return;
    x.chiTiet = sachChiTiet(c);
    suaDong('LichSu', x._r, lsThanhDong(x));
  });
}

// ===================== Cài đặt lần đầu =====================
// Chạy hàm này một lần trong trình soạn Apps Script (nó cũng hỏi cấp quyền).
function caiDatBanDau() {
  ['May', 'LichSu', 'NguoiDung', 'CongTo', 'ChiSo', 'NhatKy', 'CongViec', 'ViecLap', 'Chuyen', 'TangCa',
    'LichTruc', 'NguoiTruc', 'PhanCa', 'NhapKho'].forEach(trang);
  thuocTinh('SALT'); thuocTinh('TOKEN_KEY');
  if (!dsNguoiDung().length) {
    var bay = thoiGianStr();
    themNhieu('NguoiDung', [
      ['U001', 'Quản trị', 'admin', bamPin('111111'), '', 1, bay, 'NV001', '管理员', '', '', '', ''],
      ['U002', 'Quản lý', 'quanly', bamPin('222222'), '', 1, bay, 'NV002', '主管', '', '', '', ''],
      ['U003', 'Kỹ thuật', 'kythuat', bamPin('333333'), '', 1, bay, 'NV003', '技术员', '', '', '', '']
    ]);
  }
  if (!dsMay().length) {
    var luc = thoiGianStr(), ten = {};
    themNhieu('May', MAU_MAY.map(function (m) {
      ten[m[0]] = m[1];
      return [m[0], m[1], '', m[2], '', m[3], m[4], '', 1, luc];
    }));
    if (!docLichSu().length) {
      themNhieu('LichSu', MAU_LS.map(function (h, i) {
        return ['LS' + (1000 + i), h[0], ten[h[0]] || '', h[1], h[1], h[2], h[3], 'Nhập từ Excel · Excel导入',
          h[1] + ' 00:00:00', 'OK', '', '', ''];
      }));
    }
  }
  napChuyen();
  napNguoiTruc();
  var c = docCaiDat();
  ghiCaiDat(c);
  try { datLichNhac(c.gio); } catch (e) { /* chạy lại sau khi cấp quyền */ }
  try { MailApp.getRemainingDailyQuota(); } catch (e) { /* chạm quyền gửi thư */ }
  return 'Đã cài xong · 安装完成. NV001/111111 · NV002/222222 · NV003/333333';
}

// ===================== Số điện từ file Excel =====================
// Mỗi công tơ: [tên, loại, hệ số, hoạt động, ghi chú, [chỉ số theo từng kỳ trong ky (null = không có)]]
// gc: ghi chú của từng số, khoá 'công tơ|kỳ' (số thứ tự) · gk: ghi chú chung cho cả kỳ
// [DL_EXCEL] tạo bằng tools/excel_dien.py — không sửa tay
var DL_EXCEL = {"nguon":"Sổ điện Credible T1–T10/2026 (đến kỳ 10/10)","ky":["2025-12-31","2026-01-10","2026-01-20","2026-01-31","2026-02-10","2026-02-20","2026-02-28","2026-03-10","2026-03-20","2026-03-31","2026-04-10","2026-04-20","2026-04-30","2026-05-10","2026-05-20","2026-05-31","2026-06-10","2026-06-20","2026-06-30","2026-07-10","2026-07-20","2026-07-31","2026-08-10","2026-08-20","2026-08-31","2026-09-10","2026-09-20","2026-09-30","2026-10-10"],"gc":{"0|0":"Sổ ghi 17259 (thiếu dấu thập phân) · 原表记17259","0|1":"Sổ ghi 20377 (thiếu dấu thập phân) · 原表记20377","0|2":"Sổ ghi 23771 (thiếu dấu thập phân) · 原表记23771","0|3":"Sổ ghi 28169 (thiếu dấu thập phân) · 原表记28169","0|4":"Sổ ghi 31486 (thiếu dấu thập phân) · 原表记31486","0|6":"Sổ ghi 34055 (thiếu dấu thập phân) · 原表记34055","0|7":"Sổ ghi 38063 (thiếu dấu thập phân) · 原表记38063","0|8":"Sổ ghi 42441 (thiếu dấu thập phân) · 原表记42441","0|9":"Sổ ghi 47288 (thiếu dấu thập phân) · 原表记47288","0|10":"Sổ ghi 51923 (thiếu dấu thập phân) · 原表记51923","0|11":"Sổ ghi 56551 (thiếu dấu thập phân) · 原表记56551"},"gk":{"16":"Ghi ngày 12/06 · 6月12日抄表"},"ct":[
  ["Tủ điện tổng số 1 · 1号总配电柜","ha",1000,1,"Công tơ hiển thị MWh, hệ số 1000 để ra kWh. Sổ T1–T4/2026 ghi thiếu dấu thập phân (vd 60524), đã chia 10 · 电表显示MWh，倍率1000换算为kWh。1–4月原表漏写小数点，已除以10",[1725.9,2037.7,2377.1,2816.9,3148.6,null,3405.5,3806.3,4244.1,4728.8,5192.3,5655.1,6052.4,6448.6,6870.6,7429.0,7942.8,8315.4,8696.1,null,null,9953.6,10378.0,10860.0,11306.0,11694,12145,12544,12925]],
  ["Tủ điện tổng số 2 · 2号总配电柜","ha",1000,1,"Công tơ hiển thị MWh, hệ số 1000 để ra kWh · 电表显示MWh，倍率1000换算为kWh",[255.0,314.3,384.0,475.3,544.0,null,549.26,600.42,673.87,768.27,864.46,968.32,1049.5,1140.6,1248.5,1377.2,1501.7,1588.1,1711.5,null,null,2072.6,2192.3,2333.2,2483.7,2574.6,2694.7,2720.6,2765.2]],
  ["Máy nén khí số 1 · 空压机1号","nhanh",1,1,"",[171234.0,189218.0,207471.0,228270.0,236206.0,null,242929.0,252512.0,269532.0,279032.0,289028.0,294996.0,299703.53,309273.71,319649.9,349314.06,375330.43,400329.87,424354.43,null,null,490563.4,515303.4,542325.25,571229.87,594446.43,623372.87,649854.87,671573.12]],
  ["Máy nén khí số 2 · 空压机2号","nhanh",1,1,"",[129728.0,155459.0,182234.0,216700.0,228671.0,null,246271.0,274148.0,304639.0,337809.0,368691.0,398246.0,422767.18,445333.56,474341.93,508867.9,534276.18,546958.5,557167.68,null,null,593928.5,609064.31,630963.31,642631.37,658618.12,670581,677209.37,688616.68]],
  ["Máy nén khí số 3 · 空压机3号","nhanh",1,1,"",[220612.0,220663.0,220758.0,220993.0,245155.0,null,258744.0,272286.0,286495.0,307293.0,324376.0,344916.0,365330.18,386986.34,408200.93,441471.75,460702.43,468857.03,474922.87,null,null,500999.43,513657.09,525761.5,535154.68,539021.68,546372.5,551026.25,556201.75]],
  ["Máy nén khí số 4 · 空压机4号","nhanh",1,1,"",[184443.0,206862.0,230738.0,263118.0,283444.0,null,291630.0,312114.0,333873.0,360027.0,384781.0,409604.0,430569.0,445470.0,464392.31,471154.25,495850.81,520841.5,548171.87,null,null,639347.12,665528.5,693500.0,718118.0,743670.75,772427.12,791438.06,818146.68]],
  ["Máy nén khí số 5 · 空压机5号","nhanh",1,1,"",[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,0.0,0.0,0.0,24.42,null,null,507.25,702.12,2013.8,15036.7,17406.52,27044.25,35080.37,41294.42]],
  ["Máy nén khí số 6 · 空压机6号","nhanh",1,1,"",[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,0.0,22.39,110.27,10756.59,null,null,35594.0,41051.39,48614.52,53782.35,59702.07,65431.35,70156.02,72860.62]],
  ["Máy sấy lạnh · 冷干机","nhanh",1,1,"",[12345.0,13126.0,13989.0,15143.0,16106.0,null,16822.0,18024.0,19279.0,20781.0,22179.0,23573.0,24735.79,25888.18,27290.15,28992.15,30609.21,32041.25,33605.66,null,null,38424.48,39839.42,41400.66,42901.58,44191.55,45816.63,46978.64,50237.7]],
  ["VKY01","nhanh",1,1,"",[104150.0,120790.0,137752.0,159602.0,177475.0,null,189115.0,207262.0,225240.0,243799.0,261392.0,278745.0,292245.81,306854.4,322878.06,342194.4,360808.53,369580.18,381213.59,null,null,403163.43,414466.31,416085.21,417472.9,418531.56,419945.87,431882.87,436337.78]],
  ["VKY02","nhanh",1,1,"",[179250.0,209254.0,244408.0,286471.0,319198.0,null,343579.0,377355.0,415658.0,454607.0,487509.0,526139.0,554874.18,582497.06,613563.37,653805.18,691907.12,718774.0,748128.62,null,null,846583.37,874447.18,911100.87,941786.5,970318.62,1004529,1038467,1069913]],
  ["VKY03","nhanh",1,1,"",[160523.0,193606.0,226249.0,266027.0,300093.0,null,321202.0,353437.0,390003.0,423548.0,457940.0,492794.0,519895.0,548277.31,583273.68,621169.37,656156.31,683075.62,722825.68,null,null,845364.18,886014.0,932106.68,975897.5,1010071,1053539,1061085,1080045]],
  ["VKY04","nhanh",1,1,"",[146248.0,183465.0,217811.0,269302.0,303317.0,null,326268.0,366869.0,409894.0,457490.0,499459.0,537246.0,566213.31,598866.37,634479.68,678060.0,723603.12,757835.68,800601.87,null,null,930237.18,972691.37,1022016.0,1068098.0,1105118,1150323,1157783,1179632]],
  ["VKY06","nhanh",1,1,"",[168347.0,189922.0,212948.0,243602.0,262249.0,null,278221.0,301580.0,327474.0,353718.0,379367.0,403299.0,424146.31,442412.09,465941.59,493343.68,497376.15,507539.18,508745.0,null,null,532633.56,551437.31,574260.87,594860.37,615109.62,637145.12,659209.12,677662.37]],
  ["VKY08","nhanh",1,1,"",[325053.0,345372.0,364435.0,381890.0,406734.0,null,416237.0,437587.0,461688.0,486250.0,510357.0,531642.0,551143.37,568692.75,589100.87,611481.25,632890.18,651006.93,670541.68,null,null,718608.38,736355.56,758672.37,780813.87,799467.31,823255.68,840149.68,852537.62]],
  ["VKY09","nhanh",1,1,"",[null,null,null,null,null,null,0.0,0.0,8478.0,27634.0,46418.0,64427.0,79868.7,95151.87,111914.85,133066.75,152723.79,160584.84,174250.15,null,null,222580.2,237185.0,255246.96,272376.03,285957.53,287468.31,288287.84,288621.31]],
  ["VKY10","nhanh",1,1,"",[null,null,null,null,null,null,0.0,0.0,0.0,147.59,336.0,692.0,960.99,1314.11,1753.92,2297.77,2826.25,3201.21,3626.95,null,null,4653.13,5050.82,5511.91,5940.0,6098.27,6119.51,6132.53,6136.87]],
  ["VKY12","nhanh",1,1,"",[41340.0,42444.0,43104.0,44864.0,45928.0,null,46512.0,47891.05,49248.0,50431.0,51288.0,52609.0,53386.17,54543.47,55874.47,56644.17,57142.85,57936.02,58612.44,null,null,60402.6,61354.87,62006.02,62017.25,63375.85,63904.27,67999.27,82373.39]],
  ["VKY15","nhanh",1,1,"",[53696.0,74911.0,96238.0,125029.0,147619.0,null,162727.0,185245.0,208777.0,234137.0,254868.0,275864.0,294667.56,314391.5,334929.93,359842.53,384546.25,401994.31,421241.0,null,null,460962.31,482846.9,507061.4,531535.87,554162,578784.62,599607.31,623149.87]],
  ["VKY17","nhanh",1,1,"",[445790.0,463574.0,480632.0,505209.0,516358.0,null,527900.0,546499.0,569153.0,590887.0,606397.0,625903.0,643387.31,658596.12,677955.5,698773.12,720465.68,735933.25,748250.18,null,null,803936.37,823353.5,845129.0,866776.37,884324.31,905603.5,923731.31,940186.81]],
  ["VKY18","nhanh",1,1,"",[205992.0,225221.0,244554.0,268590.0,286049.0,null,299889.0,319555.0,342190.0,364626.0,386969.0,402444.0,420521.18,433384.56,450701.0,474994.5,497122.09,513853.25,532537.31,null,null,575261.87,595545.56,615621.62,637259.18,655512.68,676075.81,691896.43,700260.37]],
  ["VKY21","nhanh",1,1,"",[80085.0,91855.0,103669.0,118771.0,130454.0,null,138235.0,149695.0,162982.0,176372.0,189009.0,200949.0,210995.26,221009.01,232393.29,245809.9,258827.73,265898.93,268831.62,null,null,283971.43,294079.81,300667.37,301169.75,301765.18,302683.06,306364,306684.78]],
  ["VKY23","nhanh",1,1,"",[402741.0,426671.0,449892.0,481749.0,503541.0,null,519263.0,543156.0,569533.0,595597.0,621541.0,644622.0,666121.5,687561.81,711674.0,741418.87,769559.62,791336.87,814553.18,null,null,896142.12,920719.87,949160.87,975411.68,999068.31,1027171,1052226,1073302]],
  ["VKY16 · VKYC4","nhanh",1,1,"Sổ Excel T1–T7/2026 ghi tên VKYC4 · 原表1–7月名称为VKYC4",[72096.0,98354.0,131382.0,178613.0,235139.0,null,277058.0,331704.0,388097.0,459436.0,527912.0,594343.0,653648.62,716638.12,747366.62,813819.56,882216.0,927498.62,977047.62,null,null,1159127.0,1204731.0,1264646.0,1324215.0,1371506,1433134,1485413,1543618]],
  ["VKY13","nhanh",1,1,"",[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,0.0,0.0,87.94,9803.29,14966.4,37324.05,38161.44,39104.8]],
  ["Điều hòa xưởng 1 · 车间空调1","nhanh",1,1,"",[377396.0,379687.0,384191.0,387674.0,390515.0,null,395613.0,410400.0,425668.0,447864.0,477792.0,512972.0,539561.0,567333.87,601151.62,646444.81,688084.0,716143.37,738063.62,null,null,842575.62,874870.12,913813.75,950886.62,981455.87,1017276,1047268,1072828]],
  ["Điều hòa xưởng 2 · 车间空调2","nhanh",1,1,"",[64363.0,65725.0,73864.0,78960.0,85412.0,null,96748.0,122301.0,147282.0,182542.0,219276.0,258235.0,287397.4,317616.56,359699.96,411487.18,461979.06,498090.4,540460.06,null,null,675831.31,715542.87,761045.18,805548.62,840214.62,878619.75,912386.87,942214.93]],
  ["Trạm sạc xe nâng · 叉车充电站","nhanh",1,1,"",[18282.0,19614.0,20938.0,22809.0,24280.0,null,25266.0,26988.0,28775.0,30772.0,32678.0,34405.0,36199.3,37960.47,39828.02,42083.66,44074.57,45516.62,47221.73,null,null,52635.83,54332.72,56445.87,58421.68,59919.25,61725.71,63219.38,64349.68]],
  ["Nhà xe · 车库","nhanh",1,1,"",[6980.0,7567.0,8170.0,8943.0,9589.0,null,10033.0,10646.0,11349.0,12048.0,12624.0,13249.0,13850.26,14549.01,15292.84,16042.81,16826.12,17491.2,18175.65,null,null,19959.29,20612.32,21289.68,22187.4,22815.01,23739.67,24518.57,25270.67]],
  ["Văn phòng · 办公室","nhanh",1,1,"",[104701.0,106671.0,108898.0,111506.0,113352.0,null,115714.0,118514.0,121672.0,126778.0,132622.0,139351.0,144490.96,150399.04,157911.84,170188.71,180949.96,188942.7,198955.07,null,null,227058.2,234686.29,245148.67,252883.12,261268.57,269518.87,277885.21,285106.28]],
  ["Nhà bếp · 厨房","nhanh",1,1,"",[95552.0,101668.0,108721.0,117465.0,124243.0,null,128904.0,135980.0,143347.0,151315.0,158585.0,165491.0,171740.28,178265.87,184973.09,193869.87,202419.71,208435.92,215858.12,null,null,238473.37,245400.9,252687.42,260106.75,266117.18,274018.56,280222.81,286510.9]],
  ["Xử lí nước thải · 污水处理","nhanh",1,1,"",[19367.0,19985.0,21177.0,22634.0,23701.0,null,24618.0,25850.0,27085.0,28434.0,29543.0,30702.0,31763.89,33114.19,34170.86,35511.62,36735.52,37600.19,38707.27,null,null,41769.54,42555.63,43325.75,44251.35,44854.83,45246.55,45557.18,45879.14]],
  ["Bảo vệ · 保安室","nhanh",1,1,"",[12886.0,13337.0,13795.0,14356.0,14779.0,null,15637.0,16122.0,16629.0,17244.0,17960.0,18704.0,19326.42,20129.9,20824.91,22011.5,23027.8,23778.34,24760.17,null,null,27311.01,28128.95,29108.28,29902.2,30828.21,31591.55,32435.42,33208.93]],
  ["DB-XF1.2","nhanh",1,1,"",[74186.0,78832.0,83078.0,90050.0,95142.0,null,99048.0,104631.0,110265.0,116788.0,123136.0,129194.0,134788.46,140214.73,146177.12,153518.29,160473.93,165625.26,171746.26,null,null,192673.71,199078.87,206215.46,213189.26,218757.65,225834.53,232071.48,238885.98]],
  ["Cửa cuốn X2.1 · 卷帘门 X2.1","nhanh",1,1,"",[15505.0,16371.0,17250.0,18344.0,19195.0,null,19835.0,20708.0,21518.0,22400.0,23171.0,24129.0,24882.14,25708.35,26671.19,27923.46,29041.3,29837.15,30888.88,null,null,34163.41,35056.83,36157.51,37241.85,38078.26,39143.33,40042.35,41047.23]],
  ["Cửa cuốn X2.2 · 卷帘门 X2.2","nhanh",1,1,"",[26689.0,29765.0,33978.0,39163.0,43139.0,null,45617.0,50263.0,55174.0,60910.0,66009.0,71198.0,75722.37,80693.77,86005.36,92960.4,99352.6,103311.37,108144.23,null,null,122865.05,127944.92,133009.12,137926.37,142260.29,146729.34,150832.12,154901.93]],
  ["Cửa cuốn X1 · 卷帘门 X1","nhanh",1,1,"",[26958.0,27264.0,27842.0,28639.0,29070.0,null,29567.0,31377.0,33356.0,35514.0,37569.0,40134.0,42347.47,45082.29,46942.64,49698.56,52227.44,53654.83,55523.01,null,null,62214.57,64087.24,66531.22,69383.37,72001.6,74772.87,76725.73,78798.83]],
  ["Hút khói X1 · 排烟 X1","nhanh",1,1,"",[775.0,781.0,787.0,793.0,800.0,null,838.0,862.0,886.0,913.0,1095.0,1118.0,1138.84,1183.8,1214.91,1237.31,1301.59,1340.44,1362.33,null,null,1661.4,1775.9,1849.58,1870.46,1894.3,1914.5,1975.47,2013.53]],
  ["Hút khói X2 · 排烟 X2","nhanh",1,1,"",[1457.0,1490.0,1522.0,1562.0,1593.0,null,1827.0,2121.0,2190.0,2259.0,2438.0,2473.0,2506.6,2649.37,2721.11,2755.41,2845.01,2876.28,2913.17,null,null,3230.67,3285.86,3380.26,3410.33,3436.61,3466.39,3529.55,3552.5]],
  ["Chiếu sáng X1 · 照明 X1","nhanh",1,1,"",[124255.0,129975.0,135688.0,142988.0,148318.0,null,152427.0,157895.0,163700.0,170259.0,176607.0,183303.0,189196.5,195568.68,201488.34,209382.73,217559.6,223116.17,229958.84,null,null,252481.73,259485.2,266991.31,275078.56,281684.06,289976.12,296726.68,303566.75]],
  ["Chiếu sáng X2 · 照明 X2","nhanh",1,1,"",[57492.0,63036.0,68731.0,75698.0,81006.0,null,85057.0,90682.0,96338.0,102802.0,109004.0,115502.0,121253.92,127405.68,133602.04,141566.01,149344.17,155195.1,162211.45,null,null,184738.78,191869.76,200006.68,207857.17,214258.01,221614.88,228121.43,234752.81]],
  ["Máy mài (công tơ cũ) · 磨床（旧表）","nhanh",1,0,"Đã thay công tơ mới tháng 7/2026 · 2026年7月已换新表",[null,null,null,null,null,null,null,null,null,null,null,null,100.09,121.69,160.14,440.08,747.06,791.74,838.46,null,null,897.84,null,null,null,null,null,null,null]],
  ["Máy mài · 磨床","nhanh",1,1,"Công tơ mới lắp tháng 7/2026 · 2026年7月新装电表",[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,0.0,null,null,83.4,149.92,281.27,339.64,372.07,470.7,528.45,567.32]],
  ["PCCC · 消防","nhanh",1,1,"",[null,null,null,null,null,null,null,null,null,null,null,null,954.54,989.9,995.34,1000.25,1003.04,1004.54,1007.59,null,null,1023.65,1041.34,1269.65,1288.65,1291.34,1292.4,1294.3,1295.09]]
]};
// [DL_EXCEL] hết

// Lượng khí nén từng chuyền dùng (m³/phút), theo bảng dùng khí của nhà máy.
// Chuyền nào không có trong bảng thì để trống, app báo "chưa khai" chứ không tính bừa.
var DL_KHI_NEN = { VKY01: 5, VKY02: 6, VKY03: 6, VKY04: 7, VKY06: 6, VKY08: 6, VKY09: 5,
  VKY12: 6, VKY13: 12, VKY15: 6, VKY17: 6, VKY18: 6, VKY21: 5, VKY23: 6 };

// [DL_CHUYEN] 16 chuyền theo Sổ cái quản lý cơ sở vật chất (VKY-PR-E01-03 Rev.1), thứ tự cột như CH_KHOA
var DL_CHUYEN = [
  ["VKY01", "Dây chuyền sản xuất miếng lót toàn bộ điều khiển bằng servo", "全伺服护垫生产线", "VKY-B-VKY01", "HNJX-HD2000", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "150/175", "2000", "1700/1500", "Xưởng 2 · 2#车间", "H2506", "09/2025", "", "24/10/2025", ""],
  ["VKY02", "Dây chuyền sản xuất băng vệ sinh toàn bộ điều khiển bằng servo", "全伺服卫生巾生产线", "VKY-B-VKY02", "HNJX-WSJ1200", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "240/280", "1200", "1000", "Xưởng 2 · 2#车间", "H2507", "09/2025", "", "01/10/2025", ""],
  ["VKY03", "Dây chuyền sản xuất băng vệ sinh điều khiển toàn bộ bằng servo", "全伺服卫生巾生产线", "VKY-B-VKY03", "HNJX-WSJ1200", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "280/320", "1000", "850/750", "Xưởng 2 · 2#车间", "H2508", "09/2025", "", "01/10/2025", ""],
  ["VKY04", "Dây chuyền sản xuất băng vệ sinh điều khiển toàn bộ bằng servo", "全伺服卫生巾生产线", "VKY-B-VKY04", "HNJX-WSJ1200", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "320/400", "900", "900/750", "Xưởng 2 · 2#车间", "H2509", "10/2025", "", "01/10/2025", ""],
  ["VKY06", "Thiết bị sản xuất băng vệ sinh điều khiển toàn bộ bằng servo", "全伺服控制卫生巾生产设备", "KY-B-VKY06", "FS-AE-500", "Công ty TNHH Chế tạo Cơ khí Hằng Xương An Khánh · 安庆恒昌机械制造有限公司", "238/278", "600/700", "", "Xưởng 1 · 1#车间", "38412", "05/2005", "05/2019", "", "Được cải tạo bởi Haina · 已由海纳改造"],
  ["VKY08", "Thiết bị sản xuất băng vệ sinh điều khiển hoàn toàn bằng servo", "全伺服控制卫生巾生产设备", "KY-B-VKY08", "FS-AE-440", "Công ty TNHH Chế tạo Cơ khí Hằng Xương An Khánh · 安庆恒昌机械制造有限公司", "238/278", "700", "700", "Xưởng 1 · 1#车间", "38412", "05/2005", "11/2020", "30/06/2025", "Được cải tạo bởi Haina · 已由海纳改造"],
  ["VKY09", "Dây chuyền sản xuất lót vệ sinh điều khiển toàn bộ bằng động cơ servo", "全伺服护垫生产线", "VKY-B-VKY09", "HNJX-HD2000", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "150/175", "2000", "1700/1500", "Xưởng 2 · 2#车间", "H2516", "12/2025", "", "01/03/2026", ""],
  ["VKY10", "Dây chuyền sản xuất băng vệ sinh toàn bộ điều khiển bằng servo", "全伺服卫生巾生产线", "VKY-B-VKY10", "HNJX-WSJ1200", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "280/320", "1000", "850/750", "Xưởng 2 · 2#车间", "H2521", "12/2025", "", "01/03/2026", ""],
  ["VKY12", "Thiết bị sản xuất băng vệ sinh điều khiển hoàn toàn bằng servo", "全伺服控制卫生巾生产设备", "KY-B-VKY12", "HNJX-WSJ600-GZ009", "Công ty TNHH Sản xuất Máy móc Anqing Hengchang · 安庆恒昌机械制造有限公司", "235/255", "", "", "Xưởng 1 · 1#车间", "38353", "05/2005", "09/2020", "", "Được cải tạo bởi Haina · 已由海纳改造"],
  ["VKY13", "Thiết bị sản xuất tã quần cho trẻ em", "婴儿拉拉裤设备", "VKY-B-VKY13", "HNJX-H2520", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "Tã quần trẻ em · 婴儿拉拉裤", "800", "500/450", "Xưởng 1 · 1#车间", "H2520", "08/2026", "", "09/09/2026", ""],
  ["VKY15", "Dây chuyền sản xuất băng vệ sinh toàn servo", "全伺服抓心包卫生巾生产线", "VKY-B-VKY15", "CSG-SN1000EP", "Công ty TNHH Cơ khí Tân Dư Hồng Hàng Châu · 杭州新余宏机械有限公司", "190/240", "800", "", "Xưởng sản xuất · 生产车间", "H21013", "07/2021", "07/2026", "01/10/2025", "Được cải tạo bởi Haina · 已由海纳改造"],
  ["VKY16", "Dây chuyền sản xuất tã quần người lớn điều khiển toàn bộ bằng servo (VKYC4)", "全伺服驱动成人拉拉裤生产线", "VKYC4(16)", "HNJX-H2407", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "Tã quần người lớn · 成人拉拉裤", "350 miếng/phút · 350片/分钟", "300", "Xưởng 1 · 1#车间", "", "05/2023", "", "01/10/2025", ""],
  ["VKY17", "Dây chuyền sản xuất băng vệ sinh hoàn toàn điều khiển bằng servo", "全伺服快易包护垫生产线", "VKY-B-VKY17", "HNJX-WSJ1000", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "190/215", "800", "900", "Xưởng 1 · 1#车间", "", "01/2018", "", "28/04/2025", ""],
  ["VKY18", "Dây chuyền sản xuất băng vệ sinh toàn bộ điều khiển servo tốc độ cao", "全伺服快易包护垫生产线", "KY-B-VKY18", "HNJX-WSJ1000-H1806", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "190/215", "800", "900", "Xưởng 1 · 1#车间", "H1806", "10/2018", "", "01/09/2025", ""],
  ["VKY21", "Dây chuyền sản xuất băng vệ sinh đóng gói tiện lợi, điều khiển toàn bộ bằng servo", "全伺服驱动快易包护垫生产线", "KY-B-VKY21", "HNJX-H1907", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "150/175", "1500", "", "Xưởng 2 · 2#车间", "H1907", "10/2019", "", "", ""],
  ["VKY23", "Dây chuyền sản xuất miếng nhỏ điều khiển hoàn toàn bằng servo", "全伺服驱动尿失禁巾生产线", "KY-B-VKY23", "HNJX-H2113", "Công ty TNHH thiết bị Haina Hàng Châu · 杭州海纳机械有限公司", "215", "850", "1000", "Xưởng 1 · 1#车间", "H2113", "06/2022", "", "08/07/2025", ""]
];

// Công việc cũ từ Excel của nhà máy: nv [khoá, mã NV, tên, tên Trung, vai trò]; cv [STT, việc, người làm (người đầu là người chính), ngày bắt đầu, hạn, trạng thái, loại];
// sc (Bảng ghi chép sửa chữa) [ngày, vị trí, sự cố, cách sửa, từ, đến, phụ tùng, quy cách, người sửa]
var DL_CU = {"nguon":"Bảng phân công công việc (Excel) đến 12/10/2026 + Bảng ghi chép sửa chữa thiết bị 12/10/2026","nv":[["TIEN","V25252","Lê Minh Tiến","黎明进","kythuat"],["HONG","V26179","Đỗ Văn Hồng","杜文红","kythuat"],["TUAN","","Nguyễn Tuấn","阮俊","kythuat"],["KIET","","吴建杰","吴建杰","kythuat"],["CHUNG","V25006","Bùi Văn Chung","裴文终","quanly"],["HIEP","V25066","Lương Văn Hiệp","梁文协","kythuat"],["VAN","V25178","Bùi Văn Vân","裴文云","kythuat"]],"sc":[["2026-10-12","VKY 23 máy in phun","Máy in phun mực tím bị mờ","Thay bộ lọc máy in phun","08:00","08:30","Bộ lọc cũ","","KIET"],["2026-10-12","VKY 17 máy keo nóng","Attomat 32A bị nhảy, máy keo nóng không có điện","Thay attomat 32A","08:20","08:40","Attomat","32A 3P","HONG"],["2026-10-12","Máy VKY03","Không gia nhiệt khuôn ép lõi bông trên","Sửa đồng hồ nhiệt","09:00","09:20","","","KIET"]],"cv":[
  [1,"Vệ sinh điều hòa xưởng 1 và xưởng 2, thông đường ống thoát nước từ C4 đến vị trí máy 18 ra ngoài",["VAN","TIEN"],"2026-07-25","2026-07-25","DONG","VS"],
  [2,"Dịch chuyển cảm biến đứt liệu cho máy VKY10",["VAN","KIET"],"2026-07-25","2026-07-25","DONG","LAP"],
  [3,"Máy biến áp chuyền vky8, 12 , 17 ,18 cần quấn sử lý lại đầu dây điện khi chuyền không hoạt động. Máy số 06 bọc thêm vỏ cách điện cho động cơ máy nghiền.VKY8、VKY12、VKY17、VKY18生产线的变压器需要在线体停机时重新缠绕并处理电线接头。 · 06号机需要给粉碎机电机加装绝缘保护套",["TIEN"],"2026-08-20","2026-08-27","DONG","SUA"],
  [4,"Thay dây điện điều khiển ở khoang số 2 máy VKY 17 Sửa chữa (Bảng điều khiển không có nguồn cho nút dừng và nút khởi động)",["HONG"],"2026-08-09","2026-08-10","DONG","SUA"],
  [5,"Cho toàn bộ dây điện đóng gói chuyền số 1 và chuyền số 9 của đóng gói đi xuống bên dưới tránh xước cáp将包装1号线和9号线的所有电线整理到下方走线，避免电缆被刮伤",["HONG","KIET"],"2026-08-09","2026-08-25","DONG","KHAC"],
  [6,"Lắp đèn bắt muỗi ngoài trời số lượng còn 10 cái安装室外灭蚊灯，剩余数量为10个",["TIEN","HONG"],"2026-08-08","2026-08-13","DONG","LAP"],
  [7,"行政支持区检查发现的（第8项）：车库电线管固定松脱Ống luồn dây điện tại gara bị lỏng, tuột khỏi vị trí cố định",["TIEN"],"2026-08-10","2026-08-11","DONG","SUA"],
  [8,"Hoàn thiện checksheet cứu hỏa, XLNT, phòng điện, máy nén khí và điều hòa tháng 7 và tháng 8 · 完成7月和8月的消防、污水处理、电气室、空压机及空调检查表（Checksheet）",["TIEN","TUAN"],"2026-08-21","2026-09-05","DONG","KHAC"],
  [9,"Kiểm tra điện chuyền sản xuất VKY 12 ; Máy đóng túi thủ công xác nhận đảm bảo điều kiện hoạt động检查VKY12生产线的电气系统；检查并确认手动包装机具备正常运行条件",["VAN"],"2026-08-10","2026-08-12","DONG","KHAC"],
  [10,"Xử lí cảm biến quang chuyền VKY 23",["KIET"],"2026-08-09","2026-08-09","DONG","SUA"],
  [11,"Lắp đặt đèn chống cháy nổ tại khu vực thu bụi tầng 2 xưởng 1 và xưởng 2 · 在1号车间和2号车间二楼的除尘区域安装防爆灯 (Đã hoàn thành xưởng 1)",["HIEP","TIEN","TUAN"],"2026-08-21","2026-09-05","DONG","LAP"],
  [12,"Thay quạt gió máy biến áp máy VKY 21 (Kẹt hỏng 2/3 cái), quạt không chạy : máy số 21 có 3 quạt, máy số 2 có 3 quạt.",["HONG","KIET"],"2026-08-19","2026-09-18","DONG","SUA"],
  [13,"Lắp đặt quạt thông gió cho máy kiểm tra hình ảnh (CCD) máy VKY06 ;Lắp đặt dây tín hiệu keo cho máy VKY06; Lắp dây nguồn 380V cho máy đóng gói sau chuyền sản xuất VKY06",["HONG","VAN","TIEN"],"2026-08-21","2026-08-23","DONG","LAP"],
  [14,"Lắp đặt dây nguồn cho máy hút bụi VKY B1",["HIEP","TIEN","TUAN"],"2026-08-21","2026-08-22","DONG","LAP"],
  [15,"Lắp đặt ổ cắm cho máy rửa xe khu vực cửa sau kho ngũ kim; Lắp đặt mạch điều khiển quạt gió phòng MNK",["TIEN","TUAN"],"2026-08-22","2026-08-27","DONG","LAP"],
  [16,"Hoàn thiện checksheet máy đóng bao, máy hút bụi, máy ép phế báo cáo sửa chữa, báo cáo bảo dưỡng trong tháng 7 và tháng 8",["HIEP"],"2026-08-21","2026-09-03","DONG","BD"],
  [17,"Chuyển toàn bộ cảm biến bên dưới cửa cuốn nhanh ra bên ngoài",["HONG","VAN","KIET"],"2026-08-21","2026-08-26","DONG","LAP"],
  [18,"Máy số 8 cần sửa đổi chương trình , 8号胶 chỉnh bù độ dài",["CHUNG"],"2026-08-23","2026-09-22","TAM_HOAN","CT"],
  [19,"Thêm dây tín hiệu cho máy VKY04 keo giấy không bụi",["HONG","VAN","CHUNG"],"2026-08-23","2026-08-23","DONG","KHAC"],
  [20,"Máy số 6 cần sửa đổi chương trình , 6号胶 thêm chức năng điều chỉnh keo hai bên",["CHUNG"],"2026-08-22","2026-08-23","DONG","CT"],
  [21,"Kiểm tra điều hòa , thay dây khí máy in và nâng giá đỡ máy in VKY23",["HONG","VAN","CHUNG"],"2026-08-23","2026-08-23","DONG","SUA"],
  [22,"Kiểm tra dây tín hiệu camera CCD máy VKY 06 (Vân bàn giao cho tiến kiểm tra)",["TIEN"],"2026-08-23","2026-08-23","DONG","KHAC"],
  [23,"Đặt mua ổ cứng cho máy in phun và máy kiểm tra hình ảnh CCD",["CHUNG"],"2026-08-25","2026-09-04","DONG","KHAC"],
  [24,"Kiểm tra tủ điện bên hậu công đoạn, bắn keo bọt làm kín tránh nước mưa và bụi vào tủ, đồng thời kiểm tra tản nhiệt của tủ điện (đã xong tủ tổng phòng phối điện xưởng 1 và xưởng 2)",["TIEN","TUAN"],"2026-08-25","2026-09-24","TAM_HOAN","KHAC"],
  [25,"Lắp 03 đèn chiếu sáng ngoài trời phía cổng 2, lắp thêm bộ hẹn giờ, đang đặt mua (đã lắp đặt xong 02 cái ở cổng 2, còn 1 cái chưa lắp xong)",["TIEN","TUAN","HIEP"],"2026-08-26","2026-09-15","TAM_HOAN","LAP"],
  [26,"Máy 04 lớp dẫn thấm , bên trên đứt liệu, đằng sau không kiểm tra được, lắp thêm 1 cảm biến liệu, khi không thấy thì sẽ dừng máy",["CHUNG"],"2026-08-26","2026-08-27","DONG","LAP"],
  [27,"Cải tạo, bọc bảo ôn đường ống điều hòa xưởng 2 trước cửa phòng khuôn",["TIEN","TUAN"],"2026-08-27","2026-08-29","DONG","KHAC"],
  [28,"Lắp đặt đèn chiếu sáng trong chuyền sản xuất VKY06/08/17 (sử dụng bóng đèn ngắn loại 220V)",["TIEN","TUAN","KIET"],"2026-08-29","2026-08-30","DONG","LAP"],
  [29,"Đặt mua ống nước Φ50mm, cút góc, cút nối",["CHUNG"],"2026-08-29","2026-09-01","TAM_HOAN","KHAC"],
  [30,"Tủ điện tổng VKY02 có đầu dây nhiệt độ cao, nghi là do lỏng ốc xiết đầu nối dây (Sáng ngày 03/9/2026)",["TUAN","HONG"],"2026-08-31","2026-09-05","DONG","KHAC"],
  [31,"Kiểm tra thiết bị hậu công đoạn, kiểm tra an toàn điện, tránh nguy cơ chập cháy điện (XLNT, cầu công, phòng điện, máy nén khí, điều hòa), kiểm tra bơm nước chính và bơm bù áp, bơm dầu trong phòng PCCC, khôi phục báo cháy các tủ báo cháy.",["TIEN","TUAN"],"2026-08-31","2026-09-03","DONG","SUA"],
  [32,"Kiểm tra thiết bị hậu công đoạn kiểm tra các quạt gió có bị rạn nứt, biến dạng, rung lắc, rò rỉ khí nén, ngăn ngừa cháy do chập điện các đèn chiếu sáng khẩn cấp và đèn exit, van điện từ ở các khu vực trên (Máy đóng bao, máy hút bụi, máy đóng phế, máy ép phế)",["HIEP"],"2026-08-31","2026-09-03","DONG","SUA"],
  [33,"Vệ sinh bộ lọc thùng mực máy VKY21 và VKY01",["HONG","KIET"],"2026-09-03","2026-09-04","DONG","VS"],
  [34,"Lắp đèn chiếu sáng bàn QC máy 12",["HONG","VAN","KIET"],"2026-09-03","2026-09-04","DONG","LAP"],
  [35,"Lắp đặt cover gia nhiệt khuôn dao máy VKY06/VKY08 (gia công cover )",["HONG","KIET","CHUNG"],"2026-09-03","2026-09-23","TAM_HOAN","LAP"],
  [36,"Kiểm tra dây encoder cho CCD máy VKY12",["HONG","VAN","KIET"],"2026-09-03","2026-09-05","DONG","KHAC"],
  [37,"Lắp đặt đèn UV, kiểm tra cây nước cho phòng QC",["HIEP","TUAN"],"2026-09-05","2026-09-07","DONG","LAP"],
  [38,"Kiểm tra đèn bắt muỗi sau điều hòa xưởng 2, Đèn bắt muỗi C46 kho nguyên liệu xưởng 1",["TIEN"],"2026-09-05","2026-09-07","DONG","KHAC"],
  [39,"Bảo dưỡng 02 quạt gió cao phân tử kẹt hỏng ở kho ngũ kim; Thay rơ le nhiệt ở nhà ăn",["HONG","VAN"],"2026-09-05","2026-09-06","DONG","BD"],
  [40,"Thay cảm biến đếm thành phẩm lối đi số 2 của máy VKY18 · 更换 VKY18 设备 2 号通道成品计数传感器",["KIET"],"2026-09-05","2026-09-09","DONG","SUA"],
  [41,"Sửa điều hòa máy in phun chuyền sản xuất VKY06 (Thay rơ le nhiệt); Thay module chân không",["HONG","KIET","CHUNG"],"2026-09-07","2026-09-17","DONG","SUA"],
  [42,"Chuyển bộ điều khiển tivi chuyền sản xuất VKY 18 vào tủ số 2.",["HONG","KIET"],"2026-09-08","2026-09-18","DONG","LAP"],
  [43,"Lắp đặt máy ép bụi chuyền sản xuất VKY13, thay động cơ chuyền sản xuất VKY12 (Lắp xong chưa kiểm tra)",["TIEN","TUAN","HIEP"],"2026-09-09","2026-10-01","DANG_LAM","LAP"],
  [44,"Lắp đặt quạt gió 55kW cho chuyền sản xuất VKY16 (đợi thời gian thay liệu tiến hành thay thế)",["TIEN","TUAN","HIEP"],"2026-09-09","2026-09-23","DONG","LAP"],
  [45,"Thay driver Panasonic cho máy đóng hộp thủ công trước phòng khuôn xưởng 1, đấu nối điện, khí và kiểm tra chạy thử.",["HONG","KIET"],"2026-09-08","2026-09-10","DONG","SUA"],
  [46,"Dịch chuyển camera chuyền sản xuất VKY 13",["VAN"],"2026-09-09","2026-09-10","DONG","LAP"],
  [47,"Lắp đặt điện cho tủ đựng đồ của công nhân khu vực giữa hai xưởng (Hạ thấp tủ đựng đồ)",["TIEN","TUAN"],"2026-09-10","2026-09-15","DONG","LAP"],
  [48,"Vệ sinh đầu in chuyền sản xuất VKY23",["HONG","KIET","CHUNG"],"2026-09-10","2026-09-15","DONG","VS"],
  [49,"Lắp đặt bộ chỉnh lệch chuyền sản xuất VKY04 thay cho bộ chỉnh lệch thủ công",["HONG","KIET"],"2026-09-11","2026-09-12","DONG","LAP"],
  [50,"Lắp đặt ổ cắm điện cho kho thành phẩm , vị trí gần cầu công (gặp phà để trao đổi vị trí lắp đặt) Còn X1 02 cái",["TIEN","TUAN"],"2026-09-11","2026-10-01","DONG","LAP"],
  [51,"Thay bóng điện chiếu sáng tại phòng sạc xe nâng xưởng 1",["HIEP"],"2026-09-11","2026-09-14","DONG","SUA"],
  [52,"Chuyền sản xuất VKY17 cần lắp đặt quản tản nhiệt cho máy kiểm tra hình ảnh.",["HONG","KIET","CHUNG"],"2026-09-11","2026-09-21","DONG","LAP"],
  [53,"Xóa reset keo trên màn hình cảm ứng và chuyển nút nhấn về phía sau máy chuyền sản xuất VKY02/03/04, sửa chương trình",["CHUNG"],"2026-09-11","2026-09-21","DONG","CT"],
  [54,"Tạo thời gian tự động reset ca sản xuất để công nhân không cần thao tác, tự động reset , sửa chương trình",["CHUNG"],"2026-09-11","2026-09-21","DONG","CT"],
  [55,"Sửa chương trình cho máy 02/03/04/10 nếu công tắc hạt siêu thấm tắt thì chỉ chạy được tốc độ dưới 100, 100 trở lên sẽ tự động dừng máy",["CHUNG"],"2026-09-14","2026-09-21","DANG_LAM","CT"],
  [56,"Kiểm tra xe nâng khuôn màu đỏ không có điện",["HONG","CHUNG"],"2026-09-14","2026-09-16","DONG","SUA"],
  [57,"Lắp máng cáp cho chuyền sản xuất VKY13 vị trí đóng gói",["HIEP","TIEN","TUAN"],"2026-09-14","2026-09-21","DONG","LAP"],
  [58,"Lắp dặt đường điện, khí cho phòng khuôn xưởng 1 và đóng gói bên ngoài phòng khuôn",["HIEP","TIEN","TUAN"],"2026-09-17","2026-09-22","DONG","LAP"],
  [59,"Lắp bóng chiếu sáng cho chuyền sản xuất VKY06/08",["HONG","TIEN","TUAN"],"2026-09-17","2026-10-02","DONG","LAP"],
  [60,"Xưởng 2 máng cáp điện cho đường ống keo nóng bị xô lệch, cần sửa lại và bắn nở cố định",["TIEN","TUAN"],"2026-09-17","2026-10-02","DONG","SUA"],
  [61,"Kho xưởng 2 có 01 máy di chuyển palet tự động bị hỏng giắc cắm, cần thay thế (gặp phà để trao đổi thêm)",["HONG","KIET"],"2026-09-17","2026-10-02","DONG","SUA"],
  [62,"Lắp lại bóng đèn thêm hẹn giờ bật tắt tại khu vực cầu công",["TIEN","TUAN"],"2026-09-18","2026-09-21","TAM_HOAN","LAP"],
  [63,"Lắp đặt đo nhiệt độ vòng bi máy 06/08 báo về màn hình điều khiển",["CHUNG","HONG"],"2026-09-17","2026-10-02","DANG_LAM","LAP"],
  [64,"Kiểm tra sau khi bật quạt, cửa gió máy hút bụi chỉ mở ra sau khi quạt gió đầu tiên mở ra",["CHUNG"],"2026-09-30","2026-10-15","TAM_HOAN","KHAC"],
  [65,"Thay máy chỉnh lệch chuyền sản xuất VKY08更换 VKY08 线纠偏器 面层和无尘纸",["KIET"],"2026-09-30","2026-10-01","DONG","SUA"],
  [66,"Kiểm tra, vệ sinh tủ điện, thay các quạt gió hỏng , thay thế bộ lọc mực các máy xưởng 1检查并清洁电气柜，更换损坏的风扇，更换一车间各设备的墨粉过滤器",["KIET"],"2026-09-30","2026-10-01","DONG","SUA"],
  [67,"Kiểm tra, vệ sinh tủ điện, thay các quạt gió hỏng , thay thế bộ lọc mực các máy xưởng 2检查并清洁电气柜，更换损坏的风扇，更换一车间各设备的墨粉过滤器",["TIEN","TUAN","HONG"],"2026-10-01","2026-10-02","DONG","SUA"],
  [68,"Lắp đặt quạt gió cho các tủ điện máy kiểm tra hình ảnh",["HONG","TIEN","TUAN"],"2026-10-01","2026-10-02","DANG_LAM","LAP"],
  [69,"Lắp đặt cảm biến nối liệu giấy vệ sinh phía trên",["TUAN","KIET"],"2026-10-07","2026-10-08","DONG","LAP"],
  [70,"Lắp đặt quạt gió chuyền sản xuất VKY23",["HONG","KIET"],"2026-10-07","2026-10-09","DONG","LAP"],
  [71,"Máy 16 网压lên xuống không hoạt động, cần sửa đổi",["CHUNG"],"2026-10-07","2026-10-09","DANG_LAM","SUA"],
  [72,"Lắp đặt thổi khí cho máy chỉnh lệch chuyền sản xuất VKY12",["KIET"],"2026-10-07","2026-10-09","DANG_LAM","LAP"],
  [73,"Kéo nguồn điện quạt bù gió xưởng 1 và xưởng 2",["CHUNG"],"2026-10-12","2026-10-17","DANG_LAM","LAP"]
]};
// [DL_CU] hết
