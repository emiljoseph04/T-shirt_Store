import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Space,
  Steps,
  Tag,
  Typography,
} from 'antd';
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseCircleFilled,
  CompassOutlined,
  DeliveredProcedureOutlined,
  SearchOutlined,
  ShoppingOutlined,
  TruckOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { STORE_WHATSAPP_NUMBER } from '../utils/whatsappOrder';

const { Title, Paragraph, Text } = Typography;

const getOrderStepIndex = (orderStatus) => {
  if (orderStatus === 'Delivered') return 2;
  if (orderStatus === 'Shipped') return 1;
  return 0;
};

export default function TrackOrderPage() {
  const [form] = Form.useForm();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  const lookupOrder = async (orderId, phone) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.post('/orders/track', { orderId, phone });
      setTrackedOrder(data);
    } catch (err) {
      setTrackedOrder(null);
      setErrorMsg(
        err.response?.data?.message || 'No order found with this Order ID and Phone Number'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qOrderId = searchParams.get('orderId');
    const qPhone = searchParams.get('phone');
    if (qOrderId) form.setFieldValue('orderId', qOrderId);
    if (qPhone) form.setFieldValue('phone', qPhone);
    if (qOrderId) {
      lookupOrder(qOrderId, qPhone || '');
    }
  }, [searchParams, form]);

  const onFinish = (values) => {
    lookupOrder(values.orderId, values.phone);
  };

  const whatsappSupportUrl = trackedOrder
    ? `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `Hi RAWTHREAD! I need help with my Order Ref: #${trackedOrder.orderId}.`
      )}`
    : `https://wa.me/${STORE_WHATSAPP_NUMBER}`;

  return (
    <div className="stone-textured-bg" style={{ minHeight: 'calc(100vh - 160px)' }}>
      {/* Dark Streetwear Header Strip */}
      <section
        style={{
          backgroundColor: '#0B0B0D',
          color: '#FFFFFF',
          padding: '44px 0 52px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-100px',
            right: '10%',
            width: '320px',
            height: '320px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(54, 92, 245, 0.32) 0%, transparent 70%)',
            filter: 'blur(32px)',
            pointerEvents: 'none',
          }}
        />
        <div className="page-container" style={{ position: 'relative', zIndex: 1 }}>
          <span
            style={{
              display: 'inline-block',
              backgroundColor: 'rgba(204, 255, 0, 0.14)',
              border: '1px solid rgba(204, 255, 0, 0.45)',
              color: '#CCFF00',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.1em',
              padding: '5px 12px',
              borderRadius: '999px',
              marginBottom: '14px',
            }}
          >
            LIVE ORDER STATUS
          </span>
          <Title
            level={1}
            style={{
              color: '#FFFFFF',
              margin: '0 0 10px',
              fontSize: 'clamp(1.85rem, 4vw, 2.8rem)',
            }}
          >
            TRACK YOUR DROP
          </Title>
          <Paragraph style={{ color: 'rgba(255,255,255,0.72)', margin: 0, maxWidth: '540px' }}>
            Enter your Order Ref (e.g. RT-1002) to check confirmation status and live dispatch progress.
          </Paragraph>
        </div>
      </section>

      {/* Lookup Form & Live Status Result */}
      <section className="page-container" style={{ paddingBlock: '36px 72px', maxWidth: '880px' }}>
        <Card
          style={{
            borderRadius: '22px',
            border: '1px solid #E3E1DA',
            marginBottom: '24px',
            boxShadow: '0 14px 36px rgba(11, 11, 13, 0.05)',
          }}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            validateTrigger={['onBlur', 'onSubmit']}
            requiredMark="optional"
          >
            <Row gutter={16} align="bottom">
              <Col xs={24} sm={9}>
                <Form.Item
                  label="Order ID"
                  name="orderId"
                  rules={[{ required: true, message: 'Enter your Order Ref (e.g. RT-1002).' }]}
                >
                  <Input
                    size="large"
                    placeholder="e.g. RT-1002"
                    prefix={<ShoppingOutlined style={{ color: '#8C8C8C' }} />}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={9}>
                <Form.Item
                  label="WhatsApp Phone (if provided)"
                  name="phone"
                >
                  <Input
                    size="large"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="Optional for #RT inquiries"
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={6}>
                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    block
                    loading={loading}
                    icon={<SearchOutlined />}
                    style={{ height: '42px', borderRadius: '10px', fontWeight: 700 }}
                  >
                    Track Order
                  </Button>
                </Form.Item>
              </Col>
            </Row>
          </Form>

          {errorMsg && (
            <Alert
              type="error"
              showIcon
              message={errorMsg}
              style={{ borderRadius: '12px', marginTop: '4px' }}
            />
          )}
        </Card>

        {trackedOrder && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <Card
              style={{
                borderRadius: '22px',
                border: '1px solid #E3E1DA',
              }}
            >
              {/* Top Meta Bar */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>
                    ORDER REFERENCE
                  </Text>
                  <Title level={3} style={{ margin: 0 }}>
                    #{trackedOrder.orderId}
                  </Title>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>
                    PLACED ON
                  </Text>
                  <Text strong>
                    {new Date(trackedOrder.createdAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </div>
              </div>

              {/* Order Status Specific Cards */}
              {trackedOrder.status === 'Cancelled' || trackedOrder.orderStatus === 'Cancelled' ? (
                <Alert
                  type="error"
                  showIcon
                  message="Order Cancelled"
                  description="This order was cancelled. Reach out on WhatsApp if you need any assistance."
                  style={{ borderRadius: '16px', marginBottom: '22px' }}
                />
              ) : null}

              {trackedOrder.status !== 'Cancelled' &&
                trackedOrder.orderStatus !== 'Cancelled' &&
                trackedOrder.paymentStatus === 'Failed' && (
                <div
                  style={{
                    backgroundColor: '#FFF2F0',
                    border: '1.5px solid #FF4D4F',
                    borderRadius: '16px',
                    padding: '20px',
                    marginBottom: '22px',
                  }}
                >
                  <Space align="start" size={12} style={{ width: '100%' }}>
                    <CloseCircleFilled style={{ color: '#CF1322', fontSize: '24px', marginTop: '2px' }} />
                    <div style={{ flex: 1 }}>
                      <Title level={4} style={{ color: '#CF1322', margin: '0 0 6px' }}>
                        Payment Verification Failed
                      </Title>
                      <Paragraph style={{ color: '#454545', marginBottom: '14px' }}>
                        We could not match the UPI Transaction ID (<Text code>{trackedOrder.upiTransactionId}</Text>) with our bank records. Your order is currently on hold.
                      </Paragraph>
                      <Button
                        type="primary"
                        size="large"
                        icon={<WhatsAppOutlined />}
                        href={whatsappSupportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          backgroundColor: '#25D366',
                          borderColor: '#25D366',
                          color: '#0B0B0D',
                          fontWeight: 800,
                          borderRadius: '12px',
                        }}
                      >
                        Message Store on WhatsApp
                      </Button>
                    </div>
                  </Space>
                </div>
              )}

              {trackedOrder.status !== 'Cancelled' &&
                trackedOrder.orderStatus !== 'Cancelled' &&
                (trackedOrder.status === 'Pending WhatsApp' ||
                  (trackedOrder.status !== 'Confirmed' &&
                    trackedOrder.paymentStatus === 'Pending Verification')) && (
                <div
                  style={{
                    backgroundColor: '#FFFBE6',
                    border: '1.5px solid #FAAD14',
                    borderRadius: '16px',
                    padding: '20px',
                    marginBottom: '22px',
                  }}
                >
                  <Space align="start" size={12}>
                    <ClockCircleOutlined style={{ color: '#D48806', fontSize: '24px', marginTop: '2px' }} />
                    <div>
                      <Title level={4} style={{ color: '#AD6800', margin: '0 0 6px' }}>
                        Pending WhatsApp Confirmation
                      </Title>
                      <Paragraph style={{ color: '#595959', margin: 0 }}>
                        Your inquiry (<Text code>#{trackedOrder.orderId}</Text>) has been logged. Send your WhatsApp message to +91 97456 17821 to confirm size availability, delivery address, and payment.
                      </Paragraph>
                    </div>
                  </Space>
                </div>
              )}

              {trackedOrder.status !== 'Cancelled' &&
                trackedOrder.orderStatus !== 'Cancelled' &&
                (trackedOrder.status === 'Confirmed' || trackedOrder.paymentStatus === 'Verified') && (
                <div
                  style={{
                    backgroundColor: '#F6FFED',
                    border: '1.5px solid #52C41A',
                    borderRadius: '16px',
                    padding: '22px 20px',
                    marginBottom: '22px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '20px',
                    }}
                  >
                    <Space>
                      <CheckCircleFilled style={{ color: '#389E0D', fontSize: '22px' }} />
                      <Text strong style={{ fontSize: '16px', color: '#237804' }}>
                        Order Confirmed
                      </Text>
                    </Space>
                    <Tag color="green" style={{ fontWeight: 700, borderRadius: '999px', paddingInline: 12 }}>
                      {trackedOrder.orderStatus}
                    </Tag>
                  </div>

                  {trackedOrder.orderStatus === 'Cancelled' ? (
                    <Alert
                      type="warning"
                      showIcon
                      message="This order has been cancelled."
                    />
                  ) : (
                    <Steps
                      current={getOrderStepIndex(trackedOrder.orderStatus)}
                      responsive
                      items={[
                        {
                          title: 'Order Confirmed',
                          description: 'Payment verified & packing',
                          icon: <CheckCircleFilled />,
                        },
                        {
                          title: 'Shipped',
                          description: 'In transit with courier',
                          icon: <TruckOutlined />,
                        },
                        {
                          title: 'Delivered',
                          description: 'Handed over to you',
                          icon: <DeliveredProcedureOutlined />,
                        },
                      ]}
                    />
                  )}

                  {trackedOrder.trackingNote && (
                    <div
                      style={{
                        marginTop: '18px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #D9F7BE',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <Space>
                        <CompassOutlined style={{ color: '#365CF5' }} />
                        <Text strong>Courier &amp; Tracking:</Text>
                      </Space>
                      <Text code copyable style={{ fontSize: '14px' }}>
                        {trackedOrder.trackingNote}
                      </Text>
                    </div>
                  )}
                </div>
              )}

              <Divider style={{ marginBlock: '18px' }} />

              {/* Ordered Items Summary */}
              <Text strong style={{ display: 'block', marginBottom: '12px', fontSize: '15px' }}>
                Order Summary
              </Text>
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                {(trackedOrder.items || []).map((item, idx) => (
                  <div
                    key={`${item.productId}_${item.size}_${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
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
                          width: '46px',
                          height: '56px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <Text strong style={{ display: 'block' }}>
                          {item.title}
                        </Text>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          Size {item.size} × {item.quantity}
                        </Text>
                      </div>
                    </div>
                    <Text strong>₹{(item.price * item.quantity).toLocaleString('en-IN')}</Text>
                  </div>
                ))}
              </Space>

              <Divider style={{ marginBlock: '16px' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <Text type="secondary">
                  UPI UTR: <Text code>{trackedOrder.upiTransactionId}</Text>
                </Text>
                <Text strong style={{ fontSize: '18px', color: '#365CF5' }}>
                  Total Paid: ₹{Number(trackedOrder.totalAmount).toLocaleString('en-IN')}
                </Text>
              </div>
            </Card>
          </motion.div>
        )}

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <Link to="/" style={{ color: '#151515', fontWeight: 700, textDecoration: 'none' }}>
            ← Back to RAWTHREAD Drops
          </Link>
        </div>
      </section>
    </div>
  );
}
