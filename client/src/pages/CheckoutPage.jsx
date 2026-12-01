import { useState } from 'react';
import { Button, Card, Divider, Empty, message, Space, Typography } from 'antd';
import { ArrowLeftOutlined, WhatsAppOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { openWhatsAppOrder } from '../utils/whatsappOrder';

const { Title, Text, Paragraph } = Typography;

export default function CheckoutPage() {
  const { cartItems, cartTotal } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleWhatsAppCheckout = async () => {
    setSubmitting(true);
    try {
      const result = await openWhatsAppOrder(cartItems, cartTotal);
      if (result?.orderId) {
        message.success(`Order Ref #${result.orderId} created — opening WhatsApp!`);
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Unable to start WhatsApp order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="page-container" style={{ paddingBlock: '56px' }}>
        <Card style={{ textAlign: 'center', padding: '48px 16px', borderRadius: '20px' }}>
          <Empty description="Your bag is empty. Add a T-shirt before placing an order.">
            <Button type="primary" onClick={() => navigate('/')} style={{ borderRadius: '10px' }}>
              Browse Collection
            </Button>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="stone-textured-bg" style={{ paddingBlock: '36px 72px' }}>
      <div className="page-container" style={{ maxWidth: '680px' }}>
        <Card
          style={{
            borderRadius: '24px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 16px 40px rgba(15, 23, 42, 0.06)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              backgroundColor: '#F0F4FF',
              border: '1px solid #C7D2FE',
              color: '#0B1E5B',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              padding: '4px 12px',
              borderRadius: '999px',
              marginBottom: '14px',
            }}
          >
            INSTANT WHATSAPP ORDER
          </span>

          <Title level={1} style={{ marginTop: 0, marginBottom: '8px', fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
            Confirm Your Bag on WhatsApp
          </Title>
          <Paragraph type="secondary" style={{ marginBottom: '22px' }}>
            Zero forms or sign-ups. Click below to launch WhatsApp with your selected tees, sizes, and total pre-filled so we can confirm your delivery address and payment right in chat.
          </Paragraph>

          <Space direction="vertical" size={14} style={{ width: '100%' }}>
            {cartItems.map((item) => (
              <div
                key={`${item.productId}_${item.size}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  <img
                    src={resolveImageUrl(item.image, { width: 240 })}
                    alt={item.title}
                    width={52}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PLACEHOLDER_IMAGE;
                    }}
                    style={{
                      width: '52px',
                      height: '64px',
                      objectFit: 'cover',
                      borderRadius: '10px',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <Text strong style={{ display: 'block', fontSize: '14px' }}>
                      {item.title}
                    </Text>
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      Size {item.size} × {item.quantity}
                    </Text>
                  </div>
                </div>
                <Text strong style={{ flexShrink: 0 }}>
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </Text>
              </div>
            ))}
          </Space>

          <Divider />

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <Text type="secondary">Express Shipping</Text>
            <Text strong style={{ color: '#188038' }}>
              FREE
            </Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
            <Text strong style={{ fontSize: '17px', color: '#0F172A' }}>
              Total Amount
            </Text>
            <Text strong style={{ fontSize: '22px', color: '#0F172A' }}>
              ₹{cartTotal.toLocaleString('en-IN')}
            </Text>
          </div>

          <Button
            type="primary"
            size="large"
            block
            loading={submitting}
            icon={<WhatsAppOutlined />}
            onClick={handleWhatsAppCheckout}
            className="tactile-btn"
            style={{
              height: '54px',
              fontSize: '16px',
              fontWeight: 800,
              borderRadius: '14px',
              backgroundColor: '#0B1E5B',
              borderColor: '#0B1E5B',
              color: '#FFFFFF',
              marginBottom: '12px',
            }}
          >
            Order on WhatsApp →
          </Button>

          <Button
            type="link"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/cart')}
            style={{ paddingLeft: 0, color: '#0F172A', fontWeight: 700 }}
          >
            Back to Bag
          </Button>
        </Card>
      </div>
    </div>
  );
}
