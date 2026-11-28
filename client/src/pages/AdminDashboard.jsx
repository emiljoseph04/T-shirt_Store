import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  LogoutOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
  ShoppingOutlined,
  SkinOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';

const { Title, Text } = Typography;

const PAYMENT_STATUS_COLORS = {
  'Pending Verification': 'gold',
  Verified: 'green',
  Failed: 'red',
};

const ORDER_STATUS_COLORS = {
  Processing: 'blue',
  Shipped: 'cyan',
  Delivered: 'green',
  Cancelled: 'default',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [addForm] = Form.useForm();
  const [editForm] = Form.useForm();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [fileList, setFileList] = useState([]);

  const [editingProduct, setEditingProduct] = useState(null);
  const [keptExistingImages, setKeptExistingImages] = useState([]);
  const [editFileList, setEditFileList] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [trackingDrafts, setTrackingDrafts] = useState({});

  const handleLogout = useCallback(() => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminEmail');
    navigate('/admin/login', { replace: true });
  }, [navigate]);

  const handleAuthError = useCallback(
    (err) => {
      if (err.response?.status === 401 || err.response?.status === 403) {
        message.error('Session expired. Please sign in again.');
        handleLogout();
        return true;
      }
      return false;
    },
    [handleLogout]
  );

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get('/products');
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error('Failed to fetch products');
      }
    } finally {
      setLoadingProducts(false);
    }
  }, [handleAuthError]);

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const { data } = await api.get('/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error('Failed to fetch orders');
      }
    } finally {
      setLoadingOrders(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, [fetchProducts, fetchOrders]);

  const handleCreateProduct = async (values) => {
    if (fileList.length === 0) {
      message.warning('Please upload at least one product image.');
      return;
    }

    setCreatingProduct(true);
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('price', String(values.price));
      formData.append('description', values.description);
      formData.append('category', values.category || 'T-Shirt');

      const variants = [
        { size: 'S', stock: Number(values.stockS || 0) },
        { size: 'M', stock: Number(values.stockM || 0) },
        { size: 'L', stock: Number(values.stockL || 0) },
        { size: 'XL', stock: Number(values.stockXL || 0) },
      ];
      formData.append('variants', JSON.stringify(variants));

      fileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      await api.post('/products', formData);

      message.success('T-Shirt added to catalog!');
      addForm.resetFields();
      setFileList([]);
      fetchProducts();
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to add product');
      }
    } finally {
      setCreatingProduct(false);
    }
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setKeptExistingImages(Array.isArray(product.images) ? [...product.images] : []);
    setEditFileList([]);

    const getStock = (size) => product.variants?.find((v) => v.size === size)?.stock ?? 0;
    editForm.setFieldsValue({
      title: product.title,
      price: product.price,
      category: product.category || 'T-Shirt',
      description: product.description,
      stockS: getStock('S'),
      stockM: getStock('M'),
      stockL: getStock('L'),
      stockXL: getStock('XL'),
    });
  };

  const closeEditModal = () => {
    setEditingProduct(null);
    setKeptExistingImages([]);
    setEditFileList([]);
  };

  const handleRemoveExistingImage = (urlToRemove) => {
    setKeptExistingImages((prev) => prev.filter((url) => url !== urlToRemove));
  };

  const handleSaveEdit = async (values) => {
    if (!editingProduct) return;

    if (keptExistingImages.length + editFileList.length === 0) {
      message.warning('Product must have at least one image. Keep an existing photo or upload a new one.');
      return;
    }

    setSavingEdit(true);
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('price', String(values.price));
      formData.append('category', values.category || 'T-Shirt');
      formData.append('description', values.description);

      const variants = [
        { size: 'S', stock: Number(values.stockS || 0) },
        { size: 'M', stock: Number(values.stockM || 0) },
        { size: 'L', stock: Number(values.stockL || 0) },
        { size: 'XL', stock: Number(values.stockXL || 0) },
      ];
      formData.append('variants', JSON.stringify(variants));
      formData.append('existingImages', JSON.stringify(keptExistingImages));

      editFileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      await api.put(`/products/${editingProduct._id}`, formData);

      message.success('Product updated with new details & images!');
      closeEditModal();
      fetchProducts();
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to update product');
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await api.delete(`/products/${productId}`);
      message.success('Product deleted');
      setProducts((prev) => prev.filter((p) => p._id !== productId));
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to delete product');
      }
    }
  };

  const handleUpdateOrderStatus = async (orderId, updates) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, updates);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data : o)));
      message.success(`Order ${data.orderId} updated`);
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to update order status');
      }
    }
  };

  const buildCustomerWhatsAppUrl = (record) => {
    const rawDigits = String(record.phone || '').replace(/\D/g, '');
    const waPhone =
      rawDigits.length === 10
        ? `91${rawDigits}`
        : rawDigits.startsWith('91')
        ? rawDigits
        : `91${rawDigits}`;

    const note = (trackingDrafts[record._id] ?? record.trackingNote ?? '').trim();

    let text;
    if (record.paymentStatus === 'Failed') {
      text = `Hi ${record.customerName}, your RAWTHREAD order ${record.orderId} is on hold because the UPI Transaction ID (${record.upiTransactionId}) could not be verified. Please reply here with your correct 12-digit UTR or payment screenshot.`;
    } else if (record.orderStatus === 'Shipped') {
      text = `Hi ${record.customerName}, great news! Your RAWTHREAD order ${record.orderId} has been shipped.${note ? ` ${note}` : ''}`;
    } else {
      text = `Hi ${record.customerName}, your RAWTHREAD order ${record.orderId} payment is verified and is now being processed!`;
    }

    return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
  };

  const productColumns = [
    {
      title: 'Photo',
      dataIndex: 'images',
      key: 'photo',
      width: 90,
      render: (images, record) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <img
            src={resolveImageUrl(images?.[0])}
            alt={record.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
            style={{ width: '52px', height: '64px', objectFit: 'cover', borderRadius: '6px' }}
          />
          {images?.length > 1 && (
            <Tag style={{ margin: 0, fontSize: '11px' }}>+{images.length - 1}</Tag>
          )}
        </div>
      ),
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <div>
          <Text strong style={{ display: 'block' }}>{text}</Text>
          <Text type="secondary" style={{ fontSize: '12px' }}>{record.category || 'T-Shirt'}</Text>
        </div>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (price) => <Text strong>₹{Number(price).toLocaleString('en-IN')}</Text>,
    },
    {
      title: 'Size Stock',
      dataIndex: 'variants',
      key: 'variants',
      render: (variants) => (
        <Space size={4} wrap>
          {(variants || []).map((v) => (
            <Tag key={v.size} color={v.stock > 0 ? 'blue' : 'default'}>
              {v.size}: {v.stock}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space size="small">
          <Button icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Edit Product
          </Button>
          <Popconfirm
            title="Delete this T-shirt?"
            description="This permanently removes the product from your storefront."
            onConfirm={() => handleDeleteProduct(record._id)}
            okText="Delete"
            okButtonProps={{ danger: true }}
          >
            <Button danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const orderColumns = [
    {
      title: 'Order ID',
      dataIndex: 'orderId',
      key: 'orderId',
      render: (id) => <Text strong>{id}</Text>,
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (dt) => (
        <Text type="secondary" style={{ fontSize: '13px' }}>
          {new Date(dt).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, r) => (
        <div>
          <Text strong style={{ display: 'block' }}>
            {r.customerName}
          </Text>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {r.phone}
          </Text>
        </div>
      ),
    },
    {
      title: 'Shipping Address',
      dataIndex: 'shippingAddress',
      key: 'shippingAddress',
      render: (addr) =>
        addr ? (
          <Text style={{ fontSize: '13px' }}>
            {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
          </Text>
        ) : null,
    },
    {
      title: 'Items',
      dataIndex: 'items',
      key: 'items',
      render: (items) => (
        <Space direction="vertical" size={2}>
          {(items || []).map((item, idx) => (
            <Text key={idx} style={{ fontSize: '13px' }}>
              {item.title} ({item.size}) × {item.quantity}
            </Text>
          ))}
        </Space>
      ),
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amt) => <Text strong>₹{Number(amt).toLocaleString('en-IN')}</Text>,
    },
    {
      title: 'UPI UTR',
      dataIndex: 'upiTransactionId',
      key: 'upiTransactionId',
      render: (utr) => (
        <Text code copyable>
          {utr}
        </Text>
      ),
    },
    {
      title: 'Payment Status',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      render: (status, record) => (
        <Space direction="vertical" size={4}>
          <Tag color={PAYMENT_STATUS_COLORS[status] || 'default'}>{status}</Tag>
          <Select
            size="small"
            value={status}
            style={{ width: 170 }}
            onChange={(val) => handleUpdateOrderStatus(record._id, { paymentStatus: val })}
            options={[
              { value: 'Pending Verification', label: 'Pending Verification' },
              { value: 'Verified', label: 'Verified' },
              { value: 'Failed', label: 'Failed' },
            ]}
          />
        </Space>
      ),
    },
    {
      title: 'Order Status',
      dataIndex: 'orderStatus',
      key: 'orderStatus',
      render: (status, record) => (
        <Space direction="vertical" size={4}>
          <Tag color={ORDER_STATUS_COLORS[status] || 'default'}>{status}</Tag>
          <Select
            size="small"
            value={status}
            style={{ width: 140 }}
            onChange={(val) => handleUpdateOrderStatus(record._id, { orderStatus: val })}
            options={[
              { value: 'Processing', label: 'Processing' },
              { value: 'Shipped', label: 'Shipped' },
              { value: 'Delivered', label: 'Delivered' },
              { value: 'Cancelled', label: 'Cancelled' },
            ]}
          />
        </Space>
      ),
    },
    {
      title: 'Courier / Tracking Note',
      key: 'trackingNote',
      render: (_, record) => {
        const draftValue = trackingDrafts[record._id] ?? record.trackingNote ?? '';
        return (
          <Space.Compact style={{ width: 220 }}>
            <Input
              size="small"
              placeholder="e.g. DTDC: D78234910"
              value={draftValue}
              onChange={(e) =>
                setTrackingDrafts((prev) => ({ ...prev, [record._id]: e.target.value }))
              }
              onPressEnter={() =>
                handleUpdateOrderStatus(record._id, { trackingNote: draftValue })
              }
            />
            <Button
              size="small"
              icon={<SaveOutlined />}
              onClick={() => handleUpdateOrderStatus(record._id, { trackingNote: draftValue })}
              aria-label={`Save tracking note for ${record.orderId}`}
            />
          </Space.Compact>
        );
      },
    },
    {
      title: 'WhatsApp',
      key: 'whatsapp',
      render: (_, record) => (
        <Button
          size="small"
          type="primary"
          icon={<WhatsAppOutlined />}
          href={buildCustomerWhatsAppUrl(record)}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            backgroundColor: '#25D366',
            borderColor: '#25D366',
            color: '#0B0B0D',
            fontWeight: 700,
          }}
        >
          Notify on WhatsApp
        </Button>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'products',
      label: (
        <span>
          <SkinOutlined /> Products ({products.length})
        </span>
      ),
      children: (
        <Space direction="vertical" size={24} style={{ width: '100%' }}>
          <Card
            title="Add New T-Shirt"
            style={{ borderRadius: '14px', border: '1px solid #E3E1DA' }}
          >
            <Form
              form={addForm}
              layout="vertical"
              onFinish={handleCreateProduct}
              initialValues={{ category: 'T-Shirt', stockS: 10, stockM: 15, stockL: 15, stockXL: 10 }}
            >
              <Row gutter={16}>
                <Col xs={24} md={10}>
                  <Form.Item
                    label="T-Shirt Title"
                    name="title"
                    rules={[{ required: true, message: 'Enter product title' }]}
                  >
                    <Input size="large" placeholder="e.g. Heavyweight Boxy Tee — Charcoal" />
                  </Form.Item>
                </Col>
                <Col xs={12} md={7}>
                  <Form.Item
                    label="Price (₹)"
                    name="price"
                    rules={[{ required: true, message: 'Enter price in ₹' }]}
                  >
                    <InputNumber
                      size="large"
                      min={1}
                      style={{ width: '100%' }}
                      placeholder="999"
                    />
                  </Form.Item>
                </Col>
                <Col xs={12} md={7}>
                  <Form.Item label="Category" name="category">
                    <Input size="large" placeholder="T-Shirt" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                label="Description"
                name="description"
                rules={[{ required: true, message: 'Enter product description' }]}
              >
                <Input.TextArea
                  rows={3}
                  placeholder="240 GSM 100% combed cotton, drop-shoulder streetwear fit..."
                />
              </Form.Item>

              <Row gutter={16}>
                <Col xs={12} sm={6}>
                  <Form.Item label="Stock: S" name="stockS" rules={[{ required: true }]}>
                    <InputNumber min={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={6}>
                  <Form.Item label="Stock: M" name="stockM" rules={[{ required: true }]}>
                    <InputNumber min={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={6}>
                  <Form.Item label="Stock: L" name="stockL" rules={[{ required: true }]}>
                    <InputNumber min={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={6}>
                  <Form.Item label="Stock: XL" name="stockXL" rules={[{ required: true }]}>
                    <InputNumber min={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item label="Product Images (Cloudinary Upload)">
                <Upload
                  multiple
                  listType="picture-card"
                  accept="image/*"
                  fileList={fileList}
                  beforeUpload={() => false}
                  onChange={({ fileList: nextList }) => setFileList(nextList)}
                >
                  <div>
                    <PlusOutlined />
                    <div style={{ marginTop: 8 }}>Upload</div>
                  </div>
                </Upload>
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={creatingProduct}
                icon={<PlusOutlined />}
                style={{ fontWeight: 700 }}
              >
                Publish T-Shirt
              </Button>
            </Form>
          </Card>

          <Card
            title="All Products"
            extra={
              <Button icon={<ReloadOutlined />} onClick={fetchProducts} loading={loadingProducts}>
                Refresh
              </Button>
            }
            style={{ borderRadius: '14px', border: '1px solid #E3E1DA' }}
          >
            <div className="admin-table-scroll" role="region" aria-label="Products table" tabIndex={0}>
              <Table
                rowKey="_id"
                columns={productColumns}
                dataSource={products}
                loading={loadingProducts}
                scroll={{ x: 'max-content' }}
                pagination={{ pageSize: 10 }}
              />
            </div>
          </Card>
        </Space>
      ),
    },
    {
      key: 'orders',
      label: (
        <span>
          <ShoppingOutlined /> Orders ({orders.length})
        </span>
      ),
      children: (
        <Card
          title="Customer Orders & UPI Verification"
          extra={
            <Button icon={<ReloadOutlined />} onClick={fetchOrders} loading={loadingOrders}>
              Refresh
            </Button>
          }
          style={{ borderRadius: '14px', border: '1px solid #E3E1DA' }}
        >
          <div className="admin-table-scroll" role="region" aria-label="Orders table" tabIndex={0}>
            <Table
              rowKey="_id"
              columns={orderColumns}
              dataSource={orders}
              loading={loadingOrders}
              scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 10 }}
            />
          </div>
        </Card>
      ),
    },
  ];

  return (
    <div className="page-container" style={{ paddingBlock: '28px 64px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <Title level={1} style={{ margin: 0, fontSize: '26px' }}>
            Admin Dashboard
          </Title>
          <Text type="secondary">
            Signed in as {localStorage.getItem('adminEmail') || 'Admin'}
          </Text>
        </div>

        <Button icon={<LogoutOutlined />} onClick={handleLogout} danger>
          Logout
        </Button>
      </div>

      <Divider style={{ marginBlock: '16px 24px' }} />

      <Tabs defaultActiveKey="products" items={tabItems} size="large" />

      {/* Full Product Edit Modal (Existing Images + New Uploads + Text & Stock) */}
      <Modal
        title={`Edit Product${editingProduct ? ` — ${editingProduct.title}` : ''}`}
        open={Boolean(editingProduct)}
        onCancel={closeEditModal}
        footer={null}
        width="min(680px, 95vw)"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleSaveEdit}>
          {/* 1. Current Product Images */}
          <div style={{ marginBottom: '16px' }}>
            <Text strong style={{ display: 'block', marginBottom: '8px' }}>
              Current Product Images ({keptExistingImages.length})
            </Text>
            {keptExistingImages.length === 0 ? (
              <Text type="danger" style={{ fontSize: '13px' }}>
                No existing images kept. Upload at least one new image below before saving.
              </Text>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {keptExistingImages.map((imgUrl, idx) => (
                  <div
                    key={imgUrl + idx}
                    style={{
                      border: '1px solid #E3E1DA',
                      borderRadius: '10px',
                      padding: '6px',
                      backgroundColor: '#FAF9F6',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <img
                      src={resolveImageUrl(imgUrl)}
                      alt={`Existing product view ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      style={{
                        width: '84px',
                        height: '102px',
                        objectFit: 'cover',
                        borderRadius: '6px',
                      }}
                    />
                    <Button
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => handleRemoveExistingImage(imgUrl)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Add New Images Uploader */}
          <Form.Item label="Add New Images (Cloudinary Upload)">
            <Upload
              multiple
              listType="picture-card"
              accept="image/*"
              fileList={editFileList}
              beforeUpload={() => false}
              onChange={({ fileList: nextList }) => setEditFileList(nextList)}
            >
              <div>
                <PlusOutlined />
                <div style={{ marginTop: 8 }}>Add Photo</div>
              </div>
            </Upload>
          </Form.Item>

          {/* 3. All Text & Stock Fields */}
          <Row gutter={12}>
            <Col xs={24} sm={14}>
              <Form.Item
                label="Title"
                name="title"
                rules={[{ required: true, message: 'Title is required' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item
                label="Category"
                name="category"
                rules={[{ required: true, message: 'Category is required' }]}
              >
                <Input placeholder="T-Shirt" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Price (₹)"
            name="price"
            rules={[{ required: true, message: 'Price is required' }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            label="Description"
            name="description"
            rules={[{ required: true, message: 'Description is required' }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>

          <Row gutter={12}>
            <Col xs={12} sm={6}>
              <Form.Item label="Stock: S" name="stockS" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item label="Stock: M" name="stockM" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item label="Stock: L" name="stockL" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item label="Stock: XL" name="stockXL" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Space style={{ width: '100%', justifyContent: 'flex-end', marginTop: '8px' }}>
            <Button onClick={closeEditModal}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={savingEdit}>
              Save Changes
            </Button>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
