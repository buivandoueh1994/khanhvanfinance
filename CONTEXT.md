# CONTEXT & HANDOFF — Hệ Sinh Thái Website & Content Engine Chị Khánh Vân (`khanh-van` | Green Power Group)

> **Cập nhật bàn giao:** `2026-12-29`
> **Hội thoại tiền nhiệm (đã archive):** `733f7bcb-154b-459e-8764-411c9871cbb3`
> **Thư mục dự án gốc (`projectId: 129c5bef-fede-48de-b610-71603270b466`):** `/Users/dobui/MyDocs/C Van`
> **Chủ sở hữu thương hiệu:** Chị Nguyễn Thị Vân (**Khánh Vân**) — **Territory Head** tại Manulife Việt Nam, người sáng lập & dẫn dắt **Green Power Group** (tiền thân từ đơn vị hạt nhân `HCM69` năm 2018; nay quy tụ **gần 100 nhân sự cấp quản lý** và **hơn 500 anh chị em** tại các khu vực `HCM69`, `MN111`, `SG168`, `SG169`, `GVA01`, `HCM02`, `HCM03`).

---

## 1. Tổng Quan Kiến Trúc & Tài Nguyên Production Hiện Tại

### 1.1. Ba Phân Hệ Web Đang Chạy Thực Tế
1. **Website Thương Hiệu Chính Thức (`https://www.khanhvanfinance.com`):**
   - **Mã nguồn:** `/Users/dobui/MyDocs/C Van` (`React 18 + TypeScript + Vite 5 + TailwindCSS v3`).
   - **GitHub Repo:** `git@github.com:buivandoueh1994/khanhvanfinance.git` (nhánh `main`, commit mới nhất `e7c513d`).
   - **Hạ tầng Hosting hiện hành (Đã chuyển sang Cloudflare Workers ngày `11/12/2026`):**
     - Cấu hình tại `wrangler.jsonc` & `worker.js` (Cloudflare Account ID: `6d7190d495c63e7c465cc3be3ecb85ad`, worker name: `khanhvanfinance`).
     - `worker.js` phục vụ đồng thời:
       - Static SPA + pre-rendered SEO HTML từ `./dist` (`env.ASSETS`).
       - 3 Serverless API nội bộ: `/api/chat` (`api/chat.js`), `/api/lead` (`api/lead.js`), `/api/leader-profile` (`api/leader-profile.js`).
       - Reverse proxy nguyên vẹn `/troly` và `/troly/*` sang `https://tro-ly-khanh-van.vercel.app`.
   - **Các chuyên trang chính trên domain:**
     - `/` — Trang chủ Thương hiệu cá nhân Khánh Vân (Câu chuyện, Thư viện 109 Video thực chiến, Góc nhìn & Bài viết, Tủ sách quản trị, Gia đình & Phong cách sống, Form liên hệ).
     - `/bai-viet/<slug>` — Trang bài viết chuyên sâu (được `scripts/postbuild-routes.mjs` pre-render thành file tĩnh `dist/bai-viet/<slug>.html` có đủ `<title>`, `canonical`, `og:title`, `og:description`, `og:image` `16:10` riêng cho Zalo/Facebook preview và tự động ghi `public/sitemap.xml`).
     - `/green-power` (alias `/vung-khanh-van`, `/green-power-group`) — Chuyên trang tổ chức **Green Power Group** (Sơ đồ vùng, Hồ sơ 50+ Quản lý, Văn hóa rèn nghiệp vụ 9h sáng, Lộ trình chuyển ngành GTF 2026).
     - `/nhung-chuyen-di` (alias `/dong-hanh-cung-khanh-van`) — Chuyên trang 11 chương hành trình qua hơn 16 quốc gia (141 ảnh + 8 video `yuv420p +faststart`).
     - `/ho-so-quan-ly` & `/quan-ly-ho-so-leader?xem=<LEADER_ADMIN_KEY>` — Cổng tự điền/cập nhật hồ sơ Quản lý (có bảo vệ bằng Mã PIN cá nhân HMAC-SHA256) và Bảng tổng hợp nội bộ (`noindex, nofollow`).

