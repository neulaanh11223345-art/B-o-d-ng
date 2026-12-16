# Lịch sử phiên bản · Credible Việt Nam CMMS

Điểm mới của các bản v2.0.0 → v2.99.0, bản mới đứng trước. Cách cài, cách dùng và bản mới nhất xem [`README.md`](README.md). File của một số bản cũ nằm trong thư mục `ban-cu/`; mọi bản đều còn trong lịch sử git.

> Tên file, số bài kiểm thử, tên nút ghi trong từng mục là của đúng bản đó; app hiện tại có thể đã đổi.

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

## Điểm mới của v2.98.0: hết chữ "undefined", giải thích gom vào nút ?

- **Hết chữ "undefined"**: nút **Bỏ lọc** ở Kho linh kiện hiện chữ "undefinedBỏ lọc" vì thiếu biểu tượng dấu ×. Đã thêm biểu tượng này cùng ba biểu tượng khác cũng đang thiếu (mũi tên lên, mũi tên xuống, sao chép).
- **Giải thích gom vào nút ?** khắp app: khoảng 70 đoạn giải thích đang hiện sẵn trên màn (Kho, Công việc, Sửa chữa, Thiết bị, Điện, Tăng ca, Lịch trực, Phân công, Máy nén khí, Tài liệu, Kiểm định, Quạt gió, Nhận định chuyền…) nay ẩn sau nút ?. Ô nhập có giải thích thì có nút ? nhỏ bên phải tên ô; đoạn giải thích dài của một màn thì thành dòng "? Hướng dẫn 说明". Bấm mới hiện, bấm Đóng là tắt.
- Ở Kho linh kiện, khi lọc **Thiếu hàng, cần mua**, đoạn "Danh sách này khớp với nút đỏ…" nay nằm trong nút ? cạnh tiêu đề "Linh kiện n".
- Vẫn để hiện sẵn: câu hỏi xác nhận trước khi xoá, cảnh báo, lỗi, số liệu và trạng thái, các câu ngắn chỉ thao tác (vd "Bấm tên tháng để xem từng ngày").
- **Cách cập nhật**: đóng hẳn app rồi mở lại. Code.gs chỉ đổi số phiên bản, không cần dán lại.

## Điểm mới của v2.97.0: bộ lọc kho tách hai ô, tồn kho một dòng

- Kho, tab Kiểm tra kho: bộ lọc tách thành hai ô cạnh nhau. Ô **Tình trạng hàng 库存状态**: bấm vào chọn Hết hàng, Thiếu hàng (cần mua), Còn hàng…, bấm một dòng là lọc luôn. Ô **Loại linh kiện 零件分类**: tick một hay nhiều loại (hoặc cả nhóm), số bên cạnh đếm theo tình trạng đang chọn, bấm **Xem n linh kiện**. Mỗi ô ghi đang chọn gì; chip **Bỏ lọc** về tổng quan.
- Bấm vào một linh kiện: tồn lần nhập gần nhất gọn trong một dòng (ngày, số tồn), nút **Lịch sử 记录** bên cạnh mở cả danh sách. Sửa chữ tiếng Trung bị chen sai dòng ở nút cũ.

Cập nhật:
1. Đăng lại `app-v2.97.0.html` (hoặc thư mục `docs/`). Điện thoại đang dùng app: đóng hẳn app rồi mở lại.
2. Máy chủ: `Code.gs-v2.97.0.txt` chỉ đổi số phiên bản so với 2.96.0, dán lại hay không đều được.

## Điểm mới của v2.96.0: tồn qua các lần nhập gọn lại

- Kho, bấm vào một linh kiện: mục tồn theo các lần nhập file ERP giờ chỉ hiện **lần nhập gần nhất** (ngày, tên file, số tồn).
- Nút **Lịch sử nhập 导入记录** bên cạnh (kèm số lần nhập) bấm vào mới mở cả danh sách, bấm lần nữa để thu lại.

Cập nhật:
1. Đăng lại `app-v2.96.0.html` (hoặc thư mục `docs/`). Điện thoại đang dùng app: đóng hẳn app rồi mở lại.
2. Máy chủ: `Code.gs-v2.96.0.txt` chỉ đổi số phiên bản so với 2.95.0, dán lại hay không đều được.

## Điểm mới của v2.95.0: một nút Lọc chọn tình trạng hàng và nhiều mục

- Kho, tab Kiểm tra kho: hàng chip tình trạng được thay bằng một nút **Lọc**. Bấm vào mở bảng chọn: chọn một tình trạng hàng, rồi tick một hay nhiều mục (vd Xi lanh và Van khí), bấm **Xem n linh kiện**. Số bên cạnh mỗi dòng đổi ngay theo lựa chọn. Bấm tên nhóm để chọn cả nhóm.
- Nút Lọc ghi tóm tắt đang lọc gì (vd "Thiếu hàng, cần mua · Xi lanh +1"); nút × bên cạnh bỏ lọc, về tổng quan theo mục.
- Tình trạng mới **Thiếu hàng, cần mua** khớp đúng nút đỏ "… linh kiện cần mua": mã đang dùng trên máy hoặc đã đặt tồn an toàn mà hết, dưới mức báo hoặc gần hết. Trước đây "Hết hàng" đếm mọi mã tồn 0 (kể cả mã chưa từng dùng) nên không khớp con số cần mua.
- Thẻ mục ở tổng quan gộp hai ô "hết / thiếu" thành một ô **cần mua n**; cộng các ô lại bằng số ở nút đỏ.

Cập nhật:
1. Đăng lại `app-v2.95.0.html` (hoặc thư mục `docs/`). Điện thoại đang dùng app: đóng hẳn app rồi mở lại.
2. Máy chủ: `Code.gs-v2.95.0.txt` chỉ đổi số phiên bản so với 2.94.0, dán lại hay không đều được.

## Điểm mới của v2.94.0: lọc kho theo tình trạng hàng và mục cùng lúc

Kho linh kiện → Tra tồn kho: muốn xem **xi lanh khí đang hết hàng** (hay vòng bi, van… đang hết) thì chỉ cần hai lần bấm.
- Chip **Hết hàng 缺货** đưa lên ngay sau **Tất cả**. Bấm vào: bên dưới hiện hàng chip mục kèm số mã hết hàng của mỗi mục (vd **Xi lanh 气缸 3**); bấm **Xi lanh** chỉ còn xi lanh hết hàng. Chọn mục trước rồi bấm Hết hàng cũng được.
- Đang gõ tìm (vd "xi lanh") rồi bấm Hết hàng / Còn hàng…: hàng chip mục cũng hiện, đếm theo kết quả tìm.
- Tổng quan **Theo mục**: ô đỏ **hết 3** trên thẻ mục bấm được, mở luôn danh sách hết hàng của mục đó; ô cam **thiếu 2** mở danh sách dưới tồn an toàn của mục đó (chip **Dưới tồn an toàn 低于安全库存** hiện khi đang lọc kiểu này).
- Xi lanh bơm có dung tích (vd *Xi lanh 50ml*, 针筒, 注射器) không còn bị xếp vào mục **Xi lanh** (xi lanh khí) mà vào **Băng keo, dầu mỡ, hoá chất…**. Mã nào xếp chưa đúng vẫn chọn lại mục bằng tay như trước.
- Linh kiện thêm trong app (nhãn **Thêm từ app**) chưa có số tồn nên không nằm trong lọc Hết hàng; có mã ERP rồi thì theo tồn của file ERP.

Nâng cấp:
1. Đăng lại `app-v2.94.0.html` (hoặc thư mục `docs/`). Điện thoại đang dùng app: đóng hẳn app rồi mở lại.
2. Máy chủ: `Code.gs-v2.94.0.txt` chỉ đổi số phiên bản so với 2.93.0, dán lại hay không đều được.

## Điểm mới của v2.93.0: kế hoạch ca hiện tới thứ Hai

Thứ Bảy thường đã có kế hoạch của cả ca ngày thứ Hai. Trước đây app chỉ hiện 3 ca (ca đang làm và 2 ca tới) nên ca thứ Hai không thấy. Nay:
- Ngày thường vẫn hiện **3 ca** như cũ.
- Kế hoạch đã nhập xa hơn thì app hiện thêm tới ca cuối có kế hoạch, **tối đa 5 ca** (ca đang làm và 4 ca tới). Ví dụ thứ Bảy ca ngày: ngày thứ Bảy, đêm thứ Bảy, ngày mai, đêm mai, **Thứ Hai**.
- Ca từ ngày kia trở đi ghi theo thứ: **Thứ Hai 星期一**, **Đêm Chủ nhật 星期日晚**.
- Áp dụng ở **Chọn ca**, **Thay đổi mã**, hồ sơ chuyền (**Kế hoạch các ca tới**) và khối Sản xuất trên trang chủ máy tính. Trên điện thoại 4 ca xếp 2 × 2, 5 ca xếp 3 + 2; màn rộng xếp một hàng.
- Ca ở giữa chưa có kế hoạch (ví dụ đêm Chủ nhật không chạy) vẫn hiện, ghi *Chưa có kế hoạch*.

Nâng cấp:
1. Đăng lại `app-v2.93.0.html` (hoặc thư mục `docs/`). Điện thoại đang dùng app: đóng hẳn app rồi mở lại.
2. Máy chủ: `Code.gs-v2.93.0.txt` chỉ đổi số phiên bản so với 2.92.0, dán lại hay không đều được.

---

## Điểm mới của v2.92.0: trang chủ máy tính có khối Sản xuất, màu tươi hơn

Trang chủ trên máy tính (màn từ 1024px) xếp lại theo thứ tự **Sản xuất → Thiết bị → Bảo dưỡng → Kho linh kiện → Công việc → Điện · Nước**, mỗi khối một màu riêng. Điện thoại giữ nguyên.
- **Sản xuất 生产** đứng đầu: ca đang chạy, số chuyền chạy / tổng, đổi mã trong 3 ca, khí nén cần mở, ca nào đã có kế hoạch; bên dưới là từng chuyền kèm mã hàng đang chạy (chấm xanh = đang chạy), bấm vào chuyền là mở chuyền đó. Bấm tiêu đề mở màn Sản xuất như trên điện thoại.
- **Thiết bị**, **Bảo dưỡng** (quá hạn, hôm nay, sắp đến hạn, tiến độ tháng và lịch *Tuần N · 第N周*), **Kho linh kiện** (tồn, phiếu mua, hàng chờ về), **Công việc**, **Điện · Nước**: mỗi khối có nút **Mở** và các ô số bấm được.
- Cột phải: **Việc cần làm** và **Lối tắt** (ô chữ nhật có biểu tượng màu theo nhóm).
- Thanh bên trên máy tính xếp nhóm **Sản xuất** lên đầu, biểu tượng có màu theo nhóm. Menu **Thêm** trên điện thoại không đổi.
- Trang chủ dùng hết bề ngang màn hình rộng; ô số liệu ở các màn khác có nền màu nhạt theo trạng thái.

Nâng cấp:
1. Đăng lại `app-v2.92.0.html` (hoặc thư mục `docs/`). Trên máy tính bấm Ctrl+F5 để tải bản mới.
2. Máy chủ: `Code.gs-v2.92.0.txt` chỉ đổi số phiên bản so với 2.91.0, dán lại hay không đều được.

## Điểm mới của v2.91.0: đoạn giải thích dài vào nút ?

Màn nào cũng gọn hơn: các đoạn giải thích dài (2 dòng trở lên, chỉ để đọc cho biết cách app chạy) không còn nằm trên màn mà ẩn vào nút **?**. Bấm **?** (hoặc dòng nhỏ **? Hướng dẫn 说明**) thì hộp hướng dẫn hiện lên, đủ cả tiếng Việt và tiếng Trung; bấm **Đóng**, bấm ra ngoài hoặc phím Esc để đóng. Hộp mở đè lên trên, nên dùng được cả trong hộp đang mở mà không mất phần đang nhập.
- **Kho linh kiện → Tra tồn kho:** đoạn *App tự xếp theo tên hàng; linh kiện máy in (quy cách 2100…)…* thành nút **?** ngay cạnh chip **Theo mục 按分类**.
- Khoảng 90 chỗ khác cùng kiểu: Thiết bị (nhập / xuất Excel, in tem QR, mã loại), linh kiện của chuyền, kho (mức báo thiếu, tên song ngữ, bảng dự phòng, hàng chưa đặt tồn an toàn, hàng về), đặt mua, chờ tạo mã, công việc (sửa chữa, việc lặp lại, phân công, báo cáo), tăng ca, điện (giá điện, ngưỡng, công tơ nhánh, mã OBIS), tài liệu, sản phẩm, kế hoạch ca, nghiệm thu, kiểm định, lịch trực, phân ca, máy nén khí, tra lỗi biến tần, sao lưu, nhắc Telegram / 企业微信.
- **Vẫn để nguyên trên màn:** cảnh báo cần làm ngay (khung vàng / cam), câu trạng thái có số liệu, lời nhắc ngắn một dòng dưới ô nhập, và chữ trong các hộp xác nhận (Xoá, Khôi phục, Chuyển lưu trữ…), vì đó là điều cần đọc trước khi bấm.

Nâng cấp:
1. Đăng lại `app-v2.91.0.html` (hoặc thư mục `docs/`). Điện thoại đang dùng app: đóng hẳn app rồi mở lại (app báo *Có bản mới* thì mở lại lần nữa).
2. Máy chủ: `Code.gs-v2.91.0.txt` chỉ đổi số phiên bản so với 2.90.0, dán lại hay không đều được.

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

## Điểm mới của v2.88.1: ô Trực ca có thêm người trong Lịch trực

Ô **Trực ca 值班** ở màn **Chọn ca** trước đây chỉ có người trực Sản xuất (**Phân công ca trực**, nhóm SX). Nay ô có thêm một dòng **Lịch trực 值班表** cho mỗi người xếp trong **Lịch trực tháng** có giờ trực rơi vào ca đang xem, kèm tên tiếng Trung và giờ trực (ví dụ *17:00 – 21:00*).
- Tính theo giờ trực thật của từng người: giờ riêng của lượt trực nếu có, không thì giờ mặc định (ngày thường, Chủ nhật) ở **Lịch trực → Sửa giờ mặc định**.
  - Giờ ngày thường 17:00 – 21:00 thì người đó hiện ở cả ca ngày (17:00 – 19:30) và ca đêm (19:30 – 21:00).
  - Chủ nhật 07:30 – 17:00 thì chỉ hiện ở ca ngày.
  - Lượt trực qua 0 giờ (ví dụ 22:00 – 02:00) thuộc ca đêm.
- Người điểm danh nghỉ hôm đó không hiện.
- Ngày chưa xếp ai thì ô chỉ còn dòng người trực Sản xuất, như trước.
- Số điện thoại: người trong Lịch trực là tài khoản trong app, tài khoản chưa có ô số điện thoại nên dòng này chỉ có tên và giờ trực.

Nâng cấp:
1. Đăng lại `app-v2.88.1.html` (hoặc thư mục `docs/`).
2. Máy chủ: chưa dán bản 2.88.0 thì dán `Code.gs-v2.88.1.txt` (gồm cả phần ca tự đổi của 2.88.0). Đã dán 2.88.0 rồi thì dán lại hay không đều được, vì 2.88.1 chỉ đổi số phiên bản ở máy chủ.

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

## Điểm mới của v2.85.0: mục Sản xuất gọn thành một ô, phân quyền riêng

**Màn chính chỉ còn một ô Sản xuất 生产** (cạnh ô Thiết bị), thay cho cả mục dài ở bản 2.84:
- Ô ghi số chuyền *chạy / tổng* và ca đang chạy (vd *2/12 chạy · Đêm nay · Ca đêm 02/12*).
- Thiếu khí nén thì ô chuyển đỏ, ghi *Thiếu khí nén*.

Bấm vào ô → **màn Sản xuất** với các ô chức năng:

| Ô | Mở ra | Ai thấy |
|---|---|---|
| **Chọn ca** | Chọn ca, xem chuyền chạy / dừng, xác nhận ca | Người có quyền *Xem sản xuất* |
| **Chuyền sản xuất** | Chuyền chạy / dừng trong ca đang chạy | *Xem sản xuất* |
| **Thay đổi mã** | Đổi mã theo 3 ca | *Xem sản xuất* + *Xem sản phẩm* |
| **Khí nén** | Cần mở bao nhiêu máy nén khí | *Xem sản xuất* |
| **Nhập kế hoạch** | Nhập file kế hoạch, giờ ca | *Điều hành sản xuất* + *Xem sản phẩm* |

**Hai quyền mới** (Cá nhân → Quản trị → Người dùng → Phân quyền, đặt riêng được cho từng tài khoản):
- **Xem sản xuất 查看生产**: thấy ô Sản xuất, ca đang chạy, chuyền chạy / dừng, số máy nén khí cần mở. Mặc định: Quản trị, Quản lý, Kỹ thuật. Tắt thì máy chủ không gửi kế hoạch cho tài khoản đó.
- **Điều hành sản xuất 生产调度**: nhập kế hoạch, xác nhận ca, chọn sản phẩm cho mã lạ, đổi xong mã, sửa giờ ca. Mặc định: Quản trị, Quản lý. Nhập kế hoạch, xác nhận ca, chọn sản phẩm còn cần thêm quyền *Xem sản phẩm*, vì biểu có tên sản phẩm. Sửa giờ ca chỉ cần quyền này.

Người chỉ có quyền xem (mặc định là Kỹ thuật) thấy 3 ô *Chọn ca, Chuyền sản xuất, Khí nén*, không có nút xác nhận, nhập hay đổi; màn Sản xuất ghi rõ các việc đó cần quyền *Điều hành sản xuất*.

Máy chủ kiểm lại quyền ở từng thao tác (`khImport`, `khConfirm`, `khMap`, `khGioCa`), không chỉ ẩn nút trên app.

Sửa thêm: công tắc *Xem sản phẩm / Sửa sản phẩm* của vai trò Quản lý hiện sai mặc định (luôn tắt) và không tắt được cho riêng một người. Nay mặc định đọc đúng theo vai trò.

Nâng cấp: dán **Code.gs mới** rồi triển khai lại, và đăng lại app. Không cần thêm cột hay bảng. Tài khoản đã đặt quyền riêng trước đây giữ nguyên; hai quyền mới theo mặc định của vai trò.

---

## Điểm mới của v2.84.0: chọn ca sản xuất → chuyền chạy / dừng, đổi mã, cần mở bao nhiêu máy nén khí

Màn chính có thêm mục **Sản xuất 生产**:
- **Chọn ca**: ca hiện tại (vd *Đêm nay · Ca đêm 02/12*), số chuyền *x chạy · y dừng*, và 3 nút nhỏ cho ca hiện tại, ca kế tiếp, ca sau nữa.
- **Chuyền sản xuất**: chuyền nào chạy, chuyền nào dừng trong ca đang chạy.
- **Thay đổi mã**: số lần đổi mã theo 3 ca.
- **Khí nén**: *Cần mở N máy · Q m³/phút*. Ô chuyển đỏ khi không đủ máy.
- Nút **Nhập kế hoạch**.

**Nhập kế hoạch** (cần quyền *Xem sản phẩm*, vì biểu có tên sản phẩm). Chọn file kế hoạch hằng ngày (.xlsx):
- App chỉ giải nén sheet **当天** (không có thì lấy sheet đang mở khi lưu file), nên file nặng hàng trăm sheet vẫn đọc nhanh trên điện thoại.
- App tự tìm:
  - mỗi cột *Mã sản phẩm / 产品* là một ca;
  - tên ca và ngày ở các dòng phía trên (đọc được số ngày Excel, 2026/12/02, 26/12/03, 03/12/26, 02/12/2026);
  - cột mã chuyền (VKY01…);
  - cột *kế hoạch / 计划* (vạn) và cột *Hướng dẫn / 说明*.
- Ô mã **tô vàng** là đổi mã trong ca.
- Mã chuyền không có trong app (vd VKYC4) được đọc nhưng không tính.
- Mỗi ca lưu theo ngày ghi trên file. Nhập lại file thì ca trùng được **cập nhật**, vẫn giữ trạng thái đã xác nhận; ca chỉ có trong file trước thì được **giữ**. Giữ 7 ngày.
- Kế hoạch lưu trong bảng **KeHoachCa** của Google Sheet, cùng cột với app Ghi chú & Tài liệu.

**Chọn ca sản xuất**:
- 3 nút: *Hôm qua / Hôm nay / Ngày mai*, *Đêm qua / Đêm nay / Đêm mai*, kèm ngày và giờ. Có thêm dòng *↶ Ca trước* để xem lại.
- **Chuyền hoạt động** là chuyền có sản phẩm trên biểu của ca đó; chuyền trong app không có trên biểu là **chuyền dừng**.
- Từng chuyền hiện *giữ / đổi* sản phẩm. Sản phẩm của chuyền đầu ca là mã đầu tiên không tô vàng.
- Tên trên biểu tự khớp với danh mục sản phẩm. Không khớp thì chọn tay một lần; app nhớ mã đó (bảng **KhMa**, lưu theo tên sản phẩm) cho mọi máy.
- **Xác nhận đổi sang …**: các chuyền đổi sang sản phẩm theo kế hoạch, và ca này thành ca đang chạy (chỉ một ca).

**Thay đổi mã**: các lần đổi mã chia theo 3 ca.
- Thẻ vàng **từ → sang**, có nút **Đã đổi xong**.
- Đổi lúc chuyển ca có nhãn *lúc chuyển ca* và tính vào ca sau.
- Cùng tên sản phẩm mà khác mã là **chỉ đổi đóng gói**: thẻ xanh, xếp cuối, không có nút.

**Khí nén**: dùng số liệu sẵn có ở mục Máy nén khí (lượng khí từng chuyền, lượng khí một máy cấp, máy đang dùng được):
- **Số máy cần mở** = tổng lượng khí các chuyền chạy trong ca ÷ lượng khí một máy, làm tròn lên.
- Không đủ máy thì báo đỏ, thiếu bao nhiêu m³/phút.
- Chuyền chưa khai lượng khí được liệt kê riêng.

**Giờ ca**: mặc định ca ngày 07:30–19:30, ca đêm 19:30–07:30 hôm sau. Quản lý sửa ở màn Nhập kế hoạch.

Tài khoản không có quyền *Xem sản phẩm* vẫn thấy số chuyền chạy / dừng và số máy nén khí cần mở; máy chủ không gửi mã, tên sản phẩm cho tài khoản đó.

Nâng cấp: dán **Code.gs mới** rồi triển khai lại, và đăng lại app. Hai bảng KeHoachCa, KhMa tự tạo khi nhập kế hoạch lần đầu.

---

## Điểm mới của v2.83.0: bảng phân công xuất PDF

Ở **Công việc → Bảng phân công**, cạnh nút *Xuất Excel giao việc* có nút mới **In / Lưu PDF**:
- Tờ **A4 ngang**, nội dung giống bản Excel: logo Credible, tiêu đề Trung + Việt, ngày làm, bảng *STT 序号 · Nội dung công việc 工作内容 · Nhân viên 人员 · Thời gian 时间 · Hoàn thành 是否完成 (ô vuông để tích) · Ghi chú 备注*, mỗi ô hai thứ tiếng, chỗ ký người lập / trưởng bộ phận. Bảng dài sang trang thì đầu bảng lặp lại, một việc không bị cắt đôi.
- Trước khi in, chữ tiếng Việt chưa có tiếng Trung được tự dịch (cần mạng; mất mạng vẫn in bản tiếng Việt).
- App mở hộp thoại in: chọn **Lưu dưới dạng PDF / Save as PDF** để ra file PDF, hoặc in thẳng ra giấy. Trên iPhone: hộp thoại in → nút **Chia sẻ** → **Lưu vào Tệp**.
- Dòng có người làm mà chưa có nội dung thì báo lỗi; bảng chưa có việc nào thì không in.

Nâng cấp: chỉ cần đăng lại app; Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.82.0: chọn máy bảo dưỡng đưa vào bảng phân công

Ở **Công việc → Bảng phân công**, nút mới **Chọn máy bảo dưỡng (n đến hạn)**:
- Danh sách lấy từ mục **Bảo dưỡng** (máy đang dùng có chu kỳ) và **Máy nén khí** (theo giờ chạy). Hạn tính theo **ngày làm của bảng**, không theo hôm nay: lập bảng cho Chủ nhật thì máy tới hạn trước hoặc đúng Chủ nhật đó tính là đến hạn.
- Lọc: **Đến hạn / quá hạn** · **Sắp đến hạn** (7 ngày sau ngày làm, hoặc số ngày nhắc trước nếu lớn hơn) · **Tất cả máy**; ô tìm theo tên, mã, nhóm, chuyền; *Chọn hết* / *Bỏ chọn*. Mỗi máy ghi tên, nhóm, chuyền, người phụ trách, hạn, số ngày quá / còn lại (máy nén khí: số giờ quá / còn lại).
- Tích máy muốn giao, chọn **người bảo dưỡng** ngay trong danh sách (theo danh sách nhân viên, người nghỉ ngày đó có ghi chú), bấm *Thêm n máy vào bảng*. Không chọn người thì lấy **người phụ trách** ghi ở máy (nếu trùng tên trong danh sách nhân viên).
- Mỗi máy một dòng, hoặc tích **Gộp các máy đã chọn thành một dòng** (vd một người bảo dưỡng nhiều máy cùng chuyền).
- Dòng thêm vào có nhãn **Bảo dưỡng 保养**: nội dung "Bảo dưỡng định kỳ <tên máy> (<mã> · <chuyền>)" kèm bản tiếng Trung khi máy có tên tiếng Trung (không có thì tự dịch khi xuất), ghi chú hạn song ngữ ("Hạn 24/09/2026 — quá 73 ngày / 保养期限 24/09/2026，逾期73天"). Vẫn sửa người, nội dung, thời gian từng dòng được.
- Máy đã có trong bảng bị khoá (không thêm trùng). Xuất Excel như cũ: logo, song ngữ, ô ☐ hoàn thành.
- Ô ghi chú tiếng Trung trong bảng có nhãn rõ "Ghi chú (tiếng Trung)".

Nâng cấp: chỉ cần đăng lại app; Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.81.1: tự chọn việc đưa vào bảng phân công

- Nút **Chọn việc từ Công việc** (thay cho "Lấy việc đang giao" thêm hết một lần): mở danh sách công việc trong app có ô tích, bạn **tích những việc muốn giao** rồi bấm *Thêm n việc vào bảng*.
- Lọc: **Đến hạn ngày này** (hạn tới ngày làm hoặc không hạn) / **Tất cả việc đang mở** / **Chờ giao**; ô tìm theo số việc, tên, mã máy, người làm; *Chọn hết* / *Bỏ chọn*.
- Mỗi việc ghi tên Việt + Trung, máy, người làm, hạn, trạng thái. Việc đã có trong bảng bị khoá (không thêm trùng).
- Việc thêm vào bảng mang theo nội dung, bản tiếng Trung, người làm (theo danh sách nhân viên), hạn; vẫn sửa / bỏ từng dòng được, và vẫn gõ thêm việc ngoài app.

---

## Điểm mới của v2.81.0: bảng phân công công việc song ngữ, có logo

Mở ở **Công việc → Bảng phân công** (tài khoản Quản lý):
- Chọn **ngày làm** (nút nhanh: Hôm nay / Ngày mai / Chủ nhật này). Tiêu đề tự đặt hai thứ tiếng, vd "Bảo trì thiết bị — Phân công công việc Chủ nhật 29/11/2026" và "越南可悦设备维修部-周日工作安排（11月29日）" (tên bộ phận theo Lịch trực → Danh sách người); sửa được.
- Mỗi dòng một việc: **nội dung** (tiếng Việt; ô tiếng Trung tự dịch khi xuất, sửa được), **người làm** — bấm chọn trong **danh sách nhân viên** (tên Việt + tên Trung; người nghỉ phép / ốm / lễ ngày đó có ghi chú), **thời gian**, **ghi chú**.
- **Lấy việc đang giao**: thêm các việc đang giao trong app (hạn tới ngày đó hoặc không hạn) kèm người làm và bản tiếng Trung đã có.
- Bảng nháp lưu trên máy theo ngày, mở lại sửa tiếp.
- **Xuất Excel giao việc**: logo Credible, tiêu đề Trung + Việt, cột *STT 序号 · Nội dung công việc 工作内容 · Nhân viên 人员 · Thời gian 时间 · Hoàn thành 是否完成 (ô ☐ để tích) · Ghi chú 备注*, mỗi ô hai thứ tiếng; chỗ ký người lập / trưởng bộ phận. Chữ tiếng Việt chưa có tiếng Trung tự dịch trước khi xuất (cần mạng; mất mạng vẫn xuất bản tiếng Việt).
- Excel **việc đang giao** (nút cũ): tên người làm / làm cùng ghi kèm tên tiếng Trung.

Nâng cấp: chỉ cần đăng lại app; Code.gs không đổi chức năng (dùng lệnh dịch sẵn có).

---

## Điểm mới của v2.80.1: đề nghị bảo dưỡng chỉ tới kế hoạch dự kiến

- Đổi tên **Biên bản đề nghị bảo dưỡng** (bỏ chữ "nội bộ"), số `DNBD…` như cũ.
- Đề nghị chỉ gồm: thông tin đề nghị, thiết bị (tình trạng giờ chạy hiện tại), lý do, **nội dung công việc dự kiến** (chỉ liệt kê hạng mục + ghi chú, không có cột kết quả), vật tư (Kho / Mua), **kế hoạch dự kiến**, ký duyệt. Bỏ phần kết quả / kiểm tra / hoàn thành — việc đó làm ở biên bản nghiệm thu.
- Đề nghị đã lưu có nút **Lập biên bản nghiệm thu**: mở biên bản nghiệm thu điền sẵn máy, tên thiết bị, vật tư của đề nghị (nhà máy cấp) và dòng nhân công Bên B; nội dung ghi "Bảo dưỡng theo đề nghị số DNBD…". Biên bản nghiệm thu Đạt thì giờ bảo dưỡng máy nén khí về 0 như trước.
- Danh sách nghiệm thu: đề nghị ghi *Chờ thực hiện* hoặc *Đã nghiệm thu* (mở đề nghị thấy số biên bản nghiệm thu).
- Excel đề nghị: tiêu đề "BIÊN BẢN ĐỀ NGHỊ BẢO DƯỠNG · 设备保养申请单", mục VI *Kế hoạch dự kiến*, mục VII *Ký duyệt*.

Nâng cấp: chỉ cần đăng lại app (`app-v2.80.1.html` / `docs/index.html`); Code.gs không đổi chức năng (dán `Code.gs-v2.80.1.txt` để số phiên bản khớp, không bắt buộc).

---

## Điểm mới của v2.80.0: biên bản tự dịch sang tiếng Trung, đề nghị bảo dưỡng nội bộ, logo Credible

**Tự dịch tiếng Việt → tiếng Trung**
- Trong biên bản bảo dưỡng thuê ngoài và đề nghị bảo dưỡng nội bộ, chữ tiếng Việt bạn gõ (tên thiết bị, tên vật tư, ghi chú, nội dung công việc, lý do, chức vụ, ý kiến, hạng mục thêm riêng…) được máy chủ dịch sang tiếng Trung khi lưu (Google Dịch, như phần sửa chữa).
- Bản dịch hiện chữ nhỏ ngay dưới ô đã nhập và in kèm trong Excel (dòng tiếng Việt, xuống dòng tiếng Trung). Đơn vị thường gặp in song ngữ (cái 个, lít 升, máy 台, bộ 套…).
- Chữ đã viết sẵn hai thứ tiếng ("Lọc dầu · 机油滤芯"), chữ tiếng Trung, mã số thì giữ nguyên. Chữ không đổi thì dùng lại bản dịch cũ, không dịch lại.

**Biên bản đề nghị bảo dưỡng nội bộ** (tổ bảo trì tự làm) — mở ở **Nghiệm thu sửa chữa → Đề nghị bảo dưỡng nội bộ**, ở màn **Máy nén khí** (nút trên cùng, và nút *Đề nghị bảo dưỡng* trên thẻ máy sắp đến hạn / quá hạn):
- Bộ phận đề nghị, người đề nghị, chức vụ; thiết bị (chọn máy nén khí → ghi luôn giờ đồng hồ hiện tại, giờ từ lần bảo dưỡng, tình trạng).
- **Lý do**: đến hạn bảo dưỡng định kỳ (theo giờ chạy) / bất thường khi vận hành / khác + mô tả.
- **Nội dung công việc dự kiến** (mẫu: thay dầu BS46, thay lọc dầu, thay lọc khí, vệ sinh két làm mát, lưới lọc gió, tủ điện, van xả nước, dọn dầu thải) — làm xong tích *Đã làm*.
- **Vật tư cần chuẩn bị**: mỗi dòng chọn nguồn **Kho** (có sẵn) / **Mua** (đề nghị mua); mẫu mỗi máy 3 lọc dầu, 1 lọc khí, 80 lít dầu BS46.
- **Kế hoạch**: ngày dự kiến, dừng máy từ … đến …, người / tổ thực hiện, ảnh hưởng sản xuất / phương án dự phòng.
- **Kết quả** (ghi sau khi làm): kiểm tra sau bảo dưỡng, giờ đồng hồ lúc bảo dưỡng; chọn **Đã hoàn thành** rồi lưu → giờ bảo dưỡng của máy nén khí về 0 (như biên bản thuê ngoài).
- **Ký duyệt**: người đề nghị, trưởng bộ phận bảo trì, bộ phận sản xuất, phê duyệt (giám đốc nhà máy).
- **Lưu & xuất Excel trình ký**: số đề nghị `DNBD năm.tháng.ngày/số`, song ngữ, A4 dọc.

