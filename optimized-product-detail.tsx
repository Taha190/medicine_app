import BreadCrumb from '@/components/Bread-crumb/BreadCrumb';
import ProductImage from '@/components/Product/Product-image-container/Product-image-container';
import { Box, Button, Container, IconButton, Rating, Stack, Typography, useMediaQuery } from '@mui/material';
import ProductExpectedDeliveryFullWidthBanner from '@/components/Product/product-expected-delivery-full-width-banner/product-expected-delivery-full-width-banner';
import style from './productDetail.module.scss';
import Buttons from '@/components/Button/Buttons';
import { useEffect, useMemo, useState } from 'react';
import { useAppSelector } from '@/hooks/use-app-selector';
import { useRouter } from 'next/router';
import Cookies from 'js-cookie';
import { ProductDataType } from '@/services/product/types';
import { useAppDispatch } from '@/hooks/use-app-dispatch';
import { addProductsInCart } from '@/redux/cart/actions';
import { postAddArrangeMedicineInquiry } from '@/services/arrange-medicine/services';
import { openAddressPopup } from '@/redux/address-popup/slice';
import { Slide, toast } from 'react-toastify';
import Head from 'next/head';
import * as fbq from '@/utils/fpixel';
import * as gtag from '@/utils/googleEvents';
import { GetCustomerTokenInCookiesStorage, GetCustomerTokenInLocalStorage } from '@/functions/local-storage-methods';
import Link from 'next/link';
import { openLoginPopup, openLoginPopupOnAddToCart } from '@/redux/Login-popup/slice';
import { Formik } from 'formik';
import RadioBtn from '@/components/radio-btn/radio-btn';
import { numberWithCommas } from '@/functions/numberWithCommas';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/dataFetching/apiResponseQueryKey';
import { getProductReviewsFunc } from '@/dataFetching/apiResponseFetching';
import ProductReviews from './product-reviews/ProductReviews';
import useWindowDimensions from '@/hooks/useWindowDimensions';
import { addToCartMixPanelFunction } from '@/utils/mix-panel-hooks';
import { addInquiryObjType } from '@/services/prescription/types';
import FrequentlyBoughtProduct from './frequentlyBoughtProduct/frequentlyBoughtProduct';
import MultiProducts from './frequentlyBoughtProduct/multiProducts';
import globalEventEmitter from '@/components/Emitter/emitter';
import WishlistIcon from '@/components/Global-Icon/WishlistIcon';
import WishlistBorderIcon from '@/components/Global-Icon/WishlistBorderIcon';
import theme from '@/MUICustomization/MuiTheme';
import ProductAvailability from './productAvailability/productAvailability';
import { useResponsive } from '@/features/responsive';
import DvagoWishlistStroke from '@/components/Global-Icon/Dvago-wishlistStroke';
import DvagoWishlistIcon from '@/components/Global-Icon/Dvago-wishlistFilled';
import { GetProductInventory } from '@/services/product/services';

const PageWithBanner = dynamic(() => import('@/components/page-banner/page-with-banner'), { ssr: true });
const ProductDescription = dynamic(() => import('./productDescription/productDescription'), { ssr: true });
const ProductSuggestions = dynamic(() => import('./productSuggestion/product-suggestion'), { ssr: true });
const BoxTitle = dynamic(() => import('@/components/BoxTitle/Box-title'), { ssr: true });
const CartQuantity = dynamic(() => import('@/components/cart/cartQuantity'), { ssr: true });

interface Props {
  productDetailJson: any;
  productDescriptionJson: any;
  productSuggestion: any;
  frequentBoughtProduct: any;
  productInventoryResponse: any;
  productReviewsData?: any; // New prop for pre-fetched reviews
}

interface initialValuesProps {
  feedbackRadio: string;
}

const customId = 'custom-id-yes';

