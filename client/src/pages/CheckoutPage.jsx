import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Form,
  Input,
  message,
  Result,
  Row,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  CheckCircleFilled,
  CheckCircleOutlined,
  CheckOutlined,
  CopyOutlined,
  LockOutlined,
  MobileOutlined,
  QrcodeOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';

const { Title, Text, Paragraph } = Typography;

function CheckoutProgress({ currentStep }) {
  const steps = [
    { num: 1, label: 'Cart' },
    { num: 2, label: 'Delivery & UPI' },
    { num: 3, label: 'Confirmed' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        marginBottom: '28px',
        flexWrap: 'wrap',
      }}
      aria-label="Checkout progress"
    >
      {steps.map((step, index) => {
        const isCompleted = currentStep > step.num;
        const isActive = currentStep === step.num;

        return (
          <div key={step.num} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 800,
                  backgroundColor: isCompleted
                    ? '#CCFF00'
                    : isActive
                    ? '#365CF5'
                    : '#E3E1DA',
                  color: isCompleted ? '#0B0B0D' : isActive ? '#FFFFFF' : '#595959',
                }}
              >
                {isCompleted ? <CheckOutlined /> : step.num}
              </span>
              <Text
                strong={isActive || isCompleted}
                style={{
                  fontSize: '13px',
                  color: isActive || isCompleted ? '#0B0B0D' : '#6E6E6E',
                }}
              >
                {step.label}
              </Text>
            </div>
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                style={{
                  width: '32px',
                  height: '2px',
                  backgroundColor: isCompleted ? '#365CF5' : '#D9D6CD',
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function CheckoutPage() {
  const { cartItems, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [upiConfig, setUpiConfig] = useState({ merchantUpiId: '', merchantName: 'TShirtStore' });
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchUpiConfig = async () => {
      try {
        const { data } = await api.get('/config/upi');
        if (active && data) {
          setUpiConfig({
            merchantUpiId: data.merchantUpiId || '',
            merchantName: data.merchantName || 'TShirtStore',
          });
        }
      } catch {
        // Fallback handled in UI
      }
    };
    fetchUpiConfig();
    return () => {
      active = false;
    };
  }, []);

  const handleCopyUpi = async () => {
    if (!upiConfig.merchantUpiId) return;
    try {
      await navigator.clipboard.writeText(upiConfig.merchantUpiId);
      setCopiedUpi(true);
      message.success('UPI ID copied to clipboard!');
      setTimeout(() => setCopiedUpi(false), 2200);
    } catch {
      message.info(`UPI ID: ${upiConfig.merchantUpiId}`);
    }
  };

  const upiPayUrl = upiConfig.merchantUpiId
    ? `upi://pay?pa=${encodeURIComponent(upiConfig.merchantUpiId)}&pn=${encodeURIComponent(
        upiConfig.merchantName
      )}&am=${cartTotal}&cu=INR`
    : '#';

  const handlePlaceOrder = async (values) => {
    if (cartItems.length === 0) {
      message.error('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: values.customerName,
        phone: values.phone,
        shippingAddress: {
          street: values.street,
          city: values.city,
          state: values.state,
          pincode: values.pincode,
        },
        items: cartItems.map((item) => ({
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
        })),
        upiTransactionId: values.upiTransactionId,
      };

      const { data } = await api.post('/orders', payload);
      clearCart();
      setPlacedOrder(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      message.error(
        err.response?.data?.message || 'Could not place order. Please check details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    const itemsText = (placedOrder.items || [])
      .map((i) => `• ${i.title} (Size ${i.size}) x${i.quantity} - ₹${i.price * i.quantity}`)
      .join('\n');

    const whatsappText = [
      `Hi ${upiConfig.merchantName}! I just placed an order.`,
      `Order ID: ${placedOrder.orderId}`,
      `Name: ${placedOrder.customerName}`,
      `Phone: ${placedOrder.phone}`,
      `Items:\n${itemsText}`,
      `Total Paid: ₹${placedOrder.totalAmount}`,
      `UPI UTR: ${placedOrder.upiTransactionId}`,
      `Address: ${placedOrder.shippingAddress?.street}, ${placedOrder.shippingAddress?.city}, ${placedOrder.shippingAddress?.state} - ${placedOrder.shippingAddress?.pincode}`,
    ].join('\n');

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

    return (
      <div className="stone-textured-bg" style={{ paddingBlock: '36px 72px' }}>
        <div className="page-container" style={{ maxWidth: '780px' }}>
          <CheckoutProgress currentStep={3} />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card
              style={{
                borderRadius: '24px',
                border: '1px solid #E3E1DA',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  backgroundColor: '#0B0B0D',
                  color: '#FFFFFF',
                  borderRadius: '18px',
                  padding: '28px 20px',
                  marginBottom: '20px',
                  textAlign: 'center',
                }}
              >
                <span
                  style={{
                    backgroundColor: '#CCFF00',
                    color: '#0B0B0D',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '4px 12px',
                    borderRadius: '999px',
                    letterSpacing: '0.08em',
                  }}
                >
                  DROP SECURED
                </span>
                <Result
                  status="success"
                  icon={<CheckCircleFilled style={{ color: '#CCFF00', fontSize: '56px' }} />}
                  title={
                    <span style={{ color: '#FFFFFF', fontFamily: "'Syne', sans-serif", fontWeight: 800 }}>
                      Order Confirmed! #{placedOrder.orderId}
                    </span>
                  }
                  subTitle={
                    <span style={{ color: 'rgba(255,255,255,0.75)' }}>
                      Thank you for shopping with RAWTHREAD. We are verifying your UPI transaction and will dispatch within 48 hours.
                    </span>
                  }
                  extra={[
                    <Button
                      key="whatsapp"
                      type="primary"
                      size="large"
                      icon={<WhatsAppOutlined />}
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: '#25D366',
                        borderColor: '#25D366',
                        color: '#0B0B0D',
                        fontWeight: 800,
                        borderRadius: '12px',
                        height: '46px',
                      }}
                    >
                      Send Order on WhatsApp
                    </Button>,
                    <Button
                      key="shop"
                      size="large"
                      onClick={() => navigate('/')}
                      style={{ borderRadius: '12px', height: '46px' }}
                    >
                      Continue Shopping
                    </Button>,
                  ]}
                  style={{ padding: '12px 0 0' }}
                />
              </div>

              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <Text type="secondary">Order ID</Text>
                  <Text strong>{placedOrder.orderId}</Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <Text type="secondary">UPI Reference (UTR)</Text>
                  <Text code>{placedOrder.upiTransactionId}</Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <Text type="secondary">Payment Status</Text>
                  <Tag color="gold">{placedOrder.paymentStatus}</Tag>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <Text type="secondary">Delivery To</Text>
                  <Text style={{ textAlign: 'right' }}>
                    {placedOrder.customerName} ({placedOrder.phone})
                    <br />
                    {placedOrder.shippingAddress?.street}, {placedOrder.shippingAddress?.city},{' '}
                    {placedOrder.shippingAddress?.state} - {placedOrder.shippingAddress?.pincode}
                  </Text>
                </div>

                <Divider style={{ marginBlock: '10px' }} />

                <Text strong>Items Ordered</Text>
                {(placedOrder.items || []).map((item, idx) => (
                  <div
                    key={`${item.productId}_${item.size}_${idx}`}
                    style={{ display: 'flex', justifyContent: 'space-between' }}
                  >
                    <Text>
                      {item.title} (Size {item.size}) × {item.quantity}
                    </Text>
                    <Text strong>₹{(item.price * item.quantity).toLocaleString('en-IN')}</Text>
                  </div>
                ))}

                <Divider style={{ marginBlock: '10px' }} />

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text strong style={{ fontSize: '16px' }}>
                    Total Paid
                  </Text>
                  <Text strong style={{ fontSize: '20px', color: '#365CF5' }}>
                    ₹{Number(placedOrder.totalAmount).toLocaleString('en-IN')}
                  </Text>
                </div>
              </Space>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="page-container" style={{ paddingBlock: '56px' }}>
        <Card style={{ textAlign: 'center', padding: '48px 16px', borderRadius: '20px' }}>
          <Empty description="Your cart is empty. Add a T-shirt before checking out.">
            <Button type="primary" onClick={() => navigate('/')} style={{ borderRadius: '10px' }}>
              Browse Collection
            </Button>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="stone-textured-bg" style={{ paddingBlock: '32px 72px' }}>
      <div className="page-container">
        <CheckoutProgress currentStep={2} />

        <div style={{ marginBottom: '24px' }}>
          <Title level={1} style={{ marginTop: 0, marginBottom: '6px', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
            Guest Checkout
          </Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>
            Zero sign-up required. Enter your address, pay via UPI, and confirm with your 12-digit UTR.
          </Paragraph>
        </div>

        <Row gutter={[28, 24]} align="top">
          <Col xs={24} lg={15}>
            <Form
              form={form}
              layout="vertical"
              onFinish={handlePlaceOrder}
              validateTrigger={['onBlur', 'onSubmit']}
              requiredMark="optional"
            >
              {/* 1. Delivery Address */}
              <Card
                title="1. Delivery Address"
                style={{ borderRadius: '20px', border: '1px solid #E3E1DA', marginBottom: '22px' }}
              >
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Full Name"
                      name="customerName"
                      rules={[{ required: true, message: 'Please enter your full name.' }]}
                    >
                      <Input size="large" placeholder="e.g. Arjun Mehta" autoComplete="name" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="WhatsApp Phone Number"
                      name="phone"
                      rules={[
                        { required: true, message: 'Please enter your WhatsApp phone number.' },
                        {
                          pattern: /^[+\d\s-]{10,15}$/,
                          message: 'Enter a valid 10-digit mobile number.',
                        },
                      ]}
                    >
                      <Input
                        size="large"
                        type="tel"
                        inputMode="tel"
                        placeholder="e.g. 9876543210"
                        autoComplete="tel"
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  label="Street Address / Flat & Landmark"
                  name="street"
                  rules={[{ required: true, message: 'Please enter your street address.' }]}
                >
                  <Input.TextArea
                    rows={2}
                    placeholder="House/Flat No, Building, Street, Area"
                    autoComplete="street-address"
                  />
                </Form.Item>

                <Row gutter={16}>
                  <Col xs={24} sm={8}>
                    <Form.Item
                      label="City"
                      name="city"
                      rules={[{ required: true, message: 'Enter city.' }]}
                    >
                      <Input size="large" placeholder="Mumbai" autoComplete="address-level2" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item
                      label="State"
                      name="state"
                      rules={[{ required: true, message: 'Enter state.' }]}
                    >
                      <Input size="large" placeholder="Maharashtra" autoComplete="address-level1" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item
                      label="Pincode"
                      name="pincode"
                      rules={[
                        { required: true, message: 'Enter 6-digit pincode.' },
                        { pattern: /^\d{6}$/, message: 'Pincode must be 6 digits.' },
                      ]}
                    >
                      <Input
                        size="large"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="400001"
                        autoComplete="postal-code"
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </Card>

              {/* 2. Sleek Dark/Cobalt UPI Payment Card */}
              <Card
                title="2. Instant UPI Payment"
                style={{ borderRadius: '20px', border: '1px solid #E3E1DA' }}
              >
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: '18px', borderRadius: '12px' }}
                  message={
                    <Text strong>
                      Total Payable: ₹{cartTotal.toLocaleString('en-IN')}
                    </Text>
                  }
                  description="Tap 'Pay via UPI App' on mobile (GPay, PhonePe, Paytm) or copy our Merchant UPI ID, complete payment, and paste your 12-digit UTR below."
                />

                <div
                  style={{
                    background: 'linear-gradient(135deg, #0B0B0D 0%, #152154 100%)',
                    border: '1px solid rgba(54, 92, 245, 0.45)',
                    borderRadius: '18px',
                    padding: '20px',
                    marginBottom: '20px',
                    color: '#FFFFFF',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '14px',
                          backgroundColor: '#FFFFFF',
                          color: '#0B0B0D',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '28px',
                          flexShrink: 0,
                        }}
                      >
                        <QrcodeOutlined />
                      </div>
                      <div>
                        <Text
                          style={{
                            color: '#CCFF00',
                            fontSize: '11px',
                            fontWeight: 800,
                            letterSpacing: '0.07em',
                            display: 'block',
                          }}
                        >
                          MERCHANT UPI ({upiConfig.merchantName})
                        </Text>
                        <Text
                          strong
                          style={{
                            color: '#FFFFFF',
                            fontSize: '18px',
                            fontFamily: 'monospace',
                          }}
                        >
                          {upiConfig.merchantUpiId || 'Loading UPI ID...'}
                        </Text>
                      </div>
                    </div>

                    <Space wrap>
                      <motion.div whileTap={{ scale: 0.95 }}>
                        <Button
                          icon={copiedUpi ? <CheckOutlined /> : <CopyOutlined />}
                          onClick={handleCopyUpi}
                          disabled={!upiConfig.merchantUpiId}
                          style={{
                            borderRadius: '10px',
                            fontWeight: 700,
                            backgroundColor: copiedUpi ? '#CCFF00' : 'rgba(255,255,255,0.12)',
                            borderColor: copiedUpi ? '#CCFF00' : 'rgba(255,255,255,0.2)',
                            color: copiedUpi ? '#0B0B0D' : '#FFFFFF',
                          }}
                        >
                          {copiedUpi ? 'Copied!' : 'Copy UPI ID'}
                        </Button>
                      </motion.div>
                      <motion.div whileTap={{ scale: 0.95 }}>
                        <Button
                          type="primary"
                          icon={<MobileOutlined />}
                          href={upiPayUrl}
                          disabled={!upiConfig.merchantUpiId}
                          style={{ fontWeight: 700, borderRadius: '10px' }}
                        >
                          Pay via UPI App
                        </Button>
                      </motion.div>
                    </Space>
                  </div>
                </div>

                <Form.Item
                  label="12-Digit UPI UTR / Transaction ID"
                  name="upiTransactionId"
                  extra="Found in your GPay / PhonePe / Paytm payment receipt under 'UPI Transaction ID' or 'UTR'."
                  rules={[
                    { required: true, message: 'Enter your 12-digit UPI UTR / Transaction ID.' },
                    {
                      pattern: /^[A-Za-z0-9]{12,30}$/,
                      message: 'Enter a valid 12-digit alphanumeric UTR / UPI reference.',
                    },
                  ]}
                >
                  <Input
                    size="large"
                    inputMode="numeric"
                    placeholder="e.g. 412345678901"
                    maxLength={30}
                  />
                </Form.Item>

                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    block
                    loading={submitting}
                    icon={<CheckCircleOutlined />}
                    style={{
                      height: '54px',
                      fontSize: '16px',
                      fontWeight: 700,
                      borderRadius: '14px',
                      marginTop: '8px',
                      boxShadow: '0 12px 26px rgba(54, 92, 245, 0.3)',
                    }}
                  >
                    Place Order (₹{cartTotal.toLocaleString('en-IN')})
                  </Button>
                </motion.div>

                <Text
                  type="secondary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    marginTop: '12px',
                    fontSize: '12px',
                  }}
                >
                  <LockOutlined /> Inventory locks immediately upon placing your order
                </Text>
              </Card>
            </Form>
          </Col>

          {/* Order Summary Sidebar */}
          <Col xs={24} lg={9}>
            <Card
              title="Order Summary"
              style={{
                borderRadius: '20px',
                border: '1px solid #E3E1DA',
                position: 'sticky',
                top: '88px',
              }}
            >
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
                        src={resolveImageUrl(item.image)}
                        alt={item.title}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = PLACEHOLDER_IMAGE;
                        }}
                        style={{
                          width: '52px',
                          height: '62px',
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
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text strong style={{ fontSize: '17px' }}>
                  Total Payable
                </Text>
                <Text strong style={{ fontSize: '22px', color: '#365CF5' }}>
                  ₹{cartTotal.toLocaleString('en-IN')}
                </Text>
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}
