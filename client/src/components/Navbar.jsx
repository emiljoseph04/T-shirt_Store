import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Drawer, Empty, Input, Modal, Spin, Typography } from 'antd';
import {
  ArrowRightOutlined,
  LockOutlined,
  MenuOutlined,
  SearchOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { fetchProductsCached, getCachedProducts } from '../utils/productCache';

const { Text } = Typography;

const NAV_LINKS = [
  { key: 'drops', label: 'NEW DROPS', target: '#collection', filter: 'all' },
  { key: 'oversized', label: 'OVERSIZED', target: '#collection', filter: 'oversized' },
  { key: 'craftsmanship', label: 'CRAFTSMANSHIP', target: '#craftsmanship' },
  { key: 'lookbook', label: 'LOOKBOOK', target: '#lookbook' },
];

export default function Navbar() {
  const { cartCount, openDrawer } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const isCartPage = location.pathname === '/cart';

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() =>
    Boolean(localStorage.getItem('adminToken'))
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [bagPop, setBagPop] = useState(false);
  const prevCartCountRef = useRef(cartCount);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setBagPop(true);
      const timer = setTimeout(() => setBagPop(false), 450);
      prevCartCountRef.current = cartCount;
      return () => clearTimeout(timer);
    }
    prevCartCountRef.current = cartCount;
    return undefined;
  }, [cartCount]);

  useEffect(() => {
    const syncAdminSession = () => {
      setIsAdminLoggedIn(Boolean(localStorage.getItem('adminToken')));
    };
    syncAdminSession();
    window.addEventListener('storage', syncAdminSession);
    return () => window.removeEventListener('storage', syncAdminSession);
  }, [location.pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const cached = getCachedProducts();
    if (cached?.length && catalog.length === 0) {
      setCatalog(cached);
    }
    const loadCatalog = async () => {
      if (!cached?.length && catalog.length === 0) {
        setLoadingCatalog(true);
      }
      try {
        const data = await fetchProductsCached();
        if (active && Array.isArray(data)) {
          setCatalog(data);
        }
      } catch {
        // Silent fallback in search modal
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, [searchOpen, catalog.length]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog.slice(0, 6);
    return catalog
      .filter((p) => {
        const text = `${p.title || ''} ${p.category || ''} ${p.description || ''}`.toLowerCase();
        return text.includes(q);
      })
      .slice(0, 8);
  }, [catalog, searchQuery]);

  const handleNavClick = (item) => {
    setMobileMenuOpen(false);
    if (item.route) {
      navigate(item.route);
      return;
    }
    const targetPath = item.filter ? `/?filter=${item.filter}` : '/';

    if (location.pathname !== '/') {
      navigate(targetPath);
      setTimeout(() => {
        const el = document.querySelector(item.target);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 140);
      return;
    }

    if (item.filter) {
      navigate(targetPath, { replace: true });
    }
    const el = document.querySelector(item.target);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Single-Line Top Announcement Bar */}
      <div className="announcement-strip" role="region" aria-label="Store announcement">
        <span>DROP 01 • FREE EXPRESS SHIPPING • ORDER ON WHATSAPP</span>
      </div>

      {/* Floating Glassmorphic Main Navbar */}
      <header className="glass-navbar">
        <div className="page-container navbar-inner">
          {/* Left: Editorial Brand Lockup (Zero Truncation) */}
          <Link to="/" className="navbar-brand-lockup">
            <svg
              className="navbar-logo-svg"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="34"
                height="34"
                rx="10"
                fill="#0B1E5B"
                stroke="#081642"
                strokeWidth="1.5"
              />
              <path d="M6 8H15L18 12V28H6V8Z" fill="rgba(255, 255, 255, 0.14)" />
              <text
                x="18"
                y="22.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="Syne, sans-serif"
                fontWeight="800"
                fontSize="13.5"
                letterSpacing="0.04em"
              >
                RT
              </text>
              <circle cx="29" cy="7" r="2.5" fill="#C7D2FE" />
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
              <span className="brand-wordmark">RAWTHREAD</span>
              <span className="navbar-est-tag">EST. 2026</span>
            </div>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="navbar-desktop-links" aria-label="Primary">
            {NAV_LINKS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item)}
                aria-current={item.route && location.pathname === item.route ? 'page' : undefined}
                className="nav-editorial-link"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Quick Search + Admin Lock / Dashboard Pill + BAG Pill + Mobile Hamburger */}
          <div className="navbar-actions">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setSearchOpen(true)}
              aria-label="Quick search t-shirts"
              className="navbar-icon-btn"
            >
              <SearchOutlined style={{ fontSize: '15px' }} />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => navigate(isAdminLoggedIn ? '/admin' : '/admin/login')}
              title="Admin Portal"
              aria-label="Admin Portal"
              className="navbar-icon-btn navbar-admin-lock"
            >
              <LockOutlined style={{ fontSize: '14px', color: '#0B1E5B' }} />
            </motion.button>

            {isAdminLoggedIn && (
              <Link to="/admin" className="navbar-admin-pill">
                <LockOutlined style={{ fontSize: '11px' }} />
                <span>Dashboard</span>
              </Link>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={openDrawer}
              aria-label={`Open shopping bag, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
              aria-current={isCartPage ? 'page' : undefined}
              className={`navbar-bag-btn tactile-btn ${bagPop ? 'bag-badge-pop' : ''}`}
              style={{
                backgroundColor: isCartPage ? '#F0F4FF' : '#F8FAFC',
                border: isCartPage ? '1px solid #C7D2FE' : '1px solid #E2E8F0',
              }}
            >
              <ShoppingOutlined style={{ fontSize: '15px', color: '#0F172A' }} />
              <span className="bag-label" style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.08em', color: '#0F172A' }}>
                BAG
              </span>
              <Badge
                count={cartCount}
                showZero
                color="#0B1E5B"
                className={bagPop ? 'bag-badge-pop' : undefined}
                style={{
                  color: '#FFFFFF',
                  fontWeight: 800,
                  boxShadow: 'none',
                  fontSize: '11px',
                }}
              />
            </motion.button>

            <Button
              type="text"
              className="navbar-mobile-trigger navbar-icon-btn"
              icon={<MenuOutlined style={{ fontSize: '16px', color: '#0F172A' }} />}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open mobile navigation menu"
            />
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Hamburger Drawer */}
      <Drawer
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={300}
        styles={{
          header: {
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            color: '#0F172A',
          },
          body: {
            backgroundColor: '#FFFFFF',
            color: '#0F172A',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '24px 20px',
          },
        }}
        closeIcon={<span style={{ color: '#475569', fontSize: '16px' }}>✕</span>}
        title={
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#0F172A',
            }}
          >
            RAWTHREAD
          </span>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {NAV_LINKS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item)}
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '14px',
                padding: '14px 16px',
                color: '#0F172A',
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
              }}
            >
              <span>{item.label}</span>
              <ArrowRightOutlined style={{ color: '#0B1E5B', fontSize: '13px' }} />
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setSearchOpen(true);
            }}
            style={{
              marginTop: '8px',
              background: '#F0F4FF',
              border: '1px solid #C7D2FE',
              borderRadius: '14px',
              padding: '14px 16px',
              color: '#0B1E5B',
              fontSize: '14px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
            }}
          >
            <SearchOutlined style={{ color: '#0B1E5B' }} /> Search Drops
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate(isAdminLoggedIn ? '/admin' : '/admin/login');
            }}
            style={{
              marginTop: '4px',
              background: isAdminLoggedIn ? '#0B1E5B' : '#FFFFFF',
              border: isAdminLoggedIn ? '1px solid #0B1E5B' : '1px solid #CBD5E1',
              borderRadius: '14px',
              padding: '14px 16px',
              color: isAdminLoggedIn ? '#FFFFFF' : '#0F172A',
              fontSize: '14px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <LockOutlined style={{ color: isAdminLoggedIn ? '#FFFFFF' : '#0B1E5B' }} />
              {isAdminLoggedIn ? 'Admin Dashboard' : 'Store Admin'}
            </span>
            <ArrowRightOutlined style={{ color: isAdminLoggedIn ? '#FFFFFF' : '#0B1E5B', fontSize: '13px' }} />
          </button>
        </div>

        <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <Button
            type="primary"
            size="large"
            block
            icon={<ShoppingOutlined />}
            onClick={() => {
              setMobileMenuOpen(false);
              openDrawer();
            }}
            style={{
              borderRadius: '12px',
              fontWeight: 800,
              height: '46px',
              backgroundColor: '#0B1E5B',
              borderColor: '#0B1E5B',
              color: '#FFFFFF',
            }}
          >
            Open Bag ({cartCount})
          </Button>
          <Text
            style={{
              display: 'block',
              textAlign: 'center',
              color: '#64748B',
              fontSize: '11px',
              marginTop: '12px',
            }}
          >
            EST. 2026 • INSTANT WHATSAPP ORDER
          </Text>
        </div>
      </Drawer>

      {/* Command-Style Quick Search Modal */}
      <Modal
        open={searchOpen}
        onCancel={() => setSearchOpen(false)}
        footer={null}
        width={600}
        className="command-search-modal"
        title={null}
        centered
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px',
            }}
          >
            <span
              style={{
                color: '#0B1E5B',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}
            >
              Quick Search • Ctrl+K
            </span>
          </div>

          <Input
            autoFocus
            size="large"
            prefix={<SearchOutlined style={{ color: '#0B1E5B' }} />}
            placeholder="Search by tee name, boxy, oversized, graphic..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            allowClear
            style={{
              backgroundColor: '#F8FAFC',
              borderColor: '#CBD5E1',
              color: '#0F172A',
              borderRadius: '12px',
              marginBottom: '16px',
            }}
          />

          <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
            {loadingCatalog ? (
              <div style={{ padding: '32px', textAlign: 'center' }}>
                <Spin />
              </div>
            ) : searchResults.length === 0 ? (
              <Empty
                description={
                  <span style={{ color: '#475569' }}>
                    No T-shirts match &ldquo;{searchQuery}&rdquo;
                  </span>
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {searchResults.map((product) => (
                  <button
                    key={product._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/product/${product._id}`);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#F8FAFC',
                      color: '#0F172A',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={resolveImageUrl(product.images?.[0], { width: 240 })}
                      alt={product.title}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      style={{
                        width: '48px',
                        height: '58px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Text strong style={{ color: '#0F172A', display: 'block', fontSize: '14px' }}>
                        {product.title}
                      </Text>
                      <Text style={{ color: '#475569', fontSize: '12px' }}>
                        {product.category || 'T-Shirt'}
                      </Text>
                    </div>
                    <Text strong style={{ color: '#0B1E5B', fontSize: '15px', flexShrink: 0 }}>
                      ₹{Number(product.price).toLocaleString('en-IN')}
                    </Text>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
