# Tự cập nhật máy chủ · 服务器自动更新

Cài **một lần**, mất khoảng 10–15 phút, chỉ cần trình duyệt trên máy tính. Sau khi cài:

- Mỗi giờ script tự lấy `Code.gs` mới nhất trên GitHub cho **app Bảo dưỡng** và **app Ghi chú & Tài liệu (máy in)**.
- Có bản mới thì script tự thay mã, tạo phiên bản mới và chuyển bản triển khai web sang bản đó.
- Link `/exec` giữ nguyên. Không còn phải dán mã hay vào **Quản lý triển khai** nữa.

Script chạy bằng quyền của chính tài khoản Google của bạn. Bạn không phải dán mật khẩu hay token vào đâu cả, và không cần gửi gì cho ai.

> **Cần có sẵn:** đã bật **Google Apps Script API** ở <https://script.google.com/home/usersettings> (bạn đã bật).
> Làm mọi bước bằng **đúng tài khoản Google đang sở hữu hai Google Sheet** của hai app.

## Vì sao phải tạo dự án Google Cloud

Script dùng Apps Script API để sửa mã của hai app. Google chỉ cho gọi API này khi script được gắn với một dự án Google Cloud **riêng** đã bật API đó. Dự án Cloud mặc định mà Apps Script tự tạo thì không bật được API này.

Dự án Cloud riêng **miễn phí** và không cần thẻ thanh toán.

## Bước 1 — Tạo dự án Google Cloud

1. Mở <https://console.cloud.google.com>. Lần đầu vào, Google hỏi quốc gia và điều khoản: chọn Việt Nam rồi đồng ý.
2. Bấm vào ô chọn dự án ở thanh trên cùng → **Dự án mới** (New project). Đặt tên `tu-cap-nhat` → **Tạo**. Chờ vài giây rồi chọn dự án vừa tạo.
3. Gõ **Apps Script API** vào ô tìm kiếm trên cùng → mở kết quả **Apps Script API** → bấm **Bật** (Enable).
4. Gõ **Google Auth Platform** vào ô tìm kiếm (có nơi ghi *Màn hình đồng ý OAuth* / OAuth consent screen) → **Bắt đầu** (Get started). Điền như sau:
   - Tên ứng dụng: `Tu cap nhat`; email hỗ trợ: email của bạn → **Tiếp**.
   - Đối tượng (Audience): **Bên ngoài** (External) → **Tiếp**.
   - Email liên hệ: email của bạn → **Tiếp** → tích đồng ý → **Tạo**.
5. Trong **Google Auth Platform**, mở mục **Đối tượng** (Audience) → bấm **Xuất bản ứng dụng** (Publish app) → **Xác nhận**.
   - Nếu để trạng thái *Thử nghiệm* (Testing), cứ 7 ngày Google lại tự huỷ quyền và lịch tự cập nhật sẽ dừng.
   - Không cần gửi Google xét duyệt. Ứng dụng chỉ mình bạn dùng.
6. Mở **Trang tổng quan** (Dashboard) của dự án, hoặc ⋮ → **Cài đặt dự án**. Chép **Số dự án** (Project number).
   - Đây là một dãy toàn số, ví dụ `123456789012`. Không phải ID có chữ.

## Bước 2 — Tạo script "Tự cập nhật máy chủ"

