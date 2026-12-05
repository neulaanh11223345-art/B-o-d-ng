# Credible Việt Nam CMMS · 设备管理 — v2.86.1

App quản lý công việc (giao việc, sửa chữa), bảo dưỡng thiết bị, ghi số điện/nước và kho linh kiện cho nhà máy Credible Việt Nam.

- **iPhone:** chạy dạng PWA — mở bằng Safari rồi "Thêm vào Màn hình chính", dùng như một app.
- **Máy tính:** cùng địa chỉ đó, mở bằng trình duyệt. Màn rộng tự chuyển sang giao diện có thanh bên và bảng dữ liệu.
- **Dữ liệu:** lưu trong **Google Sheet**, đọc/ghi qua Google Apps Script. Ảnh lưu trong Google Drive của chủ sheet và để riêng tư.
- **Ngôn ngữ:** song ngữ Việt – Trung. Tiếng Việt chữ lớn, tiếng Trung nhỏ hơn bên dưới. Nội dung công việc gõ một thứ tiếng, app tự dịch sang thứ tiếng kia.

## Các file

| File | Dùng để |
|---|---|
| `Code.gs-v2.86.1.txt` | Mã máy chủ, dán vào Apps Script của Google Sheet |
| `docs/` | Bộ PWA để đăng lên web (GitHub Pages): `index.html` (app thật), `demo.html` (bản xem thử), `sw.js`, `manifest.webmanifest`, `icons/` |
| `app-v2.86.1.html` | Giống `docs/index.html`, một file duy nhất (nếu muốn đăng ở chỗ khác) |
| `demo-v2.86.1.html` | Bản xem thử chạy hoàn toàn trong trình duyệt, có máy chủ giả và dữ liệu mẫu |
| `src/` | Mã nguồn: `app.html`, `Code.gs`, `sw.js`, `config.json` (link máy chủ, phiên bản), `demo/` |
| `tools/build.mjs` | Ghép `src/` thành các file trên: `node tools/build.mjs` (bản cũ ở thư mục gốc tự chuyển vào `ban-cu/`) |
| `tests/` | Kiểm thử máy chủ (`npm test`) và kiểm thử toàn luồng trên bản xem thử (`npm run e2e`) |
| `ban-cu/` | Các bản trước (v1.6.0, v2.38.0, v2.86.0…), giữ lại để đối chiếu hoặc quay lại khi cần |
| `LICH-SU.md` | Điểm mới của từng bản trước (v2.0.0 → v2.85.0) |

> Chỉ sửa trong `src/`, rồi chạy `node tools/build.mjs`. Không sửa trực tiếp các file đã tạo.

## Xem thử ngay (không cần cài gì)

Mở `docs/demo.html` (hoặc `demo-v2.86.1.html`) bằng trình duyệt. Tài khoản mẫu:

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
2. Xoá hết mã cũ trong `Code.gs`, dán toàn bộ `Code.gs-v2.86.1.txt`, rồi bấm **Lưu**.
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
2. Xoá mã có sẵn, dán toàn bộ `Code.gs-v2.86.1.txt` → **Lưu**.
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

## Điểm mới của v2.86.1: rà soát toàn app, sửa lỗi giao diện, sắp xếp repo

**Rà soát:** chạy bản xem thử qua mọi màn tới được từ thanh dưới, menu và các ô, bấm từng nút mở màn / mở hộp, với ba vai trò: Quản trị (điện thoại), Quản lý (máy tính, màn rộng), Kỹ thuật (điện thoại). Quản trị: 84 màn, 481 nút / hộp; Quản lý: 73 màn, 481 nút / hộp; Kỹ thuật: 35 màn, 182 nút / hộp. Không có lỗi JavaScript.

**Sửa lỗi**
- **Đề nghị bảo dưỡng** bị tràn ngang trên điện thoại: nút lý do *Đến hạn bảo dưỡng định kỳ (theo giờ chạy)* dài hơn màn hình nên đẩy cả trang rộng ra, phải kéo ngang mới thấy hết. Nay nút chọn nào dài hơn màn hình thì tự xuống dòng (áp dụng cho mọi nhóm nút chọn trong app).
- Thanh bên trên máy tính: tiêu đề nhóm *Việc hằng ngày 日常工作* bị ngắt giữa chữ Trung (日常工 / 作). Nay chữ Trung xuống dòng nguyên cụm.

