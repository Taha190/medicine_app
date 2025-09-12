import wrapper from '@/redux/store';
import { BASE_URL_DVAGO_API } from '@/services/config';
import type { GetStaticPaths, GetStaticProps, NextPage } from 'next';
import axios from 'axios';
import * as fbq from '@/utils/fpixel';
import { useEffect, useLayoutEffect, useState } from 'react';
import { GetProductInventory, getProductDescriptionByID, getProductDetailByID } from '@/services/product/services';
import { useRouter } from 'next/router';
import { useAppSelector } from '@/hooks/use-app-selector';
import dynamic from 'next/dynamic';
import { QueryClient, dehydrate } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/dataFetching/apiResponseQueryKey';
import { getProductReviewsFunc, headerCategoryMenu } from '@/dataFetching/apiResponseFetching';
const ProductDetail = dynamic(() => import('@/components/Product/Product-Details/productDetail'), { ssr: true });
import AddressInput from '@/components/Address/Address-bar-container';
import mixpanel from 'mixpanel-browser';
import * as gtag from '@/utils/googleEvents';
import Head from 'next/head';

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
  ChildCategory:string;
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

interface ApiResponse {
  Data: ProductDetail[];
}

const Product: NextPage<IProps> = ({ 
  productDetailJson, 
  productDescriptionJson, 
  getProductBannersSuggestion,
  getFrequentlyBoughtProducts,
  productInventoryResponse,
  productReviewsData
}) => {
  // Remove redundant state since we're getting data from props
  const [productInventory, setProductInventory] = useState(productInventoryResponse);
  const storeData = useAppSelector((state) => state.store);
  const router = useRouter();
  const slug = router.query.ProductUrl;
  const { selectedStoreCode } = useAppSelector((state) => state.store);
  const { isLoggedIn } = useAppSelector((state) => state.user);

  const productDetailValues = productDetailJson?.Data?.[0];
  console.log('productDetailValues', productDetailValues);
  console.log('productInventoryResponse', productInventoryResponse?.[0]);

  useEffect(() => {
    if (productDetailValues) {
      const script = document.createElement("script");
      script.type = "text/javascript";
      script.innerHTML = `
      window.dataLayer = window.dataLayer || [];
       window.dataLayer.push({
      event: "fbViewContent",
      ecommerce: {
        content_ids: "${productDetailValues?.UPC ? productDetailValues?.UPC : productDetailValues?.ShopifyProductID}",
        content_type: "product",
         content_name: "${productDetailValues?.Title}",
        currency: "PKR",
        value:${productDetailValues?.DiscountPrice !== '0' ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0},
      
      }
    });
    `;
    document.body.appendChild(script);
    
    fbq.event('ViewContent', {
      content_ids: productDetailValues?.UPC ? productDetailValues?.UPC : productDetailValues?.ShopifyProductID,
      content_name: productDetailValues?.Title,
      currency: 'PKR',
      content_type: 'product',
      value: productDetailValues?.DiscountPrice !== '0' ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0,
    });
    
    mixpanel.track('product_viewed', {
      product_name: productDetailValues?.Title || '',
      category_lv1: productDetailValues?.Category || '',
      category_lv2: productDetailValues?.ParentCategory || '',
      category_lv3: '',
      product_id: productDetailValues?.UPC ? productDetailValues?.UPC : productDetailValues?.ShopifyProductID,
      price: productDetailValues?.DiscountPrice !== '0' ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0,
      quantity: productDetailValues?.Variations === 'Strip' ? productDetailValues?.TotalTablets : productDetailValues?.Variations === 'Box' ? productDetailValues?.TotalTablets : '1',
      manufacturer: productDetailValues?.Brand || '',
      generics: productDetailValues?.Generics || '',
      unit: productDetailValues?.Variations || '',
      type: productDetailValues?.Variations || '',
      used_for: productDetailValues?.Usedfor || '',
      store_id: storeData?.selectedStoreID?.toString() || '32',
      event_source: 'Web',
    });
    
    if (typeof window !== 'undefined') {
      window?.webengage?.track('product_viewed', {
        product_name: productDetailValues?.Title || '',
        category_lv1: productDetailValues?.Category || '',
        category_lv2: productDetailValues?.ParentCategory || '',
        category_lv3: '',
        product_id: productDetailValues?.UPC ? productDetailValues?.UPC : productDetailValues?.ShopifyProductID,
        price: productDetailValues?.DiscountPrice !== '0' ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0,
        quantity: productDetailValues?.Variations === 'Strip' ? productDetailValues?.TotalTablets : productDetailValues?.Variations === 'Box' ? productDetailValues?.TotalTablets : '1',
        manufacturer: productDetailValues?.Brand || '',
        generics: productDetailValues?.Generics || '',
        unit: productDetailValues?.Variations || '',
        type: productDetailValues?.Variations || '',
        used_for: productDetailValues?.Usedfor || '',
        store_id: storeData?.selectedStoreID?.toString() || '32',
        event_source: 'Web',
        image_src: productDetailValues.ProductImage || '',
        deeplink: `https://www.dvago.pk/p/${productDetailValues.Slug}`,
      });
    }
    
    gtag.event({
      action: 'view_item',
      params: {
        currency: 'PKR',
        value: Number(productDetailValues?.DiscountPrice) !== 0 ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0,
        items: [productDetailValues].map((item) => ({
          item_id: item?.UPC?.toString() ? item?.UPC?.toString() : item?.ShopifyProductID?.toString(),
          item_name: item?.Title,
          price: Number(productDetailValues?.DiscountPrice) !== 0 ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0,
          item_brand: item?.Brand || '',
          item_category: item?.Category,
          item_category2: item?.ParentCategory || item?.Category,
          item_category3: item?.ChildCategory || item?.ParentCategory || item?.Category,
          discount: Number(item?.DiscountAmount) || 0,
          quantity: Number(item?.AvailableQty)
        })),
      },
    });
    }
  }, [productDetailValues]);

  const resolvedBranchCode = isLoggedIn ? selectedStoreCode : '32';
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (isLoggedIn !== null) {
      setIsInitialized(true);
    }
  }, [isLoggedIn, selectedStoreCode]);

  // Only fetch inventory updates when store changes (for logged-in users)
  useEffect(() => {
    const fetchUpdatedInventory = async () => {
      if (isInitialized && isLoggedIn && selectedStoreCode && selectedStoreCode !== '32') {
        try {
          const productInventory = await GetProductInventory(
            productDetailJson?.Data?.[0]?.ProductID,
            selectedStoreCode,
            {}
          );
          setProductInventory(productInventory);
        } catch (error) {
          console.error('Error fetching updated inventory:', error);
        }
      }
    };

    fetchUpdatedInventory();
  }, [isInitialized, selectedStoreCode, isLoggedIn, productDetailJson]);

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
      price: productDetailValues?.DiscountPrice !== '0' ? productDetailValues?.DiscountPrice : productDetailValues?.SalePrice,
    },
  });

  return (
    <>
      <AddressInput mobile={true} />
      <Head>
        <script type="application/ld+json" id="product-markup-schema" dangerouslySetInnerHTML={{ __html: schemaMarkup }} />
      </Head>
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
  return {
    paths: [],
    fallback: 'blocking', 
  };
};

