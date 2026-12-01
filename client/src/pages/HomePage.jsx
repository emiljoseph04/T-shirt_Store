import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Col, Empty, message, Row, Skeleton, Space, Typography } from 'antd';
import {
  CheckCircleFilled,
  ExperimentOutlined,
  InstagramOutlined,
  PauseOutlined,
  PlayCircleOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  SkinOutlined,
} from '@ant-design/icons';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import Hero from '../components/Hero';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { fetchProductsCached, getCachedProducts } from '../utils/productCache';
import { getProductVariants } from '../utils/productVariants';

const { Title, Paragraph, Text } = Typography;

const FILTER_PILLS = [
  { key: 'all', label: 'All Drops' },
  { key: 'oversized', label: 'Oversized' },
  { key: 'boxy', label: 'Boxy Fit' },
  { key: 'graphic', label: 'Graphic Tees' },
  { key: 'essentials', label: 'Essentials' },
];

const MARQUEE_ITEMS = [
  'FREE SHIPPING ACROSS INDIA',
  '240 GSM HEAVYWEIGHT COTTON',
  'DROP 01 LIVE NOW',
  'INSTANT WHATSAPP ORDER',
  'PRE-SHRUNK & ENZYME WASHED',
];

const matchesFilter = (product, filterKey) => {
  if (filterKey === 'all') return true;
  const haystack = `${product.category || ''} ${product.title || ''} ${product.description || ''}`.toLowerCase();
  if (filterKey === 'oversized') return haystack.includes('oversiz') || haystack.includes('drop');
  if (filterKey === 'boxy') return haystack.includes('boxy') || haystack.includes('heavy');
  if (filterKey === 'graphic') return haystack.includes('graphic') || haystack.includes('print');
  if (filterKey === 'essentials') {
    return (
      haystack.includes('essential') ||
      haystack.includes('solid') ||
      haystack.includes('plain') ||
      haystack.includes('core') ||
      haystack.includes('t-shirt')
    );
  }
  return true;
};

const LOOKBOOK_FALLBACKS = [
  { tag: '@arjun.fit', caption: 'Royal Boxy Tee — Bandra, Mumbai', bg: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 100%)' },
  { tag: '@kabir_raw', caption: '240 GSM Heavy Drop — Indiranagar, BLR', bg: 'linear-gradient(135deg, #1E293B 0%, #3B82F6 100%)' },
  { tag: '@rohan.streets', caption: 'Crisp White Oversized Cut — Hauz Khas, DEL', bg: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)' },
  { tag: '@dev.archive', caption: 'Studio Archive Drop — Koregaon Park, PUN', bg: 'linear-gradient(135deg, #0F172A 0%, #1E40AF 100%)' },
];