**Sắp xếp repo**
- Thư mục gốc chỉ giữ bản mới nhất (`app-`, `demo-`, `Code.gs-v2.86.1`). Các bản trước chuyển vào `ban-cu/`. Từ nay `node tools/build.mjs` tự chuyển bản cũ vào đó.
- Điểm mới của các bản v2.0.0 → v2.85.0 chuyển sang [`LICH-SU.md`](LICH-SU.md). README chỉ giữ cách cài, cách dùng và hai bản mới nhất. Sửa số bài kiểm thử đã cũ ở mục Kiểm thử.

Nâng cấp:
1. Đăng lại `app-v2.86.1.html` (hoặc thư mục `docs/`).
2. `Code.gs-v2.86.1.txt` chỉ đổi số phiên bản so với 2.86.0: dán lại hay không đều được.
3. App Ghi chú & Tài liệu nên dùng bản 1.22.1.

## Điểm mới của v2.86.0: Sản xuất nối với bảo dưỡng, sửa chữa, nhận định, máy nén khí, điện

Bản này làm theo bản rà soát toàn app sau khi đã có dữ liệu ca sản xuất: bỏ phần thừa, thêm phần còn thiếu, và nối kế hoạch ca vào các mục trước đây chạy riêng.

### Gọn lại (bỏ phần thừa)
- **Màn chính** không còn các danh sách máy quá hạn / hôm nay / sắp tới và việc xong hôm nay — xem ở mục Bảo dưỡng. Màn chính còn các ô và mục **Việc cần làm**.
- **Gộp ô:** *Điện · Nước* thành một ô; *Tăng ca* và *Lịch trực* gộp vào ô **Nhân sự 人事**.
- **Menu Thêm** có nhóm **Sản xuất** (Sản xuất, Sản phẩm, Máy nén khí đứng cạnh nhau).
- Ô *Chuyền sản xuất* đổi tên thành **Chạy / dừng** cho đúng việc nó làm.
- **Máy nén khí** lấy chuyền chạy từ kế hoạch ca (tính từng ca trong tuần, lấy ca cần nhiều khí nhất). Tuần chưa có kế hoạch thì vẫn tích tay như trước.
- **Phân ca trực** dùng chung giờ ca của mục Sản xuất (mặc định 07:30 / 19:30), không còn giờ riêng.
- **Hồ sơ chuyền:** sản phẩm đang chạy khác kế hoạch ca thì hiện nhãn **Khác kế hoạch ca** kèm sản phẩm theo kế hoạch.

### Thêm phần còn thiếu
- **Lịch sử ca 班次记录** (ô mới ở màn Sản xuất): xem lại mọi ca đã nhập theo tháng — chuyền chạy / dừng, sản lượng kế hoạch (vạn), chuyền đổi mã, đã xác nhận chưa. Bảng `KeHoachCa` vốn không xoá dòng nào nên tra lại được cả các ca cũ; app vẫn chỉ tải 7 ngày gần nhất nên không chậm đi.
- **Việc cần làm** trên màn chính có thêm việc sản xuất: ca này chưa xác nhận, đổi mã chưa xong, thiếu khí nén, ca ngày / ca đêm chưa có kế hoạch, máy nén khí quá / sắp đến giờ bảo dưỡng.
- **Tin nhắc hằng ngày** (Telegram / WeCom / email) có phần **🏭 Sản xuất hôm nay**: số chuyền chạy / tổng của từng ca, số lần đổi mã, số máy nén khí cần mở (thiếu thì báo), máy nén khí đến giờ bảo dưỡng. Tin gửi vào nhóm chat nên **chỉ có số đếm, không có mã, tên sản phẩm**. Tắt được ở Cá nhân → Quản trị → Báo tin.
- **Đổi mã ghi lại ai đổi, lúc nào, mất bao lâu:** thẻ đổi mã đã xong ghi *Đổi xong 02/12 20:00 · người bấm*.
- **Hồ sơ chuyền** có thẻ **Kế hoạch 3 ca** (ca đang làm, ca tới, ca sau: chạy / dừng, sản phẩm nếu có quyền xem) và nút *Lịch sử ca của chuyền*.