**Logo Credible** trên mọi biên bản: Excel biên bản bảo dưỡng thuê ngoài, Excel đề nghị bảo dưỡng nội bộ, tờ in biên bản kiểm tra trước / nghiệm thu sau sửa chữa.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.80.0.txt`) để tự dịch và lưu được đề nghị bảo dưỡng nội bộ.

---

## Điểm mới của v2.79.0: máy nén khí — bảo dưỡng xong lập biên bản, giờ bảo dưỡng về 0

- Mỗi thẻ máy ở màn **Máy nén khí** có nút **Bảo dưỡng xong · lập biên bản**: mở biên bản nghiệm thu bảo dưỡng thuê ngoài chọn sẵn máy đó (tên thiết bị, số máy, vật tư mẫu đã điền).
- Trong biên bản, mỗi máy nén khí đã chọn có ô **Giờ trên đồng hồ lúc bảo dưỡng** (điền sẵn số giờ ghi gần nhất, sửa được) và các **mốc phụ làm cùng lần này** (mốc khớp vật tư được tích sẵn: "Thay dầu" ↔ dầu BS46, "Thay lọc khí" ↔ lọc khí; lọc tách dầu không thay thì không tích).
- Lưu biên bản với kết luận **Đạt** (app hỏi lại) → **giờ bảo dưỡng của các máy đó về 0**, tính từ số giờ đồng hồ đã ghi; mốc phụ đã tích cũng về 0. Sổ giờ chạy ghi một lần *Bảo dưỡng xong* kèm số biên bản. Mỗi máy chỉ đặt lại một lần cho mỗi biên bản (lưu lại, xuất Excel lại không đặt lại thêm).
- Máy chủ kiểm số giờ của tất cả các máy trước (không nhỏ hơn lần ghi trước, không vượt lần ghi sau): sai một máy thì báo tên máy và **không ghi gì** — biên bản và giờ các máy giữ nguyên.
- Thẻ máy ghi **Bảo dưỡng gần nhất**: ngày, số giờ đồng hồ, số biên bản (bấm mở). Màn Máy nén khí có danh sách **Biên bản bảo dưỡng máy nén khí** gần đây.
- Vẫn ghi nhanh được không cần biên bản: *Ghi giờ chạy* → tích "Lần này là bảo dưỡng".

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.79.0.txt`). Máy chủ cũ thì nút trên thẻ máy vẫn là "Bảo dưỡng xong" kiểu cũ.

---

## Điểm mới của v2.78.0: biên bản nghiệm thu bảo dưỡng thuê ngoài (máy nén khí)

Biên bản do phía nhà máy lập khi đơn vị ngoài đến bảo dưỡng / sửa chữa tại nhà máy. Mở ở **Nghiệm thu sửa chữa → Biên bản bảo dưỡng thuê ngoài** (hoặc nút cùng tên ở màn **Máy nén khí**).

- **Hai bên**: Bên A — Công ty TNHH Credible Việt Nam (bên sử dụng, nghiệm thu); Bên B — đơn vị bảo dưỡng (gõ tên công ty, app nhớ tên đã dùng). Ghi người đại diện, chức vụ.
- **Thiết bị**: bấm chọn các máy nén khí (chọn 2 máy thì tên thiết bị tự ghi "Hệ thống 02 máy nén khí …"), hoặc gõ tay tên và số lượng máy.
- **Vật tư & hạng mục công việc**: mỗi dòng có tên, mã / quy cách, đơn vị, số lượng và **bên cung cấp (Bên A / Bên B)**. Mẫu có sẵn *Máy nén khí trục vít*: mỗi máy **3 lọc dầu, 1 lọc khí, 80 lít dầu BS46** (Bên A cấp) và nhân công bảo dưỡng (Bên B); số lượng tự nhân theo số máy (sửa tay thì giữ số đã sửa).
- **Hạng mục vệ sinh (Bên B thực hiện)**: nhân viên tích từng mục *Đã làm / Chưa làm* (có nút tích tất cả, thêm mục riêng, ghi chú).
- **Kiểm tra sau bảo dưỡng**: áp suất, nhiệt độ, rò rỉ, mức dầu, chạy thử, đặt lại bộ đếm giờ — ghi số đo, Đạt / Không đạt. Kết luận và ý kiến.
- **Lưu & xuất Excel để ký**: file song ngữ đúng dạng biên bản (quốc hiệu, hai bên, bảng vật tư có cột *Bên cung cấp*, bảng vệ sinh ☑ / ☐, kiểm tra, kết luận, chỗ ký Bên A — người nghiệm thu, trưởng bộ phận — và Bên B), khổ A4 dọc.
- **Lưu làm mẫu** (Quản lý): lưu bảng vật tư (tính cho MỘT máy), hạng mục vệ sinh, kiểm tra — lần sau chọn mẫu là có sẵn. Mã lọc dầu / lọc khí của nhà máy: điền một lần ở cột *Mã / quy cách* rồi bấm Lưu làm mẫu.
- Danh sách nghiệm thu ghi nhãn *BD thuê ngoài*, bấm mở lại để sửa / xuất lại.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.78.0.txt`). Trang `NghiemThu` tự thêm cột `Loai`; mẫu lưu trong Script Properties (`NT_MAU`). Máy chủ cũ thì nút biên bản bảo dưỡng thuê ngoài không hiện.

---

## Điểm mới của v2.77.0: Nghỉ lễ, điểm danh đối chiếu Tăng ca, Nhận định chuyền gọn lại

**Điểm danh**
- Thêm trạng thái **Nghỉ lễ (L)** cho từng người (ngày thường). Người nghỉ lễ ra khỏi lịch trực ngày đó như các loại nghỉ khác.
- Nút **Cả bộ phận nghỉ lễ**: đặt nghỉ lễ cho cả danh sách trong một lần. Người có lịch trực hoặc có ghi tăng ca ngày đó vẫn giữ *Đi làm*. Nút **Bỏ nghỉ lễ ngày này** để hoàn lại.
- Tổng hợp tháng và Excel chấm công có cột **Nghỉ lễ**, ô ghi **L**, chú thích "L = nghỉ lễ". Nghỉ lễ không cộng vào cột *Công*.
- **Cảnh báo không khớp với Tăng ca** (chỉ Quản lý thấy, chỉ với người đã nối tài khoản app):
  - Điểm danh ghi nghỉ (phép / không phép / ốm / lễ, hoặc Nghỉ Chủ nhật) mà phần Tăng ca có ghi ngày đó.
  - Chủ nhật ghi đi làm mà phần Tăng ca chưa ghi.
  - Báo ở đầu ngày, ở dòng người đó (ghi rõ giờ tăng ca), và danh sách **Không khớp với Tăng ca trong tháng** dưới bảng tổng hợp (bấm để tới ngày đó).
- Phần **Tăng ca**: lượt tăng ca của người mà điểm danh ghi nghỉ hiện "Điểm danh: Nghỉ …"; lưu tăng ca cho ngày người đó đang nghỉ thì app nhắc kiểm tra lại.

**Nhận định chuyền**
- Vấn đề đã giải quyết **không còn hiện ở danh sách chính**, không tính vào điểm, chuyển xuống mục **Đã xử lý / đã ổn** của từng chuyền:
  - **Tự ổn**: sự cố / lỗi lặp không tái diễn 14 ngày và việc sửa đã đóng; linh kiện không phải thay thêm 14 ngày; **lần đo tủ gần nhất** đã về trong ngưỡng (trước đây lấy số cao nhất cả kỳ nên đo lại bình thường vẫn báo). Số ngày đổi được trong Ngưỡng.
  - **Bấm "Đã xử lý"** ở từng nhận định, ghi thêm đã làm gì (không bắt buộc). Lưu ở máy chủ, mọi tài khoản Quản lý thấy như nhau; bỏ đánh dấu được.
  - Nếu sau đó có **số liệu mới cùng vấn đề** (sự cố mới, đo tủ vẫn vượt ngưỡng…), nhận định hiện lại và ghi "Lặp lại sau khi đã xử lý".
- Danh sách chuyền chỉ bày chuyền **cần xử lý / cần theo dõi**; chuyền ổn định gập lại một dòng "Ổn định (n chuyền)".
- Excel nhận định có cột **Trạng thái** (đang mở / đã xử lý / đã ổn / lặp lại).

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.77.0.txt`) để lưu được Nghỉ lễ và nút "Đã xử lý" (trang `NhanDinhXong` tự tạo). Phần tự ổn và cảnh báo tăng ca chạy được ngay cả với máy chủ cũ.

---

## Điểm mới của v2.76.0: ảnh sản phẩm tải nhanh, app nhẹ hơn

Thêm nhiều sản phẩm có ảnh làm app nặng vì ba chỗ: danh sách sản phẩm tải ảnh gốc (1600px, ~350 KB) của mọi sản phẩm cùng lúc dù chỉ hiện ô nhỏ; mỗi ảnh là một lần gọi máy chủ riêng; và mỗi khi tải xong một ảnh, app ghi lại toàn bộ ảnh đệm (hàng chục MB) vào máy, lúc mở app lại nạp hết số đó.

- **Ảnh nhỏ**: lưu ảnh sản phẩm (thêm tay hoặc **Nhập ảnh** hàng loạt) thì app lưu kèm một ảnh nhỏ (~360px, ~25 KB). Danh sách sản phẩm, ô chọn sản phẩm cho chuyền, thẻ *Đang sản xuất* dùng ảnh nhỏ. Bấm vào ảnh mới tải ảnh gốc để xem rõ.
- **Tải gộp**: nhiều ảnh lấy trong một lần gọi máy chủ (tối đa 12 ảnh / ~4 MB một lần), thay vì mỗi ảnh một lần.
- **Chỉ tải ảnh sắp hiện** trên màn hình; ảnh ở phần đang ẩn hoặc cuộn xa chưa tải.
- **Lưu đệm từng ảnh** trong kho ảnh riêng trên máy (tối đa ~120 MB, đầy thì bỏ ảnh lâu chưa xem). Mở app không còn nạp hết ảnh; xem lại ảnh đã xem không cần mạng. Kho đệm kiểu cũ tự chuyển sang lần đầu mở bản mới.
- **Ảnh đã lưu từ bản cũ** chưa có ảnh nhỏ: mục **Sản phẩm** hiện nút **Tạo ảnh nhỏ** (cho người có quyền sửa sản phẩm). Bấm một lần, app tải ảnh gốc, thu nhỏ rồi lưu lên (cần mạng, khoảng 1–2 phút cho vài chục sản phẩm). Không cần nhập lại ảnh.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.76.0.txt`) để lưu ảnh nhỏ và tải gộp. Máy chủ cũ thì app vẫn chạy như trước (từng ảnh một), chỉ không có ảnh nhỏ.

---

## Điểm mới của v2.75.2: chấm công ghi TC cho ngày Chủ nhật tăng ca

- Ngày Chủ nhật, ai có ghi tăng ca ở phần **Tăng ca** (theo tài khoản đã nối trong danh sách điểm danh) thì bảng điểm danh tự hiện **TC — tăng ca Chủ nhật**, kèm giờ tăng ca đã ghi. Không cần bấm gì thêm.
- Người không có tài khoản app (không tự ghi tăng ca được) thì Quản lý bấm **Tăng ca CN (TC)**.
- Nút ngày Chủ nhật nay là: *Nghỉ Chủ nhật* / *Tăng ca CN (TC)*.
- Excel chấm công tháng ghi **TC** ở ô Chủ nhật đó (chữ xanh), cột tổng **TC Chủ nhật** đếm số Chủ nhật tăng ca; cột *Công* chỉ đếm ngày thường. Chú thích có thêm "TC = tăng ca Chủ nhật".

Nâng cấp: **nên dán Code.gs mới** (`Code.gs-v2.75.2.txt`) để lưu được TC bấm tay cho người không có tài khoản. TC tự động theo phần Tăng ca dùng được ngay cả với máy chủ cũ.

---

## Điểm mới của v2.75.1: điểm danh hằng ngày trong Lịch trực (theo tên người), Excel chấm công tháng

Lịch trực có thêm tab **Điểm danh**:
- Mặc định **ngày thường mọi người đi làm, Chủ nhật nghỉ**. Quản lý chỉ cần bấm người khác mặc định: **Đi muộn**, **Nghỉ phép (P)**, **Nghỉ không phép (KP)**, **Nghỉ ốm (Ô)**; Chủ nhật bấm **Đi làm** / **Đi muộn** cho người đi làm. Bấm là lưu (mất mạng thì chờ gửi).
- **Người nghỉ tự ra khỏi lịch trực ngày đó** (lịch tháng, chi tiết tuần, tổng số ca, đối chiếu tăng ca). Màn điểm danh báo ngày nào mất người trực, có nút *Xếp lại người trực*; khi xếp lại, người nghỉ được ghi chú rõ.
- Bảng tổng hợp tháng ngay dưới: công, đi muộn, phép, không phép, ốm, Chủ nhật đi làm của từng người.
- **Xuất Excel chấm công tháng** của bộ phận: mỗi người một dòng, mỗi ngày một cột (X đi làm, M đi muộn, P, KP, Ô, CN), Chủ nhật tô màu, cột tổng cuối, chú thích ký hiệu, ô ký Người lập / Trưởng bộ phận.
- **Ghi theo tên người, không theo tài khoản** (tài khoản có thể đặt theo vai trò như "Quản lý", "Kỹ thuật"). Bấm *Danh sách người* để lập danh sách: gõ nhanh nhiều tên một lần (cách nhau dấu phẩy), thêm tên tiếng Trung, mã số thẻ, chức vụ, sắp thứ tự. Người có tài khoản dùng app thì chọn tài khoản (app tự gợi ý theo tên) — người đó nghỉ thì tự ra khỏi lịch trực. Tên bộ phận in trên bảng chấm công cũng đặt ở đây.
- **Nhân viên xem được, không sửa được** (máy chủ chỉ cho tài khoản giao việc ghi).

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Danh sách người lưu trong Cài đặt. Trang `DiemDanh` tự tạo khi điểm danh lần đầu (mỗi ngày một dòng, chỉ ghi người khác mặc định). Máy chủ cũ thì tab Điểm danh không hiện.

---

## Điểm mới của v2.74.0: chuyền đang sản xuất sản phẩm nào, ảnh sản phẩm, nút Note, Excel khi thêm máy / linh kiện

**Chuyền đang sản xuất sản phẩm nào** (tài khoản có quyền *Xem sản phẩm*)
- Màn chuyền có thẻ **Đang sản xuất**: bấm *Chọn sản phẩm* (sản phẩm của chuyền đó lên đầu, tìm được theo mã / thông số). Thẻ hiện ảnh sản phẩm, mã, nhóm, chọn từ lúc nào, ai chọn.
- Thông số (keo, hàn biên, định hình, lõi bông…) nằm sau nút **Hướng dẫn · Note** — bấm mới hiện, đỡ chiếm chỗ. Màn sản phẩm cũng vậy.
- Bảng module các chuyền có cột *Đang sản xuất*; ô chuyền trên điện thoại ghi mã đang chạy; danh sách sản phẩm ghi *Đang chạy VKY…*.
- Chuyền chỉ lưu ID sản phẩm: tài khoản không có quyền xem sản phẩm không đọc ra được mã.

**Ảnh sản phẩm hàng loạt**
- Màn Sản phẩm → **Nhập ảnh**: chọn nhiều ảnh hoặc một file **.zip**; tên ảnh là mã sản phẩm (ảnh thứ hai `…_2.jpg`). Xem trước ảnh khớp / không khớp; *Thay ảnh cũ* hoặc *Thêm vào*. Mã chạy nhiều chuyền thì bản ghi nào cũng nhận ảnh (tải lên một lần).
- Nhập file sản phẩm có ô **Bỏ các sản phẩm cũ không có trong file** (vd tài liệu mới đổi tên mã).

**Excel ở mọi chỗ thêm máy / thêm linh kiện**
- Ô module của chuyền: *Xuất Excel* (chưa có máy thì ra bảng mẫu điền sẵn loại, chuyền; quạt gió / máy chỉnh lệch có sheet chi tiết từng cái) và *Nhập Excel*.
- Màn chuyền: *Xuất Excel máy của chuyền*, *Nhập máy từ Excel* (ô Chuyền trống nhận chuyền đang mở).
- Form thêm máy: *Tải bảng mẫu Excel* / *Nhập Excel* để thêm nhiều máy một lần.
- Sửa linh kiện của máy, linh kiện của chuyền, màn nhập linh kiện: *Xuất Excel* (đúng bảng mẫu, đã điền linh kiện hiện có, chỉ máy / chuyền đó) và *Nhập Excel*.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Trang `Chuyen` tự thêm hai cột `SpDang`, `SpTu`. Máy chủ cũ thì thẻ Đang sản xuất báo cần cập nhật, các phần khác vẫn dùng được.

---

## Điểm mới của v2.73.0: chuyền sản xuất theo module

Chuyền nào cũng có đủ các **module** theo cùng một thứ tự: **Máy đóng gói · Tủ điện · Quạt gió · Máy in phun · Máy chỉnh lệch (纠偏器) · Máy hút bụi · Máy keo** và **Linh kiện**. Ô nào chuyền chưa có vẫn hiện (viền nét đứt, "Chưa có") để biết ngay chuyền thiếu gì.
- **Màn một chuyền:** lưới các ô module, mỗi ô ghi số máy (quạt, máy chỉnh lệch: số cái) và tình trạng (quá hạn bảo dưỡng, còn cái chưa có mã, tủ đã đo hôm nay…). Bấm ô để mở danh sách máy của module đó, kèm nút **Thêm**, **In QR** và **Đánh mã**. Ô Linh kiện mở phần linh kiện của chuyền.
- **Quạt gió và máy chỉnh lệch:** mỗi chuyền nhiều cái, **mỗi cái một mã riêng** (M + mã loại + số thứ tự) để in QR kiểm soát. Thêm từ ô module là vào đúng chuyền, tên gợi ý "Chỉnh lệch số n". Cái nào chưa có mã thì ô báo cam và có nút *Đánh mã*. Nút *In QR cả chuyền* in tem cho chuyền và mọi máy / cái có mã của chuyền.
- **Tủ điện:** gồm tủ nhánh của chuyền đang đo ở *Đo tủ điện* (công tơ nhánh có mã chuyền trong tên) và máy loại tủ điện.
- **Máy dán thùng, máy dò kim loại** đổi theo mã sản phẩm nên không cố định vào ô: hiện riêng ở mục *Theo sản phẩm* của chuyền đang đặt máy.
- **Bảng module các chuyền:** mỗi chuyền một dòng, mỗi module một cột. Trên máy tính hiện ngay ở danh sách thiết bị; trên điện thoại bấm *Bảng module các chuyền*. Bấm số trong ô để mở đúng module của chuyền đó.
- **Excel máy theo chuyền** (và file *Xuất toàn bộ thiết bị*): sheet **Bang module** như bảng trên; sheet **Theo chuyen** ghi chuyền → từng module (module chưa có vẫn ghi "chưa có") → từng máy / từng quạt, máy chỉnh lệch với mã riêng.

Nâng cấp: **nên dán Code.gs mới** (`Code.gs-v2.75.2.txt`): loại đã đặt mã loại thì cái đầu tiên thêm vào chuyền cũng tự có mã riêng; tên gợi ý "Chỉnh lệch số n". Máy chủ cũ vẫn dùng được, chỉ cần bấm *Đánh mã* sau khi thêm.

---

## Điểm mới của v2.72.0: kho lọc theo mục, máy móc theo chuyền xếp chuẩn

**Kho linh kiện — lọc theo mục**
- Tab *Kiểm tra kho*: bấm *Dưới tối thiểu*, *Hết hàng* (hay các bộ lọc khác) thì có thêm hàng chip **Tất cả mục** và từng mục kèm số mã (Vòng bi, Trục, Xi lanh, Linh kiện máy in…). Bấm một mục để chỉ xem mục đó mà vẫn giữ bộ lọc. Khi xem tất cả mục, danh sách chia tiêu đề theo mục.
- Màn **Nhắc hàng** (*n linh kiện cần mua*): thêm chip mục; chọn một mục thì cả bốn nhóm (vừa hết, đang hết, thiếu hàng, gần hết) và các ô đếm chỉ còn hàng của mục đó. Mỗi dòng ghi tên mục. *Xuất danh sách cần mua* xuất đúng mục đang chọn, file có thêm cột **Mục**.

**Máy móc theo chuyền sản xuất**
- Chuyền xếp theo số tự nhiên của mã (VKY2 trước VKY10) ở lưới chuyền, hộp chọn chuyền và file Excel; chuyền thêm sau không còn bị dồn xuống cuối.
- Trong màn một chuyền, máy xếp cố định theo loại máy → tên → mã như sổ thiết bị, không còn đổi chỗ theo hạn bảo dưỡng mỗi ngày.
- **Xuất Excel máy theo chuyền** (nút mới ở *Chuyền sản xuất* và ở màn *Xuất / nhập*): mỗi chuyền một khối — dòng tiêu đề chuyền (mã, tên Việt / Trung, mã tài sản, vị trí, số máy) rồi các máy của chuyền, kể cả máy hút bụi, quạt gió… gắn vào chuyền, xếp theo loại máy, đánh số lại từ 1; cuối cùng là máy sản xuất chưa gắn chuyền. Khổ ngang để in.
- *Xuất toàn bộ thiết bị (1 file)*: sheet *Thiet bi* nay gom máy thuộc chuyền theo từng chuyền (trước đây xếp theo loại nên máy của một chuyền nằm rải rác), có thêm sheet **Theo chuyen** như trên.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.71.3: tờ đơn Chủ nhật giữ nguyên mẫu

Tờ đơn tăng ca Chủ nhật in riêng nhưng **giữ nguyên tiêu đề mẫu đơn công ty** *ĐƠN XIN TỰ NGUYỆN TĂNG CA · 自愿加班申请表* như tờ ngày thường. Chỉ dòng tổng cuối bảng ghi *Tổng số tiếng tăng ca Chủ nhật · 周日加班总小时数* để biết là tờ Chủ nhật. Ô ngày vẫn ghi các ngày Chủ nhật có trên tờ.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.71.2: tăng ca ngày Chủ nhật tách riêng

Tăng ca Chủ nhật tính lương khác ngày thường, nên nay tách riêng ở mọi chỗ. Chủ nhật tính theo **ngày**: chọn ca Hành chính vào Chủ nhật vẫn là tăng ca Chủ nhật.
- **Đơn xin tăng ca:** các lượt Chủ nhật in sang tờ riêng (từ v2.71.3 giữ nguyên tiêu đề mẫu đơn), ô ngày ghi đúng các ngày Chủ nhật (vd *06/09, 13/09/2026*), dòng cuối *Tổng số tiếng tăng ca Chủ nhật*. Tờ ngày thường chỉ còn ngày thường. In cả nhà máy thì các tờ ngày thường đi trước, các tờ Chủ nhật xếp cuối để nộp riêng.
- Màn in ghi *trong đó Chủ nhật … giờ, in riêng … tờ*; màn đăng ký ghi *Trong đó Chủ nhật: … giờ*.
- **Tổng hợp tháng:** thêm hai cột *Ngày thường* và *Ngày Chủ nhật* (cộng lại bằng cột Tổng); trên điện thoại mỗi người có thêm dòng tách hai loại.
- **Excel** (tuần / khoảng ngày / tháng): sheet chi tiết tô màu dòng Chủ nhật và có thêm dòng tổng *Ngày thường* / *Ngày Chủ nhật*; có lượt Chủ nhật thì thêm sheet **Chu nhat** chỉ gồm các lượt Chủ nhật. Sheet tổng hợp tháng có hai cột mới như trên màn hình.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.71.1: lập phiếu đặt mua — chọn hàng theo mục

Ở màn *Lập phiếu đề nghị mua hàng → Hàng có mã*, danh sách **Cần mua** và **Hết hàng** giờ chia theo mục giống tổng quan kho (Vòng bi, Trục, Dây đai răng, Xi lanh, Rơ le…):
- Hàng chip trên cùng: *Tất cả mục* và từng mục kèm số mã. Bấm một mục để chỉ xem mục đó.
- Mỗi mục là một khối bấm mở / đóng, ghi số mã và số mã hết hàng. Danh sách ít (≤ 30 mã) thì mở sẵn, nhiều thì đóng cho gọn.
- Nút **Thêm cả mục (n)** đưa mọi mã chưa có trong phiếu của mục đó vào phiếu một lần, số lượng gợi ý theo tồn an toàn.
- Không còn giới hạn 80 dòng.
- Bộ lọc *Tất cả* (gõ chữ để tìm) vẫn là một danh sách theo độ khớp.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.71.0: mục Sản phẩm (bảo mật)

Mục mới **Sản phẩm** (nhóm *Tra cứu · công cụ*) cho biết mã hiệu sản phẩm và các thông số cần biết theo từng chuyền: keo, ép hoa, rãnh dẫn, khuôn hàn biên, khuôn định hình, lõi bông, cắt chữ O, chun… Mỗi thông số ghi song ngữ (tiếng Việt chữ lớn, tiếng Trung chữ nhỏ). Có thể đính kèm ảnh bản vẽ.

**Bảo mật:**
- Dữ liệu sản phẩm **chỉ nằm trong Google Sheet** (trang `SanPham`), không có trong mã nguồn hay bản xem thử. Bản xem thử chỉ có sản phẩm giả `TEST-…`.
- Máy chủ chỉ gửi danh sách sản phẩm cho tài khoản có quyền **Xem sản phẩm** (mặc định Quản lý, Quản trị). Tài khoản kỹ thuật không nhận được gì, kể cả khi mở app bằng cách khác.
- Thêm / sửa / nhập file cần thêm quyền **Sửa sản phẩm**. Hai quyền này mở / khoá riêng được cho từng người ở màn *Phân quyền*.
- Ảnh bản vẽ để riêng tư trên Drive như ảnh khác của app.

**Cách dùng:**
- Danh sách chia theo chuyền, tìm theo mã hoặc thông số. Bấm vào một sản phẩm để xem bảng thông số và ảnh.
- Trang từng chuyền có thêm mục *Sản phẩm của chuyền*.
- **Một mã chạy nhiều chuyền mà thông số khác nhau** (ví dụ khuôn hàn biên "1-…" trên chuyền này, "2-…" trên chuyền kia) thì mỗi chuyền một bản ghi: cặp *mã + chuyền* là duy nhất. Chuyền ghi "VKY06/08" tự tách thành VKY06, VKY08.
- **Nhập từ file / Xuất Excel**: mỗi dòng một hạng mục thông số, gồm các cột *Mã sản phẩm, Chuyền, Nhóm, Ngày SX đầu, Thông số, Tiếng Trung, Tiếng Việt, Ghi chú*. Dòng tiếp theo cùng mã để trống chuyền thì thuộc bản ghi đang đọc. Mã + chuyền đã có thì thay bảng thông số (ảnh giữ nguyên). File xuất ra từ app nhập lại được.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Trang `SanPham` tự tạo khi lưu sản phẩm đầu tiên.

---

## Điểm mới của v2.70.0: kho chia mục chi tiết hơn; tên song ngữ Việt – Trung

**Phân loại chi tiết hơn.** Các mục quá rộng được tách ra (mã mục cũ giữ nguyên, mục đã chọn tay không đổi):

| Nhóm | Mục |
|---|---|
| **Linh kiện cơ khí** | Vòng bi, gối đỡ · **Trục** · **Bạc, ống lót** · **Thanh trượt, ray dẫn, vít me** · **Con lăn, bánh xe, puly** · **Dây đai răng (đồng bộ)** · **Dây curoa thang, dây tròn** · **Băng tải (phẳng, lưới, xốp…)** · Truyền động (giảm tốc, bánh răng, xích, khớp nối) · Dao cắt, lưỡi gạt · Bu lông, chốt, then, vòng chặn · Lò xo, gioăng, phớt · **Vòi phun, đầu hút** · **Tấm, khối, mặt bích, khuôn, giá đỡ** · Dụng cụ, đồ đo, mũi khoan · Cơ khí khác |
| **Linh kiện điện khí** | **Xi lanh** · **Van khí, van điện từ** · **Ống khí, đầu nối khí, khớp xoay** · Rơ le · Khởi động từ, aptomat, cầu chì · Driver, biến tần · Động cơ - servo, bơm, **quạt** · Cảm biến, encoder, **đồng hồ áp** · **Công tắc, nút nhấn, đèn báo** · Bo mạch, PLC, module · **Bộ nguồn, biến áp, pin, tụ** · Gia nhiệt, điều khiển nhiệt · Dây cáp, giắc, **ổ cắm**, đầu cốt · Điện khí khác |
| **Vật tư khác** | Băng keo, dầu mỡ, hoá chất, lọc, mực · **Vật tư hàn, cắt, mài** · **Bảo hộ lao động** · **Vật liệu thanh, tấm, dây** · **Vật tư nước** · Chưa phân loại |

Một số quy tắc mới:
- Tên tiếng Trung kết thúc bằng 轴 (涨紧轮轴, 皮带轮轴…) là trục.
- Puly đai răng (同步带轮) vào con lăn / puly.
- Bi trượt (直线轴承) vào thanh trượt.
- Module súng keo UM25 / EP11 / Harmony, phần hút ngược (反抽), súng keo (胶枪) vào linh kiện máy keo.
- Khi so từ khoá tiếng Việt đã bỏ dấu, app tránh các từ dễ trùng: "văn" ≠ van, "đen" ≠ đèn, "tủ điện" ≠ tụ điện, "mức" ≠ mực, "cặp nhiệt" ≠ cáp.

**Tên song ngữ Việt – Trung.**
- Mỗi mã có thêm hai cột `TenVi` / `TenZh` trong trang `KhoLK`. Hai cột này lưu riêng, nên **nhập file ERP mới không ghi đè phần dịch**.
- App hiện tên tiếng Việt chữ lớn, tiếng Trung chữ nhỏ ở mọi chỗ có linh kiện kho: danh sách kho, nhắc hàng, gợi ý, phiếu đặt mua (cả Excel), Excel kho theo mục (tên Việt và tên Trung tách hai cột).
- Ô tìm kiếm và phần tự xếp mục dùng được cả tên đã dịch.
- Tab *Nhập dữ liệu → Tên song ngữ Việt – Trung*:
  - **Xuất mã cần dịch**: file gồm các mã còn thiếu tiếng Việt hoặc tiếng Trung, ô thiếu tô vàng. Có thêm nút *Xuất tất cả tên*.
  - **Nhập tên song ngữ từ file**: đọc cột Mã + Tên tiếng Việt + Tên tiếng Trung. Ô trống thì giữ nguyên; tên giống hệt tên tách từ ERP thì không lưu đè.
- Trong phiếu từng linh kiện: sửa tên Việt / Trung rồi bấm Lưu.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Trang `KhoLK` tự thêm hai cột `TenVi`, `TenZh`; có thêm lệnh `setKhoTen`.

---

## Điểm mới của v2.69.2: xuất toàn bộ thiết bị vào một file

Màn *Thiết bị → Xuất / nhập theo loại* có thêm nút **Xuất toàn bộ thiết bị (1 file)**. Nút này cho một bảng dữ liệu gọn, dùng để tra cứu hoặc đưa sang phần mềm khác, ví dụ làm danh mục tài liệu ISO:
- Sheet `Thiet bi`: dòng 1 là tên cột (Việt + Trung), mỗi dòng sau là một thiết bị đang dùng, không logo, không tiêu đề.
  - Cột: STT, mã máy, mã thiết bị nhà máy, tên Việt / Trung, khối, loại, chuyền, vị trí, người phụ trách, ngày đưa vào sử dụng, chu kỳ / lần gần nhất / hạn bảo dưỡng, số đơn vị, thông số.
- Sheet `Don vi` (khi có bản ghi gộp): từng quạt / máy keo… với mã đơn vị, tên và thông số.

Nút xuất *mỗi loại một file* (để sửa rồi nhập lại) vẫn giữ như cũ.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.69.1: phiếu đặt mua mở nhanh hơn

Màn **Lập phiếu đặt mua** và tab **Phiếu mua hàng** mở chậm khi kho nhiều mã và đã lập nhiều phiếu. Nguyên nhân là ở mỗi dòng hàng (gợi ý cần mua, dòng đang soạn), app kiểm tra "mặt hàng này đã đặt ở phiếu nào chưa" bằng cách **quét và sắp xếp lại toàn bộ phiếu cũ**. Ngoài ra, tab Phiếu mua hàng vẽ **tất cả** dòng chờ về cùng một lúc.

- App lập **chỉ mục phiếu một lần** (mặt hàng → phiếu gần nhất đã đặt), dùng lại cho mọi dòng. Chỉ mục chỉ dựng lại khi danh sách phiếu đổi: lưu / sửa / xoá phiếu, tải lại dữ liệu, nhập ERP thấy hàng về.
- *Theo dõi hàng về* vẽ 40 dòng trước, bấm **Xem thêm** để hiện tiếp.
- Phần tự xếp mục kho dùng lại tên đã chuẩn hoá của ô tìm kiếm và gộp từ khoá thành biểu thức dựng sẵn, nhanh khoảng 3 lần. Kết quả xếp mục không đổi.
- Chỉ mục tìm kiếm và phân loại kho được **dựng sẵn lúc app rảnh**, ngay sau khi có dữ liệu kho. Nhờ vậy lần đầu mở màn kho hay màn lập phiếu cũng không phải chờ.

Đo trên bản xem thử với 15.000 mã kho, 200 phiếu và CPU chậm như điện thoại (×4):
- Lập phiếu lần đầu: 0,67 s → 0,05 s.
- Tab Phiếu mua hàng: 0,36 s → 0,01 s.
- Tab Kiểm tra kho lần đầu: 0,4 s → 0,04 s.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.69.0: nhận đủ linh kiện máy in; nhập danh sách mã vào mục

**Máy in nhận số hãng ở bất kỳ đâu trong quy cách.** Bảng linh kiện máy in thực tế ghi quy cách nhiều kiểu, ví dụ `P/N:2100020853`, `S/N:… ;P/N :2100026338`, hai mã nối `2100034613/2100…`. Chỉ cần trong quy cách có một dãy **10 số bắt đầu 2100** là vào mục *Linh kiện máy in*. Tên có 喷墨 · 打印机 · 墨管 · HPM · MFPG · "in phun" · "máy mực" cũng được nhận.

**Nhập danh sách mã vào mục.** Có những linh kiện máy in không mang số hãng trong quy cách (máy tính, van, bo mạch hình ảnh…). Với các mã này, dưới tổng quan kho bấm **Nhập danh sách mã vào mục** rồi chọn file Excel / CSV, ví dụ bảng tổng hợp linh kiện máy in:
- App đọc cột *Mã linh kiện* (hoặc *Mã ERP* / 品号 / 料号…). Không có tiêu đề thì app quét mọi ô. Một ô ghi nhiều mã (`mã1/mã2`) vẫn đọc được.
- App báo bao nhiêu mã có trong kho và bao nhiêu mã không có (bỏ qua). Tên file có "máy in" thì chọn sẵn mục máy in, có "keo" thì chọn sẵn máy keo.
- Bấm **Đưa vào mục**: cả loạt mã được lưu như chọn tay (cột `Loai`), nhập file ERP sau không mất.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`), có thêm lệnh lưu mục cho cả loạt mã. Nếu máy chủ còn bản cũ, nút nhập danh sách sẽ ẩn.

