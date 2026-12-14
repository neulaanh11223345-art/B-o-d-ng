# Credible Việt Nam CMMS · 设备管理 — v2.99.1

App quản lý công việc (giao việc, sửa chữa), bảo dưỡng thiết bị, ghi số điện/nước và kho linh kiện cho nhà máy Credible Việt Nam.

- **iPhone:** chạy dạng PWA — mở bằng Safari rồi "Thêm vào Màn hình chính", dùng như một app.
- **Máy tính:** cùng địa chỉ đó, mở bằng trình duyệt. Màn rộng (từ 1024px) tự chuyển sang giao diện máy tính: thanh bên trắng, ô số liệu lớn, bảng dữ liệu. Điện thoại giữ giao diện riêng.
- **Dữ liệu:** lưu trong **Google Sheet**, đọc/ghi qua Google Apps Script. Ảnh lưu trong Google Drive của chủ sheet và để riêng tư.
- **Ngôn ngữ:** song ngữ Việt – Trung. Tiếng Việt chữ lớn, tiếng Trung nhỏ hơn bên dưới. Nội dung công việc gõ một thứ tiếng, app tự dịch sang thứ tiếng kia.

## Các file

| File | Dùng để |
|---|---|
| `Code.gs-v2.99.1.txt` | Mã máy chủ, dán vào Apps Script của Google Sheet |
| `docs/` | Bộ PWA để đăng lên web (GitHub Pages): `index.html` (app thật), `demo.html` (bản xem thử), `sw.js`, `manifest.webmanifest`, `icons/` |
| `app-v2.99.1.html` | Giống `docs/index.html`, một file duy nhất (nếu muốn đăng ở chỗ khác) |
| `demo-v2.99.1.html` | Bản xem thử chạy hoàn toàn trong trình duyệt, có máy chủ giả và dữ liệu mẫu |
| `src/` | Mã nguồn: `app.html`, `Code.gs`, `sw.js`, `config.json` (link máy chủ, phiên bản), `demo/` |
| `tools/build.mjs` | Ghép `src/` thành các file trên: `node tools/build.mjs` (bản cũ ở thư mục gốc tự chuyển vào `ban-cu/`) |
| `tests/` | Kiểm thử máy chủ (`npm test`) và kiểm thử toàn luồng trên bản xem thử (`npm run e2e`) |
| `ban-cu/` | Các bản trước (v1.6.0, v2.38.0, v2.86.0 … v2.88.1, v2.89.0, v2.90.0 … v2.98.3), giữ lại để đối chiếu hoặc quay lại khi cần |
| `LICH-SU.md` | Điểm mới của từng bản trước (v2.0.0 → v2.98.0) |
| `tools/tu-cap-nhat/` | Script **Tự cập nhật máy chủ** cho cả hai app (cài một lần, xem `HUONG-DAN.md` trong đó) |

> Chỉ sửa trong `src/`, rồi chạy `node tools/build.mjs`. Không sửa trực tiếp các file đã tạo.

## Xem thử ngay (không cần cài gì)

Mở `docs/demo.html` (hoặc `demo-v2.99.1.html`) bằng trình duyệt. Tài khoản mẫu:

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
2. Xoá hết mã cũ trong `Code.gs`, dán toàn bộ `Code.gs-v2.99.1.txt`, rồi bấm **Lưu**.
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
2. Xoá mã có sẵn, dán toàn bộ `Code.gs-v2.99.1.txt` → **Lưu**.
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

## Điểm mới của v2.99.1: khối Bảo dưỡng trên trang chủ gọn lại

- **Trang chủ máy tính, khối Bảo dưỡng**: bỏ danh sách *Đến hạn trong tuần* (chọn tuần, dòng máy quá hạn từ các tuần trước, từng máy theo ngày, *Xem thêm*). Khối chỉ còn tiêu đề, bốn ô số (quá hạn, hôm nay, sắp đến hạn, bảo dưỡng tháng) và nút **Mở**. Máy đến hạn theo ngày vẫn xem ở lịch trong màn **Bảo dưỡng**.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Máy chủ chỉ đổi số phiên bản, không bắt buộc dán lại Code.gs.

## Điểm mới của v2.99.0: nút + ở Kho linh kiện cho hàng vào phiếu mua

