import { useState } from 'react';
import { Button, Divider, Drawer, Empty, message, Space, Typography } from 'antd';
import {
  DeleteOutlined,
  MinusOutlined,
  PlusOutlined,
  ShoppingOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { openWhatsAppOrder } from '../utils/whatsappOrder';

const { Text, Title } = Typography;

export default function CartDrawer() {
  const {
    cartItems,
    cartTotal,
    cartCount,
    drawerOpen,
    closeDrawer,
    updateQty,
    removeFromCart,
  } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleOrderOnWhatsApp = async () => {
    setSubmitting(true);
    try {
      const result = await openWhatsAppOrder(cartItems, cartTotal);
      if (result?.orderId) {
        message.success(`Order Ref #${result.orderId} created — opening WhatsApp!`);
      }
      closeDrawer();
    } catch (err) {
      message.error(err.response?.data?.message || 'Unable to start WhatsApp order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoToCartPage = () => {
    closeDrawer();
    navigate('/cart');
  };

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="font-display" style={{ fontSize: '18px', fontWeight: 800 }}>
            YOUR BAG
          </span>
          <span
            style={{
              backgroundColor: '#F0F4FF',
              border: '1px solid #C7D2FE',
              color: '#0B1E5B',
              borderRadius: '999px',
              padding: '2px 9px',
              fontSize: '12px',
              fontWeight: 800,
            }}
          >
            {cartCount}
          </span>
        </div>
      }
      placement="right"
      rootClassName="cart-drawer-shell"
      open={drawerOpen}
      onClose={closeDrawer}
      width={448}
      styles={{
        wrapper: { maxWidth: '100vw', height: '100dvh' },
        body: { padding: '16px 20px', backgroundColor: '#F8FAFC' },
        footer: { padding: '14px 20px', backgroundColor: '#FFFFFF', borderTop: '1px solid #E2E8F0' },
      }}
      footer={
        cartItems.length > 0 ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <Text type="secondary">Shipping (WhatsApp Confirmed)</Text>
              <Text strong style={{ color: '#15803D' }}>
                FREE
              </Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <Text strong style={{ fontSize: '16px', color: '#0F172A' }}>
                Subtotal
              </Text>
              <Title level={4} style={{ margin: 0, color: '#0F172A' }}>
                ₹{cartTotal.toLocaleString('en-IN')}
              </Title>
            </div>

            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <motion.div whileTap={{ scale: 0.98 }}>
                <Button
                  type="primary"
                  size="large"
                  block
                  loading={submitting}
                  icon={<WhatsAppOutlined />}
                  onClick={handleOrderOnWhatsApp}
                  className="tactile-btn"
                  style={{
                    height: '48px',
                    borderRadius: '12px',
                    fontWeight: 800,
                    backgroundColor: '#0B1E5B',
                    borderColor: '#0B1E5B',
                    color: '#FFFFFF',
                  }}
                >
                  Order on WhatsApp →
                </Button>
              </motion.div>
              <Button block onClick={handleGoToCartPage} style={{ borderRadius: '10px', height: '40px' }}>
                View Full Cart
              </Button>
            </Space>
          </div>
        ) : null
      }
    >
      {cartItems.length === 0 ? (
        <div style={{ paddingTop: '64px', textAlign: 'center' }}>
          <Empty
            image={<ShoppingOutlined style={{ fontSize: '48px', color: '#8C8C8C' }} />}
            description="Your bag is empty. Pick a drop to get started."
          >
            <Button
              type="primary"
              onClick={() => {
                closeDrawer();
                navigate('/');
              }}
              style={{ borderRadius: '10px', fontWeight: 600 }}
            >
              Browse Drops
            </Button>
          </Empty>
        </div>
      ) : (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <AnimatePresence initial={false}>
            {cartItems.map((item) => (
              <motion.div
                key={`${item.productId}_${item.size}`}
                layout
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.22 }}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '16px',
                  padding: '12px',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                <img
                  src={resolveImageUrl(item.image, { width: 240 })}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = PLACEHOLDER_IMAGE;
                  }}
                  style={{
                    width: '68px',
                    height: '84px',
                    objectFit: 'cover',
                    borderRadius: '10px',
                    backgroundColor: '#F1F5F9',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span className="cart-item-title-clamp">
                    {item.title}
                  </span>
                  <Text type="secondary" style={{ fontSize: '12px', display: 'block', margin: '4px 0 8px' }}>
                    Size <Text strong>{item.size}</Text> • ₹{Number(item.price).toLocaleString('en-IN')}
                  </Text>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <Space size={6} style={{ flexShrink: 0 }}>
                      <Button
                        size="small"
                        icon={<MinusOutlined />}
                        onClick={() => updateQty(item.productId, item.size, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        style={{ borderRadius: '8px' }}
                      />
                      <Text strong style={{ minWidth: '20px', textAlign: 'center', display: 'inline-block' }}>
                        {item.quantity}
                      </Text>
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => updateQty(item.productId, item.size, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        style={{ borderRadius: '8px' }}
                      />
                    </Space>

                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => removeFromCart(item.productId, item.size)}
                      aria-label={`Remove ${item.title}`}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <Divider style={{ marginBlock: '4px', opacity: 0 }} />
        </Space>
      )}
    </Drawer>
  );
}
