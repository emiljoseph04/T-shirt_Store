import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Drawer, Empty, Input, Modal, Spin, Typography } from 'antd';
import {
  ArrowRightOutlined,
  MenuOutlined,
  SearchOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';

const { Text } = Typography;

const NAV_LINKS = [
  { key: 'drops', label: 'NEW DROPS', target: '#collection', filter: 'all' },
  { key: 'oversized', label: 'OVERSIZED', target: '#collection', filter: 'oversized' },
  { key: 'craftsmanship', label: 'CRAFTSMANSHIP', target: '#craftsmanship' },
  { key: 'lookbook', label: 'LOOKBOOK', target: '#lookbook' },
  { key: 'track', label: 'TRACK ORDER', route: '/track-order' },
];

export default function Navbar() {
  const { cartCount, openDrawer } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const isCartPage = location.pathname === '/cart';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Load products when command search opens
  useEffect(() => {
    if (!searchOpen || catalog.length > 0) return;
    let active = true;
    const loadCatalog = async () => {
      setLoadingCatalog(true);
      try {
        const { data } = await api.get('/products');
        if (active && Array.isArray(data)) {
          setCatalog(data);
        }
      } catch {
        // Ignore silent fetch error in search modal
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, [searchOpen, catalog.length]);

  // Support Ctrl+K / Cmd+K shortcut for quick search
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
      {/* Slim Top Announcement Strip */}
      <div className="announcement-strip" role="region" aria-label="Store announcement">
        <span>
          <span style={{ color: '#CCFF00' }}>DROP 01 LIVE</span>
          {' • '}
          FREE EXPRESS SHIPPING ON PREPAID UPI ORDERS
        </span>
      </div>

      {/* Floating Glassmorphic Main Navbar */}
      <header className="glass-navbar">
        <div
          className="page-container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: '68px',
            gap: '16px',
          }}
        >
          {/* Left: Editorial Brand Lockup */}
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              textDecoration: 'none',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            {/* Geometric RT Monogram Badge */}
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <rect
                x="1"
                y="1"
                width="34"
                height="34"
                rx="10"
                fill="#0B0B0D"
                stroke="#365CF5"
                strokeWidth="1.75"
              />
              <path
                d="M7 9H15L18 12.5V27H7V9Z"
                fill="rgba(54, 92, 245, 0.16)"
              />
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
              <circle cx="29" cy="7" r="2.5" fill="#CCFF00" />
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
              <span className="brand-wordmark">
                RAWTHREAD
              </span>
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.22em',
                  color: 'rgba(255, 255, 255, 0.52)',
                  marginTop: '3px',
                }}
              >
                EST. 2026
              </span>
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

          {/* Right: Quick Search + BAG Pill + Mobile Hamburger */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setSearchOpen(true)}
              aria-label="Quick search t-shirts"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <SearchOutlined style={{ fontSize: '17px' }} />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={openDrawer}
              aria-label={`Open shopping bag, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
              aria-current={isCartPage ? 'page' : undefined}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '9px',
                height: '40px',
                padding: '0 16px',
                borderRadius: '999px',
                cursor: 'pointer',
                color: '#FFFFFF',
                backgroundColor: isCartPage
                  ? 'rgba(54, 92, 245, 0.3)'
                  : 'rgba(255, 255, 255, 0.08)',
                border: isCartPage
                  ? '1px solid #365CF5'
                  : '1px solid rgba(255, 255, 255, 0.16)',
              }}
            >
              <ShoppingOutlined style={{ fontSize: '17px', color: '#FFFFFF' }} />
              <span className="bag-label" style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.08em' }}>
                BAG
              </span>
              <Badge
                count={cartCount}
                showZero
                color="#365CF5"
                style={{
                  fontWeight: 800,
                  boxShadow: 'none',
                  fontSize: '11px',
                }}
              />
            </motion.button>

            <Button
              type="text"
              className="navbar-mobile-trigger"
              icon={<MenuOutlined style={{ fontSize: '20px', color: '#FFFFFF' }} />}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open mobile navigation menu"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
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
            backgroundColor: '#0B0B0D',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#FFFFFF',
          },
          body: {
            backgroundColor: '#0B0B0D',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '24px 20px',
          },
        }}
        closeIcon={<span style={{ color: '#FFFFFF', fontSize: '16px' }}>✕</span>}
        title={
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#FFFFFF',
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
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '14px 16px',
                color: '#FFFFFF',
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
              <ArrowRightOutlined style={{ color: '#CCFF00', fontSize: '13px' }} />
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
              background: 'rgba(54, 92, 245, 0.16)',
              border: '1px solid rgba(54, 92, 245, 0.45)',
              borderRadius: '14px',
              padding: '14px 16px',
              color: '#FFFFFF',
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
            <SearchOutlined /> Search Drops
          </button>
        </div>

        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '16px' }}>
          <Button
            type="primary"
            size="large"
            block
            icon={<ShoppingOutlined />}
            onClick={() => {
              setMobileMenuOpen(false);
              openDrawer();
            }}
            style={{ borderRadius: '999px', fontWeight: 700, height: '46px' }}
          >
            Open Bag ({cartCount})
          </Button>
          <Text
            style={{
              display: 'block',
              textAlign: 'center',
              color: 'rgba(255, 255, 255, 0.5)',
              fontSize: '11px',
              marginTop: '12px',
            }}
          >
            EST. 2026 • INSTANT UPI CHECKOUT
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
                color: '#CCFF00',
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
            prefix={<SearchOutlined style={{ color: '#8FA8FF' }} />}
            placeholder="Search by tee name, boxy, oversized, graphic..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            allowClear
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.07)',
              borderColor: 'rgba(255, 255, 255, 0.16)',
              color: '#FFFFFF',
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
                  <span style={{ color: 'rgba(255,255,255,0.6)' }}>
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
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      color: '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={product.images?.[0] || 'https://via.placeholder.com/52x62?text=Tee'}
                      alt={product.title}
                      style={{
                        width: '48px',
                        height: '58px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Text strong style={{ color: '#FFFFFF', display: 'block', fontSize: '14px' }}>
                        {product.title}
                      </Text>
                      <Text style={{ color: 'rgba(255,255,255,0.58)', fontSize: '12px' }}>
                        {product.category || 'T-Shirt'}
                      </Text>
                    </div>
                    <Text strong style={{ color: '#CCFF00', fontSize: '15px', flexShrink: 0 }}>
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
