import rawArticles from './web_articles.json';

export type ArticleCategory =
  | 'Tài chính & Gia sản'
  | 'Phát triển Sự nghiệp'
  | 'Bố Mẹ Đi Làm'
  | 'Kỷ luật Bản thân';

export interface Article {
  id: string;
  index: string;
  category: ArticleCategory;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  content: string | string[];
  keyTakeaways: string[];
  image?: string;
  imageCaption?: string;
  featured?: boolean;
}

const VALID_CATEGORIES = new Set<ArticleCategory>([
  'Tài chính & Gia sản',
  'Phát triển Sự nghiệp',
  'Bố Mẹ Đi Làm',
  'Kỷ luật Bản thân',
]);

function normalizeCategory(raw: string): ArticleCategory {
  if (VALID_CATEGORIES.has(raw as ArticleCategory)) {
    return raw as ArticleCategory;
  }
  if (/sự nghiệp|quản trị|quản lý|đội ngũ/i.test(raw)) return 'Phát triển Sự nghiệp';
  if (/gia đình|giáo dục|con|bố mẹ/i.test(raw)) return 'Bố Mẹ Đi Làm';
  if (/kỷ luật|lối sống|sức khỏe/i.test(raw)) return 'Kỷ luật Bản thân';
  return 'Tài chính & Gia sản';
}

let featuredCount = 0;

export const ARTICLES: Article[] = (rawArticles as Array<Record<string, unknown>>).map(
  (item, idx) => {
    const image = typeof item.image === 'string' && item.image ? item.image : undefined;
    const isFeatured = Boolean(image) && featuredCount < 3;
    if (isFeatured) featuredCount += 1;

    return {
      id: String(item.id || `bai-viet-${idx + 1}`),
      index: String(idx + 1).padStart(2, '0'),
      category: normalizeCategory(String(item.category || '')),
      date: String(item.date || ''),
      readTime: String(item.readTime || '5 phút đọc'),
      title: String(item.title || ''),
      excerpt: String(item.excerpt || ''),
      content: Array.isArray(item.content)
        ? (item.content as string[])
        : String(item.content || ''),
      keyTakeaways: Array.isArray(item.keyTakeaways)
        ? (item.keyTakeaways as string[])
        : [],
      image,
      imageCaption:
        typeof item.imageCaption === 'string' && item.imageCaption
          ? item.imageCaption
          : undefined,
      featured: isFeatured,
    };
  }
);
