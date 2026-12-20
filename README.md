# Memento

[Tra từ và ôn tập](https://modwwe.github.io/memento/) · [Nguồn ảnh](PHOTOS.md) · [Thuật ngữ](GLOSSARY.md)

Memento giúp người học tra từ Anh–Việt, chọn nhóm nghĩa và ôn bằng thẻ có hình minh họa cùng giọng đọc tiếng Anh. Kho từ và hình nằm trong repo. Không cần đăng nhập hay khóa API.

## Dùng thử

1. Tra **light**. “Ánh sáng”, “nhẹ” và “thắp sáng” có hình và lịch ôn riêng. Các bản dịch gần nhau như “nhẹ, nhẹ cân” nằm trên cùng một thẻ.
2. Bấm **Thêm vào bộ nhớ** ở nghĩa bạn muốn học. Bấm bút chì nếu muốn sửa nội dung, ví dụ hoặc chọn hình. **Gộp thêm** cho phép ghép nhiều nhóm cùng từ loại. Khi không tìm thấy từ, bạn có thể tự tạo thẻ.
3. Vào **Ôn tập**. Tự nhớ đáp án trước khi lật thẻ bằng phím cách. Dùng phím 1, 2, 3 hoặc 4 tương ứng với Quên, Khó, Nhớ hoặc Dễ. Chọn Quên nếu trả lời sai. FSRS tính thời điểm ôn tiếp theo theo từng thẻ.
4. Trong **Cài đặt**, chọn giọng Mỹ hoặc Anh và bật tự đọc nếu muốn. Trình duyệt sử dụng giọng có trên thiết bị. Một số giọng có thể cần mạng.
5. Dùng **Xuất bộ nhớ** để sao lưu thẻ và tiến độ vào JSON. **Nhập bộ nhớ** ghép thẻ theo từ, từ loại và nghĩa, giữ lần ôn gần hơn khi trùng.

Bộ nhớ, từ vừa tra và cài đặt được lưu trong localStorage của trình duyệt. Dữ liệu học không được đẩy lên kho GitHub. Không có đồng bộ tài khoản. Xóa dữ liệu trang, đổi trình duyệt hoặc đóng phiên ẩn danh có thể làm mất thẻ nếu chưa xuất bản sao.

## Kho từ hoạt động thế nào

- Kho có 112.266 từ và cụm từ. Danh sách gợi ý nằm ở `data/words.json`. Từ điển chia thành 26 tệp theo chữ cái đầu. Trình duyệt chỉ tải phần đang tra.
- Trong cùng một từ loại, Memento so sánh cụm dịch, nhóm từ đồng nghĩa và các cặp bản dịch hay đi chung trong nhiều mục từ. Quy tắc tránh ghép các chú thích trong ngoặc. Một số từ thông dụng có nhóm nghĩa, ví dụ và hình được chọn thủ công trong `tools/editorial.json`.
- Hình ưu tiên theo nghĩa, sau đó theo từ khóa tiếng Việt và tiếng Anh. Khi thiếu hình sát nghĩa, ứng dụng dùng biểu tượng theo từ loại. Hình không được tạo bằng AI.
- Dữ liệu cộng đồng có thể thiếu phiên âm, ví dụ hoặc có nghĩa ít dùng. Quy tắc gộp nghĩa và chọn ảnh có thể nhầm. Bạn có thể sửa thẻ trước hoặc sau khi lưu.

## Nguồn dữ liệu

- Các mục từ trong `data/*.json` biên soạn từ [Wiktionary tiếng Việt](https://vi.wiktionary.org/) qua [Kaikki / Wiktextract](https://kaikki.org/viwiktionary/rawdata.html), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Ghi công các tác giả Wiktionary. Xem mục gốc và lịch sử đóng góp bằng cách thay `light` trong [trang ví dụ](https://vi.wiktionary.org/wiki/light?action=history). Bản dùng tại đây lọc tiếng Anh, rút gọn, gộp nghĩa, chọn ví dụ và bổ sung nội dung biên tập. Phần dữ liệu từ điển đã chỉnh sửa được chia sẻ cùng giấy phép.
- [13 ảnh từ Wikimedia Commons](PHOTOS.md) có thông tin tác giả, nguồn và giấy phép riêng.
- [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) qua [@lobehub/fluent-emoji-3d 1.1.0](https://www.npmjs.com/package/@lobehub/fluent-emoji-3d), [MIT](vendor/fluent-emoji-LICENSE.txt). 1.161 hình được đóng thành các bảng ảnh WebP. Nhãn và từ khóa từ [Emojibase 18](https://github.com/milesj/emojibase), [MIT](vendor/emojibase-LICENSE.txt) và [Unicode CLDR](https://www.unicode.org/license.txt).
- [ts-fsrs 6.0.1](https://github.com/open-spaced-repetition/ts-fsrs) · [MIT](vendor/ts-fsrs-LICENSE.txt).
- Phông [Be Vietnam Pro](vendor/be-vietnam-pro-LICENSE.txt) và [Lora](vendor/lora-LICENSE.txt) từ [Fontsource](https://fontsource.org/) theo OFL 1.1.

## Chạy và kiểm thử

Mã web tĩnh chạy trực tiếp trên GitHub Pages từ thư mục gốc nhánh main. Để chạy cục bộ, mở terminal tại thư mục dự án, chạy `python -m http.server 8926 --bind 127.0.0.1` và truy cập [localhost](http://127.0.0.1:8926/). Mở trực tiếp bằng file:// sẽ chặn tải mô-đun và dữ liệu.

- Kiểm thử logic bằng Node.js 24 với `node --test tests/*.test.mjs`.
- Kiểm thử giao diện cần Chrome, Playwright và máy chủ cục bộ. Chạy `node tests/browser.cjs` hoặc truyền URL vào cuối lệnh để thử bản đã đăng. Mỗi lượt dùng ngữ cảnh trình duyệt riêng.
- Để cập nhật từ điển, lấy [tệp JSONL nén](https://kaikki.org/viwiktionary/raw-wiktextract-data.jsonl.gz) rồi chạy `node tools/build.mjs đường-dẫn-đến-tệp.gz`. Kiểm tra lại số lượng từ và chạy test sau khi cập nhật.
- Để tạo lại các bảng ảnh, giải nén hai gói npm nêu trên thành `emojibase-data/package` và `fluent-emoji-3d/package` trong cùng thư mục. Với sharp có sẵn, chạy `node tools/art.cjs đường-dẫn-thư-mục`. Trang đã có sẵn tất cả tệp cần chạy.
