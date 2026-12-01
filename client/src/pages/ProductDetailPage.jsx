import { useEffect, useState } from 'react';
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  Empty,
  InputNumber,
  message,
  Row,
  Skeleton,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  FireOutlined,
  MinusOutlined,
  PlusOutlined,
  ShoppingCartOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { fetchProductByIdCached, getCachedProductById } from '../utils/productCache';
import { getProductVariants } from '../utils/productVariants';
import { openWhatsAppOrder } from '../utils/whatsappOrder';

const { Title, Paragraph, Text } = Typography;

const DEFAULT_OG = {
  title: "RAWTHREAD — Luxury Men's Streetwear T-Shirts",
  description:
    '240 GSM combed loopknit cotton streetwear tees. Instant WhatsApp order — chat to confirm & pay.',
  image:
    'https://res.cloudinary.com/a8jancia/image/upload/v1795856835/tshirt-store/qxoddz0npzrdptrm1sxy.webp',
  url: 'https://tshirtstore-eight.vercel.app/',
};

function setMetaTag(attrName, attrValue, content) {
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const initialCached = getCachedProductById(id);
  const [product, setProduct] = useState(initialCached);
  const [loading, setLoading] = useState(!initialCached);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(() => {
    const firstInStock = getProductVariants(initialCached).find((v) => v.stock > 0);
    return firstInStock ? firstInStock.size : null;
  });
  const [quantity, setQuantity] = useState(1);
  const [buyingNow, setBuyingNow] = useState(false);

  useEffect(() => {
    let active = true;
    const cached = getCachedProductById(id);

    if (cached) {
      setProduct(cached);
      setSelectedImage(0);
      const firstInStock = getProductVariants(cached).find((v) => v.stock > 0);
      setSelectedSize(firstInStock ? firstInStock.size : null);
      setQuantity(1);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const fetchProduct = async () => {
      try {
        const data = await fetchProductByIdCached(id, { force: true });
        if (active) {
          setProduct(data);
          setSelectedImage(0);
          const firstInStock = getProductVariants(data).find((v) => v.stock > 0);
          setSelectedSize(firstInStock ? firstInStock.size : null);
          setQuantity(1);
        }
      } catch (err) {
        if (active && (!cached || err?.response?.status === 404)) {
          setProduct(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProduct();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!product) return undefined;

    const ogTitle = `${product.title} — ₹${Number(product.price).toLocaleString('en-IN')} | RAWTHREAD`;
    const ogDescription = (product.description || DEFAULT_OG.description).slice(0, 180);
    const firstImage = product.images?.[0];
    const ogImage =
      firstImage && firstImage.startsWith('https://') ? firstImage : DEFAULT_OG.image;
    const ogUrl = `https://tshirtstore-eight.vercel.app/product/${product._id}`;

    document.title = ogTitle;
    setMetaTag('property', 'og:title', ogTitle);
    setMetaTag('property', 'og:description', ogDescription);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('property', 'og:image:secure_url', ogImage);
    setMetaTag('property', 'og:url', ogUrl);
    setMetaTag('name', 'twitter:title', ogTitle);
    setMetaTag('name', 'twitter:description', ogDescription);
    setMetaTag('name', 'twitter:image', ogImage);

    return () => {
      document.title = DEFAULT_OG.title;
      setMetaTag('property', 'og:title', DEFAULT_OG.title);
      setMetaTag('property', 'og:description', DEFAULT_OG.description);
      setMetaTag('property', 'og:image', DEFAULT_OG.image);
      setMetaTag('property', 'og:image:secure_url', DEFAULT_OG.image);
      setMetaTag('property', 'og:url', DEFAULT_OG.url);
    };
  }, [product]);

  if (loading) {
    return (
      <div className="page-container" style={{ paddingBlock: '36px' }}>
        <Row gutter={[32, 32]}>
          <Col xs={24} md={12}>
            <Skeleton.Image active style={{ width: '100%', height: 460 }} />
          </Col>
          <Col xs={24} md={12}>
            <Skeleton active paragraph={{ rows: 7 }} />
          </Col>
        </Row>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-container" style={{ paddingBlock: '64px' }}>
        <Card style={{ textAlign: 'center', padding: '40px 16px', borderRadius: '20px' }}>
          <Empty description="T-shirt not found." />
          <Button type="primary" style={{ marginTop: '16px' }} onClick={() => navigate('/')}>
            Back to Shop
          </Button>
        </Card>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [];
  const productVariants = getProductVariants(product);
  const selectedVariant = productVariants.find((v) => v.size === selectedSize);
  const availableStock = selectedVariant?.stock || 0;
  const isOutOfStock = productVariants.length === 0 || productVariants.every((v) => v.stock <= 0);
  const isLowStock = availableStock >= 1 && availableStock <= 3;

  const handleSizeSelect = (size) => {
    setSelectedSize(size);
    const variant = productVariants.find((v) => v.size === size);
    if (variant && quantity > variant.stock) {
      setQuantity(Math.max(1, variant.stock));
    }
  };

  const handleAddToCart = () => {
    if (!selectedSize) {
      message.warning('Please select a size first.');
      return;
    }
    if (availableStock < 1) {
      message.error('Selected size is out of stock.');
      return;
    }
    addToCart(product, selectedSize, quantity, { openCartDrawer: true });
    message.success(`Added ${product.title} (${selectedSize}) to your bag`);
  };

  const handleBuyNowWhatsApp = async () => {
    if (!selectedSize) {
      message.warning('Please select a size first.');
      return;
    }
    if (availableStock < 1) {
      message.error('Selected size is out of stock.');
      return;
    }
    setBuyingNow(true);
    try {
      const result = await openWhatsAppOrder(
        [
          {
            productId: product._id,
            title: product.title,
            price: product.price,
            size: selectedSize,
            quantity,
          },
        ],
        Number(product.price) * quantity
      );
      if (result?.orderId) {
        message.success(`Order Ref #${result.orderId} created — opening WhatsApp!`);
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Unable to start WhatsApp order right now.');
    } finally {
      setBuyingNow(false);
    }
  };

  return (
    <div className="stone-textured-bg" style={{ paddingBlock: '28px 72px' }}>
      <div className="page-container">
        <Breadcrumb
          style={{ marginBottom: '22px' }}
          items={[
            { title: <Link to="/">Shop</Link> },
            { title: product.category || 'T-Shirt' },
            { title: product.title },
          ]}
        />

        <Row gutter={[{ xs: 16, md: 32, lg: 40 }, { xs: 24, md: 32 }]} align="top">
          {/* Left: Sticky Zoomable Image Gallery */}
          <Col xs={24} md={12}>
            <div className="detail-sticky-gallery">
              <div className="detail-main-frame">
                {images[selectedImage] ? (
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={images[selectedImage]}
                      src={resolveImageUrl(images[selectedImage], { width: 900 })}
                      alt={`${product.title} view ${selectedImage + 1}`}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      initial={{ opacity: 0.5 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0.5 }}
                      transition={{ duration: 0.2 }}
                    />
                  </AnimatePresence>
                ) : (
                  <img
                    src={PLACEHOLDER_IMAGE}
                    alt={product.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}

                <span
                  style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    backgroundColor: '#0B1E5B',
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '5px 11px',
                    borderRadius: '999px',
                    letterSpacing: '0.07em',
                  }}
                >
                  240 GSM HEAVYWEIGHT
                </span>
              </div>

              {images.length > 1 && (
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    marginTop: '14px',
                    overflowX: 'auto',
                    paddingBottom: '4px',
                  }}
                >
                  {images.map((img, idx) => (
                    <button
                      key={img + idx}
                      type="button"
                      onClick={() => setSelectedImage(idx)}
                      className={`thumbnail-btn ${idx === selectedImage ? 'active' : ''}`}
                      aria-label={`View image ${idx + 1} of ${product.title}`}
                    >
                      <img
                        src={resolveImageUrl(img, { width: 240 })}
                        alt={`${product.title} thumbnail ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        fetchPriority="low"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = PLACEHOLDER_IMAGE;
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Col>

          {/* Right: Editorial Details, Pill Selectors & Native Spec Accordion */}
          <Col xs={24} md={12}>
            <Card
              style={{
                borderRadius: '24px',
                border: '1px solid #E2E8F0',
                padding: '10px',
                marginBottom: '20px',
              }}
            >
              <Space size={8} wrap style={{ marginBottom: '14px' }}>
                <Tag
                  style={{
                    backgroundColor: '#F1F5F9',
                    color: '#0F172A',
                    borderColor: '#E2E8F0',
                    fontWeight: 700,
                    borderRadius: '999px',
                    paddingInline: 12,
                  }}
                >
                  {product.category || 'T-Shirt'}
                </Tag>
                <Tag
                  style={{
                    backgroundColor: '#F0F4FF',
                    color: '#0B1E5B',
                    borderColor: '#C7D2FE',
                    fontWeight: 800,
                    borderRadius: '999px',
                    paddingInline: 12,
                  }}
                >
                  DROP 01
                </Tag>
              </Space>

              <Title
                level={1}
                style={{
                  marginTop: 0,
                  marginBottom: '10px',
                  color: '#0F172A',
                  fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)',
                  lineHeight: 1.08,
                }}
              >
                {product.title}
              </Title>

              <Text
                strong
                style={{
                  fontSize: '28px',
                  fontWeight: 800,
                  display: 'block',
                  marginBottom: '16px',
                  color: '#0F172A',
                }}
              >
                ₹{Number(product.price).toLocaleString('en-IN')}
              </Text>

              <Paragraph style={{ color: '#475569', fontSize: '15px', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {product.description}
              </Paragraph>

              {/* Size Selector */}
              <div style={{ marginTop: '24px', marginBottom: '20px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <Text strong style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Select Size
                  </Text>
                  {selectedSize ? (
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '4px 12px',
                        borderRadius: '999px',
                        border: isLowStock
                          ? '1px solid #F59E0B'
                          : availableStock > 0
                          ? '1px solid rgba(24, 128, 56, 0.25)'
                          : '1px solid #E0E0E0',
                        backgroundColor: isLowStock
                          ? '#FEF3C7'
                          : availableStock > 0
                          ? 'rgba(24, 128, 56, 0.1)'
                          : '#F0F0F0',
                        color: isLowStock ? '#B45309' : availableStock > 0 ? '#188038' : '#737373',
                      }}
                    >
                      {isLowStock ? (
                        <>
                          <FireOutlined /> Only {availableStock} left in stock
                        </>
                      ) : availableStock > 0 ? (
                        `In Stock (${availableStock} available)`
                      ) : (
                        'Sold Out'
                      )}
                    </span>
                  ) : isOutOfStock ? (
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '4px 12px',
                        borderRadius: '999px',
                        backgroundColor: '#F0F0F0',
                        color: '#737373',
                      }}
                    >
                      Sold Out
                    </span>
                  ) : null}
                </div>

                <Space size={10} wrap>
                  {productVariants.map(({ size, stock }) => {
                    const disabled = stock <= 0;
                    const isActive = selectedSize === size && !disabled;

                    return (
                      <motion.button
                        key={size}
                        type="button"
                        disabled={disabled}
                        whileTap={!disabled ? { scale: 0.94 } : undefined}
                        onClick={() => handleSizeSelect(size)}
                        className={`size-pill-btn ${isActive ? 'active' : ''}`}
                        aria-pressed={isActive}
                        title={disabled ? `${size} — Sold Out` : `${size} — ${stock} in stock`}
                      >
                        {size}
                      </motion.button>
                    );
                  })}
                </Space>
              </div>

              {/* Quantity Selector */}
              {!isOutOfStock && (
                <div style={{ marginBottom: '24px' }}>
                  <Text
                    strong
                    style={{
                      fontSize: '13px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      display: 'block',
                      marginBottom: '10px',
                    }}
                  >
                    Quantity
                  </Text>
                  <Space>
                    <Button
                      icon={<MinusOutlined />}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      style={{ height: '44px', width: '44px', borderRadius: '12px' }}
                    />
                    <InputNumber
                      min={1}
                      max={Math.max(1, availableStock)}
                      value={quantity}
                      onChange={(val) =>
                        setQuantity(Math.min(Math.max(1, val || 1), Math.max(1, availableStock)))
                      }
                      controls={false}
                      aria-label="Quantity"
                      style={{
                        width: '68px',
                        textAlign: 'center',
                        height: '44px',
                        lineHeight: '44px',
                        borderRadius: '12px',
                      }}
                    />
                    <Button
                      icon={<PlusOutlined />}
                      onClick={() => setQuantity((q) => Math.min(availableStock || 1, q + 1))}
                      disabled={!selectedSize || quantity >= availableStock}
                      aria-label="Increase quantity"
                      style={{ height: '44px', width: '44px', borderRadius: '12px' }}
                    />
                  </Space>
                </div>
              )}

              {/* Add to Bag & Direct Buy Now on WhatsApp */}
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    type="primary"
                    size="large"
                    block
                    icon={<ShoppingCartOutlined />}
                    disabled={isOutOfStock || !selectedSize || availableStock <= 0}
                    onClick={handleAddToCart}
                    className="tactile-btn"
                    style={{
                      height: '54px',
                      fontSize: '16px',
                      fontWeight: 700,
                      borderRadius: '14px',
                    }}
                  >
                    {isOutOfStock ? 'Sold Out' : 'Add to Bag'}
                  </Button>
                </motion.div>

                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    size="large"
                    block
                    loading={buyingNow}
                    icon={<WhatsAppOutlined />}
                    disabled={isOutOfStock || !selectedSize || availableStock <= 0}
                    onClick={handleBuyNowWhatsApp}
                    className="tactile-btn"
                    style={{
                      height: '52px',
                      fontSize: '15px',
                      fontWeight: 800,
                      borderRadius: '14px',
                      backgroundColor: '#F0F4FF',
                      borderColor: '#C7D2FE',
                      color: '#0B1E5B',
                    }}
                  >
                    {isOutOfStock ? 'Out of Stock' : 'Buy Now • Order on WhatsApp →'}
                  </Button>
                </motion.div>
              </Space>

              <Space direction="vertical" size={6} style={{ marginTop: '18px', width: '100%' }}>
                <Text type="secondary" style={{ fontSize: '13px' }}>
                  <CheckCircleOutlined style={{ color: '#0B1E5B', marginRight: 8 }} />
                  Instant WhatsApp order — chat to confirm &amp; pay
                </Text>
                <Text type="secondary" style={{ fontSize: '13px' }}>
                  <CheckCircleOutlined style={{ color: '#0B1E5B', marginRight: 8 }} />
                  Free express shipping across India on all drops
                </Text>
              </Space>
            </Card>

            {/* Collapsible Specifications Accordion */}
            <section className="spec-accordion" aria-label="Product specifications">
              <details open>
                <summary>Fabric &amp; Care</summary>
                <div className="spec-accordion-body">
                  <ul style={{ margin: 0, paddingLeft: '18px' }}>
                    <li>240 GSM 100% super-combed loopknit cotton</li>
                    <li>Pre-shrunk and enzyme-washed for zero post-wash shrinkage</li>
                    <li>Machine wash cold inside-out; dry flat in shade; do not iron prints directly</li>
                  </ul>
                </div>
              </details>

              <details>
                <summary>Size Guide Chart (Chest / Length in inches)</summary>
                <div className="spec-accordion-body">
                  <div style={{ overflowX: 'auto' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '13px',
                        textAlign: 'left',
                      }}
                    >
                      <thead>
                        <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                          <th style={{ padding: '8px 6px' }}>Size</th>
                          <th style={{ padding: '8px 6px' }}>Chest (in)</th>
                          <th style={{ padding: '8px 6px' }}>Length (in)</th>
                          <th style={{ padding: '8px 6px' }}>Shoulder (in)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ['S', '42"', '27.5"', '20.5"'],
                          ['M', '44"', '28.5"', '21.5"'],
                          ['L', '46"', '29.5"', '22.5"'],
                          ['XL', '48"', '30.5"', '23.5"'],
                        ].map(([s, c, l, sh]) => (
                          <tr key={s} style={{ borderBottom: '1px solid #F1F5F9' }}>
                            <td style={{ padding: '8px 6px', fontWeight: 700 }}>{s}</td>
                            <td style={{ padding: '8px 6px' }}>{c}</td>
                            <td style={{ padding: '8px 6px' }}>{l}</td>
                            <td style={{ padding: '8px 6px' }}>{sh}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>

              <details>
                <summary>Shipping &amp; Returns</summary>
                <div className="spec-accordion-body">
                  Orders ship within 24–48 hours once confirmed on WhatsApp. Metro deliveries arrive in 2–4 business days; rest of India in 4–7 business days. Easy 7-day size exchange for unworn items with tags intact.
                </div>
              </details>
            </section>

            <Button
              type="link"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/')}
              style={{ paddingLeft: 0, marginTop: '14px', color: '#0F172A', fontWeight: 700 }}
            >
              Back to All Drops
            </Button>
          </Col>
        </Row>
      </div>
    </div>
  );
}