---

## Điểm mới của v2.68.1: mục riêng cho linh kiện máy in, máy keo

Thêm nhóm **Linh kiện theo máy**, đứng đầu tổng quan kho, gồm hai mục. Hai mục này được xét **trước** mọi mục khác, nên cáp, bo mạch, gia nhiệt… của máy in / máy keo không bị xếp lẫn vào dây cáp, gia nhiệt chung.

| Mục | Nhận theo quy cách | Hoặc theo tên |
|---|---|---|
| **Linh kiện máy in** | dãy 10 số bắt đầu `2100` (vd `2100028101`) | 喷印 · 喷码 · 打印头 · 墨机 · "máy in" |
| **Linh kiện máy keo** | toàn số, bắt đầu `41` (vd `41xxx`) | 胶机 · 热熔胶 · 喷胶 · "máy keo" |

Quy cách có chữ, như van `411A-D0A…`, không tính là máy keo. Mã nào xếp sai vẫn chọn lại tay được.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản; bản v2.68.0 trở lên đã lưu được mục chọn tay.

---

## Điểm mới của v2.68.0: kho ngũ kim chia theo mục; giữ nguyên mã hết hàng

**Phân loại.** Tab *Kiểm tra kho* mở ra là tổng quan theo mục. Mỗi mục ghi số mã, số mã hết hàng và số mã dưới tồn an toàn:

| Nhóm | Mục |
|---|---|
| **Linh kiện cơ khí** | Vòng bi, gối đỡ · Trục, con lăn, thanh trượt · Dao cắt · Dây curoa, băng tải · Hộp giảm tốc, bánh răng, xích · Bu lông, chốt, then · Lò xo, gioăng, phớt · Dụng cụ, mũi khoan, taro · Cơ khí khác |
| **Linh kiện điện khí** | Xi lanh, van khí, đầu nối khí · Rơ le, tiếp điểm · Khởi động từ, aptomat, cầu chì · Driver, biến tần · Động cơ - servo, bơm · Cảm biến, công tắc · Bo mạch, module, màn hình · Gia nhiệt · Dây, cáp, giắc · Điện khí khác |
| **Vật tư khác** | Vật tư tiêu hao (băng keo, dầu, lọc, mực, găng tay…) · Chưa phân loại |

- Bấm một mục để xem riêng mục đó. Bấm **Xem cả nhóm** để xem cả nhóm cơ khí / điện khí, chia tiêu đề theo từng mục. Chip **Theo mục** quay về tổng quan, **Tất cả** xem toàn bộ danh sách. Ô tìm và các chip lọc cũ vẫn dùng như trước.
- App **tự xếp theo tên hàng**. Tên ERP có cả tiếng Trung lẫn tiếng Việt, ví dụ 轴承 / vòng bi → Vòng bi, 接触器 → Khởi động từ, 气缸 → Xi lanh. Mã không nhận ra từ tên thì theo nhóm mã ERP (品号): nhóm nào phần lớn là điện khí thì mã đó vào *Điện khí khác*.
- **Xếp sai thì chọn lại:** bấm vào mã, chọn ở ô *Mục phân loại*, rồi bấm Lưu. Mục chọn tay lưu ở cột `Loai` của trang `KhoLK`, nhập file ERP lần sau không mất.
- **Xuất Excel kho theo mục** để kiểm kê từng nhóm: mục, mã, tên, quy cách, tồn, tồn an toàn, ô kệ, tình trạng.

**Không xoá dữ liệu cũ.**
- Mã không còn trong file ERP (hết hàng) vẫn giữ nguyên mã, tên, quy cách, đơn vị, nhóm, mục phân loại và lịch sử tồn; chỉ có tồn về 0.
- Mới: giữ cả **ô kệ cũ** với số lượng 0, để biết hàng nằm ở đâu khi về lại.
- Mỗi lần nhập, mã mới được thêm đủ thông số.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Trang `KhoLK` tự thêm cột `Loai`. Nếu máy chủ còn bản cũ, app vẫn tự xếp mục, chỉ chưa lưu được mục chọn tay.

---

## Điểm mới của v2.67.1: gợi ý mã ERP kèm quy cách (bảng Linh kiện chờ tạo mã)

Phần **Gần giống trong kho** dưới ô *Mã ERP* giờ hiện đủ **mã · tên · quy cách · tồn** của từng gợi ý, để so ngay có phải đúng mã đó không. Quy cách là chính:
- **Trùng quy cách** (bỏ qua hoa / thường, dấu cách, gạch nối…) xếp đầu, ô tô xanh.
- **Quy cách gần giống** (quy cách này nằm trong quy cách kia, vd `ISO VG46` và `ISO VG46-H`) xếp sau.
- Hàng **chỉ giống tên** (quy cách khác) xếp cuối, ghi rõ *chỉ giống tên*.

Bấm vào gợi ý thì mã điền sẵn vào ô, kiểm tra rồi bấm **Gán**.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.67.0: Kho linh kiện thành mục riêng; theo dõi hàng đặt đã về

**Kho linh kiện có dòng riêng trong menu** (nhóm Công việc, ngay dưới Thiết bị). Màn Thiết bị chỉ còn *Danh sách · Bảo dưỡng · Lịch sử*. Trong Kho có ba tab:

| Tab | Gồm |
|---|---|
| **Kiểm tra kho** | Tìm mã / tên / quy cách, lọc (dưới tối thiểu, chưa có tồn an toàn, hết hàng…), nút *Nhắc hàng*, mức báo thiếu hàng |
| **Nhập dữ liệu** | Nhập file tồn kho ERP, **hàng đặt đã về** của lần nhập gần nhất, file tồn kho an toàn, linh kiện chờ tạo mã, lịch sử các lần nhập |
| **Phiếu mua hàng** | Lập phiếu **hàng có mã** / **hàng chưa có mã**, phiếu đã lập, **theo dõi hàng về** (Chờ về · Hàng đã về) |

**Phiếu đề nghị mua hàng** chia rõ hai phần: chọn *Hàng có mã* (từ kho ERP) hoặc *Hàng chưa có mã* (gõ tên, quy cách, số lượng, máy dùng). Một phiếu vẫn chứa được cả hai, phần đang soạn chia hai nhóm.

**Hàng đã về, tự nhận sau mỗi lần nhập file ERP:**
- Mã nào **tồn tăng** so với lần nhập trước thì coi là hàng đã về. Phần tăng chia cho các dòng phiếu đang chờ của mã đó, **phiếu lập trước nhận trước**.
- Tăng đủ số đặt → *Về đủ*; tăng ít hơn → *Về một phần* (vd 1/2), lần nhập sau tăng tiếp thì cộng dồn.
- Hàng **đặt khi chưa có mã**: khi trên ERP đã tạo mã trùng tên + quy cách (hoặc mã tạm APP đã gán mã ERP) và mã đó có tồn, app cũng tự nhận.
- Hàng bắt đầu về thì phiếu *Chờ đặt hàng* tự sang *Đã đặt hàng*; về đủ hết thì tự sang *Hàng đã về*.
- Nhập file xong app mở ngay tab **Nhập dữ liệu**, trên cùng là danh sách *Hàng đặt đã về*; hàng tăng tồn mà không nằm trong phiếu nào gói riêng ở dưới (bấm mới mở). Mỗi dòng trong *Lịch sử nhập file kho* ghi *về n*, bấm xem lại được.

**Đánh dấu tay:** hàng chưa có mã bấm **Đã về** khi nhận hàng (ở *Theo dõi hàng về* hoặc trong phiếu). Trong phiếu, dòng đã về có nút **Chưa về** để bỏ dấu khi tồn tăng không phải do hàng đặt về (hàng trả lại kho, kiểm kê điều chỉnh).

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Trang `NhapKho` tự thêm hai cột `Tang` (số mã tăng tồn) và `Ve` (danh sách hàng đặt đã về của lần nhập đó). Máy chủ cũ thì app báo cần cập nhật ở phần hàng về, các phần khác vẫn dùng được.

---

## Điểm mới của v2.66.0: nhận định số đo tủ khác thường nhiều ngày

Trong **Nhận định chuyền** (chỉ Quản lý), app so số đo tủ điện mỗi ngày với **mức thường của chính tủ đó**, tức trung vị tối đa 7 lần đo trước trong 30 ngày (cần ít nhất 3 lần). Các điểm được so:
- nhiệt độ cao hơn mức thường từ 10 °C;
- dòng một pha lệch mức thường từ 30 % (chỉ tính pha có từ 5 A);
- điện áp lệch mức thường từ 5 %;
- một pha gần như 0 trong khi hai pha kia có tải (nghi mất pha).

Để **không thêm cảnh báo thừa**:
- Mỗi chuyền **tối đa một dòng** *"Số đo tủ khác thường nhiều ngày"*, chỉ nêu khi khác thường **lặp lại từ 2 ngày** trong 7 ngày gần nhất, hoặc nghi mất pha. **Một ngày lẻ tẻ thì bỏ qua.**
- Dòng một pha khác thường / mất pha **gộp với nhận định lệch pha** (không báo hai lần). Nhiệt đã vượt ngưỡng tuyệt đối thì không nhắc lại.
- Không thêm thông báo nổi, không thêm thẻ cảnh báo ở màn Đo tủ điện.

Mỗi dòng ghi rõ ngày, số đo và mức thường (vd *20/11 pha B 55 A (thường 100 A)*) kèm việc nên làm. Ba ngưỡng khác thường sửa được trong *Ngưỡng cảnh báo*.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.65.0: tra lỗi đầy đủ hơn; nhập linh kiện chuyền dễ hơn, bảng chờ tạo mã

**Tra lỗi biến tần / driver** (Thêm → Tài liệu thiết bị → Tra lỗi): từ khoảng 140 lên **295 mã**.
- Bổ sung mã còn thiếu của Mitsubishi MR-J4 và Inovance SV660 / IS620.
- Thêm **Delta** (biến tần VFD M/E/EL/C2000/MS300, servo ASDA-A2/B2/B3), **Panasonic** (servo MINAS A5/A6), **Yaskawa** (servo Σ-V/Σ-7, biến tần V1000/A1000).
- Lọc theo hãng và theo loại (biến tần / servo).
- Gõ gọn vẫn ra: *err2* → Err02, *al1* → AL001, *a710* → A.710; mã khớp đúng lên đầu.
- Chưa gõ gì thì hiện danh sách hãng (số mã mỗi hãng), không đổ cả bảng ra màn hình.

**Nhập linh kiện chuyền** (nhân viên kỹ thuật làm được): nút **Nhập linh kiện** ở trang chuyền, trang máy và màn Linh kiện theo chuyền.
1. Chọn chuyền và nơi lắp (thân chuyền hoặc một máy). Có danh sách *Đã có trên máy này* để khỏi nhập trùng.
2. **Tìm trong kho** theo mã ERP / tên / quy cách: nhân viên tìm qua máy chủ, không phải tải cả kho. Có thì bấm chọn → nhập số lượng, vị trí → *Thêm vào máy*. Mã đã có trên máy thì không chọn lại được.
3. Không thấy: **nhập không mã** (tên, quy cách, ĐVT, loại, số lượng). Máy chủ cấp **mã tạm APP-…**; cùng tên + quy cách dùng chung một mã tạm.
- Mỗi dòng ghi người nhập và ngày nhập. Nhân viên chỉ thêm, không sửa / xoá dòng có sẵn.

**Linh kiện chờ tạo mã** (Quản lý): nút *Chờ tạo mã (n)* ở màn Linh kiện theo chuyền.
- Gom theo mã tạm: tên, quy cách, tổng lắp, dùng ở chuyền / máy nào, người nhập.
- **Xuất Excel để tạo mã** (có logo, cột *Mã ERP mới* tô vàng) → tạo mã trong ERP → điền cột đó → **Nhập file đã điền mã**. Hoặc gõ mã ngay ở từng dòng rồi bấm **Gán** (có gợi ý mã ERP gần giống).
- Gán xong: mọi máy, mọi thân chuyền đang dùng mã tạm đổi sang mã ERP; mã tạm gộp vào mã ERP. Mã ERP chưa có trong kho (chưa nhập lại file ERP) thì app tạo sẵn; lần nhập file ERP sau cập nhật tồn.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`).

---

## Điểm mới của v2.64.1: Nhận định chuyền (chỉ Quản lý, Quản trị)

Mục mới **Nhận định chuyền**: vào bằng Thêm → *Nhận định chuyền*, hoặc ô ở trang chủ. App nối dữ liệu có sẵn theo từng chuyền, gồm cả máy phụ trợ gắn chuyền như quạt gió:
- sự cố / sửa chữa;
- linh kiện đã thay (khi sửa và khi bảo dưỡng);
- bảo dưỡng;
- số đo tủ điện.

So với kỳ trước cùng độ dài, app đưa ra nhận định. **Mỗi nhận định ghi rõ số liệu làm bằng chứng và việc nên làm**, kèm nút mở đúng máy / sự cố / đo tủ.

- **Sự cố**: sự cố tăng; thời gian dừng máy cao (chỉ ra máy dừng lâu nhất); **lỗi lặp lại** trên một máy / một quạt (≥ 3 lần trong 30 ngày); nguyên nhân lặp lại.
- **Vật tư**: linh kiện thay nhiều lần (vd vòng bi 6205 thay 4 lần); lượt thay linh kiện tăng.
- **Bảo dưỡng**: máy quá hạn.
- **Điện**: nhiệt độ tủ vượt ngưỡng hoặc tăng dần; **lệch pha** dòng ba pha; điện áp lệch chuẩn; dòng điện tăng so với kỳ trước.
- **Nhận định chéo**:
  - *lệch pha / nóng tủ + sự cố điện, động cơ* → kiểm tra nguồn cấp, đấu nối trước khi thay thêm;
  - *bảo dưỡng quá hạn + sự cố tăng* → ưu tiên bảo dưỡng.
- Mỗi chuyền có **điểm 0–100** và màu *Cần xử lý / Cần theo dõi / Ổn định*.
  - **Một danh sách duy nhất, xếp hạng theo điểm**: mỗi dòng có thứ hạng, các nhận định chính và số liệu ngắn (sự cố, giờ dừng, lượt thay linh kiện, nhiệt tủ, lệch pha). Bảng số liệu đầy đủ nằm trong file Excel.
  - Chip lọc *Tất cả / Cần xử lý / Cần theo dõi / Ổn định*; chọn khoảng **30 ngày / 90 ngày / 1 năm**.
- **Không lặp nhận định cùng gốc**:
  - giờ dừng gộp vào *Sự cố tăng*;
  - linh kiện thay trên máy đang lỗi lặp ghi luôn vào *Lỗi lặp lại trên một máy*;
  - *Nguyên nhân lặp lại* chỉ hiện khi lặp trên nhiều máy;
  - *Bảo dưỡng quá hạn* không tách thẻ riêng khi đã có nhận định chéo.
- Trang một chuyền: nhận định gom dưới hai tiêu đề *Cần xử lý* / *Cần theo dõi*, mỗi thẻ gồm tiêu đề, số liệu, gợi ý (→) và một liên kết nhỏ.
- **Ngưỡng cảnh báo** sửa được (lưu trên máy). Mặc định:
  - nhiệt tủ vàng 60 °C, đỏ 70 °C;
  - lệch pha vàng 10 %, đỏ 20 %;
  - điện áp lệch quá 5 % so với 380 V;
  - lỗi lặp 3 lần / 30 ngày.
- **Xuất Excel** song ngữ: sheet xếp hạng + sheet chi tiết từng nhận định.
- Tính ngay trên máy từ dữ liệu đã tải, không gửi dữ liệu ra ngoài. Thiếu số liệu thì ghi *Chưa đủ số liệu*, không đoán.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.63.0: đơn tăng ca in có tổng số tiếng

- Đơn xin tự nguyện tăng ca in theo tuần hoặc **từ ngày – đến ngày** có thêm dòng **Tổng số tiếng tăng ca · 加班总小时数** ở cuối bảng.
- Người tăng ca quá 15 lượt (in nhiều tờ): mỗi tờ có dòng **Cộng tờ này**, tờ cuối thêm **Tổng số tiếng tăng ca (cả n tờ)**.
- Màn in ghi luôn tổng giờ của khoảng đang chọn.
- Sửa lỗi số giờ từ 100 trở lên bị in thiếu chữ số (vd 120 in thành 20).

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.62.0: tài khoản nhân viên xem được mục Thiết bị

Trước đây tài khoản Kỹ thuật bị chặn cứng màn Thiết bị. Quyền *Xem thiết bị chuyền sản xuất / phụ trợ* (Quản trị → Người dùng → Phân quyền) chỉ lọc dữ liệu, chứ không mở được màn đó.

- Nhân viên có ít nhất một trong hai quyền xem thiết bị (mặc định là có) thì mở được **Thiết bị**:
  - trong **Thêm → Thiết bị**;
  - từ ô **Thiết bị** ở trang chủ;
  - từ thanh **Danh sách · Bảo dưỡng · Lịch sử** trong tab Bảo dưỡng.
- Màn này chỉ để xem: sổ thiết bị theo khối / chuyền, tìm máy, xem theo chuyền, hồ sơ từng máy (thông số, sự cố, tài liệu theo quyền, lịch sử).
- Không có các nút thêm / sửa / xoá máy, nhập file, in tem, linh kiện theo chuyền. Xuất Excel chỉ có khi được bật quyền *Xuất Excel thiết bị*.
- Khối nào bị tắt quyền xem thì máy của khối đó không gửi về máy nhân viên (như trước).

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.61.0: ghi bù số đo tủ điện ngày trước; nhắc hàng đã đặt mua

**Đo tủ điện: ghi bù ngày hôm trước**
- Tab *Ghi số đo* có ô **Ghi cho ngày**: mặc định hôm nay; nút ‹ › lùi / tiến một ngày, nút *Hôm nay* để quay về.
- Dải **Ngày còn thiếu (14 ngày gần đây)**: mỗi ngày còn tủ chưa đo hiện số tủ đã đo / tổng, bấm vào để ghi bù.
- Chọn ngày cũ thì có dòng báo *Đang ghi bù cho ngày…*.
  - Danh sách tủ hiện *Đã đo / Chưa đo* của đúng ngày đó.
  - Bấm một tủ mở form đúng ngày đó.
  - Số đo lưu đúng ngày; biểu đồ tháng và Excel tự có.

**Phiếu đặt mua: nhắc hàng đã đặt**
- Thêm một hàng đã có trong phiếu đã lập gần nhất thì app báo *Đã đặt ngày … trong phiếu DNMH… (SL … · trạng thái)*:
  - hiện ngay ở dòng hàng trong phiếu đang soạn;
  - hiện cả trên thông báo nổi lúc thêm.
- So theo mã kho; hàng chưa có mã so theo tên + quy cách.
- Danh sách gợi ý hàng cần mua có chữ *đã đặt dd/mm* ở hàng đã đặt.
- **Lưu phiếu** mà còn hàng đã đặt ở phiếu trước *chưa về* thì app hỏi lại, liệt kê từng hàng và ngày đặt. Phiếu cũ đã *Hàng đã về* thì chỉ nhắc nhẹ, không hỏi.

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.60.0: lưu phiếu đặt mua vào danh sách, lập phiếu mới

- Kho → **Phiếu đề nghị mua hàng**: soạn xong bấm **Lưu phiếu vào danh sách**.
  - Phiếu được đánh số **DNMH năm.tháng.ngày/số** và lưu lên máy chủ (trang `DatMua`), dùng chung mọi máy.
  - Chỗ soạn trống ra để lập phiếu mới; giữ lại *Bộ phận đề nghị*.
- Mỗi dòng hàng lưu **ảnh chụp lúc lập**: tên VI / TQ, quy cách, tồn, máy dùng. Kho đổi sau này thì phiếu cũ vẫn in ra đúng như lúc lập.
- **Phiếu đã lập**: nút ở đầu màn phiếu, kèm 2 phiếu mới nhất. Lọc theo trạng thái *Chờ đặt hàng / Đã đặt hàng / Hàng đã về*.
- Mở một phiếu:
  - đổi trạng thái;
  - **xuất lại Excel** (có số phiếu);
  - **sao chép vào phiếu đang soạn** để đặt lại;
  - **xoá phiếu** (dòng vẫn giữ trên sheet).
- Chỉ Quản lý, Quản trị lập và xem danh sách phiếu.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Máy chủ cũ vẫn xuất Excel phiếu đang soạn được, chỉ chưa lưu vào danh sách được.

---

## Điểm mới của v2.59.0: mã QR chứa sẵn thông tin máy, không cần tài khoản

- Màn **In tem QR** có thêm lựa chọn **Nội dung mã QR**:
  - **Thông tin máy · không cần tài khoản** (mặc định):
    - Mã QR chứa sẵn chữ: mã, tên, loại, chuyền, vị trí, chu kỳ bảo dưỡng và các thông số chính.
    - Với từng quạt: công suất, model motor, model quạt, dòng điện… còn chỗ thì ghi thêm.
    - Camera điện thoại nào quét cũng hiện chữ ngay, không mở link, không cần đăng nhập.
  - **Link mở app · cần đăng nhập**: như trước.
- Chữ mã hoá UTF-8 nên tiếng Việt / tiếng Trung đọc đúng. Mã dài nhất khoảng 380 byte nên tem nhỏ 30 mm vẫn quét được (đã thử giải mã lại).
- Nút **Quét** trong app đọc được cả tem chữ, mở đúng máy / quạt.
- Thông tin là lúc in tem: máy chuyển chuyền hay đổi thông số thì in lại tem đó.
- Tem công tơ điện vẫn là link (để ghi chỉ số).

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs chỉ đổi số phiên bản.

---

## Điểm mới của v2.58.0: quét QR máy nào cũng ra thông tin của máy đó

- **Quét tem QR** bằng màn Quét trong app, hoặc **mở link tem** bằng camera điện thoại: mở thẳng **trang thông tin của máy** (mục Thông tin).
  - Không còn bật bảng xác nhận bảo dưỡng đè lên.
  - Máy có bảo dưỡng vẫn có nút **Xác nhận bảo dưỡng** to ngay trên trang.
- **Từng máy con có mã riêng** (từng quạt gió…): quét mã ra tờ thông tin và lịch sử sửa chữa của đúng máy đó.
- **In tem QR**:
  - có thêm mục **Từng máy trong bản ghi gộp** (từng quạt);
  - tờ một quạt có nút **In tem QR** chọn sẵn quạt đó.
- Chữ trên tem đổi thành *Quét để xem thông tin máy*. Máy không bảo dưỡng định kỳ ghi chuyền / tên tiếng Trung thay cho "chu kỳ 0 ngày".

Nâng cấp: chỉ cần đổi app (`app-v2.75.2.html`). Code.gs không đổi gì ngoài số phiên bản, dán `Code.gs-v2.75.2.txt` hay giữ bản cũ đều được.

---

## Điểm mới của v2.57.0: xem theo chuyền cho mọi loại thiết bị; đặt mua hàng chưa có mã

**Thiết bị theo chuyền — mọi loại, không chỉ quạt gió**
- Thiết bị → **Xem theo chuyền**: hàng chip trên cùng để chọn loại (Máy hút bụi, Bơm nước, Máy keo, Quạt gió…).
  - Mỗi chuyền hiện số máy; bấm vào ra từng máy.
  - Bấm một máy ra thông số và lịch sử sửa chữa, có nút ghi sửa chữa / lập biên bản nghiệm thu.
- **Thêm máy vào chuyền này**:
  - Loại có bản ghi gộp (quạt gió, máy keo…): thêm thẳng vào bản ghi của chuyền như quạt gió. Có tên gợi ý theo kiểu đang dùng (*Máy keo số n*), mã kế tiếp, và nút sửa / chuyển chuyền / bỏ.
  - Loại máy riêng lẻ: mở form *Thêm thiết bị* đã điền sẵn loại và chuyền.
- Máy riêng lẻ có nút **Mở hồ sơ máy**. Nút **Sửa / chuyển chuyền** mở form sửa thiết bị.

**Kho → Phiếu đề nghị mua hàng: đặt mua hàng chưa có mã linh kiện**
- Ô nhập riêng gồm:
  - **tên tiếng Việt** (bắt buộc);
  - **tên tiếng Trung** (để trống thì app tự dịch);
  - quy cách, ĐVT, **số lượng** (bắt buộc);
  - **dùng cho máy nào** (chọn máy / chuyền).
- Tên tiếng Trung tự dịch có nhãn *tự dịch*, sửa tay được. Mất mạng lúc thêm thì app dịch lại khi xuất Excel.
- Mọi dòng trong phiếu (kể cả hàng có mã) chọn được **máy dùng**.
- File Excel có thêm cột **Tên tiếng Trung**; cột *Dùng cho máy* lấy máy đã chọn.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Máy chủ cũ thì không tự dịch được (vẫn gõ tay tên tiếng Trung được) và không thêm máy vào bản ghi gộp được.

---

## Điểm mới của v2.56.0: thêm / sửa / chuyển chuyền / bỏ quạt ngay trong app

Trước đây muốn thêm một quạt vào chuyền phải xuất Excel, thêm dòng ở sheet chi tiết rồi nhập lại; nút *Thêm thiết bị* thì tạo ra một máy riêng, không nằm trong nhóm quạt của chuyền.

- Màn **Quạt gió theo chuyền**:
  - Nút **Thêm quạt**: chọn chuyền (hoặc *Chưa gắn chuyền (dự phòng)*).
  - Mở một chuyền có nút **Thêm quạt vào chuyền này**.
- Form quạt:
  - Tên tự gợi ý *Quạt số n* kế tiếp.
  - Đủ các ô thông số như quạt cũ, và **Sao chép thông số từ quạt khác** cho nhanh.
  - Lưu xong quạt tự có **mã riêng kế tiếp** (vd M01116), vẫn **gộp trong bản ghi của chuyền**. Tên bản ghi `(n quạt)`, *Số quạt*, *Tổng công suất* tự cập nhật.
  - Chuyền chưa có quạt nào thì app tự tạo bản ghi quạt gió cho chuyền đó, không bảo dưỡng.
- Tờ một quạt có nút **Sửa / chuyển chuyền**:
  - Đổi chuyền là chuyển quạt sang chuyền đó, vd lắp quạt dự phòng lên chuyền hoặc tháo quạt xuống làm dự phòng.
  - **Mã quạt giữ nguyên**, **lịch sử sửa chữa và biên bản nghiệm thu đi theo quạt**; đổi tên quạt cũng vậy.
- **Bỏ quạt**: chỉ cho bỏ quạt thêm nhầm (chưa có lịch sử). Quạt đã có lịch sử thì chuyển về *Chưa gắn chuyền (dự phòng)*.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`).

---

## Điểm mới của v2.55.0: nghiệm thu khi thiết bị sửa về chưa lắp được

Quạt hoặc động cơ sửa xong đã về nhà máy nhưng chưa lắp vào máy được, nên các mục cần chạy thử (dòng không tải, nhiệt độ, độ rung, lưu lượng, áp suất, chạy thử liên tục…) chưa kiểm tra được.

- Mỗi mục kiểm tra có thêm nút **N/A** (chưa kiểm tra được), bên cạnh *Đạt / Không đạt*. Mục N/A không bắt ghi số đo.
- Nút **Các mục chưa chấm → N/A**: chấm Đạt / Không đạt những mục kiểm tra được, bấm nút này để đánh N/A hết phần còn lại. Ở phần sau sửa, kết luận tự chọn **Chờ lắp đặt**.
- Kết luận nghiệm thu có thêm **Chờ lắp đặt — các mục đã kiểm tra đạt; mục N/A kiểm tra lại sau khi lắp vào máy**. Còn mục N/A thì không chọn được *Đạt yêu cầu*.
- Danh sách biên bản có bộ lọc **Chờ lắp đặt**. Mở biên bản còn N/A sẽ thấy nhắc *n mục N/A chưa kiểm tra* kèm nút ghi tiếp.
- Tờ in: ô đánh giá ghi **☑ N/A**, có dòng chú thích N/A dưới bảng và ô kết luận *Chờ lắp đặt*.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`). Máy chủ cũ sẽ bỏ mất mục N/A và kết luận Chờ lắp đặt; app có báo nhắc.

---

## Điểm mới của v2.54.0: nhập file — ô chu kỳ ghi 0 thì tắt bảo dưỡng

- Nhập thiết bị từ file (kể cả *Xuất / nhập theo loại*): ô **Chu kỳ bảo dưỡng** ghi đúng số **0** → máy chuyển sang **chỉ ghi sổ, không theo dõi bảo dưỡng** (quạt gió, cáp điện…). Để **trống** thì giữ nguyên chu kỳ đang chạy như trước. Màn xem trước có nhãn *Tắt bảo dưỡng* cho các dòng này.
- Tờ thông tin một quạt không còn hiện dòng *Vị trí* hai lần khi quạt có vị trí riêng.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`).

---

## Điểm mới của v2.53.0: mỗi quạt gió một mã riêng, vẫn gộp theo chuyền

- Màn **Quạt gió theo chuyền** có nút **Đánh mã cho từng quạt** (khi còn quạt chưa có mã). Nhập mã loại 2 số (gợi ý sẵn; báo ngay nếu số đó đã thuộc loại khác), **xem trước** mã từng quạt rồi bấm **Đánh mã**.
- Mã = **M + mã loại + số thứ tự**, theo chuyền rồi số quạt: VKY01 có M01001, M01002…, VKY02 nối tiếp. Mã lưu ngay trong dòng chi tiết của bản ghi chuyền (cột **Mã máy**) → **vẫn mỗi chuyền một bản ghi gộp**, không tách máy.
- Quạt đã có mã giữ nguyên; chạy lại chỉ cấp số cho quạt chưa có. **Quạt thêm vào sau** (nhập file vào bản ghi chuyền) tự lấy số kế tiếp.
- **Không trùng**: mã quạt không trùng mã hệ thống, mã hiển thị của máy nào, mã chuyền; máy mới của loại khác cũng không lấy trúng mã quạt; đặt mã hiển thị trùng mã quạt thì báo.
- Mã hiện ở danh sách quạt, tờ thông tin quạt, ô *Quạt nào* khi ghi sửa chữa, lịch sử sửa chữa (*M01003 · Quạt số 3*), biên bản nghiệm thu (ô Mã thiết bị). **Gõ hoặc quét mã quạt** (màn Quét, link `?m=M01003`) mở thẳng quạt đó. Ô tìm trong màn Quạt gió tìm được theo mã.
- Xuất / nhập theo loại: sheet *chi tiet* có cột **Mã máy**, nhập lại giữ nguyên mã.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`) → Lưu → Quản lý triển khai → Phiên bản mới.

---

## Điểm mới của v2.52.0: quạt gió theo chuyền; sửa chữa ghi đúng quạt nào

Quạt gió **không bảo dưỡng định kỳ**, chỉ ghi sổ: mỗi chuyền vẫn một bản ghi gộp, chi tiết từng quạt nằm trong bản ghi. **Bỏ nút "Tách thành từng máy"** của bản 2.50.

- **Quạt gió theo chuyền** (Thiết bị → nút *Quạt gió theo chuyền*; hoặc trên màn chuyền; hoặc nút *Xem từng quạt* ở bản ghi quạt gió): mỗi chuyền một dòng với **số quạt** (to, dễ thấy), tổng công suất, số lần sửa. **Bấm số lượng** → ra từng quạt (công suất, model quạt, model động cơ, số lần sửa). Có ô tìm theo chuyền / số quạt / model.
- **Bấm một quạt** → thông số đầy đủ của quạt đó + **lịch sử sửa chữa của riêng quạt đó** (cả bản ghi sửa chữa lẫn biên bản nghiệm thu); nút **Ghi sửa chữa quạt này**, **Lập biên bản nghiệm thu**.
- **Ghi sửa chữa**: chọn thiết bị là bản ghi quạt gió thì có thêm ô **Quạt nào** (bắt buộc chọn). Bản ghi gắn với bản ghi quạt gió (không quy về chuyền như máy khác) và ghi rõ quạt nào; lịch sử hiện nhãn *Quạt số 3*.
- **Biên bản nghiệm thu**: *Chọn quạt gió* liệt kê từng quạt theo chuyền; chọn xong điền sẵn tên (kèm model), mã + quạt nào, vị trí, công suất, dòng định mức; biên bản ghi vào lịch sử của đúng quạt đó. Có ô **Quạt nào** dưới ô chọn thiết bị. Động cơ / thiết bị khác vẫn ghi tay.
- Máy chủ: thêm cột **DvMay** (quạt nào) cho trang `CongViec` và `NghiemThu`, tự thêm khi cập nhật; bỏ lệnh tách bản ghi.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`) → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ cũ thì app không hiện ô "Quạt nào".

