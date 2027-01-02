# Credible Việt Nam CMMS · 设备管理 — v2.115.0

App quản lý công việc (giao việc, sửa chữa), bảo dưỡng thiết bị, ghi số điện/nước và kho linh kiện cho nhà máy Credible Việt Nam.

- **iPhone:** chạy dạng PWA — mở bằng Safari rồi "Thêm vào Màn hình chính", dùng như một app.
- **Máy tính:** cùng địa chỉ đó, mở bằng trình duyệt. Màn rộng (từ 1024px) tự chuyển sang giao diện máy tính: thanh bên trắng, ô số liệu lớn, bảng dữ liệu. Điện thoại giữ giao diện riêng.
- **Dữ liệu:** lưu trong **Google Sheet**, đọc/ghi qua Google Apps Script. Ảnh lưu trong Google Drive của chủ sheet và để riêng tư.
- **Ngôn ngữ:** song ngữ Việt – Trung. Tiếng Việt chữ lớn, tiếng Trung nhỏ hơn bên dưới. Nội dung công việc gõ một thứ tiếng, app tự dịch sang thứ tiếng kia.

## Các file

| File | Dùng để |
|---|---|
| `Code.gs-v2.115.0.txt` | Mã máy chủ, dán vào Apps Script của Google Sheet |
| `docs/` | Bộ PWA để đăng lên web (GitHub Pages): `index.html` (app thật), `demo.html` (bản xem thử), `sw.js`, `manifest.webmanifest`, `icons/` |
| `app-v2.115.0.html` | Giống `docs/index.html`, một file duy nhất (nếu muốn đăng ở chỗ khác) |
| `demo-v2.115.0.html` | Bản xem thử chạy hoàn toàn trong trình duyệt, có máy chủ giả và dữ liệu mẫu |
| `src/` | Mã nguồn: `app.html`, `Code.gs`, `sw.js`, `config.json` (link máy chủ, phiên bản), `demo/` |
| `tools/build.mjs` | Ghép `src/` thành các file trên: `node tools/build.mjs` (bản cũ ở thư mục gốc tự chuyển vào `ban-cu/`) |
| `tests/` | Kiểm thử máy chủ (`npm test`) và kiểm thử toàn luồng trên bản xem thử (`npm run e2e`) |
| `ban-cu/` | Các bản trước (v1.6.0, v2.38.0, v2.86.0 … v2.88.1, v2.89.0, v2.90.0 … v2.99.1), giữ lại để đối chiếu hoặc quay lại khi cần |
| `LICH-SU.md` | Điểm mới của từng bản trước (v2.0.0 → v2.99.0) |
| `tools/tu-cap-nhat/` | Script **Tự cập nhật máy chủ** cho cả hai app (cài một lần, xem `HUONG-DAN.md` trong đó) |

> Chỉ sửa trong `src/`, rồi chạy `node tools/build.mjs`. Không sửa trực tiếp các file đã tạo.

## Xem thử ngay (không cần cài gì)

Mở `docs/demo.html` (hoặc `demo-v2.115.0.html`) bằng trình duyệt. Tài khoản mẫu:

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
2. Xoá hết mã cũ trong `Code.gs`, dán toàn bộ `Code.gs-v2.115.0.txt`, rồi bấm **Lưu**.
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
2. Xoá mã có sẵn, dán toàn bộ `Code.gs-v2.115.0.txt` → **Lưu**.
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

## Điểm mới của v2.115.0: Lịch sử sửa chữa có bảng theo người sửa chữa và theo chuyền

- Màn **Lịch sử sửa chữa** có thêm hai bảng **Theo người sửa chữa** và **Theo chuyền sản xuất**: mỗi dòng gồm số lần sửa và tổng giờ dừng máy, nhiều giờ dừng máy nhất lên trên.
- Bảng theo chuyền: máy tính vào chuyền của máy; máy không thuộc chuyền nào (máy nén khí, quạt…) gộp ở dòng **Không thuộc chuyền** cuối bảng.
- Hai bảng theo tháng (hoặc Tất cả) và ô tìm đang chọn, giống danh sách bên dưới.
- Một lần sửa có nhiều người thì tính cho mỗi người (người làm chính và người làm cùng), giờ dừng máy của lần đó cũng tính đủ cho mỗi người. Ai có làm cùng thì cạnh số lần có dòng nhỏ "chính N · cùng M".
- Người đã nghỉ việc vẫn được tính các lần sửa cũ.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.114.3: đảo thứ tự mục phiếu máy in phun

