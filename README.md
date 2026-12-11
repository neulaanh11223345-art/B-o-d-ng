# Credible Việt Nam CMMS · 设备管理 — v2.90.0

App quản lý công việc (giao việc, sửa chữa), bảo dưỡng thiết bị, ghi số điện/nước và kho linh kiện cho nhà máy Credible Việt Nam.

- **iPhone:** chạy dạng PWA — mở bằng Safari rồi "Thêm vào Màn hình chính", dùng như một app.
- **Máy tính:** cùng địa chỉ đó, mở bằng trình duyệt. Màn rộng (từ 1024px) tự chuyển sang giao diện máy tính: thanh bên trắng, ô số liệu lớn, bảng dữ liệu. Điện thoại giữ giao diện riêng.
- **Dữ liệu:** lưu trong **Google Sheet**, đọc/ghi qua Google Apps Script. Ảnh lưu trong Google Drive của chủ sheet và để riêng tư.
- **Ngôn ngữ:** song ngữ Việt – Trung. Tiếng Việt chữ lớn, tiếng Trung nhỏ hơn bên dưới. Nội dung công việc gõ một thứ tiếng, app tự dịch sang thứ tiếng kia.

## Các file

| File | Dùng để |
|---|---|
| `Code.gs-v2.90.0.txt` | Mã máy chủ, dán vào Apps Script của Google Sheet |
| `docs/` | Bộ PWA để đăng lên web (GitHub Pages): `index.html` (app thật), `demo.html` (bản xem thử), `sw.js`, `manifest.webmanifest`, `icons/` |
| `app-v2.90.0.html` | Giống `docs/index.html`, một file duy nhất (nếu muốn đăng ở chỗ khác) |
| `demo-v2.90.0.html` | Bản xem thử chạy hoàn toàn trong trình duyệt, có máy chủ giả và dữ liệu mẫu |
| `src/` | Mã nguồn: `app.html`, `Code.gs`, `sw.js`, `config.json` (link máy chủ, phiên bản), `demo/` |
| `tools/build.mjs` | Ghép `src/` thành các file trên: `node tools/build.mjs` (bản cũ ở thư mục gốc tự chuyển vào `ban-cu/`) |
| `tests/` | Kiểm thử máy chủ (`npm test`) và kiểm thử toàn luồng trên bản xem thử (`npm run e2e`) |
| `ban-cu/` | Các bản trước (v1.6.0, v2.38.0, v2.86.0 … v2.88.1, v2.89.0…), giữ lại để đối chiếu hoặc quay lại khi cần |
| `LICH-SU.md` | Điểm mới của từng bản trước (v2.0.0 → v2.88.1) |
| `tools/tu-cap-nhat/` | Script **Tự cập nhật máy chủ** cho cả hai app (cài một lần, xem `HUONG-DAN.md` trong đó) |

> Chỉ sửa trong `src/`, rồi chạy `node tools/build.mjs`. Không sửa trực tiếp các file đã tạo.

## Xem thử ngay (không cần cài gì)

Mở `docs/demo.html` (hoặc `demo-v2.90.0.html`) bằng trình duyệt. Tài khoản mẫu:

| Mã nhân viên | PIN | Vai trò | Xem được |
|---|---|---|---|
| NV001 | 111111 | Quản trị | Tất cả, thêm phần cài đặt máy chủ |
| NV002 | 222222 | Quản lý | Tất cả |
| NV003 | 333333 | Kỹ thuật | Điện/Nước, Sửa chữa, Bảo dưỡng, Tăng ca của mình |
| NV004 / NV005 / NV006 | 444444 / 555555 / 666666 | Kỹ thuật (chỉ có trong bản xem thử, để thử giao việc) | Điện/Nước, Sửa chữa, Bảo dưỡng, Tăng ca của mình |

Muốn thử cảnh mất mạng: vào **Cá nhân → Giả lập mất mạng**.

Bản xem thử không gọi Google Dịch thật, chỉ dịch được các câu mẫu, ví dụ "Thay vòi nước nhà vệ sinh xưởng 1", "Máy hút bụi VKY03 không chạy", "Thay chổi than motor", hoặc gõ tiếng Trung "检查空压机油位". Câu khác sẽ hiện dòng "（演示版：正式系统会自动翻译这句话）" thay cho bản dịch.