---

## Điểm mới của v2.51.0: nghiệm thu chọn quạt gió điền sẵn thông số; phiếu đề nghị mua hàng

**Biên bản nghiệm thu sửa chữa** (Công việc → Nghiệm thu sửa chữa → Lập biên bản mới):
- Ô mới **Thiết bị đem sửa**: *Quạt gió · chọn trong danh sách* hoặc *Động cơ / khác · tự ghi*.
- **Quạt gió**: bấm **Chọn quạt gió** → danh sách quạt xếp theo chuyền (tìm được theo mã, chuyền, số quạt, model). Chọn quạt nào thì điền sẵn vào cả hai mặt biên bản: tên thiết bị (kèm model quạt, model động cơ), mã thiết bị (M01003…), vị trí lắp đặt, công suất, dòng định mức (điện áp nếu có). Vẫn sửa lại được.
- Chọn quạt bằng ô *Thiết bị trong danh mục* (quét QR, gõ tìm) cũng tự điền như vậy. Mở biên bản từ màn của một quạt thì điền sẵn luôn.
- **Động cơ / khác**: ghi tay tên, công suất, điện áp, dòng định mức như trước.

**Phiếu đề nghị mua hàng** (Kho → **Lập phiếu đặt mua**, hoặc từ màn Nhắc hàng):
- Gợi ý sẵn hàng **cần mua** (hết hàng, thiếu tồn an toàn, gần hết) với số lượng gợi ý = phần còn thiếu so với tồn an toàn; nút **Thêm tất cả hàng cần mua**. Lọc **Hết hàng** / **Tất cả** (tìm mọi mã trong kho).
- Mỗi dòng: **SL đặt** và **ghi chú** (gấp, hãng…), bỏ dòng. Thêm được **hàng chưa có mã ERP** (tên, quy cách, ĐVT, số lượng).
- Ghi **bộ phận đề nghị**. Phiếu đang soạn lưu trên máy này, đóng app mở lại vẫn còn.
- **Xuất Excel**: logo, *PHIẾU ĐỀ NGHỊ MUA HÀNG · 请购单*, ngày lập, người lập, bộ phận; cột Mã ERP, Tên hàng, Quy cách, ĐVT, Tồn kho, Tồn an toàn, **SL đề nghị mua**, Dùng cho máy, Ghi chú; chỗ ký Người lập / Trưởng bộ phận / Phê duyệt / Mua hàng. Hàng chỉ có mã tự đặt trong app thì cột Mã ERP để trống, ghi chú "Chưa có mã ERP".

Nâng cấp: chỉ đổi app. Code.gs chỉ đổi số phiên bản (nếu đã dán bản 2.50.0 thì dán lại hay không đều được).

---

## Điểm mới của v2.50.0: mỗi quạt gió một mã riêng; mã máy mới không bao giờ trùng

**Máy cũ giữ nguyên mã.** Không cần đánh lại hàng loạt; màn *Mã máy theo loại* (2.49) vẫn còn, chỉ dùng khi muốn.

**Máy mới tự lấy mã, không trùng:**
- Loại đã có mã loại (đặt trong app, **hoặc tự suy ra từ mã đã gõ tay** — vd sửa cột `MaHT` trong Google Sheet cho các máy cùng loại thành `M07001`, `M07004`) → máy mới cùng loại lấy số kế tiếp sau số lớn nhất (`M07005`).
- Loại chưa có mã loại → mã hệ thống như cũ (`M131`…), nhưng **nhảy qua mã đã có người gõ làm mã hiển thị** (vd ai đó đặt `M131` cho một máy trong Google Sheet) và mã chuyền.

**Tách bản ghi gộp thành từng máy** (quạt gió theo chuyền, máy keo theo chuyền…):
- Thiết bị → **Xuất / nhập theo loại** → nút **Tách từng máy (n)** ở loại có bản ghi gộp; hoặc nút **Tách thành từng máy** dưới bảng chi tiết trong màn của bản ghi gộp.
- Nhập mã loại 2 số (gợi ý sẵn), **xem trước** tên và mã từng máy rồi mới tách.
- Mỗi đơn vị (vd *Quạt số 3* của chuyền VKY01) thành một máy: tên `Quạt gió chuyền VKY01 · Quạt số 3`, tên Trung `VKY01风机 3#`, thông số riêng (model, công suất, dòng, tốc độ, lưu lượng, áp suất…), cùng chuyền / vị trí / khối, mã `M01003`.
- Đánh số theo chuyền (VKY01, VKY02…) rồi theo số quạt. **Quạt số 1 giữ luôn bản ghi cũ** nên lịch sử, tài liệu không mất.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`) → Lưu → Quản lý triển khai → Phiên bản mới.

---

## Điểm mới của v2.49.0: mã máy theo loại (M01020)

Mã máy do app tự đánh trước đây chỉ là số chạy chung (M001, M130…), nhìn mã không biết là loại máy gì. Nay đánh theo loại:

**M + mã loại 2 số + số thứ tự 3 số** — vd `M01020` là máy thứ 20 của loại 01, `M02020` là máy thứ 20 của loại 02.

- **Quản trị → Mã máy theo loại** (hoặc nút ở màn Xuất / nhập theo loại): mỗi loại (nhóm) một ô mã 2 chữ số. App gợi ý sẵn 01, 02… theo thứ tự (thiết bị sản xuất trước); sửa lại tuỳ ý, vd quạt gió = 01.
- **Xem trước** danh sách "mã cũ → mã mới" trước khi lưu; hai loại trùng mã thì báo ngay.
- Tuỳ chọn **giữ nguyên số của máy đã có mã đúng loại**: đánh lại sau này chỉ cấp số cho máy chưa có, không xáo trộn số cũ.
- Trong mỗi loại, máy xếp theo chuyền rồi theo tên trước khi đánh số.
- **Máy thêm sau** (bằng form hoặc nhập file) tự lấy số kế tiếp của loại. Loại chưa đặt mã thì như cũ.
- Mã mới ghi vào **mã hiển thị**: hiện trên mọi màn, tem QR, Excel, tìm kiếm, quét. **Mã hệ thống cũ (M130…) giữ nguyên bên trong** nên lịch sử bảo dưỡng, công việc, tài liệu, linh kiện không đứt liên kết; tem QR đã dán vẫn quét được. Nên in lại tem để thấy mã mới.
- Máy chủ kiểm lại trùng mã trước khi ghi, ghi cả cột một lần nên vài trăm máy vẫn nhanh; có ghi Nhật ký sửa đổi.

Nâng cấp: **cần dán Code.gs mới** (`Code.gs-v2.75.2.txt`) → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ cũ thì màn này báo cần cập nhật và khoá nút lưu.

---

## Điểm mới của v2.48.0: nút quay lại luôn lùi được; xuất và nhập lại theo từng loại thiết bị

**Nút quay lại (←) trên thanh tiêu đề**: trước đây nút chỉ nhờ trình duyệt lùi lịch sử. Khi lịch sử trình duyệt lệch với các màn trong app (mở app bằng link ở tab mới, đổi mục ở thanh bên rồi đi tiếp…) thì nút đứng im, có khi còn rời khỏi app. Nay nút lùi ngay trong app; trình duyệt chỉ được nhờ lùi khi mục trước đó chắc chắn là của app. Nút back của điện thoại vẫn dùng như cũ.

**Xuất / nhập theo loại** (Thiết bị → **Xuất / nhập theo loại**):
- Mỗi loại có hai nút **Xuất Excel** và **Nhập lại**, dùng **cùng một mẫu**: xuất ra, sửa trong Excel, rồi bấm Nhập lại ở đúng loại đó.
- Dòng giữ nguyên **Mã máy** → cập nhật máy cũ; dòng để trống Mã máy → thêm máy mới vào loại đó (cột Nhóm để trống cũng được). Sheet **chi tiet** (từng quạt, từng máy keo) nhập lại được.
- Dòng thuộc loại khác bị bỏ qua và có báo, để không lỡ tay chuyển máy sang loại khác.
- Thông báo sau khi nhập trước đây mất số ("Đã nhập: thêm mới, cập nhật"), nay ghi đủ "1 thêm mới, 13 cập nhật"; dòng nào máy chủ không nhận (thiếu tên, chuyền không có…) thì liệt kê từng dòng.

Nâng cấp: chỉ đổi app. Code.gs chỉ đổi số phiên bản (dán lại hay không đều được).

---

## Điểm mới của v2.47.0: tăng ca từ ngày – đến ngày, tách theo tháng

Tăng ca chốt theo tháng, nhưng màn Tăng ca, đơn in và file Excel trước đây luôn lấy nguyên tuần (thứ Hai → Chủ nhật), nên tuần vắt hai tháng (vd 26/10 – 01/11) bị dính cả hai tháng.

- Màn **Tăng ca** và màn **Xem trước & in đơn** có thêm lựa chọn **Theo tuần** / **Từ ngày – đến ngày**.
- **Theo tuần**: tuần nào vắt qua hai tháng thì hiện sẵn hai nút **Phần tháng 10: 26/10 – 31/10** và **Phần tháng 11: 01/11 – 01/11**. Bấm một nút là danh sách, tổng giờ, đơn in và Excel chỉ lấy phần đó.
- **Từ ngày – đến ngày**: chọn ngày bắt đầu, ngày kết thúc (tối đa 63 ngày); có nút nhanh **Cả tháng**, **Tháng trước**, **Tháng sau**.
- Đơn in ghi đúng khoảng ngày ("Từ ngày 01/11 - 15/11"); khoảng vắt qua năm thì ghi đủ năm. File Excel đặt tên theo khoảng ngày.
- Ghi tăng ca mới thì ngày mặc định nằm trong khoảng đang xem. Quy tắc khoá tuần cũ với nhân viên vẫn như trước.
- Tổng hợp tháng (Excel tổng hợp tháng) vẫn tính theo đúng tháng như cũ.

Nâng cấp: chỉ đổi app. Code.gs chỉ đổi số phiên bản (dán lại hay không đều được).

---

## Điểm mới của v2.46.0: bấm vào linh kiện chưa khớp ERP để sửa ngay

- **Bấm vào một dòng linh kiện** → mở khung sửa riêng dòng đó: tên, quy cách, **mã ERP**, số lượng trên máy, loại. Trước đây bấm vào là mở cả danh sách, phải tự tìm lại dòng.
- **Gợi ý mã ERP gần đúng**: app so quy cách với file ERP (bỏ qua gạch, khoảng trắng; trùng hẳn → chứa nhau → cùng đầu mã), ví dụ `6306ZZ` → `605010001 · 6306ZZCM`. Bấm **Dùng** là điền mã và quy cách ERP; có nút **Lấy tên ERP**. Không thấy thì gõ vào ô **Tìm trong ERP**.
- Ô mã ERP báo ngay: có trong ERP (tên, quy cách, tồn kho), mã tự đặt trong app (`APP-…`), hay không có trong file ERP.
- **Lưu, sang mục chưa khớp tiếp**: sửa xong dòng này mở luôn dòng chưa khớp kế tiếp trên cùng màn.
- **Xem và tự khớp**: dòng nào có quy cách trùng đúng một mã ERP mà chưa gắn mã thì gom lại một danh sách; bỏ chọn dòng chưa chắc rồi bấm **Áp dụng**.
- Vẫn còn nút **Sửa cả danh sách** khi cần sửa nhiều dòng một lúc.

Nâng cấp: chỉ đổi app. Code.gs chỉ đổi số phiên bản (dán lại hay không đều được).

---

## Điểm mới của v2.45.0: Excel có logo công ty, căn chỉnh để in; linh kiện chia mục theo loại

**Mọi file Excel xuất từ app** (kế hoạch bảo dưỡng, sổ điện, báo cáo tháng, giao việc, tăng ca, lịch trực, máy nén khí, kiểm định, tồn kho an toàn, cần mua, thiết bị theo loại, linh kiện theo chuyền, đo tủ điện, sự cố, các file mẫu nhập) nay:

| | |
|---|---|
| Logo | Logo Credible 可悦 ở góc trên mỗi sheet (thêm 2 dòng trên cùng, bảng lùi xuống, ô gộp / dòng cố định / biểu đồ tự lùi theo) |
| Khổ in | A4, căn giữa trang, vừa một trang theo chiều ngang; bảng rộng tự in khổ ngang |
| Nhiều trang | Trang nào cũng lặp lại logo, tiêu đề và dòng tên cột |
| Chân trang | Tên sheet bên trái, **Trang x/y · 第x/y页** bên phải |

File mẫu nhập (linh kiện, kiểm định, tồn kho an toàn, thiết bị) có logo vẫn nhập lại được như cũ.

**Linh kiện chia mục theo loại ở mọi chỗ:**
- **Excel linh kiện theo chuyền**: mỗi chuyền một sheet, chia **Thân dây chuyền → Biến tần, Bộ điều khiển servo, Động cơ servo, Module PLC, Xi lanh, Máy chỉnh lệch…**, rồi từng máy trong chuyền. Mỗi mục là một nhóm dòng của Excel: bấm dấu **−** bên trái để gập lại, **+** để mở.
- **Trong app**: ngoài thân dây chuyền (đã chia từ 2.43), nay **máy trong chuyền** và **tab Linh kiện của từng máy** cũng chia tiêu đề theo loại khi có từ 2 loại trở lên.

**Rà soát toàn bộ màn hình và file in** (quét tự động 95 màn × 3 vai trò, điện thoại và máy tính, rồi xem lại ảnh chụp từng màn; in thử cả 16 file Excel ra PDF). Đã sửa:

| Chỗ | Lỗi | Sửa |
|---|---|---|
| Nhập / Xuất thiết bị từ file | Tiêu đề màn hiện chữ `undefined` | Có tiêu đề đúng |
| Biên bản nghiệm thu mới | Hiện nguyên mã `<span class="zi">…` ở dòng Số biên bản | Hiện đúng chữ song ngữ |
| Tab Lịch sử của máy | Tiêu đề mục hiện `lsChung` | **Bảo dưỡng và công việc · 保养与工作记录** |
| Thông số công tơ (Quản trị) | Trên điện thoại ô nhập bị bóp còn 2–3 ký tự (trùng tên lớp CSS với bảng thông số kỹ thuật) | Tách riêng, form hiện thoáng như cũ |
| Tài liệu → thư mục Drive theo nhóm | Tên thư mục bị bóp thành một chữ mỗi dòng | Tên và ô chọn chia đôi hàng |
| Cài đặt ca tăng ca | Dòng "Mã · 代码: HC" vỡ thành ba dòng | Hiện trên một dòng |
| Thông tin máy | Ô "Chuyền sản xuất", nút "Sửa vị trí" hiện thành nút xám mặc định | Thành chữ link xanh |
| Thanh tiêu đề trên điện thoại | Tên màn bị cắt ("Thông tin …") vì nút "Đã đồng bộ" chiếm chỗ | Đã đồng bộ thì chỉ còn chấm xanh; chờ gửi / lỗi vẫn hiện chữ |
| Excel kế hoạch bảo dưỡng | Tiêu đề dài bị ô chú thích cắt mất khi in | Tiêu đề hai dòng Việt / Trung |
| Excel lịch trực | Ô ngày có người trực bị mất chữ (chiều cao hàng chỉ tính theo Chủ nhật) | Hàng cao theo ô nhiều chữ nhất trong tuần |
| Excel sổ kiểm định | 25 cột ép một trang A4 nên chữ rất nhỏ | In hai trang ngang, trang nào cũng lặp cột tên thiết bị |

**Rà soát lần hai** (bấm thử từng nút trên mọi màn bằng tài khoản Quản trị và Kỹ thuật, cả app Ghi chú · Tài liệu; in thử toàn bộ các trang của 16 file Excel; thử với 672 linh kiện): không còn lỗi khi bấm nút, mọi màn mở trong vài mili-giây. Đã chỉnh thêm:

| Chỗ | Trước | Nay |
|---|---|---|
| Nhật ký sửa đổi | 42 loại thao tác hiện nguyên mã (`QUET_DRIVE`, `LUAN_PHIEN_CA`…), tên trường kỹ thuật (`conNua: false`, `SX/NGAY`) | Chữ song ngữ dễ đọc: "Quét thư mục Drive · 扫描云盘文件夹", "Còn tệp chưa quét: không", "Sản xuất ca ngày" |
| Excel kế hoạch bảo dưỡng (tháng) | Ép cao một trang: nhà máy nhiều máy thì chữ li ti; tháng 30 ngày lẻ ra một trang chỉ 2 ngày | Hai trang ngang (ngày 1–15, 16–hết), máy nhiều thì sang trang dọc, lặp tên máy và dòng tiêu đề. Bản năm in đúng cỡ chữ |
| Excel lịch sử bảo dưỡng | 14 cột ép một trang | Hai trang ngang, lặp cột ngày / mã / tên máy |
| Excel lịch trực | Chú thích màu bị đẩy sang trang 2 | Cả tháng và chú thích trên một trang |
| Excel đo tủ điện | Biểu đồ dòng điện bị đẩy sang trang riêng | Bảng 31 ngày và ba biểu đồ gọn một trang |
| Mọi file Excel | Dòng ghi chú dài ở cuối bảng tràn ra ngoài, làm cả trang in bị thu nhỏ (sheet Đối chiếu tăng ca, Máy nén khí) | Tự gộp ngang bằng bảng và xuống dòng |

Nâng cấp: chỉ đổi app. Không cần dán lại Code.gs (số phiên bản đổi cho khớp, dán lại cũng không sao).

---

## Điểm mới của v2.44.0: nối với app Ghi chú · Tài liệu

App này và app **Ghi chú · Tài liệu** ([`ghi-chu-tai-lieu`](https://github.com/neulaanh11223345-art/ghi-chu-tai-lieu)) nay nhảy qua lại được bằng **mã chuyền / mã máy**. Hai app vẫn **đăng nhập riêng** và **không dữ liệu nào chạy sang app kia** — chỉ là đường link mở đúng màn. Sổ tay *Confidential*, bản vẽ, bảng PLC trong app Ghi chú vẫn chỉ mình bạn xem.

| Từ | Bấm | Mở ra |
|---|---|---|
| Màn chuyền VKY01 | **Ghi chú · Tài liệu VKY01** | App Ghi chú, màn Tìm đã gõ sẵn `VKY01`: chuyền 01, thông số máy in, ghi chú, tài liệu của chuyền đó |
| Màn máy (tab Thông tin, tab Tài liệu) | như trên | Máy thuộc chuyền nào thì tra theo mã chuyền đó, vì app Ghi chú xếp mọi thứ theo chuyền |
| App Ghi chú: chuyền 01, bảng PLC, chip *Mã máy* của ghi chú | **Mở bên app Bảo dưỡng** | Màn chuyền / máy đó bên app này |

- **Quy đổi mã**: app Ghi chú ghi chuyền là `01`, app này ghi `VKY01`; hai bên tự đổi qua lại.
- **Địa chỉ lưu theo từng máy**, không lên Google Sheet. Máy nhân viên không nối thì không thấy nút nào.
- **Nối một lần là xong cả hai chiều**: dán địa chỉ app Ghi chú ở **Cá nhân → Nối app Ghi chú · Tài liệu** (hoặc dán địa chỉ app này bên app Ghi chú). Lần đầu bấm nút sang app kia, link gửi kèm địa chỉ của app này nên app kia tự nhớ để bấm ngược về.
- Chỉ nhận địa chỉ bắt đầu bằng `https://`.

Nâng cấp: chỉ đổi app, không cần dán lại Code.gs nếu đã dán bản 2.43.0 (số phiên bản trong Code.gs đổi cho khớp, dán lại cũng không sao).

---

## Điểm mới của v2.43.0: linh kiện gom theo loại

Bảng tổng hợp linh kiện của nhà máy chia sẵn theo loại — xi lanh ra xi lanh, động cơ ra động cơ. Nay app cũng gom như vậy: trong màn chuyền, phần **Thân dây chuyền** chia thành các mục **Động cơ servo · Bộ điều khiển servo · Biến tần · Module PLC · Xi lanh · Máy chỉnh lệch**, mỗi mục ghi số lượng và số dòng lệch ERP, bấm mới xổ ra. Linh kiện của máy con vẫn mỗi máy một mục.

- **Linh kiện có thêm trường *Loại*.** Sửa được ở màn Thêm / sửa linh kiện (có gợi ý sẵn các loại); nhập từ Excel thì đọc cột *Loại linh kiện*.
- **Không ghi loại thì app tự đoán** theo tên và quy cách: `MR-J…` là bộ điều khiển servo, `HG-…` là động cơ servo, `FR-…` / `MD…` là biến tần, `Q…CPU` là module PLC, *xi lanh / 气缸* là xi lanh. Linh kiện đã nhập từ trước tự vào đúng mục, không phải nhập lại.
- Trong một mục, **tên dòng là model** (`CA2YD63-300Z`, `MR-J4-40B`…) thay vì lặp lại chữ "Xi lanh" ở mọi dòng.
- File Excel *Linh kiện theo chuyền* thêm cột **Loại linh kiện** và xếp theo loại.

---

## Điểm mới của v2.42.0: linh kiện của thân dây chuyền

Bảng tổng hợp linh kiện của nhà máy (driver, servo, biến tần, module PLC, xi lanh, máy chỉnh lệch) ghi theo **chuyền**, mà app trước đây chỉ gắn linh kiện vào **máy**. Những thứ đó là linh kiện của thân dây chuyền, không thuộc máy in phun hay máy hút bụi nào. Nay chuyền giữ được danh sách linh kiện của chính nó.

- **Trang `Chuyen` thêm cột `LinhKien`.** Màn chuyền có mục *Linh kiện của chuyền*, các dòng của thân dây chuyền ghi rõ **Thân dây chuyền · 产线本体**, xếp trước linh kiện của các máy con.
- **Nhập từ Excel nhận mã chuyền** ở cột *Mã máy*: điền `VKY01` là linh kiện vào thẳng thân chuyền đó. Bảng mẫu tải về cũng có sẵn một khối cho mỗi chuyền.
- **Bỏ trống cột Mã ERP thì app tự dò.** App so **quy cách** (`MR-J4-40B`, `HG-SR702J`, `ADN-40-20-I-P-A`…) với Kho linh kiện, thấy đúng một món thì lấy mã ERP điền vào, và báo rõ đã tự lấy được bao nhiêu dòng.
- **Cùng tên nhưng khác quy cách là hai linh kiện khác nhau.** Trước đây nhập 10 model driver cùng gọi là "bộ điều khiển servo" thì chúng đè lên nhau chỉ còn một dòng; nay so cả tên lẫn quy cách.
- **Một máy / một chuyền chứa được tới 200 linh kiện** (trước là 60). Thân một dây chuyền thực tế có hơn 60 món. Cả danh sách nằm trong một ô Google Sheet giới hạn 50 000 ký tự, mỗi món khoảng 140 ký tự nên 200 món vẫn còn xa mức đó. Hạng mục bảo dưỡng vẫn giữ mức 60.

Nâng cấp: trang `Chuyen` tự thêm cột `LinhKien`, dữ liệu cũ giữ nguyên.

---

## Điểm mới của v2.41.0: đo tủ điện nhánh, biểu đồ tháng, Excel có biểu đồ thật

Màn mới **Đo tủ điện · 配电柜测量** (Thêm → Điện · Nước). Mỗi tủ nhánh của chuyền sản xuất, mỗi ngày một lần, nhân viên ghi **năm số**:

| Ô | Đơn vị |
|---|---|
| Nhiệt độ cao nhất · 最高温度 | °C |
| Điện áp · 电压 | V |
| Dòng điện pha A / B / C · 三相电流 | A |

- **Danh sách tủ tự nhận ra, không phải khai lại.** App lấy các công tơ nhánh có tên trùng mã một chuyền đang dùng (VKY01, VKY02…), nên thêm chuyền mới là tủ hiện ra ngay.
- **Mỗi tủ mỗi ngày một dòng.** Ghi lại cùng ngày thì đè lên dòng cũ, không sinh dòng thứ hai. Màn danh sách hiện luôn *Hôm nay đã đo {n}/{t} tủ* và chip **Đã đo / Chưa đo hôm nay** cho từng tủ.
- **Ô không đo được thì để trống, đừng ghi 0.** Máy chủ giữ nguyên ô trống, biểu đồ đứt nét ở ngày đó thay vì tụt xuống 0.
- **Ghi được khi mất mạng**, số đo nằm trong hàng chờ và hiện ngay trên màn hình, có mạng thì tự gửi.
- **Biểu đồ tháng ngay trong app**: chọn tháng và tủ, ra ba biểu đồ — nhiệt độ, điện áp, dòng điện ba pha.
- **Xuất Excel kèm biểu đồ Excel thật.** Mỗi tủ một sheet: bảng số liệu 31 ngày bên trái, ba biểu đồ đường bên phải; thêm một sheet *Tổng hợp nhiệt độ* của mọi tủ. Đây là biểu đồ gốc của Excel — mở file ra đổi màu, đổi kiểu, thêm đường đều được, không phải ảnh dán vào.

Nâng cấp: trang `DoTu` tự tạo khi ghi số đo đầu tiên, dữ liệu cũ giữ nguyên.

---

## Điểm mới của v2.40.0: sổ thiết bị xếp thành cây

Trước đây màn **Danh sách** trộn nhiều cách xếp vào một chỗ: hai nút khối, một dãy chip nhóm cuộn ngang (trên máy tính bị cắt mất chip cuối), rồi lưới chuyền và các nhóm nằm lẫn nhau. Nay sổ thiết bị đi đúng một đường từ trên xuống.

| Tầng | Thiết bị sản xuất 生产设备 | Thiết bị phụ trợ 辅助设备 |
|---|---|---|
| 1 | Khối | Khối |
| 2 | Chuyền sản xuất (VKY01, VKY02…) | Nhóm (cáp điện, quạt gió, khí nén…) |
| 3 | Nhóm máy trong chuyền (máy đóng gói, máy in phun, tủ điện…) | Từng máy |
| 4 | Từng máy | — |

- **Hai khối đổi tên** cho đúng cách gọi trong nhà máy: *Thiết bị chuyền sản xuất* → **Thiết bị sản xuất**, *Thiết bị hậu công đoạn* → **Thiết bị phụ trợ**. Mã khối trong Google Sheet giữ nguyên `SX` / `HCD`, không phải sửa dữ liệu cũ.
- **Dãy chip nhóm đã bỏ.** Nhóm giờ là một tầng trong cây, mỗi nhóm một dòng gập có số lượng, bấm mới xổ máy ra — không còn chip nào bị cắt ở mép phải.
- **Trong một chuyền, máy gom theo nhóm.** Chuyền có từ 4 máy trở lên thì hiện tiêu đề nhóm (Máy đóng gói, Máy in phun, Tủ điện…) rồi mới tới máy; chuyền ít máy vẫn để phẳng cho đỡ rườm rà.
- **Bản ghi gộp mở ra xem từng cái.** Quạt gió và máy keo gộp theo chuyền, bấm vào một bản ghi là ra bảng *Danh sách chi tiết* liệt kê từng quạt, từng máy keo kèm model và công suất.
- **Gõ tìm thì bỏ cây**, ra thẳng kết quả phẳng như cũ. Ba chip cảnh báo (Ngừng dùng, Trùng với chuyền, Cần kiểm tra) giữ nguyên.

Nâng cấp: máy chủ chỉ đổi tên hiển thị của hai khối, không đổi cấu trúc bảng.

---

## Điểm mới của v2.38.0: ô chọn thiết bị mới và phân quyền theo từng tài khoản

### Chọn thiết bị: lọc theo loại và gõ tìm

Nhập xong bộ thiết bị thì danh sách xổ xuống lên gần 240 dòng, trên điện thoại cuộn không nổi. Nay mọi chỗ cần chọn máy — **ghi việc, ghi sửa chữa, việc lặp lại, nghiệm thu, kiểm định** — đều dùng chung một hộp chọn:

- **Ô Loại thiết bị**: xổ ra từng loại kèm số lượng, gom theo hai khối *Chuyền sản xuất* / *Hậu công đoạn*, thêm mục *Chuyền sản xuất (máy chính)* ở đầu. Chọn "Máy hút bụi (13)" là danh sách rút còn 13 máy.
- **Ô gõ tìm**: gõ `17` ra chuyền 17, `M020` ra đúng máy, `hut bui` không dấu vẫn ra, gõ `吸尘` tiếng Trung cũng ra. Tìm được cả mã nhà máy (`VKY-BZ-17`) và vị trí.
- **Mục Gần đây**: thiết bị người đó vừa ghi việc hoặc vừa bảo dưỡng, hiện sẵn khi chưa chọn gì.
- Dòng nào **quá hạn bảo dưỡng** có thẻ đỏ ngay trong danh sách chọn.

## Điểm mới của v2.38.0: phân quyền xem theo từng tài khoản

Trước đây quyền gắn cứng theo ba vai trò (Quản trị / Quản lý / Kỹ thuật), không đặt riêng cho ai được. Nay **Quản trị → Người dùng → chọn một người** có thêm mục **Quyền xem dữ liệu thiết bị** với tám công tắc:

| Quyền | Mặc định Kỹ thuật |
|---|---|
| Xem thiết bị chuyền sản xuất | Bật |
| Xem thiết bị hậu công đoạn | Bật |
| Xem thông số kỹ thuật (kW, A, rpm…) | Bật |
| Xuất bảng tổng hợp thiết bị | Tắt |
| Sửa hồ sơ thiết bị | Tắt |
| Xem kho linh kiện và tồn | Bật |
| Xem báo cáo tháng | Tắt |
| Xem sổ kiểm định | Tắt |

- **Vai trò vẫn là mặc định**, công tắc chỉ đè lên khi cần. Mỗi dòng ghi rõ đang *Theo vai trò*, *Mở riêng* hay *Khoá riêng*, và có nút **Về đúng mặc định của vai trò**.
- **Khoá là khoá thật, không phải ẩn nút.** Khoá khối nào thì máy khối đó **không rời máy chủ**; khoá quyền xem thông số thì bảng thông số cũng không được gửi về máy. Có người gọi thẳng vào máy chủ cũng không lấy được.
- Đổi quyền xong, người đó **đăng nhập lại hoặc bấm Cập nhật** là có hiệu lực.

Nâng cấp: dán `Code.gs-v2.75.2.txt` → **Lưu** → **Quản lý triển khai** → **Phiên bản mới**. Trang `NguoiDung` tự thêm cột `Quyen`, để trống nghĩa là theo vai trò như cũ.

## Điểm mới của v2.37.0: sổ thiết bị tách khỏi bảo dưỡng, hai khối thiết bị, nhập / xuất Excel theo từng loại

### Danh sách chỉ còn là sổ thiết bị

Tab **Danh sách** trước đây lẫn cả phần nhắc bảo dưỡng: chip *Quá hạn / Hôm nay / Sắp đến* và các cột *Chu kỳ · Lần gần nhất · Hạn kế tiếp · Trạng thái · Xác nhận*. Tất cả đã chuyển hẳn sang tab **Bảo dưỡng**. Danh sách nay là sổ thiết bị thuần: **Mã · Thiết bị · Nhóm · Chuyền · Vị trí · Thông số · Tình trạng**.

Ở tab **Bảo dưỡng**, bấm thẳng vào ô đếm **Quá hạn / Hôm nay / Sắp đến** là hiện ngay danh sách máy đến kỳ, không nhảy sang tab khác nữa.

### Gom thành hai khối thiết bị

Thay dãy chip dài tám nhóm rời bằng **hai nút lớn**, chọn nút nào mới hiện nhóm con của nút đó:

| Khối | Gồm |
|---|---|
| **Thiết bị chuyền sản xuất** 生产线设备 | Dây chuyền, máy đóng gói, máy in phun, máy keo, dò kim loại, dán thùng, hàn miệng túi |
| **Thiết bị hậu công đoạn** 后道设备 | Quạt gió, hút bụi, đóng bao, khí nén, điều hòa, trạm điện, cáp điện, bơm PCCC, băm ép phế |

Máy nhập từ trước chưa khai khối thì app tự đoán theo tên nhóm, không để trống.

### Thông số kỹ thuật riêng theo từng loại

Mỗi máy có một bảng **Thông số kỹ thuật** lấy nguyên nhãn từ bảng tổng hợp của nhà máy — quạt gió có *Model động cơ · Dòng (A) · Công suất (kW) · Tốc độ (rpm) · Lưu lượng (m³/h) · Áp suất (Pa)*, máy nén khí có *Model · Công suất*, cáp điện có *Điểm xuất phát · Điểm đến · Độ dài · Tiết diện*. Không ép mọi loại vào một khuôn chung.

### Vị trí: ai đứng tại máy cũng sửa được

Trong hồ sơ máy, dòng **Vị trí** có nút **Sửa vị trí 修改位置**. Kỹ thuật thấy sai là sửa ngay tại chỗ, không cần quyền sửa hồ sơ máy và không phải báo Quản lý. Nhật ký ghi lại ai sửa, từ đâu sang đâu.

### Nhập và xuất Excel theo từng loại thiết bị

**Xuất** (Danh sách → Xuất Excel): liệt kê từng loại kèm số thiết bị, bấm loại nào ra **một file riêng của loại đó**, cột đúng như bảng tổng hợp của nhà máy.

**Nhập** (Danh sách → Nhập từ file): chọn file Excel của một loại.

