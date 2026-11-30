import { Typography } from 'antd';
import { ArrowRightOutlined, SkinOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';

const { Text } = Typography;

const HERO_SPECS = [
  { value: '240 GSM', label: 'Combed Loopknit', accent: true },
  { value: '48 HRS', label: 'India Dispatch', accent: false },
  { value: '0% FRICTION', label: 'WhatsApp Order', accent: false },
];

export default function Hero({ products = [], scrollToSection }) {
  const featured = products[0] || null;
  const heroImage = featured?.images?.[0] || null;

  const ShowcaseCard = ({ isMobile = false }) => (
    <div className={isMobile ? 'hero-showcase-mobile' : 'hero-showcase-desktop'}>
      {heroImage ? (
        <img
          src={resolveImageUrl(heroImage, { width: 900 })}
          alt={featured?.title || 'Featured Rawthread Heavyweight Tee'}
          fetchPriority="high"
          loading="eager"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = PLACEHOLDER_IMAGE;
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'top center',
          }}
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
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <SkinOutlined style={{ fontSize: isMobile ? '48px' : '68px', color: '#C8FF00', marginBottom: '10px' }} />
          <Text
            className="font-display"
            style={{ color: '#FAFAFA', fontSize: isMobile ? '18px' : '24px', fontWeight: 800, letterSpacing: '0.08em' }}
          >
            RAWTHREAD 01
          </Text>
          <Text style={{ color: 'rgba(250, 250, 250, 0.6)', fontSize: '12px', marginTop: '4px' }}>
            240 GSM Studio Fit
          </Text>
        </div>
      )}

      {/* Subtle Dark Vignette */}
      <div className="hero-showcase-vignette" aria-hidden="true" />

      {/* Top Spec Pills */}
      <div className="hero-showcase-top-pills">
        <span className="hero-pill-lime">240 GSM</span>
        <span className="hero-pill-charcoal">BOXY FIT</span>
      </div>

      {/* Bottom Featured Drop Bar */}
      <div className="hero-showcase-bottom-bar">
        <div style={{ minWidth: 0 }}>
          <span
            style={{
              color: '#C8FF00',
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
              color: '#FAFAFA',
              fontWeight: 700,
              fontSize: isMobile ? '13px' : '14px',
              display: 'block',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {featured?.title || 'Heavyweight Drop 01 Tee'}
          </span>
        </div>

        {featured && (
          <Link to={`/product/${featured._id}`} style={{ flexShrink: 0, textDecoration: 'none' }}>
            <span className="hero-price-chip">
              ₹{Number(featured.price).toLocaleString('en-IN')}
            </span>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <section className="hero-section">
      {/* Contained Ambient Glow Layer so section content is never clipped */}
      <div className="hero-glow-layer" aria-hidden="true">
        <div className="hero-glow-primary" />
        <div className="hero-glow-secondary" />
      </div>

      <div className="page-container" style={{ position: 'relative', zIndex: 1, width: '100%' }}>
        <div className="hero-grid">
          {/* Left / Main Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="hero-left-col"
          >
            {/* Mobile-only True Portrait Visual Card */}
            <div className="hero-mobile-visual-wrap">
              <ShowcaseCard isMobile />
            </div>

            <div className="hero-drop-pill">
              <ThunderboltOutlined /> DROP 01 • MEN&apos;S HEAVYWEIGHT
            </div>

            <h1 className="hero-headline">
              CLEAN
              <br />
              STREETWEAR.
              <br />
              <span style={{ color: '#C8FF00' }}>BUILT HEAVY.</span>
            </h1>

            <p className="hero-subtitle">
              240 GSM combed loopknit cotton engineered for boxy drape. Instant WhatsApp order — chat to confirm &amp; pay.
            </p>

            {/* Identical-Height Balanced CTA Buttons */}
            <div className="hero-cta-group">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => scrollToSection('collection')}
                className="hero-btn-primary"
              >
                <span>Shop Drop 01</span>
                <ArrowRightOutlined />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => scrollToSection('craftsmanship')}
                className="hero-btn-secondary"
              >
                <span>Fabric &amp; Craft</span>
              </motion.button>
            </div>

            {/* Structured 3-Column Spec Strip */}
            <div className="hero-spec-strip" role="list" aria-label="Brand specifications">
              {HERO_SPECS.map((spec) => (
                <div key={spec.value} className="hero-spec-cell" role="listitem">
                  <span
                    className="hero-spec-value"
                    style={{ color: spec.accent ? '#C8FF00' : '#FAFAFA' }}
                  >
                    {spec.value}
                  </span>
                  <span className="hero-spec-label">{spec.label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Desktop Right Column: Architectural Portrait Showcase Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="hero-desktop-visual-wrap"
          >
            <div className="hero-desktop-frame-accent" aria-hidden="true" />
            <ShowcaseCard />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
