import wrapper from '@/redux/store';
import type { GetStaticPaths, GetStaticProps, NextPage } from 'next';
import * as fbq from '@/utils/fpixel';
import { useEffect, useState } from 'react';
import { GetProductInventory } from '@/services/product/services';
import { useRouter } from 'next/router';
import { useAppSelector } from '@/hooks/use-app-selector';
import dynamic from 'next/dynamic';
import { QueryClient, dehydrate } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/dataFetching/apiResponseQueryKey';
import { headerCategoryMenu } from '@/dataFetching/apiResponseFetching';
import { fetchAllProductData } from '@/utils/api-optimization';
import mixpanel from 'mixpanel-browser';
import * as gtag from '@/utils/googleEvents';
import Head from 'next/head';

// Dynamic imports for better code splitting
const ProductDetail = dynamic(() => import('@/components/Product/Product-Details/productDetail'), { 
  ssr: true,
  loading: () => <div>Loading...</div>
});
const AddressInput = dynamic(() => import('@/components/Address/Address-bar-container'), { ssr: false });

interface IProps {
  productDetailJson: any;
  productDescriptionJson: any;
  getProductBannersSuggestion: any;
  getFrequentlyBoughtProducts: any;
  productInventoryResponse: any;
  productReviewsData: any;
  dehydratedState: any;
}

interface ProductDetail {
  Data: Array<{
    ID: string;
    ProductID: string;
    Slug: string;
    Title: string;
    Price: string;
    SalePrice: string;
    SalePercent: string;
    Description: string;
    Variations: string;
    Highlights: string;
    ProductImage: string;
    Category: string;
    ChildCategory: string;
    CategorySlug: string;
    unitpercase1: string;
    Description1: string;
    HowItWorks: string;
    CategoryID: string;
    Brand: string;
    BrandSlug: string;
    BrandID: string;
    AvailableQty: string;
    MaxOrder: string;
    DiscountPrice: string;
    DiscountAmount: string;
    PrescriptionRequired: string;
    UPC: string;
    NoofStrips: string;
    MaxStripOrder: string;
    SaleStripPrice: string;
    StripAvailableQty: string;
    DiscountStripPrice: string;
    DiscountStripAmount: string;
    MetaTitle: string;
    MetaDescription: string;
    TotalTablets: string;
    TotalStripTablets: string;
    ParentCategory: string;
    ParentCategorySlug: string;
    Usedfor: string;
    Generics: string;
    Variation: Array<any>;
  }>;
}