- Cột bắt buộc duy nhất: **Tên thiết bị**. Các cột cố định khác: *Mã máy · Mã thiết bị (nhà máy) · Tên tiếng Trung · Khối · Nhóm · Chuyền · Vị trí · Chu kỳ bảo dưỡng*.
- **Mọi cột khác trong file đều thành một dòng thông số** — nên xuất ra, sửa trong Excel rồi nhập lại là khớp đúng, không mất cột nào.
- Để trống **Mã máy** thì app tự đánh mã mới; điền mã cũ thì app cập nhật đúng máy đó, không tạo trùng.
- Trước khi ghi, app **xem trước**: bao nhiêu thêm mới, bao nhiêu cập nhật, dòng nào bỏ qua và vì sao.
- Chu kỳ để trống: máy mới coi như **chỉ ghi sổ**, không nhắc bảo dưỡng (hợp với cáp điện, bình chứa khí); máy cũ giữ nguyên chu kỳ đang chạy.

Nâng cấp: dán `Code.gs-v2.75.2.txt` → **Lưu** → **Quản lý triển khai** → **Phiên bản mới**. Trang `May` tự thêm hai cột `Khoi` và `ThongSo`, dữ liệu cũ giữ nguyên.

## Điểm mới của v2.36.0: nút đồng bộ trên thanh trên cùng, gia hạn việc quá hạn, sửa nội dung việc đã xong

### Nút đồng bộ ở thanh trên cùng, màn nào cũng bấm được

Cạnh chip trạng thái **Đã đồng bộ** nay có thêm **nút tròn mũi tên quay**. Trước đây muốn tải lại dữ liệu phải về trang chủ bấm *Cập nhật*, hoặc vào Cá nhân; nay đang ở màn nào — chi tiết việc, kho, lịch trực, máy nén khí — bấm một cái là cập nhật ngay tại chỗ.

Bấm thì mũi tên quay suốt lúc đang tải và nút khoá lại để không bấm chồng. **Mũi tên đã sửa cho quay xuôi chiều kim đồng hồ** — biểu tượng cũ vẽ mũi tên ngược chiều nên nhìn như đang quay lùi.

### Gia hạn việc quá hạn ngay ở dòng việc

Trước đây việc quá hạn mà muốn cho thêm thời gian thì phải mở việc → **Sửa việc** → tìm ô hạn → đổi ngày → lưu. Nay **Quản lý / Admin** có nút **Gia hạn 延期** hiện ngay dưới mỗi dòng việc quá hạn, và cả trong màn chi tiết việc.

Bấm vào, hộp **Gia hạn thêm thời gian 延长期限** mở ra:

- **Hạn hiện tại** kèm thẻ *Quá N ngày* để biết đang trễ bao nhiêu.
- Mốc bấm nhanh **+1 ngày · +3 ngày · +7 ngày · Cuối tuần sau**, hoặc tự chọn ngày.
- Ô **Lý do gia hạn** (không bắt buộc) — gõ tiếng Việt, app tự dịch sang tiếng Trung như các ghi chú khác.

Nguyên tắc:

- **Chỉ nới hạn ra, không rút lại.** Hạn mới phải sau hạn cũ và không được trước hôm nay. Muốn rút hạn thì vẫn vào **Sửa việc** — rút hạn là sửa kế hoạch, cần làm có chủ ý.
- **Trạng thái việc không đổi.** Việc đang làm vẫn đang làm, không bị quay về chờ giao.
- **Nhật ký việc ghi rõ**: ai gia hạn, lúc nào, *từ 06/11/2026 sang 13/11/2026*, kèm lý do. Gia hạn nhiều lần thì nhật ký có nhiều dòng — cuối tháng soát lại biết việc nào bị dời mấy lần.
- **Kỹ thuật không gia hạn được** — không thấy nút.
- Mất mạng vẫn bấm được: việc vào hàng chờ gửi, hạn đổi ngay trên máy, có mạng thì tự gửi lên.

### Quản lý sửa lại nội dung nhân viên đã ghi khi xong việc

Trước đây việc đã đóng là **khoá hẳn** — nhân viên ghi thiếu, ghi sai máy hay sai chính tả thì không ai chữa được, muốn sửa chỉ còn cách xoá bản ghi rồi ghi lại. Nay **Quản lý / Admin** mở việc đã xong, bấm **Sửa nội dung đã xong 修改完成内容** là chữa được ngay:

| Sửa được | Không sửa ở đây |
|---|---|
| Tên việc, mô tả, bản dịch tiếng Trung | Linh kiện đã thay |
| Thiết bị, loại việc, mức ưu tiên | Ảnh trước / sau |
| **Kết quả** và bản dịch | |
| **Nguyên nhân hỏng** và bản dịch | |
| **Thời gian dừng máy** (giờ) | |
| Người làm, người phụ | |

- **Việc vẫn đóng**, không mở lại, không quay về chờ kiểm tra — số liệu báo cáo tháng cập nhật theo nội dung mới.
- **Nhật ký việc ghi ai sửa, sửa lúc nào** nên vẫn soát lại được.
- Sửa tên việc hay kết quả thì **bản dịch tiếng Trung tự dịch lại**; muốn tự gõ bản dịch thì sửa ngay ô bên dưới.
- **Để trống Kết quả thì không cho lưu** — bản ghi sửa chữa phải có kết quả.
- **Kỹ thuật không thấy nút này.**
- Riêng **linh kiện đã thay** thì không sửa ở đây, vì số lượng đã trừ vào kho. Muốn đổi linh kiện thì xoá bản ghi sửa chữa rồi ghi lại.

Không có bảng dữ liệu mới. Dán `Code.gs-v2.75.2.txt` → **Lưu** → **Quản lý triển khai** → **Phiên bản mới** là xong.

## Điểm mới của v2.35.0: nút Cập nhật, lọc hàng chưa khai tồn an toàn, xuất Excel theo tuần / tháng / năm

### Nút Cập nhật ở trang chủ

Ngay dưới lời chào có nút **Cập nhật 更新** kèm dòng *Cập nhật lúc · 更新于 10:03 08/11*. Trước đây muốn tải lại dữ liệu phải vào **Cá nhân → Tải lại dữ liệu**; nay bấm một cái ngay trang chủ, và nhìn là biết số liệu đang xem cũ hay mới.

Bấm vào thì **biểu tượng quay vòng** suốt lúc đang tải và nút khoá lại để không bấm chồng, tải xong thì thôi — mạng xưởng chậm vẫn biết app đang làm việc chứ không phải đơ. Nút *Tải lại dữ liệu* trong Cá nhân và trong màn Đồng bộ cũng quay như vậy.

### Kho: lọc hàng chưa khai tồn kho an toàn

Màn **Kho linh kiện** thêm chip lọc **Chưa có tồn an toàn 未设安全库存**. Đây là những hàng app *không nhắc được* khi sắp hết, nên cần khai cho đủ.

- **Hàng đang lắp trên máy xếp lên trước**, rồi hàng còn tồn, rồi phần còn lại — đúng thứ tự nên làm.
- Bấm vào một hàng là điền ngưỡng ngay trong hồ sơ hàng đó.
- Có lối tắt sang **Nhập cả loạt bằng file** cho ai muốn làm một lượt.
- Khai xong hàng nào thì hàng đó rời khỏi danh sách, số đếm giảm theo.

### Bảo dưỡng: xuất Excel theo tuần, tháng hoặc cả năm

Nút **Xuất Excel** ở màn Bảo dưỡng và Lịch sử nay hỏi khoảng thời gian trước:

| Chọn | Khoảng | Dùng khi |
|---|---|---|
| **Theo tuần** | Tuần đang xem (thứ Hai – Chủ nhật) | Họp giao ban đầu tuần |
| **Theo tháng** | Tháng đang xem | Báo cáo tháng |
| **Cả năm** | Cả năm | Kế hoạch năm, lưu hồ sơ |

Mỗi lựa chọn ghi sẵn **số lần đã làm** và **số kỳ trong lịch** của khoảng đó để chọn cho đúng. File ra vẫn đủ bốn phần như cũ — lịch tô màu, bảng nhắc nhở, lịch sử, linh kiện đã thay — nhưng **lọc đúng khoảng đã chọn**, kể cả số lần thay linh kiện. Khoảng ngắn thì cột ngày rộng ra cho dễ đọc; tên file ghi rõ `Lich-bao-duong_Tuan-2026-11-02_…`.

## Điểm mới của v2.34.0: đơn tăng ca in đúng mẫu giấy mới

Mẫu đơn công ty đổi sang **ĐƠN XIN TỰ NGUYỆN TĂNG CA · 自愿加班申请表**. Vẫn **mỗi người một đơn cho cả tuần** như trước — người A một đơn, người B một đơn — nhưng bố cục và các cột theo mẫu mới, mỗi dòng là một lượt tăng ca của người đó.

Đơn in ra đúng mẫu giấy:

- Đầu tờ: logo + tên công ty, *Ngày tăng ca 加班日期* ghi khoảng ngày (vd *Từ ngày 02/11 - 08/11*), *Bộ phận 部门：Sản xuất ( VKY........ - Ca... ....)* để điền tay, và đoạn cam kết tự nguyện song ngữ.
- Bảng **đúng 15 dòng** như giấy, 9 cột: TT · Mã số thẻ · Họ và tên (kèm **tên tiếng Trung**) · **KÝ TÊN** (để trống cho người ký) · Vị trí - Chức vụ · Từ · Đến · Số tiếng thực tế tăng ca · Ghi chú.
- Giờ viết kiểu **17h00**, số tiếng số nguyên viết **01 / 02**, cột Ghi chú ghi **ngày** của lượt đó (02/11).
- Cuối tờ: *Lý do xin tăng ca 申请加班原因* gom các lý do trong tờ, và **năm ô ký**: Lập biểu 制表 · Người xác nhận 审核人 · Trưởng bộ phận 部门经理 · Hành chính nhân sự 行政人事 · Phê duyệt 核准.
- Một người tăng ca quá 15 lượt trong tuần thì sang tờ sau, đánh *Tờ 1/2*.

**Quản lý bấm in một lần ra cả xấp**: mỗi người một tờ, xếp theo tên, ai tăng ca mấy ngày thì gom hết vào tờ của người đó. Có thanh chọn **Chỉ mình tôi** khi cần in lẻ. Nhân viên chỉ in được đơn của chính mình.

Vừa đúng một trang A4 dọc, in trực tiếp từ điện thoại hoặc máy tính.

**Logo công ty** lấy từ chính file mẫu đơn (vòng xoắn cam + chữ *Credible 可悦*), nhúng thẳng vào app dưới dạng ảnh nền nên in được cả khi mất mạng. Dấu hiệu vòng xoắn thay luôn biểu tượng cũ của app: màn đăng nhập, sidebar, và **icon ngoài màn hình chính điện thoại** (`src/icons/`). Logo trong file mẫu chỉ 439 × 140 px nên icon 512 px hơi mờ — có file logo to hơn thì thay vào `src/icons/` rồi build lại là nét.

## Điểm mới của v2.34.0: đối chiếu giờ trực với giờ tăng ca

Trực ca gần như toàn bộ là giờ tăng ca, nên **Tổng số ca** thêm bảng **Đối chiếu với tăng ca**: mỗi người một dòng, so **giờ trực** với **giờ tăng ca đã đăng ký của đúng những ngày có trực**.

| Cột | Nghĩa |
|---|---|
| Số giờ trực | Cộng theo giờ thật của từng lượt trực trong tháng |
| Tăng ca ngày trực | Giờ tăng ca đã đăng ký, chỉ tính những ngày người đó có trực |
| Lệch | Chip xanh *Khớp*, chip đỏ *Thiếu x h* (quên đăng ký), chip cam *Thừa x h* (đăng ký nhiều hơn giờ trực) |
| Tổng tăng ca tháng | Cả tháng, gồm cả tăng ca không phải ca trực — để đối chiếu với bảng lương |

Dưới bảng là danh sách **Ngày trực chưa đăng ký đủ tăng ca**: ghi rõ ai, ngày nào, khung giờ trực, đã đăng ký mấy tiếng và thiếu mấy tiếng. **Bấm vào một dòng là mở thẳng form tăng ca**, điền sẵn đúng người, đúng ngày và đúng khung giờ của ca trực hôm đó — chỉ việc kiểm lại rồi lưu.

File Excel lịch trực thêm sheet thứ tư **Doi chieu TC** với cùng số liệu, ô lệch tô đỏ / cam, kèm bảng chi tiết từng ngày thiếu.

Bảng này chỉ Quản lý và Quản trị thấy, vì tài khoản kỹ thuật chỉ nhận tăng ca của chính mình nên đối chiếu cả nhà máy sẽ sai.

## Điểm mới của v2.34.0: giờ trực theo từng người, Chủ nhật khung giờ riêng

Trước đây giờ trực bị gán cứng `17:00 – 19:30` khắp nơi. Thực tế có người trực **17:00–19:00**, có người **17:30–21:00**, còn Chủ nhật trực **07:30–17:00**. Nay **mỗi lượt trực có giờ riêng**.

- Màn **Xếp người trực**: mỗi người có ô **Từ** / **Đến**, app tính luôn số giờ của lượt đó.
- **Giờ mặc định** hiện ở đầu màn Lịch trực, có hai khung: **ngày thường** và **Chủ nhật**. Quản lý bấm *Sửa giờ mặc định* để đổi.
- Lượt nào để trống giờ thì **theo giờ mặc định của đúng ngày đó** — Chủ nhật tự lấy khung Chủ nhật. Đổi giờ mặc định thì các lượt đó đổi theo; lượt đã ghi giờ riêng giữ nguyên.
- **Tổng số ca** thêm cột **Số giờ trực**, cộng theo giờ thật của từng lượt chứ không nhân đều, nên ngày Chủ nhật 9,5 tiếng tính đúng 9,5 tiếng.
- Bảng chi tiết tuần hiện giờ của từng người; PDF in kèm giờ dưới mỗi tên; Excel kê giờ trong ô lịch và có cột số giờ ở sheet Tổng hợp.

Trang `LichTruc` thêm hai cột `Tu`, `Den`, tự thêm khi nâng cấp. Dữ liệu cũ giữ nguyên: lượt nào chưa ghi giờ thì chạy theo giờ mặc định như trước.

## Điểm mới của v2.33.0: bật mấy máy nén khí theo kế hoạch sản xuất

Mỗi chuyền sản xuất chạy thì dùng một lượng khí nén nhất định (m³/phút); một máy nén khí cấp được 27 m³/phút. Nay app cộng lượng khí của các chuyền chạy trong tuần rồi chia cho công suất một máy để ra **số máy cần bật**, và **khuyến nghị chạy đúng những máy nào**.

- **Thiết bị → Chuyền → Sửa** có ô **Lượng khí nén (m³/phút)**. Chuyền nào chưa khai thì app báo rõ chứ không tính bừa.
- **Máy nén khí → Sửa danh sách** có ô **Công suất (m³/phút)**, mặc định 27.
- **Máy nén khí → Lịch tuần** có khối *Chuyền sản xuất chạy tuần này*: số chuyền, tổng lượng khí, **số máy cần bật** và **phần trăm tải**. Nút *Chọn chuyền chạy* để tích chuyền nào chạy tuần đó, cộng lại ngay khi tích.
- Lịch tuần xếp **ít hơn** số cần thì chip đỏ, **nhiều hơn** thì chip cam gợi ý tắt bớt cho đỡ điện.
- Hộp **Đổi máy chạy** hiện luôn phép tính và gắn chip **Khuyến nghị** lên những máy nên chạy — máy ít giờ nhất kể từ lần bảo dưỡng trước, đủ số máy sản xuất cần, vẫn giữ luật mỗi ngày chỉ một máy biến tần. Nút *Tích theo khuyến nghị* chọn hết một lần.

Không cộng dự phòng: 88 m³/phút ÷ 27 = 3,26 → **4 máy**, tải 81 %. Phần trăm tải để người xếp tự cân chứ app không tự thêm máy.

Luật cũ *3 máy thường + 1 biến tần* nay chỉ là mặc định khi chưa khai lượng khí; khai rồi thì số máy chạy theo sản xuất, nhiều nhất vẫn là một máy biến tần.

## Điểm mới của v2.33.0: một ngày xếp được nhiều người trực

Trước đây mỗi ngày chỉ xếp **một** người trực (17:00–19:30), vì trang `LichTruc` mỗi ngày một dòng. Nay **mỗi người một dòng**, khoá là *Ngày + Người*, nên một ngày xếp được tới **6 người**, **mỗi người một nội dung trực riêng** như cũ.

| Chỗ | Trước | Nay |
|---|---|---|
| Màn xếp người trực | Một ô chọn người, một nội dung | Mỗi người một khối: chọn người, nội dung Việt, nội dung Trung. Nút **Thêm người trực** / **Bỏ người này** |
| Lịch tháng | Ô tô một màu, một tên | Ô **chia màu** theo từng người, kê đủ tên |
| Chi tiết tuần | Một dòng một người | Mỗi ngày liệt kê từng người kèm nội dung riêng, có chip *2 người* |
| Tổng số ca | Đếm ngày | Đếm **lượt trực**, nên ngày hai người tính cho cả hai |
| PDF, Excel | Một tên mỗi ô | Kê đủ tên; PDF mỗi tên một dải màu của người đó |
| Chép sang tuần sau | Chép một người | Chép đủ cả danh sách của từng ngày |

Hai người trực cùng ngày thường làm giống nhau nên có nút **Chép nội dung của người đầu**. Người đã xếp ở khối trên không chọn lại được ở khối dưới, tránh một người hai lượt trong cùng một ngày.

Trang `LichTruc` **không thêm cột nào**, dữ liệu cũ giữ nguyên: ngày nào đang một người thì vẫn một dòng như trước.

## Điểm mới của v2.32.1: máy nén khí — giờ chạy, mốc 3000 h và lịch luân phiên tuần

Sáu máy nén khí nhưng mỗi ngày chỉ chạy **3 máy thường + 1 máy biến tần** (máy 3 và máy 6 có biến tần, chỉ chạy một trong hai). Bảo dưỡng không tính theo ngày mà theo **số giờ chạy**, nên app có màn riêng ở menu **Việc hằng ngày → Máy nén khí**.

### Ba tab

| Tab | Dùng để |
|---|---|
| **Giờ chạy** | Thẻ từng máy: số giờ trên đồng hồ, giờ kể từ lần bảo dưỡng trước, vạch tiến độ tới mốc, ngày dự kiến tới hạn |
| **Lịch tuần** | Máy nào chạy tuần này, đổi máy, bấm *Gợi ý xếp lịch* để app xếp luân phiên |
| **Tổng hợp tháng** | Giờ chạy từng máy trong tháng, nhật ký ghi giờ, xuất Excel hai sheet |

### Giờ chạy và mốc bảo dưỡng

- Đồng hồ giờ là **số cộng dồn**: ghi thấp hơn lần trước, hoặc cao hơn lần ghi sau, máy chủ chặn và nói rõ lần ghi nào đang vướng.
- Mốc chính mặc định **3000 h**, sửa được cho từng máy. Còn ≤ 200 h thì chip cam *Sắp đến hạn*, quá mốc thì chip đỏ *Quá hạn bảo dưỡng*.
- Ngoài mốc chính, mỗi máy có **mốc phụ** theo giờ (thay dầu 3000 h, thay lọc khí 2000 h, thay lọc tách dầu 6000 h…). Mỗi mốc đếm riêng.
- Bảo dưỡng xong thì ghi giờ kèm tích **"Lần này có bảo dưỡng"**: app lấy số giờ vừa ghi làm mốc mới và đếm lại từ 0. Tích thêm mốc phụ nào đã làm thì riêng mốc đó tính lại, mốc chưa làm giữ nguyên.
- **Ngày dự kiến tới hạn** tính từ giờ chạy bình quân mỗi ngày của 8 tuần gần nhất, nên càng ghi đều càng đúng.

### Lịch luân phiên tuần

- Quản lý xếp máy chạy từng tuần; **kỹ thuật cũng đổi được** khi máy hỏng hay đổi ca, nên ghi luôn số giờ của máy lúc đổi.
- App chặn xếp sai: quá 3 máy thường hoặc quá 1 máy biến tần đều không lưu.
- **Gợi ý xếp lịch**: chọn máy ít giờ nhất kể từ lần bảo dưỡng trước, máy tuần trước đã chạy xếp sau — để các máy mòn đều và không dồn bảo dưỡng vào cùng một tuần.
- Đổi máy xong, app **mời ghi luôn số giờ** của đúng những máy vừa đổi vào / đổi ra, nên giờ chạy từng máy không bị lệch.

### Không phải gõ lại danh sách máy

Sáu máy nén khí **đã có sẵn** trong sổ điện (sáu công tơ nhánh *Máy nén khí số 1…6*), còn danh mục máy thì chỉ có một mã `M038` *Phòng máy nén khí*. Giờ chạy phải tính cho **từng máy** nên danh sách máy nén khí để riêng — nhưng không bắt gõ lại: màn **Sửa danh sách máy nén khí** có nút **Lấy từ danh sách có sẵn**, quét cả danh mục máy lẫn danh sách công tơ nhánh, tách sẵn tên Việt và tên Trung (`Máy nén khí số 1 · 空压机1号`) và điền sẵn mã công tơ. Việc còn lại chỉ là tích máy nào chạy biến tần và điền số giờ lúc bảo dưỡng gần nhất. Máy đã có trong danh sách thì không gợi ý lấy lại.

### Mỗi máy một mã máy riêng trong danh mục

Nút **Tạo mã máy trong danh mục** tạo cho mỗi máy nén khí một mã máy riêng (`M041`…`M046`) rồi nối mã lại. Tên tiếng Trung sang cột *tên phụ*, nhóm, vị trí, chu kỳ ngày và nội dung bảo dưỡng lấy theo `Phòng máy nén khí` có sẵn — sửa lại được trong hồ sơ từng máy. Từ đó **mỗi máy có hồ sơ riêng, tem QR riêng, tài liệu riêng và lịch bảo dưỡng theo ngày riêng**; giờ chạy vẫn đếm ở màn Máy nén khí.

Máy nào trong danh mục đã trùng tên thì **nối vào mã đó**, không tạo mã trùng. Bấm lần nữa khi máy nào cũng có mã thì báo `DU_MA_MAY` chứ không tạo thêm.

Ba trang mới trên Google Sheet: `MayNen` (danh sách máy), `GioChay` (từng lần ghi giờ), `LichMNK` (máy chạy từng tuần). Bỏ một máy khỏi danh sách là **đánh dấu ngừng**, giờ chạy đã ghi vẫn còn.

### Thêm tài liệu ngay từ màn tra cứu

Trước đây chỉ thêm tài liệu được trong hồ sơ từng máy, vào **Tài liệu thiết bị → Tài liệu máy** thì không thấy nút nào. Nay màn đó có nút **Thêm tài liệu mới**: chọn máy trước, rồi tải tệp lên, chụp ảnh hoặc dán liên kết Drive.

## Điểm mới của v2.31.0: sổ kiểm định nhận thêm áp kế, van an toàn, dụng cụ an toàn điện

Trước đây sổ kiểm định có 17 loại thiết bị, đủ cho nhóm nghiêm ngặt của Bộ LĐ-TB&XH nhưng thiếu đúng những thứ nhà máy phải kiểm định hằng năm. Nay thêm **ba loại**:

| Loại | Chu kỳ thường gặp | Nghiêm ngặt |
|---|---|---|
| **Van an toàn** · 安全阀 | 12 tháng | có |
| **Áp kế** · 压力表 | 12 tháng | không |
| **Dụng cụ an toàn điện** · 电气安全用具 | **6 tháng** | không |

*Dụng cụ an toàn điện* gộp chung găng tay cao su cách điện, ủng cách điện, thảm cách điện, sào tiếp địa và bút thử điện — mỗi thứ chu kỳ khác nhau nên chu kỳ sửa được cho từng cái.

### Hai trường mới: Số tem và Thuộc thiết bị

- **Số tem kiểm định** — số in trên tem dán ở thiết bị (`B06100`, `24B 09180`, `01A; 01B`). Thợ đọc tem ngoài xưởng là tra ra ngay hồ sơ, không phải nhớ số chế tạo.
- **Thuộc thiết bị** — số hiệu thiết bị mẹ. Áp kế và van an toàn ghi rõ gắn trên bình chứa khí nén nào, nên tra ngược được *bình này có mấy van, cái nào hết hạn*.

Cả hai có trong form, hồ sơ thiết bị, **file mẫu để nhập** và **file xuất Excel**. Trang `KiemDinh` tự thêm hai cột `SoTem`, `ThuocTB` khi nâng cấp; dữ liệu cũ giữ nguyên.

### Tổng hợp kiểm định

Chế độ thứ ba ở màn **Kiểm định thiết bị**: bốn ô đếm nhanh (quá hạn · sắp đến hạn · hạn kế tiếp · chưa kiểm định), bảng **theo loại × tình trạng** có dòng *Cộng*, và biểu đồ **mười hai tháng tới** đếm số lượt phải kiểm định từng tháng — gồm cả kỳ dự kiến tính theo chu kỳ. Dùng để dự trù chi phí và đặt lịch với đơn vị kiểm định.

### Sửa: nhập nhiều đợt kiểm định trong một file làm hỏng cả lần nhập

Một thiết bị có thể có nhiều dòng trong file — mỗi đợt kiểm định một dòng — để nạp đủ lịch sử trong một lần. Nhưng thiết bị **vừa được thêm ở dòng trên** chưa có số dòng trong trang tính, nên dòng dưới của chính nó gọi hàm sửa với số dòng rỗng và **hỏng toàn bộ lần nhập** (`Cannot set properties of undefined`).

Nay gom thay đổi của từng thiết bị rồi **ghi một lần** sau khi duyệt hết file — vừa đúng, vừa nhanh hơn vì mỗi thiết bị chỉ ghi một lượt. Số đếm *thêm / cập nhật* cũng tính theo thiết bị chứ không theo dòng.

### Lịch kiểm định cả năm, kiểu bảng bảo dưỡng

Màn **Kiểm định thiết bị** thêm hai chế độ: **Danh sách** (như cũ) và **Lịch năm**.

Lịch năm dựng đúng kiểu bảng bảo dưỡng: mỗi thiết bị một dòng, **mười hai cột tháng**, thiết bị gom theo loại. Mỗi ô vuông là một ngày trong tháng đó, bấm vào là mở hồ sơ:

| Màu ô | Nghĩa |
|---|---|
| 🟩 Xanh lá | **Đã kiểm định** — ngày thực tế lấy từ lịch sử |
| 🟥 Đỏ | **Quá hạn** — hạn đã qua mà chưa kiểm định lại, hoặc lần đó không đạt |
| 🟧 Cam | **Sắp đến hạn** — còn trong 30 ngày |
| 🟦 Xanh dương nhạt | **Hạn kế tiếp** — còn xa |
| ⬜ Viền trống | **Kỳ dự kiến** — app tự cộng chu kỳ để xếp lịch các năm sau, chưa phải lịch chốt |

Cột tháng hiện tại tô nền vàng. Bấm mũi tên đổi năm: lùi lại xem các lần đã kiểm định, tiến lên xem kỳ phải làm — dùng để lên kế hoạch và dự trù chi phí cho năm sau.

Chỉ hiện thiết bị **có mốc trong năm đang xem**, nên bảng không đầy ô trống. Chip lọc phía trên vẫn áp dụng: chọn *Quá hạn* rồi mở Lịch năm là ra đúng những thứ phải gọi đơn vị kiểm định.

### Xuất Excel: lần kiểm định trước, kỳ kế tiếp, quá hạn tô đỏ

Nút **Xuất Excel sổ kiểm định** nay cho file **hai sheet**:

**Sheet `Kiem dinh`** — mỗi thiết bị một dòng, cột gộp thành bốn cụm có màu tiêu đề riêng:

| Cụm | Cột |
|---|---|
| **Hồ sơ thiết bị** | Tên · Loại · Nghiêm ngặt · Mã máy · Số hiệu · Thuộc thiết bị · Nhà SX · Năm SX · Thông số · Vị trí · Chu kỳ |
| **Lần kiểm định trước** | Ngày · Đơn vị · Số giấy · Kết quả |
| **Lần kiểm định gần nhất** | Ngày · Đơn vị · Số giấy · Số tem · Kết quả |
| **Kỳ kiểm định kế tiếp** | Hạn · **Còn lại (ngày)** · Tình trạng |

Ba ô của cụm cuối **tự tô màu**: đỏ khi *quá hạn*, cam khi *sắp hết hạn* (trong 30 ngày), xanh khi *còn hạn*, xám khi *chưa kiểm định*. Cột *Còn lại* là **số**, âm là đã quá hạn — lọc và sắp xếp được ngay trong Excel.

**Sheet `Lich su`** — **mỗi lần kiểm định một dòng**: thiết bị, số hiệu, thuộc thiết bị, lần thứ mấy, ngày, hạn, đơn vị, số giấy, kết quả, ghi chú. Dùng để đối chiếu cả quá trình, không chỉ lần đang có hiệu lực.

Ghi một lần kiểm định mới nay nhập được **số tem mới** — tem cũ nằm lại trong lịch sử, tem mới thành tem đang dán trên thiết bị.

### Sửa: tiêu đề cột Excel dính chữ "undefined"

Các khoá tiêu đề cột của sổ kiểm định viết gộp hai thứ tiếng vào một vế (`'Tên thiết bị · 设备名称'`) trong khi hàm ghép song ngữ chờ hai vế, nên mọi tiêu đề trong file xuất ra đều kết thúc bằng *" · undefined"*. Nay tách đúng hai vế, và hàm ghép cũng chịu được khoá chỉ có một vế.

### Sửa: nhãn song ngữ bị ngắt giữa chữ Hán

Bảng nhãn – giá trị ở hồ sơ thiết bị để tên Việt và tên Trung cùng một dòng, nên nhãn dài bị cắt giữa chừng (*设备类 别*, *编 号/序列号*). Nay tên Trung xuống dòng riêng, như mọi chỗ khác trong app.

## Điểm mới của v2.31.0: lịch trực và phân ca xem theo tháng, điểm màu theo người

### Lịch trực giờ là lịch tháng, mỗi người một màu

Màn **Lịch trực** trước là danh sách bảy ngày của một tuần kèm nội dung trực. Nay là **lịch tháng** đúng kiểu lịch treo tường: bảy cột từ thứ Hai đến Chủ nhật, mỗi ngày một ô, ngày nào đã xếp thì tô **màu riêng của người trực** và ghi tên gọi. Dưới lịch là **chú thích màu**: ô màu – tên Việt – tên Trung – số ngày trong tháng. Ngày hôm nay có viền xanh, ngày của chính mình có viền xanh lá nét đứt.

Mục đích là mở ra thấy ngay **ai trực ngày nào**, nên **bỏ hẳn phần nội dung trực**. Ô xếp người trực chỉ còn một việc: chọn người (hoặc bỏ trống). Không còn ô nội dung tiếng Việt, ô nội dung tiếng Trung và phần tự dịch.

Màu lấy theo thứ tự trong danh sách nhân viên nên **tháng nào cũng giữ nguyên một màu cho một người**. Mười màu nền nhạt, chữ đậm cùng tông, đọc được cả chế độ sáng và tối.

> Nội dung trực đã nhập trước đây vẫn còn nguyên trong trang `LichTruc` của Google Sheet, chỉ là app không hiện nữa. Không mất dữ liệu.

**Chép lịch sang tuần sau** vẫn còn, nay chọn **tuần nguồn** trong tháng đang xem rồi chọn số tuần muốn chép.

Pill đếm ngày chưa xếp chỉ tính **từ hôm nay trở đi** (*Còn 5 ngày chưa xếp*), không kêu vì những ngày đã trôi qua. Xem lại tháng cũ thì đếm cả tháng.

Bảng màu có **mười màu**. Nếu trong một tháng hai người rơi vào cùng một màu thì app tự đẩy người sau sang màu còn trống, nên trong cùng một lịch không bao giờ có hai ô giống hệt nhau.

### Phân công ca trực cũng xem theo tháng

Màn **Phân công ca trực** trước mở ra là bảng giấy của một tuần. Nay mở ra là **bảng cả tháng**: mỗi tuần một dòng, bốn cột *Sản xuất ca ngày – ca đêm* và *Kho ngũ kim ca ngày – ca đêm*, mỗi ô **tô màu theo người** kèm tên gọi và số điện thoại. Tuần hiện tại có viền xanh. Dưới bảng là chú thích màu: ai giữ mấy tuần ca ngày, mấy tuần ca đêm trong tháng.

Người trực ca là **danh sách riêng** (trang `NguoiTruc`), không phải tài khoản app, nên màu lấy theo thứ tự trong danh sách đó — độc lập với màu của lịch trực.

Bấm vào **ô tuần** mở **bảng một tuần** đúng mẫu giấy như cũ, vẫn **In bảng**, **Xếp luân phiên** và xem **thứ tự luân phiên theo cặp**. Bấm thẳng vào **một ô ca** ngay trên bảng tháng thì đổi được người của tuần đó.

### Xuất PDF để dán bảng tin

Nút **Xuất PDF lịch tháng** (và **Xuất PDF bảng tháng** ở phân ca) mở hộp thoại in; chọn *Lưu thành PDF* (iPhone: Chia sẻ → Lưu vào Tệp) là có một tờ **A4 một trang** đúng màu như trên app, song ngữ, có chỗ ký *Người lập* và *Quản lý bộ phận*. Tháng nào có 6 dòng tuần vẫn gọn một trang.

### Xuất Excel cả tháng

Nút **Xuất Excel cả tháng** ở màn **Lịch trực** và màn **Tổng số ca**. File `Lich-truc_2026-10.xlsx` gồm ba sheet:

