import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  Menu,
  Play,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { VIDEO_LIBRARY, VideoItem } from './data/videos';
import { VideoLibrarySection } from './components/VideoLibrarySection';
import { AiAdvisorWidget } from './components/AiAdvisorWidget';
import { trackEvent, trackLeadConversion } from './utils/analytics';
import { useScrollDirection } from './utils/useScrollDirection';

const FACEBOOK_URL = 'https://www.facebook.com/nguyen.t.van.9250?locale=vi_VN';
const ZALO_URL = 'https://zalo.me/0931579771';
const PHONE_DISPLAY = '0931 579 771';

const FacebookBrandIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V6.65c0-1.05.29-1.73 1.76-1.73Z" />
  </svg>
);

const MessengerBrandSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    className={className}
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M14 2.5C7.649 2.5 2.5 7.275 2.5 13.163c0 3.356 1.677 6.36 4.3 8.28v3.557l3.445-1.89c1.182.328 2.44.505 3.755.505 6.351 0 11.5-4.775 11.5-10.663C25.5 7.275 20.351 2.5 14 2.5z"
      fill="white"
    />
    <path
      d="M15.15 16.688l-2.955-3.15-5.765 3.15 6.34-6.726 3.025 3.15 5.695-3.15-6.34 6.726z"
      fill="url(#messenger-manulife-grad)"
    />
    <defs>
      <linearGradient id="messenger-manulife-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#00A758" />
        <stop offset="55%" stopColor="#008746" />
        <stop offset="100%" stopColor="#0A3622" />
      </linearGradient>
    </defs>
  </svg>
);

interface LightboxImage {
  src: string;
  fig: string;
  title: string;
  subtitle: string;
}

import { ARTICLES, type Article } from './data/articles';

interface BookItem {
  num: string;
  title: string;
  author: string;
  theme: string;
  cover: string;
  note: string;
  reflection: string;
}

const BOOKS: BookItem[] = [
  {
    num: '01',
    title: 'Good to Great: Từ Tốt Đến Vĩ Đại',
    author: 'Jim Collins',
    theme: 'Triết lý Lãnh đạo',
    cover: '/images/books/book_01_good_to_great.jpg',
    note: 'Hình mẫu “Lãnh đạo Cấp độ 5”: người khiêm nhường nhưng quyết liệt với công việc, và luôn chọn đúng người trước khi tính đến việc gì.',
    reflection: 'Khi xây đội ngũ, Vân nhớ nhất bài học của Jim Collins: đừng vội tăng số lượng, hãy chọn người có chung chữ “Tín”.',
  },
  {
    num: '02',
    title: 'The Psychology of Money: Tâm Lý Học Về Tiền',
    author: 'Morgan Housel',
    theme: 'Quản trị Gia sản',
    cover: '/images/books/book_02_psychology_of_money.jpg',
    note: 'Giàu bền không nhờ công thức phức tạp. Cái cần là kiểm soát hành vi của chính mình và luôn chừa một khoản dự phòng cho gia đình.',
    reflection: 'Gần hai mươi năm làm việc với dòng tiền, từ ANZ đến Manulife, Vân rút ra một điều: quản lý gia sản là để gia đình không bị động khi có biến cố.',
  },
  {
    num: '03',
    title: 'Atomic Habits: Thay Đổi Tí Hon, Hiệu Quả Bất Ngờ',
    author: 'James Clear',
    theme: 'Kỷ luật Thói quen',
    cover: '/images/books/book_03_atomic_habits.jpg',
    note: 'Ý chính khớp với phương châm “Đi chắc để đi xa”: thành quả lớn đến từ những thói quen nhỏ, ngày nào cũng lặp lại.',
    reflection: 'Ba tháng đầu làm Sales chưa có khách nào, Vân vẫn không bỏ cuộc. Top 1 toàn quốc sau này cũng đến từ những việc nhỏ làm đều mỗi ngày.',
  },
  {
    num: '04',
    title: 'Servant Leadership: Phụng Sự Để Dẫn Đầu',
    author: 'Robert K. Greenleaf',
    theme: 'Lãnh đạo biết phục vụ',
    cover: '/images/books/book_04_servant_leadership.jpg',
    note: 'Người lãnh đạo thật sự bắt đầu từ mong muốn giúp đỡ người khác, không phải từ ham muốn quyền lực.',
    reflection: 'Nhìn gần 100 anh chị quản lý trong Green Power Group trưởng thành, Vân thấy mình chỉ dẫn đầu đúng nghĩa khi giúp từng người đạt được thành công của riêng họ.',
  },
];

