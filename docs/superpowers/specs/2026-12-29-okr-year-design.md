# Năm OKR (tạo năm mới, chuyển năm)

**Mục đích:** mở kỳ 2027 mà không trộn với 2026. 2026 được giữ để tra cứu và vẫn sửa được (không có khóa năm).

**Đã chốt với người dùng**
- Ô chọn năm ở sidebar; mọi trang OKR, tìm kiếm và tạo mục theo năm đang chọn. Viewer cũng chuyển năm được.
- "Tạo năm mới" (admin): tích chọn mục tiêu của năm trước để sao chép cùng toàn bộ mục con. Trạng thái về "Chưa bắt đầu", tiến độ 0%, ngày/deadline để trống. Bản gốc không đổi. Không tích gì = năm trống.
- Mặc định mở năm hiện tại, nên 1/1/2027 mọi người tự thấy 2027.
- Kế hoạch tháng giữ nguyên (đã có năm riêng).

**Phương án**
1. *(chọn)* Cột `OkrItem.year` + bảng `OkrYear`. Dữ liệu cũ tự nhận 2026, lọc đơn giản, năm trống vẫn tồn tại.
2. Mỗi năm một database: tách hẳn nhưng phải cài đặt lại hằng năm, khó xem chéo.

**Quyết định khi làm**
- Năm đang chọn lưu ở cookie `okr_year` 8 giờ, để lựa chọn cũ không che năm mặc định mãi.
- Chỉ tạo được năm kế tiếp, và không quá năm sau: tránh gõ nhầm năm.
- "Tính vào tiến độ chung" của bản sao trở về mặc định (có tính).
- Mục con luôn cùng năm với mục cha; không chuyển mục sang cha ở năm khác.

**Kế hoạch:** schema + migration → API → giao diện → test → thử trên trình duyệt. Production: sao lưu, chạy migration, rồi deploy, sau khi người dùng đồng ý.