| Sheet | Nội dung |
|---|---|
| **Lich truc** | Lịch tháng bảy cột thứ Hai → Chủ nhật, ô ngày tô đúng màu người trực kèm tên Việt – Trung. Dưới là dòng *Số ngày đã xếp* và bảng chú thích màu. |
| **Phan ca truc** | Mỗi tuần một dòng, ô **tô đúng màu người trực** như trên app, kèm tên tiếng Trung và số điện thoại. Tuần gối tháng vẫn lấy vào. |
| **Tong hop** | Mỗi người một dòng: số ngày trực, trong đó bao nhiêu ngày Chủ nhật, có dòng *Cộng*. Bên dưới là bảng người trực ca tô màu: giữ ca ngày / ca đêm bao nhiêu tuần trong tháng. |

Tiêu đề song ngữ Việt – Trung, kẻ khung, khoá dòng tiêu đề, in vừa một trang ngang A4. Mở màn Lịch trực ở tháng nào thì xuất đúng tháng đó.

Không đổi gì ở máy chủ — dán `Code.gs-v2.75.2.txt` chỉ để số phiên bản khớp.

## Sửa lỗi ở v2.30.1: vỡ bố cục khi nhãn dài

Bảng **nhãn – giá trị** (`.kv`) để cột nhãn tự giãn theo nội dung. Nhãn song ngữ dài — ví dụ *Thông số (tải trọng, áp suất, dung tích…) 参数（载重、压力、容积…）* — kéo cột nhãn chiếm gần hết bề ngang, cột giá trị còn đúng **một ký tự**, chữ rơi dọc từng chữ một. Màn hồ sơ thiết bị kiểm định dài tới 8810 px.

Nay cột nhãn vừa nội dung nhưng **không quá 40 % bề ngang**, cột giá trị luôn co giãn được. Màn đó còn 2636 px và đọc bình thường. Sửa ở `.kv` nên mọi màn dùng bảng nhãn – giá trị đều được (hồ sơ máy, chi tiết linh kiện, tăng ca, kiểm định…).

## Điểm mới của v2.30.0: nhập sổ kiểm định từ Excel

Ở màn **Kiểm định thiết bị** thêm hai nút: **Tải file mẫu** và **Nhập từ Excel** — giống cách nhập tồn kho an toàn.

Cột nhận được: *Tên thiết bị · Loại · Số hiệu · Nhà sản xuất · Năm sản xuất · Thông số · Vị trí · Mã máy · Nghiêm ngặt · Chu kỳ · Đơn vị kiểm định · Số giấy chứng nhận · Ngày kiểm định · Hạn kiểm định · Kết quả · Ghi chú*. Tiêu đề cột nhận nhiều cách viết (vd *Số hiệu*, *Serial*, *Số chế tạo*); ngày nhận cả `dd/mm/yyyy`, `yyyy-mm-dd` lẫn ô ngày của Excel.

**Ghép theo Số hiệu** trong cùng một loại: thiết bị đã có thì cập nhật, chưa có thì thêm. Dòng nào có *Ngày kiểm định* và *Đơn vị kiểm định* thì **ghi luôn một lần kiểm định** và tự tính hạn theo chu kỳ.

Nhập lại đúng file đó **không nhân đôi** thiết bị và **không ghi trùng** lần kiểm định (so theo ngày + số giấy). Giấy mới hơn thì thay giấy đang hiệu lực, giấy cũ lùi vào lịch sử. Dòng thiếu tên hoặc loại lạ thì bỏ qua và báo số dòng đã bỏ, không làm hỏng cả file.

File mẫu chưa điền dòng nào thì app báo đúng lý do (*chưa có dòng*), không báo nhầm là thiếu cột.

## Điểm mới của v2.29.0: nghiệm thu động cơ, quạt gió gửi sửa ngoài

Mục **Nghiệm thu sửa chữa** mới, mở từ màn **Công việc** (cạnh *Ghi sửa chữa*) hoặc từ menu nhóm *Việc hằng ngày*. Dựng theo đúng hai biên bản giấy của nhà máy.

### Hai phần tách riêng, chung một số biên bản

| | Trước khi sửa chữa | Sau khi sửa chữa |
|---|---|---|
| Thông tin chung | 10 ô (vị trí, công suất, thời điểm sự cố, đơn vị nhận sửa, điện áp và dòng định mức) | 8 ô (thời gian hoàn thành, nội dung sửa, linh kiện đã thay) |
| Động cơ | 6 mục, cách điện **≥ 1 MΩ** | 7 mục, cách điện **≥ 5 MΩ**, dòng không tải **A/B/C**, nhiệt độ, độ rung |
| Quạt gió | 4 mục | 6 mục, có **lưu lượng (m³/h)**, **áp suất (Pa)**, chạy thử ≥ 30 phút |
| Kết luận | — | **Đạt** / **Chưa đạt** |
| Ký xác nhận | 3 người | 4 người |

Thợ bấm **Đạt 合格** hoặc **Không đạt 不合格** cho từng mục; mục nào có số đo thì có ô riêng kèm sẵn đơn vị. Ghi phần *sau* **không đụng tới** phần *trước* đã ghi — hai người ghi hai lúc khác nhau cũng không đạp lên nhau.

### Số biên bản máy chủ tự đánh

`BBNT` + năm.tháng.ngày + `/` số thứ tự trong ngày — ví dụ **BBNT2026.10.08/3**. Máy chủ đếm nên **không trùng**, kể cả hai người lập cùng lúc. Đổi ngày lập thì số tự đánh lại theo ngày mới.

### In ra PDF

Bấm **In / Lưu PDF** rồi chọn *Lưu dưới dạng PDF* trong hộp thoại in — giống hệt cách in đơn tăng ca. Tờ in đúng mẫu giấy: bảng kiểm năm cột, ô đánh giá ☑ / ☒, khung ký tên.

**Thông số in kèm đơn vị**: công suất ra `7,5 kW`, điện áp `380 V`, dòng `15,2 A`, cách điện `0,4 MΩ`, lưu lượng `3200 m³/h`, áp suất `450 Pa`. Ai đã gõ sẵn đơn vị thì app không thêm lần nữa. Tên thiết bị, mã máy và đơn vị sửa ghi ở đầu biên bản tự điền xuống bảng.

### Ai dùng được

**Kỹ thuật lập và ghi được** — họ là người cầm đồng hồ đo — nhưng chỉ sửa biên bản mình lập. **Quản lý và Quản trị** sửa và xoá được mọi biên bản. Giống hệt cách *Ghi sửa chữa* đang chạy.

Trang mới `NghiemThu`, tự tạo khi nâng cấp.

## Điểm mới của v2.28.0: chỉ Quản lý ghi việc

Trước đây kỹ thuật cũng **ghi việc** được (việc vào *Chờ giao*, hoặc tự nhận luôn bằng ô *tôi tự làm*). Nay **chỉ Quản lý và Quản trị ghi việc để giao cho nhân viên**.

| | Quản lý · Quản trị | Kỹ thuật |
|---|---|---|
| Ghi việc mới, sửa việc | ✅ | ❌ |
| Giao việc, giao nhiều việc một lúc | ✅ | ❌ |
| Làm việc được giao (xong, tạm hoãn) | ✅ | ✅ |
| **Ghi sửa chữa** (ghi lại việc mình đã sửa) | ✅ | ✅ |
| Xác nhận bảo dưỡng, ghi số điện / nước, tăng ca | ✅ | ✅ |

Quyền mới `ghiviec` (chỉ `admin`, `quanly`) gác hành động `saveTask`; **máy chủ chặn chứ không chỉ ẩn nút**, nên app bản cũ trên máy ai chưa tải lại cũng không ghi được.

Trên app, tài khoản kỹ thuật mất: ô **Ghi việc** ở trang chủ, nút **Ghi việc** ở màn Công việc, nút **Ghi việc cho máy này** trong hồ sơ thiết bị, và link **Sửa việc**. Màn Ghi việc cũng không mở được kể cả gõ thẳng địa chỉ.

### Kỹ thuật báo việc bằng gì

Vẫn còn nguyên **Ghi sửa chữa** — ghi lại sự cố đã xử lý kèm nguyên nhân, kết quả, linh kiện đã thay và giờ dừng máy, **ghi được cả khi mất mạng**. Bản ghi này nằm ở **Lịch sử sửa chữa**, không lẫn vào danh sách Công việc.

Lưu ý: sau thay đổi này, kỹ thuật **không còn đường tự báo một việc cần làm** trong app (trước đây ghi việc rồi để *Chờ giao*). Việc cần làm phải báo Quản lý để Quản lý ghi và giao.

## Điểm mới của v2.27.0: gộp mục Tài liệu thiết bị

**Tra lỗi** tách khỏi *Tính toán TB* và gộp cùng **Sơ đồ đấu** và **Tài liệu máy** thành một mục **Tài liệu thiết bị** — ba thứ cùng trả lời một câu hỏi: *máy này đấu sao, lỗi này là gì, manual đâu.*

| Trước | Sau |
|---|---|
| Tính toán TB có 5 tab (4 bài tính + Tra lỗi) | Tính toán TB còn **4 bài tính** |
| Sơ đồ đấu — một dòng menu riêng | **Tài liệu thiết bị**: Tra lỗi · Sơ đồ đấu · Tài liệu máy |
| Tài liệu máy — một dòng menu riêng | |

Nhóm *Tra cứu · Công cụ* còn **3 dòng**: Kiểm định thiết bị · Tài liệu thiết bị · Tính toán TB — đúng quy tắc đặt ở bản 2.25: *màn nào đã có tab bên trong thì chỉ một dòng ở menu.*

Nút **Tài liệu của dòng này** trong tab Sơ đồ đấu giờ không nhảy sang màn khác nữa mà **chuyển thẳng sang tab Tài liệu máy** ngay trong màn, với từ khoá dòng máy đã lọc sẵn.

Phần **nối thư mục Drive và quét tài liệu** vẫn ở *Cá nhân → Quản trị → Tài liệu* vì đó là việc cài đặt một lần, không phải tra cứu hằng ngày.

## Điểm mới của v2.26.0: mã lỗi Inovance và màn Sơ đồ đấu

Cả hai chỉ **Quản lý và Quản trị** dùng được, như phần Tính toán TB.

### Thêm mã lỗi Inovance — bảng tra lên 142 mã

| Hãng | Dòng | Số mã |
|---|---|---|
| Mitsubishi | Biến tần FR-E700/D700/A700/F700 · Servo MR-J4/MR-JE | 74 |
| **Inovance** | **Biến tần MD200/MD280/MD290/MD310/MD380/MD500/MD520** · **Servo SV660/SV620/IS620** | **68** |

Biến tần Inovance: `Err01`–`Err51` (bảo vệ khối nghịch lưu, quá dòng/quá áp theo từng giai đoạn, thấp áp, quá tải, mất pha, quá nhiệt, chạm đất, lỗi truyền thông, encoder, mất tải, vượt tốc…). Servo Inovance: `Er.101`–`Er.950` (quá dòng, chạm đất, sai thứ tự pha, quá áp/thấp áp, vượt tốc, quá tải, pin encoder, sai lệch vị trí…).

Chip lọc đổi từ *Biến tần / Servo* sang **Mitsubishi / Inovance**; mỗi thẻ kết quả ghi rõ hãng, dòng máy và loại thiết bị. Tìm vẫn bỏ qua dấu chấm, gạch và khoảng trắng: `err 09` ra **Err09**, `er740` ra **Er.740**.

### Màn Sơ đồ đấu

Bốn dòng máy: **Mitsubishi FR**, **Mitsubishi MR-J4**, **Inovance MD**, **Inovance SV660/IS620**. Mỗi dòng có:

- **Mạch động lực** — tên đầu cốt in trên máy và chức năng (R/S/T, U/V/W, P/+ – PR, (+) – PB, L11/L21, L1C/L2C, cầu nối điện trở hãm, cuộn kháng…).
- **Mạch điều khiển** — tên chân điều khiển (STF/STR/SD/PC/10/2/5/4/AM, DI1–DI5/COM/+24V/OP/AI/AO/TA-TB-TC/485…).
- **Giắc cắm** — CN1/CN2/CN3/CN8/CNP… dùng vào việc gì.
- **Dễ sai chỗ này** — những lỗi đấu nối hay gặp: đấu nhầm nguồn vào U/V/W, quên tháo cầu nối khi lắp điện trở hãm hoặc cuộn kháng, quên bật AU khi dùng 4–20mA, quên tháo cầu nối +24V–OP khi dùng nguồn ngoài, thay pin encoder lúc mất nguồn…
- Nút **Tài liệu của dòng này** → mở thẳng mục Tài liệu đã lọc sẵn theo dòng máy.

Trên đầu màn có cảnh báo cố định: *cắt nguồn và chờ đèn CHARGE tắt hẳn mới được mở tủ hay chạm vào đầu cốt*.

**App cố ý KHÔNG vẽ lại sơ đồ của hãng và KHÔNG ghi số chân của các giắc.** Số chân khác nhau theo từng đời máy, ghi sai là hỏng thiết bị hoặc gây tai nạn. Màn này là bảng tên đầu cốt để tra nhanh tại máy; sơ đồ thật thì tải trang manual của hãng lên mục **Tài liệu → nhóm Bản vẽ**, nút trên màn mở thẳng tới đó.

## Điểm mới của v2.25.0: sắp xếp lại menu

Menu cũ là **11 mục phẳng** ngang hàng nhau, và riêng mục *Thiết bị* gánh tới **20 màn con**. Hai mục thêm ở bản 2.23 (Kiểm định, Tính toán TB) bị nhét vào đó vì không còn chỗ — dấu hiệu cấu trúc đã quá tải.

### Một quy tắc thay cho việc xếp hộp

> **Màn nào đã có tab bên trong thì chỉ được MỘT dòng ở menu.**

*Thiết bị · Bảo dưỡng · Lịch sử · Kho linh kiện* vốn là **bốn tab của cùng một màn**, nhưng menu cũ để chúng thành các mục riêng — bấm mục này lại thấy thanh tab của mục kia. Nay gộp về một dòng **Thiết bị**; vào trong đổi tab như cũ. Tương tự, *Nhắc hàng, Tồn kho an toàn, In tem QR, Phân ca trực, Tổng số ca* đều đã nằm trong màn của chúng nên bỏ khỏi menu.

### Kết quả: 11 mục → 5 nhóm, 9 dòng

| Nhóm | Dòng | Bên trong có sẵn |
|---|---|---|
| **Việc hằng ngày** | Công việc | Sửa chữa · Việc lặp lại · Báo cáo |
| | Thiết bị | Danh sách · Bảo dưỡng · Lịch sử · Kho linh kiện |
| **Điện · Nước** | Điện / Nước | Ghi số · Duyệt ngoại lệ · Tiền điện · Thông số |
| **Nhân sự** | Tăng ca | Đơn in · Tổng hợp tháng · Ca làm việc |
| | Lịch trực | Lịch tuần · Tổng số ca · Phân công ca trực |
| **Tra cứu · Công cụ** | Kiểm định · Tính toán TB · Tài liệu máy | |
| **Hệ thống** | Cá nhân | Quản trị · Người dùng · Báo tin · Sao lưu |

**Tài liệu máy** kéo từ *Cá nhân → Quản trị* ra ngoài — thợ tra suốt mà đang bị chôn ba lớp. **Quét QR** bỏ khỏi menu vì nút tròn giữa thanh tab đã là nó.

### Trên điện thoại và máy tính

Thanh tab: **Trang chủ · Công việc · [Quét] · Thiết bị · Thêm**. Bấm **Thêm** ra đúng năm nhóm trên, không phải nhớ chức năng nằm ở đâu.

Máy tính: sidebar vẫn thấy hết, có thêm tiêu đề phân nhóm. Đang xem *Bảo dưỡng*, *Lịch sử* hay *Kho* thì ô **Thiết bị** sáng, vì cùng một màn.

**Tài khoản kỹ thuật** tự gọn còn 4 nhóm / 6 dòng (không Thiết bị, không Kho, không Kiểm định, không Tính toán, không Tài liệu); ô thứ tư của thanh tab là **Bảo dưỡng** thay cho Thiết bị.

Giao diện (màu sắc, kiểu thẻ) **giữ nguyên** — bản này chỉ đổi cách sắp xếp.

## Điểm mới của v2.24.0: tra lỗi biến tần và servo Mitsubishi

Thêm tab **Tra lỗi** vào mục **Tính toán TB**. Gõ mã lỗi đang hiện trên màn hình thiết bị (hoặc từ khoá tiếng Việt như *quá dòng*, *quá nhiệt*) là ra ngay **tên lỗi song ngữ, nguyên nhân thường gặp và cách xử lý**.

Bảng tra sẵn gồm **74 mã**:

- **Biến tần Mitsubishi FR** (E700 · D700 · A700 · F700): E.OC1–OC3, E.OV1–OV3, E.THT, E.THM, E.FIN, E.IPF, E.UVT, E.ILF, E.LF, E.GF, E.OLT, E.OHT, E.PTC, E.BE, E.PE, E.PUE, E.RET, E.CPU, E.OPT, E.AIE, E.SAF, E.P24, E.CTE, và các cảnh báo OL, oL, TH, RB, FN, PS, Err, HOLD, LOCd.
- **Servo / driver Mitsubishi MR-J4 · MR-JE**: AL.10, 12, 13, 15, 16, 17, 1A, 20, 24, 25, 30, 31, 32, 33, 34, 35, 37, 42, 45, 46, 47, 50, 51, 52, 56, 63, 8A, 8E, 888, và các cảnh báo AL.90, 91, 92, 9F, E0, E1, E6, E9, EC.

Gõ gọn cũng ra: *al32* tìm được **AL.32**, *eoc1* tìm được **E.OC1** (app bỏ qua dấu chấm, gạch và khoảng trắng).

### Ba thứ app ghép thêm vào mỗi mã lỗi

1. **Ghi chú của nhà máy** — bấm *Thêm ghi chú* để ghi cách xử lý thực tế đã làm ở xưởng ("máy in phun VKY01: lần trước do quạt tủ hỏng, thay quạt là hết"). Ghi chú **tự dịch sang tiếng Trung**, lưu trên máy chủ (trang `MaLoi`), lần sau ai tra mã đó cũng thấy. Mã lỗi **chưa có trong bảng** cũng thêm được bằng đúng chỗ này.
2. **Đã gặp ở nhà máy** — app dò trong sổ sửa chữa và công việc xem mã lỗi đó từng xuất hiện chưa, liệt kê tối đa 5 lần gần nhất, bấm vào là mở thẳng phiếu cũ.
3. **Nhắc an toàn** cố định trên đầu màn: *cắt nguồn và chờ đèn CHARGE tắt hẳn mới được mở tủ hay chạm vào đầu cốt.*

Bảng tra soạn theo tài liệu Mitsubishi cho các dòng kể trên; mỗi đời máy có thể khác nên màn hình ghi rõ phải **đối chiếu manual đúng đời trước khi thao tác**.

## Điểm mới của v2.23.0: kiểm định thiết bị và tính toán TB

Hai mục mới, mở từ màn **Thiết bị**, **chỉ Quản lý và Quản trị** dùng được (kỹ thuật không thấy, máy chủ cũng chặn).

### Sổ kiểm định thiết bị · 设备检定

Sổ **riêng**, không phải danh mục máy — vì xe nâng, nồi hơi, bình chịu áp lực thường không nằm trong danh mục máy sản xuất. Thiết bị nào đã có trong danh mục thì **chọn mã máy để nối vào**, bấm là mở sang hồ sơ máy.

Mỗi thiết bị ghi: loại, số hiệu/serial, nhà sản xuất, năm sản xuất, thông số (tải trọng, áp suất, dung tích…), vị trí đặt, chu kỳ kiểm định, ngày khai báo sử dụng, ghi chú. Tên và ghi chú **tự dịch sang tiếng Trung**.

**Thiết bị có yêu cầu nghiêm ngặt về an toàn lao động** được đánh dấu riêng và lọc riêng. Chọn loại là app tự tích sẵn và điền sẵn chu kỳ thường gặp (nồi hơi 24 tháng, bình chịu áp lực 36, xe nâng 24, thang máy 36…) — sửa lại được cho từng thiết bị. Danh mục loại gồm 17 nhóm: nồi hơi, bình chịu áp lực, đường ống hơi, hệ thống lạnh, chai chứa khí, cần trục, palăng, xe nâng, sàn nâng, thang máy, thang cuốn, thiết bị hàn hơi, máy nén khí, thiết bị điện và chống sét, PCCC, thiết bị đo lường, khác.

**Ghi từng lần kiểm định**: ngày, đơn vị kiểm định, số giấy chứng nhận, kết quả. **Hạn kế tiếp tự tính** = ngày kiểm định + chu kỳ. Kết quả *Không đạt* thì không có hạn, phải kiểm định lại. Lần cũ vào **lịch sử**, giữ tối đa 30 lần — tra lại được cả quá trình.

**Nhắc hạn**: quá hạn hiện đỏ ở **trang chủ** của Quản lý, sắp hết hạn (trong 30 ngày) hiện xanh; cả hai đi kèm **tin nhắn nhắc hằng ngày** (Telegram và WeChat Work). Xin lịch kiểm định mất thời gian nên app nhắc trước 30 ngày, không theo số ngày nhắc bảo dưỡng.

**Xuất Excel** cả sổ để nộp hoặc lưu hồ sơ: 17 cột, có cột tình trạng và cột đánh dấu nhóm nghiêm ngặt.

Trang mới `KiemDinh`, tự tạo khi nâng cấp.

### Tính toán TB · 设备计算

Bốn bài tính, không lưu gì, mở ra là dùng:

| Bài | Nhập | Ra |
|---|---|---|
| **Động cơ** | kW, điện áp, số pha, cosφ, hiệu suất, bội số dòng khởi động, kiểu khởi động | Dòng định mức, dòng khởi động, **chọn CB**, **khởi động từ (AC-3)**, giá trị đặt **rơle nhiệt** |
| **Dây dẫn** | Dòng (lấy được từ bài động cơ), chiều dài, đồng/nhôm, PVC/XLPE, cách đi dây, nhiệt độ, số mạch đi chung, sụt áp cho phép | Hệ số hiệu chỉnh k1/k2, tiết diện **theo dòng** và **theo sụt áp**, lấy cái lớn hơn, sụt áp thực tế, cỡ **dây PE** |
| **Tụ bù** | kW, cosφ hiện tại, cosφ mong muốn | kVAr cần bù, gợi ý cỡ tụ lắp |
| **Kiểm tra sụt áp** | Dòng, chiều dài, tiết diện đang dùng | Sụt áp (V và %), đạt hay không |

**Về bảng dòng cho phép**: app có sẵn bảng tra theo IEC 60364-5-52 (cáp nhiều ruột, 3 ruột mang tải, 30 °C) cho đồng và nhôm, cách điện PVC và XLPE, ba cách đi dây. Phần sụt áp tính thẳng bằng công thức, không tra bảng. Nếu cáp nhà máy đang mua có dòng cho phép khác với bảng, nhập thẳng vào ô **Icp theo catalogue hãng** — app sẽ dùng số đó.

Màn hình có ghi rõ: **kết quả chỉ để chọn sơ bộ, trước khi lắp đặt phải có thợ điện hoặc đơn vị thiết kế kiểm tra lại theo catalogue của hãng.**

## Điểm mới của v2.22.0: tăng ca tuần cũ tự khoá, chú thích trên đơn in song ngữ

### Nhân viên chỉ ghi và sửa trong hai tuần gần nhất

Trước đây nhân viên sửa được tăng ca của bất kỳ ngày nào, kể cả tháng đã chốt lương, và ghi trước được cho ngày chưa tới.

Nay khoảng ghi và sửa của nhân viên là **từ thứ Hai tuần trước đến hôm nay**:

- **Mỗi thứ Hai, tuần cũ nhất tự khoá lại** — không phải bấm nút gì, cũng không ai quên. Hợp với lệ chốt lịch vào thứ Hai.
- **Không ghi trước cho ngày chưa tới**: hôm nay không ghi được tăng ca của ngày mai.
- Trong khoảng đó thì thoải mái: quên chưa ghi hôm thứ Bảy tuần trước vẫn ghi bù được, sửa và xoá được.

Trên giao diện: dòng của tuần đã khoá hiện mờ và bấm không vào, tuần đó không có nút **Thêm**, ô chọn ngày không chọn được ngoài khoảng. Máy chủ cũng chặn lại, kể cả khi app gửi lên từ hàng chờ lúc mất mạng.

**Quản lý và Quản trị không bị khoá** — vẫn ghi hộ, sửa và xoá được mọi tuần. Ai lỡ ghi sai tuần đã khoá thì báo Quản lý sửa hộ; mọi lần sửa đều đã ghi nhật ký như trước.

### Cột Chú thích 备注 trên đơn in thành song ngữ

Tờ **ĐƠN XIN TĂNG CA · 自愿加班申请单** trước đây in cột *Chú thích* chỉ bằng tiếng Việt. Nay in cả hai thứ tiếng: **ca làm việc** (Hành chính 行政班, Ca đêm 夜班 …) và **lý do tăng ca** kèm bản dịch tiếng Trung mà máy chủ đã dịch sẵn. Dịch sai thì sửa tay trong app, tờ đơn in theo bản đã sửa.

## Điểm mới của v2.21.0: báo tin vào nhóm WeChat Work · 企业微信

Ngoài Telegram và email, app gửi được tin vào **nhóm WeChat Work (企业微信)** bằng **robot nhóm** — thứ công nhân người Trung đằng nào cũng có sẵn trên điện thoại.

Gửi đúng những tin như Telegram: nhắc máy đến hạn hằng ngày, báo khi giao việc, báo khi bảo dưỡng xong. Bật được cả ba kênh cùng lúc, kênh này lỗi không ảnh hưởng kênh kia.

### Cài (một lần, khoảng 2 phút)

1. Mở **企业微信** → vào nhóm chat muốn nhận tin.
2. Bấm **⋯** góc trên bên phải → **群机器人** → **添加** → **新创建一个机器人** → đặt tên.
3. Copy **Webhook地址**.
4. Trong app: **Quản trị → Báo tin → WeChat Work 企业微信**, dán địa chỉ vào, đặt tên nhóm cho dễ nhớ, bật công tắc, **Lưu**, rồi bấm **Gửi thử**.

Không phải xin quyền, không OAuth, không xác thực doanh nghiệp, **không mất phí**.

### Phần an toàn

App **chỉ nhận địa chỉ `qyapi.weixin.qq.com/cgi-bin/webhook/send?key=…`** — dán nhầm hay dán địa chỉ lạ thì báo lỗi ngay, không gửi dữ liệu nhà máy đi đâu khác. Địa chỉ đã lưu **không trả ngược về app** (chỉ hiện 4 ký tự cuối), ai mở màn Báo tin cũng không đọc trộm được. Chỉ **Quản trị** vào được màn này.

Tin soạn sẵn theo kiểu Telegram (HTML) nên app tự đổi sang Markdown của 企业微信; tin dài quá 4096 byte thì cắt bớt cho đúng giới hạn của WeChat Work.

## Điểm mới của v2.20.0: bỏ bước xác nhận bắt đầu, ngày giao việc là ngày bắt đầu

Trước đây nhân viên nhận việc phải bấm **Bắt đầu** rồi mới bấm **Xong việc** — một bước thừa, vì việc đã giao là coi như bắt đầu từ lúc giao.

Nay **bỏ hẳn nút Bắt đầu**. Việc *Đã giao* hiện thẳng **Xong việc** và **Tạm hoãn**; nhân viên làm xong là bấm Xong việc, không phải xác nhận gì trước đó.

**Giờ bắt đầu lấy theo giờ giao việc**: lúc giao (giao tay, giao nhiều việc một lúc, hay việc lặp lại tự sinh ra) app ghi luôn `LucBatDau` bằng giờ giao. Trước đây việc không bấm Bắt đầu thì giờ bắt đầu bị lấy bằng **giờ xong**, nên thời gian làm việc trong báo cáo bằng 0.

Việc **Tạm hoãn** vẫn có nút **Làm tiếp** như cũ. Việc đang ở *Đang làm* từ trước vẫn chạy bình thường.

## Điểm mới của v2.19.0: giao việc lặp lại tới được tài khoản nhân viên, một người check sheet nhiều máy

### Sửa lỗi: giao người trong mẫu mà nhân viên không nhận được việc

Mỗi mẫu **việc lặp lại** chỉ sinh việc cho ngày chưa sinh. Mẫu đã sinh việc của hôm nay rồi, sau đó Quản lý mới mở mẫu ra chọn người, thì **việc hôm nay vẫn nằm ở "Chờ giao" không có ai** — phải sang ngày mai mới đúng người. Tài khoản nhân viên vì thế không thấy việc nào.

Nay sửa mẫu là **việc đã sinh của hôm nay đổi theo luôn**: người làm, người làm cùng, thiết bị, tiêu đề, loại, mức ưu tiên. Nhân viên mở app là thấy việc trong phần việc của mình.

Chỉ đổi những việc **chưa ai động tới** (còn *Chờ giao* hoặc *Đã giao*, chưa bấm bắt đầu). Việc nhân viên đã bắt đầu, đã xong hay đã huỷ thì **giữ nguyên**, sửa mẫu không chạm tới. Bớt người hoặc bớt máy trong mẫu thì việc thừa của hôm nay, nếu chưa ai làm, được **huỷ** (giữ dòng để tra lại).

Mẫu lâu ngày chưa chạy vẫn sinh bù những ngày đã qua như trước.

Thêm nữa: việc lặp lại sinh ra có giao sẵn người thì **báo tin Telegram** như khi Quản lý giao tay (gộp theo người, có bật/tắt ở mục *Báo tin*).

### Một người check sheet nhiều máy

Trong kiểu **mỗi người một việc**, mỗi người giờ chọn được **nhiều máy** chứ không phải một máy. Mỗi máy sinh **một việc riêng** cho người đó — đúng như bảng check sheet một người đi mấy máy.

Mỗi dòng là một người, bên dưới là các thẻ máy người đó phụ trách: chọn ở ô *+ Thêm máy cho người này*, bấm vào thẻ máy để bỏ. Không chọn máy nào thì theo thiết bị chung ghi ở trên.

Giới hạn: **30 người** mỗi mẫu, **20 máy** mỗi người, **60 việc** mỗi lần sinh. Quá thì app báo ngay lúc lưu.

## Điểm mới của v2.18.0: việc lặp lại giao cho nhiều người

Trước đây mỗi mẫu **việc lặp lại** chỉ giao được cho **một người**. Nay có hai cách giao, chọn ngay trong màn sửa mẫu:

| Cách giao | Sinh ra | Dùng khi |
|---|---|---|
| **Một việc cho cả nhóm** | **Một việc**, một người làm chính + **người làm cùng** (tối đa 5) | Việc cần mấy người cùng làm một chỗ |
| **Mỗi người một việc** | **Mỗi dòng một việc riêng**, ai máy nấy | Check sheet: mỗi người kiểm tra máy của mình |

Kiểu **mỗi người một việc**: thêm từng dòng **người + thiết bị** (tối đa 30 dòng). Mỗi ngày đến hạn, app sinh ra **một việc riêng cho từng dòng**, giao sẵn cho đúng người và gắn đúng máy của họ. Dòng nào để trống thiết bị thì dùng thiết bị chung ghi ở trên.

Trang `ViecLap` thêm hai cột `UIDPhu` và `DsGiao`, tự thêm khi nâng cấp; mẫu cũ vẫn chạy như trước.

## Điểm mới của v2.17.0: ghép cặp trực ca, chép lịch trực sang tuần sau

### Phân công ca trực theo cặp

Nhóm **SẢN XUẤT** trực theo **cặp** đúng như bảng giấy cũ của nhà máy: hai người một cặp, **trực chung hai tuần** — tuần đầu một người ca ngày một người ca đêm, **tuần sau đổi lại**; hết hai tuần mới sang cặp kế tiếp.

Ghép cặp trong **Lịch trực → Phân công ca trực → Sửa danh sách người trực**: mỗi người chọn *Cặp 1 … Cặp 8*. Hai người cùng số cặp là một cặp. Ai **chưa ghép cặp** thì không được xếp tự động (Quản lý vẫn chọn tay được), app ghi rõ trong danh sách.

Lần nâng cấp đầu nhập sẵn ba cặp theo bảng cũ của nhà máy.

Nhóm **KHO NGŨ KIM** chỉ có hai người nên giữ cách cũ: mỗi tuần hai người đổi ca cho nhau. Nhóm nào **chưa ghép cặp ai** cũng chạy cách cũ (luân phiên từng người).

Panel **Thứ tự luân phiên** nay hiện theo cặp, đánh dấu ai đang trực tuần này và cặp nào kế tiếp.

### Chép lịch trực sang mấy tuần sau

Nội dung trực tuần này hay lặp lại, nên thêm nút **Chép lịch sang tuần sau** trong Lịch trực tuần (chỉ Quản lý): chọn **1 · 2 · 4 · 8 tuần**, rồi chọn

- **Giữ ngày đã xếp** — chỉ điền vào ngày còn trống ở các tuần sau
- **Ghi đè tất cả** — thay hết

Chép cả người trực lẫn nội dung trực (kèm bản dịch tiếng Trung). Ngày nào tuần nguồn để trống thì tuần sau cũng để trống.

## Điểm mới của v2.15.0: tồn kho an toàn nhập từ file, báo thiếu theo phần trăm

Bản 2.13 đã biết nhắc thiếu hàng, nhưng tồn kho an toàn phải gõ từng mã trong app. Nhà máy có sẵn bảng **số lượng dự phòng** cho hàng trăm linh kiện điện – khí, nên bản này cho **nhập cả bảng vào app một lần**.