## Nâng cấp máy chủ từ bản cũ (giữ nguyên link)

> **Không muốn dán tay mỗi lần có bản mới:** cài script **Tự cập nhật máy chủ** một lần theo [`tools/tu-cap-nhat/HUONG-DAN.md`](tools/tu-cap-nhat/HUONG-DAN.md) (khoảng 10–15 phút). Sau đó cứ mỗi giờ, script tự lấy Code.gs mới nhất trên GitHub của app này và app Ghi chú, dán vào máy chủ, tạo phiên bản mới và cập nhật bản triển khai, giữ nguyên link. Các bước dưới đây chỉ cần khi chưa cài script.

1. Mở Google Sheet đang dùng → **Tiện ích mở rộng → Apps Script**.
2. Xoá hết mã cũ trong `Code.gs`, dán toàn bộ `Code.gs-v2.90.0.txt`, rồi bấm **Lưu**.
3. Vào **Triển khai → Quản lý triển khai** → bấm bút chì → **Phiên bản: Phiên bản mới** → **Triển khai**.
   - **Không** chọn "Tùy chọn triển khai mới", vì làm vậy sẽ ra link khác.
4. Mở app và đăng nhập. Lần tải dữ liệu đầu tiên, máy chủ sẽ tự làm hai việc:
   - thêm các cột mới vào các trang (tự thêm cột cho trang nào không đủ) và tạo các trang mới `CongViec`, `ViecLap`;
   - tính và lưu tiêu thụ cho mọi kỳ điện đã ghi.

   Việc này chỉ chạy một lần. Muốn chạy lại bằng tay: trong Apps Script chọn hàm `tinhLaiTatCa` → **Chạy**.
   - Từ bản 2.4.0: các việc đã ghi trước đó (trong 60 ngày gần nhất) được dịch dần sang thứ tiếng còn lại.
5. **Thử tự dịch (một lần):** trong Apps Script chọn hàm `thuDich` → **Chạy**. Kết quả là hai câu đã dịch. Nếu Google hỏi cấp quyền thì bấm cho phép.
6. **Đăng nhập:** người dùng cũ chưa có mã nhân viên thì có hai cách:
   - nhập mã theo ID: U001, U002…;
   - bỏ trống mã và chỉ nhập PIN như trước (được khi PIN đó chỉ một người dùng).

   Quản trị nên vào **Cá nhân → Quản trị → Người dùng** để đặt mã nhân viên (NV001…) và tên tiếng Trung cho từng người.

## Cài mới từ đầu (chưa có bản cũ)

1. Tạo **Google Sheet mới** (trống) → **Tiện ích mở rộng → Apps Script**.
2. Xoá mã có sẵn, dán toàn bộ `Code.gs-v2.90.0.txt` → **Lưu**.
3. Chọn hàm `caiDatBanDau` → **Chạy** → cấp quyền khi Google hỏi. Hàm này tạo các trang, 3 tài khoản đầu tiên (NV001/111111 Quản trị, NV002/222222 Quản lý, NV003/333333 Kỹ thuật) và danh sách máy mẫu của nhà máy.
4. Chọn hàm `thuDich` → **Chạy** để kiểm tra tự dịch.
5. **Triển khai → Tùy chọn triển khai mới** → loại **Ứng dụng web**; "Thực thi với: **Tôi**", "Người có quyền truy cập: **Bất kỳ ai**" → **Triển khai** → chép link kết thúc bằng `/exec`.
6. Mở app lần đầu: app hỏi link máy chủ, dán link `/exec` vào. Mỗi máy chỉ làm một lần.
   - Gửi cho nhân viên link có sẵn máy chủ để họ khỏi phải dán: `https://<link-app>/?api=<link /exec>`.
   - Hoặc ghi link vào `src/config.json` (`apiUrl`) rồi chạy `node tools/build.mjs`: app sẽ không hỏi nữa.
7. Đăng nhập NV001 / 111111 → **Cá nhân → Quản trị → Người dùng**: đổi PIN mặc định, thêm nhân viên (mã NV, tên tiếng Trung).

