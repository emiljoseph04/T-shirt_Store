import { useState } from 'react';
import { Button, Card, Col, Divider, Empty, message, Row, Space, Typography } from 'antd';
import {
  DeleteOutlined,
  MinusOutlined,
  PlusOutlined,
  ShoppingOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { openWhatsAppOrder } from '../utils/whatsappOrder';

const { Title, Text } = Typography;

export default function CartPage() {
  const { cartItems, updateQty, removeFromCart, cartTotal, cartCount } = useCart();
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
        <Card style={{ textAlign: 'center', padding: '48px 16px', borderRadius: '14px' }}>
          <Empty
            image={<ShoppingOutlined style={{ fontSize: '48px', color: '#8C8C8C' }} />}
            description={
              <Space direction="vertical" size={4}>
                <Text strong style={{ fontSize: '18px' }}>
                  Your cart is empty
                </Text>
                <Text type="secondary">Add a heavyweight tee to get started.</Text>
              </Space>
            }
          >
            <Button type="primary" size="large" onClick={() => navigate('/')} style={{ fontWeight: 600 }}>
              Shop T-Shirts
            </Button>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBlock: '32px 64px' }}>
      <Title level={1} style={{ marginTop: 0, marginBottom: '24px', fontSize: '28px' }}>
        Your Cart ({cartCount} {cartCount === 1 ? 'item' : 'items'})
      </Title>

      <Row gutter={[{ xs: 16, md: 28 }, { xs: 20, md: 24 }]} align="top">
        <Col xs={24} lg={16}>
          <Space direction="vertical" size={14} style={{ width: '100%' }}>
            {cartItems.map((item) => (
              <Card
                key={`${item.productId}_${item.size}`}
                style={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                styles={{ body: { padding: '16px' } }}
              >
                <div
                  style={{
                    display: 'flex',
                    gap: '16px',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Link to={`/product/${item.productId}`} style={{ flexShrink: 0 }}>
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
                        width: '84px',
                        height: '102px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        backgroundColor: '#F1F5F9',
                      }}
                    />
                  </Link>

                  <div style={{ flex: 1, minWidth: '170px' }}>
                    <Link
                      to={`/product/${item.productId}`}
                      style={{
                        color: '#0F172A',
                        fontWeight: 700,
                        fontSize: '16px',
                        textDecoration: 'none',
                        display: 'block',
                        marginBottom: '4px',
                      }}
                    >
                      {item.title}
                    </Link>
                    <Text type="secondary" style={{ display: 'block', marginBottom: '8px', fontSize: '13px' }}>
                      Size: <Text strong>{item.size}</Text> • ₹{Number(item.price).toLocaleString('en-IN')} each
                    </Text>

                    <Space size={8}>
                      <Button
                        size="small"
                        icon={<MinusOutlined />}
                        onClick={() => updateQty(item.productId, item.size, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        style={{ minWidth: '34px', height: '34px' }}
                      />
                      <Text strong style={{ minWidth: '24px', textAlign: 'center', display: 'inline-block' }}>
                        {item.quantity}
                      </Text>
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => updateQty(item.productId, item.size, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        style={{ minWidth: '34px', height: '34px' }}
                      />
                    </Space>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      gap: '12px',
                      marginLeft: 'auto',
                    }}
                  >
                    <Text strong style={{ fontSize: '17px' }}>
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </Text>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => removeFromCart(item.productId, item.size)}
                      aria-label={`Remove ${item.title} size ${item.size}`}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </Space>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            style={{
              borderRadius: '14px',
              border: '1px solid #E2E8F0',
              position: 'sticky',
              top: '84px',
            }}
          >
            <Title level={3} style={{ marginTop: 0, marginBottom: '16px', color: '#0F172A' }}>
              Order Summary
            </Title>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <Text type="secondary">Subtotal</Text>
              <Text strong>₹{cartTotal.toLocaleString('en-IN')}</Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <Text type="secondary">Shipping (WhatsApp Confirmed)</Text>
              <Text strong style={{ color: '#15803D' }}>
                FREE
              </Text>
            </div>

            <Divider style={{ margin: '14px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <Text strong style={{ fontSize: '17px', color: '#0F172A' }}>
                Total
              </Text>
              <Text strong style={{ fontSize: '20px', color: '#0F172A' }}>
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
                height: '48px',
                fontWeight: 800,
                borderRadius: '12px',
                backgroundColor: '#0B1E5B',
                borderColor: '#0B1E5B',
                color: '#FFFFFF',
              }}
            >
              Order on WhatsApp →
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