2. **Ứng Dụng Trợ Lý Điều Hành Web & iPhone PWA (`https://www.khanhvanfinance.com/troly`):**
   - **Mã nguồn:** `/Users/dobui/MyDocs/C Van/tro_ly_khanh_van/webapp` (Next.js 16 App Router, repo riêng `git@github.com:buivandoueh1994/tro-ly-khanh-van.git`, deploy trên Vercel `do-bf81/tro-ly-khanh-van`).
   - **Hồ sơ kỹ thuật riêng:** Xem chi tiết tại `/Users/dobui/MyDocs/C Van/tro_ly_khanh_van/CONTEXT.md` (cách ly tuyệt đối với DB cá nhân của anh Đô/khách khác).

3. **Bản Mirror Thử Nghiệm Giao Diện (`khanhvan-ui-test`):**
   - **Mã nguồn:** `/Users/dobui/MyDocs/C Van/khanhvan-ui-test` (Vercel `do-bf81/khanhvan-ui-test`, không gắn biến môi trường thật nên mọi API đều fail-closed chuẩn `HTTP 500/502`, không báo `200 OK` giả).

### 1.2. Cơ Sở Dữ Liệu, Google Workspace & Kênh Cảnh Báo
- **Supabase Project (`khanh-van`):** `https://paaphwfpoiiowmthxtlp.supabase.co` (`eu-north-1`)
  - Bảng chính: `web_leads`, `web_chat_logs`, `knowledge_angles` (230+ góc kiến thức & 111 video bóc băng), `post_history` (lưu bài viết + `ai_baseline` + `shadow_forecast`), `pa_*` (bảng PWA Trợ lý), cùng Storage buckets `leader-portraits` & `leader-submissions`.
- **Google Sheet Quản Lý Content (Kênh duyệt & tự học văn phong):** `1dLOBkLBuiaDt8supCVA-51iwSQVw_7aSgsPg9bvdWsw` (`Sheet1`).
- **Google Sheet Kho Ảnh Chuẩn Hóa:** `1WxIGath1lqwOppGSzS3mTjF8_myrVlCMfD4VR3NYt1U` (Tab `Kho_Anh_Chuan_Hoa`, cột `Q` đánh dấu trạng thái đã dùng).
- **Google Drive Thư Mục Quote Card (`1080×1350`):** `1vAVGDud1Z2mjJ8kie5TQZqGwa58387BA` (`Ảnh Bài Viết`).
- **Định tuyến Telegram Lead & Test (Quy tắc sống còn):**
  - **Khách hàng thật (`!testLead`):** Bắn về nhóm chung `Lead Web Chị Vân` (`TELEGRAM_LEAD_CHAT_IDS`, mặc định `-5171790211`) + ghi `web_leads`.
  - **Tin test (`isTest` / `testMode` / SĐT test `0900000000`... / từ khóa `[test]`):** CHỈ bắn về Telegram cá nhân anh Đô (`TELEGRAM_TEST_CHAT_ID` = `7603716054` qua `TELEGRAM_TEST_BOT_TOKEN`), tuyệt đối không ghi bẩn bảng `web_leads` và không làm phiền nhóm khách hàng của Chị Vân.
- **GA4 & Tracking (`src/utils/analytics.ts`):** GA4 Property ID `563873767`, theo dõi chuyển đổi `trackLeadConversion` & `article_view` / `video_view` (tự động bỏ qua khi phát hiện submission test).

---

## 2. Cấu Trúc Thư Mục Cốt Lõi (`/Users/dobui/MyDocs/C Van`)