const Product: NextPage<IProps> = ({ 
  productDetailJson, 
  productDescriptionJson, 
  getProductBannersSuggestion,
  getFrequentlyBoughtProducts,
  productInventoryResponse,
  productReviewsData
}) => {
  const [productInventory, setProductInventory] = useState(productInventoryResponse);
  const storeData = useAppSelector((state) => state.store);
  const router = useRouter();
  const { selectedStoreCode } = useAppSelector((state) => state.store);
  const { isLoggedIn } = useAppSelector((state) => state.user);

  const productDetailValues = productDetailJson?.Data?.[0];
  console.log('productDetailValues', productDetailValues);
  console.log('productInventoryResponse', productInventoryResponse?.[0]);

  // Optimized tracking effect with memoization
  useEffect(() => {
    if (!productDetailValues) return;

    const trackingData = {
      content_ids: productDetailValues?.UPC || productDetailValues?.ShopifyProductID,
      content_name: productDetailValues?.Title,
      currency: 'PKR',
      content_type: 'product',
      value: productDetailValues?.DiscountPrice !== '0' 
        ? Number(productDetailValues?.DiscountPrice) 
        : Number(productDetailValues?.SalePrice) || 0,
    };

    // GTM DataLayer
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: "fbViewContent",
        ecommerce: {
          content_ids: "${trackingData.content_ids}",
          content_type: "${trackingData.content_type}",
          content_name: "${trackingData.content_name}",
          currency: "${trackingData.currency}",
          value: ${trackingData.value},
        }
      });
    `;
    document.body.appendChild(script);

    // Facebook Pixel
    fbq.event('ViewContent', trackingData);

    // Mixpanel tracking
    const mixpanelData = {
      product_name: productDetailValues?.Title || '',
      category_lv1: productDetailValues?.Category || '',
      category_lv2: productDetailValues?.ParentCategory || '',
      category_lv3: '',
      product_id: trackingData.content_ids,
      price: trackingData.value,
      quantity: productDetailValues?.Variations === 'Strip' 
        ? productDetailValues?.TotalTablets 
        : productDetailValues?.Variations === 'Box' 
          ? productDetailValues?.TotalTablets 
          : '1',
      manufacturer: productDetailValues?.Brand || '',
      generics: productDetailValues?.Generics || '',
      unit: productDetailValues?.Variations || '',
      type: productDetailValues?.Variations || '',
      used_for: productDetailValues?.Usedfor || '',
      store_id: storeData?.selectedStoreID?.toString() || '32',
      event_source: 'Web',
    };

    mixpanel.track('product_viewed', mixpanelData);

    // WebEngage tracking
    if (typeof window !== 'undefined' && window?.webengage) {
      window.webengage.track('product_viewed', {
        ...mixpanelData,
        image_src: productDetailValues.ProductImage || '',
        deeplink: `https://www.dvago.pk/p/${productDetailValues.Slug}`,
      });
    }

    // Google Analytics
    gtag.event({
      action: 'view_item',
      params: {
        currency: trackingData.currency,
        value: trackingData.value,
        items: [{
          item_id: trackingData.content_ids,
          item_name: productDetailValues?.Title,
          price: trackingData.value,
          item_brand: productDetailValues?.Brand || '',
          item_category: productDetailValues?.Category,
          item_category2: productDetailValues?.ParentCategory || productDetailValues?.Category,
          item_category3: productDetailValues?.ChildCategory || productDetailValues?.ParentCategory || productDetailValues?.Category,
          discount: Number(productDetailValues?.DiscountAmount) || 0,
          quantity: Number(productDetailValues?.AvailableQty)
        }],
      },
    });

    // Cleanup function
    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [productDetailValues, storeData?.selectedStoreID]);

  const resolvedBranchCode = isLoggedIn ? selectedStoreCode : '32';
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (isLoggedIn !== null) {
      setIsInitialized(true);
    }
  }, [isLoggedIn, selectedStoreCode]);

  // Optimized inventory fetching - only when necessary
  useEffect(() => {
    const fetchUpdatedInventory = async () => {
      if (!isInitialized) return;
      
      // Only fetch if user is logged in and has different store than default
      if (isLoggedIn && selectedStoreCode && selectedStoreCode !== '32') {
        try {
          const productInventory = await GetProductInventory(
            productDetailJson?.Data?.[0]?.ProductID,
            selectedStoreCode,
            {}
          );
          setProductInventory(productInventory);
        } catch (error) {
          console.error('Error fetching updated inventory:', error);
          // Keep existing inventory on error
        }
      }
    };

    fetchUpdatedInventory();
  }, [isInitialized, selectedStoreCode, isLoggedIn, productDetailJson?.Data?.[0]?.ProductID]);

  // Optimized schema markup generation
  const schemaMarkup = JSON.stringify({
    '@context': 'http://schema.org',
    '@type': 'Product',
    name: productDetailValues?.Title,
    image: productDetailValues?.ProductImage,
    description: productDetailValues?.Description,
    url: `https://www.dvago.pk/p/${productDetailValues?.Slug}`,
    brand: {
      '@type': 'Brand',
      name: productDetailValues?.Brand,
    },
    offers: {
      '@type': 'Offer',
      price: productDetailValues?.DiscountPrice !== '0' 
        ? productDetailValues?.DiscountPrice 
        : productDetailValues?.SalePrice,
      priceCurrency: 'PKR',
      availability: Number(productInventory?.[0]?.qty) > 0 
        ? 'https://schema.org/InStock' 
        : 'https://schema.org/OutOfStock',
    },
    aggregateRating: productReviewsData?.Data?.length > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: productReviewsData.Data.reduce((acc, review) => acc + Number(review.Rating), 0) / productReviewsData.Data.length,
      reviewCount: productReviewsData.Data.length,
    } : undefined,
  });

  return (
    <>
      <Head>
        <title>{productDetailValues?.MetaTitle}</title>
        <meta name="description" content={productDetailValues?.MetaDescription} />
        <meta property="og:title" content={productDetailValues?.MetaTitle} />
        <meta property="og:description" content={productDetailValues?.MetaDescription} />
        <meta property="og:image" content={productDetailValues?.ProductImage} />
        <meta property="og:url" content={`https://www.dvago.pk/p/${productDetailValues?.Slug}`} />
        <meta property="og:type" content="product" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={productDetailValues?.MetaTitle} />
        <meta name="twitter:description" content={productDetailValues?.MetaDescription} />
        <meta name="twitter:image" content={productDetailValues?.ProductImage} />
        <link rel="canonical" href={`https://www.dvago.pk/p/${productDetailValues?.Slug}`} />
        <script 
          type="application/ld+json" 
          id="product-markup-schema" 
          dangerouslySetInnerHTML={{ __html: schemaMarkup }} 
        />
      </Head>
      
      <AddressInput mobile={true} />
      
      <ProductDetail 
        productDetailJson={productDetailJson} 
        productDescriptionJson={productDescriptionJson} 
        productSuggestion={getProductBannersSuggestion} 
        frequentBoughtProduct={getFrequentlyBoughtProducts} 
        productInventoryResponse={productInventory}
        productReviewsData={productReviewsData}
      />
    </>
  );
};

