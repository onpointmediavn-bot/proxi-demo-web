// ẢNH NHÂN VẬT Ở GIỮA SÂN KHẤU – để trống thì hiện hình người giữ chỗ.
// Đặt file vào assets/avatar/ rồi ghi đường dẫn, nhận 3 loại:
//   'assets/avatar/avatar.png'  (ảnh đã xoá nền)
//   'assets/avatar/avatar.webm' (video đã xoá nền)
//   'assets/avatar/avatar.glb'  (mô hình 3D)
export const NHAN_VAT = 'assets/avatar/nhan-vat.webp';

// DANH SÁCH DỰ ÁN – thay dần bằng thông tin thật.
// anh: để trống = web tự vẽ ảnh giữ chỗ. Khi có ảnh chụp website thật,
//      đặt file vào assets/shots/ rồi ghi tên file, ví dụ anh: 'assets/shots/mc-abc.webp'
// mau: số thứ tự bộ màu giữ chỗ (0–6)
const NGHE = [
  'MC sự kiện', 'DJ', 'Ca sĩ', 'MC đám cưới', 'Diễn giả', 'MC song ngữ',
  'Nhạc công', 'Vũ công', 'MC truyền hình', 'Nghệ sĩ hài', 'DJ & Producer', 'MC gala',
  'Ca sĩ phòng trà', 'Người dẫn podcast', 'MC thể thao',
];

export const PROJECTS = Array.from({ length: 30 }, (_, i) => ({
  ten: '[cần điền tên khách]',
  nghe: NGHE[i % NGHE.length],
  nam: '[cần điền năm]',
  moTa: 'Ý tưởng thiết kế: [cần điền]. Ảnh trên đây là ảnh giữ chỗ — sẽ thay bằng ảnh chụp website thật ProXi đã làm.',
  link: '',
  anh: '',
  mau: i % 7,
}));