## Nhập dữ liệu cũ từ Excel của nhà máy

Dữ liệu cũ đã nằm sẵn trong `Code.gs`, không cần tải file lên:
- **Số điện** (sổ điện 2026, từ kỳ 31/12/2025 đến kỳ 10/10/2026, 44 công tơ): tự nhập ở lần mở app đầu tiên. Nếu app đã mở trước khi dán bản mã có kỳ tháng 9–10, chạy hàm `nhapLaiSoDienExcel` một lần; số đã có không bị nhập trùng.
- **Công việc** (Bảng phân công công việc: 73 việc; Bảng ghi chép sửa chữa thiết bị 12/10/2026: 3 việc sửa chữa): chạy hàm `nhapDuLieuCu` một lần trong Apps Script.
  - Tạo tài khoản cho 7 người có tên trong bảng (một người là Quản lý, còn lại là Kỹ thuật). Mã nhân viên lấy theo mã thẻ (V25252…); người chưa có mã thẻ được đặt NV004, NV005…
  - PIN của mỗi tài khoản mới là số ngẫu nhiên, in ở **Nhật ký thực thi** ngay sau khi chạy. Ghi lại và đưa cho từng người, hoặc đặt PIN khác ở **Quản trị → Người dùng**.
  - Người ghi đầu tiên ở cột "Nhân viên thực hiện" là người làm chính, người sau là người làm cùng. Tên viết tắt, biệt danh hoặc viết bằng tiếng Trung trong bảng cũ được hiểu đúng người (bảng quy đổi nằm trong hàm `nhapDuLieuCu`).
  - Bảng cũ không có ngày xong, nên việc "Đã hoàn thành" lấy ngày xong bằng hạn hoàn thành. Loại việc (Lắp đặt, Sửa chữa…) được đoán theo tên việc, sửa được trong app.
  - Chạy lại không tạo trùng.

## Đăng app lên web để cài vào iPhone

Cách gợi ý là dùng GitHub Pages, miễn phí và có https (iPhone bắt buộc https để dùng camera và chạy offline):

1. Trên GitHub: **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = nhánh chứa code này, Folder = `/docs` → **Save**.
2. Sau khoảng 1 phút, app có ở địa chỉ `https://<tài-khoản>.github.io/<tên-repo>/` (bản xem thử ở `…/demo.html`).
3. Trên iPhone: mở link bằng **Safari** → nút **Chia sẻ** → **Thêm vào Màn hình chính**.

**Tem QR đã in.** Tem cũ chứa link app cũ kèm `?m=M001`. Mã máy vẫn giữ nguyên (M001…, E01…).

- Quét bằng **nút Quét trong app mới**: tem cũ vẫn dùng được, ở bất kỳ địa chỉ nào.
- Quét bằng **Camera của iPhone**: mở ra địa chỉ in trên tem. Muốn tem cũ mở thẳng app mới thì phải đăng app mới đúng địa chỉ cũ. Nếu không, chỉ cần in tem mới (**Thiết bị → In tem QR**).

**Giới hạn của PWA trên iPhone:**
- Việc chờ gửi chỉ được gửi khi app đang mở và có mạng. iOS không có gửi ngầm.
- Không xoá icon khỏi màn hình chính khi còn việc chờ gửi. Xoá icon là mất dữ liệu đang lưu trên máy.
- Đèn flash khi quét QR chỉ hiện khi trình duyệt cho điều khiển. Nhiều iPhone không cho, khi đó nút đèn sẽ bị ẩn.

## Điểm mới của v2.90.0: nhập ERP không cần sheet "Erp", máy chủ tự cập nhật, giao diện máy tính mới

- **Nhập file ERP** (Kho → Nhập, và các chỗ nhập Excel khác): không phải đổi tên sheet thành "Erp" nữa.
  - App xem lần lượt mọi trang trong file. Trang nào có cột 品号 (mã) và 品名 (tên) trong 20 dòng đầu thì lấy trang đó.
  - Đọc được file .xlsx do phần mềm ERP tự ghi (trước đây phải mở bằng Excel rồi lưu lại mới đọc được), và file .xls dạng bảng HTML / XML mà nhiều ERP xuất ra.
  - File .xls thật (Excel 97–2003) thì app báo lưu lại thành .xlsx. Không thấy cột thì app báo đã xem những trang nào.