```text
/Users/dobui/MyDocs/C Van/
├── AGENTS.md                         # Luật bắt buộc của Workspace (Luồng Hội đồng Hybrid V2.1)
├── CONTEXT.md                        # Hồ sơ tổng kết trạng thái & bàn giao (file này)
├── .env / .env.example               # Biến môi trường local (0 hardcoded secrets trong code/scripts)
├── wrangler.jsonc / worker.js        # Cấu hình & Entrypoint Cloudflare Workers Production
├── vercel.json                       # Cấu hình tương thích ngược Vercel
├── api/
│   ├── chat.js                       # AI Advisor (RAG 230 angles + Gemini/Claude fallback + Lead capture)
│   ├── lead.js                       # API thu Lead (dedupe 2 phút, rate-limit IP, fail-closed HTTP 502)
│   ├── leader-profile.js             # API Hồ sơ Quản lý (Signed upload HD, PIN HMAC-SHA256, Admin list)
│   └── angles_data.json              # Bộ nhớ đệm 0ms các góc kiến thức tư vấn
├── src/
│   ├── App.tsx                       # Trang chủ & Modal đọc bài /bai-viet/<slug> (đã tách kho bài viết)
│   ├── data/
│   │   ├── articles.ts               # Định kiểu & chuẩn hóa danh mục 4 trụ cột bài viết Website
│   │   ├── web_articles.json         # Kho bài viết chuyên sâu trên Website (hiện có 22 bài)
│   │   ├── regionalLeaders.ts        # Dữ liệu 50+ Quản lý & cấu trúc vùng Green Power Group
│   │   ├── journeys.ts               # Dữ liệu 11 chương Những Chuyến Đi
│   │   └── videos.ts                 # Thư viện 109 Video thực chiến
│   ├── components/
│   │   ├── RegionalSystemPage.tsx    # Chuyên trang /green-power (đã tối ưu 60fps mobile scroll)
│   │   ├── JourneysPage.tsx          # Chuyên trang /nhung-chuyen-di
│   │   ├── LeaderOnboardingPage.tsx  # Form /ho-so-quan-ly (hỗ trợ GVA01, HCM02, HCM03 + PIN cá nhân)
│   │   ├── AiAdvisorWidget.tsx       # Khung chat AI nổi (chặn IME isComposing, cỡ chữ >= 16px)
│   │   └── VideoLibrarySection.tsx   # Khu vực tìm kiếm & lọc 109 video
│   └── utils/
│       ├── useScrollDirection.ts     # Hook ẩn/hiện mượt thanh điều hướng & nút nổi khi cuộn
│       └── analytics.ts              # Tracking sự kiện & chuyển đổi Lead
├── prompts/
│   ├── kho1_personal_brand_playbook.md # Kho 1: Quy luật viết thương hiệu cá nhân chống mùi AI
│   ├── kho2_khanh_van_memory.md      # Kho 2: Định danh Green Power Group & gu sửa bài thật của Chị Vân
│   └── khanh_van_learning_ledger.json # Sổ cái tự học & chấm điểm Shadow Forecast
└── scripts/
    ├── postbuild-routes.mjs          # Sinh HTML SEO tĩnh cho mọi route & /bai-viet/<slug> + sitemap.xml
    ├── learn_khanh_van_feedback.py   # Đọc ngược bản sửa tay trên Sheet1 để huấn luyện Kho 1 / Kho 2
    ├── prepare_khanh_van_brief.py    # Lập Brief viết bài (quét Sheet1 + RSS + Kho ảnh + precache ảnh)
    ├── khanh_van_council_workflow.py # Workflow Hội đồng Đa Tác Tử (Chiến lược + Red-Team + Lint + Visual QA)
    ├── claude_sonnet_writer.py       # Module chấp bút gọi Claude Sonnet 5.5 theo chuẩn Hybrid V2.1
    ├── render_khanh_van_quote_card.py # Render Quote Card 1080x1350 (badge Green Power Group)
    ├── render_khanh_van_web_photo.py # Cắt ảnh ngang 1280x800 (16:10) bảo toàn khung mặt cho Website
    ├── web_article_publisher.py      # Bộ Linter chống mùi AI riêng cho bài Website & xuất bản Web
    └── publish_khanh_van_post.py     # Linter tổng & đồng bộ Supabase + Drive + Google Sheets + Website
```

---

## 3. Các Quyết Định Kỹ Thuật, Thương Hiệu & Nội Dung Đã Chốt Cứng