function formatInlineText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[#181F1C]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic text-[#0A3622]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

function renderArticleContent(content: string | string[]) {
  const blocks = Array.isArray(content)
    ? content
    : content
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter(Boolean);

  return (
    <div className="space-y-6 text-[16px] sm:text-[17px] text-[#242D28] font-normal leading-[1.85] sm:leading-[1.95] tracking-[0.01em]">
      {blocks.map((block, idx) => {
        // Heading 2
        if (block.startsWith('## ')) {
          return (
            <h4
              key={idx}
              className="font-sans font-semibold text-xl sm:text-[23px] text-[#181F1C] pt-6 pb-2.5 border-b border-[#E4E1D8] leading-snug mt-2 tracking-tight"
            >
              {block.replace(/^##\s*/, '')}
            </h4>
          );
        }

        // Italic lead paragraph / quote
        if (block.startsWith('*') && block.endsWith('*') && !block.startsWith('**')) {
          const innerText = block.slice(1, -1);
          return (
            <div
              key={idx}
              className="font-serif italic text-[16px] sm:text-lg text-[#181F1C] leading-[1.75] pl-4 sm:pl-5 border-l-[3px] border-[#008746] bg-[#F2EFE9]/70 py-3.5 px-4 rounded-r-[4px] my-5"
            >
              {innerText}
            </div>
          );
        }

        // Bullet list
        if (block.includes('\n- ') || block.startsWith('- ')) {
          const items = block
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.startsWith('- '));
          return (
            <ul key={idx} className="space-y-3 my-4 pl-1">
              {items.map((item, itemIdx) => (
                <li
                  key={itemIdx}
                  className="flex items-start gap-3 text-[15px] sm:text-[16px] text-[#242D28] font-normal leading-[1.8]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#008746] mt-2.5 shrink-0" />
                  <span>{formatInlineText(item.replace(/^-\s*/, ''))}</span>
                </li>
              ))}
            </ul>
          );
        }

        // Standard paragraph
        return <p key={idx}>{formatInlineText(block)}</p>;
      })}
    </div>
  );
}

export function App() {
  const { scrolled, hiddenOnScroll, contactInView, suppressAutoHide } =
    useScrollDirection({ contactSectionId: 'lien-he' });
  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [showAllArticles, setShowAllArticles] = useState(false);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    topic: 'Đồng hành Phát triển Quản lý Kế cận (Mentorship F1)',
    background: 'Ngân hàng / Tài chính (Banker)',
    note: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [leadSubmitError, setLeadSubmitError] = useState('');

  // Zero-reflow IntersectionObserver scroll-spy
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const trackedIds = ['cau-chuyen', 'thu-vien-video', 'goc-nhin'];
    const els = trackedIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: [0.05, 0.25, 0.5] }
    );

    els.forEach((el) => spy.observe(el));
    return () => spy.disconnect();
  }, []);

  // Prevent background scroll when modal or mobile menu is open (Native App UX)
  useEffect(() => {
    if (activeArticle || activeVideo || lightbox || mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeArticle, activeVideo, lightbox, mobileMenuOpen]);

  // Helper to read video ID from query param (?video=...)
  const getVideoIdFromUrl = useCallback((): string | null => {
    if (typeof window === 'undefined') return null;
    const searchParams = new URLSearchParams(window.location.search);
    return searchParams.get('video');
  }, []);

  // Helper to read article ID from query param (?article=... or ?bai-viet=... or ?id=...), path (/bai-viet/... or /article/...) or hash (#bai-viet-... or #article-...)
  const getArticleIdFromUrl = useCallback((): string | null => {
    if (typeof window === 'undefined') return null;
    const searchParams = new URLSearchParams(window.location.search);
    const fromQuery = searchParams.get('article') || searchParams.get('bai-viet') || searchParams.get('id');
    if (fromQuery) return fromQuery;

    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if ((pathParts[0] === 'bai-viet' || pathParts[0] === 'article') && pathParts[1]) {
      return pathParts[1];
    }

    const hash = window.location.hash;
    if (hash.startsWith('#bai-viet-')) return hash.replace('#bai-viet-', '');
    if (hash.startsWith('#article-')) return hash.replace('#article-', '');

    return null;
  }, []);

  const updateMetaTags = (title?: string, description?: string, image?: string) => {
    if (typeof document === 'undefined') return;
    if (title) {
      document.title = title;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', title);
    }
    if (description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', description);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', description);
    }
    if (image) {
      const ogImage = document.querySelector('meta[property="og:image"]');
      if (ogImage) ogImage.setAttribute('content', image);
    }
  };

  const openArticle = useCallback((article: Article, pushHistory = true) => {
    setActiveArticle(article);
    trackEvent('article_view', {
      article_id: article.id,
      article_title: article.title,
      article_category: article.category,
    });
    if (pushHistory && typeof window !== 'undefined') {
      const newUrl = `${window.location.origin}/bai-viet/${encodeURIComponent(article.id)}`;
      window.history.pushState({ articleId: article.id }, '', newUrl);
    }
    updateMetaTags(
      `${article.title} | Khánh Vân`,
      article.excerpt,
      article.image ? (article.image.startsWith('http') ? article.image : `${window.location.origin}${article.image}`) : undefined
    );
  }, []);

  const closeArticle = useCallback((pushHistory = true) => {
    setActiveArticle(null);
    if (pushHistory && typeof window !== 'undefined') {
      const cleanUrl = `${window.location.origin}/#goc-nhin`;
      window.history.pushState({}, '', cleanUrl);
    }
    updateMetaTags(
      'Khánh Vân | Territory Head',
      'Khánh Vân, Territory Head tại Manulife Việt Nam, Nhà Quản lý Xuất sắc nhất Châu Á (2021), cựu Quản lý Tài sản ANZ Bank.',
      typeof window !== 'undefined' ? `${window.location.origin}/images/VanPhong_ChiVanCungTapThe_AnhSangTuNhien.jpg` : undefined
    );
  }, []);

  const shareArticle = useCallback(async (article: Article) => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/bai-viet/${encodeURIComponent(article.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
      } catch {
        // User cancelled share dialog or native share not completed
      }
    } else if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert('Đã sao chép liên kết bài viết:\n' + shareUrl);
      } catch {
        prompt('Sao chép liên kết bài viết:', shareUrl);
      }
    } else {
      prompt('Sao chép liên kết bài viết:', shareUrl);
    }
  }, []);

  const openVideo = useCallback((video: VideoItem, pushHistory = true) => {
    setActiveArticle(null);
    setActiveVideo(video);
    trackEvent('video_view', {
      video_id: video.id,
      video_title: video.title,
      video_category: video.folderShort,
      video_subtag: video.subtag,
    });
    if (pushHistory && typeof window !== 'undefined') {
      const newUrl = `${window.location.origin}/?video=${encodeURIComponent(video.id)}`;
      window.history.pushState({ videoId: video.id }, '', newUrl);
    }
    updateMetaTags(`${video.title} | Video Khánh Vân`, video.summary);
  }, []);

  const closeVideo = useCallback((pushHistory = true) => {
    setActiveVideo(null);
    if (pushHistory && typeof window !== 'undefined') {
      const cleanUrl = `${window.location.origin}/#thu-vien-video`;
      window.history.pushState({}, '', cleanUrl);
    }
    updateMetaTags(
      'Khánh Vân | Territory Head',
      'Khánh Vân, Territory Head tại Manulife Việt Nam, Nhà Quản lý Xuất sắc nhất Châu Á (2021), cựu Quản lý Tài sản ANZ Bank.',
      typeof window !== 'undefined' ? `${window.location.origin}/images/VanPhong_ChiVanCungTapThe_AnhSangTuNhien.jpg` : undefined
    );
  }, []);

  const handleAskVideoQuestion = useCallback(
    (video: VideoItem) => {
      closeVideo(false);
      setFormData((prev) => ({
        ...prev,
        topic:
          video.folderId === 'chuyen-nghe-lanh-dao'
            ? 'Đồng hành Phát triển Quản lý Kế cận (Mentorship F1)'
            : 'Cố vấn Hoạch định Tài chính & Gia sản Gia đình',
        note: `Tôi vừa xem video "${video.title}" và muốn trao đổi thêm về chủ đề này.`,
      }));
      setTimeout(() => {
        const el = document.getElementById('lien-he');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    },
    [closeVideo]
  );

  // Deep-link check on initial mount
  useEffect(() => {
    const targetVideoId = getVideoIdFromUrl();
    if (targetVideoId) {
      const foundVideo = VIDEO_LIBRARY.find(
        (v) => v.id === targetVideoId || v.reelId === targetVideoId
      );
      if (foundVideo) {
        openVideo(foundVideo, false);
        return;
      }
    }
    const targetId = getArticleIdFromUrl();
    if (targetId) {
      const found = ARTICLES.find((a) => a.id === targetId);
      if (found) {
        openArticle(found, false);
      }
    }
  }, [getArticleIdFromUrl, getVideoIdFromUrl, openArticle, openVideo]);

  // Handle browser back / forward navigation (popstate)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const videoId = event.state?.videoId || getVideoIdFromUrl();
      if (videoId) {
        const foundVideo = VIDEO_LIBRARY.find(
          (v) => v.id === videoId || v.reelId === videoId
        );
        if (foundVideo) {
          openVideo(foundVideo, false);
          return;
        }
      }
      const articleId = event.state?.articleId || getArticleIdFromUrl();
      if (articleId) {
        const found = ARTICLES.find((a) => a.id === articleId);
        if (found) {
          openArticle(found, false);
          return;
        }
      }
      closeArticle(false);
      closeVideo(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getArticleIdFromUrl, getVideoIdFromUrl, openArticle, closeArticle, openVideo, closeVideo]);

  const desktopSectionNav = [
    { id: 'cau-chuyen', label: 'Câu chuyện', href: '#cau-chuyen' },
    { id: 'thu-vien-video', label: 'Video', href: '#thu-vien-video' },
    { id: 'goc-nhin', label: 'Góc nhìn', href: '#goc-nhin' },
  ];

  const mobileSectionNav = [
    { label: 'Câu chuyện & Dấu ấn', href: '#cau-chuyen' },
    { label: 'Thư viện Video', href: '#thu-vien-video' },
    { label: 'Góc nhìn & Bài viết', href: '#goc-nhin' },
    { label: 'Tủ sách & Cuộc sống', href: '#cuoc-song' },
    { label: 'Hợp tác & Đồng hành', href: '#dong-hanh' },
  ];

  const categories = [
    'Tất cả',
    'Tài chính & Gia sản',
    'Phát triển Sự nghiệp',
    'Bố Mẹ Đi Làm',
    'Kỷ luật Bản thân',
  ];

  const filteredArticles =
    selectedCategory === 'Tất cả'
      ? ARTICLES
      : ARTICLES.filter((a) => a.category === selectedCategory);

  const featuredArticles =
    selectedCategory === 'Tất cả'
      ? filteredArticles.filter((a) => a.featured)
      : filteredArticles.filter((a) => Boolean(a.image)).slice(0, 3);
  const featuredIds = new Set(featuredArticles.map((a) => a.id));
  const archiveArticles = filteredArticles.filter((a) => !featuredIds.has(a.id));

  const pressMentions = [
    {
      source: 'Asia Advisers Network',
      logo: '/images/logos/logo_aan.svg',
      logoAlt: 'Asia Advisers Network Logo',
      logoClass: 'h-6 sm:h-7',
      sourceType: 'Tạp chí Bảo hiểm Châu Á • Singapore',
      badge: 'Quốc tế',
      headline: 'Rookie Insurance Agency Leader of the Year 2021: Khanh Van',
      summary: 'Bài vinh danh chính thức của Hội đồng Giám khảo Quốc tế, ghi nhận năng lực lãnh đạo và đóng góp trong việc nâng cao nhận thức cộng đồng về bảo hiểm.',
      url: 'https://www.asiaadvisersnetwork.com/Article/aid/77267/Rookie-Insurance-Agency-Leader-of-the-Year-2021-Nguyen-Thi-Van',
    },
    {
      source: 'VietNamNet',
      logo: '/images/logos/logo_vietnamnet.svg',
      logoAlt: 'Báo VietNamNet Logo',
      logoClass: 'h-7 sm:h-8',
      sourceType: 'Báo VietNamNet • Chuyên đề Banker',
      badge: 'Từ Banker sang Bảo hiểm',
      headline: 'Từ ngân hàng đến bảo hiểm: Khi những banker chọn rẽ hướng, biến sự chỉn chu thành lợi thế dẫn dắt',
      summary: 'Khánh Vân kể cách chị mang tư duy hệ thống và kỷ luật vận hành từ 8 năm ở ANZ Bank sang nghề bảo hiểm.',
      url: 'https://vietnamnet.vn/tu-ngan-hang-den-bao-hiem-khi-nhung-banker-chon-re-huong-2523056.html',
    },
    {
      source: 'VietNamNet',
      logo: '/images/logos/logo_vietnamnet.svg',
      logoAlt: 'Báo VietNamNet Logo',
      logoClass: 'h-7 sm:h-8',
      sourceType: 'Báo VietNamNet • Thị trường & Tiêu dùng',
      badge: 'Giải thưởng Châu Á',
      headline: 'Đại lý Manulife Việt Nam nhận danh hiệu nhà quản lý mới của năm tại Châu Á',
      summary: 'Vinh danh bà Khánh Vân, Trưởng khu vực kinh doanh HCM12, với giải thưởng Rookie Insurance Agency Leader of the Year 2021.',
      url: 'https://vietnamnet.vn/dai-ly-manulife-viet-nam-nhan-danh-hieu-nha-quan-ly-moi-cua-nam-755155.html',
    },
  ];

  const metrics = [
    { figure: '08+', unit: 'Năm tại ANZ Bank', detail: 'Quản lý tài sản và tín dụng tại ngân hàng quốc tế' },
    { figure: 'Top 1', unit: 'Toàn quốc ANZ', detail: 'Dẫn đầu doanh số thế chấp năm 2017' },
    { figure: 'Top 1', unit: 'Lãnh đạo Châu Á', detail: 'Asia Trusted Awards Winner 2021' },
    { figure: '64', unit: 'Quản lý cấp cao', detail: 'Chị trực tiếp dẫn dắt' },
    { figure: '500+', unit: 'Nhân sự Green Power', detail: 'Chị cùng điều hành' },
    { figure: '2 × Top 1', unit: 'FYP & Duy trì 2025', detail: 'Dẫn đầu cả FYP lẫn tỷ lệ duy trì hợp đồng' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#181F1C]">
      {/* 1. MINIMALIST EDITORIAL HEADER */}
      <header
        className={`fixed top-0 inset-x-0 transition-[transform,opacity] duration-300 ease-out will-change-transform ${
          activeArticle || activeVideo || lightbox
            ? 'z-0 opacity-0 pointer-events-none'
            : hiddenOnScroll && !mobileMenuOpen
            ? 'z-50 -translate-y-full pointer-events-none'
            : 'z-50 translate-y-0 opacity-100'
        } ${
          scrolled
            ? 'bg-[#FAF9F5] lg:bg-[#FAF9F5]/95 lg:backdrop-blur-md border-b border-[#E4E1D8] py-2.5 sm:py-3.5'
            : 'bg-[#FAF9F5] border-b border-[#E4E1D8]/60 py-2.5 sm:py-5'
        }`}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 xl:px-10 flex items-center justify-between gap-3 sm:gap-5">
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-[#181F1C] min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 rounded-[3px] hover:bg-[#ECE9E0]/60 transition-colors"
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <a href="#" className="flex items-center gap-2.5 sm:gap-3 shrink-0 whitespace-nowrap group">
              <span className="w-[3px] h-5 bg-[#008746] inline-block" />
              <span className="font-serif text-lg sm:text-[22px] font-medium tracking-[0.12em] sm:tracking-[0.14em] uppercase text-[#181F1C] leading-[1.32] pt-[1px]">
                Khánh Vân
              </span>
            </a>
          </div>

          {/* Unified Minimalist Desktop Navigation: 3 Core Sections | Những chuyến đi */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-6 xl:gap-8"
          >
            <div className="flex items-center gap-5 xl:gap-7">
              {desktopSectionNav.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => suppressAutoHide()}
                    className={`relative py-1.5 whitespace-nowrap text-[11px] xl:text-[11.5px] uppercase tracking-[0.15em] transition-colors ${
                      isActive
                        ? 'text-[#0A3622] font-semibold'
                        : 'text-[#56605B] hover:text-[#0A3622] font-medium'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[#008746] rounded-full transition-transform duration-300 origin-left ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </a>
                );
              })}
            </div>

            <span aria-hidden="true" className="w-px h-3.5 bg-[#D4CFC4]" />

            <a
              href="/nhung-chuyen-di"
              className="group inline-flex items-center gap-2 py-1.5 whitespace-nowrap text-[11px] xl:text-[11.5px] uppercase tracking-[0.15em] text-[#181F1C] hover:text-[#008746] font-medium transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#B8975A] transition-transform duration-200 group-hover:scale-125 shrink-0" />
              <span>Những chuyến đi</span>
            </a>
          </nav>

          {/* Priority Right Cluster: Green Power (Flagship Pill) + Liên hệ riêng */}
          <div className="flex items-center gap-2.5 sm:gap-5 shrink-0">
            <a
              href="/green-power"
              className="group whitespace-nowrap inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-[2px] bg-[#EBF2EE] hover:bg-[#0A3622] text-[#0A3622] hover:text-[#FAF9F5] border border-[#0A3622]/25 hover:border-[#0A3622] text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.16em] font-semibold transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#008746] group-hover:bg-[#E8D3A6] transition-colors shrink-0" />
              <span>Green Power Group</span>
            </a>

            <a
              href="#lien-he"
              onClick={() => suppressAutoHide()}
              className="hidden sm:inline-flex whitespace-nowrap items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#0A3622] border-b border-[#0A3622] pb-1 hover:text-[#008746] hover:border-[#008746] transition-colors font-medium"
            >
              <span>Liên hệ riêng</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-[#FAF9F5] border-b border-[#E4E1D8] overflow-hidden shadow-[0_18px_36px_-18px_rgba(10,54,34,0.22)]"
            >
              <div className="px-5 py-4 flex flex-col max-h-[calc(100dvh-64px)] overflow-y-auto">
                <a
                  href="/green-power"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs uppercase tracking-[0.18em] text-[#0A3622] font-semibold py-2.5 min-h-[46px] flex items-center justify-between border-b border-[#E4E1D8]/70 active:text-[#008746] transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#008746] shrink-0" />
                    <span>Green Power Group</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#008746]" />
                </a>

                <a
                  href="/nhung-chuyen-di"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs uppercase tracking-[0.18em] text-[#181F1C] font-medium py-2.5 min-h-[46px] flex items-center justify-between border-b border-[#E4E1D8]/70 active:text-[#008746] transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B8975A] shrink-0" />
                    <span>Những Chuyến Đi</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#858E89]" />
                </a>

                {mobileSectionNav.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      suppressAutoHide();
                      setMobileMenuOpen(false);
                    }}
                    className="text-xs uppercase tracking-[0.18em] text-[#181F1C] py-2.5 min-h-[44px] flex items-center justify-between border-b border-[#E4E1D8]/60 active:text-[#008746] transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#858E89]" />
                  </a>
                ))}
                <div className="pt-3 flex items-center justify-between">
                  <a
                    href="#lien-he"
                    onClick={() => {
                      suppressAutoHide();
                      setMobileMenuOpen(false);
                    }}
                    className="text-xs uppercase tracking-[0.18em] text-[#008746] font-semibold min-h-[44px] flex items-center"
                  >
                    Liên hệ riêng &rarr;
                  </a>
                  <div className="flex items-center gap-4">
                    <a
                      href={ZALO_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#56605B] hover:text-[#0A3622] min-h-[44px] px-2"
                    >
                      <span>Zalo</span>
                    </a>
                    <a
                      href={FACEBOOK_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#56605B] hover:text-[#0A3622] min-h-[44px] px-2"
                    >
                      <span>Facebook</span>
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2A. FULL-BLEED STICKY HERO STAGE — CURTAIN-REVEAL ON SCROLL (LIKE THAIVANLINH.COM) */}
      <div className="mt-[65px] sm:mt-[77px] sticky top-0 z-0 w-full bg-[#EAE7DF] overflow-hidden">
        <figure
          onClick={() =>
            setLightbox({
              src: '/images/ChanDung_ChiVan_VestXanhNgoc_TrietLyNghe_Panorama.jpg?v=2',
              fig: 'CHÂN DUNG & TRIẾT LÝ NGHỀ',
              title: 'Khánh Vân: Đi chắc để đi xa, đồng hành bằng cả trái tim',
              subtitle:
                'Chân dung chị Khánh Vân, Territory Head tại Manulife Việt Nam, cùng triết lý làm nghề của chị.',
            })
          }
          className="cursor-zoom-in group relative block w-full"
        >
          <div className="w-full aspect-[4/3] sm:aspect-[820/312] overflow-hidden relative">
            <picture>
              <source
                media="(min-width: 640px)"
                srcSet="/images/ChanDung_ChiVan_VestXanhNgoc_TrietLyNghe_Panorama.jpg?v=2"
              />
              <img fetchPriority="high" decoding="async"
                src="/images/ChanDung_ChiVan_VestXanhNgoc_TrietLyNghe_Mobile.jpg?v=2"
                alt="Khánh Vân: Đi chắc để đi xa. Làm nghề chuẩn mực, đồng hành bằng cả trái tim."
                className="w-full h-full block object-cover object-center group-hover:scale-[1.01] transition-transform duration-1000 ease-editorial"
              />
            </picture>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 sm:h-14 bg-gradient-to-t from-black/[0.06] to-transparent" />
          </div>
        </figure>
      </div>

      {/* CONTENT CURTAIN SHEET 1 — SLIDES UP OVER THE STICKY HERO ON SCROLL */}
      <div className="relative z-10 bg-[#FAF9F5] shadow-[0_-24px_60px_-12px_rgba(18,24,20,0.20)] border-t border-[#E4E1D8]">
      {/* 2B. THE EXECUTIVE SPLIT SPREAD (ĐỊNH VỊ LÃNH ĐẠO & ĐỘI NGŨ QUẢN LÝ TINH HOA) */}
      <section className="pt-10 sm:pt-20 lg:pt-24 pb-14 sm:pb-20 lg:pb-28">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-center">
            {/* Cột Trái (6 Cột): Định Vị Quyền Lực, Hành Trình & Nút Hành Động */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-7">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#0A3622] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#008746] shrink-0" />
                <span className="whitespace-nowrap">Cựu banker ANZ</span>
                <span className="text-[#858E89]">&bull;</span>
                <span className="whitespace-nowrap">Territory Head Manulife</span>
              </div>

              <div className="space-y-3">
                <h1 className="font-serif text-5xl sm:text-6xl lg:text-[72px] font-normal tracking-tight text-[#181F1C] leading-[1.14]">
                  Khánh Vân
                </h1>
                <div className="border-l-2 border-[#008746] pl-4 sm:pl-5 py-1">
                  <p className="font-serif italic text-xl sm:text-2xl text-[#0A3622] font-normal leading-[1.4]">
                    &ldquo;Làm đúng chuẩn thì tự khắc nhanh. Chữ Tín giữ từ ngày đầu đến ngày cuối.&rdquo;
                  </p>
                </div>
              </div>

              <p className="text-[15px] sm:text-base text-[#38433E] leading-[1.8] font-normal">
                Gần hai mươi năm làm nghề. Vân bắt đầu với 8 năm quản lý tài sản tại ngân hàng quốc tế ANZ, sau đó nhận danh hiệu Nhà Quản lý Xuất sắc nhất Châu Á (2021) và nhiều năm liền giữ vị trí Top 1 tại Manulife Việt Nam. Hiện Vân giúp các gia đình Việt giữ vững dòng tiền, hoạch định gia sản dài hạn, và trực tiếp dẫn dắt 64 nhà quản lý kế cận cùng hơn 500 tư vấn viên.
              </p>

              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-5">
                <a
                  href="#lien-he"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 sm:gap-3 px-5 sm:px-7 py-4 bg-[#0A3622] hover:bg-[#008746] text-white text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.22em] font-medium whitespace-nowrap transition-all duration-300 shadow-[0_12px_24px_-8px_rgba(10,54,34,0.3)] hover:shadow-[0_16px_32px_-8px_rgba(0,135,70,0.35)] rounded-[3px] min-h-[44px]"
                >
                  <span>Đặt lịch trao đổi 1&#8209;1</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </a>
                <a
                  href="#cau-chuyen"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 text-[11px] uppercase tracking-[0.2em] text-[#181F1C] hover:text-[#008746] border border-[#DCD8CE] hover:border-[#008746]/50 bg-white/70 hover:bg-white rounded-[3px] transition-all font-medium min-h-[44px]"
                >
                  <span>Xem chặng đường nghề</span>
                </a>
              </div>

              {/* Dải Micro Trust-Metrics */}
              <div className="pt-6 sm:pt-7 border-t border-[#E4E1D8] grid grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <div className="font-serif text-2xl sm:text-3xl text-[#0A3622] font-normal leading-none whitespace-nowrap">08+</div>
                  <div className="text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#858E89] mt-1.5 font-medium">Năm Banker ANZ</div>
                </div>
                <div className="border-l border-[#E4E1D8] pl-3 sm:pl-4">
                  <div className="font-serif text-2xl sm:text-3xl text-[#0A3622] font-normal leading-none whitespace-nowrap">Top 1</div>
                  <div className="text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#858E89] mt-1.5 font-medium">Lãnh Đạo Châu Á</div>
                </div>
                <div className="border-l border-[#E4E1D8] pl-3 sm:pl-4">
                  <div className="font-serif text-2xl sm:text-3xl text-[#0A3622] font-normal leading-none whitespace-nowrap">500+</div>
                  <div className="text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#858E89] mt-1.5 font-medium">Nhân Sự Đội Ngũ</div>
                </div>
              </div>
            </div>

            {/* Cột Phải (6 Cột): Đại Gia Đình Quản Lý Tinh Hoa & Huy Hiệu Quốc Tế */}
            <div className="lg:col-span-6 relative mt-4 lg:mt-0">
              <figure
                onClick={() =>
                  setLightbox({
                    src: '/images/VanPhong_ChiVanCungTapThe_AnhSangTuNhien.jpg',
                    fig: 'ĐỘI NGŨ QUẢN LÝ',
                    title: 'Khánh Vân cùng 64 quản lý và đội ngũ hơn 500 nhân sự',
                    subtitle:
                      'Chị Khánh Vân (áo vest trắng, ngồi giữa) cùng đội ngũ quản lý và chuyên viên tại văn phòng Manulife Việt Nam.',
                  })
                }
                className="cursor-zoom-in group relative block"
              >
                <div className="overflow-hidden aspect-[3/2] bg-[#EAE7DF] rounded-[5px] shadow-[0_20px_48px_-18px_rgba(10,54,34,0.20)] ring-1 ring-inset ring-[#181F1C]/[0.08] relative">
                  <img loading="lazy" decoding="async"
                    src="/images/VanPhong_ChiVanCungTapThe_AnhSangTuNhien.jpg"
                    alt="Khánh Vân cùng đội ngũ quản lý Manulife Việt Nam"
                    className="w-full h-full object-cover group-hover:scale-[1.018] transition-transform duration-700 ease-editorial"
                  />

                  {/* Floating Trust Badge dập nổi ở góc trên */}
                  <div className="absolute top-3 left-3 sm:top-3.5 sm:left-3.5 z-10">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-md text-[#0A3622] text-[8.5px] sm:text-[9px] font-medium tracking-[0.14em] uppercase shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-white/70">
                      <Award className="w-2.5 h-2.5 text-[#B8860B] stroke-[2]" />
                      <span>Asia Trusted Awards Winner</span>
                    </span>
                  </div>
                </div>

                <figcaption className="mt-3.5 pt-3 border-t border-[#E4E1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-[11px] tracking-[0.12em] uppercase text-[#858E89]">
                  <span className="font-medium text-[#181F1C]">
                    Đội ngũ quản lý Manulife
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-[#008746] font-medium">
                    64 quản lý, 500+ nhân sự
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 2.5 BẢO CHỨNG BÁO CHÍ & TRUYỀN THÔNG (PRESS & MEDIA MENTIONS) */}
      <section id="bao-chi" className="border-t border-[#E4E1D8] bg-[#FAF9F5] py-14 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E4E1D8]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#008746] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#008746]" />
                Báo chí viết về chị Vân
              </div>
              <h2 className="font-serif text-xl sm:text-2xl text-[#0A3622] font-normal tracking-tight">
                Báo trong nước và quốc tế đã đưa tin
              </h2>
            </div>
            <p className="text-xs text-[#56605B] max-w-md font-normal leading-relaxed">
              Các bài viết về cách chị làm nghề, dẫn dắt đội ngũ và giải thưởng lãnh đạo khu vực Châu Á.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
            {pressMentions.map((item, idx) => (
              <a
                key={idx}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative p-6 sm:p-7 bg-white/70 hover:bg-white border border-[#E4E1D8] hover:border-[#008746]/60 rounded-[4px] shadow-[0_2px_12px_-4px_rgba(10,54,34,0.05)] hover:shadow-[0_12px_32px_-8px_rgba(10,54,34,0.12)] transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4 pb-3.5 border-b border-[#EFECE6] min-h-[46px]">
                    <div className="flex items-center">
                      <img loading="lazy" decoding="async"
                        src={item.logo}
                        alt={item.logoAlt}
                        className={`${item.logoClass} w-auto max-w-[155px] sm:max-w-[185px] object-contain object-left`}
                      />
                    </div>
                    <span className="shrink-0 text-[10px] font-medium tracking-wider uppercase px-2.5 py-1 rounded-full bg-[#008746]/10 text-[#008746] border border-[#008746]/20 whitespace-nowrap">
                      {item.badge}
                    </span>
                  </div>

                  <div className="text-[11px] uppercase tracking-[0.12em] text-[#858E89] mb-2.5 font-medium">
                    {item.sourceType}
                  </div>

                  <h3 className="font-serif text-[16px] font-normal leading-snug text-[#181F1C] group-hover:text-[#008746] transition-colors line-clamp-3 mb-3">
                    &ldquo;{item.headline}&rdquo;
                  </h3>

                  <p className="text-xs text-[#56605B] font-normal leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-4 mt-5 border-t border-[#F2EFE9] flex items-center justify-between text-[11px] font-medium tracking-[0.14em] uppercase text-[#008746]">
                  <span className="group-hover:underline underline-offset-4">Đọc bài báo gốc</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ARCHITECTURAL HAIRLINE METRICS (NO CHUNKY BOXES) */}
      <section className="border-t border-b border-[#E4E1D8] bg-[#F2EFE9]/60 py-12 sm:py-16 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-y-8 sm:gap-y-12 gap-x-6 sm:gap-x-8">
            {metrics.map((m, idx) => (
              <div
                key={idx}
                className={`${
                  idx !== 0 ? 'lg:border-l lg:border-[#DCD8CE] lg:pl-7' : ''
                } space-y-2`}
              >
                <div
                  className={`font-serif ${
                    m.figure.length > 7 ? 'text-2xl sm:text-[32px]' : 'text-3xl sm:text-[44px]'
                  } font-normal text-[#0A3622] leading-none tracking-tight`}
                >
                  {m.figure}
                </div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[#181F1C] font-medium pt-1">
                  {m.unit}
                </div>
                <p className="text-xs text-[#28322D] font-normal leading-relaxed">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CÂU CHUYỆN SỰ NGHIỆP — EDITORIAL ESSAY & GALLERY LAYOUT */}
      <section id="cau-chuyen" className="py-16 sm:py-24 lg:py-36 border-b border-[#E4E1D8]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          {/* Section Intro */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 mb-14 sm:mb-24 lg:mb-32 items-end">
            <div className="lg:col-span-4">
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#008746] block mb-3">
                01 / CHẶNG ĐƯỜNG NGHỀ
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#181F1C] leading-[1.15]">
                Từ ngân hàng quốc tế đến giải thưởng Châu Á
              </h2>
            </div>
            <div className="lg:col-span-7 lg:col-start-6">
              <p className="font-serif italic text-xl sm:text-[26px] text-[#181F1C] leading-[1.5]">
                “Làm thật tốt từ những việc nhỏ nhất mỗi ngày. Mình chân thành và đúng chuẩn thì người tốt sẽ tự tìm đến.”
              </p>
            </div>
          </div>

          {/* Chapter I */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16 items-center mb-16 sm:mb-28 lg:mb-36">
            <div className="lg:col-span-5 space-y-6">
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#858E89] block">
                CHƯƠNG I &bull; 2009 ĐẾN 2017
              </span>
              <h3 className="font-sans font-semibold text-2xl sm:text-[28px] text-[#181F1C] leading-[1.3] tracking-tight">
                8 năm ở ANZ Bank và bài học về chữ “Tín”
              </h3>
              <p className="text-[15px] text-[#28322D] leading-[1.85] font-normal">
                Trước khi đạt Top 1 toàn quốc của ANZ năm 2017 ở mảng tín dụng thế chấp mua nhà, Khánh Vân có 3 tháng đầu ở bộ phận kinh doanh mà không có nổi một khách hàng, và đứng trước nguy cơ bị cắt mã số.
              </p>
              <p className="text-[15px] text-[#28322D] leading-[1.85] font-normal">
                Chị không chọn cách bán hàng bằng mọi giá. Những năm làm Vận hành (Operations) trước đó, chị giữ uy tín và cẩn thận trong từng việc, nên đồng nghiệp và đối tác tự giới thiệu khách cho chị. Từ đó, chị lấy sự tử tế làm nguyên tắc cho cả sự nghiệp.
              </p>
            </div>

            <div className="lg:col-span-7">
              <figure
                onClick={() =>
                  setLightbox({
                    src: '/images/VanPhong_ChiVan_HuongDanDoiNguBanHop.jpg',
                    fig: 'TÁC PHONG LÀM VIỆC',
                    title: 'Tác phong chỉn chu tại bàn họp',
                    subtitle: 'Bài học từ 8 năm làm ngân hàng quốc tế: lấy uy tín và sự cẩn thận làm nền.',
                  })
                }
                className="cursor-zoom-in group"
              >
                <div className="overflow-hidden aspect-[16/10] bg-[#EAE7DF] rounded-[3px] shadow-sm">
                  <img loading="lazy" decoding="async"
                    src="/images/VanPhong_ChiVan_HuongDanDoiNguBanHop.jpg"
                    alt="Khánh Vân hướng dẫn đội ngũ bên bàn họp"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                  />
                </div>
                <figcaption className="mt-3.5 pt-3 border-t border-[#E4E1D8] text-[11px] uppercase tracking-[0.12em] text-[#858E89]">
                  Tác phong chỉn chu và bài học về chữ “Tín” từ thời làm banker
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Chapter II & III Asymmetric Editorial Spread */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Left Column: Dual Top 1 2025 Showcase + Chapter II Text */}
            <div className="lg:col-span-6 space-y-10">
              {/* Cú Đúp Quán Quân Toàn Quốc: Top 1 FYP & Top 1 Duy Trì 2025 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                {/* Award 1: Top 1 FYP 2025 */}
                <figure
                  onClick={() =>
                    setLightbox({
                      src: '/images/SanKhau_ChiVan_ManHinhLED_Top1FYP2025.jpg',
                      fig: 'TOP 1 FYP 2025',
                      title: 'Top 1 DRD+ về tỷ lệ hoàn thành chỉ tiêu FYP (2025)',
                      subtitle: 'Dẫn đầu toàn quốc về mức hoàn thành chỉ tiêu doanh số khai thác mới tại Manulife Việt Nam.',
                    })
                  }
                  className="cursor-zoom-in group"
                >
                  <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[3px] shadow-sm">
                    <img loading="lazy" decoding="async"
                      src="/images/SanKhau_ChiVan_ManHinhLED_Top1FYP2025.jpg"
                      alt="Top 1 DRD+ Quản lý cấp cao dẫn đầu tỷ lệ hoàn thành chỉ tiêu FYP năm 2025"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                    />
                  </div>
                  <figcaption className="mt-3 pt-2.5 border-t border-[#E4E1D8] text-[10.5px] uppercase tracking-[0.1em] text-[#858E89]">
                    Top 1 DRD+ Hoàn thành chỉ tiêu FYP 2025
                  </figcaption>
                </figure>

                {/* Award 2: Top 1 Tỷ Lệ Duy Trì 2025 */}
                <figure
                  onClick={() =>
                    setLightbox({
                      src: '/images/SanKhau_ChiVan_NhanGiaiTop1DuyTriHopDong2025.jpg',
                      fig: 'NIỀM TIN KHÁCH HÀNG',
                      title: 'Top 1 DRD+ về tỷ lệ duy trì hợp đồng năm thứ 2 (2025)',
                      subtitle: 'Kết quả của chất lượng tư vấn và niềm tin lâu dài từ khách hàng.',
                    })
                  }
                  className="cursor-zoom-in group"
                >
                  <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[3px] shadow-sm">
                    <img loading="lazy" decoding="async"
                      src="/images/SanKhau_ChiVan_NhanGiaiTop1DuyTriHopDong2025.jpg"
                      alt="Top 1 DRD+ Quản lý cấp cao dẫn đầu tỷ lệ duy trì hợp đồng năm 2 2025"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                    />
                  </div>
                  <figcaption className="mt-3 pt-2.5 border-t border-[#E4E1D8] text-[10.5px] uppercase tracking-[0.1em] text-[#858E89]">
                    Top 1 DRD+ Tỷ lệ Duy trì Hợp đồng Năm 2
                  </figcaption>
                </figure>
              </div>

              <div className="space-y-5 pt-2">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#858E89] block">
                  CHƯƠNG II &bull; 2018 ĐẾN 2025
                </span>
                <h3 className="font-sans font-semibold text-2xl sm:text-[28px] text-[#181F1C] leading-[1.3] tracking-tight">
                  Năm 2025: dẫn đầu cả chỉ tiêu FYP lẫn tỷ lệ duy trì
                </h3>
                <p className="text-[15px] text-[#28322D] leading-[1.85] font-normal">
                  Năm 2018, chị rời ngân hàng nước ngoài sang Manulife Việt Nam để xây sự nghiệp riêng. Chị mang theo thói quen kiểm soát rủi ro của một banker: tư vấn đúng và đủ, và coi việc khách gắn bó lâu dài là danh dự nghề.
                </p>
                <p className="text-[15px] text-[#28322D] leading-[1.85] font-normal">
                  Năm 2025, chị cùng Green Power Group giữ hai vị trí dẫn đầu toàn quốc: <strong className="font-semibold text-[#0A3622]">Top 1 DRD+ hoàn thành chỉ tiêu doanh số mới (FYP)</strong> và <strong className="font-semibold text-[#0A3622]">Top 1 DRD+ tỷ lệ duy trì hợp đồng năm 2</strong>. Với Vân, kết quả này cho thấy muốn tăng trưởng bền thì phải làm đúng chuẩn và giữ chữ Tín.
                </p>
              </div>
            </div>

            {/* Right Column: Chapter III Text + Vertical Trophy Portrait */}
            <div className="lg:col-span-5 lg:col-start-8 space-y-12">
              <div className="space-y-5">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#008746] block">
                  CHƯƠNG III &bull; 2018 ĐẾN NAY
                </span>
                <h3 className="font-sans font-semibold text-2xl sm:text-[28px] text-[#181F1C] leading-[1.3] tracking-tight">
                  Nhà Quản lý Xuất sắc nhất Châu Á và hơn 500 nhân sự
                </h3>
                <p className="text-[15px] text-[#28322D] leading-[1.85] font-normal">
                  Năm 2021, chị là đại diện duy nhất tại Việt Nam đoạt giải thưởng “Nhà Quản lý Xuất sắc nhất Châu Á” (Asia Trusted Life Agent &amp; Advisers Awards), đồng thời trực tiếp xây dựng đội ngũ 64 Quản lý cấp cao và hơn 500 cộng sự.
                </p>
              </div>

              <figure
                onClick={() =>
                  setLightbox({
                    src: '/images/SuKien_ChiVanCungCEOvaCAO_ChupAnhTiecToi.jpg',
                    fig: 'GẶP GỠ BAN ĐIỀU HÀNH',
                    title: 'Chị Vân chụp cùng Tổng Giám đốc (CEO) và Phó Tổng Giám đốc Điều hành Kênh Đại lý (CAO) Manulife',
                    subtitle: 'Chị Vân chụp cùng lãnh đạo cấp cao của Manulife Việt Nam trong buổi tiệc tối.',
                  })
                }
                className="cursor-zoom-in group"
              >
                <div className="overflow-hidden aspect-[3/4] bg-[#EAE7DF] rounded-[3px] shadow-sm">
                  <img loading="lazy" decoding="async"
                    src="/images/SuKien_ChiVanCungCEOvaCAO_ChupAnhTiecToi.jpg"
                    alt="Chị Khánh Vân cùng Tổng Giám đốc và Phó Tổng Giám đốc Điều hành Kênh Đại lý Manulife Việt Nam trong buổi tiệc tối"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                  />
                </div>
                <figcaption className="mt-3.5 pt-3 border-t border-[#E4E1D8] text-[11px] uppercase tracking-[0.12em] text-[#858E89]">
                  Chị Vân chụp cùng Tổng Giám đốc (CEO) và Phó Tổng Giám đốc Điều hành Kênh Đại lý (CAO) Manulife
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 4B. THƯ VIỆN VIDEO & HỎI ĐÁP THỰC CHIẾN (109 CATEGORIZED VIDEOS & SEARCH HUB) */}
      <VideoLibrarySection
        activeVideo={activeVideo}
        onOpenVideo={(video) => openVideo(video)}
        onCloseVideo={() => closeVideo()}
        onAskQuestion={(video) => handleAskVideoQuestion(video)}
      />

      {/* 5. GÓC NHÌN & BÀI VIẾT — ARCHITECTURAL EDITORIAL JOURNAL */}
      <section id="goc-nhin" className="py-16 sm:py-24 lg:py-36 bg-[#F2EFE9]/50 border-b border-[#E4E1D8]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-10 sm:mb-14 gap-5 sm:gap-6">
            <div>
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#008746] block mb-3">
                03 / GÓC NHÌN &amp; BÀI VIẾT
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#181F1C]">
                Bài viết về tài chính, quản lý đội ngũ và cuộc sống
              </h2>
            </div>

            {/* Minimalist Filter Tabs — Swipeable Rail on Mobile, Crisp Row on Desktop */}
            <div className="w-full lg:w-auto -mx-6 px-6 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar border-b border-[#DCD8CE] pb-2 shrink-0">
              <div className="flex items-center gap-5 sm:gap-6 min-w-max">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`whitespace-nowrap text-[11px] sm:text-xs uppercase tracking-[0.16em] py-2 sm:py-1 pb-2 -mb-[9px] transition-colors min-h-[44px] flex items-center ${
                        active
                          ? 'text-[#0A3622] border-b-2 border-[#0A3622] font-semibold'
                          : 'text-[#858E89] hover:text-[#181F1C] font-light'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Featured Spotlight Grid (Top 3 New Articles with Curated Photography) */}
          {featuredArticles.length > 0 && (
            <div className="mb-16 sm:mb-20">
              <div className="flex items-center justify-between mb-6 sm:mb-8 pb-3 border-b border-[#DCD8CE]">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#008746] font-medium">
                  BÀI VIẾT NỔI BẬT
                </span>
                <span className="text-xs text-[#858E89] font-light">
                  <span className="md:hidden">Vuốt để xem thêm</span>
                  <span className="hidden md:inline">{featuredArticles.length} bài viết</span>
                </span>
              </div>

              <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-6 sm:scroll-px-10 md:scroll-px-0 no-scrollbar -mx-6 px-6 sm:-mx-10 sm:px-10 md:mx-0 md:px-0 pb-2 md:pb-0">
                {featuredArticles.map((article) => (
                  <article
                    key={article.id}
                    onClick={() => openArticle(article)}
                    className="w-[82%] sm:w-[60%] shrink-0 snap-start md:w-auto group cursor-pointer flex flex-col justify-between bg-[#FAF9F5] p-5 sm:p-7 border border-[#DCD8CE] hover:border-[#0A3622]/40 active:scale-[0.99] hover:shadow-[0_12px_32px_-15px_rgba(10,54,34,0.12)] transition-all duration-300 rounded-[4px]"
                  >
                    <div>
                      {/* Photo Thumbnail */}
                      {article.image && (
                        <div className="overflow-hidden aspect-[16/10] bg-[#EAE7DF] rounded-[3px] ring-1 ring-inset ring-[#181F1C]/[0.06] mb-5">
                          <img loading="lazy" decoding="async"
                            src={article.image}
                            alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-editorial"
                          />
                        </div>
                      )}

                      {/* Category & Read Time */}
                      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] mb-3">
                        <span className="text-[#008746] font-medium">{article.category}</span>
                        <span className="text-[#858E89]">{article.readTime}</span>
                      </div>

                      {/* Title */}
                      <h3 className="font-sans font-semibold text-lg sm:text-xl text-[#181F1C] group-hover:text-[#0A3622] leading-[1.35] transition-colors mb-3.5 tracking-tight">
                        {article.title}
                      </h3>

                      {/* Excerpt */}
                      <p className="text-xs sm:text-sm text-[#28322D] font-normal leading-[1.75] line-clamp-3 mb-6">
                        {article.excerpt}
                      </p>
                    </div>

                    {/* Footer Row */}
                    <div className="pt-4 border-t border-[#EAE7DF] flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#181F1C] group-hover:text-[#008746] transition-colors min-h-[44px]">
                      <span className="font-serif text-sm text-[#858E89]">{article.index}</span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        Đọc toàn văn
                        <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Archive Index Rows — Compact title list, 4 by default with "Xem thêm" */}
          {archiveArticles.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2 pb-3 border-b border-[#DCD8CE]">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#858E89] font-medium">
                  CÁC BÀI VIẾT KHÁC
                </span>
                <span className="text-xs text-[#858E89] font-light">
                  {archiveArticles.length} bài viết
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-12">
                {(showAllArticles ? archiveArticles : archiveArticles.slice(0, 4)).map((article) => (
                  <article
                    key={article.id}
                    onClick={() => openArticle(article)}
                    className="group py-4 sm:py-5 border-b border-[#DCD8CE] flex items-start gap-4 cursor-pointer hover:bg-[#FAF9F5]/80 active:bg-[#F2EFE9] transition-colors px-1 sm:px-2"
                  >
                    <span className="font-serif text-lg text-[#858E89] group-hover:text-[#008746] transition-colors leading-[1.4] w-7 shrink-0">
                      {article.index}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#008746] block">
                        {article.category}
                      </span>
                      <h3 className="font-sans font-semibold text-[15px] sm:text-base text-[#181F1C] group-hover:text-[#0A3622] leading-[1.45] transition-colors tracking-tight">
                        {article.title}
                      </h3>
                    </div>
                    <ArrowUpRight className="w-4 h-4 mt-1 shrink-0 text-[#858E89] group-hover:text-[#008746] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </article>
                ))}
              </div>

              {archiveArticles.length > 4 && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllArticles(!showAllArticles)}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] border border-[#DCD8CE] hover:border-[#0A3622] text-[#181F1C] hover:text-[#0A3622] text-[11px] uppercase tracking-[0.2em] font-medium rounded-[2px] transition-colors bg-white/60"
                  >
                    <span>
                      {showAllArticles ? 'Thu gọn' : `Xem thêm ${archiveArticles.length - 4} bài viết`}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-transform ${showAllArticles ? '-rotate-90' : 'rotate-90'}`}
                    />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 6. TỦ SÁCH QUẢN TRỊ & GÓC NHÌN ĐỒNG HÀNH — COMPACT EDITORIAL BOOKSHELF */}
      <section id="tu-sach" className="py-16 lg:py-24 border-b border-[#E4E1D8] bg-[#FAF9F5]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          {/* Compact Split Header Bar */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 mb-8 border-b border-[#E4E1D8]">
            <div>
              <span className="text-[10.5px] uppercase tracking-[0.24em] text-[#008746] font-medium block mb-2">
                04 / TỦ SÁCH
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#181F1C] leading-[1.15]">
                Những cuốn sách chị Vân đọc đi đọc lại
              </h2>
            </div>
            <p className="text-xs sm:text-[13.5px] text-[#56605B] font-normal leading-[1.7] max-w-md">
              4 cuốn sách ảnh hưởng đến cách Khánh Vân quản lý rủi ro, giữ thói quen kỷ luật và dẫn dắt đội ngũ.
            </p>
          </div>

          {/* Compact 2x2 Horizontal Book Showcase Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {BOOKS.map((book) => (
              <div
                key={book.num}
                className="bg-white/80 hover:bg-white p-4 sm:p-5 border border-[#DCD8CE] rounded-[4px] flex gap-4 sm:gap-5 items-start hover:border-[#0A3622]/40 transition-all duration-300 hover:shadow-[0_10px_28px_-14px_rgba(10,54,34,0.12)] group"
              >
                {/* Left: 3D-Styled Book Cover Thumbnail */}
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      src: book.cover,
                      fig: `SÁCH ${book.num} • ${book.theme.toUpperCase()}`,
                      title: `${book.title} (${book.author})`,
                      subtitle: `Góc nhìn Khánh Vân: “${book.reflection}”`,
                    })
                  }
                  className="relative w-[78px] sm:w-[92px] aspect-[2/3] shrink-0 rounded-[3px] overflow-hidden bg-[#EAE7DF] shadow-[0_8px_18px_-4px_rgba(18,24,20,0.22)] ring-1 ring-black/10 cursor-zoom-in group/cover"
                  aria-label={`Xem bìa sách ${book.title}`}
                >
                  <img decoding="async"
                    src={book.cover}
                    alt={book.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover/cover:scale-[1.03] transition-transform duration-500"
                  />
                  {/* Subtle Book Spine Crease Effect */}
                  <span className="pointer-events-none absolute inset-y-0 left-0 w-[6px] bg-gradient-to-r from-black/25 via-white/25 to-transparent" />
                </button>

                {/* Right: Compact Book Details & Personal Reflection */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-serif text-sm text-[#858E89] group-hover:text-[#008746] transition-colors">
                        {book.num}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#008746] font-medium px-2 py-0.5 bg-[#008746]/[0.07] rounded-[2px]">
                        {book.theme}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6A756F] italic">
                      {book.author}
                    </span>
                  </div>

                  <h3 className="font-sans font-semibold text-[15px] sm:text-[17px] text-[#181F1C] leading-[1.3] group-hover:text-[#0A3622] transition-colors tracking-tight mt-1.5">
                    {book.title}
                  </h3>

                  <p className="text-xs text-[#4A5550] font-normal leading-[1.6] mt-1 line-clamp-2">
                    {book.note}
                  </p>

                  {/* Compact Inline Personal Reflection */}
                  <div className="mt-2.5 pt-2 border-t border-[#EAE7DF] border-l-2 border-l-[#008746] pl-2.5 bg-[#F2EFE9]/55 py-1.5 pr-2.5 rounded-r-[3px]">
                    <p className="font-serif italic text-[13px] sm:text-[13.5px] text-[#181F1C] leading-[1.5]">
                      “{book.reflection}”
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. ĐIỂM TỰA GIA ĐÌNH & PHONG CÁCH SỐNG (UNBOXED EDITORIAL GALLERY) */}
      <section id="cuoc-song" className="py-16 sm:py-24 lg:py-36 border-b border-[#E4E1D8]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-12 mb-12 sm:mb-20 items-end">
            <div className="lg:col-span-5">
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#008746] block mb-3">
                05 / CUỘC SỐNG
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#181F1C] leading-[1.15]">
                Chị Vân ngoài giờ làm việc
              </h2>
            </div>
            <div className="lg:col-span-6 lg:col-start-7 space-y-4">
              <div className="border-l-2 border-l-[#008746] pl-5 sm:pl-6 space-y-3">
                <p className="font-serif italic text-xl sm:text-2xl text-[#181F1C] leading-[1.5]">
                  “Điều quý nhất với Vân không phải những chiếc cúp, mà là được về nhà bên chồng và hai con.”
                </p>
                <p className="text-sm sm:text-[15px] text-[#28322D] font-normal leading-[1.85]">
                  Phía sau những mốc dẫn đầu Châu Á là người chồng luôn thấu hiểu, âm thầm ủng hộ chị bước ra khỏi vùng an toàn để theo đuổi nghề mình thích.
                </p>
              </div>

              {/* Quan điểm nuôi dạy con */}
              <div className="pl-5 sm:pl-6 pt-2 space-y-3">
                <span className="text-[10.5px] uppercase tracking-[0.2em] text-[#008746] font-medium block">
                  Cách Vân nuôi dạy con
                </span>
                <p className="text-sm sm:text-[15px] text-[#28322D] font-normal leading-[1.85]">
                  Với hai con (Minh Châu đang học lớp 7 và bé út học lớp 1), Vân chọn đi cùng con thay vì áp đặt. Các con vẫn được kèm cặp, rèn nề nếp, nhưng được tự do theo đam mê và sở thích của mình. Việc của cha mẹ là cùng con tìm ra thế mạnh riêng, rồi hỗ trợ để con đi hết con đường đó.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['Kèm cặp có nề nếp', 'Theo đam mê & sở thích', 'Phát huy thế mạnh riêng'].map((k) => (
                    <span
                      key={k}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-[#008746]/25 bg-[#008746]/[0.06] text-[#0A3622]"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Family Diptych — Unboxed, Equal Height (7 + 5 Asymmetric Spread) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10">
            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/GiaDinh_ChiVan_NgoiSofaPhongKhach.jpg',
                  fig: 'TỔ ẤM',
                  title: 'Tổ ấm bên chồng và hai con',
                  subtitle: 'Chỗ dựa tinh thần lớn nhất phía sau sự nghiệp của chị.',
                })
              }
              className="lg:col-span-7 cursor-zoom-in group"
            >
              <div className="overflow-hidden h-[260px] sm:h-[420px] lg:h-[460px] bg-[#EAE7DF] rounded-[4px]">
                <img loading="lazy" decoding="async"
                  src="/images/GiaDinh_ChiVan_NgoiSofaPhongKhach.jpg"
                  alt="Gia đình chị Khánh Vân tại phòng khách"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-3 pt-2.5 sm:mt-3.5 sm:pt-3 border-t border-[#E4E1D8] text-[11px] uppercase tracking-[0.12em] text-[#858E89]">
                Tổ ấm bên chồng và hai con
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/GiaDinh_ChiVan_AuYemConBenSanVuon.jpg',
                  fig: 'LÀM MẸ',
                  title: 'Thời gian bên con',
                  subtitle: 'Kèm cặp có nề nếp, nhưng luôn để con được lớn lên theo đam mê và thế mạnh của riêng mình.',
                })
              }
              className="lg:col-span-5 cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/5] sm:aspect-auto sm:h-[420px] lg:h-[460px] bg-[#EAE7DF] rounded-[4px]">
                <img loading="lazy" decoding="async"
                  src="/images/GiaDinh_ChiVan_AuYemConBenSanVuon.jpg"
                  alt="Gia đình chị Khánh Vân bên sân vườn"
                  className="w-full h-full object-cover object-[50%_26%] group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-3 pt-2.5 sm:mt-3.5 sm:pt-3 border-t border-[#E4E1D8] text-[11px] uppercase tracking-[0.12em] text-[#858E89]">
                Một ngày bình thường bên con
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
      </div>

      {/* 7B. FULL-BLEED STICKY CAPPADOCIA SUNRISE STAGE — CURTAIN-REVEAL ON SCROLL */}
      <div className="sticky top-0 z-10 w-full bg-[#181F1C] overflow-hidden">
        <figure
          onClick={() =>
            setLightbox({
              src: '/images/DuLich_ChiVan_BayKhinhKhiCauBinhMinh_Panorama.jpg?v=2',
              fig: 'BÌNH MINH CAPPADOCIA',
              title: 'Đón bình minh trên khinh khí cầu',
              subtitle:
                'Đón bình minh trên khinh khí cầu tại thung lũng Cappadocia: “Mỗi ngày mới đều đáng trân trọng. Cứ đi chắc từng bước, bình minh sẽ luôn ở phía trước.”',
            })
          }
          className="cursor-zoom-in group relative block w-full"
        >
          <div className="w-full aspect-[4/3] sm:aspect-[820/312] overflow-hidden relative">
            <picture>
              <source
                media="(min-width: 640px)"
                srcSet="/images/DuLich_ChiVan_BayKhinhKhiCauBinhMinh_Panorama.jpg?v=2"
              />
              <img loading="lazy" decoding="async"
                src="/images/DuLich_ChiVan_BayKhinhKhiCauBinhMinh_Mobile.jpg?v=2"
                alt="Chị Khánh Vân đón bình minh trên khinh khí cầu tại Cappadocia"
                className="w-full h-full block object-cover object-center group-hover:scale-[1.01] transition-transform duration-1000 ease-editorial"
              />
            </picture>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-16 bg-gradient-to-t from-black/25 to-transparent" />
          </div>
        </figure>
      </div>

      {/* CONTENT CURTAIN SHEET 2 — SLIDES UP OVER THE STICKY SUNRISE STAGE ON SCROLL */}
      <div className="relative z-20 bg-[#FAF9F5] shadow-[0_-28px_64px_-12px_rgba(18,24,20,0.28)] border-t border-[#E4E1D8]">
      <section className="py-14 sm:py-20 lg:py-28 border-b border-[#E4E1D8]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          {/* Lifestyle & Companionship Diptych (5 + 7 Counter-Balanced Spread) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10">
            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/DoiThuong_ChiVan_SelfiePhongTapGym.jpg',
                  fig: 'KỶ LUẬT',
                  title: 'Rèn luyện thể lực mỗi tuần',
                  subtitle: 'Duy trì nguồn năng lượng dẻo dai nhờ luyện tập đều đặn.',
                })
              }
              className="lg:col-span-5 cursor-zoom-in group"
            >
              <div className="overflow-hidden h-[290px] sm:h-[440px] lg:h-[500px] bg-[#EAE7DF] rounded-[4px]">
                <img loading="lazy" decoding="async"
                  src="/images/DoiThuong_ChiVan_SelfiePhongTapGym.jpg"
                  alt="Chị Khánh Vân rèn luyện thể thao"
                  className="w-full h-full object-cover object-[50%_75%] group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-3 pt-2.5 sm:mt-3.5 sm:pt-3 border-t border-[#E4E1D8] text-[11px] uppercase tracking-[0.12em] text-[#858E89]">
                Kỷ luật bản thân và rèn luyện thể chất
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/DuLich_ChiVanCungChong_ChupAnhBenCangBien.jpg',
                  fig: 'ĐỒNG HÀNH',
                  title: 'Cùng người bạn đời trên đường đi',
                  subtitle: 'Những chuyến đi trong và ngoài nước của hai vợ chồng.',
                })
              }
              className="lg:col-span-7 cursor-zoom-in group"
            >
              <div className="overflow-hidden h-[290px] sm:h-[440px] lg:h-[500px] bg-[#EAE7DF] rounded-[4px]">
                <img loading="lazy" decoding="async"
                  src="/images/DuLich_ChiVanCungChong_ChupAnhBenCangBien.jpg"
                  alt="Chị Khánh Vân cùng chồng du lịch quốc tế"
                  className="w-full h-full object-cover object-[50%_68%] group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-3 pt-2.5 sm:mt-3.5 sm:pt-3 border-t border-[#E4E1D8] text-[11px] uppercase tracking-[0.12em] text-[#858E89]">
                Cùng người bạn đời đi nhiều nơi
              </figcaption>
            </figure>
          </div>

          {/* Editorial Monograph Showcase Card -> /nhung-chuyen-di */}
          <div className="mt-12 sm:mt-16 rounded-[6px] overflow-hidden bg-[#061C12] text-[#FAF9F5] border border-[#0A3622] shadow-[0_24px_60px_-24px_rgba(6,28,18,0.45)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.22em] text-[#E8D3A6] font-semibold">
                    <span className="w-6 h-px bg-[#E8D3A6]" />
                    <span>Nhật ký hành trình • Hơn 16 quốc gia</span>
                  </div>
                  <h3 className="font-serif text-2xl sm:text-4xl font-normal text-white leading-[1.18]">
                    Khánh Vân &amp; Những Chuyến Đi
                  </h3>
                  <p className="text-sm sm:text-[15.5px] text-[#C8DBD1] leading-[1.8] max-w-xl">
                    Từ chuyến M-Star đầu tiên tại Paris năm 2019 đến Seoul, Hallstatt, Thượng Hải, núi Phú Sĩ và Trùng Khánh. Lưu giữ 11 chặng hành trình cùng đội ngũ và những khoảnh khắc bình yên bên gia đình.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                  <a
                    href="/nhung-chuyen-di"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#E8D3A6] hover:bg-[#FAF9F5] text-[#072116] text-[11px] uppercase tracking-[0.16em] font-bold rounded-[3px] transition-colors min-h-[46px]"
                  >
                    <span>Khám phá những chuyến đi</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="/green-power"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/15 text-[#FAF9F5] border border-white/20 text-[11px] uppercase tracking-[0.16em] font-semibold rounded-[3px] transition-colors min-h-[46px]"
                  >
                    <span>Xem Green Power Group</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <a
                href="/nhung-chuyen-di"
                aria-label="Mở chuyên trang Khánh Vân và Những Chuyến Đi"
                className="lg:col-span-5 relative group block min-h-[240px] sm:min-h-[300px] overflow-hidden bg-[#04140D]"
              >
                <img
                  loading="lazy"
                  decoding="async"
                  src="/images/journeys/nhat-ban-2026/01-kv_268.jpg?v=2"
                  alt="Khánh Vân tại đỉnh núi Phú Sĩ trong chuyến M-Star Nhật Bản"
                  className="w-full h-full object-cover object-[50%_24%] group-hover:scale-[1.03] transition-transform duration-700"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061C12]/80 via-[#061C12]/15 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[10.5px] uppercase tracking-[0.14em] text-[#E8D3A6] font-semibold">
                    <Play className="w-3 h-3 fill-current" />
                    <span>Cứ đi rồi sẽ đến</span>
                  </span>
                  <span className="text-[10.5px] uppercase tracking-[0.14em] text-white/90 font-medium hidden sm:inline">
                    11 Chương • 141 ảnh
                  </span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8. ĐỒNG HÀNH & PHÁT TRIỂN ĐỘI NGŨ (WORK WITH ME + MENTORSHIP GALLERY + CONCIERGE FORM) */}
      <section id="dong-hanh" className="py-16 sm:py-24 lg:py-36">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="max-w-4xl mb-10 sm:mb-20 space-y-3.5 sm:space-y-4">
            <span className="text-[11px] uppercase tracking-[0.24em] text-[#008746] font-medium block">
              06 / HỢP TÁC &amp; ĐỒNG HÀNH
            </span>
            <h2 className="font-serif text-3xl sm:text-[46px] font-normal text-[#181F1C] leading-[1.15]">
              Ba cách cùng làm việc với Khánh Vân
            </h2>
            <p className="text-[15px] sm:text-base text-[#28322D] font-normal leading-[1.85] pt-1">
              Bạn có thể là chủ gia đình muốn chuyển giao tài sản cho yên tâm, chuyên viên tài chính muốn đi xa hơn trong nghề, hoặc đơn vị đang tìm diễn giả. Khánh Vân làm việc với cả ba.
            </p>
          </div>

          {/* 3 Architectural Enhanced Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-10 mb-14 sm:mb-20 lg:mb-28">
            {/* Pillar I: Private Wealth Advisory */}
            <div className="bg-[#FAF9F5] p-6 sm:p-9 border border-[#DCD8CE] rounded-[4px] flex flex-col justify-between hover:border-[#0A3622]/40 transition-all duration-300 hover:shadow-[0_12px_32px_-15px_rgba(10,54,34,0.1)] group">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[#EAE7DF]">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#008746] font-medium">
                    HƯỚNG I &bull; HOẠCH ĐỊNH GIA SẢN
                  </span>
                  <span className="font-serif text-lg text-[#858E89]">01</span>
                </div>

                <div>
                  <h3 className="font-sans font-semibold text-xl sm:text-[22px] text-[#181F1C] leading-[1.35] group-hover:text-[#0A3622] transition-colors tracking-tight">
                    Hoạch định dòng tiền và chuyển giao gia sản
                  </h3>
                  <span className="inline-block text-[11px] uppercase tracking-[0.16em] text-[#6A756F] mt-2 font-medium">
                    Phù hợp: Chủ doanh nghiệp &bull; Gia đình có tài sản lớn &bull; Lãnh đạo cấp cao
                  </span>
                </div>

                <p className="text-sm text-[#28322D] font-normal leading-[1.75]">
                  Thiết kế lộ trình tích lũy tài sản dài hạn đến 99 tuổi, có khung pháp lý rõ ràng để gia sản được trao lại êm giữa các thế hệ và không gây tranh chấp trong nhà.
                </p>

                <div className="space-y-2.5 pt-4 border-t border-[#EAE7DF] text-xs text-[#28322D] font-normal">
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Chủ động sắp xếp quyền thừa kế hợp pháp thông qua hợp đồng tích lũy dài hạn.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Tối ưu cấu trúc phí, giữ dòng tiền ổn định và tận dụng lãi kép.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Quỹ bảo vệ trụ cột gia đình và lộ trình học vấn quốc tế cho con.</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <a
                  href="#lien-he"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      topic: 'Cố vấn Hoạch định Tài chính & Gia sản Gia đình',
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 bg-[#0A3622] hover:bg-[#008746] text-[#FAF9F5] text-[11px] uppercase tracking-[0.2em] font-medium transition-colors rounded-[2px]"
                >
                  <span>Đặt lịch cố vấn riêng</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Pillar II: Executive Mentorship F1 */}
            <div className="bg-[#FAF9F5] p-6 sm:p-9 border border-[#0A3622]/30 rounded-[4px] flex flex-col justify-between shadow-[0_12px_32px_-15px_rgba(10,54,34,0.12)] relative group">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[#EAE7DF]">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#008746] font-medium">
                    HƯỚNG II &bull; ĐỒNG HÀNH QUẢN LÝ
                  </span>
                  <span className="font-serif text-lg text-[#008746] font-medium">02</span>
                </div>

                <div>
                  <h3 className="font-sans font-semibold text-xl sm:text-[22px] text-[#181F1C] leading-[1.35] group-hover:text-[#0A3622] transition-colors tracking-tight">
                    Đồng hành phát triển quản lý kế cận (F1)
                  </h3>
                  <span className="inline-block text-[11px] uppercase tracking-[0.16em] text-[#008746] mt-2 font-medium">
                    Phù hợp: Cựu Banker &bull; Quản lý tài chính &bull; Quản lý kinh doanh
                  </span>
                </div>

                <p className="text-sm text-[#28322D] font-normal leading-[1.75]">
                  Chương trình kèm cặp 1-1 trực tiếp với Khánh Vân: quy trình vận hành và cách xây một đội ngũ kinh doanh độc lập theo chuẩn Top 1 Châu Á.
                </p>

                <div className="space-y-2.5 pt-4 border-t border-[#EAE7DF] text-xs text-[#28322D] font-normal">
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Lộ trình 90 ngày chuyển từ bàn giấy ngân hàng sang thị trường một cách an toàn.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Cách tuyển dụng, đào tạo và giữ chân đội ngũ.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Xây dựng thương hiệu cá nhân uy tín, lấy chữ “Tín” làm nền.</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <a
                  href="#lien-he"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      topic: 'Đồng hành Phát triển Quản lý Kế cận (Mentorship F1)',
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 bg-[#008746] hover:bg-[#0A3622] text-[#FAF9F5] text-[11px] uppercase tracking-[0.2em] font-medium transition-colors rounded-[2px]"
                >
                  <span>Đăng ký đồng hành F1</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Pillar III: Corporate Sharing & Keynote */}
            <div className="bg-[#FAF9F5] p-6 sm:p-9 border border-[#DCD8CE] rounded-[4px] flex flex-col justify-between hover:border-[#0A3622]/40 transition-all duration-300 hover:shadow-[0_12px_32px_-15px_rgba(10,54,34,0.1)] group">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[#EAE7DF]">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#008746] font-medium">
                    HƯỚNG III &bull; CHIA SẺ &amp; ĐÀO TẠO
                  </span>
                  <span className="font-serif text-lg text-[#858E89]">03</span>
                </div>

                <div>
                  <h3 className="font-sans font-semibold text-xl sm:text-[22px] text-[#181F1C] leading-[1.35] group-hover:text-[#0A3622] transition-colors tracking-tight">
                    Diễn giả sự kiện và đào tạo doanh nghiệp
                  </h3>
                  <span className="inline-block text-[11px] uppercase tracking-[0.16em] text-[#6A756F] mt-2 font-medium">
                    Phù hợp: Doanh nghiệp &bull; Ngân hàng &bull; Diễn đàn phụ nữ lãnh đạo
                  </span>
                </div>

                <p className="text-sm text-[#28322D] font-normal leading-[1.75]">
                  Chia sẻ thực tế tại hội nghị, hội thảo lãnh đạo và các buổi đào tạo nội bộ về bán hàng, văn hóa dịch vụ và cách lãnh đạo đội nhóm.
                </p>

                <div className="space-y-2.5 pt-4 border-t border-[#EAE7DF] text-xs text-[#28322D] font-normal">
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Diễn giả chính tại các sự kiện tài chính, ngân hàng và tuyển dụng.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Workshop về vượt giới hạn và giữ kỷ luật bền bỉ.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[#008746] font-bold">&bull;</span>
                    <span>Góc nhìn về sự cân bằng của người phụ nữ giữa gia đình và sự nghiệp.</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <a
                  href="#lien-he"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      topic: 'Mời Đào tạo / Chia sẻ Sự kiện Doanh nghiệp',
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 bg-[#181F1C] hover:bg-[#0A3622] text-[#FAF9F5] text-[11px] uppercase tracking-[0.2em] font-medium transition-colors rounded-[2px]"
                >
                  <span>Liên hệ lịch đào tạo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* 6 Curated Mentorship, Culture & Leadership Photos in 2-col Mobile / 3-col Desktop Architectural Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6 md:gap-10 mb-14 sm:mb-20 lg:mb-28">
            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/PhongDaoTao_ChiVan_ChiaSeTruyenLua.jpg',
                  fig: 'ĐÀO TẠO',
                  title: 'Trực tiếp đứng lớp, truyền lửa cho đội ngũ',
                  subtitle: 'Chia sẻ kiến thức chuyên môn và kỹ năng quản trị tại văn phòng Manulife.',
                })
              }
              className="cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[5px] sm:rounded-[6px] ring-1 ring-inset ring-[#181F1C]/[0.06] shadow-[0_10px_30px_-15px_rgba(10,54,34,0.08)]">
                <img loading="lazy" decoding="async"
                  src="/images/PhongDaoTao_ChiVan_ChiaSeTruyenLua.jpg"
                  alt="Chị Khánh Vân đứng lớp đào tạo"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#E4E1D8] text-[9.5px] sm:text-[11px] leading-[1.35] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#858E89]">
                Trực tiếp đứng lớp đào tạo
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/SuKien_ChiVanCungDoiNgu_ChucMungThangCapSM.jpg',
                  fig: 'THĂNG CẤP',
                  title: 'Chúc mừng các quản lý mới thăng cấp',
                  subtitle: 'Chị Vân chúc mừng các cộng sự lên vị trí Quản lý (SM).',
                })
              }
              className="cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[5px] sm:rounded-[6px] ring-1 ring-inset ring-[#181F1C]/[0.06] shadow-[0_10px_30px_-15px_rgba(10,54,34,0.08)]">
                <img loading="lazy" decoding="async"
                  src="/images/SuKien_ChiVanCungDoiNgu_ChucMungThangCapSM.jpg"
                  alt="Chúc mừng các Quản lý SM thăng cấp"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#E4E1D8] text-[9.5px] sm:text-[11px] leading-[1.35] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#858E89]">
                Chúc mừng các Quản lý cấp cao thăng cấp
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/VanPhong_ChiVanCungNhomQuanLy_SofaBenCuaSoViewDep.jpg',
                  fig: 'ĐỒNG HÀNH F1',
                  title: 'Cùng các quản lý F1 trao đổi định hướng',
                  subtitle: 'Chị Khánh Vân cùng các quản lý nòng cốt trò chuyện bên cửa sổ nhìn ra thành phố.',
                })
              }
              className="cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[5px] sm:rounded-[6px] ring-1 ring-inset ring-[#181F1C]/[0.06] shadow-[0_10px_30px_-15px_rgba(10,54,34,0.08)]">
                <img loading="lazy" decoding="async"
                  src="/images/VanPhong_ChiVanCungNhomQuanLy_SofaBenCuaSoViewDep.jpg"
                  alt="Không gian cố vấn chiến lược F1 của chị Khánh Vân"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#E4E1D8] text-[9.5px] sm:text-[11px] leading-[1.35] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#858E89]">
                Trao đổi định hướng cùng các quản lý F1
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/VanPhong_NhomQuanLyTre_LamViecTrenIpad.jpg',
                  fig: 'CÔNG CỤ SỐ',
                  title: 'Hướng dẫn quy trình thực tế trên nền tảng số',
                  subtitle: 'Đào tạo và kèm cặp 1-1 các quản lý trẻ khai thác công cụ kỹ thuật số trong tư vấn gia sản.',
                })
              }
              className="cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[5px] sm:rounded-[6px] ring-1 ring-inset ring-[#181F1C]/[0.06] shadow-[0_10px_30px_-15px_rgba(10,54,34,0.08)]">
                <img loading="lazy" decoding="async"
                  src="/images/VanPhong_NhomQuanLyTre_LamViecTrenIpad.jpg"
                  alt="Chuyển giao quy trình thực chiến trên iPad"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#E4E1D8] text-[9.5px] sm:text-[11px] leading-[1.35] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#858E89]">
                Hướng dẫn quy trình trên nền tảng số
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/GanKet_DoiNguCoVu_ChucMungChiVan.jpg',
                  fig: 'GẮN KẾT',
                  title: 'Cả đội đón và chúc mừng chị Vân',
                  subtitle: 'Hơn 30 cộng sự nồng nhiệt chào đón và chúc mừng chị Vân.',
                })
              }
              className="cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[5px] sm:rounded-[6px] ring-1 ring-inset ring-[#181F1C]/[0.06] shadow-[0_10px_30px_-15px_rgba(10,54,34,0.08)]">
                <img loading="lazy" decoding="async"
                  src="/images/GanKet_DoiNguCoVu_ChucMungChiVan.jpg"
                  alt="Văn hóa gắn kết và sự đồng lòng của đội ngũ"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#E4E1D8] text-[9.5px] sm:text-[11px] leading-[1.35] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#858E89]">
                Đội ngũ chúc mừng chị Vân
              </figcaption>
            </figure>

            <figure
              onClick={() =>
                setLightbox({
                  src: '/images/SanKhau_ChiVan_NangCupManPowerQuyenLuc.jpg',
                  fig: 'VINH DANH',
                  title: 'Chị Vân nâng cúp ManPower',
                  subtitle: 'Chị Vân nâng cúp vàng ManPower trong bộ đầm dạ hội xanh lục bảo.',
                })
              }
              className="cursor-zoom-in group"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#EAE7DF] rounded-[5px] sm:rounded-[6px] ring-1 ring-inset ring-[#181F1C]/[0.06] shadow-[0_10px_30px_-15px_rgba(10,54,34,0.08)]">
                <img loading="lazy" decoding="async"
                  src="/images/SanKhau_ChiVan_NangCupManPowerQuyenLuc.jpg"
                  alt="Khoảnh khắc nâng cúp vinh danh"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-editorial"
                />
              </div>
              <figcaption className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#E4E1D8] text-[9.5px] sm:text-[11px] leading-[1.35] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#858E89]">
                Nâng cúp vinh danh
              </figcaption>
            </figure>
          </div>

          {/* Minimalist Concierge Contact Section (Underline Inputs, No Heavy Boxes) */}
          <div
            id="lien-he"
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-14 pt-12 sm:pt-16 border-t border-[#DCD8CE] items-start"
          >
            <div className="lg:col-span-5 space-y-6">
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#008746] block">
                LIÊN HỆ RIÊNG
              </span>
              <h3 className="font-sans font-semibold text-2xl sm:text-3xl text-[#181F1C] leading-[1.25] tracking-tight">
                Gửi lời nhắn đến Khánh Vân
              </h3>
              <p className="text-sm text-[#28322D] font-normal leading-[1.8]">
                Thông tin bạn chia sẻ về kế hoạch tài chính gia đình hoặc định hướng nghề nghiệp đều được bảo mật.
              </p>

              {/* Direct Executive Channels (Zalo & Facebook) */}
              <div className="pt-4 border-t border-[#DCD8CE] space-y-4">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#858E89] block">
                  KẾT NỐI TRỰC TIẾP
                </span>

                <div className="divide-y divide-[#E4E1D8] border-t border-b border-[#E4E1D8]">
                  <a
                    href={ZALO_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="py-4 flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#00A758] via-[#008746] to-[#0A3622] text-white flex items-center justify-center border-2 border-white shadow-[0_3px_12px_rgba(0,167,88,0.28)] group-hover:scale-105 transition-transform duration-300">
                        <span className="font-sans font-extrabold tracking-tight text-[11px] leading-none">
                          Zalo
                        </span>
                        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#22C55E] border-[1.5px] border-white rounded-full" />
                      </span>
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#858E89] block">
                          Zalo, điện thoại
                        </span>
                        <span className="font-serif text-xl text-[#181F1C] group-hover:text-[#008746] transition-colors">
                          {PHONE_DISPLAY}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#56605B] group-hover:text-[#0A3622] transition-colors">
                      <span>Nhắn Zalo</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </a>

                  <a
                    href={FACEBOOK_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="py-4 flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#0D5C38] via-[#0A3622] to-[#062316] text-white flex items-center justify-center border-2 border-white shadow-[0_3px_12px_rgba(10,54,34,0.28)] group-hover:scale-105 transition-transform duration-300">
                        <MessengerBrandSvg className="w-5 h-5" />
                        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#22C55E] border-[1.5px] border-white rounded-full" />
                      </span>
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#858E89] block">
                          Trang cá nhân
                        </span>
                        <span className="font-serif text-xl text-[#181F1C] group-hover:text-[#008746] transition-colors">
                          Facebook Khánh Vân
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#56605B] group-hover:text-[#0A3622] transition-colors">
                      <span>Mở trang</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 lg:col-start-7">
              {submitted ? (
                <div className="py-12 border-t border-b border-[#0A3622] space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#008746]">
                    <Check className="w-4 h-4" />
                    <span>Đã ghi nhận thông tin</span>
                  </div>
                  <h4 className="font-serif text-3xl text-[#181F1C]">
                    Cảm ơn {formData.fullName} đã gửi lời nhắn.
                  </h4>
                  <p className="text-sm text-[#28322D] font-normal leading-[1.85]">
                    Khánh Vân và trợ lý sẽ liên hệ trực tiếp qua số điện thoại{' '}
                    <span className="text-[#181F1C] font-normal">{formData.phone}</span> trong vòng 24 giờ làm việc.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="text-[11px] uppercase tracking-[0.2em] text-[#0A3622] border-b border-[#0A3622] pb-1 pt-2"
                  >
                    Gửi lời nhắn khác
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (isSubmittingLead) return;
                    setIsSubmittingLead(true);
                    setLeadSubmitError('');
                    try {
                      const res = await fetch('/api/lead', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          fullName: formData.fullName,
                          phone: formData.phone,
                          email: formData.email,
                          topic: formData.topic,
                          background: formData.background,
                          note: formData.note,
                          source: 'contact_form',
                        }),
                      });
                      if (!res.ok) {
                        throw new Error('Lead submit failed');
                      }
                      trackLeadConversion({
                        source: 'contact_form',
                        topic: formData.topic,
                        phone: formData.phone,
                        textContext: `${formData.fullName} ${formData.topic} ${formData.note}`,
                      });
                      setSubmitted(true);
                    } catch {
                      setLeadSubmitError(
                        'Kết nối mạng đang gián đoạn, bạn vui lòng bấm gửi lại hoặc nhắn trực tiếp qua Zalo 0931 579 771 giúp Vân nhé.'
                      );
                    } finally {
                      setIsSubmittingLead(false);
                    }
                  }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#858E89] mb-1">
                        Họ và Tên *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Nguyễn Minh Anh"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        className="editorial-input"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#858E89] mb-1">
                        Số điện thoại / Zalo *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="090x xxx xxx"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="editorial-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#858E89] mb-1">
                        Địa chỉ Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="email@domain.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="editorial-input"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#858E89] mb-1">
                        Lĩnh vực hiện tại
                      </label>
                      <select
                        value={formData.background}
                        onChange={(e) => setFormData({ ...formData, background: e.target.value })}
                        className="editorial-input"
                      >
                        <option value="Ngân hàng / Tài chính (Banker)">
                          Ngân hàng / Tài chính (Banker)
                        </option>
                        <option value="Quản lý Kinh doanh / Điều hành">
                          Quản lý Kinh doanh / Điều hành
                        </option>
                        <option value="Chủ Doanh nghiệp / Founder">
                          Chủ Doanh nghiệp / Founder
                        </option>
                        <option value="Khác">Lĩnh vực khác</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#858E89] mb-1">
                      Chủ đề bạn quan tâm
                    </label>
                    <select
                      value={formData.topic}
                      onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                      className="editorial-input"
                    >
                      <option value="Đồng hành Phát triển Quản lý Kế cận (Mentorship F1)">
                        Đồng hành Phát triển Quản lý Kế cận (Mentorship F1)
                      </option>
                      <option value="Cố vấn Hoạch định Tài chính & Gia sản Gia đình">
                        Cố vấn Hoạch định Tài chính &amp; Gia sản Gia đình
                      </option>
                      <option value="Mời Đào tạo / Chia sẻ Sự kiện Doanh nghiệp">
                        Mời đào tạo / chia sẻ tại sự kiện doanh nghiệp
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#858E89] mb-1">
                      Điều bạn muốn chia sẻ (không bắt buộc)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Bạn muốn trao đổi điều gì cùng Khánh Vân?"
                      value={formData.note}
                      onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                      className="editorial-input resize-none"
                    />
                  </div>

                  <div className="pt-2 space-y-3">
                    {leadSubmitError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-[3px] px-3.5 py-2.5">
                        {leadSubmitError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmittingLead}
                      className="px-10 py-4 bg-[#0A3622] hover:bg-[#008746] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.24em] transition-colors inline-flex items-center gap-3 min-h-[44px]"
                    >
                      <span>{isSubmittingLead ? 'Đang gửi thông tin...' : 'Gửi lời nhắn'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <p className="text-[11px] text-[#858E89] font-light leading-relaxed flex items-center gap-1.5 pt-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#008746] shrink-0" />
                      <span>Thông tin của bạn được bảo mật theo Nghị định 13/2023/NĐ-CP và chỉ dùng để liên hệ tư vấn.</span>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 9. MINIMALIST EDITORIAL FOOTER */}
      <footer className="border-t border-[#DCD8CE] bg-[#F2EFE9] py-16">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8 pb-12 border-b border-[#DCD8CE]">
            <div>
              <span className="font-serif text-2xl tracking-[0.14em] uppercase text-[#181F1C] block">
                Khánh Vân
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#56605B] mt-1 block">
                Territory Head tại Manulife Việt Nam
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-[11px] uppercase tracking-[0.18em] text-[#56605B]">
              <a
                href="/green-power"
                className="inline-flex items-center gap-2 text-[#0A3622] hover:text-[#008746] transition-colors font-semibold"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#008746]" />
                <span>Green Power Group</span>
              </a>
              <a
                href="/nhung-chuyen-di"
                className="inline-flex items-center gap-2 hover:text-[#0A3622] transition-colors font-medium"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#B8975A]" />
                <span>Những chuyến đi</span>
              </a>
              <a
                href={ZALO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#0A3622] transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-[#00A758]" />
                <span>Zalo: {PHONE_DISPLAY}</span>
              </a>
              <a
                href={FACEBOOK_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#0A3622] transition-colors"
              >
                <FacebookBrandIcon className="w-3.5 h-3.5 text-[#008746]" />
                <span>Facebook cá nhân</span>
              </a>
            </div>
          </div>

          {/* COMPLIANCE & REGULATORY DISCLAIMER */}
          <div className="py-8 border-b border-[#DCD8CE]/70 text-[11px] text-[#858E89] leading-[1.85] font-light space-y-2">
            <p>
              <strong className="text-[#56605B] font-medium uppercase tracking-[0.1em]">Tuyên bố miễn trừ trách nhiệm &amp; Tuân thủ:</strong>{' '}
              Website <span className="text-[#56605B]">khanhvanfinance.com</span> là trang thông tin và thương hiệu cá nhân của bà Nguyễn Thị Vân (Khánh Vân), Territory Head (Đại lý bảo hiểm độc lập thuộc Manulife Việt Nam). Các nội dung và góc nhìn chia sẻ trên website mang tính chất tham khảo chuyên môn và hoạch định tài chính cá nhân, không đại diện cho phát ngôn chính thức của Công ty TNHH Manulife (Việt Nam).
            </p>
            <p>
              Mọi quyền lợi, điều khoản và điều kiện sản phẩm bảo hiểm được áp dụng theo Quy tắc và Điều khoản hợp đồng do Manulife Việt Nam phát hành và được Bộ Tài chính phê chuẩn. Các nhãn hiệu, logo và tên thương mại liên quan thuộc quyền sở hữu trí tuệ hợp pháp của Công ty TNHH Manulife (Việt Nam) và các tổ chức liên quan.
            </p>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#858E89] font-light">
            <p>© 2026 Khánh Vân. All Rights Reserved. khanhvanfinance.com</p>
            <a
              href="https://eod.khanhvanfinance.com"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] uppercase tracking-[0.16em] hover:text-[#0A3622] transition-colors"
            >
              [Cổng Báo Cáo Nội Bộ EOD]
            </a>
          </div>
        </div>
      </footer>
      </div>

      {/* AI ADVISOR HYBRID CHATBOT WIDGET */}
      <AiAdvisorWidget
        onOpenVideo={(video) => openVideo(video)}
        hidden={Boolean(activeArticle || activeVideo || lightbox)}
        minimizedOnScroll={hiddenOnScroll || contactInView}
      />

      {/* FLOATING QUICK CONTACT BUTTONS — MOVED TO THE LEFT SIDE FOR A CLEAN & SPACIOUS LAYOUT */}
      <aside
        aria-label="Kênh kết nối trực tiếp Khánh Vân"
        className={`fixed bottom-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-3.5 sm:left-6 z-40 flex flex-col gap-2.5 sm:gap-4 items-start select-none transition-all duration-300 ease-out ${
          activeArticle || activeVideo || lightbox || hiddenOnScroll || contactInView
            ? 'opacity-0 pointer-events-none translate-y-4'
            : 'opacity-100 pointer-events-auto translate-y-0'
        }`}
      >
        {/* 1. NÚT ZALO CHÍNH THỨC (MANULIFE EMERALD) */}
        <div className="group relative flex items-center justify-start">
          <a
            href={ZALO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat trực tiếp qua Zalo với Khánh Vân: ${PHONE_DISPLAY}`}
            className="relative w-10 h-10 sm:w-[50px] sm:h-[50px] rounded-full flex items-center justify-center bg-gradient-to-br from-[#00A758] via-[#008746] to-[#0A3622] text-white shadow-[0_6px_20px_rgba(0,167,88,0.34)] hover:shadow-[0_10px_28px_rgba(0,167,88,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all duration-300 border-2 border-white"
          >
            {/* Gentle breathing halo ring (controlled scale, never overlaps) */}
            <span className="manulife-halo absolute -inset-1 rounded-full bg-[#00A758]/35 pointer-events-none" />

            <span className="relative z-10 font-sans font-extrabold tracking-tight text-[11px] sm:text-[13.5px] text-white leading-none select-none">
              Zalo
            </span>
            <span className="absolute bottom-0 right-0 z-20 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-[#22C55E] border-2 border-white rounded-full shadow-sm" />
          </a>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-2 ml-3.5 rounded-full bg-[#0A3622]/95 backdrop-blur-md text-[#FAF9F5] text-xs shadow-[0_8px_24px_rgba(10,54,34,0.24)] border border-[#00A758]/35 whitespace-nowrap opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
            <span className="font-light text-white/85">Chat Zalo trực tiếp:</span>
            <strong className="font-medium tracking-wide text-white">{PHONE_DISPLAY}</strong>
          </div>
        </div>

        {/* 2. NÚT FACEBOOK / MESSENGER CHÍNH THỨC (MANULIFE DEEP FOREST EMERALD) */}
        <div className="group relative flex items-center justify-start">
          <a
            href={FACEBOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Kết nối Facebook Khánh Vân"
            className="relative w-10 h-10 sm:w-[50px] sm:h-[50px] rounded-full flex items-center justify-center bg-gradient-to-br from-[#0D5C38] via-[#0A3622] to-[#062316] text-white shadow-[0_6px_20px_rgba(10,54,34,0.34)] hover:shadow-[0_10px_28px_rgba(0,135,70,0.48)] hover:-translate-y-0.5 active:scale-95 transition-all duration-300 border-2 border-white"
          >
            {/* Gentle breathing halo ring (staggered) */}
            <span className="manulife-halo-delayed absolute -inset-1 rounded-full bg-[#008746]/30 pointer-events-none" />

            <MessengerBrandSvg className="w-5 h-5 sm:w-[25px] sm:h-[25px] text-white relative z-10" />
            <span className="absolute bottom-0 right-0 z-20 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-[#22C55E] border-2 border-white rounded-full shadow-sm" />
          </a>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-2 ml-3.5 rounded-full bg-[#0A3622]/95 backdrop-blur-md text-[#FAF9F5] text-xs shadow-[0_8px_24px_rgba(10,54,34,0.24)] border border-[#00A758]/35 whitespace-nowrap opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
            <span className="font-light text-white/85">Facebook chính thức:</span>
            <strong className="font-medium tracking-wide text-white">Khánh Vân</strong>
          </div>
        </div>
      </aside>

      {/* EDITORIAL ARTICLE READER MODAL — NATIVE MOBILE APP FULLSCREEN SHEET & DESKTOP LUXURY MODAL */}
      <AnimatePresence>
        {activeArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => closeArticle()}
            className="fixed inset-0 z-50 bg-[#181F1C]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 lg:p-8"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-[100dvh] sm:h-auto sm:max-h-[88vh] sm:max-w-3xl bg-[#FAF9F5] sm:border sm:border-[#DCD8CE] flex flex-col overflow-hidden sm:rounded-[6px] shadow-2xl relative"
            >
              {/* STICKY TOP APP HEADER BAR */}
              <div className="sticky top-0 z-30 bg-[#FAF9F5]/95 backdrop-blur-md border-b border-[#E4E1D8] px-4 sm:px-8 py-2.5 sm:py-3.5 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => closeArticle()}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#56605B] hover:text-[#181F1C] min-h-[44px] min-w-[44px] -ml-2 px-2.5 transition-colors active:text-[#0A3622]"
                  aria-label="Quay lại danh mục bài viết"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="font-medium text-[11px] sm:text-xs">Quay lại</span>
                </button>

                <div className="flex items-center gap-2 max-w-[170px] xs:max-w-[220px] sm:max-w-sm truncate text-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#008746] shrink-0" />
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#0A3622] font-medium truncate">
                    {activeArticle.category}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shareArticle(activeArticle)}
                    className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-[#008746] hover:text-[#0A3622] min-h-[44px] min-w-[44px] justify-center px-2 transition-colors font-medium active:scale-95"
                    aria-label="Chia sẻ bài viết"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="hidden sm:inline text-[11px]">Chia sẻ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => closeArticle()}
                    className="hidden sm:flex items-center justify-center min-h-[44px] min-w-[44px] text-[#56605B] hover:text-[#181F1C] transition-colors -mr-2"
                    aria-label="Đóng"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* SCROLLABLE ARTICLE BODY (OVERSCROLL-CONTAIN NATIVE TOUCH) */}
              <div className="flex-1 overflow-y-auto px-5 sm:px-12 py-6 sm:py-10 space-y-6 overscroll-contain">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#008746]">
                  <span>{activeArticle.category}</span>
                  <span>&bull;</span>
                  <span>{activeArticle.date}</span>
                  <span>&bull;</span>
                  <span className="text-[#858E89]">{activeArticle.readTime}</span>
                </div>

                <h3 className="font-serif text-2xl sm:text-[34px] lg:text-4xl font-normal text-[#181F1C] leading-[1.25] tracking-tight">
                  {activeArticle.title}
                </h3>

                {activeArticle.image && (
                  <figure className="my-6">
                    <div className="overflow-hidden aspect-[16/10] bg-[#EAE7DF] rounded-[4px] ring-1 ring-inset ring-[#181F1C]/[0.08] shadow-sm">
                      <img decoding="async"
                        src={activeArticle.image}
                        alt={activeArticle.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {activeArticle.imageCaption && (
                      <figcaption className="mt-2.5 text-[11px] uppercase tracking-[0.12em] text-[#858E89] text-left sm:text-right font-light italic">
                        {activeArticle.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                <div className="h-[1px] w-16 bg-[#0A3622]/30" />

                {renderArticleContent(activeArticle.content)}

                <div className="mt-10 pt-6 pb-6 px-5 sm:px-6 bg-[#0A3622]/[0.04] border border-[#0A3622]/15 rounded-[4px] space-y-4">
                  <span className="text-[11px] uppercase tracking-[0.22em] text-[#008746] font-medium block">
                    ĐIỀU CẦN NHỚ
                  </span>
                  <ul className="space-y-3 text-sm sm:text-[15px] text-[#181F1C] font-normal leading-[1.75]">
                    {activeArticle.keyTakeaways.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#008746] mt-2 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* RELATED VIDEOS FROM KHÁNH VÂN */}
                <div className="mt-8 pt-6 border-t border-[#E4E1D8] space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-[#008746] font-medium">
                      VIDEO CỦA KHÁNH VÂN CÙNG CHỦ ĐỀ
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        closeArticle();
                        setTimeout(() => {
                          document.getElementById('thu-vien-video')?.scrollIntoView({ behavior: 'smooth' });
                        }, 100);
                      }}
                      className="text-[11px] uppercase tracking-[0.15em] text-[#56605B] hover:text-[#0A3622] underline underline-offset-4"
                    >
                      Mở thư viện 109 Video
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {VIDEO_LIBRARY.filter((v) =>
                      activeArticle.category === 'Phát triển Sự nghiệp' ||
                      activeArticle.category === 'Kỷ luật Bản thân'
                        ? v.folderId === 'chuyen-nghe-lanh-dao'
                        : activeArticle.category === 'Bố Mẹ Đi Làm'
                        ? v.folderId === 'dong-tien-huu-tri'
                        : v.folderId === 'minh-bach-bao-hiem'
                    )
                      .slice(0, 2)
                      .map((vid) => (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => openVideo(vid)}
                          className="text-left p-4 rounded-[4px] border border-[#DCD8CE] hover:border-[#0A3622] bg-[#FAF9F5] transition-all group flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#008746]">
                            <span>{vid.folderShort}</span>
                            <span className="text-[#858E89]">{vid.views} lượt xem</span>
                          </div>
                          <p className="font-sans font-semibold text-sm text-[#181F1C] group-hover:text-[#0A3622] leading-[1.4] line-clamp-2">
                            {vid.title}
                          </p>
                          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] text-[#0A3622] group-hover:text-[#008746] font-medium pt-1">
                            <Play className="w-3 h-3 fill-current" />
                            <span>Xem Video</span>
                          </span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-[#DCD8CE] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F2EFE9]/60 p-5 sm:p-6 rounded-[4px] mb-8">
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#008746] block mb-1">
                      CỐ VẤN RIÊNG CÙNG KHÁNH VÂN
                    </span>
                    <p className="text-xs sm:text-sm text-[#28322D] font-normal leading-relaxed">
                      Bạn quan tâm đến cơ chế chuyển giao gia sản hoặc tối ưu dòng tiền dài hạn?
                    </p>
                  </div>
                  <a
                    href="#dong-hanh"
                    onClick={() => closeArticle()}
                    className="inline-flex items-center justify-center px-5 py-3.5 sm:py-2.5 bg-[#0A3622] text-[#FAF9F5] text-xs uppercase tracking-[0.16em] hover:bg-[#008746] active:scale-[0.98] transition-all rounded-[2px] shrink-0 text-center font-medium min-h-[44px]"
                  >
                    Đặt lịch tư vấn 1-1
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GALLERY LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-50 bg-[#181F1C]/95 backdrop-blur-sm flex items-center justify-center p-2 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.97, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full bg-[#FAF9F5] p-3 sm:p-6 rounded-[4px] overflow-hidden"
            >
              <div className="relative bg-[#181F1C] flex items-center justify-center max-h-[70vh] sm:max-h-[75vh] rounded-[2px] overflow-hidden">
                <img decoding="async"
                  src={lightbox.src}
                  alt={lightbox.title}
                  className="max-h-[70vh] sm:max-h-[75vh] w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="absolute top-3 right-3 sm:top-4 sm:right-4 w-10 h-10 rounded-full bg-black/60 sm:bg-[#FAF9F5] text-white sm:text-[#181F1C] flex items-center justify-center backdrop-blur-sm z-20 min-h-[44px] min-w-[44px]"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="pt-3 sm:pt-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-2">
                <div>
                  <h4 className="font-serif text-xl sm:text-2xl font-normal text-[#181F1C]">
                    {lightbox.title}
                  </h4>
                </div>
                <p className="text-xs sm:text-[13px] text-[#28322D] font-normal max-w-sm sm:text-right">
                  {lightbox.subtitle}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
