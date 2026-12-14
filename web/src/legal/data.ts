export const LEGAL_VERSION = '1.0';
export const LEGAL_UPDATED_AT = '14/12/2026';

export type LegalTabId = 'terms' | 'rules' | 'privacy' | 'licenses';

export type LegalArticle = {
  id: string;
  heading: string;
  body: readonly string[];
};

export type LegalSection = {
  id: LegalTabId;
  label: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  summary: readonly string[];
  articles: readonly LegalArticle[];
};

export const LEGAL_SECTIONS: readonly LegalSection[] = [
  {
    id: 'terms',
    label: 'Điều khoản sử dụng',
    shortLabel: 'Điều khoản',
    title: 'Điều khoản sử dụng & Thỏa thuận người dùng',
    subtitle: 'Áp dụng cho toàn bộ người chơi truy cập WeirdChess, bao gồm chế độ Khách và tài khoản đăng ký.',
    summary: [
      'Khi truy cập, chơi thử ở chế độ Khách hoặc tạo tài khoản, bạn xác nhận đã đọc và đồng ý với các điều khoản này.',
      'Wpoint, Skin bàn cờ và vật phẩm trang trí là nội dung ảo trong game, không có giá trị quy đổi ra tiền mặt.',
      'WeirdChess có quyền cập nhật tính năng, cân bằng chế độ chơi hoặc xử lý tài khoản vi phạm Quy tắc công bằng.',
    ],
    articles: [
      {
        id: 'terms-1',
        heading: 'Điều 1. Phạm vi áp dụng & Chấp nhận thỏa thuận',
        body: [
          'Nền tảng WeirdChess cung cấp các chế độ chơi Cờ Vua Cổ điển, Cờ WeirdChess (Kỹ năng ẩn, Thẻ bài phép, Thời tiết), đấu Bot Stockfish, Khóa học, Bài tập Puzzle và Phân tích ván đấu trên trình duyệt.',
          'Việc tiếp tục sử dụng trang web hoặc nhấn tạo tài khoản đồng nghĩa bạn đồng ý tuân thủ Điều khoản sử dụng này và Quy tắc cộng đồng đi kèm.',
        ],
      },
      {
        id: 'terms-2',
        heading: 'Điều 2. Tài khoản người dùng & Chế độ Khách',
        body: [
          'Chế độ Khách (/guest) cho phép đấu với Bot giới hạn hoặc chơi chung máy mà không cần đăng ký; tiến độ tạm lưu cục bộ trên trình duyệt.',
          'Khi đăng ký tài khoản, bạn chịu trách nhiệm bảo mật email và mật khẩu của mình, không chia sẻ hoặc mua bán tài khoản dưới mọi hình thức.',
          'Mỗi người chơi không được tạo nhiều tài khoản phụ nhằm trục lợi Wpoint, thao túng Elo hoặc né án phạt hệ thống.',
        ],
      },
      {
        id: 'terms-3',
        heading: 'Điều 3. Vật phẩm ảo: Wpoint, Skin & Giao dịch Shop',
        body: [
          'Wpoint và các bộ Skin bàn cờ, quân cờ, hiệu ứng trong Shop là vật phẩm kỹ thuật số chỉ dùng trong phạm vi trò chơi WeirdChess.',
          'Vật phẩm ảo không có giá trị tiền tệ ngoài đời thực, không thể chuyển nhượng giữa các tài khoản hay quy đổi thành tiền mặt.',
          'Mọi giao dịch mở khóa Skin bằng Wpoint trên Shop là giao dịch cuối cùng sau khi hệ thống xác nhận ghi nhận sở hữu.',
        ],
      },
      {
        id: 'terms-4',
        heading: 'Điều 4. Quyền sở hữu trí tuệ',
        body: [
          'Giao diện pixel-art, bộ skin độc quyền, thiết kế kỹ năng WeirdChess, hệ thống thẻ bài và mã nguồn ứng dụng thuộc quyền sở hữu của dự án WeirdChess (ngoại trừ các thành phần mã nguồn mở liệt kê tại mục Giấy phép).',
          'Bạn không được sao chép, phân phối lại tài nguyên đồ họa/âm thanh độc quyền cho mục đích thương mại khi chưa có sự đồng ý bằng văn bản.',
        ],
      },
      {
        id: 'terms-5',
        heading: 'Điều 5. Thay đổi dịch vụ, Bảo trì & Chấm dứt',
        body: [
          'Chúng tôi có thể nâng cấp, tạm bảo trì, điều chỉnh luật cân bằng WeirdChess hoặc thay đổi nội dung Shop nhằm giữ trải nghiệm ổn định.',
          'Tài khoản vi phạm nghiêm trọng Điều khoản hoặc Quy tắc công bằng có thể bị thu hồi quyền đấu Xếp hạng hoặc khóa vĩnh viễn.',
        ],
      },
    ],
  },
  {
    id: 'rules',
    label: 'Quy tắc công bằng',
    shortLabel: 'Quy tắc',
    title: 'Quy tắc cộng đồng & Luật chơi công bằng (Fair Play)',
    subtitle: 'Giữ môi trường thi đấu lành mạnh, minh bạch cho mọi kỳ thủ Cờ Cổ điển và WeirdChess.',
    summary: [
      'Nghiêm cấm dùng engine cờ vua, bot tự động hoặc phần mềm gợi ý nước đi trong các trận đấu với người khác.',
      'Cấm hành vi kéo giờ ác ý, cố tình thoát trận liên tục, dàn xếp kết quả hoặc hạ Elo giả (sandbagging).',
      'Hệ thống kiểm tra toàn vẹn ván đấu có thể hủy kết quả, trừ điểm hoặc khóa tài khoản khi phát hiện gian lận.',
    ],
    articles: [
      {
        id: 'rules-1',
        heading: 'Điều 1. Chống gian lận & Công cụ hỗ trợ ngoài',
        body: [
          'Engine Stockfish tích hợp trên web chỉ được phép sử dụng trong các chế độ luyện tập cục bộ: Đấu Bot, Đấu cùng HLV, Khóa học, Puzzle và Bàn phân tích sau trận.',
          'Tuyệt đối cấm sử dụng engine, bảng tra khai cuộc ngoài, kịch bản tự động hoặc nhờ người khác đi hộ trong mọi trận đấu Xếp hạng và giao hữu trực tuyến.',
        ],
      },
      {
        id: 'rules-2',
        heading: 'Điều 2. Hành vi thể thao & Chống phá trận',
        body: [
          'Không cố tình treo máy kéo cạn đồng hồ khi đã ở thế thua rõ ràng (stalling). Nếu muốn dừng ván đấu, hãy sử dụng nút Xin thua.',
          'Không dàn xếp thắng–thua (win-trading), không cố ý thua nhanh để hạ bậc Elo (sandbagging) nhằm ghép cặp với đối thủ yếu hơn.',
        ],
      },
      {
        id: 'rules-3',
        heading: 'Điều 3. Tên hiển thị & Ứng xử văn minh',
        body: [
          'Tên hiển thị (3–20 ký tự) không được chứa từ ngữ xúc phạm, thù ghét, mạo danh quản trị viên hoặc nội dung vi phạm pháp luật.',
          'Chúng tôi có quyền yêu cầu đổi tên hoặc đặt lại tên mặc định nếu phát hiện tên hiển thị không phù hợp.',
        ],
      },
      {
        id: 'rules-4',
        heading: 'Điều 4. Quy trình rà soát & Mức xử lý vi phạm',
        body: [
          'Các ván đấu xếp hạng đi qua kiểm tra tính toàn vẹn nước đi và nhật ký thời gian trên máy chủ.',
          'Tùy mức độ vi phạm, hệ thống áp dụng từ: (1) Cảnh báo & hủy kết quả trận, (2) Tạm khóa ghép trận Xếp hạng, đến (3) Khóa tài khoản vĩnh viễn.',
        ],
      },
    ],
  },
  {
    id: 'privacy',
    label: 'Chính sách bảo mật',
    shortLabel: 'Bảo mật',
    title: 'Chính sách bảo mật & Quyền riêng tư dữ liệu',
    subtitle: 'Giải thích rõ dữ liệu nào được lưu trên máy chủ, dữ liệu nào chỉ nằm trên trình duyệt của bạn.',
    summary: [
      'WeirdChess chỉ lưu dữ liệu tối thiểu để vận hành tài khoản, xếp hạng Elo, lịch sử trận và ví Wpoint/Skin.',
      'Các tùy chọn giao diện, âm thanh, ngôn ngữ và tiến độ khách được lưu cục bộ qua localStorage trên thiết bị của bạn.',
      'Chúng tôi không bán, cho thuê hoặc chia sẻ thông tin cá nhân cho bên thứ ba phục vụ quảng cáo.',
    ],
    articles: [
      {
        id: 'privacy-1',
        heading: 'Điều 1. Dữ liệu tài khoản lưu trên máy chủ (Supabase)',
        body: [
          'Khi bạn đăng ký tài khoản, hệ thống lưu trữ: địa chỉ email xác thực, tên hiển thị, chỉ số Elo, lịch sử ván cờ, tiến độ Puzzle/Khóa học, số dư Wpoint và danh sách Skin đã sở hữu.',
          'Mật khẩu được xử lý mã hóa một chiều thông qua hạ tầng xác thực Supabase Auth; đội ngũ vận hành không xem được mật khẩu gốc của bạn.',
        ],
      },
      {
        id: 'privacy-2',
        heading: 'Điều 2. Dữ liệu lưu cục bộ trên trình duyệt (localStorage)',
        body: [
          'Các cài đặt như Theme Ngày/Đêm, Ngôn ngữ, gói Âm thanh, chế độ Chuyển động, bộ kỹ năng Set up Weird và trạng thái đã đọc Sự kiện được lưu trực tiếp trên trình duyệt của bạn.',
          'Nếu bạn dùng chế độ Khách (/guest), tiến độ tạm thời chỉ nằm trên thiết bị hiện tại và sẽ mất nếu bạn xóa dữ liệu trình duyệt.',
        ],
      },
      {
        id: 'privacy-3',
        heading: 'Điều 3. Mục đích sử dụng & Bảo vệ thông tin',
        body: [
          'Dữ liệu chỉ dùng để ghép trận, đồng bộ tiến độ học tập, bảo vệ công bằng Elo, chống spam đăng ký và khôi phục phiên đăng nhập.',
          'Chúng tôi áp dụng kiểm soát truy cập theo từng hàng dữ liệu (RLS) trên cơ sở dữ liệu để mỗi tài khoản chỉ đọc/ghi đúng phạm vi được phép.',
        ],
      },
      {
        id: 'privacy-4',
        heading: 'Điều 4. Quyền của người dùng đối với dữ liệu',
        body: [
          'Bạn có quyền kiểm tra lịch sử trận, thay đổi cài đặt hiển thị/âm thanh hoặc đăng xuất bất kỳ lúc nào trong trang Cài đặt.',
          'Nếu muốn xóa vĩnh viễn tài khoản và dữ liệu cá nhân liên quan, bạn có thể gửi yêu cầu qua kênh hỗ trợ của dự án.',
        ],
      },
    ],
  },
  {
    id: 'licenses',
    label: 'Giấy phép & Bản quyền',
    shortLabel: 'Giấy phép',
    title: 'Hợp đồng cấp phép & Thành phần mã nguồn mở',
    subtitle: 'Thông tin bản quyền công nghệ lõi, engine cờ vua và phông chữ đang chạy trên WeirdChess.',
    summary: [
      'Engine Stockfish chạy hoàn toàn trên trình duyệt của bạn thông qua Web Worker và tuân thủ giấy phép GNU GPL v3.0.',
      'Các phông chữ Pixelify Sans, VT323 và Be Vietnam Pro được phân phối theo SIL Open Font License 1.1.',
      'Các thư viện giao diện web nguồn mở khác được sử dụng đúng theo giấy phép MIT / BSD tương ứng.',
    ],
    articles: [
      {
        id: 'licenses-1',
        heading: 'Điều 1. Engine cờ vua Stockfish (GNU GPL v3.0)',
        body: [
          'Chế độ Đấu Bot, Huấn luyện viên (Coach), Khóa học và Phân tích ván đấu sử dụng Stockfish biên dịch WebAssembly/JS chạy trực tiếp trên trình duyệt người dùng.',
          'Stockfish là phần mềm tự do mã nguồn mở phát hành theo Giấy phép Công cộng GNU phiên bản 3 (GPL-3.0).',
        ],
      },
      {
        id: 'licenses-2',
        heading: 'Điều 2. Phông chữ hiển thị (SIL OFL 1.1)',
        body: [
          'WeirdChess sử dụng Pixelify Sans, VT323 (hỗ trợ ký tự pixel tiếng Việt) và Be Vietnam Pro theo giấy phép SIL Open Font License 1.1.',
          'Bản sao tệp giấy phép phông chữ được lưu trữ kèm trong thư mục tài nguyên tĩnh của ứng dụng (/ui/fonts/).',
        ],
      },
      {
        id: 'licenses-3',
        heading: 'Điều 3. Thư viện nền tảng ứng dụng',
        body: [
          'Ứng dụng sử dụng React, React Router, chess.js, Vite và Supabase JS Client tuân thủ các điều khoản cấp phép mã nguồn mở tương ứng của từng tác giả.',
        ],
      },
      {
        id: 'licenses-4',
        heading: 'Điều 4. Liên hệ & Ghi nhận bản quyền',
        body: [
          'Hai tiếng chiếu của skin Pet được cắt, đổi tốc độ, lọc và cân âm từ “Barking of a dog 2” của Amada44 (quân Xe) và “Nymphicus hollandicus call” của ZooFari (quân Mã) trên Wikimedia Commons.',
          'Hai bản phối này được chia sẻ theo CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). Danh sách nguồn và liên kết bản thu gốc có tại /audio/sfx/skins/SOURCES.md.',
          'Mọi góp ý về điều khoản, báo cáo vi phạm Fair Play hoặc thắc mắc bản quyền xin liên hệ trực tiếp với nhóm phát triển qua kho lưu trữ chính thức của WeirdChess.',
        ],
      },
    ],
  },
];

export function resolveLegalTab(raw: string | null): LegalTabId {
  if (raw === 'rules' || raw === 'privacy' || raw === 'licenses') return raw;
  return 'terms';
}