1. **Định Danh Thương Hiệu Mới (`KV_DIR_01` — Hiệu lực từ `02/12/2026`):**
   - Tổ chức: **Green Power Group** (*Green*: làm nghề sạch & minh bạch từ việc nhỏ nhất; *Power*: nội lực chuyên môn của đội ngũ quản lý từ ngân hàng, kế toán, kiểm toán, pháp lý, y dược, quản trị DN; *Group*: không ai phải đi một mình).
   - Vai trò mới của Chị Vân: **Territory Head**.
   - Quy mô chuẩn: **Gần 100 nhân sự cấp quản lý** và **hơn 500 anh chị em** ở nhiều khu vực (đã bổ sung `GVA01`, `HCM02`, `HCM03` bên cạnh `HCM69`, `MN111`, `SG168`, `SG169`).
   - **CẤM TUYỆT ĐỐI** dùng lại con số cũ `"64 quản lý"`, giờ đào tạo sai `"8 giờ sáng"` (đúng là **9 giờ sáng**), hoặc từ `"chính sách thi đua"` (đúng là **chính sách khen thưởng**).

2. **Chuẩn UX/Performance & Kiểm Toán Hệ Thống (`/code-audit` V2.0 — `P0 = 0, P1 = 0`):**
   - Đã triệt tiêu hiện tượng giật cuộn (scroll jitter) trên iOS Safari quanh sơ đồ tổ chức `/green-power` (gỡ DOM cây 38 ảnh desktop trên màn `< 1024px`, bỏ `snap-x` ngang ở 4 thẻ Khu vực, tắt `backdrop-blur` nặng trên header mobile, dùng `IntersectionObserver` không gây reflow).
   - Fix đứt dấu tiếng Việt chữ `KHÁNH VÂN` (`leading-[1.32] pt-[1px]`), tự ẩn thanh header và cụm nút nổi khi cuộn xuống (`useScrollDirection.ts`), 100% ô nhập liệu mobile `>= 16px` chống iOS auto-zoom, và chặn `!isComposing` cho bộ gõ tiếng Việt.
   - Bảo mật API: Xóa toàn bộ key cứng khỏi repo/scripts; khóa mã quản trị cũ `kv-hcm69` (đổi sang `LEADER_ADMIN_KEY` trên môi trường server); bảo vệ hồ sơ quản lý bằng **Mã PIN cá nhân HMAC-SHA256** (chống IDOR tra cứu/ghi đè qua SĐT); chặn "Thành công giả" trên `/api/lead` (trả `HTTP 502` thật nếu cả Telegram và Supabase cùng lỗi); khóa IP 15 phút trên `/troly/api/auth` khi nhập sai PIN quá 5 lần.

3. **Chuẩn Nội Dung Website & Hội Đồng Viết Bài Tự Học Hybrid V2.1 (`AGENTS.md`):**
   - **Tuyệt đối không mùi AI:** Bài đăng Website (`430–750` từ) bắt buộc mở đầu bằng đoạn dẫn in nghiêng `*...*` vào thẳng lát cắt thực tế (cấm mở bằng *Có một...*, *Sáng nay...*, *Trong bối cảnh...*), tiêu đề viết hoa chữ đầu câu tự nhiên như báo chí (cấm *Viết Hoa Đầu Mỗi Từ*), 2–3 tiểu mục `## ` đời thường (cấm *Thực trạng / Giải pháp / Kết luận*), cấm 100% dấu gạch ngang dài (`—` / `–`), cấm sáo ngữ dịch thuật.
   - **Luật trích nguồn tin tức (`KV_DIR_03`):** Mọi bài lấy ý tưởng từ tin tức / có `source_url` bắt buộc gắn `Nguồn tin: <source_url>` ở cuối bài Facebook/LinkedIn và `*Nguồn tin tham khảo: <source_url>*` ở cuối bài Website.
   - **Chấp bút Hybrid V2.1:** Antigravity điều phối nghiên cứu, kiểm chứng, phản biện Red-Team & duyệt ảnh Multimodal QA; khâu viết văn khóa cứng qua `claude-sonnet-5-5` (`scripts/claude_sonnet_writer.py`).
   - **Ảnh bài Website `16:10`:** Ưu tiên chân dung công sở/studio/sự kiện chỉn chu khớp chủ đề, không dùng ảnh selfie kính râm du lịch cho bài phân tích tài chính/y tế.
   - **Lịch tự động 2 bài/tuần:** Đã khởi tạo sidecar `~/.gemini/config/sidecars/khanh-van-web-articles-2x-week/sidecar.json` (`Khánh Vân — Đăng Bài Website Tự Động (2 Bài/Tuần)`, chạy `08:30` sáng Thứ Ba & Thứ Sáu múi giờ `Asia/Ho_Chi_Minh`).

