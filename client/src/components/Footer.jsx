import { useState } from 'react';
import { Button, Divider, Modal, Space, Typography } from 'antd';
import { Link } from 'react-router-dom';

const { Text, Paragraph } = Typography;

const POLICIES = {
  contact: {
    title: 'Contact Us',
    content: (
      <Space direction="vertical" size="small">
        <Paragraph style={{ marginBottom: 4 }}>
          Need help with sizing, an existing order, or UPI payment verification? Reach out directly:
        </Paragraph>
        <Text strong>WhatsApp Support: +91 98765 43210</Text>
        <Text>Email: support@rawthread.in</Text>
        <Text type="secondary">Support Hours: Mon–Sat, 10:00 AM – 7:00 PM IST</Text>
      </Space>
    ),
  },
  shipping: {
    title: 'Shipping Policy',
    content: (
      <Space direction="vertical" size="small">
        <Paragraph style={{ marginBottom: 4 }}>
          All orders are dispatched within 24–48 hours once your UPI payment UTR is verified.
        </Paragraph>
        <Text>• Metro Cities: 2–4 business days</Text>
        <Text>• Rest of India: 4–7 business days</Text>
        <Text>• Free shipping on all prepaid UPI orders across India.</Text>
      </Space>
    ),
  },
  returns: {
    title: 'Returns & Exchange Policy',
    content: (
      <Space direction="vertical" size="small">
        <Paragraph style={{ marginBottom: 4 }}>
          Easy 7-day size exchange or return for unworn tees with original tags intact.
        </Paragraph>
        <Text>• Record a brief unboxing video for damaged or wrong-item claims.</Text>
        <Text>• Message us on WhatsApp with your Order ID (e.g., TS-1001) to initiate an exchange.</Text>
      </Space>
    ),
  },
};

export default function Footer() {
  const [activeModal, setActiveModal] = useState(null);
  const policy = activeModal ? POLICIES[activeModal] : null;

  return (
    <footer
      style={{
        backgroundColor: '#0B0B0D',
        color: '#FFFFFF',
        padding: '48px 0 30px',
        marginTop: 'auto',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="page-container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '24px',
          }}
        >
          <div style={{ maxWidth: '360px' }}>
            <div
              className="font-display"
              style={{
                fontWeight: 800,
                fontSize: '20px',
                letterSpacing: '0.08em',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span>RAWTHREAD</span>
              <span
                style={{
                  backgroundColor: '#CCFF00',
                  color: '#0B0B0D',
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: '999px',
                }}
              >
                240 GSM
              </span>
            </div>
            <Text style={{ color: 'rgba(255, 255, 255, 0.68)', fontSize: '14px', lineHeight: 1.65 }}>
              Heavyweight 240 GSM combed cotton streetwear tees engineered for everyday drape, enzyme-washed softness, and zero-login UPI drops.
            </Text>
          </div>

          <Space size="middle" wrap>
            <Link
              to="/track-order"
              style={{
                color: '#CCFF00',
                paddingInline: '10px',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '14px',
              }}
            >
              Track Order
            </Link>
            <Button
              type="text"
              onClick={() => setActiveModal('contact')}
              style={{ color: '#FFFFFF', paddingInline: '10px', fontWeight: 600 }}
            >
              Contact
            </Button>
            <Button
              type="text"
              onClick={() => setActiveModal('shipping')}
              style={{ color: '#FFFFFF', paddingInline: '10px', fontWeight: 600 }}
            >
              Shipping
            </Button>
            <Button
              type="text"
              onClick={() => setActiveModal('returns')}
              style={{ color: '#FFFFFF', paddingInline: '10px', fontWeight: 600 }}
            >
              Returns
            </Button>
          </Space>
        </div>

        <Divider style={{ borderColor: 'rgba(255, 255, 255, 0.1)', margin: '28px 0 18px' }} />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <Text style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '13px' }}>
            © {new Date().getFullYear()} RAWTHREAD Men&apos;s Streetwear. All rights reserved.
          </Text>
          <Link
            to="/admin"
            style={{
              color: 'rgba(255, 255, 255, 0.42)',
              fontSize: '12px',
              textDecoration: 'none',
            }}
          >
            Admin
          </Link>
        </div>
      </div>

      <Modal
        title={policy?.title}
        open={Boolean(activeModal)}
        onCancel={() => setActiveModal(null)}
        footer={[
          <Button key="close" type="primary" onClick={() => setActiveModal(null)}>
            Got it
          </Button>,
        ]}
      >
        {policy?.content}
      </Modal>
    </footer>
  );
}
