import { useState } from 'react';
import { Button, Card, Form, Input, message, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const { Title, Text } = Typography;

export default function AdminLogin() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  if (localStorage.getItem('adminToken')) {
    return <Navigate to="/admin" replace />;
  }

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const { data } = await api.post('/admin/login', {
        email: values.email,
        password: values.password,
      });
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminEmail', data.admin?.email || values.email);
      message.success('Welcome back, Admin');
      navigate('/admin', { replace: true });
    } catch (err) {
      message.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="page-container"
      style={{
        paddingBlock: '56px 80px',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: '420px',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 14px 36px rgba(15, 23, 42, 0.06)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Title level={2} style={{ marginBottom: '4px', color: '#0F172A' }}>
            Admin Portal
          </Title>
          <Text type="secondary">Sign in to manage T-shirts, stock, and WhatsApp orders</Text>
        </div>

        <Form
          layout="vertical"
          onFinish={onFinish}
          validateTrigger={['onBlur', 'onSubmit']}
          requiredMark={false}
        >
          <Form.Item
            label="Admin Email"
            name="email"
            rules={[
              { required: true, message: 'Please enter admin email.' },
              { type: 'email', message: 'Enter a valid email address.' },
            ]}
          >
            <Input
              size="large"
              prefix={<MailOutlined />}
              type="email"
              autoComplete="email"
              placeholder="admin@tshirtstore.com"
            />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Please enter password.' }]}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined />}
              autoComplete="current-password"
              placeholder="Enter password"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
            style={{ height: '46px', fontWeight: 700, borderRadius: '8px', marginTop: '8px' }}
          >
            Sign In
          </Button>
        </Form>
      </Card>
    </div>
  );
}