- Mỗi dòng ở **Kho linh kiện** (danh sách kho, danh sách cần mua, kết quả tìm kiếm) có nút **+** bên phải. Bấm vào, gõ **số lượng cần mua** rồi bấm **Cho vào phiếu**. Có sẵn nút gợi ý số lượng khi mã đang thiếu so với tồn an toàn.
- Mã đã có trong phiếu thì nút đổi thành biểu tượng giỏ hàng kèm số lượng. Bấm lại để sửa số, bỏ khỏi phiếu, hoặc **Mở phiếu đang soạn**.
- Hàng được cho vào đúng phiếu đề nghị mua hàng đang soạn ở màn Lập phiếu đặt mua (lưu trên máy này), không tạo phiếu thứ hai. Ghi máy dùng, ghi chú, lưu phiếu và xuất Excel như trước.
- Mã từng có trong phiếu đã lập thì app nhắc ngày đặt, số phiếu và trạng thái.
- Bấm vào phần còn lại của dòng vẫn mở chi tiết linh kiện như cũ.
- **Cách cập nhật**: đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.98.3: khối Sản xuất trên trang chủ gọn lại

- **Trang chủ máy tính, khối Sản xuất**: bỏ danh sách từng chuyền (VKY01 … VKY23). Khối chỉ còn tiêu đề với ca đang chạy, bốn ô số (chuyền chạy, đổi mã, khí nén cần mở, ca có kế hoạch) và nút **Mở**. Xem từng chuyền: bấm ô **Chuyền chạy** hoặc **Mở**.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Máy chủ chỉ đổi số phiên bản, không bắt buộc dán lại Code.gs.

## Điểm mới của v2.98.2: trang chủ chỉ còn một nút cập nhật

- Trang chủ trên điện thoại bỏ nút viên thuốc **Cập nhật 更新** dưới lời chào, vì trùng với nút tròn mũi tên trên thanh trên cùng (nút này có ở mọi màn). Dòng *Cập nhật lúc …* vẫn giữ để biết số liệu mới hay cũ.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), điện thoại tự lên bản mới. Máy chủ chỉ đổi số phiên bản, không bắt buộc dán lại Code.gs.

## Điểm mới của v2.98.1: sửa sao lưu hằng đêm

- **Lỗi**: file Google Sheet mới tạo luôn có sẵn một trang trống tên theo ngôn ngữ tài khoản ("Trang tính1"). Sheet chính cũng có một trang trống trùng tên đó, nên lúc chép trang, máy chủ báo trùng tên và dừng giữa chừng. Mỗi đêm chỉ còn lại một file dở (2 trang trống) nằm ở thư mục gốc Drive thay vì `CMMS_SaoLuu`, và bản cũ không được dọn. Lỗi chỉ hiện ở màn **Sao lưu** (dòng Lỗi gần nhất).
- **Sửa**: trước khi chép, máy chủ đổi trang trống của file mới sang một tên tạm không trùng trang nào, chép xong mới xoá. Sheet chính có trang tên gì cũng sao lưu đủ.
- Nếu sao lưu vẫn hỏng giữa chừng vì lý do khác, file dở được bỏ vào thùng rác, không còn sót ở thư mục gốc Drive; lỗi vẫn ghi ở màn Sao lưu như cũ.
- Kiểm thử mới chạy đúng tình huống trên: bản cũ báo lỗi trùng tên y như máy thật, bản mới sao lưu đủ trang.
- **Cách cập nhật**: chỉ máy chủ đổi. Đã cài script **Tự cập nhật máy chủ** thì script tự cập nhật trong vòng 1 giờ, không phải làm gì. Chưa cài thì dán `Code.gs-v2.98.2.txt` như mục Nâng cấp máy chủ. App trên điện thoại không cần cập nhật.

## Các bản trước

Điểm mới của các bản v2.0.0 → v2.98.0 (cách dùng chi tiết từng mục: công việc, bảo dưỡng, kho, điện, tăng ca, lịch trực, kiểm định, máy nén khí, sản xuất…) nằm ở [`LICH-SU.md`](LICH-SU.md).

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
npm test                                # 116 bài kiểm thử máy chủ (chạy Code.gs với Apps Script giả lập) + 4 bài của script Tự cập nhật
node tests/e2e.mjs                      # 82 bước toàn luồng trên bản xem thử (cần Playwright + Chromium)
```
