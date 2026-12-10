# Credible Việt Nam CMMS · 设备管理 — v2.88.0

App quản lý công việc (giao việc, sửa chữa), bảo dưỡng thiết bị, ghi số điện/nước và kho linh kiện cho nhà máy Credible Việt Nam.

- **iPhone:** chạy dạng PWA — mở bằng Safari rồi "Thêm vào Màn hình chính", dùng như một app.
- **Máy tính:** cùng địa chỉ đó, mở bằng trình duyệt. Màn rộng tự chuyển sang giao diện có thanh bên và bảng dữ liệu.
- **Dữ liệu:** lưu trong **Google Sheet**, đọc/ghi qua Google Apps Script. Ảnh lưu trong Google Drive của chủ sheet và để riêng tư.
- **Ngôn ngữ:** song ngữ Việt – Trung. Tiếng Việt chữ lớn, tiếng Trung nhỏ hơn bên dưới. Nội dung công việc gõ một thứ tiếng, app tự dịch sang thứ tiếng kia.

## Các file

| File | Dùng để |
|---|---|
| `Code.gs-v2.88.0.txt` | Mã máy chủ, dán vào Apps Script của Google Sheet |
| `docs/` | Bộ PWA để đăng lên web (GitHub Pages): `index.html` (app thật), `demo.html` (bản xem thử), `sw.js`, `manifest.webmanifest`, `icons/` |
| `app-v2.88.0.html` | Giống `docs/index.html`, một file duy nhất (nếu muốn đăng ở chỗ khác) |
| `demo-v2.88.0.html` | Bản xem thử chạy hoàn toàn trong trình duyệt, có máy chủ giả và dữ liệu mẫu |
| `src/` | Mã nguồn: `app.html`, `Code.gs`, `sw.js`, `config.json` (link máy chủ, phiên bản), `demo/` |
| `tools/build.mjs` | Ghép `src/` thành các file trên: `node tools/build.mjs` (bản cũ ở thư mục gốc tự chuyển vào `ban-cu/`) |
| `tests/` | Kiểm thử máy chủ (`npm test`) và kiểm thử toàn luồng trên bản xem thử (`npm run e2e`) |
| `ban-cu/` | Các bản trước (v1.6.0, v2.38.0, v2.86.0, v2.86.1, v2.87.0…), giữ lại để đối chiếu hoặc quay lại khi cần |
| `LICH-SU.md` | Điểm mới của từng bản trước (v2.0.0 → v2.86.1) |

> Chỉ sửa trong `src/`, rồi chạy `node tools/build.mjs`. Không sửa trực tiếp các file đã tạo.

## Xem thử ngay (không cần cài gì)

Mở `docs/demo.html` (hoặc `demo-v2.88.0.html`) bằng trình duyệt. Tài khoản mẫu:

| Mã nhân viên | PIN | Vai trò | Xem được |
|---|---|---|---|
| NV001 | 111111 | Quản trị | Tất cả, thêm phần cài đặt máy chủ |
| NV002 | 222222 | Quản lý | Tất cả |
| NV003 | 333333 | Kỹ thuật | Điện/Nước, Sửa chữa, Bảo dưỡng, Tăng ca của mình |
| NV004 / NV005 / NV006 | 444444 / 555555 / 666666 | Kỹ thuật (chỉ có trong bản xem thử, để thử giao việc) | Điện/Nước, Sửa chữa, Bảo dưỡng, Tăng ca của mình |

Muốn thử cảnh mất mạng: vào **Cá nhân → Giả lập mất mạng**.

Bản xem thử không gọi Google Dịch thật, chỉ dịch được các câu mẫu, ví dụ "Thay vòi nước nhà vệ sinh xưởng 1", "Máy hút bụi VKY03 không chạy", "Thay chổi than motor", hoặc gõ tiếng Trung "检查空压机油位". Câu khác sẽ hiện dòng "（演示版：正式系统会自动翻译这句话）" thay cho bản dịch.

## Nâng cấp máy chủ từ bản cũ (giữ nguyên link)

1. Mở Google Sheet đang dùng → **Tiện ích mở rộng → Apps Script**.
2. Xoá hết mã cũ trong `Code.gs`, dán toàn bộ `Code.gs-v2.88.0.txt`, rồi bấm **Lưu**.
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
2. Xoá mã có sẵn, dán toàn bộ `Code.gs-v2.88.0.txt` → **Lưu**.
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

## Điểm mới của v2.88.0: ca sản xuất tự đổi đúng giờ

