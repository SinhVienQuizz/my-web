# Cài đặt diễn đàn

Diễn đàn dùng Firebase Authentication, Firestore và một Web App Apps Script riêng cho ảnh. Các tệp môn học và Apps Script tải tài liệu hiện có giữ nguyên.

## 1. Cập nhật website

Giải nén gói website. Tải `index.html`, thư mục `quiz-data` và thư mục `forum-chat-drive` lên cùng cấp trong kho GitHub. Giữ nguyên tên thư mục `quiz-data`. Mở website qua HTTPS.

## 2. Quyền Firestore

Mở Firebase Console của dự án đang dùng, vào Firestore Database → Rules. Sao lưu quy tắc hiện tại. Mở `forum-rules-fragment.txt` và ghép các hàm cùng các khối `match` vào bên trong `match /databases/{database}/documents` của quy tắc hiện tại. Giữ các quy tắc đang phục vụ website. Kiểm tra bằng Rules Playground rồi Publish.

Firestore cho phép truy cập nếu bất kỳ quy tắc phù hợp nào cho phép. Nếu đang có quy tắc rộng như `allow read, write: if true` hoặc cho phép mọi tài khoản đăng nhập ghi toàn bộ cơ sở dữ liệu, cần thu hẹp quy tắc đó cho các bộ sưu tập cũ để quyền riêng tư và lệnh cấm của diễn đàn có hiệu lực. Đặc biệt bảo vệ `app_settings/admin_access` khỏi việc sửa bởi người dùng thường. Quy tắc mẫu nhận diện Admin qua danh sách `adminEmails` trong tài liệu này và Gmail chủ sở hữu mặc định. Nếu bạn đổi Gmail chủ sở hữu, cập nhật dòng tương ứng trong tệp mẫu.

Các bộ sưu tập mới gồm `forum_messages`, `forum_profiles`, `forum_identities`, `forum_reports`, `forum_bans` và `app_settings/forum_chat`. Người dùng cần kết nối Google bằng đúng Gmail đang dùng trên website. Admin đăng nhập bằng Gmail và mật khẩu chung như trước, sau đó kết nối Google bằng Gmail đó trong Admin → Diễn đàn. Bước kết nối xác minh tài khoản với Firebase.

## 3. Tạo Apps Script cho ảnh

1. Mở https://script.google.com và tạo dự án mới.
2. Dán toàn bộ nội dung `ForumChatDrive.gs` vào tệp Code.gs rồi lưu.
3. Trong Project Settings → Script Properties, thêm `FIREBASE_WEB_API_KEY` và `FIREBASE_PROJECT_ID`. Giá trị lần lượt là `apiKey` và `projectId` của cấu hình ứng dụng web trong Firebase Console → Project settings → Your apps. Dùng đúng dự án Firebase của website.
4. Chọn Deploy → New deployment → Web app. Chọn Execute as **Me** và Who has access **Anyone**. Cấp quyền Drive và kết nối ngoài khi Google yêu cầu. Sao chép URL kết thúc bằng `/exec`.
5. Trên website, đăng nhập Admin, mở Admin → Diễn đàn, kết nối đúng Gmail Google nếu được yêu cầu. Dán URL vào ô Apps Script ảnh và bấm Lưu URL cho mọi người. URL được lưu trong Firestore.
6. Gửi thử một ảnh. Script tự tạo thư mục `PictureChat` trong Drive của tài khoản triển khai. Ảnh được chia sẻ bằng liên kết để thành viên xem được. Nếu tổ chức chặn chia sẻ công khai, quản trị viên Google Workspace cần cho phép kiểu chia sẻ này.

Script xác minh mã đăng nhập Firebase trước khi nhận ảnh. Hỗ trợ JPEG, PNG, WebP và GIF tối đa 8 MB. Khi sửa mã Apps Script, vào Deploy → Manage deployments và tạo phiên bản triển khai mới.

## 4. Kiểm tra

Mở website bằng hai tài khoản trên hai trình duyệt hoặc thiết bị. Chọn biệt danh ở một tài khoản, gửi tin và ảnh. Bấm avatar để báo cáo trên máy tính hoặc nhấn giữ trên điện thoại. Trong Admin → Diễn đàn, xem Gmail, nội dung gốc, gỡ tin và đặt số ngày cấm. Thử gửi lại từ tài khoản bị cấm rồi gỡ cấm trong Admin.

Nếu có lỗi quyền, kiểm tra Rules của Firestore và đúng dự án Firebase. Nếu ảnh lỗi, kiểm tra URL `/exec`, Script Properties, quyền Drive và bản triển khai Apps Script. Không đăng khóa bí mật hoặc mã đăng nhập lên GitHub.