- Phiếu bảo dưỡng máy in phun xếp mục theo thứ tự mới: 1. Buồng mực màu xanh và màu tím (蓝色、紫色墨腔), 2. Tủ điều khiển máy in, 3. Dây khí chân không, ống mực, encoder, 4. Đầu in phun. Số hạng mục đánh lại theo thứ tự này.
- Mục cũ "Máy bơm mực màu xanh và màu tím" đổi tên thành **Buồng mực màu xanh và màu tím**; nội dung các hạng mục giữ nguyên.
- Người phụ trách đã chọn trên máy này đi theo đúng mục sau khi đảo.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.114.2: mỗi mục phiếu máy in phun một người phụ trách, lưu phiếu là ghi đã bảo dưỡng

- **Phiếu bảo dưỡng máy in phun**: chọn người phụ trách riêng cho từng mục (1. Đầu in phun, 2. Dây khí chân không, ống mực, encoder, 3. Tủ điều khiển máy in, 4. Máy bơm mực). Chưa chọn đủ 4 mục thì app nhắc mục còn thiếu.
- Tờ in: dòng tiêu đề mỗi mục ghi tên người phụ trách (Việt, Trung) và ô **Ký xác nhận · 签名确认**; cuối phiếu giữ ô Người kiểm tra. Vẫn vừa một trang A4.
- Nút **Lưu phiếu · đã bảo dưỡng**: ghi hệ thống máy in phun đã bảo dưỡng ngày trên phiếu (giống nút Xác nhận bảo dưỡng: hạn kế tiếp tính lại theo chu kỳ, việc bảo dưỡng đang giao tự đóng). Người làm là các người phụ trách; ghi chú ghi mục nào ai phụ trách. Ngày trên phiếu chưa tới thì chưa lưu được.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.114.1: nút Phiếu bảo dưỡng ở trang chuyền

- Trang chuyền, ô **Máy in phun**: có nút **Phiếu bảo dưỡng 保养单** ngay dưới danh sách (cạnh Thêm máy in phun, In QR). Bấm là mở phiếu của hệ thống máy in phun chuyền đó.
- Bấm vào một bộ phận (đầu in phun, tủ điện điều khiển, tủ hút chân không) cũng có nút này. Trang hệ thống máy in phun có nút ở tab Thông tin, không còn phụ thuộc chu kỳ bảo dưỡng.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.114.0: phiếu bảo dưỡng máy in phun

- Mở một **hệ thống máy in phun** → tab **Bảo dưỡng** → nút **Phiếu bảo dưỡng 保养单**.
- Trong màn phiếu: chọn hệ thống (đổi được sang chuyền khác), ngày bảo dưỡng, rồi tích **người phụ trách** (danh sách nhân viên như Bảng phân công; người nghỉ ngày đó có ghi chú). Lần đầu app chọn sẵn theo ô Người phụ trách của máy; lần sau nhớ người đã tích (lưu trên máy này).
- Bấm **In / Lưu PDF**: tờ A4 dọc song ngữ, có logo, 4 nhóm 20 hạng mục (đầu in phun; dây khí chân không, ống mực, encoder; tủ điều khiển máy in; máy bơm mực xanh, tím), ô Hoàn thành và cột Ghi chú. Cuối phiếu mỗi người phụ trách đã tích có một ô ghi tên (Việt, Trung) và chỗ ký, thêm ô Người kiểm tra; cả phiếu vừa một trang A4. Chưa tích ai thì app nhắc, không in.
- Trên điện thoại app tạo file PDF (Gửi / Lưu vào Tệp); trên máy tính mở hộp thoại in.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.113.0: luân phiên ca trực đi đủ vòng các cặp

