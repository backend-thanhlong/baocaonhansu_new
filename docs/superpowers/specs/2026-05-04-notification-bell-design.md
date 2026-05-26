# Thiet ke chuong thong bao he thong

## Muc tieu

Bo sung chuong thong bao trong dashboard de nguoi dung nhan biet nhanh cac su kien can xu ly ma khong phai tu kiem tra tung man hinh.

Phien ban dau dung database va polling nhe. Chua dung WebSocket, SSE, email, SMS hoac push notification.

## Pham vi MVP

Ap dung cho dashboard sau dang nhap:

- Them bieu tuong chuong vao navbar.
- Hien thi so thong bao chua doc.
- Dropdown hien thi toi da 10 thong bao gan nhat.
- Cho phep danh dau tung thong bao la da doc khi bam vao thong bao.
- Cho phep danh dau tat ca la da doc.
- Tao thong bao tu cac luong nghiep vu quan trong.

Khong them trang lich su thong bao rieng trong MVP. Neu can xem lich su dai hon, co the bo sung `/notifications` sau.

## Nguoi nhan va su kien

Admin nhan thong bao khi:

- Co so nop bao cao nhan su moi.
- Co so nop bao cao nghi viec.
- Co so nop bao cao ngung hoat dong.
- Co so cap nhat CCHN/CME.

Co so nhan thong bao khi:

- Bao cao ngung hoat dong duoc duyet.
- Bao cao ngung hoat dong bi tu choi, kem ghi chu xu ly neu co.

## Du lieu

Them bang `Notification`:

```prisma
model Notification {
  id        String    @id @default(cuid())
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      String
  title     String
  message   String
  href      String?
  severity  String    @default("INFO")
  readAt    DateTime?
  metadata  Json?
  createdAt DateTime  @default(now())

  @@index([userId, readAt, createdAt])
  @@index([userId, createdAt])
}
```

Them relation vao `User`:

```prisma
notifications Notification[]
```

Mot thong bao co nhieu nguoi nhan se duoc tao thanh nhieu dong, moi dong gan voi mot `userId`. Cach nay don gian va phu hop voi quy mo hien tai.

## Server actions

Them `actions/notifications.ts`:

- `getUnreadNotificationCount()`
- `getRecentNotifications(limit = 10)`
- `markNotificationAsRead(id)`
- `markAllNotificationsAsRead()`

Them helper noi bo:

- `createNotification(input)`
- `notifyAdmins(input)`
- `notifyFacilityUser(facilityId, input)`

Tat ca action doc/ghi thong bao phai kiem tra session hien tai. Nguoi dung chi duoc doc va cap nhat thong bao cua chinh minh.

## UI

Them `NotificationBell` vao `components/shared/notification-bell.tsx`.

Navbar truyen `role` va `name` nhu hien tai, khong can truyen notification data tu server. `NotificationBell` la client component tu goi server actions khi mount va poll lai moi 45 giay.

Dropdown gom:

- Tieu de "Thong bao".
- Badge so chua doc.
- Danh sach thong bao gan nhat.
- Trang thai rong khi chua co thong bao.
- Nut "Danh dau tat ca da doc".

Mau sac theo `severity`:

- `INFO`: thong bao thong thuong.
- `SUCCESS`: thao tac da duoc duyet.
- `WARNING`: can xu ly hoac bi tu choi.

## Luong du lieu

Khi mot action nghiep vu ghi du lieu thanh cong, action do tao notification trong cung transaction neu dang co transaction. Neu action hien tai khong dung transaction, tao notification ngay sau khi ghi du lieu thanh cong.

Sau khi tao notification, revalidate cac path dashboard lien quan. Navbar dung polling nen khong phu thuoc vao revalidate de cap nhat badge.

Khi nguoi dung bam thong bao:

1. Goi `markNotificationAsRead(id)`.
2. Neu thong bao co `href`, dieu huong den `href`.
3. Cap nhat badge va danh sach cuc bo.

## Loi va bao mat

- Neu load thong bao loi, dropdown hien thi trang thai loi ngan gon va cho bam tai lai.
- Neu mark read loi, giu nguyen trang thai hien tai.
- Khong tra thong bao cua user khac.
- `notifyAdmins` chi tao thong bao cho user role `ADMIN`.
- `notifyFacilityUser` chi tao thong bao cho user gan voi co so do.

## Kiem thu

Kiem tra bang:

- `npm.cmd run lint`
- `npm.cmd run build`
- `npx prisma generate`

Kiem tra thu cong:

- Admin thay badge khi co so nop bao cao ngung hoat dong.
- Co so thay thong bao khi admin duyet hoac tu choi bao cao ngung hoat dong.
- Bam thong bao thi chuyen dung trang va thong bao khong con la chua doc.
- "Danh dau tat ca da doc" xoa badge.