export default function HomePage() {
  const { addToCart } = useCart();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState(() => getCachedProducts() || []);
  const [loading, setLoading] = useState(() => !getCachedProducts()?.length);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [marqueePlaying, setMarqueePlaying] = useState(true);

  useEffect(() => {
    const paramFilter = searchParams.get('filter');
    if (paramFilter && FILTER_PILLS.some((p) => p.key === paramFilter)) {
      setActiveFilter(paramFilter);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const hasCached = Boolean(getCachedProducts()?.length);
    const fetchProducts = async () => {
      try {
        const data = await fetchProductsCached({ force: true });
        if (active) {
          setProducts(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (active && !hasCached) {
          setError(err.response?.data?.message || 'Unable to load t-shirts right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProducts();
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(
    () => products.filter((p) => matchesFilter(p, activeFilter)),
    [products, activeFilter]
  );

  const heroImage = products[0]?.images?.[0] || null;

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickAdd = (e, product, size) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, size, 1, { openCartDrawer: true });
    message.success(`${product.title} (${size}) added to your bag`);
  };

  return (
    <div>
      {/* 1. Unified Luxury Streetwear Hero */}
      <Hero products={products} scrollToSection={scrollToSection} />

      {/* 2. Infinite Kinetic Marquee Ticker with Accessible Pause Toggle */}
      <div className="marquee-bar">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div className={`marquee-track ${marqueePlaying ? 'is-playing' : ''}`}>
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1 ? 'true' : undefined}
                  style={{ display: 'flex', alignItems: 'center', gap: '28px', whiteSpace: 'nowrap' }}
                >
                  {MARQUEE_ITEMS.map((text, idx) => (
                    <span
                      key={`${dup}-${idx}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '24px',
                        fontSize: '12px',
                        fontWeight: 800,
                        letterSpacing: '0.12em',
                        color: idx % 2 === 0 ? '#0F172A' : '#1D4ED8',
                      }}
                    >
                      <span>{text}</span>
                      <span style={{ color: '#1D4ED8' }}>•</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMarqueePlaying((p) => !p)}
            aria-label={marqueePlaying ? 'Pause scrolling announcement bar' : 'Play scrolling announcement bar'}
            style={{
              background: '#FFFFFF',
              border: 'none',
              borderLeft: '1px solid #E2E8F0',
              color: '#0F172A',
              padding: '12px 14px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {marqueePlaying ? <PauseOutlined /> : <PlayCircleOutlined />}
          </button>
        </div>
      </div>

      {/* 3. Catalog Section with Filter Pills & Pro Product Cards */}
      <section id="collection" className="stone-textured-bg" style={{ padding: '56px 0 72px' }}>
        <div className="page-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '16px',
              marginBottom: '26px',
            }}
          >
            <div>
              <Text
                style={{
                  color: '#1D4ED8',
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'block',
                  marginBottom: '6px',
                }}
              >
                CURATED ARCHIVE
              </Text>
              <Title level={2} style={{ margin: 0, color: '#0F172A', fontSize: 'clamp(1.65rem, 3vw, 2.25rem)' }}>
                Latest Drops
              </Title>
            </div>

            {!loading && (
              <Text strong style={{ color: '#475569', fontSize: '14px' }}>
                Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'Style' : 'Styles'}
              </Text>
            )}
          </div>

          {/* Interactive Category / Fit Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter t-shirts by fit and category"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              marginBottom: '32px',
            }}
          >
            {FILTER_PILLS.map((pill) => {
              const isActive = activeFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(pill.key)}
                  style={{
                    position: 'relative',
                    border: '1px solid',
                    borderColor: isActive ? '#1D4ED8' : '#CBD5E1',
                    backgroundColor: isActive ? 'transparent' : '#FFFFFF',
                    color: isActive ? '#FFFFFF' : '#0F172A',
                    padding: '9px 18px',
                    borderRadius: '999px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'color 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeFilterPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '999px',
                        backgroundColor: '#1D4ED8',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>{pill.label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <Row gutter={[18, 24]}>
              {[1, 2, 3, 4].map((key) => (
                <Col key={key} xs={24} sm={12} md={8} lg={6}>
                  <Card style={{ borderRadius: '20px', height: '100%' }}>
                    <Skeleton.Image active style={{ width: '100%', height: 260, marginBottom: 16 }} />
                    <Skeleton active paragraph={{ rows: 2 }} />
                  </Card>
                </Col>
              ))}
            </Row>
          ) : error ? (
            <Card style={{ textAlign: 'center', padding: '32px', borderRadius: '20px' }}>
              <Empty description={error} />
            </Card>
          ) : filteredProducts.length === 0 ? (
            <Card style={{ textAlign: 'center', padding: '44px 16px', borderRadius: '20px' }}>
              <Empty
                description={
                  products.length === 0
                    ? 'No T-shirts dropped yet. Check back soon!'
                    : 'No styles match this filter.'
                }
              >
                {products.length > 0 && (
                  <Button type="primary" onClick={() => setActiveFilter('all')}>
                    Show All Drops
                  </Button>
                )}
              </Empty>
            </Card>
          ) : (
            <Row gutter={[18, 24]}>
              {filteredProducts.map((product, index) => {
                const variants = getProductVariants(product);
                const totalStock = variants.reduce((acc, v) => acc + (v.stock || 0), 0);
                const isLowStock = totalStock > 0 && totalStock <= 8;
                const primaryImage = product.images?.[0];
                const secondaryImage = product.images?.[1];
                const isFirstVisible = index < 2;

                return (
                  <Col key={product._id} xs={24} sm={12} md={8} lg={6} style={{ display: 'flex' }}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.24) }}
                      style={{ width: '100%', height: '100%', display: 'flex' }}
                    >
                      <div className="pro-product-card">
                        <Link
                          to={`/product/${product._id}`}
                          style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                        >
                          <div className="pro-card-media">
                            {primaryImage ? (
                              <>
                                <img
                                  src={resolveImageUrl(primaryImage, { width: 600 })}
                                  alt={product.title}
                                  className="pro-card-img-primary"
                                  loading={isFirstVisible ? 'eager' : 'lazy'}
                                  decoding="async"
                                  fetchPriority={isFirstVisible ? 'high' : undefined}
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = PLACEHOLDER_IMAGE;
                                  }}
                                />
                                {secondaryImage && (
                                  <img
                                    src={resolveImageUrl(secondaryImage, { width: 600 })}
                                    alt={`${product.title} alternate angle`}
                                    className="pro-card-img-secondary"
                                    loading="lazy"
                                    decoding="async"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                )}
                              </>
                            ) : (
                              <img
                                src={PLACEHOLDER_IMAGE}
                                alt={product.title}
                                className="pro-card-img-primary"
                                loading="lazy"
                              />
                            )}

                            {/* Top-left Status Pill */}
                            <span
                              style={{
                                position: 'absolute',
                                top: '12px',
                                left: '12px',
                                zIndex: 2,
                                padding: '4px 10px',
                                borderRadius: '999px',
                                fontSize: '10px',
                                fontWeight: 800,
                                letterSpacing: '0.07em',
                                border:
                                  totalStock === 0
                                    ? '1px solid #0F172A'
                                    : isLowStock
                                    ? '1px solid #F59E0B'
                                    : '1px solid #BFDBFE',
                                backgroundColor:
                                  totalStock === 0
                                    ? '#0F172A'
                                    : isLowStock
                                    ? '#FEF3C7'
                                    : '#EFF6FF',
                                color:
                                  totalStock === 0
                                    ? '#FFFFFF'
                                    : isLowStock
                                    ? '#B45309'
                                    : '#1D4ED8',
                              }}
                            >
                              {totalStock === 0
                                ? 'SOLD OUT'
                                : isLowStock
                                ? 'LOW STOCK'
                                : 'NEW DROP'}
                            </span>
                          </div>
                        </Link>

                        <div className="pro-card-body">
                          <Link
                            to={`/product/${product._id}`}
                            title={product.title}
                            style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                          >
                            <Text
                              type="secondary"
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                display: 'block',
                                marginBottom: '4px',
                              }}
                            >
                              {product.category || 'T-Shirt'}
                            </Text>
                            <p className="pro-card-title">{product.title}</p>
                          </Link>

                          {/* Bottom Pinned Price & Quick-Add Sizes */}
                          <div className="pro-card-bottom">
                            <Link
                              to={`/product/${product._id}`}
                              style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                            >
                              <Text
                                strong
                                style={{
                                  fontSize: '18px',
                                  fontWeight: 800,
                                  color: '#0F172A',
                                  display: 'block',
                                  marginBottom: '12px',
                                }}
                              >
                                ₹{Number(product.price).toLocaleString('en-IN')}
                              </Text>
                            </Link>

                            <Text
                              type="secondary"
                              style={{ fontSize: '11px', display: 'block', marginBottom: '6px' }}
                            >
                              Quick Add Size
                            </Text>
                            <div className="pro-quick-sizes">
                              {variants.map(({ size, stock }) => (
                                <button
                                  key={size}
                                  type="button"
                                  disabled={stock <= 0}
                                  title={stock > 0 ? `${size} • ${stock} left` : `${size} • Sold Out`}
                                  onClick={(e) => handleQuickAdd(e, product, size)}
                                  className="quick-size-pill"
                                  aria-label={`Quick add ${product.title} size ${size}`}
                                >
                                  {size}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </Col>
                );
              })}
            </Row>
          )}
        </div>
      </section>

      {/* 4. Brand Craftsmanship Bento Grid */}
      <section
        id="craftsmanship"
        style={{
          backgroundColor: '#FFFFFF',
          color: '#0F172A',
          padding: '68px 0',
          position: 'relative',
          overflow: 'hidden',
          borderTop: '1px solid #E2E8F0',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <div className="page-container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ marginBottom: '32px' }}>
            <Text
              style={{
                color: '#1D4ED8',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              CRAFT &amp; STANDARDS
            </Text>
            <Title level={2} style={{ color: '#0F172A', margin: 0, fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>
              Engineered Like Luxury Armor.
            </Title>
          </div>

          <Row gutter={[18, 18]}>
            {/* Card 1: Large Featured Card */}
            <Col xs={24} md={14}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45 }}
                style={{
                  height: '100%',
                  borderRadius: '24px',
                  padding: '30px',
                  background: 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 100%)',
                  border: '1px solid #BFDBFE',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '220px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      backgroundColor: '#1D4ED8',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '22px',
                    }}
                  >
                    <SkinOutlined />
                  </span>
                  <span
                    style={{
                      backgroundColor: '#1D4ED8',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: '999px',
                    }}
                  >
                    SIGNATURE WEIGHT
                  </span>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <Title level={3} style={{ color: '#0F172A', marginBottom: '8px' }}>
                    240 GSM Heavyweight Loopknit
                  </Title>
                  <Paragraph style={{ color: '#475569', margin: 0 }}>
                    Knitted from high-density 100% combed cotton yarns so your collar stays ribbed, shoulders stay structured, and the drape holds all day.
                  </Paragraph>
                </div>
              </motion.div>
            </Col>

            {/* Card 2 */}
            <Col xs={24} md={10}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                style={{
                  height: '100%',
                  borderRadius: '24px',
                  padding: '28px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '220px',
                }}
              >
                <span
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '14px',
                    backgroundColor: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#1D4ED8',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                  }}
                >
                  <ExperimentOutlined />
                </span>
                <div style={{ marginTop: '22px' }}>
                  <Title level={3} style={{ color: '#0F172A', marginBottom: '8px' }}>
                    Pre-Shrunk &amp; Enzyme Washed
                  </Title>
                  <Paragraph style={{ color: '#475569', margin: 0 }}>
                    Bio-washed finish eliminates pilling and post-wash shrinkage while keeping the handfeel soft against skin.
                  </Paragraph>
                </div>
              </motion.div>
            </Col>

            {/* Card 3 */}
            <Col xs={24} md={10}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: 0.14 }}
                style={{
                  height: '100%',
                  borderRadius: '24px',
                  padding: '28px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '210px',
                }}
              >
                <span
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '14px',
                    backgroundColor: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#1D4ED8',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                  }}
                >
                  <RocketOutlined />
                </span>
                <div style={{ marginTop: '22px' }}>
                  <Title level={3} style={{ color: '#0F172A', marginBottom: '8px' }}>
                    48-Hour Express Dispatch
                  </Title>
                  <Paragraph style={{ color: '#475569', margin: 0 }}>
                    Verified orders ship out fast with tracked pan-India courier delivery and free express shipping across India.
                  </Paragraph>
                </div>
              </motion.div>
            </Col>

            {/* Card 4: Wide Instant WhatsApp Card */}
            <Col xs={24} md={14}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: 0.2 }}
                style={{
                  height: '100%',
                  borderRadius: '24px',
                  padding: '30px',
                  background: 'linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)',
                  border: '1px solid #BFDBFE',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '210px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      backgroundColor: '#1D4ED8',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '22px',
                    }}
                  >
                    <SafetyCertificateOutlined />
                  </span>
                  <span style={{ color: '#1D4ED8', fontSize: '12px', fontWeight: 800 }}>
                    <CheckCircleFilled /> CHAT TO CONFIRM &amp; PAY
                  </span>
                </div>

                <div style={{ marginTop: '22px' }}>
                  <Title level={3} style={{ color: '#0F172A', marginBottom: '8px' }}>
                    Instant WhatsApp Order
                  </Title>
                  <Paragraph style={{ color: '#475569', margin: 0 }}>
                    Instant WhatsApp order — chat to confirm &amp; pay. Add your drop to bag, tap Order on WhatsApp with your items pre-filled, and confirm delivery right in chat.
                  </Paragraph>
                </div>
              </motion.div>
            </Col>
          </Row>
        </div>
      </section>

      {/* 5. Instagram Lookbook Strip */}
      <section id="lookbook" className="stone-textured-bg" style={{ padding: '64px 0 76px' }}>
        <div className="page-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '28px',
            }}
          >
            <div>
              <Text
                style={{
                  color: '#1D4ED8',
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'block',
                  marginBottom: '6px',
                }}
              >
                COMMUNITY ARCHIVE
              </Text>
              <Title level={2} style={{ margin: 0, color: '#0F172A', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
                WORN ON THE STREET — @RAWTHREAD
              </Title>
            </div>

            <Button
              icon={<InstagramOutlined />}
              size="large"
              onClick={() => scrollToSection('collection')}
              style={{
                borderRadius: '12px',
                fontWeight: 700,
                borderColor: '#CBD5E1',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
              }}
            >
              Tag @rawthread
            </Button>
          </div>

          <Row gutter={[16, 16]}>
            {LOOKBOOK_FALLBACKS.map((frame, idx) => {
              const linkedProduct = products[idx % Math.max(products.length, 1)];
              const frameImage = linkedProduct?.images?.[idx % Math.max(linkedProduct?.images?.length || 1, 1)];

              return (
                <Col key={frame.tag} xs={12} md={6}>
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                  >
                    <Link
                      to={linkedProduct ? `/product/${linkedProduct._id}` : '/'}
                      style={{ textDecoration: 'none', display: 'block' }}
                    >
                      <div className="lookbook-card" style={{ background: frame.bg }}>
                        <img
                          src={frameImage ? resolveImageUrl(frameImage, { width: 600 }) : PLACEHOLDER_IMAGE}
                          alt={frame.caption}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = PLACEHOLDER_IMAGE;
                          }}
                        />
                        <div className="lookbook-overlay">
                          <span
                            style={{
                              color: '#93C5FD',
                              fontSize: '11px',
                              fontWeight: 800,
                              letterSpacing: '0.06em',
                              marginBottom: '4px',
                            }}
                          >
                            {frame.tag}
                          </span>
                          <Text style={{ color: '#FFFFFF', fontSize: '13px', fontWeight: 600 }}>
                            {linkedProduct ? linkedProduct.title : frame.caption}
                          </Text>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                </Col>
              );
            })}
          </Row>
        </div>
      </section>
    </div>
  );
}
