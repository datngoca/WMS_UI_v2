export type ScannerProductUnitDTO = {
  unitId: number;
  unitName?: string;
  unitCode?: string;
  exchangeValue: number;
  price: number;
  sku?: string;
  barcode?: string;
  imageUrl?: string;
  isBaseUnit: boolean;
};

export type ScannerRelatedVariantDTO = {
  sku: string;
  barcode?: string;
  name: string;
  variantGroup: string;
  variantLabel: string;
  price: number;
  imageUrl?: string | null;
  exchangeValue: number;
  unitId?: number;
  unitName?: string;
  unitCode?: string;
  categories?: number[];
};

export type ScannerProductDTO = {
  name: string;
  sku: string;
  variantGroup?: string | null;
  variantLabel?: string | null;
  description?: string;
  imageUrl?: string;
  categories?: number[];
  productUnits?: ScannerProductUnitDTO[];
  relatedVariants?: ScannerRelatedVariantDTO[];
  specs?: { label: string; value: string }[];
};

export type ScannerLookupResponse = {
  status: "SUCCESS" | "NOT_FOUND" | "ERROR";
  message?: string;
  extractedSku?: string;
  product: ScannerProductDTO | null;
};

export const getScannerApiBaseUrl = () => {
  if (typeof window !== "undefined") {
    return "/scanner-api";
  }
  return "http://localhost:8000";
};

export const lookupProductFromScanner = async (
  rawCode: string,
  store = "nsg",
): Promise<ScannerLookupResponse> => {
  const baseUrl = getScannerApiBaseUrl();
  const encoded = encodeURIComponent(rawCode.trim());
  const url = `${baseUrl}/api/products/lookup/${encoded}?store=${encodeURIComponent(store)}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Không thể kết nối dịch vụ quét mã (HTTP ${response.status}). Hãy đảm bảo WMS_SCANNER_QR đang chạy.`,
    );
  }

  return (await response.json()) as ScannerLookupResponse;
};