- **Lịch trực → Phân công ca trực → Xếp luân phiên**, nhóm có cặp (Sản xuất): mỗi cặp vẫn trực hai tuần liền, tuần sau đổi ca cho nhau. Hết hai tuần, app chọn **cặp đã nghỉ lâu nhất** thay vì cặp có số kế tiếp.
- Trước đây tổ đang quay cặp 1 → cặp 3 → cặp 2, nên sau cặp 2 app lại xếp cặp 3 (vừa trực xong), còn cặp 1 bị bỏ. Nay ba cặp đi đủ vòng theo đúng thứ tự tổ đang dùng, không lặp, không bỏ cặp nào. Cặp chưa trực bao giờ được xếp trước.
- Ca trong một cặp đổi theo lần trực trước của chính cặp đó: ai ca ngày lần trước thì lần này ca đêm.
- Dòng *kế tiếp* ở phần Thứ tự luân phiên và bảng tạm khi chưa gửi được lên máy chủ cũng tính theo cách này.
- **Cách cập nhật**: dán `Code.gs-v2.113.0.txt` rồi triển khai lại (giữ link); đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại.

## Điểm mới của v2.112.0: điểm danh có mục Về sớm

- **Lịch trực → Điểm danh**, ngày thường: mỗi người có thêm nút **Về sớm 早退**, ngay sau Đi muộn. Giống Đi muộn: không ghi giờ, vẫn tính là có đi làm (một công), người về sớm vẫn ở trong lịch trực.
- Dòng tóm tắt ngày: *Đi làm · Đi muộn · Về sớm · Nghỉ*. Nhân viên (chỉ xem) thấy nhãn Về sớm màu cam.
- **Tổng hợp tháng** và **Excel chấm công tháng**: thêm cột **Về sớm** sau cột Muộn; ô ngày ghi ký hiệu **VS**, chú thích cuối bảng có *VS = về sớm 早退*.
- Chủ nhật vẫn chỉ có Nghỉ CN / Tăng ca CN.
- **Máy chủ**: Code.gs nhận thêm mã VS. Khi máy chủ còn bản cũ (2.111.0 trở về trước), app ẩn nút Về sớm để không ghi mất.
- **Cách cập nhật**: dán `Code.gs-v2.112.0.txt` rồi triển khai lại (giữ link); đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại.

## Điểm mới của v2.111.0: nhắc khi tuần chưa có lịch trực

- Trang chủ, phần **Việc cần làm**, có thêm dòng nhắc cho người xếp lịch (Quản lý, Quản trị):
  - **Lịch trực tuần**: tuần này còn ngày chưa xếp người trực (tính từ hôm nay đến Chủ nhật). Người đã báo nghỉ tự ra khỏi lịch nên ngày đó cũng tính là còn trống.
  - **Phân công ca trực**: tuần này còn ô (Sản xuất / Kho ngũ kim × ca ngày / ca đêm) chưa xếp. Nhóm chưa có ai trong danh sách trực ca thì không tính.
- Cả tuần chưa xếp gì thì dòng nhắc màu đỏ ("Tuần này chưa có lịch trực"); còn thiếu vài ngày, vài ô thì màu cam.
- Từ **thứ Sáu** app nhắc thêm cho **tuần sau** (màu xanh) để kịp xếp trước.
- Bấm vào dòng nhắc là mở đúng tuần đó: lịch trực mở ở Chi tiết tuần, phân công ca trực mở bảng tuần.
- Kỹ thuật không thấy dòng nhắc này. Nhắc chỉ hiện trong app, không gửi Telegram / email.
- **Máy chủ**: Code.gs chỉ đổi số phiên bản, máy chủ 2.110.0 vẫn chạy được.

## Điểm mới của v2.110.0: mục Kế hoạch tuần trong phần Sản xuất