- **Máy chủ tự cập nhật** (tùy chọn, cài một lần): script [`tools/tu-cap-nhat/TuCapNhat.gs`](tools/tu-cap-nhat/TuCapNhat.gs) chạy mỗi giờ trong tài khoản Google của bạn.
  - Lấy Code.gs mới nhất của app Bảo dưỡng và app Ghi chú trên GitHub; chỉ cập nhật khi bản trên GitHub mới hơn bản đang chạy.
  - Dán vào máy chủ, tạo phiên bản mới, chuyển bản triển khai sang phiên bản đó. Link `/exec` giữ nguyên.
  - Lỗi thì Google gửi thư báo cho chủ script. Cách cài: [`tools/tu-cap-nhat/HUONG-DAN.md`](tools/tu-cap-nhat/HUONG-DAN.md), khoảng 10–15 phút, cần một dự án Google Cloud miễn phí (Google bắt buộc với loại script này). Không phải dán mật khẩu hay mã bí mật vào đâu cả.
- **Giao diện máy tính** (màn từ 1024px; điện thoại giữ nguyên):
  - thanh bên trắng, biểu tượng nét mảnh, mục đang mở nền xanh nhạt;
  - thanh trên: tiêu đề lớn song ngữ, **Trực tuyến · 在线**, giờ cập nhật (màn từ 1600px), tên và vai trò; bấm tên mở màn Cá nhân;
  - Trang chủ: ảnh nền với lời chào, ngày và ca; ô số liệu nền trắng số lớn (số **đỏ** khi quá hạn); **Việc cần làm**; **Bảo dưỡng đến hạn trong tuần** có nút lùi / tới tuần và dòng báo máy quá hạn từ các tuần trước; **Lối tắt** ô vuông 3 cột;
  - **Quản trị** đổi được ảnh nền: bấm **Thêm ảnh nhà máy** trên ảnh nền (ảnh tự thu nhỏ, lưu riêng tư trong Drive, mọi người trong app đều thấy; bấm **Bỏ ảnh** để quay về hình vẽ);
  - ô số liệu ở các màn khác cũng nền trắng, màu chỉ còn cho trạng thái.
- App **Ghi chú & Tài liệu** (máy in) v1.35.0 có giao diện máy tính cùng kiểu.

Nâng cấp:
1. Đăng lại `app-v2.90.0.html` (hoặc thư mục `docs/`).
2. Máy chủ: dán `Code.gs-v2.90.0.txt` (cần cho ảnh nền; phần còn lại chạy được với máy chủ 2.88 trở lên). Đã cài script Tự cập nhật thì không cần làm gì: trong vòng 1 giờ máy chủ tự lên 2.90.0.

## Điểm mới của v2.89.0: chuông nhắc thiếu, tự cập nhật 5 phút

- **Tự cập nhật:** mở app là tải dữ liệu mới (như trước), quay lại app sau hơn 1 phút cũng tải lại (như trước). Mới: app đang mở thì cứ **5 phút** tự tải lại một lần. Kế hoạch, sản phẩm, công việc… ghi từ máy khác hoặc sửa thẳng trong Google Sheet hiện lên mà không phải bấm **Cập nhật**. Màn đang nhập liệu và ô đang gõ giữ nguyên, không bị vẽ lại. Mất mạng thì 5 phút sau mới thử lại, không gọi dồn.
- **Chuông 🔔 trên thanh đầu** (mọi màn, cạnh chấm đồng bộ): số đỏ là số chỗ còn thiếu để sản phẩm đi xuyên suốt **kế hoạch ca → danh mục sản phẩm → chuyền đang chạy**. Bấm chuông ra danh sách, mỗi dòng có nút đi thẳng tới chỗ sửa:
  - Mã trên biểu kế hoạch **ca này** hoặc **ca tới** chưa khớp sản phẩm nào trong danh mục (nút **Khớp** mở **Chọn ca** đúng ca đó, chọn tay sản phẩm là mục mất). Báo cả ca tới để khớp trước, đến giờ ca tự đổi không bị sót chuyền.
  - Ca đã tự đổi mà chuyền chưa chạy đúng sản phẩm đầu ca.
  - Ca tới chưa có kế hoạch (nút **Nhập**), như dòng ở Việc cần làm.
  - Không thiếu gì thì chuông không có số, bấm vào báo *Không thiếu gì*. Tài khoản không xem kế hoạch sản xuất thì không có chuông.