1. Mở <https://script.google.com> → **Dự án mới**. Bấm vào tên "Dự án không có tiêu đề" và đổi thành `Tự cập nhật máy chủ`.
2. Xoá hết mã có sẵn trong `Code.gs`.
   - Dán toàn bộ nội dung tệp [`TuCapNhat.gs`](https://raw.githubusercontent.com/neulaanh11223345-art/B-o-d-ng/main/tools/tu-cap-nhat/TuCapNhat.gs).
   - Bấm 💾 **Lưu**.
3. Bấm ⚙️ **Cài đặt dự án** ở thanh bên trái → tích **Hiển thị tệp kê khai "appsscript.json" trong trình chỉnh sửa**.
4. Quay lại **Trình chỉnh sửa** (biểu tượng `< >`) → mở `appsscript.json`.
   - Xoá hết, dán nội dung tệp [`appsscript.json`](https://raw.githubusercontent.com/neulaanh11223345-art/B-o-d-ng/main/tools/tu-cap-nhat/appsscript.json).
   - Bấm **Lưu**.
5. Vào lại ⚙️ **Cài đặt dự án** → mục **Dự án Google Cloud Platform (GCP)** → **Thay đổi dự án**.
   - Dán **Số dự án** đã chép ở Bước 1 → **Đặt dự án**.
6. Lấy **Mã tập lệnh** (Script ID) của từng app:
   - Mở Google Sheet của app → **Tiện ích mở rộng → Apps Script** → ⚙️ **Cài đặt dự án** → **Mã nhận dạng → Mã tập lệnh** → **Sao chép**.
7. Trở lại script `Tự cập nhật máy chủ` → ⚙️ **Cài đặt dự án** → cuối trang **Thuộc tính tập lệnh** → **Thêm thuộc tính tập lệnh**. Thêm hai dòng:

   | Thuộc tính | Giá trị |
   |---|---|
   | `CMMS_ID` | Mã tập lệnh của **app Bảo dưỡng** |
   | `GHICHU_ID` | Mã tập lệnh của **app Ghi chú & Tài liệu** (máy in) |

   → **Lưu thuộc tính tập lệnh**. Chỉ dùng một app thì chỉ điền một dòng.

## Bước 3 — Chạy một lần

1. Vào **Trình chỉnh sửa** → ở ô chọn hàm (cạnh nút **Gỡ lỗi**) chọn `caiDat` → **Chạy**.
2. Google hỏi cấp quyền → **Xem xét quyền** → chọn tài khoản của bạn.
   - Nếu hiện *"Google chưa xác minh ứng dụng này"*: bấm **Nâng cao** → **Đi tới Tu cap nhat (không an toàn)** → **Cho phép**.
   - Cảnh báo này hiện chỉ vì ứng dụng không gửi Google duyệt. Script là của chính bạn, chỉ sửa mã hai app của bạn.
3. Xem **Nhật ký thực thi** ở dưới. Ví dụ:

   ```
   App Bảo dưỡng: 2.89.0 → 2.90.0 (phiên bản 41, 1 bản triển khai web)
   App Ghi chú & Tài liệu: 1.34.0 → 1.35.0 (phiên bản 12, 1 bản triển khai web)
   ```

   Thấy như vậy là xong. Lần chạy này cũng đưa luôn hai máy chủ lên bản mới nhất.

## Từ giờ trở đi

- Mỗi khi có bản mới được gộp (merge) vào GitHub, trong vòng khoảng **1 giờ** máy chủ tự chạy bản mới. Bạn không phải làm gì.
- Muốn cập nhật ngay: mở script → chọn hàm `capNhatNgay` → **Chạy**.
- Xem lần chạy gần nhất: chọn hàm `xemLanCuoi` → **Chạy**. Hoặc mở mục **Lần thực thi** (Executions) ở thanh bên trái.
- Nếu lỗi, Google gửi email *"Summary of failures for Google Apps Script: Tự cập nhật máy chủ"*. Dòng lỗi ghi rõ phải làm gì, ví dụ chưa bật API hoặc nhầm Mã tập lệnh.
- Muốn dừng tự cập nhật: mở **Trình kích hoạt** (biểu tượng đồng hồ) → xoá dòng `capNhat`.
- File app trên điện thoại và máy tính vẫn tự cập nhật như trước. Script này chỉ lo phần máy chủ (`Code.gs`).

## Script được làm gì, không được làm gì

- Chỉ lấy mã từ hai kho GitHub của hai app, nhánh `main`. Đó là nơi bản mới được gộp vào sau khi chạy đủ kiểm thử.
- Chỉ nhận mã đúng của từng app: có dòng tên app, có `PHIEN_BAN`, có `doPost`.
  - Tải hỏng, GitHub trả trang lỗi, hay mã thiếu phần chính: không cập nhật, báo lỗi.
- Chỉ lên bản **mới hơn**, không bao giờ hạ xuống bản cũ.
- Nếu điền nhầm Mã tập lệnh (ví dụ `GHICHU_ID` lại là mã của app Bảo dưỡng): script dừng và báo lỗi, không ghi đè.
- Không chạm vào `appsscript.json` hay cài đặt ứng dụng web của hai app (Thực thi với / Ai được truy cập). Không đọc hay sửa dữ liệu trong Google Sheet.
- Quyền xin Google, ghi trong `appsscript.json`:
  - sửa mã dự án Apps Script (`script.projects`);
  - quản lý bản triển khai (`script.deployments`);
  - tải mã từ GitHub (`script.external_request`);
  - đặt lịch chạy mỗi giờ (`script.scriptapp`).