### Nối các phần trước đây rời nhau
- **Đổi mã → công việc:** ở Thay đổi mã có nút **Giao việc đổi mã** (người có quyền giao việc). Tên việc chỉ có chuyền và ca (vd *Đổi mã chuyền VKY23 — Ca ngày 03/12*), không có sản phẩm; mỗi lần đổi chỉ có một việc. Bấm **Đã đổi xong** thì việc tự đóng, ghi giờ xong và số phút đổi. Loại việc mới **Đổi mã 换料**.
- **Bảo dưỡng và phân công ưu tiên chuyền dừng:** máy thuộc chuyền dừng ca này / ca tới có nhãn *Chuyền dừng — nên làm* và được xếp lên trước ở lịch bảo dưỡng và lúc chọn máy cho bảng phân công.
- **Sửa chữa gắn với ca:** ghi sửa chữa cho chuyền đang chạy ca này thì app tự chọn mức **Gấp** (đổi được). Xem việc thì thấy *Lúc báo: ca nào, chuyền chạy hay dừng* (và sản phẩm đang chạy, nếu có quyền xem).
- **Nhận định chuyền** tính theo ca chạy thật: sự cố tăng vì chạy nhiều ca hơn hay tính theo ca cũng tăng; sự cố dồn vào ca đổi mã và ca ngay sau; sự cố nhiều khi chạy một sản phẩm (chỉ người xem được sản phẩm). Phần **đo tủ điện** trong Nhận định bỏ qua số đo lúc chuyền dừng khi so sánh.
- **Chọn ca** hiện **người trực ca** của nhóm Sản xuất (lấy từ Phân ca trực) và số điện thoại.
- **Điện:** ô sản lượng tháng gợi ý tổng sản lượng theo kế hoạch ca của tháng, bấm *Dùng số này* để điền.

### Dùng chung danh mục sản phẩm với app Ghi chú & Tài liệu
App Ghi chú & Tài liệu bản **1.22.0** (đã nối app này) khớp sản phẩm theo tên và chuyền: sản phẩm thêm ở app nào cũng tự có ở app kia khi đổi sản phẩm đang chạy, và có nút **Đồng bộ danh mục sản phẩm** để thêm một lượt mọi sản phẩm còn thiếu ở cả hai bên. Chỉ thêm tên + chuyền, không sửa, không xoá; thông số, ảnh vẫn nhập ở app của nó.

### Máy chủ
- Thao tác mới `shiftHistory` (cần quyền *Xem sản xuất*, tối đa 400 ngày mỗi lần hỏi, tên sản phẩm chỉ gửi cho người có quyền xem sản phẩm).
- `saveTask` nhận khoá việc đổi mã (`DM|ngày|ca|chuyền|mã băm` — không chứa mã sản phẩm), giao lại cùng lần đổi thì trả việc đã có; `setLineProduct` nhận `dm` để đóng việc đó.
- Tải dữ liệu chỉ đọc đoạn bảng `KeHoachCa` của 7 ngày gần nhất (đọc cột ngày trước), nên bảng dài ra theo thời gian cũng không chậm.

Nâng cấp: dán **Code.gs mới** rồi triển khai lại, và đăng lại app. Không cần thêm cột hay bảng. App mới với máy chủ cũ vẫn chạy; Lịch sử ca và việc đổi mã báo cần máy chủ 2.86.0.

---

## Các bản trước

Điểm mới của các bản v2.0.0 → v2.85.0 (cách dùng chi tiết từng mục: công việc, bảo dưỡng, kho, điện, tăng ca, lịch trực, kiểm định, máy nén khí, sản xuất…) nằm ở [`LICH-SU.md`](LICH-SU.md).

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
npm test                                # 113 bài kiểm thử máy chủ (chạy Code.gs với Apps Script giả lập)
node tests/e2e.mjs                      # 76 bước toàn luồng trên bản xem thử (cần Playwright + Chromium)
```