---

## 4. Trạng Thái Dở Dang & Việc Cần Làm Tiếp Theo (Cập nhật `2026-12-29`)

Đã hoàn thành **hạ tầng deploy Cloudflare Workers & đồng bộ Sidecar Hybrid V2.1**:
- **Đã đẩy lên live `khanhvanfinance.com` cả 5 bài `15/12/2026` (`post_history` ID `230–234`)** (nâng tổng [web_articles.json](file:///Users/dobui/MyDocs/C%20Van/src/data/web_articles.json) lên **27 bài**), chạy `npm run build` sinh `27 /bai-viet/<slug>` SEO HTML, deploy Cloudflare Workers (`Version ID: e0fab7b9-cec5-45f4-91b4-4cea49f56aa9`), kiểm chứng `live_verified = true` cả 5/5 URL, `git push origin main` (`04e658a`) và bắn Telegram báo link.
- **Đã nối Cloudflare Workers trực tiếp trong `scripts/web_article_publisher.py`** (`npm run build` → `npx wrangler deploy` → live smoke check `<title>` SEO chống SPA fallback giả → `git commit & git push origin main`, báo trạng thái `✅/⚠️` thật qua Telegram), đồng thời sửa `to_web_slug()` tránh dấu `-` thừa cuối slug và cập nhật `.agents/skills/khanh-van-content/SKILL.md` bỏ nhắc Vercel.
- **Đã cập nhật `~/.gemini/config/sidecars/khanh-van-web-articles-2x-week/sidecar.json`** lên chuẩn Hybrid V2.1 (`"writer_model": "claude-sonnet-5-5"`, kiểm luật `KV_DIR_03` trích nguồn tin, deploy `npx wrangler deploy` thay Vercel, thêm quyền `command(npx wrangler deploy)` và `command(/opt/anaconda3/bin/python3 .../claude_sonnet_writer.py)`).
- **Đã dọn sạch 5 file ảnh `.jpg` trùng/dư** từ đợt nháp `17:05–17:06` ngày `15/12/2026` trong `public/images/articles/` (đã kiểm chứng 0 tham chiếu).

Các đầu việc còn lại (khi anh Đô cần):

1. **Cấp quyền Google Sheets cho CLI (`gsheets`) & Bật lịch Sidecar (`khanh-van-web-articles-2x-week`):**
   - Hiện `gsheets` CLI báo `403 permission denied` do tài khoản đang gắn là `buidoueh1994@gmail.com` chưa có quyền truy cập Sheet Content (`1dLOBkLBuiaDt8supCVA-51iwSQVw_7aSgsPg9bvdWsw`) và Kho Ảnh (`1WxIGath1lqwOppGSzS3mTjF8_myrVlCMfD4VR3NYt1U`).
   - Trong `~/.gemini/config/config.json`, sidecar `khanh-van-web-articles-2x-week` đang ở trạng thái `"enabled": false`. Khi sẵn sàng chạy tự động `08:30` Thứ Ba & Thứ Sáu, cấp quyền 2 Sheet trên rồi bật lại trong Automations Dashboard.

2. **Rà soát PIN vận hành `/troly` (Tùy chọn theo quyết định anh Đô):**
   - Biến môi trường `APP_ACCESS_PIN` trên Vercel project `tro-ly-khanh-van` vẫn giữ mã cũ để không làm văng phiên iPhone của Chị Vân; chỉ xoay khi anh Đô yêu cầu.