const ProductDetail: React.FC<Props> = ({ 
  productDetailJson, 
  productDescriptionJson, 
  productSuggestion, 
  frequentBoughtProduct,
  productInventoryResponse,
  productReviewsData
}) => {
  console.log('productInventoryResponse', productInventoryResponse?.[0]);
  
  const dispatch = useAppDispatch();
  const storeData = useAppSelector((state) => state.store);
  const addressesData = useAppSelector((state) => state.addresses);
  const cart = useAppSelector((state) => state.cart);
  const router = useRouter();
  const { selectedStoreCode, isLoggedIn } = useAppSelector((state) => state.store);
  
  // Optimized inventory state management
  const [currentInventory, setCurrentInventory] = useState(productInventoryResponse);
  
  const productDetailData = useMemo<ProductDataType>(() => 
    (productDetailJson?.Data && productDetailJson?.Data.length > 0 ? productDetailJson?.Data[0] : []), 
    [productDetailJson?.Data, storeData]
  );
  
  const productDetailDescription = useMemo(() => 
    (productDescriptionJson?.Data && productDescriptionJson?.Data.length > 0 ? productDescriptionJson?.Data : []), 
    [productDescriptionJson?.Data]
  );
  
  const productDetailValues = productDetailJson?.Data?.[0];
  const productDescriptionValues = productDescriptionJson?.Data?.[0];

  // Category options logic
  const cateogryOption: { key: string; value: string; isDefault?: boolean }[] = [
    {
      key: `Per ${productDetailData?.Variation?.length !== 0 ? 'Box' : `${productDetailData?.Variations}`} ${productDetailData?.Variation === undefined || productDetailData?.Variation?.length === 0 ? `` : `( ${productDetailData?.Variation !== undefined && productDetailData?.Variation?.length === 0 ? productDetailData.NoofStrips : productDetailData?.Variation?.[0]?.NoofStrips} Strips = ${productDetailData?.Variation !== undefined && productDetailData?.Variation?.length === 0 ? productDetailData.TotalTablets : productDetailData?.Variation?.[0]?.TotalTablets} Tablets )`}`,
      value: `Box`,
      isDefault: productDetailData?.Variation?.length === 0 && productDetailData?.Variations === 'Box' ? true : productDetailData?.Variation !== undefined && productDetailData?.Variation?.[0]?.AvailableQty >= '0' ? true : true,
    },
    {
      key: `Per ${productDetailData?.Variation?.length !== 0 ? 'Strip' : `${productDetailData?.Variations}`} ${productDetailData?.Variation === undefined || productDetailData?.Variation?.length === 0 ? `` : `( ${productDetailData?.Variation !== undefined && productDetailData?.Variation?.length === 0 ? productDetailData.TotalStripTablets : productDetailData?.Variation?.[1]?.TotalTablets} Tablets )`}`,
      value: `Strip`,
      isDefault: productDetailData?.Variation?.length === 0 && productDetailData?.Variations === 'Strip' ? true : productDetailData?.Variation !== undefined && productDetailData?.Variation?.[1]?.AvailableQty >= '0' ? true : false,
    },
  ];

  const item2 = cateogryOption.find((item) => item.isDefault);
  const [selectedOptionVal, setSelectedOptionVal] = useState(item2 || cateogryOption[0]);

  useEffect(() => {
    if (productDetailData?.Variations === 'Box') {
      setSelectedOptionVal(item2 || cateogryOption[0]);
    } else {
      setSelectedOptionVal(item2 || cateogryOption[1]);
    }
  }, [router.asPath, productDetailJson]);

  const [limitExceeded, setLimitExceeded] = useState(false);

  // Optimized inventory fetching - only when store changes for logged-in users
  useEffect(() => {
    const fetchStoreSpecificInventory = async () => {
      if (isLoggedIn && selectedStoreCode && selectedStoreCode !== '32') {
        try {
          const updatedInventory = await GetProductInventory(
            productDetailData?.ProductID,
            selectedStoreCode,
            {}
          );
          setCurrentInventory(updatedInventory);
        } catch (error) {
          console.error('Error fetching store-specific inventory:', error);
          // Keep the default inventory on error
        }
      } else {
        // Use the pre-fetched inventory for default store or non-logged users
        setCurrentInventory(productInventoryResponse);
      }
    };

    fetchStoreSpecificInventory();
  }, [selectedStoreCode, isLoggedIn, productDetailData?.ProductID, productInventoryResponse]);

  const handleAddProductInCart = async () => {
    const getUserData = Cookies.get('user');
    const isLoggedIn = getUserData !== undefined ? JSON.parse(getUserData).isLoggedIn : false;
    
    if (productDetailData === null || productDetailData === undefined) return;
    
    if (!isLoggedIn) {
      dispatch(openLoginPopup());
      dispatch(openLoginPopupOnAddToCart(true));
      return;
    }
    
    if (addressesData.selectedAddressID === null) dispatch(openAddressPopup());
    else if (addressesData.selectedAddressID !== null) {
      if (productDetailData.Variation && productDetailData.Variation.length > 0) {
        if (selectedOptionVal?.value === 'Strip') {
          dispatch(addProductsInCart({ products: [{ id: `${productDetailData?.ID.toString()}-Strip`, data: { ...productDetailData }, quantityToAdd: 1, perStrip: true }] }))
            .unwrap()
            .then((response) => {
              if (response?.length <= 0) return;
              toast.clearWaitingQueue({ containerId: customId });
              if (response != undefined) {
                toast(response[0].message, {
                  toastId: customId,
                  position: 'bottom-center',
                  autoClose: 1500,
                  hideProgressBar: true,
                  closeOnClick: false,
                  pauseOnHover: true,
                  draggable: true,
                  progress: undefined,
                  transition: Slide,
                  theme: 'dark',
                });
              }
              const totalNum = Number(productDetailValues?.DiscountPrice) !== 0 ? Number(productDetailValues?.DiscountPrice) + cart?.total : Number(productDetailValues?.SalePrice) + cart?.total || 0;
              addToCartMixPanelFunction(response?.[0]?.products?.quantityToAdd, selectedOptionVal?.value, productDetailValues, productDescriptionValues?.SPECIFICATION?.Generics, storeData?.selectedStoreID?.toString() || '32', totalNum);
            });
        } else {
          dispatch(addProductsInCart({ products: [{ id: `${productDetailData?.ID.toString()}-Box`, data: { ...productDetailData }, quantityToAdd: 1, perStrip: false }] }))
            .unwrap()
            .then((response) => {
              if (response?.length <= 0) return;
              toast.clearWaitingQueue({ containerId: customId });
              if (response != undefined) {
                toast(response[0].message, {
                  toastId: customId,
                  position: 'bottom-center',
                  autoClose: 1500,
                  hideProgressBar: true,
                  closeOnClick: false,
                  pauseOnHover: true,
                  draggable: true,
                  progress: undefined,
                  transition: Slide,
                  theme: 'dark',
                });
              }
              const totalNum = Number(productDetailValues?.DiscountPrice) !== 0 ? Number(productDetailValues?.DiscountPrice) + cart?.total : Number(productDetailValues?.SalePrice) + cart?.total || 0;
              addToCartMixPanelFunction(response?.[0]?.products?.quantityToAdd, selectedOptionVal?.value, productDetailValues, productDescriptionValues?.SPECIFICATION?.Generics, storeData?.selectedStoreID?.toString() || '32', totalNum);
            });
        }
      } else {
        dispatch(addProductsInCart({ products: [{ id: productDetailData.ProductID, data: productDetailData, insuranceVarient: selectedVariant, quantityToAdd: 1, perStrip: undefined }] }))
          .unwrap()
          .then((response) => {
            if (response?.length <= 0) return;

            if (response && response.length > 0) {
              const message = response[0].message;
              toast.clearWaitingQueue({ containerId: customId });
              toast(response[0].message, {
                toastId: customId,
                position: 'bottom-center',
                autoClose: 1500,
                hideProgressBar: true,
                closeOnClick: false,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                transition: Slide,
                theme: 'dark',
              });
            }

            const totalNum = Number(productDetailValues?.DiscountPrice) !== 0 ? Number(productDetailValues?.DiscountPrice) + cart?.total : Number(productDetailValues?.SalePrice) + cart?.total || 0;
            addToCartMixPanelFunction(response?.[0]?.products?.quantityToAdd, productDetailValues?.Variations, productDetailValues, productDescriptionValues?.SPECIFICATION?.Generics, storeData?.selectedStoreID?.toString() || '32', totalNum);
          });
      }
    }
  };

  const addInquiryObj: addInquiryObjType = {
    BranchCode: storeData?.selectedStoreCode,
    ProductID: productDetailData?.ID,
    Type: 'Arrangement Request',
    PrescriptionURL: '',
  };

  const handleArrangeProductForMe = async () => {
    if (typeof window !== 'undefined') {
      window?.webengage?.track('notify_me_submitted', {
        product_name: productDetailValues?.Title || '',
        product_sku: productDetailValues?.UPC ? productDetailValues?.UPC : productDetailValues?.ShopifyProductID,
        price: productDetailValues?.DiscountPrice !== '0' ? Number(productDetailValues?.DiscountPrice) : Number(productDetailValues?.SalePrice) || 0,
        image: productDetailValues.ProductImage || '',
        product_link: `https://www.dvago.pk/p/${productDetailValues.Slug}`,
      });
    }
    const customerToken = GetCustomerTokenInLocalStorage();
    const customerTokenCookies: string = await GetCustomerTokenInCookiesStorage();
    await postAddArrangeMedicineInquiry(addInquiryObj, { token: customerToken !== null ? customerToken || customerTokenCookies : undefined });
    toast('You will be notified Soon!', {
      position: 'bottom-center',
      autoClose: 2000,
      hideProgressBar: true,
      closeOnClick: false,
      pauseOnHover: true,
      draggable: true,
      progress: undefined,
      transition: Slide,
      theme: 'dark',
    });
  };

  const initialValue: initialValuesProps = {
    feedbackRadio: '',
  };

  // Use pre-fetched reviews data or fallback to API call
  const { data: productReviews, error: productReviewsError, isLoading: productReviewsLoader, refetch } = useQuery({ 
    queryKey: [QUERY_KEYS.PRODUCT_REVIEWS], 
    queryFn: () => getProductReviewsFunc(productDetailJson?.Data?.[0]?.ProductID),
    initialData: productReviewsData, // Use pre-fetched data
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
  });

  // Function to calculate the average rating
  useEffect(() => {
    if (!productReviewsData) {
      refetch();
    }
  }, [productDetailData, productReviewsData]);

  const calculateAverage = () => {
    const sumOfRatings = productReviews?.Data?.reduce((acc, review) => acc + Number(review.Rating), 0);
    const averageRating = Number(sumOfRatings) / productReviews?.Data?.length;
    return averageRating?.toString()?.slice(0, 3);
  };

  const { width: windowWidth } = useWindowDimensions();

  const scrollToSection = (sectionTitle: string) => {
    const headerHeight = windowWidth > 575 ? 250 : 130;
    const sectionElement = document.getElementById(sectionTitle);
    if (sectionElement) {
      const scrollToY = sectionElement.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({ top: scrollToY, behavior: 'smooth' });
    }
  };

  const [selectedVariant, setSelectedVariant] = useState(productDetailData?.InsuranceVariation?.[0] || {});
  const cartItems = useAppSelector((state) => state.cart.cartProducts);
  
  const variantOptions = productDetailData?.InsuranceVariation?.map((variant, index) => ({
    VariationID: variant.VariationID,
    key: variant.Type,
    value: variant.Type,
    Type: variant.Type,
    isDefault: false,
    SalePrice: variant.SalePrice,
    TotalTablets: variant.TotalTablets,
    NoofStrips: variant.NoofStrips,
    MaxOrder: variant.MaxOrder,
    DiscountPrice: variant.DiscountPrice,
    DiscountAmount: variant.DiscountAmount,
    AvailableQty: variant.AvailableQty,
  })) || [];

  useEffect(() => {
    if (!selectedVariant.value && variantOptions.length > 0) {
      setSelectedVariant(variantOptions[0]);
    }
  }, [productDetailData]);

  const isVariantInCart = (variantId) => {
    return cartItems.some((item) => item.insuranceVarient?.VariationID === variantId);
  };

  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    setIsWishlisted(wishlist.includes(productDetailData.ProductID));
  }, [productDetailData.ProductID]);

  useEffect(() => {
    const handleWishlistChange = () => {
      const updatedWishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
      setIsWishlisted(updatedWishlist.includes(productDetailData.ProductID));
    };

    globalEventEmitter.on('wishlistUpdated', handleWishlistChange);

    return () => {
      globalEventEmitter.off('wishlistUpdated', handleWishlistChange);
    };
  }, []);

  const toggleWishlist = () => {
    const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    if (isWishlisted) {
      const updatedWishlist = wishlist.filter(id => id !== productDetailData.ProductID);
      localStorage.setItem('wishlist', JSON.stringify(updatedWishlist));
      globalEventEmitter.emit('wishlistUpdated', updatedWishlist.length);
      toast.dismiss();
      toast('Product removed from wishlist!', {
        position: 'bottom-center',
        autoClose: 1000,
        hideProgressBar: true,
        closeOnClick: false,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        transition: Slide,
        theme: 'dark',
      });
    } else {
      const updatedWishlist = [...wishlist, productDetailData.ProductID];
      localStorage.setItem('wishlist', JSON.stringify(updatedWishlist));
      globalEventEmitter.emit('wishlistUpdated', updatedWishlist.length);
      toast.dismiss();
      toast('Product added to wishlist!', {
        position: 'bottom-center',
        autoClose: 1000,
        hideProgressBar: true,
        closeOnClick: false,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        transition: Slide,
        theme: 'dark',
      });
    }
    setIsWishlisted(!isWishlisted);
  };

  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const getWishlistIconPosition = () => {
    if (isSmallScreen) {
      return {
        top: theme.spacing(1.3),
        right: theme.spacing(1.3),
      };
    } else {
      return {
        top: theme.spacing(1),
        right: theme.spacing(3),
      };
    }
  };

  const { isMobile } = useResponsive();

  return (
    <>
      <Head>
        <meta name="description" content={`${productDetailData?.MetaDescription}`} />
        <title>{productDetailData?.MetaTitle}</title>
      </Head>
      <PageWithBanner removeSideSpacing={style.pageSpacing}>
        <>
          {productDetailJson?.Data !== undefined && productDetailJson?.Data?.length > 0 ? (
            <>
              <BreadCrumb secondLink={`/cat/${productDetailData?.CategorySlug}`} secondTitle={productDetailData?.Category} thirdLink={`/cat/${productDetailData?.ParentCategorySlug}`} thirdTitle={productDetailData?.ParentCategory} FourthLink={productDetailData?.Title} classes="deal-breadcrumb" />
              <div className={`${style.container}`}>

                {isMobile ? (
                  <div className={`${style.imageContainer}`}>
                    <ProductImage className={style.imgInnerContainer} src={productDetailData?.ProductImage || ''} alt={`${productDetailData.Title?.toLowerCase()} Product Image` || 'Product Image'} />
                    <IconButton
                      onClick={toggleWishlist}
                      aria-label="add to wishlist"
                      sx={{
                        position: 'absolute',
                        ...getWishlistIconPosition(),
                        zIndex: 4,
                        padding: '6px',
                        backgroundColor: '#fff',
                        border: '1px solid #d8dfe9',
                        '&:hover': {
                          backgroundColor: '#fff',
                          boxShadow: 'none',
                          borderColor: '#d8dfe9',
                        },
                      }}
                    >
                      {isWishlisted ? <DvagoWishlistIcon width='24' height='24'/> : <DvagoWishlistStroke width='24' height='24'/>}
                    </IconButton>
                  </div>
                ) : (
                  <div className={!isMobile ? `${style.imageAndAvailabilityContainer}` : ''}>
                    <div className={`${style.imageContainer}`}>
                      <ProductImage className={style.imgInnerContainer} src={productDetailData?.ProductImage || ''} alt={`${productDetailData.Title?.toLowerCase()} Product Image` || 'Product Image'} />
                      <IconButton
                        onClick={toggleWishlist}
                        aria-label="add to wishlist"
                        sx={{
                          position: 'absolute',
                          ...getWishlistIconPosition(),
                          zIndex: 4,
                          padding: '6px',
                          backgroundColor: '#fff',
                          border: '1px solid #d8dfe9',
                          '&:hover': {
                            backgroundColor: '#fff',
                            boxShadow: 'none',
                            borderColor: '#d8dfe9',
                          },
                        }}
                      >
                        {isWishlisted ? <DvagoWishlistIcon width='24' height='24'/> : <DvagoWishlistStroke width='24' height='24'/>}
                      </IconButton>
                    </div>
                    <ProductAvailability productId={productDetailData.ProductID}/>
                  </div>
                )}
                
                <div className={`${style.contentContainer}`}>
                  <Typography className={style.productTitle} variant="body1" component="h1">
                    {productDetailData?.Title}
                  </Typography>
                  {productReviews?.Data?.length ? (
                    <Box className={style.productReviewList}>
                      <Stack spacing={1}>
                        <Rating className={style.ratingInReview} name="half-rating-read" value={Number(calculateAverage())} precision={0.5} readOnly />
                      </Stack>
                      <Typography onClick={() => scrollToSection('rating_review')}>{productReviews?.Data?.length} Rating</Typography>
                    </Box>
                  ) : (
                    ''
                  )}
                  <div className={style.brandName}>
                    <Typography className={style.perCase} variant="body1" component="h2">
                      Brand : <Link href={`/brands/${productDetailData?.BrandSlug}`}>{productDetailData?.Brand.toLowerCase()}</Link>
                    </Typography>
                  </div>
                  {productDetailData?.InsuranceVariation?.length > 0 ? (
                    <>
                      <div className={style.perCaseAndQtyPriceContainer}>
                        <Formik initialValues={initialValue} onSubmit={() => { }}>
                          {() => (
                            <RadioBtn
                              classes={`${style.variationRadioGroupInsurance} ${style.doubleVariant}`}
                              isVariationAvaiable={productDetailData?.InsuranceVariation?.[0]?.AvailableQty === '0' && productDetailData?.InsuranceVariation?.[1]?.AvailableQty === '0' && productDetailData?.InsuranceVariation?.[2]?.AvailableQty === '0' ? true : false}
                              name="variant"
                              cateogryOption={variantOptions}
                              selectedOptionVal={selectedVariant}
                              setSelectedOptionVal={setSelectedVariant}
                            />
                          )}
                        </Formik>
                        <div className={style.priceQtyContainer}>
                          <div className={style.priceContainer}>
                            {selectedVariant?.DiscountPrice !== '0' && (
                              <Typography className={style.price} variant="body1" component="h2">
                                Rs. {numberWithCommas(parseFloat(selectedVariant?.DiscountPrice).toFixed(2))}
                              </Typography>
                            )}
                            <Typography
                              className={selectedVariant?.DiscountPrice === '0' ? style.price : style.cutPrice}
                              variant="body1"
                              component="h2"
                            >
                              Rs. {numberWithCommas(parseFloat(selectedVariant?.SalePrice).toFixed(2))}
                            </Typography>
                          </div>
                          {selectedVariant && isVariantInCart(selectedVariant.VariationID) && (
                            <>
                              <CartQuantity productDetailValues={productDetailValues} selectedOptionVal={productDetailData?.Variation?.length ? selectedOptionVal?.value : ''} productData={productDetailData} perStrip={selectedOptionVal?.value !== undefined && selectedOptionVal?.value === 'Strip' ? true : false} />
                              <div className={style.qtyContainer}></div>
                            </>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className={style.perCaseAndQtyPriceContainer}>
                        <div className={style.priceQtyContainer}>
                          <div className={style.priceContainer}>
                            {productDetailData?.Variation?.length > 0 ? (
                              <>
                                {selectedOptionVal?.value === 'Box' ? (
                                  <>
                                    {productDetailData?.Variation !== undefined && productDetailData?.Variation?.[0]?.DiscountPrice !== '0' && (
                                      <Typography className={style.price} variant="body1" component="h2">
                                        Rs. {numberWithCommas(parseFloat(productDetailData?.Variation?.[0]?.DiscountPrice).toFixed(2))}
                                      </Typography>
                                    )}
                                    <Typography className={productDetailData?.Variation?.[0]?.DiscountPrice === '0' ? style.price : style.cutPrice} variant="body1" component="h2">
                                      Rs. {productDetailData?.Variation !== undefined && numberWithCommas(parseFloat(productDetailData?.Variation?.[0]?.SalePrice).toFixed(2))}
                                    </Typography>
                                  </>
                                ) : (
                                  <>
                                    {productDetailData?.Variation !== undefined && productDetailData?.Variation?.[1]?.DiscountPrice !== '0' && (
                                      <Typography className={style.price} variant="body1" component="h2">
                                        Rs. {numberWithCommas(parseFloat(productDetailData?.Variation?.[1]?.DiscountPrice).toFixed(2))}
                                      </Typography>
                                    )}
                                    <Typography className={productDetailData?.Variation !== undefined && productDetailData?.Variation?.[1]?.DiscountPrice === '0' ? style.price : style.cutPrice} variant="body1" component="h2">
                                      Rs. {productDetailData?.Variation !== undefined && numberWithCommas(parseFloat(productDetailData?.Variation?.[1]?.SalePrice).toFixed(2))}
                                    </Typography>
                                  </>
                                )}
                              </>
                            ) : (
                              <>
                                {productDetailData?.DiscountPrice !== '0' && (
                                  <Typography className={style.price} variant="body1" component="h2">
                                    Rs. {numberWithCommas(parseFloat(productDetailData?.DiscountPrice).toFixed(2))}
                                  </Typography>
                                )}
                                <Typography className={productDetailData?.DiscountPrice === '0' ? style.price : style.cutPrice} variant="body1" component="h2">
                                  Rs. {numberWithCommas(parseFloat(productDetailData?.Price).toFixed(2))}
                                </Typography>
                              </>
                            )}
                          </div>
                          <CartQuantity productDetailValues={productDetailValues} selectedOptionVal={productDetailData?.Variation?.length ? selectedOptionVal?.value : ''} productData={productDetailData} perStrip={selectedOptionVal?.value !== undefined && selectedOptionVal?.value === 'Strip' ? true : false} />
                          <div className={style.qtyContainer}></div>
                        </div>
                      </div>
                      {productDetailData?.Variation?.length > 0 ? (
                        <Formik initialValues={initialValue} onSubmit={() => { }}>
                          {() => <RadioBtn classes={`${style.variationRadioGroup} ${style.doubleVariant}`} isVariationAvaiable={productDetailData?.Variation?.[0]?.AvailableQty === '0' && productDetailData?.Variation?.[1]?.AvailableQty === '0' ? true : false} name={`feedbackRadio2`} cateogryOption={cateogryOption} selectedOptionVal={selectedOptionVal} setSelectedOptionVal={setSelectedOptionVal} />}
                        </Formik>
                      ) : (
                        <Formik initialValues={initialValue} onSubmit={() => { }}>
                          {() => <RadioBtn classes={`${style.variationRadioGroup} ${style.singleVariant}`} isVariationAvaiable={productDetailData?.Variation?.[0]?.AvailableQty === '0' && productDetailData?.Variation?.[0]?.AvailableQty === '0' ? true : false} name={`feedbackRadio2`} cateogryOption={cateogryOption.slice(0, 1)} selectedOptionVal={selectedOptionVal} setSelectedOptionVal={setSelectedOptionVal} />}
                        </Formik>
                      )}
                    </>
                  )}
                  <div className={style.addToCardAndDeliveryContainer}>
                    <div className={style.DeliveryContainer}>
                      {productDetailJson && productDetailJson?.Data?.length > 0 && Number(currentInventory?.[0]?.qty) <= 0 && (
                        <Typography variant="body2" component="p">
                          <button>Out of Stock</button>
                        </Typography>
                      )}
                      <ProductExpectedDeliveryFullWidthBanner categoryName={productDetailData?.Category} />
                    </div>
                    <div className={style.addToCardContainer}>
                      {productDetailJson && productDetailJson?.Data?.length > 0 && Number(currentInventory?.[0]?.qty) <= 0 ? (
                        <Buttons btnClickFunction={handleArrangeProductForMe} btnClass={`primary btn-half-rounded ${style.btn} ${style.notifyMe}`}>
                          Notify Me
                        </Buttons>
                      ) : productDetailJson?.Data?.[0]?.AvailableQty === undefined ? (
                        <Buttons btnClass={`primary btn-half-rounded add-to-cart-btn ${style.btn} ${style.greyOut}`}>Add To Cart</Buttons>
                      ) : (
                        <Buttons btnClickFunction={handleAddProductInCart} btnClass={`primary btn-half-rounded add-to-cart-btn ${style.btn}`}>
                          Add To Cart
                        </Buttons>
                      )}
                    </div>
                  </div>
                  {isMobile && (
                    <ProductAvailability productId={productDetailData.ProductID}/>
                  )}
                  {productDetailJson && productDetailJson?.Data?.length > 0 && Number(currentInventory?.[0]?.qty) > 0 && (
                    <MultiProducts productDetailJson={productDetailJson} productDescriptionJson={productDescriptionJson} frequentBoughtProduct={frequentBoughtProduct} />
                  )}
                </div>
              </div>
              <ProductDescription productTitle={productDetailData.Title} productDetailDescription={productDetailDescription} howItWorks={productDetailData?.HowItWorks} description={productDetailData?.Description} />
              <div id="rating_review">{productReviews?.ResponseType === 1 && <ProductReviews data={productReviews?.Data} key={productDetailData?.ProductID} />}</div>
              <ProductSuggestions productSuggestion={productSuggestion} />
              <FrequentlyBoughtProduct frequentBoughtProduct={frequentBoughtProduct} />
            </>
          ) : (
            productDetailJson?.responseType === '0' && (
              <Container>
                <Box className={style.noProduct}>
                  <BoxTitle boxTitle="No products found" />
                  <Typography variant="body1" component="p">
                    Currently no products has been added to this category yet!
                  </Typography>
                </Box>
              </Container>
            )
          )}
        </>
      </PageWithBanner>
    </>
  );
};

export default ProductDetail;