export const getStaticPaths: GetStaticPaths = async () => {
  // You can pre-generate popular product pages here
  // For now, using blocking fallback for all pages
  return {
    paths: [],
    fallback: 'blocking', 
  };
};

export const getStaticProps: GetStaticProps = wrapper.getStaticProps((store) => 
  async ({ params }) => {
    const slug = params?.ProductUrl;
    const slugWithoutSpaces = slug ? slug.toString().replace(/\s/g, '') : '';
    
    try {
      // Use optimized batch fetch function
      const {
        productDetail: productDetailJson,
        productDescription: productDescriptionJson,
        suggestions: getProductBannersSuggestion,
        frequentlyBought: getFrequentlyBoughtProducts,
        inventory: productInventoryResponse,
        reviews: productReviewsData,
      } = await fetchAllProductData(slugWithoutSpaces, '32');

      if (!productDetailJson?.Data?.[0]) {
        return { notFound: true };
      }

      // Initialize and configure query client
      const queryClient = new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000, // 5 minutes
            cacheTime: 30 * 60 * 1000, // 30 minutes
            retry: 2,
            retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
          },
        },
      });
      
      // Prefetch header category menu with longer cache time
      await queryClient.prefetchQuery({
        queryKey: [QUERY_KEYS.HEADER_CATEGORY], 
        queryFn: headerCategoryMenu,
        staleTime: 24 * 60 * 60 * 1000, // 24 hours
        cacheTime: 7 * 24 * 60 * 60 * 1000, // 7 days
      });
      
      // Set product reviews data if available
      if (productReviewsData) {
        queryClient.setQueryData([QUERY_KEYS.PRODUCT_REVIEWS], productReviewsData);
      }

      return {
        props: {
          productDetailJson,
          productDescriptionJson,
          getProductBannersSuggestion,
          getFrequentlyBoughtProducts,
          productInventoryResponse,
          productReviewsData,
          dehydratedState: dehydrate(queryClient),
        },
        // ISR configuration - regenerate every 30 minutes
        revalidate: 1800,
      };
    } catch (error) {
      console.error('Error in getStaticProps:', error);
      
      // Return 404 for product not found, 500 for other errors
      if (error.message?.includes('Product not found')) {
        return { notFound: true };
      }
      
      // For other errors, you might want to return a fallback or retry
      return { notFound: true };
    }
  }
);

export default Product;