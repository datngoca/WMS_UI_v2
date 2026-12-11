import { Helmet, HelmetData } from "react-helmet-async";

type JsonLdSchema = Record<string, unknown>;

type HeadProps = {
  title?: string;
  description?: string;
  canonical?: string;
  robots?: string;
  ogType?: "website" | "product" | "article";
  ogImage?: string;
  siteName?: string;
  keywords?: string;
  jsonLd?: JsonLdSchema | JsonLdSchema[];
};

const helmetData = new HelmetData({});

export const Head = ({
  title = "",
  description = "",
  canonical,
  robots,
  ogType = "website",
  ogImage,
  siteName = "DATNGOC Mart",
  keywords,
  jsonLd,
}: HeadProps = {}) => {
  const fullTitle = title ? `${title} | ${siteName}` : siteName;
  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet
      helmetData={helmetData}
      title={title ? fullTitle : undefined}
      defaultTitle={siteName}
    >
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
      {robots && <meta name="robots" content={robots} />}
      {canonical && <link rel="canonical" href={canonical} />}

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:locale" content="vi_VN" />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      {canonical && <meta property="og:url" content={canonical} />}
      {ogImage && <meta property="og:image" content={ogImage} />}

      {/* Twitter Card */}
      <meta
        name="twitter:card"
        content={ogImage ? "summary_large_image" : "summary"}
      />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      {ogImage && <meta name="twitter:image" content={ogImage} />}

      {/* Structured Data (JSON-LD) */}
      {schemas.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};
