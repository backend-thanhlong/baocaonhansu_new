# Thiết kế luồng lưu tạm và nộp báo cáo

## Mục tiêu

Tất cả báo cáo do cơ sở lập phải đi qua hai bước:

1. Cơ sở nhập thông tin, tải hồ sơ đính kèm và bấm **Lưu tạm**.
2. Sau khi kiểm tra lại, cơ sở bấm **Nộp báo cáo đến Sở Y tế**.

Admin chỉ tiếp nhận dữ liệu sau bước nộp báo cáo. Bản lưu tạm chỉ thuộc về cơ sở tạo ra và không xuất hiện trong các màn hình admin.

## Phạm vi áp dụng

Áp dụng cho bốn luồng báo cáo hiện có:

- Báo cáo thêm nhân sự mới.
- Báo cáo nghỉ việc.
- Cập nhật CCHN / CME.
- Báo cáo cơ sở ngưng hoạt động.

Các báo cáo in danh sách nhân sự và các trang quản trị tài khoản/cơ sở không nằm trong phạm vi này.

## Mô hình dữ liệu

Thêm bảng `ReportDraft` dùng chung cho mọi loại báo cáo.

Các trường chính:

- `id`, `facilityId`, `createdBy`.
- `type`: `PERSONNEL_CREATE`, `PERSONNEL_RESIGNATION`, `PERSONNEL_CERT_UPDATE`, `FACILITY_CLOSURE`.
- `status`: `DRAFT`, `SUBMITTED`.
- `payload`: JSON lưu dữ liệu biểu mẫu đã chuẩn hóa.
- `attachments`: JSON lưu danh sách object name và tên file đã tải lên MinIO.
- `submittedAt`, `createdAt`, `updatedAt`.

Sau khi `SUBMITTED`, bản nháp không được sửa nữa. Việc nộp sẽ thực thi nghiệp vụ hiện có để tạo hoặc cập nhật dữ liệu thật.

## Luồng nghiệp vụ

### Lưu tạm

Action lưu tạm kiểm tra đăng nhập, quyền cơ sở và trạng thái cơ sở. Sau đó action validate mức tối thiểu để lưu được nháp, gồm loại báo cáo hợp lệ, quyền sở hữu dữ liệu liên quan và định dạng payload cơ bản.

Với file đính kèm, UI tiếp tục tải file qua `/api/upload` trước, rồi lưu object name vào nháp. Nếu người dùng đã lưu nháp và mở lại form, UI hiển thị danh sách file đã tải.

### Nộp báo cáo

Action nộp báo cáo đọc nháp `DRAFT`, kiểm tra cơ sở sở hữu nháp, validate đầy đủ theo quy tắc hiện hành, rồi thực hiện nghiệp vụ:

- `PERSONNEL_CREATE`: tạo `Personnel`.
- `PERSONNEL_RESIGNATION`: tạo `ResignationRecord` và chuyển nhân sự sang `RESIGNED`.
- `PERSONNEL_CERT_UPDATE`: cập nhật `Personnel` và tạo `PersonnelChangeLog`.
- `FACILITY_CLOSURE`: tạo `FacilityClosureReport` trạng thái `PENDING`.

Sau khi nghiệp vụ thành công, nháp chuyển sang `SUBMITTED`. Nếu nghiệp vụ lỗi, nháp vẫn là `DRAFT` để cơ sở sửa và nộp lại.

## Giao diện

Mỗi form báo cáo có hai hành động chính:

- **Lưu tạm**: lưu nháp, ở lại hoặc quay về danh sách nháp tùy màn hình hiện tại.
- **Nộp báo cáo đến Sở Y tế**: nộp nháp đã lưu; admin chỉ thấy kết quả sau thao tác này.

Cơ sở có thêm vùng hiển thị các bản nháp theo loại báo cáo để mở lại và nộp tiếp. Các thông báo hiện tại đổi từ "gửi báo cáo" thành "lưu tạm" hoặc "nộp báo cáo" đúng ngữ cảnh.

## Trang admin

Các trang admin hiện có giữ nguyên nguồn dữ liệu chính:

- Tổng hợp nhân sự đọc từ `Personnel`.
- Nghỉ việc đọc từ `ResignationRecord`.
- Nhật ký CCHN / CME đọc từ `PersonnelChangeLog`.
- Ngưng hoạt động đọc từ `FacilityClosureReport`.

Vì bản nháp nằm ở `ReportDraft`, admin không thấy nháp cho đến khi cơ sở nộp và dữ liệu thật được tạo.

## Ràng buộc và lỗi

- Cơ sở ngưng hoạt động không được tạo nháp báo cáo mới, trừ khi chỉ xem lại dữ liệu đã có.
- Một nháp đã nộp không được sửa hoặc nộp lại.
- Báo cáo nghỉ việc phải kiểm tra nhân sự còn thuộc cơ sở và đang làm việc tại thời điểm nộp.
- Báo cáo cập nhật CCHN / CME phải kiểm tra nhân sự còn đang làm việc tại thời điểm nộp.
- Báo cáo ngưng hoạt động vẫn giữ ràng buộc không có báo cáo `PENDING` trùng cho cùng cơ sở.

## Kiểm thử

Kiểm tra tối thiểu:

- Lưu tạm từng loại báo cáo không tạo dữ liệu admin.
- Nộp từng loại báo cáo tạo đúng dữ liệu thật và cập nhật UI.
- Không sửa/nộp lại nháp đã `SUBMITTED`.
- Admin không thấy nháp trong các trang báo cáo.
- Các ràng buộc quyền sở hữu và trạng thái cơ sở vẫn được áp dụng trong server actions.