- App **Ghi chú & Tài liệu** (máy in) v1.34.0 có chuông và tự cập nhật giống vậy, phần của nó nối tiếp: chương trình PLC → sản phẩm máy in → thông số máy in.

Nâng cấp:
1. Đăng lại `app-v2.89.0.html` (hoặc thư mục `docs/`).
2. Máy chủ: chưa dán bản 2.88.0 thì dán `Code.gs-v2.89.0.txt` (gồm phần ca tự đổi của 2.88.0). Đã dán 2.88.x rồi thì dán lại hay không đều được, vì 2.89.0 chỉ đổi số phiên bản ở máy chủ.

---

## Các bản trước

Điểm mới của các bản v2.0.0 → v2.88.1 (cách dùng chi tiết từng mục: công việc, bảo dưỡng, kho, điện, tăng ca, lịch trực, kiểm định, máy nén khí, sản xuất…) nằm ở [`LICH-SU.md`](LICH-SU.md).

## Đối chiếu checklist nghiệm thu

| Mục | Trạng thái |
|---|---|
| Mỗi công tơ/kỳ lưu chỉ số kỳ trước và chỉ số hiện tại | ✅ |
| Tiêu thụ kỳ = chênh lệch chỉ số (× hệ số) | ✅ |
| Kỳ đầu tháng dùng chỉ số cuối tháng trước | ✅ |
| Tổng tháng = tổng tiêu thụ 3 kỳ, không cộng chỉ số tuyệt đối | ✅ |
| Chỉ số thấp hơn kỳ trước bị chặn / qua quy trình ngoại lệ | ✅ |
| Tiêu thụ bất thường có cảnh báo theo ngưỡng cấu hình | ✅ |
| Đính kèm ảnh, người ghi, thời điểm ghi | ✅ |
| Sửa sau khi chốt có quyền + audit | ✅ |
| Biểu đồ và Excel tách chỉ số với tiêu thụ | ✅ |
| Offline xem được dữ liệu đã lưu | ✅ |
| Đếm và hiển thị việc chờ đồng bộ | ✅ |
| Gửi lại không tạo trùng | ✅ |
| Phản hồi khi đồng bộ lỗi / xung đột | ✅ |
| QR có nhập mã thủ công khi camera lỗi | ✅ |
| Mã linh kiện, đơn vị, tồn theo vị trí trước khi xác nhận | ✅ |
| Lọc / tìm / phân trang bảng lớn | ✅ Thiết bị, công tơ (máy tính) |
| Xem trước khi xuất Excel | ✅ |
| Cảnh báo trang chủ mở đúng danh sách | ✅ |
| Sửa chữa: người sửa, nguyên nhân, thời gian dừng máy, Quản lý xác nhận, báo cáo Excel tháng | ✅ (v2.3.0) |
| Ghi việc, giao việc cho nhân viên, việc lặp lại | ✅ (v2.2.0) |
| Nội dung công việc tự dịch Việt ↔ Trung, sửa tay được bản dịch | ✅ (v2.4.0) |

**Chưa làm (giai đoạn sau, cần vẽ màn và chốt quy trình trước):**
- Nhật ký ca
- Quản lý nhân viên ngoài tài khoản đăng nhập

**Các câu hỏi ở mục 6 của checklist đã có chỗ cấu hình**, chỉ cần chốt giá trị:
- ngưỡng bất thường;
- số chữ số của công tơ;
- công tơ nào bắt buộc ảnh;
- ai duyệt ngoại lệ: Quản lý / Quản trị.

## Kiểm thử

```bash
node tools/build.mjs                    # tạo lại các file từ src/
npm test                                # 115 bài kiểm thử máy chủ (chạy Code.gs với Apps Script giả lập) + 4 bài của script Tự cập nhật
node tests/e2e.mjs                      # 82 bước toàn luồng trên bản xem thử (cần Playwright + Chromium)
```