### Hai cách đặt tồn kho an toàn

1. **Sửa trong app** — mở linh kiện trong Kho ngũ kim, sửa ô *Tồn tối thiểu* (như cũ).
2. **Sửa trên file rồi tải lên** — Kho ngũ kim → **Tải file mẫu tồn an toàn** (Excel: mã sản phẩm, tên, quy cách, ĐVT, vị trí, tồn hiện tại, **tồn an toàn**, cần thêm, **bỏ theo dõi**, máy đang dùng) → sửa cột *Tồn an toàn* → **Nhập tồn an toàn từ file**.

App nhận cả **bảng dự phòng sẵn có của nhà máy**: chỉ cần có cột **Mã sản phẩm** (mã ERP) và cột **Số lượng dự phòng** (hoặc *Tồn an toàn*, *安全库存*). Trước khi lưu, app hiện rõ sẽ đổi bao nhiêu mã, bỏ qua bao nhiêu mã lạ.

> Mã phải là **mã sản phẩm (mã ERP)**, không phải mã của nhà cung cấp — mã nhà cung cấp không khớp được với kho.

### Quy cách và đơn vị lấy thêm từ file

Mã nào trong kho **chưa có quy cách** (mã app vừa thêm, hoặc file ERP để trống cột 规格) thì lấy theo file tồn an toàn: cột *Quy cách*, hoặc **cột "Mã linh kiện"** — trong bảng của nhà máy nhiều dòng để quy cách ở chính cột này (vd `φ12`). Quy cách đã có từ ERP thì **không bị ghi đè**; đơn vị tính cũng vậy.

### Bỏ những mã không mua nữa

Hàng không dùng nữa, không mua nữa thì **đánh dấu `x` ở cột "Bỏ theo dõi"** trong file rồi tải lên: app bỏ tồn an toàn, **ẩn mã đó khỏi kho** và thôi nhắc mua. Xoá dấu `x` rồi nhập lại là dùng lại được — không mất dữ liệu, tồn vẫn cập nhật theo file ERP.

Trong app cũng làm được từng mã: mở linh kiện → **Bỏ theo dõi linh kiện này** / **Dùng lại** (chỉ Quản lý). Trước đây chỉ linh kiện tự thêm trong app mới ẩn được, nay cả linh kiện từ file ERP.

> File **không có** cột "Bỏ theo dõi" thì app không đụng tới trạng thái ẩn của mã nào — nên bảng dự phòng sẵn có của nhà máy nhập vào vẫn an toàn.

### Chặn mã gõ nhầm

Mã trong file **dài ngắn khác hẳn mọi mã đang có trong kho** (vd `60803009` 8 số trong khi mã kho đều 9 số) thì app xếp riêng vào nhóm **Mã nghi gõ nhầm**, gợi ý vài mã kho gần giống, và **không thêm vào kho**. Sửa lại mã trong file rồi nhập lại là xong — tránh việc một mã gõ thiếu số biến thành linh kiện "hết hàng" nằm mãi trong danh sách cần mua.

### Mã đã hết sạch không có trong file ERP

File ERP **chỉ xuất những mã còn tồn**, nên thứ đã dùng hết lại biến mất khỏi file — đúng những thứ cần mua nhất. Khi nhập tồn an toàn, app hỏi có **thêm những mã chưa có vào kho, coi như hết hàng** không (mặc định có). Lần nhập ERP sau có hàng về thì tồn tự cập nhật, tồn an toàn giữ nguyên.

### Thiếu hàng tính theo phần trăm mức an toàn

| Trường hợp | App xếp vào |
|---|---|
| Tồn 0 | **Hết hàng** (vừa hết / đang hết) |
| Có tồn an toàn, tồn tụt **dưới 15%** mức an toàn | **Thiếu hàng**, ghi rõ *cần thêm bao nhiêu* |
| Chưa đặt tồn an toàn, tồn ≤ ngưỡng chung (mặc định 1) | **Gần hết hàng** |

**Mức báo thiếu 15% sửa được ngay trong app**: Kho ngũ kim → ô **Mức báo thiếu hàng** (bấm mới mở, chỉ Quản lý) — trong đó có cả *Báo thiếu khi tồn dưới __%* và *Gần hết khi tồn còn __*. Đặt 100% là hễ dưới mức an toàn là báo; đặt 15% thì chỉ báo khi gần cạn. Số **cần mua vẫn tính cho đủ 100%** mức an toàn, không phải chỉ đủ mốc báo.

Danh sách sắp theo **thiếu nhiều nhất lên trước**, và **xuất Excel "Linh kiện cần mua"** để gửi thẳng bộ phận mua hàng. Linh kiện đã đặt tồn an toàn được theo dõi **dù chưa gắn vào máy nào**.

### Thiếu hàng không báo ra trang chủ

Toàn bộ phần này nằm trong **Kho ngũ kim**, chỉ **Quản lý, Quản trị** xem và sửa. Trang chủ không còn ô cảnh báo linh kiện dưới mức tối thiểu, ô *Linh kiện* ở Tổng quan chỉ còn đếm số mã còn hàng.

Dán `Code.gs-v2.75.2.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Không có trang mới.

## Điểm mới của v2.13.0: kho ngũ kim nhớ tồn qua từng lần nhập, nhắc thiếu hàng

Trước đây mỗi lần nhập file ERP là **ghi đè** số tồn, không giữ lại gì. App chỉ biết "lần này mã nào bằng 0", nên chỉ cảnh báo được **hết hàng**, mà cũng chỉ với linh kiện đã gắn vào máy.

Nay mỗi lần nhập file, máy chủ **ghi nhớ tồn của từng mã** (12 lần nhập gần nhất, cột `TonCu` trong trang `KhoLK`) và ghi một dòng vào trang **`NhapKho`** — nhật ký nhập file giữ lại hết. Nhờ đó app biết tồn lần này so với lần trước, và mã nào đã hết liền mấy lần nhập mà vẫn chưa về hàng.

### Nhắc hàng ngay sau khi nhập file

Nhập file xong, app mở luôn màn **Nhắc hàng**, chia ba nhóm:

| Nhóm | Nghĩa |
|---|---|
| **Vừa hết hàng** | Lần nhập trước vẫn còn, lần này đã hết |
| **Đang hết hàng** | Hết từ những lần nhập trước, vẫn chưa về hàng — ghi rõ *hết mấy lần nhập liền* |
| **Gần hết hàng** | Tồn còn ít hơn hoặc bằng ngưỡng gần hết |

Mỗi dòng ghi **tồn lần trước → tồn nay**, số máy đang dùng linh kiện đó, và ô để trong kho.

### Chỉ nhắc linh kiện đã dùng

File ERP có hàng nghìn mã, phần lớn không liên quan tới thiết bị. App chỉ nhắc linh kiện **đang gắn vào máy** hoặc **đã từng thay** trong sửa chữa, bảo dưỡng, công việc — đúng những thứ nhà máy thực sự dùng.

### Ngưỡng "gần hết hàng" mặc định là 1

Tồn còn **1** là gần hết (ô tồn chuyển màu cam ở mọi danh sách, kể cả lúc chọn linh kiện khi ghi sửa chữa). Quản lý đổi ngưỡng chung ngay trong mục Kho ngũ kim; linh kiện nào có **tồn tối thiểu riêng** thì vẫn theo số riêng của nó.

Phiếu chi tiết mỗi linh kiện có thêm mục **Tồn qua các lần nhập**, xem được hàng này tiêu hao nhanh hay chậm.

### Sửa lỗi: lưu ca làm việc làm mất cài đặt khác

Màn **Ca làm việc** (phần Tăng ca) khi lưu đang ghi đè cả khối cài đặt, làm mất **giá điện**, **sản lượng tháng**, ngưỡng cảnh báo điện và cả **token Telegram** đã nhập — những thứ đó âm thầm quay về mặc định. Nay sửa thành đọc rồi sửa, chỉ thay phần ca làm việc.

Dán `Code.gs-v2.75.2.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Trang `NhapKho` và cột `TonCu` tự thêm, dữ liệu cũ giữ nguyên. Lịch sử tồn bắt đầu tính từ lần nhập file đầu tiên sau khi nâng cấp.

## Điểm mới của v2.12.0: lịch trực tuần và phân công ca trực

> Từ **v2.31.0** phần *Lịch trực tuần* đã thành **lịch tháng điểm màu** và **bỏ nội dung trực**. Mục dưới đây giữ lại để biết trang dữ liệu nào được tạo ở bản nào.

Thêm mục **Lịch trực** (thanh bên và ô ở Tổng quan). Trong đó có hai phần tách riêng nhau, vì là hai việc khác nhau:

### 1. Lịch trực tuần — 17:00 đến 19:30

Bảng bảy ngày của tuần, **mỗi ngày một người**, Chủ nhật cũng có trực. Người trực là người có tài khoản trong app.

- Bên cạnh tên là **nội dung trực của riêng người đó ngày đó**, do Quản lý nhập, không theo mẫu sẵn — nhập gì thì người đó thấy đúng cái đó.
- Nhập tiếng Việt, **app tự dịch sang tiếng Trung** ở dòng dưới (Google Dịch có sẵn trong Apps Script, không cần khoá). Dịch chưa đúng thì sửa ô *Nội dung tiếng Trung*; đã sửa tay rồi thì app **không dịch đè** nữa.
- Tên người hiện **song ngữ** (lấy tên tiếng Trung trong hồ sơ nhân viên).
- Ngày chưa xếp hiện đỏ "Chưa xếp", đầu bảng đếm "còn mấy ngày chưa xếp".
- **Tổng số ca** là một ô riêng, bấm vào mới mở bảng: mỗi người **bao nhiêu ngày trực** trong tháng, **trong đó bao nhiêu ngày Chủ nhật**. Ai trực nhiều hơn hẳn hoặc có ngày Chủ nhật thì số tô cam, để chia lại cho đều.

### 2. Phân công ca trực · 值班排班表

Dựng đúng bảng giấy của nhà máy: **ca ngày (7h30–19h30)** và **ca đêm (19h30–7h30)** × hai nhóm **SẢN XUẤT 生产** và **KHO NGŨ KIM 五金仓库**, mỗi ô là tên song ngữ kèm số điện thoại (bấm số là gọi được).

- **Danh sách người trực ca là danh sách riêng** (trang `NguoiTruc`), không phải tài khoản dùng app, không dính tới công việc, bảo dưỡng hay số điện. Lần đầu nâng cấp app nhập sẵn 7 người sản xuất và 2 người kho ngũ kim theo bảng của nhà máy; sửa trong app hoặc ngay trên trang `NguoiTruc`.
- Bỏ ai khỏi danh sách thì app **ghi là đã nghỉ** (không xoá dòng): bảng các tuần cũ vẫn còn tên người đó, nhưng xếp lịch mới thì không gọi tới nữa.
- **Hai cách xếp:** bấm vào ô để **chọn tay**, hoặc bấm **Xếp luân phiên** — mỗi ca dịch xuống một người so với tuần trước (ai trực ca đêm tuần trước thì tuần sau trực ca ngày; nhóm có hai người thì đổi chỗ ca ngày ↔ ca đêm). Tuần đầu chưa có gì thì lấy hai người đầu danh sách.
- Panel **Thứ tự luân phiên** hiện rõ ai đang trực tuần này, ai **kế tiếp**.
- **Số điện thoại tự lấy theo người đã chọn**, không phải nhập lại. Nút **In bảng** in ra đúng mẫu giấy để dán xưởng.

**Phân quyền:** ai cũng **xem** được cả hai bảng (để biết ai trực, gọi số nào); chỉ **Quản lý, Quản trị** xếp lịch, nhập nội dung trực và sửa danh sách người trực ca.

**Ba trang mới tự tạo khi nâng cấp:** `LichTruc` (mỗi ngày một dòng), `NguoiTruc` (danh sách người trực ca), `PhanCa` (bảng phân công từng tuần). Dán `Code.gs-v2.75.2.txt` → Lưu → Quản lý triển khai → Phiên bản mới; dữ liệu cũ giữ nguyên.

## Điểm mới của v2.11.3: Ghi sửa chữa chọn linh kiện từ kho

Ô **Linh kiện thay** ở màn **Ghi sửa chữa** trước đây chỉ là ô chữ tự do: gõ "driver" thì máy chủ cắt theo dòng rồi tạo linh kiện giả mã `LKSC1`, `LKSC2`… **không mã kho, không số lượng, không vào thống kê linh kiện của máy**. Nên mọi lần sửa chữa đều không được đếm trong thống kê, chỉ bảo dưỡng và việc được giao mới có.

Nay ô đó dùng **đúng ô chọn linh kiện** của màn Xác nhận bảo dưỡng và Báo xong việc:

- Chọn từ **danh sách linh kiện của máy**, có sẵn số lượng và đơn vị tính, hiện **tồn kho**.
- Hoặc chọn **Khác** rồi gõ tên — app **gợi ý linh kiện có trong kho** ngay khi gõ, kèm mã ERP và tồn; bấm chọn là nối mã kho.
- Đổi thiết bị thì danh sách linh kiện đổi theo, các dòng đã chọn theo máy cũ được bỏ đi.
- Thiết bị là **chuyền** hoặc **không gắn thiết bị** thì vẫn ghi được: ô chọn chuyển thành gõ tên có gợi ý kho.

**Quy tắc thêm vào danh sách linh kiện của máy:**

- Linh kiện **kho đã có** (chọn từ danh sách của máy, hoặc chọn từ gợi ý kho) → **thêm vào danh sách linh kiện của máy**, như Báo xong việc vẫn làm. Từ đó vào thống kê linh kiện.
- Linh kiện **gõ tay mà kho chưa có** → chỉ ghi trong bản ghi sửa chữa, **không thêm vào danh sách của máy**, để danh sách không phình ra vì những thứ dùng một lần.

Máy chủ vẫn nhận dạng chữ nhiều dòng của bản cũ, nên bản ghi sửa chữa đang chờ gửi ngoại tuyến từ app cũ không bị hỏng.

## Điểm mới của v2.11.2: xác nhận tiêu thụ bất thường, mã việc lặp lại không trùng

Bản sửa lỗi, không thêm bảng dữ liệu nào. Dán `Code.gs-v2.75.2.txt` → Lưu → Quản lý triển khai → Phiên bản mới là xong, dữ liệu cũ giữ nguyên.

### Xác nhận tiêu thụ bất thường (chỉ Quản lý)

Máy dừng một kỳ rồi kỳ sau chạy lại thì tiêu thụ lệch rất nhiều so với bình quân — app đánh dấu **Bất thường**, và trước đây dấu đó **không bao giờ xoá được**, nên kỳ nào cũng thấy cả chục dòng cam.

Nay Quản lý và Quản trị xác nhận được:

- **Từng bản ghi:** mở sổ công tơ của kỳ đó → nút **Xác nhận bất thường**, ghi chú tuỳ ý (vd *"chuyền VKY10 dừng cả kỳ trước"*).
- **Cả loạt:** Điện/Nước → lọc **Bất thường** → nút **Xác nhận hết {n} bản ghi**, xem lại danh sách rồi xác nhận một lần.
- Xác nhận xong, dòng đó đổi nhãn thành **Đã xác nhận · 已确认** và **thôi tính vào ô cảnh báo ở Trang chủ**. Số liệu giữ nguyên, không sửa gì.
- **Bỏ xác nhận** được, cảnh báo hiện lại như cũ.
- **Kỹ thuật không xác nhận được** — chỉ thấy dòng chữ *"Chỉ Quản lý mới xác nhận được bản ghi bất thường"*. Máy chủ cũng chặn (quyền `khoaky`), không chỉ ẩn nút trên app.
- Mỗi lần xác nhận hay bỏ xác nhận đều vào **Nhật ký** (`XAC_NHAN_BT` / `BO_XAC_NHAN_BT`), ghi rõ ai và lúc nào.

Lý do người ghi nhập lúc lưu số vẫn giữ nguyên, nằm cạnh tên người xác nhận.

### Mã bản ghi không còn trùng nhau

Mã bản ghi vốn là **thời điểm đến giây + 3 chữ số ngẫu nhiên**, nên hai bản ghi tạo trong cùng một giây có thể trùng mã. Hậu quả tuỳ chỗ:

- **Ghi sửa chữa** bị từ chối với lỗi *"Trùng mã việc · 工作编号重复"* — báo lỗi ra mặt, ghi lại là được;
- **Ghi việc, lịch sử bảo dưỡng, chỉ số điện nước, tăng ca, tài liệu** thì trùng âm thầm: mở một bản ghi lại ra bản ghi khác, xoá thì xoá nhầm.

Nặng nhất là **việc lặp lại**: mã chỉ có **2 chữ số ngẫu nhiên — 90 khả năng**, nên hai việc lặp lại tạo trong cùng một giây trùng mã với xác suất khoảng **1/90**. Khi trùng, app coi hai mẫu là một, và **việc của mẫu sau không bao giờ được sinh ra**.

Nay mã **đánh số tăng dần** trong cùng một giây (`CV26102012340001`, `…0002`…) nên không thể trùng. Áp dụng cho `CongViec`, `LichSu`, `ChiSo`, `TangCa`, `ViecLap` và `TaiLieu`. Dữ liệu cũ giữ nguyên mã, không cần chuyển đổi. Nhật ký (`NhatKy`) giữ cách cũ vì mã nhật ký không dùng để tra cứu.

## Điểm mới của v2.11.1: chọn thiết bị cho mọi loại việc, mã bản ghi không trùng

Bản này đã nằm trong v2.11.2 ở trên — dán `Code.gs-v2.75.2.txt` là có cả hai.

### Mọi loại việc đều chọn được chuyền sản xuất hoặc máy của chuyền

Trước đây chỉ **Sửa chữa** mới hiện chuyền sản xuất; các loại việc khác (Vệ sinh, Lắp đặt, Cải tiến, Hỗ trợ sản xuất, Bảo dưỡng, Khác) và **Việc lặp lại** chỉ hiện danh sách máy, không có chuyền. Nay **Ghi việc, Ghi sửa chữa và Việc lặp lại dùng chung một danh sách**, ba nhóm theo thứ tự:

1. **Chuyền sản xuất (máy chính)** — VKY01…VKY23;
2. **Máy ngoài chuyền** — máy nén khí, tủ điện, bơm, điều hoà… gom theo nhóm máy;
3. **Máy của chuyền …** — máy in phun, máy hút bụi… gom theo từng chuyền.

Chuyền vẫn nằm trên cùng nên thói quen ghi sửa chữa theo chuyền không đổi; khác là từ nay **máy nhánh của chuyền cũng chọn riêng được** khi cần ghi đúng vào một máy (vd thay chổi than motor máy hút bụi VKY03). Mở Ghi sửa chữa từ hồ sơ một máy thuộc chuyền thì app vẫn điền sẵn chuyền, đổi lại được.

Ghi theo chuyền thì lịch sử sự cố gom về chuyền; ghi theo máy thì gom về đúng máy đó. Trang chuyền vẫn gom cả hai trong **Lịch sử sự cố của chuyền**. Máy chủ không đổi — vốn đã nhận cả mã máy lẫn mã chuyền cho mọi loại việc.

## Điểm mới của v2.11.0: đăng ký tăng ca và tài liệu nhà máy trên Drive

Bản này có hai phần mới: **Tăng ca** (đăng ký, in đơn, tổng hợp tháng) và **Tài liệu** (nối thư mục Drive sẵn có của nhà máy, quét vào danh mục, sắp xếp, tra cứu).

### Tăng ca

Mục **Tăng ca** riêng, ai cũng dùng được. Ở điện thoại vào từ ô **Tăng ca** trên Trang chủ hoặc từ trang **Cá nhân**; trên máy tính có ở thanh bên.

- **Đăng ký theo tuần** (thứ Hai → Chủ nhật), vì mỗi tuần in một đơn cho nhân viên ký.
  - Mỗi lần tăng ca ghi: ngày · ca làm việc · từ giờ · đến giờ · lý do.
  - **Số tiếng TC tự tính** = đến giờ trừ từ giờ, không trừ giờ nghỉ. Qua 0 giờ vẫn đúng (22:00 → 02:00 là 4 tiếng). Sửa tay được.
  - Bốn ca: **hành chính · ca ngày · ca đêm · chủ nhật** (行政班、日班、夜班、周日班). Bấm chọn ca là hai ô giờ tự điền.
  - Mất mạng vẫn ghi được, có mạng tự gửi như các mục khác.
- **Đơn in đúng mẫu giấy của công ty** (ĐƠN XIN TĂNG CA · 自愿加班申请单): tiêu đề công ty, ô Bộ phận và 部门, hàng Họ tên · Mã số thẻ · Chức vụ, bảng 5 cột 6 dòng, dòng TỔNG CỘNG, dòng ghi chú, bốn chỗ ký (Người xin · Người xác nhận · Quản lý bộ phận · Hành chính nhân sự).
  - Cột **Chú thích** in "tên ca — lý do", ví dụ "Hành chính — Sửa máy in phun VKY01".
  - Hơn 6 lần trong một tuần thì tự sang tờ thứ hai, mỗi tờ đủ chỗ ký, tờ cuối ghi tổng cả tuần.
  - **Xuất PDF:** bấm **In / Lưu PDF**. Trên iPhone, Safari hiện trang in → **Chia sẻ → Lưu vào Tệp**. Trên máy tính, chọn máy in **Save as PDF**.
- **Tổng hợp theo tháng:** mỗi người một dòng, tách theo bốn ca, có cột tổng. Vượt 40 giờ/tháng thì số chuyển màu cam. Xuất **Excel** hai trang: tổng hợp và chi tiết từng lần.
  - Không cần xoá gì sau mỗi tuần: app tự gom các tuần trong tháng.
- **Phân quyền:**
  - nhân viên chỉ thấy và in tăng ca **của mình**;
  - Quản lý, Quản trị thấy cả nhà máy, chọn người để xem, ghi hộ và in hộ được;
  - máy chủ cũng lọc, không chỉ ẩn trên app.
- **Thông tin in trên đơn** (mã số thẻ 工号, bộ phận, bộ phận tiếng Trung 部门, chức vụ) lưu trong hồ sơ người dùng. Mỗi người tự điền một lần ở mục Tăng ca, hoặc Quản trị nhập trong **Cá nhân → Quản trị → Người dùng**. App tự dịch tên bộ phận sang tiếng Trung.
- **Giờ các ca và giới hạn 40 giờ/tháng, 200 giờ/năm:** Quản lý sửa trong **Tăng ca → Sửa ca làm việc**.

### Tài liệu nhà máy: nối thư mục Drive có sẵn

Tài liệu đã để trên Google Drive thì **không cần tải lại**. App chỉ ghi mã tệp vào danh mục: Drive giữ tệp, app giữ cách sắp xếp và tra cứu. App **không chép, không sửa và không xoá** tệp gốc.

- **Chỉ Quản lý và Quản trị** mở được mục Tài liệu. Kỹ thuật không thấy thẻ **Tài liệu** trong hồ sơ máy, không mở được tệp; máy chủ cũng chặn chứ không chỉ ẩn trên app. Riêng **ảnh đại diện** của máy thì ai cũng xem được, vì nó chỉ để nhận ra máy.
- **Nối thư mục** (Cá nhân → Quản trị → **Tài liệu**):
  1. Mở thư mục tài liệu trên Drive → **Chia sẻ** → thêm địa chỉ Gmail của tài khoản đang chạy app (màn hình Tài liệu ghi sẵn địa chỉ này). **Người xem** là đủ để đọc; để **Người chỉnh sửa** nếu muốn tải tệp mới lên từ app.
  2. Sao chép link thư mục (có `/folders/…`) rồi dán vào ô **Link thư mục Drive** → **Nối thư mục**.
  - Thư mục nằm trên Drive của tài khoản khác cũng được. Nếu chưa chia sẻ, app báo rõ "App chưa đọc được thư mục này" kèm địa chỉ cần chia sẻ, bấm **Kiểm tra lại** sau khi chia sẻ xong.
- **Thư mục này là nhóm nào:** tài liệu xếp theo loại thì gán một lần cho từng thư mục cấp 1 (`Bản vẽ` → Bản vẽ, `Huong dan su dung` → Hướng dẫn sử dụng…). Mọi tệp trong đó, kể cả thư mục con và tệp thêm sau này, tự vào đúng nhóm. Sáu nhóm: Hướng dẫn sử dụng · Bản vẽ · Quy trình (SOP) · Kiểm định · Ảnh · Khác.
- **Quét Drive:** app đi hết cây thư mục (sâu tối đa 8 cấp) và ghi từng tệp vào danh mục, mỗi lần nhận tối đa 300 tệp mới — còn nữa thì bấm quét thêm lần nữa.
  - **Đoán máy theo tên tệp và tên thư mục:** nhận cả mã hệ thống (`M005`, `VKY01`) và **mã hiển thị tự đặt** (`H2506`, `QTN-16`).
  - **Đoán nhóm** theo từ khoá tiếng Việt, tiếng Trung và tiếng Anh khi thư mục chưa gán nhóm (`说明书`, `manual`, `ban ve`, `图纸`, `SOP`, `kiem dinh`, `校准`…).
  - **Quét lại** bất cứ lúc nào: tệp mới được thêm, tệp đã đổi chỗ thì cập nhật đường dẫn, tệp đã xoá hoặc chuyển đi bị đánh dấu **Không còn trên Drive** (dòng vẫn giữ, không mất phần đã gán).
- **Sắp xếp** (Tài liệu → **Sắp xếp tài liệu**): lọc theo *Chưa gán máy · Chưa gán nhóm · Không còn trên Drive · Tất cả*, tìm theo tên tệp hoặc thư mục, chọn nhiều dòng rồi **gán một máy / chuyền** hoặc **một nhóm** cho cả nhóm đã chọn. Đây là chỗ xử lý một lượt đống tài liệu cũ.
- **Tra cứu tài liệu** (Tài liệu → **Tra cứu tài liệu**): tìm toàn nhà máy theo tên tệp, thư mục, mã máy, mã hiển thị hay tên máy; lọc theo nhóm; kết quả gom theo từng máy, tài liệu chưa gán máy xếp cuối.
- **Mở tệp:** tệp xem được và dưới 8 MB thì mở ngay trong app qua máy chủ, không cần tài khoản Google. Tệp lớn hơn hoặc loại app không xem được (bản vẽ CAD, tệp nén) thì mở bằng **link Drive** — cần tài khoản Google có quyền vào thư mục, nên vẫn chỉ người quản lý mở được.
- **Bản hiện hành:** một máy có nhiều tệp cùng nhóm thì đánh dấu **Đặt làm bản hiện hành**; các bản còn lại hiện nhãn **Bản cũ**, không bị xoá.
- **Bỏ khỏi danh mục:** tài liệu quét từ Drive chỉ bị gỡ khỏi danh mục của app, tệp gốc trên Drive không bị xoá và những lần quét sau cũng không thêm lại. Muốn nhận lại thì xoá dấu ở cột `Xoa` của dòng đó trên trang `TaiLieu`. Tệp do app tải lên thì vẫn vào thùng rác Drive như trước.
- Trang `TaiLieu` có thêm 5 cột: `DuongDan` (đường dẫn thư mục trên Drive), `Nguon` (`APP` tải từ app · `DRIVE` tài liệu có sẵn), `ConTrenDrive`, `HienHanh`, `LucQuet`.

- Nâng cấp: dán `Code.gs-v2.75.2.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ tự tạo trang `TangCa`, thêm 4 cột mới vào trang `NguoiDung` và 5 cột mới vào trang `TaiLieu`.

## Điểm mới của v2.10.0: phân quyền xem theo vai trò

- **Quản lý, Quản trị:** xem được tất cả, như trước.
- **Kỹ thuật** (các tài khoản còn lại) chỉ xem được ba mục:
  - **Điện / Nước:** ghi số, xem kỳ, công tơ;
  - **Sửa chữa:** việc sửa chữa, Ghi sửa chữa, Lịch sử sửa chữa, sổ tay xử lý;
  - **Bảo dưỡng:** lịch bảo dưỡng, xác nhận bảo dưỡng, lịch sử bảo dưỡng.
- **Thanh dưới của kỹ thuật:** Trang chủ · Bảo dưỡng · [Quét QR] · Sửa chữa · Điện/Nước. Trên máy tính, thanh bên cũng chỉ còn các mục đó.
- **Trang chủ của kỹ thuật:** Tổng quan còn các ô Sửa chữa, Bảo dưỡng, Điện, Nước. Không còn ô Thiết bị, Công việc, Linh kiện. Cảnh báo "Máy quá hạn / đến hạn" mở thẳng nhóm máy đó ở Bảo dưỡng.
- **Kỹ thuật không xem được:**
  - danh sách Thiết bị;
  - kho Linh kiện, tab Linh kiện trong hồ sơ máy, phần linh kiện / ERP của chuyền;
  - Giao việc, Việc lặp lại, Báo cáo tháng, In tem QR;
  - tài liệu máy và chuyền (từ v2.11.0), trừ ảnh đại diện của máy;
  - việc của người khác không thuộc Sửa chữa / Bảo dưỡng.

  Mở các màn đó (ví dụ bằng link cũ) thì app báo "Chỉ Quản lý".
- **Kỹ thuật vẫn làm được:**
  - mở hồ sơ máy, hồ sơ chuyền từ Bảo dưỡng, Sửa chữa hoặc quét QR;
  - xem mọi việc Sửa chữa / Bảo dưỡng và việc của mình;
  - ghi việc, báo hỏng;
  - chọn linh kiện của máy khi xác nhận bảo dưỡng hoặc báo xong việc. Không thấy số tồn kho.
- **Máy chủ cũng chặn**, không chỉ ẩn trên app:
  - tài khoản kỹ thuật không nhận dữ liệu kho, việc lặp lại, việc ngoài phạm vi;
  - gọi tải kho thì báo "Không có quyền".
- **Nâng cấp:** dán bản `Code.gs` mới nhất → Lưu → Quản lý triển khai → Phiên bản mới. Khi máy chủ còn bản cũ, app vẫn ẩn các mục trên nhưng máy chủ chưa chặn dữ liệu.

## Điểm mới của v2.9.1: sửa chữa chọn theo chuyền sản xuất

- Ô **Thiết bị** ở **Ghi sửa chữa** và ở việc loại **Sửa chữa** chỉ còn:
  - **chuyền sản xuất** (máy chính), ví dụ VKY01 hoặc mã hiển thị H2506;
  - **máy ngoài chuyền**: máy nén khí, máy đóng bao, điều hoà, bơm, tủ điện…
- Máy thuộc chuyền (máy in phun, máy hút bụi…) không chọn riêng. Mở Ghi sửa chữa từ hồ sơ của máy đó thì app tự chọn chuyền của nó.
- Việc bảo dưỡng vẫn chọn từng máy như cũ.
- **Hiển thị:**
  - sửa chữa ghi theo chuyền hiện ở **Lịch sử sự cố của chuyền**, Lịch sử sửa chữa, file Excel 疑难故障 (cột mã thiết bị là mã chuyền + tên chuyền), gợi ý cách xử lý và sổ tay xử lý;
  - trang chuyền có nút **Ghi sửa chữa chuyền …**;
  - hồ sơ máy thuộc chuyền có lối sang lịch sử sửa chữa của chuyền.
- Nâng cấp: dán `Code.gs-v2.9.1.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ cũ (2.9.0) chưa nhận mã chuyền, nên app giữ danh sách máy như trước cho tới khi cập nhật.

## Điểm mới của v2.9.0: sao lưu tự động, tài liệu máy, tiền điện, gợi ý cách xử lý

- **Sao lưu dữ liệu** (Quản trị → Cá nhân → Quản trị → Sao lưu dữ liệu):
  - Mỗi đêm lúc 2 giờ sáng, app chép toàn bộ Google Sheet sang một file mới trong thư mục Drive `CMMS_SaoLuu` và giữ 30 bản gần nhất. File sao lưu chỉ chứa dữ liệu, không chép mã Apps Script.
  - Có nút **Sao lưu ngay**.
  - **Khôi phục**: đưa mọi bảng dữ liệu về như trong bản đã chọn. Trước khi khôi phục, app tự sao lưu bản hiện tại để quay lại được.
  - **Lưu trữ dữ liệu cũ**: chuyển lịch sử bảo dưỡng, việc đã đóng/huỷ và nhật ký của từng năm (từ 2 năm trước trở về trước) sang file `Lưu trữ CMMS năm …`. Chỉ số điện giữ lại vì cần để tính tiêu thụ.
  - Nếu màn hình báo "Chưa đặt được lịch chạy hằng đêm": mở Apps Script, chọn hàm `datLichSaoLuu`, bấm **Chạy** một lần và cấp quyền.
- **Tài liệu và ảnh của máy / chuyền**: thẻ **Tài liệu** trong hồ sơ máy, mục Tài liệu ở trang chuyền.
  - Tải tệp lên (PDF, ảnh, Word, Excel, PowerPoint, văn bản; tối đa 10 MB), chụp ảnh, hoặc dán liên kết (tệp lớn để trên Google Drive).
  - Nhóm: Hướng dẫn sử dụng, Bản vẽ, Quy trình (SOP), Ảnh, Khác. Một ảnh đặt làm **ảnh đại diện**, hiện ở đầu hồ sơ máy.
  - Tệp lưu trong thư mục Drive `CMMS_TaiLieu` (riêng tư), app lấy qua máy chủ khi mở. Kỹ thuật xoá được tài liệu mình tải, Quản lý xoá được mọi tài liệu.
