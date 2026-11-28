import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Col, Empty, message, Row, Skeleton, Space, Typography } from 'antd';
import {
  ArrowRightOutlined,
  CheckCircleFilled,
  ExperimentOutlined,
  InstagramOutlined,
  PauseOutlined,
  PlayCircleOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  SkinOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';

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
  'INSTANT UPI CHECKOUT',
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
  { tag: '@arjun.fit', caption: 'Obsidian Boxy Tee — Bandra, Mumbai', bg: 'linear-gradient(135deg, #161822 0%, #365CF5 100%)' },
  { tag: '@kabir_raw', caption: '240 GSM Charcoal Drop — Indiranagar, BLR', bg: 'linear-gradient(135deg, #1A1A1D 0%, #2E3244 100%)' },
  { tag: '@rohan.streets', caption: 'Off-White Oversized Cut — Hauz Khas, DEL', bg: 'linear-gradient(135deg, #22232A 0%, #4357AD 100%)' },
  { tag: '@dev.archive', caption: 'Studio Night Drop — Koregaon Park, PUN', bg: 'linear-gradient(135deg, #0B0B0D 0%, #1F2B6C 100%)' },
];

export default function HomePage() {
  const { addToCart } = useCart();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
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
    const fetchProducts = async () => {
      try {
        const { data } = await api.get('/products');
        if (active) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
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
      {/* 1. Asymmetric Split Hero Banner */}
      <section
        style={{
          position: 'relative',
          backgroundColor: '#0B0B0D',
          color: '#FFFFFF',
          padding: '44px 0 64px',
          overflow: 'hidden',
        }}
      >
        {/* Ambient Cobalt Glow Orbs */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-120px',
            left: '-80px',
            width: '420px',
            height: '420px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(54, 92, 245, 0.34) 0%, transparent 70%)',
            filter: 'blur(32px)',
            pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: '-140px',
            right: '4%',
            width: '460px',
            height: '460px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(54, 92, 245, 0.28) 0%, transparent 72%)',
            filter: 'blur(40px)',
            pointerEvents: 'none',
          }}
        />

        <div className="page-container" style={{ position: 'relative', zIndex: 1 }}>
          <Row gutter={[{ xs: 14, sm: 24, md: 36 }, { xs: 28, md: 40 }]} align="middle">
            {/* Left Column: Editorial Typography & Dual CTAs */}
            <Col xs={24} lg={13}>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(204, 255, 0, 0.14)',
                    border: '1px solid rgba(204, 255, 0, 0.45)',
                    color: '#CCFF00',
                    fontSize: 'clamp(10px, 2.6vw, 12px)',
                    fontWeight: 800,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    marginBottom: '20px',
                    maxWidth: '100%',
                  }}
                >
                  <ThunderboltOutlined /> Drop 01 • Men&apos;s Heavyweight Streetwear
                </div>

                <Title
                  level={1}
                  style={{
                    color: '#FFFFFF',
                    fontSize: 'clamp(1.85rem, 6vw, 4.15rem)',
                    lineHeight: 1.02,
                    marginTop: 0,
                    marginBottom: '18px',
                    letterSpacing: '-0.03em',
                    fontWeight: 800,
                  }}
                >
                  CLEAN STREETWEAR.
                  <br />
                  <span style={{ color: '#365CF5' }}>BUILT HEAVY.</span>
                </Title>

                <Paragraph
                  style={{
                    color: 'rgba(255, 255, 255, 0.76)',
                    fontSize: 'clamp(1rem, 1.8vw, 1.125rem)',
                    lineHeight: 1.65,
                    marginBottom: '30px',
                    maxWidth: '530px',
                  }}
                >
                  Architectural 240 GSM combed cotton tees cut for boxy &amp; oversized drape. Zero sign-ups — pick your size and check out in seconds via UPI.
                </Paragraph>

                <Space size={14} wrap>
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                    <Button
                      type="primary"
                      size="large"
                      icon={<ArrowRightOutlined />}
                      iconPosition="end"
                      onClick={() => scrollToSection('collection')}
                      style={{
                        height: '52px',
                        paddingInline: '28px',
                        fontWeight: 700,
                        fontSize: '15px',
                        borderRadius: '14px',
                        boxShadow: '0 12px 28px rgba(54, 92, 245, 0.42)',
                      }}
                    >
                      Shop Collection
                    </Button>
                  </motion.div>

                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                    <Button
                      size="large"
                      onClick={() => scrollToSection('craftsmanship')}
                      style={{
                        height: '52px',
                        paddingInline: '24px',
                        fontWeight: 600,
                        fontSize: '15px',
                        borderRadius: '14px',
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        borderColor: 'rgba(255, 255, 255, 0.18)',
                        color: '#FFFFFF',
                      }}
                    >
                      Fabric &amp; Craft
                    </Button>
                  </motion.div>
                </Space>

                {/* Micro Trust Specs */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '20px',
                    marginTop: '32px',
                    paddingTop: '22px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <div>
                    <Text style={{ color: '#CCFF00', fontWeight: 800, fontSize: '18px', display: 'block' }}>
                      240 GSM
                    </Text>
                    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                      100% Combed Loopknit
                    </Text>
                  </div>
                  <div>
                    <Text style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '18px', display: 'block' }}>
                      48 HRS
                    </Text>
                    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                      Pan-India Dispatch
                    </Text>
                  </div>
                  <div>
                    <Text style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '18px', display: 'block' }}>
                      0% FRICTION
                    </Text>
                    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                      Guest UPI Checkout
                    </Text>
                  </div>
                </div>
              </motion.div>
            </Col>

            {/* Right Column: Showcase Frame with Floating Geometry & Spec Pills */}
            <Col xs={24} lg={11}>
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: '460px',
                  marginInline: 'auto',
                  padding: '8px',
                }}
              >
                {/* Floating Geometric Backdrop Shape */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '2px',
                    borderRadius: '32px',
                    border: '1px solid rgba(54, 92, 245, 0.45)',
                    transform: 'rotate(-1.8deg)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '18px',
                    right: '0px',
                    width: '72px',
                    height: '72px',
                    borderRadius: '20px',
                    backgroundColor: '#CCFF00',
                    opacity: 0.16,
                    transform: 'rotate(14deg)',
                    pointerEvents: 'none',
                  }}
                />

                {/* Main Showcase Card */}
                <div
                  style={{
                    position: 'relative',
                    borderRadius: '28px',
                    overflow: 'hidden',
                    aspectRatio: '4 / 5',
                    background: 'linear-gradient(155deg, #161822 0%, #0B0B0D 65%, #162463 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    boxShadow: '0 28px 64px rgba(0, 0, 0, 0.55)',
                  }}
                >
                  {heroImage ? (
                    <img
                      src={resolveImageUrl(heroImage)}
                      alt={products[0]?.title || 'Featured Rawthread Heavyweight Tee'}
                      fetchPriority="high"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '32px',
                        textAlign: 'center',
                      }}
                    >
                      <SkinOutlined style={{ fontSize: '72px', color: '#365CF5', marginBottom: '16px' }} />
                      <Text
                        className="font-display"
                        style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: 800, letterSpacing: '0.06em' }}
                      >
                        RAWTHREAD 01
                      </Text>
                      <Text style={{ color: 'rgba(255,255,255,0.6)', marginTop: '6px' }}>
                        Heavyweight Studio Fit
                      </Text>
                    </div>
                  )}

                  {/* Floating Spec Pills */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '14px',
                      left: '14px',
                      right: '14px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      pointerEvents: 'none',
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: '#CCFF00',
                        color: '#0B0B0D',
                        padding: '5px 11px',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 800,
                        letterSpacing: '0.07em',
                      }}
                    >
                      240 GSM COTTON
                    </span>

                    <span
                      style={{
                        backgroundColor: 'rgba(11, 11, 13, 0.78)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        color: '#FFFFFF',
                        padding: '5px 11px',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                      }}
                    >
                      BOXY FIT
                    </span>
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      bottom: '18px',
                      left: '18px',
                      right: '18px',
                      backgroundColor: 'rgba(11, 11, 13, 0.82)',
                      backdropFilter: 'blur(14px)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderRadius: '18px',
                      padding: '12px 16px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <Text style={{ color: '#CCFF00', fontSize: '11px', fontWeight: 800, display: 'block' }}>
                        INSTANT UPI
                      </Text>
                      <Text style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '14px' }}>
                        {products[0]?.title || 'Drop 01 Flagship Tee'}
                      </Text>
                    </div>
                    {products[0] && (
                      <Link to={`/product/${products[0]._id}`}>
                        <Button type="primary" size="small" style={{ borderRadius: '10px', fontWeight: 700 }}>
                          ₹{Number(products[0].price).toLocaleString('en-IN')}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            </Col>
          </Row>
        </div>
      </section>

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
                        color: idx % 2 === 0 ? '#FFFFFF' : '#CCFF00',
                      }}
                    >
                      <span>{text}</span>
                      <span style={{ color: '#365CF5' }}>•</span>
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
              background: '#16161A',
              border: 'none',
              borderLeft: '1px solid rgba(255,255,255,0.12)',
              color: '#FFFFFF',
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
                  color: '#365CF5',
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
              <Title level={2} style={{ margin: 0, fontSize: 'clamp(1.65rem, 3vw, 2.25rem)' }}>
                Latest Drops
              </Title>
            </div>

            {!loading && (
              <Text strong style={{ color: '#595959', fontSize: '14px' }}>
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
                    borderColor: isActive ? '#0B0B0D' : '#D9D6CD',
                    backgroundColor: 'transparent',
                    color: isActive ? '#FFFFFF' : '#151515',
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
                        backgroundColor: '#0B0B0D',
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
                const variants = product.variants || [];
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
                                  src={resolveImageUrl(primaryImage)}
                                  alt={product.title}
                                  className="pro-card-img-primary"
                                  fetchPriority={isFirstVisible ? 'high' : undefined}
                                  loading={isFirstVisible ? undefined : 'lazy'}
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = PLACEHOLDER_IMAGE;
                                  }}
                                />
                                {secondaryImage && (
                                  <img
                                    src={resolveImageUrl(secondaryImage)}
                                    alt={`${product.title} alternate angle`}
                                    className="pro-card-img-secondary"
                                    loading="lazy"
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
                                backgroundColor:
                                  totalStock === 0
                                    ? '#0B0B0D'
                                    : isLowStock
                                    ? '#365CF5'
                                    : '#CCFF00',
                                color:
                                  totalStock === 0 || isLowStock ? '#FFFFFF' : '#0B0B0D',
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
                                  color: '#0B0B0D',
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
                              {['S', 'M', 'L', 'XL'].map((size) => {
                                const variant = variants.find((v) => v.size === size);
                                const stock = variant ? variant.stock : 0;
                                return (
                                  <button
                                    key={size}
                                    type="button"
                                    disabled={stock <= 0}
                                    onClick={(e) => handleQuickAdd(e, product, size)}
                                    className="quick-size-pill"
                                    aria-label={`Quick add ${product.title} size ${size}`}
                                  >
                                    {size}
                                  </button>
                                );
                              })}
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
          backgroundColor: '#0B0B0D',
          color: '#FFFFFF',
          padding: '68px 0',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '20%',
            right: '-100px',
            width: '360px',
            height: '360px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(54, 92, 245, 0.25) 0%, transparent 70%)',
            filter: 'blur(36px)',
            pointerEvents: 'none',
          }}
        />

        <div className="page-container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ marginBottom: '32px' }}>
            <Text
              style={{
                color: '#CCFF00',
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
            <Title level={2} style={{ color: '#FFFFFF', margin: 0, fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>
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
                  background: 'linear-gradient(135deg, #161822 0%, #1C2756 100%)',
                  border: '1px solid rgba(54, 92, 245, 0.45)',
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
                      backgroundColor: '#365CF5',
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
                      backgroundColor: '#CCFF00',
                      color: '#0B0B0D',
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
                  <Title level={3} style={{ color: '#FFFFFF', marginBottom: '8px' }}>
                    240 GSM Heavyweight Loopknit
                  </Title>
                  <Paragraph style={{ color: 'rgba(255,255,255,0.75)', margin: 0 }}>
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
                  backgroundColor: '#151519',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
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
                    backgroundColor: 'rgba(204, 255, 0, 0.15)',
                    color: '#CCFF00',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                  }}
                >
                  <ExperimentOutlined />
                </span>
                <div style={{ marginTop: '22px' }}>
                  <Title level={3} style={{ color: '#FFFFFF', marginBottom: '8px' }}>
                    Pre-Shrunk &amp; Enzyme Washed
                  </Title>
                  <Paragraph style={{ color: 'rgba(255,255,255,0.7)', margin: 0 }}>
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
                  backgroundColor: '#151519',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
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
                    backgroundColor: 'rgba(54, 92, 245, 0.2)',
                    color: '#8FA8FF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                  }}
                >
                  <RocketOutlined />
                </span>
                <div style={{ marginTop: '22px' }}>
                  <Title level={3} style={{ color: '#FFFFFF', marginBottom: '8px' }}>
                    48-Hour Express Dispatch
                  </Title>
                  <Paragraph style={{ color: 'rgba(255,255,255,0.7)', margin: 0 }}>
                    Verified orders ship out fast with tracked pan-India courier delivery and free shipping on prepaid UPI drops.
                  </Paragraph>
                </div>
              </motion.div>
            </Col>

            {/* Card 4: Wide Instant UPI Card */}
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
                  background: 'linear-gradient(135deg, #131317 0%, #1F222D 100%)',
                  border: '1px solid rgba(204, 255, 0, 0.28)',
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
                      backgroundColor: '#CCFF00',
                      color: '#0B0B0D',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '22px',
                    }}
                  >
                    <SafetyCertificateOutlined />
                  </span>
                  <span style={{ color: '#CCFF00', fontSize: '12px', fontWeight: 700 }}>
                    <CheckCircleFilled /> NO PASSWORD REQUIRED
                  </span>
                </div>

                <div style={{ marginTop: '22px' }}>
                  <Title level={3} style={{ color: '#FFFFFF', marginBottom: '8px' }}>
                    Zero-Login Instant UPI Checkout
                  </Title>
                  <Paragraph style={{ color: 'rgba(255,255,255,0.75)', margin: 0 }}>
                    Designed for fast drops. Tap straight into GPay, PhonePe, or Paytm, paste your 12-digit UTR, and lock in your size before it sells out.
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
                  color: '#365CF5',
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
              <Title level={2} style={{ margin: 0, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
                WORN ON THE STREET — @RAWTHREAD
              </Title>
            </div>

            <Button
              icon={<InstagramOutlined />}
              size="large"
              onClick={() => scrollToSection('collection')}
              style={{ borderRadius: '12px', fontWeight: 700 }}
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
                          src={frameImage ? resolveImageUrl(frameImage) : PLACEHOLDER_IMAGE}
                          alt={frame.caption}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = PLACEHOLDER_IMAGE;
                          }}
                        />
                        <div className="lookbook-overlay">
                          <span
                            style={{
                              color: '#CCFF00',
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
