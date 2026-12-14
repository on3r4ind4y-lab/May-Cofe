# Wed Order — Coffee & Tea Ordering App (Web & Mobile)

Ứng dụng đặt món F&B đa nền tảng (**Web, Android, iOS**) xây dựng từ 1 codebase bằng **React Native + Expo + Expo Router (TypeScript)**.

## Tính năng đã hoàn thành (Giai đoạn 1 — Customer MVP)

- **Trang chủ & Khám phá**: Tìm kiếm món theo tên/mô tả, lọc theo danh mục (*Tất cả, Cà phê, Trà trái cây, Đồ ăn vặt, Combo*), banner khuyến mãi kèm mã voucher.
- **Chi tiết món & Tùy biến**: Modal chọn kích cỡ (S/M/L), topping (chọn nhiều), mức đường, mức đá và ghi chú cho bếp.
- **Giỏ hàng & Thanh toán**: Tăng/giảm/xóa món, áp mã giảm giá (`WELCOME20`, `SANGNAY15`, `FREESHIP`), chọn hình thức (*Tại bàn / Mang đi / Giao hàng*), hiển thị mã QR chuyển khoản (VietQR).
- **Theo dõi trạng thái đơn (Realtime)**: Thanh tiến trình trực tiếp `Đã nhận đơn` → `Đang pha chế` → `Sẵn sàng phục vụ` (hỗ trợ tự động mô phỏng chuyển trạng thái và nút chuyển bước nhanh để demo).

## Chạy dự án ở local

```bash
# Cài đặt thư viện
npm install

# Chạy dev server (quét QR trên Expo Go hoặc bấm 'w' mở Web)
npx expo start

# Xuất bản bản Web tĩnh (thư mục dist/)
npx expo export -p web
```

## Triển khai GitHub Pages & EAS Build

1. **GitHub Pages (CI/CD)**: Đã cấu hình sẵn tại [deploy-web.yml](.github/workflows/deploy-web.yml). Khi `git push` lên nhánh `main`, GitHub Actions tự động chạy `npx expo export -p web` và deploy lên GitHub Pages (bật *Settings → Pages → Source: GitHub Actions*).
2. **Đóng gói APK Mobile (EAS Build)**:
   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```