- Màn **Sản xuất** có thêm ô **Kế hoạch tuần**. Bên trong là bảng chuyền × ngày (thứ Hai → Chủ nhật), mỗi ô có ca ngày và ca đêm. Nút mũi tên chuyển tuần.
- Kế hoạch tuần chỉ là **dự kiến**: không đổi ca, không đổi sản phẩm đang chạy, không tính máy nén khí. Chọn ca và Thay đổi mã vẫn theo kế hoạch hằng ngày.
- **So với kế hoạch ngày**: ca nào đã có kế hoạch ngày thì đầu cột ghi *đã có KH ngày*; ô khác kế hoạch ngày tô cam và ghi sản phẩm theo kế hoạch ngày (hoặc *KH ngày: dừng*). Ô khớp có dấu ✓. Ô Kế hoạch tuần ở màn Sản xuất báo số ca khác.
- **Đổi sản phẩm** (khác sản phẩm ca chạy trước) có viền xanh, kèm ảnh sản phẩm nếu mục Sản phẩm đã có ảnh. Ô tô vàng trên file giữ màu vàng (ô vàng = sản phẩm đổi sang).
- **Nhập file**: người có quyền Điều hành sản xuất bấm **Nhập kế hoạch tuần**, chọn file Excel 周生产排程表. App đọc mọi sheet đúng mẫu (dòng ngày, mỗi chuyền một dòng 白班 và một dòng 夜班, cột 产品 và 半成品), chọn sẵn sheet có nhiều ngày quanh hôm nay nhất; chọn sheet khác được. Ô `#N/A` bỏ trống, chỉ giữ mã. Nhập lại là thay toàn bộ kế hoạch tuần cũ; ngày đã qua quá 7 ngày không lưu.
- **Máy chủ**: bảng mới `KeHoachTuan` (trang mới trong Google Sheet). Cần dán Code.gs 2.110.0 thì kế hoạch tuần mới dùng chung mọi máy; khi máy chủ còn bản cũ, kế hoạch tuần chỉ lưu trên máy đã nhập.
- **Cách cập nhật**: dán `Code.gs-v2.110.0.txt` rồi triển khai lại (giữ link); đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại.

## Điểm mới của v2.109.0: ô vàng trong kế hoạch luôn là sản phẩm đổi sang

- **Quy tắc**: trên biểu kế hoạch sản xuất, ô mã **tô vàng là sản phẩm được đổi sang**; ô không vàng đứng trước là sản phẩm đang chạy (đổi từ).
- **Lỗi cũ**: khi chuyền chưa đổi xong, biểu các ngày sau ghi lại cả cặp "mã cũ + mã vàng" (như VKY01 19–21/12: 105538703 rồi 58298 vàng). App nối các ca lại rồi hiểu thành đổi ngược **từ mã vàng về mã cũ** lúc chuyển ca, nên màn **Thay đổi mã** có thẻ "Từ 58298 → Sang 105538703". Cũng vì vậy, chuyền đã bấm **Đã đổi xong** sang mã vàng có thể bị tự đổi ca đưa về mã cũ.
- **Sửa**: cặp "mã cũ + mã vàng" ghi lại ở ca sau là cùng một lần đổi cũ → mới, tính ở ca gần nhất còn ghi; ca sau chỉ ghi lại mã cũ (không có ô vàng) là lần đổi đó hoãn, không phải đổi ngược. Chuyền đã chạy mã vàng thì màn Chọn ca ghi **giữ** mã vàng, và máy chủ tự đổi ca không đưa về mã cũ. Lịch sử ca cũng đếm lần đổi theo cách này.
- Quy tắc được ghi ở đầu các hàm đọc kế hoạch trong `src/app.html` và `src/Code.gs`, và có kiểm thử riêng (`npm test`, mục "ô vàng").
- **Cách cập nhật**: máy chủ đổi, cần dán `Code.gs-v2.109.0.txt` rồi triển khai lại; đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại.

## Điểm mới của v2.108.0: Chọn ca hiện ảnh đổi từ sản phẩm nào sang sản phẩm nào

- **Sản xuất → Chọn ca sản xuất**: chuyền có đổi sản phẩm hiện hai ảnh cạnh nhau: **Từ** sản phẩm cũ **→ Sang** sản phẩm mới, mỗi bên có tên, mã và sản lượng. Áp dụng cho đổi đầu ca (từ sản phẩm chuyền đang chạy sang sản phẩm đầu ca) và đổi trong ca (từ sản phẩm đầu ca sang sản phẩm đổi giữa ca). Chuyền vừa đổi đầu ca vừa đổi trong ca có hai cặp, ghi rõ *Đổi đầu ca* và *Đổi trong ca*.
- Trên điện thoại, thẻ chuyền có đổi sản phẩm chiếm cả bề ngang cho hai ảnh đủ to. Bấm ảnh để xem to; bên nào chưa có ảnh thì có ô **+ Thêm ảnh**.
- Chuyền giữ sản phẩm vẫn một ảnh như bản 2.106.0. Đổi đóng gói trong ca (sản phẩm giữ nguyên) vẫn là một dòng chữ xám.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản, không cần dán lại. Bản này gồm cả v2.107.0.