- **Tiền điện** (Điện/Nước → Tiền điện, chỉ Quản lý):
  - Tính từ công tơ tổng cao áp ghi 3 khung giờ: 1.8.1 bình thường, 1.8.2 cao điểm, 1.8.3 thấp điểm. Mỗi kỳ và mỗi tháng có tiền điện năng, cosφ, tiền công suất phản kháng (khi cosφ dưới 0,9: tiền điện năng × (0,9 / cosφ − 1)), VAT, tổng cộng, giá bình quân, % điện giờ cao điểm.
  - Ước tính số tiền bớt được nếu dời 10% điện giờ cao điểm sang giờ thấp điểm.
  - Nhập sản lượng tháng để có điện tiêu thụ trên 1.000 sản phẩm.
  - Giá mặc định: giá EVN cho sản xuất, cấp 22 kV – dưới 110 kV (QĐ 1279/QĐ-BCT, từ 10/05/2025): bình thường 1.833, cao điểm 3.398, thấp điểm 1.190 đ/kWh, VAT 8%. Đối chiếu với hoá đơn rồi sửa ở **Sửa giá**. Khi EVN đổi giá, thêm dòng giá mới và giữ giá cũ.
  - File Excel số điện năm có thêm trang `Tien dien`.
- **Gợi ý cách xử lý từ lịch sử sửa chữa**: khi gõ mô tả sự cố (Ghi sửa chữa, hoặc báo xong việc sửa chữa được giao), app hiện tối đa 3 lần sửa giống nhất trước đây, ưu tiên cùng máy rồi cùng loại máy. Bấm để chép nguyên nhân và cách xử lý vào ô.
  - **Sổ tay xử lý** theo loại máy: mọi lần sửa của các máy cùng nhóm, tìm được theo lỗi, xuất Excel.
- Nâng cấp: dán `Code.gs-v2.9.0.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ tự thêm trang `TaiLieu` và đặt lịch sao lưu hằng đêm.

## Điểm mới của v2.8.0: trang chủ iPhone gọn hơn, Lịch sử sửa chữa

- **Trang chủ iPhone:**
  - **Tổng quan** nằm ngay dưới lời chào.
  - **Việc của tôi** gọn thành một ô có số việc, bấm vào mới mở danh sách.
  - Bỏ nút "Quét QR" ở đầu trang, vì nút quét đã có ở giữa thanh dưới.
- **Ghi sửa chữa chỉ lưu làm lịch sử:** bản ghi sửa chữa không còn hiện trong danh sách, bảng và thống kê Công việc.
  - Xem ở **Công việc → Lịch sử sửa chữa**: lọc theo tháng hoặc tất cả, tìm theo máy, mã, nội dung, người sửa.
  - Thẻ **Sự cố** trong hồ sơ máy vẫn có các bản ghi này.
- **Xoá bản ghi sửa chữa:** mở bản ghi → **Xoá bản ghi sửa chữa**. Quản lý xoá được mọi bản ghi, nhân viên chỉ xoá bản mình ghi. Dòng trên sheet được đánh dấu `HUY` và ghi vào nhật ký, không mất hẳn.
- **Xuất Excel gộp mọi máy:** nút **Xuất Excel (gộp mọi máy)** ở trang Lịch sử sửa chữa xuất các bản ghi đang lọc vào một bảng duy nhất theo mẫu 疑难故障.
- Nâng cấp: dán `Code.gs-v2.8.0.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ tự thêm cột `Nguon` vào trang `CongViec`; bản ghi cũ của v2.6–2.7 vẫn được nhận ra.

## Điểm mới của v2.7.0: mã hiển thị tự đặt, quét QR xem lịch sử sự cố

- **Mã hiển thị (tự đặt):** ở **Sửa máy** và **Sửa thông tin chuyền** có ô **Mã hiển thị**. Ví dụ chuyền VKY01 đặt là `H2506`, quạt tản nhiệt M005 đặt là `QTN-16`.
  - Mã này hiện ở mọi chỗ: bảng Công việc, danh sách thiết bị, tem QR, Excel và tìm kiếm.
  - Mã hệ thống (M001…, VKY01…) giữ nguyên bên trong, nên tem QR đã in vẫn quét được.
  - Mã không được trùng với máy hay chuyền khác. Để trống thì app dùng mã hệ thống.
- **Bảng Công việc:** cột Mã hiện mã máy, bên dưới là mã chuyền nếu máy thuộc chuyền.
- **Quét QR xem lịch sử sự cố:**
  - Quét tem máy thì màn xác nhận có thêm dòng **Lịch sử sự cố (n lần)**, bấm vào để xem.
  - Hồ sơ máy có thẻ **Sự cố**: số lần sửa, tổng giờ dừng máy, lần gần nhất, và từng lần sửa với mô tả, nguyên nhân, kết quả.
  - Chuyền cũng in được tem QR. Quét tem chuyền (hoặc gõ mã hiển thị) sẽ mở trang chuyền, có mục **Lịch sử sự cố của chuyền** gồm mọi máy trong chuyền.
- Nâng cấp: dán `Code.gs-v2.7.0.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Máy chủ tự thêm cột `MaHT` vào trang `May` và `Chuyen`.

## Điểm mới của v2.6.0: Ghi sửa chữa theo mẫu 疑难故障

- **Công việc → Ghi sửa chữa:** ghi lại việc sửa chữa đã làm xong, lưu là xong luôn, không cần ai xác nhận. Quản lý và nhân viên đều ghi được.
  - 3 ô theo bảng giấy: **Mô tả sự cố 问题描述**, **Phân tích nguyên nhân 分析原因**, **Kết quả xử lý 处理结果**. Mỗi dòng là một ý, app tự đánh số 1. 2. 3. Có nút chọn nhanh nguyên nhân thường gặp.
  - Kèm thiết bị, ngày sửa, người xử lý và người làm cùng, thời gian dừng máy, linh kiện thay.
  - Lưu xong máy chủ tự dịch sang tiếng Trung (gõ tiếng Trung thì dịch sang tiếng Việt).
- Việc sửa chữa được giao rồi báo xong cũng dùng đúng 3 ô này.
- **Báo cáo tháng → Xuất Excel**, trang `Sua chua` theo mẫu 可悦设备疑难故障处理过程及分析: mỗi ô tiếng Trung ở trên, tiếng Việt ở dưới; có cột Ngày (đủ năm), Người xử lý, Dừng máy (giờ). Tất cả việc sửa chữa trong tháng đều vào bảng.
- Danh sách chọn người (giao việc, người làm cùng) hiện cả tên tiếng Trung.
- Nâng cấp: dán `Code.gs-v2.6.0.txt` → Lưu → Quản lý triển khai → Phiên bản mới.

## Điểm mới của v2.5.0: chuyền sản xuất, Bảo dưỡng gọn hơn

- **Chuyền sản xuất:** 16 chuyền theo Sổ cái quản lý cơ sở vật chất (VKY-PR-E01-03): VKY01–VKY04, VKY06, VKY08–VKY10, VKY12, VKY13, VKY15, VKY16 (VKYC4), VKY17, VKY18, VKY21, VKY23.
  - Mỗi chuyền có trang riêng: các máy trong chuyền với hạn bảo dưỡng của từng máy, và thông tin theo sổ cái (mã số thiết bị, quy cách, nhà sản xuất, tốc độ, xưởng, ngày sản xuất, ngày cải tạo, ngày về Việt Nam).
  - Máy in phun 喷印机 VKYxx và máy hút bụi "Máy hút bụi VKYxx" được tự xếp vào chuyền cùng số (từ v2.5.1). Máy khác chọn chuyền ở **Sửa máy → Chuyền sản xuất**, hoặc bấm **Thêm máy vào chuyền** ở trang chuyền.
  - Quản lý sửa được thông tin chuyền (**Sửa thông tin**). Google Sheet có trang mới `Chuyen`, trang `May` thêm cột `Chuyen` ở cuối.
- **Bảo dưỡng · Tổng quan** (mặc định): máy quá hạn, đến hạn hôm nay, sắp đến hạn mỗi loại gom thành một dòng, bấm vào mới hiện danh sách. Dưới là các chuyền dạng ô (đỏ = có máy quá hạn) và thiết bị khác gom theo nhóm. Lịch năm / tháng vẫn còn ở hai nút bên cạnh.
- **Thiết bị:** khi không tìm, không lọc thì cũng hiện gọn như trên.
- **Thiết bị trên máy tính** cũng hiện gọn: các chuyền dạng ô, thiết bị khác mỗi nhóm một dòng, bấm mới hiện bảng.
- **Linh kiện của chuyền:** trang chuyền có mục "Linh kiện của chuyền" gom linh kiện của mọi máy trong chuyền, mỗi linh kiện được đối chiếu với tồn kho trong file ERP đã nhập:
  - **Lỗi (đỏ):** mã không có trong ERP, linh kiện chỉ có trong app (ERP không có), quy cách khác ERP, hết hàng.
  - **Cảnh báo (cam):** chưa liên kết mã ERP nhưng ERP có mã cùng quy cách, tồn ít hơn số lắp trên máy, dưới tồn tối thiểu.
  - Thêm / sửa linh kiện: chọn máy trong chuyền rồi tìm linh kiện trong kho ERP như ở hồ sơ máy.
  - **Mục riêng "Linh kiện theo chuyền"** (nút ở đầu phần Chuyền sản xuất): mỗi chuyền một dòng kèm số lỗi; **Xuất Excel** cho một chuyền hoặc tất cả chuyền (trang Tổng hợp, trang "Can xu ly" gom các linh kiện lỗi / cảnh báo, mỗi chuyền một trang).
- **Nhập linh kiện từ Excel** (Linh kiện theo chuyền → mục "Nhập linh kiện từ file Excel", Quản lý):
  - **Tải bảng mẫu:** file có trang "Linh kien" điền sẵn mọi máy đang theo dõi và linh kiện hiện có (Chuyền · Mã máy · Tên máy · Tên linh kiện · Quy cách · Mã ERP · Đơn vị · SL trên máy · Vị trí lắp · Mức độ · Ghi chú), trang "Danh sach may" và trang "Huong dan".
  - **Nhập từ Excel:** chọn file → xem trước: số dòng nhập được, số máy, dòng lỗi (không tìm thấy máy, số lượng sai — bị bỏ qua) và lỗi ERP từng dòng (mã không có trong ERP, quy cách khác, hết hàng…).
  - Chọn **Thêm vào** (giữ linh kiện cũ, trùng tên thì cập nhật) hoặc **Thay toàn bộ** (máy có trong file chỉ còn các dòng trong file) → **Nhập**.
  - Mã ERP nên để ô dạng Văn bản (Text) trong Excel để không mất số 0 ở đầu.
- **Xuất Excel việc đang giao** (nút trong Công việc, Quản lý): trang "Tat ca" liệt kê mọi việc chưa xong (chờ giao, đã giao, đang làm, tạm hoãn) theo hạn; mỗi người một trang riêng (phiếu giao việc) có cột ghi chú / kết quả và dòng ký nhận, để in ra đưa cho từng người. Việc quá hạn tô đỏ ở cột Hạn.
- Nâng cấp: dán `Code.gs-v2.5.1.txt` → Lưu → Quản lý triển khai → Phiên bản mới. Lần mở app đầu tiên máy chủ tự tạo trang `Chuyen` và xếp máy in phun.

## Điểm mới của v2.4.0: tự dịch Việt ↔ Trung trong Công việc

- **Gõ một thứ tiếng, app hiện cả hai.** Gõ tiếng Việt thì máy chủ dịch sang tiếng Trung lúc lưu; gõ tiếng Trung thì dịch sang tiếng Việt. Màn hình luôn hiện tiếng Việt chữ lớn ở trên, tiếng Trung chữ nhỏ ở dưới.
- **Những gì được dịch:**
  - tên việc và mô tả, cả mẫu việc lặp lại (mẫu chỉ dịch một lần, các việc sinh ra mỗi ngày dùng lại bản dịch);
  - kết quả và nguyên nhân hỏng khi ghi xong việc;
  - lý do tạm hoãn, trả lại, huỷ việc;
  - kết quả tự ghi khi xác nhận bảo dưỡng ("Đã xác nhận bảo dưỡng ngày…" · "已确认保养…").

  Không dịch:
  - chữ chỉ có mã và số (ví dụ "M001 - 2026");
  - chữ đã viết sẵn hai thứ tiếng dạng `Việt · 中文`: app tách làm hai;
  - chữ lẫn cả tiếng Việt và tiếng Trung (ví dụ "Bảo dưỡng 喷印机 VKY01"), vì có thể đã là song ngữ. Riêng nút **Giao bảo dưỡng cho người làm** ở hồ sơ máy có tên tiếng Trung, app điền sẵn bản tiếng Trung ("保养 喷印机 VKY01").
- **Sửa bản dịch:** khi sửa một việc, dưới ô Tên việc (và Mô tả) có ô **Bản dịch**. Quản lý sửa được; người ghi việc sửa được khi việc còn chờ giao.
  - Sửa tay thì app giữ nguyên, không dịch đè.
  - Xoá trống ô Bản dịch rồi lưu thì app dịch lại.
  - Đổi tên việc mà không sửa bản dịch thì app dịch lại theo tên mới.
  - Bản dịch của kết quả, nguyên nhân hỏng và lý do chưa sửa tay được.
- **Tìm việc** theo cả tiếng Việt và tiếng Trung.
- **Telegram và Excel song ngữ:**
  - Tin giao việc và tin nhắc việc quá hạn ghi tên việc dạng `Việt · 中文`.
  - Trong file Excel báo cáo tháng, ô tên việc, nguyên nhân và cách xử lý có hai dòng: tiếng Việt, dưới là tiếng Trung.
- **Mất mạng:** việc ghi lúc mất mạng được dịch khi gửi lên máy chủ (lúc có mạng lại).
- **Google lỗi hoặc hết hạn mức dịch trong ngày:** việc vẫn lưu bình thường, tạm thời chỉ có một thứ tiếng.
  - Máy chủ ghi nhớ và tự dịch bù sau ít nhất 1 giờ: mỗi lần app tải dữ liệu dịch thêm vài câu, lúc gửi nhắc hằng ngày dịch nhiều hơn.
  - Chỉ dịch bù các việc trong 60 ngày gần nhất.
- **Chất lượng bản dịch:** dùng Google Dịch có sẵn trong Apps Script (`LanguageApp`), miễn phí, không cần khoá API. Câu kỹ thuật ngắn thường dịch ổn. Tên riêng, cách gọi riêng trong xưởng và chữ viết tắt có thể bị dịch sai, nên mới có ô sửa tay.
- **Hai hàm chạy tay trong Apps Script:**
  - `thuDich`: thử dịch hai câu, để kiểm tra Google Dịch chạy được và cấp quyền nếu Google hỏi.
  - `dichLaiTatCa`: dịch ngay mọi việc còn thiếu bản dịch, ví dụ sau nhiều ngày Google báo hết hạn mức.
- **Google Sheet:**
  - Trang `CongViec` thêm 4 cột ở cuối: `TieuDeDich`, `MoTaDich`, `KetQuaDich`, `NguyenNhanDich`.
  - Trang `ViecLap` thêm 2 cột ở cuối: `TieuDeDich`, `MoTaDich`.
  - Bản dịch của lý do tạm hoãn, trả lại, huỷ nằm trong cột `NhatKy` có sẵn (trường `gcDich`).
  - Máy chủ tự thêm cột ở lần tải dữ liệu đầu tiên sau khi nâng cấp.

## Điểm mới của v2.3.0 (sửa theo lần duyệt giao diện thứ nhất)

- **Bỏ phiếu báo hỏng.** Sửa chữa là một loại việc trong Công việc:
  - Quản lý giao việc sửa chữa cho nhân viên.
  - Nhân viên gặp máy hỏng thì tự ghi việc và đánh dấu "Tôi tự làm việc này" (việc giao luôn cho chính họ).
  - Khi xong, nhân viên ghi kết quả, **nguyên nhân hỏng** và **thời gian dừng máy**; Quản lý xác nhận "Đạt, đóng việc".
- **Thanh tab dưới (iPhone):** Trang chủ · Thiết bị · [Quét QR] · **Công việc** · Điện/Nước.
- **Trang chủ:** nút "Ghi việc, giao việc" thay cho nút "Báo hỏng".
- **Ghi xong việc:** bỏ dòng nhắc chờ Quản lý kiểm tra.
- **Hồ sơ máy:** hai nút "Ghi việc cho máy này" và "Xác nhận bảo dưỡng". Tab Bảo dưỡng có nút xác nhận (Quản lý cũng dùng được) và nút giao bảo dưỡng. Tab Lịch sử gộp bảo dưỡng với các việc của máy.
- **Báo cáo tháng (mới):** nút "Báo cáo tháng" trong Công việc (Quản lý).
  - Tỉ lệ hoàn thành của từng người: được giao, đã xong, %, % xong đúng hạn, quá hạn chưa xong.
  - Danh sách sửa chữa trong tháng, tổng giờ dừng máy.
  - **Xuất Excel**, gồm 3 trang: Sửa chữa · Tỉ lệ hoàn thành · Tất cả việc.
- **Bảng theo người (máy tính):** đầu mỗi cột có thanh tỉ lệ hoàn thành trong tháng.
- **Bảng công việc (máy tính):** màu nhẹ hơn. Trạng thái chỉ còn chấm màu và chữ trên một dòng; dòng quá hạn chỉ có vạch đỏ ở đầu dòng.
- **Google Sheet:** trang `CongViec` có thêm 2 cột ở cuối, `NguyenNhan` và `PhutDung`.

## Điểm mới của v2.2.0: Công việc (ghi việc, giao việc)

- **Ghi việc nhanh:** chỉ bắt buộc tên việc. Chọn thêm loại việc (Sửa nhỏ · Vệ sinh · Lắp đặt / di dời · Cải tiến · Hỗ trợ sản xuất · Bảo dưỡng · Khác), mức ưu tiên (Gấp · Cao · Bình thường), hạn (Hôm nay · Ngày mai · Cuối tuần · chọn ngày), thiết bị, mô tả, ảnh. Nút **"Lưu và ghi tiếp"** để ghi liền nhiều việc.
- **Chỉ giao cho người có tài khoản trong app**, để người đó thấy việc và tự bấm Xong. Mỗi việc 1 người chính, thêm tối đa 5 người làm cùng.
- **Ai ghi việc:** Quản lý / Quản trị ghi và giao luôn được. Kỹ thuật ghi việc thì việc vào mục **Chờ giao** để Quản lý giao.
- **Màn Giao việc:** tích chọn nhiều việc đang chờ, chọn người. Mỗi người hiện **số việc đang làm và số việc quá hạn** để chia đều. Đổi hạn được cho cả nhóm việc.
- **Trên máy tính:** bảng **Theo người**, mỗi người một cột; kéo thẻ việc sang cột người khác để giao hoặc giao lại.
- **Nhân viên:** trang chủ có mục **Việc của tôi** (gồm cả phiếu sửa chữa được giao), xếp việc gấp / sắp hết hạn lên trước. Làm xong bấm **Xong việc** (ghi kết quả, linh kiện / vật tư đã dùng, ảnh) — không phải bấm Bắt đầu, vì ngày giao việc là ngày bắt đầu. Bị vướng thì **Tạm hoãn** kèm lý do.
- **Kiểm tra khi xong:** mỗi việc có ô "Cần Quản lý kiểm tra khi xong". Mặc định bật cho Sửa nhỏ, Lắp đặt, Cải tiến, Khác và mọi việc Gấp; tắt cho Vệ sinh, Hỗ trợ sản xuất, Bảo dưỡng. Quản lý kiểm tra: **Đạt, đóng việc** hoặc **Chưa đạt, trả lại**.
- **Việc lặp lại:** hằng ngày / hằng tuần (chọn thứ) / hằng tháng (chọn ngày). Mỗi ngày app tự tạo việc (khi có người mở app hoặc lúc gửi nhắc hằng ngày); có người làm sẵn thì giao luôn, không thì vào Chờ giao. Không tạo trùng; bật lại sau khi tắt thì không tạo bù những ngày đã tắt.
- **Nối với Sửa chữa và Bảo dưỡng:**
  - Quản lý **giao phiếu báo hỏng** cho một người; phiếu hiện trong "Việc của tôi" của người đó.
  - Trong hồ sơ máy, tab Bảo dưỡng có nút **Giao bảo dưỡng cho người làm**. Việc bảo dưỡng có nút **Xác nhận bảo dưỡng**; xác nhận xong thì việc tự đóng.
  - Hồ sơ máy hiện các việc đang mở của máy, có nút "Ghi việc cho máy này".
- **Trang chủ:** ô **Công việc**; cảnh báo cho Quản lý: *Việc quá hạn*, *Việc chưa giao người làm*, *Việc xong chờ kiểm tra*; cho nhân viên: *Việc của tôi quá hạn*.
- **Telegram:** báo khi giao việc (ghi tên người được giao). Tin nhắc hằng ngày có việc quá hạn và số việc chưa giao.
- **Mất mạng vẫn dùng được:** ghi việc, giao việc và các bước đều vào hàng chờ, gửi đúng thứ tự khi có mạng.
- **Trên Google Sheet:** trang `CongViec` (mỗi dòng một việc) và `ViecLap` (mẫu việc lặp lại).
- **Sửa lỗi:** trang Google Sheet mới chỉ có 26 cột; máy chủ nay tự thêm cột khi bảng cần nhiều hơn.

## Điểm mới của v2.1.0: Sửa chữa và Bảo dưỡng thành mục riêng

> Phần phiếu báo hỏng dưới đây đã bỏ ở v2.3.0; sửa chữa nay là một loại việc trong Công việc.

### Sửa chữa (báo hỏng)
- **Quy trình một phiếu:** Báo hỏng → Nhận sửa → (Chờ linh kiện) → Sửa xong → Quản lý nghiệm thu.
  - Quản lý / Quản trị tự ghi "Sửa xong" thì phiếu đóng luôn.
  - Quản lý có thể **trả lại** (ghi lý do còn lỗi gì) hoặc **huỷ phiếu** (ghi lý do). Người báo tự huỷ được khi chưa ai nhận sửa.
- **Báo hỏng:** từ nút đỏ trên trang chủ, trong hồ sơ thiết bị, hoặc ngay trong bảng xác nhận bảo dưỡng sau khi quét QR.
  - Chọn máy, chọn **mức ảnh hưởng**: Dừng máy / Chạy hạn chế / Không ảnh hưởng.
  - Ghi hiện tượng (có nút chọn nhanh: không chạy, kêu to, rò rỉ, quá nóng…), lúc phát hiện hỏng, ảnh hiện trường.
  - Nếu máy đang có phiếu chưa xong, app hiện phiếu đó để tránh báo trùng.
- **Sửa xong:** người sửa, nguyên nhân (chọn nhanh), cách xử lý, **linh kiện đã thay** (chọn từ linh kiện của máy hoặc tìm trong kho ERP), ảnh sau sửa, lúc sửa xong, lúc máy chạy lại.
  - **Thời gian dừng máy** = lúc chạy lại − lúc hỏng, chỉ tính khi mức là "Dừng máy". Phiếu đang mở thì đếm đến hiện tại.
  - Linh kiện mới dùng khi sửa được thêm vào danh sách linh kiện của máy (giống khi bảo dưỡng).
- **Mất mạng vẫn dùng được:** báo hỏng và các bước sau đều vào hàng chờ, gửi lại không tạo trùng, gửi đúng thứ tự khi có mạng.
- **Màn Sửa chữa:** ô tóm tắt (máy đang dừng, phiếu đang mở, chờ nghiệm thu, giờ dừng máy trong tháng), lọc Đang mở / Chờ nghiệm thu / Đã xong / Đã huỷ, tìm kiếm. Trên máy tính là bảng có tiêu đề và phân trang.
- **Trang chủ:** ô "Sửa chữa" và các cảnh báo *Máy đang dừng do hỏng*, *Báo hỏng chưa có người nhận sửa*, *Sửa xong chờ nghiệm thu* (Quản lý).
- **Hồ sơ thiết bị:** nhãn "Đang hỏng, dừng máy" / "Đang sửa chữa", hai nút **Báo hỏng** và **Xác nhận bảo dưỡng**, tab **Sửa chữa** (số lần hỏng 12 tháng, tổng giờ dừng), tab **Lịch sử** gộp bảo dưỡng và sửa chữa.
- **Quét QR** máy đang có phiếu sửa chữa thì mở hồ sơ máy (thấy ngay phiếu), không tự bật bảng xác nhận bảo dưỡng.
- **Telegram:** báo ngay khi có báo hỏng và khi sửa xong (bật/tắt ở **Quản trị → Báo tin**). Tin nhắc hằng ngày có thêm danh sách phiếu chưa xong.
- **Trên Google Sheet:** trang mới `SuaChua`, mỗi dòng một phiếu: số phiếu, máy, trạng thái, mức ảnh hưởng, hiện tượng, các mốc thời gian, người báo / sửa / nghiệm thu, nguyên nhân, cách xử lý, linh kiện, số phút dừng máy, quá trình xử lý.

### Bảo dưỡng dễ thấy hơn
- **Thanh tab dưới (iPhone):** Trang chủ · Thiết bị · **[Quét QR]** · **Sửa chữa** · Điện/Nước. Mục **Cá nhân** chuyển lên nút tròn có chữ cái đầu tên ở góc trên bên phải.
- **Thanh bên (máy tính):** Trang chủ · Thiết bị · **Sửa chữa** · **Bảo dưỡng** · Lịch sử bảo dưỡng · Điện/Nước · Kho linh kiện · Quét QR · Cá nhân.
- **Trang Bảo dưỡng** (trước gọi là "Lịch"): thêm ô tóm tắt Quá hạn / Hôm nay / Sắp đến / Đã làm trong tháng, bấm vào mở danh sách máy đã lọc; bên dưới vẫn là lịch năm/tháng và xuất Excel.

## Điểm mới của v2.0.0

### Giao diện (theo bản thiết kế)
- **Màu và bố cục:** màu xanh dương, ô tổng quan nhiều màu. Màu đỏ chỉ dùng cho cảnh báo.
- **Thanh tab dưới:** Trang chủ · Thiết bị · **[Quét QR]** · Điện/Nước · Cá nhân (bản 2.1.0 đổi Cá nhân thành Sửa chữa, xem ở trên).
- **Trên máy tính:** thanh bên trái, ô tìm chung, bảng có tiêu đề cố định, phân trang và tổng số kết quả.
- **Trang chủ:**
  - **Việc cần làm** đặt ở trên: máy quá hạn / đến hạn / sắp đến, công tơ chưa ghi kỳ hiện tại, ngoại lệ chờ duyệt, tiêu thụ bất thường, linh kiện dưới tồn tối thiểu, việc chờ gửi hoặc gửi lỗi, kỳ chưa khoá, file kho ERP cũ.
  - Bấm vào mỗi cảnh báo sẽ mở đúng danh sách đã lọc.
  - Ô tổng quan nằm bên dưới.
- **Trạng thái đồng bộ** luôn hiện ở góc trên, gồm bốn trạng thái:
  - **Đã đồng bộ**, có giờ đồng bộ gần nhất;
  - **Đang chờ mạng**;
  - **Có dữ liệu chờ đồng bộ (n)**;
  - **Đồng bộ lỗi**.

  Màn **Đồng bộ dữ liệu** liệt kê những gì *chỉ lưu trên máy*. Khi xung đột, màn này cho chọn *giữ bản của tôi* hoặc *dùng bản máy chủ*.
- **Hồ sơ thiết bị:**
  - Có tab Thông tin · Linh kiện · Bảo dưỡng · Lịch sử.
  - Nút lớn **Xác nhận bảo dưỡng** đặt ngay trên đầu.
  - Thêm hai trường "Người phụ trách" và "Ngày đưa vào sử dụng".
- **Quét QR:** có ô **nhập mã thủ công**, hướng dẫn cấp quyền camera, báo khi không mở được camera, nút đèn và chụp ảnh tem.
- **Đăng nhập:** bằng **mã nhân viên + PIN 6 số** (6 chấm). Có nút "Quên PIN?".
- **Số:** viết với khoảng trắng phân cách hàng nghìn (`126 972`), để không nhầm với dấu thập phân. Ngày viết dạng dd/mm/yyyy.

### Điện (mục 2.2 · 2.7 của checklist)
- **Lưu cả hai số:** mỗi công tơ, mỗi kỳ lưu **chỉ số lúc ghi** và **lượng tiêu thụ riêng của kỳ**.
  - Trên sheet `ChiSo` có thêm các cột `KyTruoc`, `CSTruoc`, `TieuThuKy`, `TieuThu`.
  - Tiêu thụ kỳ = (chỉ số kỳ này − chỉ số lần ghi hợp lệ gần nhất) × hệ số nhân. Kỳ đầu tháng lấy số cuối tháng trước.
  - Tổng tháng = tổng tiêu thụ ba kỳ, không cộng các chỉ số tuyệt đối.
- **Sửa, xoá, ghi bù một kỳ:** kỳ sau tự tính lại theo, kể cả khi qua năm.
- **Kỳ trước bị thiếu:** số được tính gộp và đánh dấu `*` (gồm n kỳ chưa ghi).
- **Chỉ số nhỏ hơn kỳ trước:** không nhận như bản ghi thường. Người ghi phải chọn một trong ba lý do:
  - **Thay công tơ:** nhập số cuối công tơ cũ và số đầu công tơ mới;
  - **Quay vòng về 0:** cần khai báo số chữ số của công tơ;
  - **Lý do khác:** kỳ này thành mốc mới, không tính tiêu thụ.

  Lý do là bắt buộc. Kỹ thuật ghi thì phải **chờ Quản lý duyệt**; chưa duyệt thì không cộng vào tổng. Quản lý ghi thì được tự duyệt.
- **Tiêu thụ bất thường:**
  - App so tiêu thụ bình quân **mỗi ngày** với 3 kỳ trước. Cách này tránh báo sai vì kỳ 3 dài từ 8 đến 11 ngày.
  - Ngưỡng mặc định là +50% / −50%. Đặt chung ở **Quản trị → Cảnh báo tiêu thụ bất thường**, hoặc riêng cho từng công tơ.
  - Lệch quá ngưỡng thì người ghi phải đánh dấu "đã kiểm tra lại" mới lưu được.
- **Khoá kỳ:**
  - Quản lý khoá kỳ (khoá luôn các kỳ trước đó). Sau khi khoá, Kỹ thuật không sửa được số.
  - Quản lý muốn sửa phải ghi lý do. Mở lại kỳ cũng phải có lý do.
  - Mọi lần sửa, xoá, duyệt, khoá đều lưu vào trang **NhatKy**: giá trị trước/sau, người sửa, thời gian, lý do. Xem ở **Cá nhân → Nhật ký sửa đổi**.
- **Màn ghi số:**
  - Hiện chỉ số kỳ trước, ô nhập chỉ số hiện tại, tiêu thụ tự tính (có hệ số nhân) và mức so với bình quân.
  - Có ảnh công tơ, người ghi, thời điểm ghi và ghi chú.
  - Mỗi công tơ có thể đặt **bắt buộc chụp ảnh**.
- **Công tơ:**
  - **Cao áp:** vẫn ghi nhiều mã OBIS (1.8.0–4.8.0) như cũ.
  - **Công tơ cấp trên:** công tơ nhánh nằm sau công tơ nhánh khác thì không cộng lần nữa vào tổng nhánh.
  - **Nhóm:** dùng cho bảng tổng hợp theo nhóm. Bấm một nhóm để xem các công tơ trong nhóm, có cột % so với tháng trước.
  - **Loại mới "Nước":** đơn vị m³, ghi cùng 3 kỳ, không cộng vào điện.
- **Bảng tháng:**
  - Ghi **"Tạm tính (n/3 kỳ)"** khi tháng chưa đủ 3 kỳ.
  - Chênh lệch âm (tổng nhánh lớn hơn hạ áp) được tô đỏ, kèm gợi ý kiểm tra công tơ cấp trên hoặc hệ số nhân.
- **Xuất Excel:** có **xem trước** mẫu, số trang, số công tơ, số còn thiếu, ngoại lệ chờ duyệt và kỳ chưa khoá. Sau đó chọn *Quay lại xử lý* hoặc *Vẫn xuất*.

### Offline và đồng bộ (mục 2.3)
- **Hàng chờ:** lưu trong IndexedDB thay cho localStorage, có xin trình duyệt giữ lâu dài.
- **Gửi lại không tạo trùng:** mỗi thao tác có mã riêng (`opId`).
- **Phát hiện xung đột:** nếu số đã bị người khác sửa trong lúc máy này mất mạng, app báo cho người dùng chọn.
- **Ghi lại khi chưa gửi:** sửa số của một công tơ/kỳ đang chờ gửi sẽ cập nhật luôn việc chờ gửi đó, không tạo thêm.

### Linh kiện và ERP (mục 2.5)
- **Chọn linh kiện từ ERP:** phải qua bước **xác nhận mã và đơn vị tính**. Màn này hiện quy cách, tồn tổng, tồn theo vị trí kho, thời điểm nhập file ERP và tồn tối thiểu.
- **Linh kiện trên máy:** có thêm vị trí lắp và mức độ quan trọng.
- **Nhãn:** "ERP" và "Thủ công" tách riêng với nhãn tồn kho. Tồn kho có ba mức: còn / **dưới tối thiểu** / hết.
- **Tồn tối thiểu:** lấy từ cột `安全库存` (tồn tối thiểu) của file ERP, hoặc Quản lý nhập trong app.
- **Nhật ký:** liên kết, bỏ liên kết hoặc đổi mã ERP đều được ghi lại.

### Bảo mật
- **PIN:** không còn bắt buộc khác nhau giữa người dùng. Trước đây thông báo "PIN đã có người dùng" làm lộ PIN của người khác.
- **Khoá khi sai PIN:** sai 5 lần thì khoá theo từng mã nhân viên.
- **Ảnh mới trên Drive:** để **riêng tư**. App lấy ảnh qua máy chủ, cần đăng nhập. Ảnh cũ vẫn xem được.
