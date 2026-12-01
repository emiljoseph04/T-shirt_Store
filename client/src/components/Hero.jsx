import { useEffect, useMemo, useState } from 'react';
import { Typography } from 'antd';
import { ArrowRightOutlined, SkinOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';

const { Text } = Typography;

const HERO_EASE = [0.22, 1, 0.36, 1];

const HERO_SPECS = [
  { value: '240 GSM', label: 'Combed Loopknit' },
  { value: '48 HRS', label: 'India Dispatch' },
  { value: '0% FRICTION', label: 'WhatsApp Order' },
];

function ShowcaseCard({
  slides = [],
  activeSlide = 0,
  onSelectSlide,
  onPauseChange,
  isMobile = false,
}) {
  const current = slides[activeSlide] || slides[0] || null;
  const heroImage = current?.src || null;
  const product = current?.product || null;

  return (
    <div
      className={`${isMobile ? 'hero-showcase-mobile' : 'hero-showcase-desktop'} animate-float`}
      onMouseEnter={() => onPauseChange(true)}
      onMouseLeave={() => onPauseChange(false)}
      onTouchStart={() => onPauseChange(true)}
      onTouchEnd={() => onPauseChange(false)}
    >
      {heroImage ? (
        <AnimatePresence mode="wait">
          <motion.img
            key={heroImage}
            src={resolveImageUrl(heroImage, { width: 900 })}
            alt={product?.title || 'Featured Rawthread Heavyweight Tee'}
            className="hero-showcase-img"
            fetchPriority="high"
            loading="eager"
            decoding="async"
            initial={{ opacity: 0.35 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.35 }}
            transition={{ duration: 0.45, ease: HERO_EASE }}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
          />
        </AnimatePresence>
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <SkinOutlined style={{ fontSize: isMobile ? '48px' : '68px', color: '#0B1E5B', marginBottom: '10px' }} />
          <Text
            className="font-display"
            style={{ color: '#0F172A', fontSize: isMobile ? '18px' : '24px', fontWeight: 800, letterSpacing: '0.08em' }}
          >
            RAWTHREAD 01
          </Text>
          <Text style={{ color: '#475569', fontSize: '12px', marginTop: '4px' }}>
            240 GSM Studio Fit
          </Text>
        </div>
      )}

      {/* Subtle Bottom Vignette */}
      <div className="hero-showcase-vignette" aria-hidden="true" />

      {/* Top Spec Pills */}
      <div className="hero-showcase-top-pills">
        <span className="hero-pill-royal">240 GSM</span>
        <span className="hero-pill-light">{current?.label || 'BOXY FIT'}</span>
      </div>

      {/* Bottom Featured Drop Bar + Angle/Drop Dots */}
      <div className="hero-showcase-bottom-bar">
        <div style={{ minWidth: 0, flex: 1 }}>
          <span
            style={{
              color: '#0B1E5B',
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              display: 'block',
            }}
          >
            DROP 01 • WHATSAPP ORDER
          </span>
          <span
            style={{
              color: '#0F172A',
              fontWeight: 700,
              fontSize: isMobile ? '13px' : '14px',
              display: 'block',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {product?.title || 'RAWTHREAD Core 240 Boxy Crewneck Tee'}
          </span>

          {slides.length > 1 && (
            <div className="hero-slide-dots" role="tablist" aria-label="Switch showcase view">
              {slides.map((slide, idx) => (
                <button
                  key={`${slide.src}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={`View ${slide.label}`}
                  className={`hero-slide-dot ${idx === activeSlide ? 'active' : ''}`}
                  onClick={() => onSelectSlide(idx)}
                />
              ))}
            </div>
          )}
        </div>

        {product && (
          <Link to={`/product/${product._id}`} style={{ flexShrink: 0, textDecoration: 'none' }}>
            <span className="hero-price-chip">
              ₹{Number(product.price).toLocaleString('en-IN')}
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}

export default function Hero({ products = [], scrollToSection }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = useMemo(() => {
    const featured = products[0] || null;
    if (featured?.images?.length > 1) {
      return featured.images.slice(0, 4).map((src, idx) => ({
        src,
        product: featured,
        label: idx === 0 ? 'BOXY FIT' : idx === 1 ? 'BACK DETAIL' : `VIEW 0${idx + 1}`,
      }));
    }

    const withImages = products.filter((p) => p?.images?.[0]).slice(0, 4);
    if (withImages.length > 1) {
      return withImages.map((p, idx) => ({
        src: p.images[0],
        product: p,
        label: `DROP 0${idx + 1}`,
      }));
    }

    return [
      {
        src: featured?.images?.[0] || null,
        product: featured,
        label: 'BOXY FIT',
      },
    ];
  }, [products]);

  useEffect(() => {
    setActiveSlide(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  return (
    <section className="hero-section">
      {/* Contained Ambient Glow Layer so section content is never clipped */}
      <div className="hero-glow-layer" aria-hidden="true">
        <div className="hero-glow-primary" />
        <div className="hero-glow-secondary" />
      </div>

      <div className="page-container" style={{ position: 'relative', zIndex: 1, width: '100%' }}>
        <div className="hero-grid">
          {/* Left / Main Editorial Column with Staggered Entrance */}
          <div className="hero-left-col">
            {/* Mobile-only True Portrait Visual Card */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: HERO_EASE }}
              className="hero-mobile-visual-wrap"
            >
              <ShowcaseCard
                slides={slides}
                activeSlide={activeSlide}
                onSelectSlide={setActiveSlide}
                onPauseChange={setIsPaused}
                isMobile
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.04, ease: HERO_EASE }}
              className="hero-drop-pill"
            >
              <ThunderboltOutlined /> DROP 01 • MEN&apos;S HEAVYWEIGHT
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: HERO_EASE }}
              className="hero-headline"
            >
              CLEAN
              <br />
              <span style={{ whiteSpace: 'nowrap' }}>STREETWEAR.</span>
              <br />
              <span style={{ color: '#0B1E5B' }}>BUILT HEAVY.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: HERO_EASE }}
              className="hero-subtitle"
            >
              240 GSM combed loopknit cotton engineered for boxy drape. Instant WhatsApp order — chat to confirm &amp; pay.
            </motion.p>

            {/* Identical-Height Balanced CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: HERO_EASE }}
              className="hero-cta-group"
            >
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => scrollToSection('collection')}
                className="hero-btn-primary tactile-btn"
              >
                <span>Shop Drop 01</span>
                <ArrowRightOutlined />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => scrollToSection('craftsmanship')}
                className="hero-btn-secondary tactile-btn"
              >
                <span>Fabric &amp; Craft</span>
              </motion.button>
            </motion.div>

            {/* Structured 3-Column Spec Strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.28, ease: HERO_EASE }}
              className="hero-spec-strip"
              role="list"
              aria-label="Brand specifications"
            >
              {HERO_SPECS.map((spec) => (
                <div key={spec.value} className="hero-spec-cell" role="listitem">
                  <span className="hero-spec-value">{spec.value}</span>
                  <span className="hero-spec-label">{spec.label}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Desktop Right Column: Architectural Portrait Showcase Card */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.14, ease: HERO_EASE }}
            className="hero-desktop-visual-wrap"
          >
            <div className="hero-desktop-frame-accent" aria-hidden="true" />
            <ShowcaseCard
              slides={slides}
              activeSlide={activeSlide}
              onSelectSlide={setActiveSlide}
              onPauseChange={setIsPaused}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