## Điểm mới của v2.107.0: người đã nghỉ việc không còn ở ô chọn người

- Người đã nghỉ việc không hiện ở các ô chọn người nữa, kể cả ở **Bảng phân công công việc** (danh sách này lấy theo danh sách điểm danh). Người được tính là đã nghỉ khi tài khoản app nối với họ đã tắt **Đang hoạt động**, hoặc khi chưa nối tài khoản mà trùng tên một tài khoản đã khoá hay một người trực đã tick **Đã nghỉ**.
- **Điểm danh**: từ ngày app thấy người đó đã nghỉ, họ không còn trong danh sách điểm danh hằng ngày, bảng tổng hợp tháng và file Excel chấm công. Các ngày trước đó vẫn giữ nguyên số liệu, kể cả tổng tháng. Ngày nào đã ghi điểm danh cho họ thì vẫn hiện ngày đó. Mở lại tài khoản thì họ hiện lại.
- Bảng phân công, việc và bản ghi cũ vẫn giữ tên người đó.
- **Danh sách điểm danh** ghi rõ *Đã nghỉ việc* cạnh người đó, và giữ đúng tài khoản đã khoá khi lưu lại danh sách (trước đây lưu lại sẽ làm mất liên kết).
- **Cách cập nhật**: dán `Code.gs-v2.107.0.txt` vào Apps Script rồi triển khai phiên bản mới (hoặc chờ script Tự cập nhật), sau đó đăng lại app (thư mục `docs/`). Cần dán Code.gs mới để app ghi được ngày nghỉ, nhờ vậy số liệu điểm danh các ngày cũ được giữ.

## Điểm mới của v2.106.0: Chọn ca có ảnh sản phẩm

- **Sản xuất → Chọn ca sản xuất**: mỗi thẻ chuyền hiện ảnh của sản phẩm đang chạy (ảnh đầu tiên ở mục **Sản phẩm**), nhìn là biết chuyền đang làm hàng gì. Bấm vào ảnh để xem to.
- Chuyền **đổi trong ca** có thêm ảnh nhỏ của sản phẩm sẽ đổi sang, ngay cạnh dòng *Đổi trong ca → mã mới*. Đổi đóng gói (sản phẩm giữ nguyên) không có ảnh.
- Sản phẩm chưa có ảnh: thẻ hiện ô **+ Thêm ảnh**, bấm vào mở trang sản phẩm đó để thêm ảnh một lần; từ đó mọi ca dùng lại. Tài khoản không có quyền sửa sản phẩm thì ô ghi **Chưa có ảnh**.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại (máy tính bấm Ctrl+F5). Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.105.0: hình nhà máy ở khung chào trang chủ đẹp hơn

- **Trang chủ máy tính, khung chào**: hình minh hoạ nhà máy vẽ lại cho rõ và có màu: xưởng mái răng cưa có kính, văn phòng, ống khói, kho có cửa xuất hàng, bồn chứa, xe tải, cây và mặt trời. Hình luôn nằm bên phải, không đè lên lời chào, ngày và ca; màn hình hẹp thì chỉ hiện phần bên phải của hình.
- **Chế độ tối**: khung chào đổi sang nền tối, hình thành cảnh ban đêm (trăng, cửa sổ sáng đèn). Bản cũ để nền sáng nên chữ chào khó đọc khi bật chế độ tối.
- Nút **Thêm ảnh nhà máy** và ảnh đã tải lên giữ nguyên như cũ: có ảnh thì khung chào hiện ảnh.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.104.0: máy, quạt và tủ mới tự lấy mã kiểu mới