Trước đây đến giờ đổi ca phải có người vào **Chọn ca** bấm xác nhận thì ca mới mới thành ca đang chạy và sản phẩm các chuyền mới đổi. Nay ca tự đổi theo giờ thật:
- **Đến giờ bắt đầu ca** (giờ ca chung ở **Nhập kế hoạch → Giờ bắt đầu ca**, mặc định 07:30 / 19:30), nếu ca đó có trong kế hoạch thì máy chủ tự đặt ca đó là **ca đang chạy** và đổi **sản phẩm đang chạy** của từng chuyền theo sản phẩm đầu ca trên biểu (mã tô vàng là đổi trong ca, không tính). Không cần ai bấm, kể cả lúc không ai mở app: máy chủ có lịch chạy 5 phút một lần.
- **App đang mở** tự thấy sang ca: qua giờ ca thì các màn Sản xuất vẽ lại theo ca mới, sau vài giây app tự tải lại dữ liệu (mỗi máy chờ một khoảng ngẫu nhiên ngắn để không gọi máy chủ cùng lúc) và hiện ca đã đổi.
- Khớp sản phẩm như khi bấm tay: mã đã chọn tay trước đây → trùng tên → gần đúng trong các sản phẩm của chuyền. Mới (cả khi bấm tay): tên trên biểu trùng hẳn một sản phẩm đang gắn ở chuyền khác thì lấy sản phẩm đó, không lấy sản phẩm gần đúng.
- Chuyền **không khớp được** sản phẩm thì giữ sản phẩm cũ. **Chọn ca** ghi rõ chuyền nào, **Việc cần làm** nhắc *Ca tự đổi: chuyền chưa khớp sản phẩm — chọn tay*. Chọn tay rồi bấm xác nhận như trước.
- Chuyền **dừng** ở ca mới (không có trên biểu) giữ nguyên sản phẩm.
- **Chọn ca** báo trước *Đến 19:30 02/12 app tự đổi sang ca này…*, đổi xong thì *Ca tự đổi lúc 02/12 19:30 theo giờ ca*. Màn **Chuyền sản xuất** ghi *Tự đổi lúc …*; hồ sơ chuyền ghi người đổi sản phẩm là *Tự động*, nhật ký ghi *Hệ thống*.
- **Vẫn bấm tay được:** muốn đổi sớm thì bấm xác nhận ở Chọn ca như cũ; ca đã xác nhận sớm thì đến giờ app không đổi ngược lại. Trong ca vẫn bấm xác nhận lại để sửa chuyền nào cũng được.
- Đang bật tự đổi thì **Việc cần làm** không còn dòng *Ca này chưa xác nhận đổi chuyền*.
- **Tắt được:** **Nhập kế hoạch → Giờ bắt đầu ca → Tự đổi ca đúng giờ** (người có quyền Điều hành sản xuất). Tắt thì như bản cũ: ca chỉ đổi khi bấm xác nhận.
- App **Ghi chú & Tài liệu** dùng chung bảng kế hoạch ca nên cũng thấy ca mới đang chạy. Sản phẩm của chuyền PLC / máy in vẫn kéo theo app Bảo dưỡng mỗi lần app Ghi chú tải dữ liệu (mở app, tải lại). Không phải sửa app Ghi chú.

Nâng cấp:
1. Dán `Code.gs-v2.88.0.txt` vào Apps Script, bấm **Lưu**, rồi **Triển khai → Quản lý triển khai → bút chì → Phiên bản mới → Triển khai** (giữ nguyên link).
2. Đăng lại `app-v2.88.0.html` (hoặc thư mục `docs/`).
3. Lần tải dữ liệu đầu tiên sau khi nâng cấp, máy chủ tự đặt lịch 5 phút (hàm `tuDongDoiCaLich`, xem ở **Apps Script → Trình kích hoạt**). Nhập kế hoạch hoặc xác nhận ca cũng tự đặt lịch nếu chưa có. Không phải làm gì thêm.

## Điểm mới của v2.87.0: đặt mua ngay từ linh kiện của chuyền

Ở hồ sơ chuyền → **Linh kiện của chuyền 产线零件**, bấm một linh kiện: hộp linh kiện có nút **Đặt mua linh kiện này 请购此零件** (biểu tượng giỏ hàng) ở trên cùng. Bấm nút thì:
- App sang **Phiếu đề nghị mua hàng**. Linh kiện đã nằm trong phiếu đang soạn, **ô số lượng để trống, viền cam, con trỏ đứng sẵn**: chỉ cần gõ số lượng. Gõ đến đâu lưu đến đó (phiếu đang soạn lưu trên máy này).
- Linh kiện có mã ERP thành *hàng có mã* (kèm tồn kho, tồn an toàn). Linh kiện chưa có mã ERP (mã tự đặt APP-…) vẫn đặt được, Excel ghi *Chưa có mã ERP*. Ô **Dùng cho máy** điền sẵn chuyền hoặc máy của linh kiện.
- Linh kiện đã có trong phiếu đang soạn thì nút đổi thành **Đã trong phiếu đặt mua · sửa số lượng**. Bấm vào chỉ đưa tới đúng dòng đó, không thêm trùng.
- Linh kiện đã đặt ở phiếu trước mà chưa về thì hộp linh kiện nhắc ngay dưới nút (ngày đặt, số phiếu, số lượng), tránh đặt hai lần.
- Đang sửa tên / quy cách / mã ERP trong hộp mà chưa lưu thì app hỏi trước khi sang phiếu.
- Chưa ghi số lượng thì chưa lưu / xuất phiếu được; app báo đúng tên hàng còn thiếu số lượng.
- Màn **Thiết bị → một máy → tab Linh kiện**: bấm một linh kiện cũng có nút này.
- Nút chỉ có với tài khoản lập được phiếu đặt mua (Quản lý, Quản trị).

Nâng cấp:
1. Đăng lại `app-v2.87.0.html` (hoặc thư mục `docs/`).
2. `Code.gs-v2.87.0.txt` chỉ đổi số phiên bản so với 2.86.1: dán lại hay không đều được.

---

## Các bản trước

Điểm mới của các bản v2.0.0 → v2.86.1 (cách dùng chi tiết từng mục: công việc, bảo dưỡng, kho, điện, tăng ca, lịch trực, kiểm định, máy nén khí, sản xuất…) nằm ở [`LICH-SU.md`](LICH-SU.md).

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
npm test                                # 114 bài kiểm thử máy chủ (chạy Code.gs với Apps Script giả lập)
node tests/e2e.mjs                      # 78 bước toàn luồng trên bản xem thử (cần Playwright + Chromium)
```
