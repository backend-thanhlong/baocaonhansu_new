# Thiết kế luồng báo cáo nhân sự: nhập, in, đính kèm, nộp

## Mục tiêu

Cơ sở lập báo cáo nhân sự mới theo đúng trình tự nghiệp vụ:

1. Nhập thông tin nhân sự.
2. In báo cáo từ dữ liệu đã nhập.
3. Đính kèm báo cáo đã ký và các hồ sơ liên quan.
4. Nộp báo cáo đến Sở Y tế.

Sau khi nộp thành công, hệ thống tạo ngay bản ghi `Personnel`. Nhân sự mới xuất hiện trong danh sách của cơ sở và trong báo cáo tổng hợp của Sở Y tế/Admin. Không có bước chờ duyệt.

## Phạm vi

Áp dụng cho màn hình `/facility/personnel/create` và luồng `PERSONNEL_CREATE`.

Không thay đổi nghiệp vụ duyệt báo cáo ngưng hoạt động, nghỉ việc, hoặc cập nhật CCHN/CME, trừ khi cần dùng chung kiểu dữ liệu tệp đính kèm.

## Phương án chọn

Giữ mô hình `ReportDraft` hiện tại và bổ sung bước in báo cáo từ bản nháp.

Lý do:

- Phù hợp với code hiện có: form đã lưu nháp bằng `saveReportDraft`, nộp bằng `submitReportDraft`.
- Không tạo nhân sự chính thức trước khi người dùng bấm nộp.
- Cho phép người dùng in đúng dữ liệu đang chuẩn bị báo cáo, kể cả khi nhân sự chưa tồn tại trong bảng `Personnel`.
- Ít thay đổi DB và ít rủi ro hơn so với tạo bảng báo cáo mới.

## Luồng người dùng

### 1. Nhập thông tin

Người dùng vào `/facility/personnel/create` và nhập thông tin nhân sự mới. Form tiếp tục dùng `ReportDraft` loại `PERSONNEL_CREATE`.

Nút **Lưu tạm** lưu payload vào bản nháp. Bản nháp chưa xuất hiện ở màn hình Admin và chưa tạo `Personnel`.

### 2. In báo cáo

Sau khi đã lưu tạm, người dùng có nút **In báo cáo** trên form.

Nút này mở trang in riêng cho bản nháp, ví dụ:

`/facility/personnel/create/print?draftId=<draftId>`

Trang in đọc `ReportDraft` theo `draftId`, kiểm tra bản nháp thuộc đúng cơ sở hiện tại, rồi render mẫu báo cáo nhân sự mới từ `payload`.

Trang in không đọc từ `Personnel`, vì ở thời điểm này nhân sự chưa được nộp và chưa phải dữ liệu chính thức.

### 3. Đính kèm tệp

Sau khi in và ký báo cáo, người dùng quay lại form để tải tệp đính kèm.

Tệp nên được phân loại để dễ kiểm tra:

- `SIGNED_REPORT`: bản báo cáo đã in/ký/đóng dấu.
- `DIPLOMA`: văn bằng chuyên môn.
- `CV`: sơ yếu lý lịch.
- `HEALTH_CHECK`: giấy khám sức khỏe.
- `CONTRACT`: hợp đồng lao động.
- `TRAINING`: hồ sơ đào tạo/tập huấn nếu có.
- `OTHER`: tệp khác.

Mức tối thiểu để được nộp:

- Bắt buộc có `SIGNED_REPORT`.
- Bắt buộc có `DIPLOMA`, `CV`, `HEALTH_CHECK`, và `CONTRACT`.
- Bắt buộc có `TRAINING` khi người dùng đánh dấu nhân sự đã đào tạo/tập huấn.
- `OTHER` là nhóm bổ sung, không dùng để thỏa điều kiện bắt buộc.

Phiên triển khai này sẽ bổ sung nhãn loại tệp cho từng file upload. Mỗi loại bắt buộc phải có ít nhất một file trước khi được nộp báo cáo.

### 4. Nộp báo cáo đến Sở Y tế

Nút **Nộp báo cáo đến Sở Y tế** thực hiện:

1. Lưu lại payload và attachments mới nhất vào `ReportDraft`.
2. Gọi `submitReportDraft(draftId)`.
3. Server validate dữ liệu bắt buộc, quyền cơ sở, trạng thái cơ sở, CCCD trùng, và tệp đính kèm.
4. Nếu hợp lệ, tạo `Personnel`.
5. Cập nhật `ReportDraft.status = SUBMITTED` và `submittedAt`.
6. Điều hướng về `/facility/personnel`.

Nếu có lỗi, bản nháp vẫn giữ trạng thái `DRAFT` để người dùng sửa và nộp lại.

## Trạng thái UI

Form có bốn hành động rõ ràng:

- **Lưu tạm**: luôn khả dụng khi cơ sở còn hoạt động.
- **In báo cáo**: chỉ khả dụng sau khi đã có `draftId`.
- **Đính kèm tệp**: lưu file vào draft.
- **Nộp báo cáo đến Sở Y tế**: chỉ khả dụng sau khi đã có `draftId` và có tệp đính kèm tối thiểu.

Khi chưa lưu tạm, UI hiển thị nhắc người dùng lưu trước khi in hoặc nộp.

Sau khi nộp thành công, form không cho sửa lại bản nháp `SUBMITTED`. Người dùng xem nhân sự ở danh sách chính.

## Dữ liệu

Tiếp tục dùng bảng `ReportDraft`:

- `type = PERSONNEL_CREATE`.
- `payload`: thông tin nhân sự.
- `attachments`: danh sách tệp đã upload.
- `status`: `DRAFT` hoặc `SUBMITTED`.

Nếu phân loại tệp, kiểu attachment nên mở rộng từ:

```ts
type ReportDraftAttachment = {
  objectName: string;
  name: string;
};
```

thành:

```ts
type ReportDraftAttachment = {
  objectName: string;
  name: string;
  category: "SIGNED_REPORT" | "DIPLOMA" | "CV" | "HEALTH_CHECK" | "CONTRACT" | "TRAINING" | "OTHER";
};
```

Parser attachment cần tương thích ngược: tệp cũ chưa có `category` được xem là `OTHER`.

## Kiểm tra lỗi

Server action phải tiếp tục là nơi quyết định cuối cùng:

- Người dùng phải đăng nhập với role `FACILITY`.
- Cơ sở phải còn `ACTIVE`.
- Attachment object name phải nằm dưới prefix facility hiện tại.
- CCCD không được trùng với nhân sự đã tồn tại.
- Nếu đánh dấu có CCHN thì phải có số, ngày cấp, nơi cấp.
- Nếu đánh dấu có đào tạo thì phải có ngày và nơi đào tạo.
- Không cho nộp bản nháp đã `SUBMITTED`.

## Kiểm thử

Kiểm tra tối thiểu:

- Lưu tạm không tạo `Personnel`.
- Trang in draft hiển thị đúng dữ liệu vừa nhập.
- Không thể in draft của cơ sở khác.
- Không thể nộp khi thiếu tệp bắt buộc.
- Nộp hợp lệ tạo `Personnel`, đổi draft sang `SUBMITTED`, và nhân sự xuất hiện ở `/facility/personnel`.
- Nộp với CCCD trùng trả lỗi rõ ràng và giữ draft ở `DRAFT`.
- Build và lint thành công.