- **Mã hệ thống kiểu mới**: chữ loại + 2 số chuyền + 3 số thứ tự, ví dụ quạt **Q23007**, tủ điện **T23000**. Máy không thuộc chuyền dùng 00 (ví dụ **M00002**). Số 000 dành cho bản ghi gom của chuyền (cụm quạt, tủ điện tổng). Mã mới không trùng mã nào đang có, kể cả mã quạt và mã tủ con.
- **Thêm máy, thêm quạt, nhập file** đều tự lấy mã theo kiểu này. Chữ loại lấy theo chữ đã đặt cho nhóm, chưa đặt thì lấy chữ mà nhiều máy trong nhóm đang dùng. Nhóm có nhiều loại (ví dụ Máy đóng gói có K, G, O…) thì gõ ô **Chữ đầu mã** khi thêm máy, app hiện mã dự kiến ngay bên dưới.
- **Màn Mã máy theo loại**: mỗi nhóm chỉ còn đặt **một chữ cái**, bấm **Lưu chữ loại**. Lưu không đổi mã máy đang có.
- **Đánh mã quạt**: nhập một chữ (mặc định Q), quạt được đánh số tiếp theo trong chuyền của nhóm quạt.
- **Mã hiển thị** (VKY-…) không còn tự điền; gõ tay theo quy cách của công ty.
- **Cách cập nhật**: máy chủ đổi. Đã cài script **Tự cập nhật máy chủ** thì script tự cập nhật trong vòng 1 giờ; chưa cài thì dán `Code.gs-v2.104.0.txt` như mục Nâng cấp máy chủ. Sau đó đóng hẳn app rồi mở lại. Khi máy chủ còn bản cũ, nút lưu chữ loại bị khoá.

## Điểm mới của v2.103.0: Chọn ca hiện đổi mã giữa ca

- **Lỗi**: ở **Sản xuất → Chọn ca**, mỗi chuyền chỉ hiện mã đầu ca. Mã đổi giữa ca (dòng thứ hai của chuyền trên biểu kế hoạch, ô mã tô vàng, sản lượng có thể là 0) bị bỏ qua, nên chuyền như VKY12 (5638704 → 60467) vẫn hiện **Giữ** và không được tính vào ô **Đổi sản phẩm**. Màn **Thay đổi mã** vẫn có lần đổi này.
- **Sửa**: thẻ chuyền ở Chọn ca nay có thêm dòng **Đổi trong ca → mã mới, tên, sản lượng**, nhãn **Đổi trong ca** màu cam, và ô Đổi sản phẩm đếm cả chuyền đổi giữa ca. Đổi mã mà tên sản phẩm giữ nguyên thì ghi **Đổi đóng gói trong ca**, chữ xám, không đếm. Màn **Chuyền chạy** cũng ghi *Đổi trong ca → mã mới* cạnh sản phẩm đầu ca.
- Xác nhận ca vẫn chỉ đổi sang sản phẩm đầu ca như cũ; lần đổi giữa ca vẫn bấm **Đã đổi xong** ở màn Thay đổi mã.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản, không cần dán lại. Bản này gồm cả v2.102.0.

## Điểm mới của v2.102.0: điện thoại lưu được file PDF, Chọn ca giữ ca trước, ca hiện tại, ca sau

- **In / Lưu PDF trên điện thoại**: app cài trên iPhone không mở được hộp thoại in, nên bấm nút trước đây không ra gì. Nay trên điện thoại (và iPad) app tự tạo **file PDF** rồi mở bảng **Tải xuống / Chia sẻ** như khi xuất Excel. File giữ đúng mẫu: A4, logo, tiêu đề Trung + Việt, đầu bảng lặp lại khi sang trang, cột tích hoàn thành, chỗ ký.
- Áp dụng cho **Bảng phân công công việc** (A4 ngang) và các nút in khác: **Đơn tăng ca**, **Biên bản nghiệm thu**, **Lịch trực tháng**, **Phân công ca trực** (tuần và tháng), **In tem QR**. Trên máy tính vẫn mở hộp thoại in như cũ.
- Lần đầu tạo PDF cần có mạng để tải công cụ tạo PDF; sau đó dùng được cả khi mất mạng.
- **Sản xuất → Chọn ca**: luôn hiện đúng 3 ca quanh giờ hiện tại, ghi rõ **Ca trước · 上一班**, **Ca hiện tại · 当前班**, **Ca sau · 下一班**. Ví dụ 11:37 (ca ngày): ca đêm hôm qua, ca ngày hôm nay, ca đêm nay. Bấm Ca trước để xem lại kế hoạch và xác nhận của ca đó. Màn Thay đổi mã và trang chủ vẫn như cũ.
- **Cách cập nhật**: đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản so với v2.101.0: đã dán `Code.gs-v2.101.0.txt` thì không cần dán lại; chưa dán thì dán `Code.gs-v2.103.0.txt`.

## Điểm mới của v2.101.0: tem QR song ngữ, nhập file không còn mã trùng

