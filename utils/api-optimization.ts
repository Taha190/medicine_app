import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { BASE_URL_DVAGO_API } from '@/services/config';

// Create optimized axios instance
const apiClient = axios.create({
  baseURL: BASE_URL_DVAGO_API,
  timeout: 10000, // 10 seconds timeout
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor for adding cache headers
apiClient.interceptors.request.use((config) => {
  // Add cache control headers for GET requests
  if (config.method === 'get') {
    config.headers = {
      ...config.headers,
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    };
  }
  return config;
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// Cache for storing API responses
const cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

// Cache utility functions
export const getCachedData = (key: string): any | null => {
  const cached = cache.get(key);
  if (!cached) return null;
  
  const now = Date.now();
  if (now - cached.timestamp > cached.ttl) {
    cache.delete(key);
    return null;
  }
  
  return cached.data;
};

export const setCachedData = (key: string, data: any, ttl: number = 30 * 60 * 1000): void => {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl,
  });
};

// Optimized API functions
export const fetchProductDetail = async (
  slug: string, 
  branchCode: string = '32',
  useCache: boolean = true
): Promise<any> => {
  const cacheKey = `product-detail-${slug}-${branchCode}`;
  
  if (useCache) {
    const cached = getCachedData(cacheKey);
    if (cached) return cached;
  }
  
  try {
    const response = await apiClient.get(
      `/AppAPIV3/GetProductDetailBySlugV2&ProductSlug=${slug}&BranchCode=${branchCode}`
    );
    
    if (useCache && response.data) {
      setCachedData(cacheKey, response.data, 30 * 60 * 1000); // 30 minutes cache
    }
    
    return response.data;
  } catch (error) {
    throw new Error(`Failed to fetch product detail: ${error}`);
  }
};

export const fetchProductDescription = async (
  slug: string,
  useCache: boolean = true
): Promise<any> => {
  const cacheKey = `product-description-${slug}`;
  
  if (useCache) {
    const cached = getCachedData(cacheKey);
    if (cached) return cached;
  }
  
  try {
    const response = await apiClient.get(
      `/AppAPIV3/GetProductDescriptionBySlugV1&ProductSlug=${slug}`
    );
    
    if (useCache && response.data) {
      setCachedData(cacheKey, response.data, 60 * 60 * 1000); // 1 hour cache
    }
    
    return response.data;
  } catch (error) {
    throw new Error(`Failed to fetch product description: ${error}`);
  }
};

export const fetchProductSuggestions = async (
  usedFor: string,
  upc: string,
  branchCode: string = '32',
  limit: string = '12',
  useCache: boolean = true
): Promise<any> => {
  const cacheKey = `product-suggestions-${usedFor}-${upc}-${branchCode}-${limit}`;
  
  if (useCache) {
    const cached = getCachedData(cacheKey);
    if (cached) return cached;
  }
  
  try {
    const response = await apiClient.get(
      `/AppAPIV3/GetSuggestiveProductsV2&Usedfor=${usedFor}&UPC=${upc}&BranchCode=${branchCode}&Limit=,${limit}`
    );
    
    if (useCache && response.data) {
      setCachedData(cacheKey, response.data, 20 * 60 * 1000); // 20 minutes cache
    }
    
    return response.data;
  } catch (error) {
    console.error('Failed to fetch product suggestions:', error);
    return { Data: [] }; // Return empty array on error
  }
};

export const fetchFrequentlyBought = async (
  productId: string,
  branchCode: string = '32',
  useCache: boolean = true
): Promise<any> => {
  const cacheKey = `frequently-bought-${productId}-${branchCode}`;
  
  if (useCache) {
    const cached = getCachedData(cacheKey);
    if (cached) return cached;
  }
  
  try {
    const response = await apiClient.get(
      `/AppAPIV3/GetFrequentlyBoughtTogether&ProductID=${productId}&BranchCode=${branchCode}`
    );
    
    if (useCache && response.data) {
      setCachedData(cacheKey, response.data, 15 * 60 * 1000); // 15 minutes cache
    }
    
    return response.data;
  } catch (error) {
    console.error('Failed to fetch frequently bought products:', error);
    return { Data: [] }; // Return empty array on error
  }
};

export const fetchProductInventory = async (
  productId: string,
  branchCode: string = '32',
  useCache: boolean = false // Inventory should be fresh
): Promise<any> => {
  const cacheKey = `product-inventory-${productId}-${branchCode}`;
  
  if (useCache) {
    const cached = getCachedData(cacheKey);
    if (cached) return cached;
  }
  
  try {
    const response = await apiClient.get(
      `/AppAPIV3/GetProductInventory&ProductID=${productId}&BranchCode=${branchCode}`
    );
    
    if (useCache && response.data) {
      setCachedData(cacheKey, response.data, 2 * 60 * 1000); // 2 minutes cache for inventory
    }
    
    return response.data;
  } catch (error) {
    console.error('Failed to fetch product inventory:', error);
    return null;
  }
};

export const fetchProductReviews = async (
  productId: string,
  useCache: boolean = true
): Promise<any> => {
  const cacheKey = `product-reviews-${productId}`;
  
  if (useCache) {
    const cached = getCachedData(cacheKey);
    if (cached) return cached;
  }
  
  try {
    const response = await apiClient.get(
      `/AppAPIV3/GetProductReviews&ProductID=${productId}`
    );
    
    if (useCache && response.data) {
      setCachedData(cacheKey, response.data, 10 * 60 * 1000); // 10 minutes cache
    }
    
    return response.data;
  } catch (error) {
    console.error('Failed to fetch product reviews:', error);
    return null;
  }
};

// Batch API calls for better performance
export const fetchAllProductData = async (
  slug: string,
  branchCode: string = '32'
): Promise<{
  productDetail: any;
  productDescription: any;
  suggestions: any;
  frequentlyBought: any;
  inventory: any;
  reviews: any;
}> => {
  try {
    // First, fetch core product data
    const [productDetail, productDescription] = await Promise.all([
      fetchProductDetail(slug, branchCode),
      fetchProductDescription(slug),
    ]);

    if (!productDetail?.Data?.[0]) {
      throw new Error('Product not found');
    }

    const productData = productDetail.Data[0];

    // Then fetch related data in parallel
    const [suggestions, frequentlyBought, inventory, reviews] = await Promise.allSettled([
      fetchProductSuggestions(productData.Usedfor, productData.UPC, branchCode),
      fetchFrequentlyBought(productData.ProductID, branchCode),
      fetchProductInventory(productData.ProductID, branchCode),
      fetchProductReviews(productData.ProductID),
    ]);

    return {
      productDetail,
      productDescription,
      suggestions: suggestions.status === 'fulfilled' ? suggestions.value : { Data: [] },
      frequentlyBought: frequentlyBought.status === 'fulfilled' ? frequentlyBought.value : { Data: [] },
      inventory: inventory.status === 'fulfilled' ? inventory.value : null,
      reviews: reviews.status === 'fulfilled' ? reviews.value : null,
    };
  } catch (error) {
    throw new Error(`Failed to fetch product data: ${error}`);
  }
};

// Clear cache utility
export const clearCache = (): void => {
  cache.clear();
};

// Get cache stats
export const getCacheStats = (): { size: number; keys: string[] } => {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
  };
};