export const getStaticProps: GetStaticProps = wrapper.getStaticProps((store) => 
  async ({ params }) => {
    const slug = params?.ProductUrl;
    const slugWithoutSpaces = slug ? slug.toString().replace(/\s/g, '') : '';
    
    const headersInfo = {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    };

    try {
      // Fetch core product data first
      const [productDetailResponse, productDescriptionResponse] = await Promise.all([
        axios.get(`${BASE_URL_DVAGO_API}/AppAPIV3/GetProductDetailBySlugV2&ProductSlug=${slugWithoutSpaces}&BranchCode=32`, headersInfo),
        axios.get(`${BASE_URL_DVAGO_API}/AppAPIV3/GetProductDescriptionBySlugV1&ProductSlug=${slugWithoutSpaces}`, headersInfo)
      ]);

      const productDetailJson = productDetailResponse.data;
      const productDescriptionJson = productDescriptionResponse.data;

      if (!productDetailJson?.Data?.[0]) {
        return { notFound: true };
      }

      const productData = productDetailJson.Data[0];

      // Fetch all related data in parallel for better performance
      const [
        getProductBannersSuggestion2, 
        getFrequentlyBoughtProducts2, 
        productInventoryResponse,
        productReviewsResponse
      ] = await Promise.all([
        axios.get(`${BASE_URL_DVAGO_API}/AppAPIV3/GetSuggestiveProductsV2&Usedfor=${productData?.Usedfor}&UPC=${productData?.UPC}&BranchCode=32&Limit=,12`, headersInfo).catch(err => {
          console.error('Error fetching suggestions:', err);
          return { data: { Data: [] } };
        }),
        axios.get(`${BASE_URL_DVAGO_API}/AppAPIV3/GetFrequentlyBoughtTogether&ProductID=${productData?.ProductID}&BranchCode=32`, headersInfo).catch(err => {
          console.error('Error fetching frequently bought:', err);
          return { data: { Data: [] } };
        }),
        axios.get(`${BASE_URL_DVAGO_API}/AppAPIV3/GetProductInventory&ProductID=${productData?.ProductID}&BranchCode=32`, headersInfo).catch(err => {
          console.error('Error fetching inventory:', err);
          return { data: null };
        }),
        axios.get(`${BASE_URL_DVAGO_API}/AppAPIV3/GetProductReviews&ProductID=${productData?.ProductID}`, headersInfo).catch(err => {
          console.error('Error fetching reviews:', err);
          return { data: null };
        })
      ]);

      const queryClient = new QueryClient();
      
      // Prefetch header category menu with longer cache time
      await queryClient.prefetchQuery([QUERY_KEYS.HEADER_CATEGORY], headerCategoryMenu, { 
        staleTime: 24 * 60 * 60 * 1000, // 24 hours
        cacheTime: 7 * 24 * 60 * 60 * 1000 // 7 days
      });
      
      // Prefetch product reviews if available
      if (productReviewsResponse?.data) {
        queryClient.setQueryData([QUERY_KEYS.PRODUCT_REVIEWS], productReviewsResponse.data);
      }

      return {
        props: {
          productDetailJson,
          productDescriptionJson,
          getProductBannersSuggestion: getProductBannersSuggestion2.data,
          getFrequentlyBoughtProducts: getFrequentlyBoughtProducts2.data,
          productInventoryResponse: productInventoryResponse?.data || null,
          productReviewsData: productReviewsResponse?.data || null,
          dehydratedState: dehydrate(queryClient)
        },
        // Reduced revalidate time for better freshness while maintaining performance
        revalidate: 1800, // 30 minutes
      };
    } catch (error) {
      console.error('Error in getStaticProps:', error);
      return { notFound: true };
    }
  }
);

export default Product;