- **Tem QR của từng quạt** (màn **In tem QR**): thêm dòng tên tiếng Trung, ví dụ *VKY15风机 5号 · 输送风机*, lấy từ tên Trung của nhóm quạt, số thứ tự quạt và cột **Chức năng (中文)**. Ô chức năng ghi bằng tiếng Việt thì không in vào dòng này. Quét QR cũng thấy dòng 名称.
- **Tem máy có chu kỳ bảo dưỡng** nay cũng in tên Trung (trước đây chỉ máy không có chu kỳ mới in). Tên dài tự xuống dòng, tối đa 3 dòng tên Việt và 2 dòng tên Trung. Tem nhỏ 70×37 mm bỏ dòng gợi ý quét khi có tên Trung để vừa chỗ.
- **Xem trước** khi chọn nhiều hơn 6 tem có ghi chú: chỉ hiện 6 tem đầu, khi in ra đủ số tem đã chọn.
- **Danh sách quạt** trong chi tiết nhóm quạt hiện tên Trung bên cạnh tên.
- **Nhập thiết bị từ file**: mã thiết bị nhà máy hoặc mã quạt trùng nhau ngay trong cùng một file không còn lọt vào sheet. Máy mới bị trùng được cấp mã khác theo loại, máy cũ giữ mã cũ; quạt trùng mã được để trống rồi đánh số tiếp. Kết quả nhập liệt kê các mã đã đổi. Nhóm quạt chưa có quạt nào mang mã nay cũng được đánh mã.
- **Cách cập nhật**: dán lại `Code.gs-v2.101.0.txt` (máy chủ đổi cách nhập file), rồi đăng lại app (thư mục `docs/`) và đóng hẳn app mở lại.

## Điểm mới của v2.100.0: linh kiện chưa có mã để riêng, phiếu mua lấy sẵn máy đã nhập

- **Linh kiện chờ xác nhận mã**: linh kiện thêm trong app khi sửa chữa hoặc từ máy (mã tạm `APP-…`, chưa gán mã ERP) không còn lẫn trong danh sách **Kho linh kiện** và các số đếm theo mục. Chúng nằm riêng ở màn **Linh kiện chờ xác nhận mã**, mở bằng nút cùng tên (kèm số lượng) ở tab **Kiểm tra kho**.
- Màn này nay có cả linh kiện chưa gắn máy nào (như APP-0001 Driver thêm từ việc sửa chữa), ghi nguồn nhập, ngày nhập, đánh dấu đỏ khi **chưa có quy cách / đơn vị**, và nút **Sửa tên, quy cách** mở thẳng chi tiết linh kiện để bổ sung. Gán mã ERP ở đây như trước; gán xong linh kiện về danh sách kho theo mã ERP.
- Vẫn tìm được các linh kiện này trong Kho bằng bộ lọc **Thêm trong app**.
- **Phiếu mua, ô Dùng cho máy**: linh kiện chưa lắp trên máy nào mà được thêm từ một máy (ghi chú *Thêm từ máy · 从设备添加 VKY01 …*) thì khi cho vào phiếu, ô **Dùng cho máy** tự lấy máy đó. Ô vẫn đổi hoặc bỏ được; Excel dùng máy này khi không chọn máy khác.
- **Cách cập nhật**: đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.99.1: khối Bảo dưỡng trên trang chủ gọn lại

- **Trang chủ máy tính, khối Bảo dưỡng**: bỏ danh sách *Đến hạn trong tuần* (chọn tuần, dòng máy quá hạn từ các tuần trước, từng máy theo ngày, *Xem thêm*). Khối chỉ còn tiêu đề, bốn ô số (quá hạn, hôm nay, sắp đến hạn, bảo dưỡng tháng) và nút **Mở**. Máy đến hạn theo ngày vẫn xem ở lịch trong màn **Bảo dưỡng**.
- **Cách cập nhật**: đăng lại app (thư mục `docs/`), trên máy tính bấm Ctrl+F5. Máy chủ chỉ đổi số phiên bản, không bắt buộc dán lại Code.gs.

## Các bản trước

Điểm mới của các bản v2.0.0 → v2.99.0 (cách dùng chi tiết từng mục: công việc, bảo dưỡng, kho, điện, tăng ca, lịch trực, kiểm định, máy nén khí, sản xuất…) nằm ở [`LICH-SU.md`](LICH-SU.md).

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
