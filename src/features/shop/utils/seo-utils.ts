import type { Product } from "@/types/api";

export const SHOP_BRAND_NAME = "DATNGOC Mart";
export const SHOP_BRAND_TAGLINE = "Siêu thị thực phẩm & hàng tiêu dùng";

export const getSiteOrigin = () => {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "https://wms-direct.local";
};

export const slugifyVietnamese = (input: string): string => {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
};

export const buildProductSlug = (product: Pick<Product, "id" | "name">): string => {
  const base = slugifyVietnamese(product.name || "san-pham");
  return `${base || "san-pham"}-p${product.id}`;
};

export const extractProductIdFromSlug = (slug?: string): number | null => {
  if (!slug) return null;
  const match = slug.match(/-p(\d+)$/i);
  if (match?.[1]) {
    const id = Number(match[1]);
    return Number.isFinite(id) && id > 0 ? id : null;
  }
  if (/^\d+$/.test(slug)) {
    const id = Number(slug);
    return Number.isFinite(id) && id > 0 ? id : null;
  }
  return null;
};

export const getProductBaseUnit = (product: Product) =>
  product.productUnits?.find((u) => u.isBaseUnit) ?? product.productUnits?.[0];

export const SHOP_FAQ_ITEMS = [
  {
    question: "Số lượng hàng còn trên website có chính xác không?",
    answer:
      "Có. Số lượng hàng còn được cập nhật liên tục theo tồn kho thực tế tại siêu thị, giúp bạn yên tâm đặt mua đúng sản phẩm đang có sẵn.",
  },
  {
    question: "Tôi có thể chọn mua lẻ (gói, hộp) hay mua nguyên lốc, nguyên thùng không?",
    answer:
      "Có. Với các sản phẩm có nhiều quy cách đóng gói, bạn có thể chọn mua lẻ từng gói/hộp hoặc mua nguyên lốc/thùng với giá tiết kiệm hơn ngay trên thẻ sản phẩm hoặc trang chi tiết.",
  },
  {
    question: "Làm thế nào để xem lại lịch sử đơn hàng đã đặt?",
    answer:
      "Bạn chỉ cần đăng nhập tài khoản thành viên và mở mục 'Đơn hàng của tôi' để xem lại toàn bộ đơn đã đặt và đặt lại nhanh trong 1 chạm.",
  },
  {
    question: "Chính sách đổi trả khi sản phẩm bị lỗi hoặc sai quy cách?",
    answer:
      "Nếu sản phẩm gặp lỗi hoặc sai quy cách, DATNGOC Mart hỗ trợ đổi mới hoặc hoàn tiền nhanh trong vòng 7 ngày theo mã đơn hàng.",
  },
] as const;

export const buildOrganizationSchema = () => {
  const origin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    name: SHOP_BRAND_NAME,
    url: `${origin}/shop`,
    description:
      "Siêu thị online cung cấp thực phẩm, bánh kẹo, đồ uống, gia vị và hàng tiêu dùng thiết yếu giá tốt mỗi ngày.",
  };
};

export const buildWebSiteSchema = () => {
  const origin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SHOP_BRAND_NAME,
    url: `${origin}/shop`,
    inLanguage: "vi-VN",
  };
};

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export const buildBreadcrumbSchema = (items: BreadcrumbItem[]) => {
  const origin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${origin}${item.path}`,
    })),
  };
};

export const buildCollectionSchema = ({
  name,
  description,
  canonicalUrl,
  products,
}: {
  name: string;
  description: string;
  canonicalUrl: string;
  products: Product[];
}) => {
  const origin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: canonicalUrl,
    inLanguage: "vi-VN",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 24).map((product, index) => {
        const baseUnit = getProductBaseUnit(product);
        return {
          "@type": "ListItem",
          position: index + 1,
          url: `${origin}/shop/san-pham/${buildProductSlug(product)}`,
          name: product.name,
          item: {
            "@type": "Product",
            name: product.name,
            sku: product.sku,
            ...(product.imageUrl ? { image: product.imageUrl } : {}),
            ...(baseUnit
              ? {
                  offers: {
                    "@type": "Offer",
                    priceCurrency: "VND",
                    price: baseUnit.price,
                  },
                }
              : {}),
          },
        };
      }),
    },
  };
};

export const buildProductSchema = ({
  product,
  canonicalUrl,
  stockQty,
}: {
  product: Product;
  canonicalUrl: string;
  stockQty: number;
}) => {
  const baseUnit = getProductBaseUnit(product);
  const units = product.productUnits ?? [];
  const prices = units.map((u) => u.price).filter((p) => Number.isFinite(p) && p >= 0);
  const lowPrice = prices.length ? Math.min(...prices) : (baseUnit?.price ?? 0);
  const highPrice = prices.length ? Math.max(...prices) : lowPrice;
  const barcode = baseUnit?.barcode?.trim();
  const availability =
    stockQty > 0
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";

  const offers =
    prices.length > 1 && lowPrice !== highPrice
      ? {
          "@type": "AggregateOffer",
          url: canonicalUrl,
          priceCurrency: "VND",
          lowPrice,
          highPrice,
          offerCount: units.length,
          availability,
          seller: {
            "@type": "Organization",
            name: SHOP_BRAND_NAME,
          },
        }
      : {
          "@type": "Offer",
          url: canonicalUrl,
          priceCurrency: "VND",
          price: lowPrice,
          availability,
          itemCondition: "https://schema.org/NewCondition",
          seller: {
            "@type": "Organization",
            name: SHOP_BRAND_NAME,
          },
        };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    ...(barcode && /^\d{8,14}$/.test(barcode) ? { gtin: barcode } : {}),
    description:
      product.description?.trim() ||
      `Mua ${product.name} (${product.sku}) chính hãng giá tốt tại siêu thị ${SHOP_BRAND_NAME}.`,
    ...(product.imageUrl ? { image: [product.imageUrl] } : {}),
    ...(product.categories?.[0]?.name
      ? { category: product.categories[0].name }
      : {}),
    brand: {
      "@type": "Brand",
      name: SHOP_BRAND_NAME,
    },
    offers,
  };
};

export const buildFaqSchema = (
  items: ReadonlyArray<{ question: string; answer: string }> = SHOP_FAQ_ITEMS,
) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
});
