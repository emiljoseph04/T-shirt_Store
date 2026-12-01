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
  CheckCircleOutlined,
  CloseCircleOutlined,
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
import DynamicSizeStockEditor from '../components/DynamicSizeStockEditor';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { invalidateProductCache } from '../utils/productCache';
import { getProductVariants } from '../utils/productVariants';

const { Title, Text } = Typography;

const DEFAULT_ADD_VARIANTS = [
  { size: 'S', stock: 10 },
  { size: 'M', stock: 15 },
  { size: 'L', stock: 15 },
  { size: 'XL', stock: 10 },
];

const INQUIRY_STATUS_COLORS = {
  'Pending WhatsApp': 'gold',
  Confirmed: 'green',
  Cancelled: 'red',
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
  const [addVariants, setAddVariants] = useState(DEFAULT_ADD_VARIANTS);

  const [editingProduct, setEditingProduct] = useState(null);
  const [keptExistingImages, setKeptExistingImages] = useState([]);
  const [editFileList, setEditFileList] = useState([]);
  const [editVariants, setEditVariants] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [trackingDrafts, setTrackingDrafts] = useState({});
  const [processingOrderId, setProcessingOrderId] = useState('');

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

    if (!addVariants || addVariants.length === 0) {
      message.warning('Please select or add at least one size.');
      return;
    }

    setCreatingProduct(true);
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('price', String(values.price));
      formData.append('description', values.description);
      formData.append('category', values.category || 'T-Shirt');
      formData.append('variants', JSON.stringify(addVariants));
      formData.append(
        'sizes',
        JSON.stringify(Object.fromEntries(addVariants.map((v) => [v.size, v.stock])))
      );

      fileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      await api.post('/products', formData);

      invalidateProductCache();
      message.success('T-Shirt added to catalog!');
      addForm.resetFields();
      setFileList([]);
      setAddVariants(DEFAULT_ADD_VARIANTS);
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
    setEditVariants(getProductVariants(product));

    editForm.setFieldsValue({
      title: product.title,
      price: product.price,
      category: product.category || 'T-Shirt',
      description: product.description,
    });
  };

  const closeEditModal = () => {
    setEditingProduct(null);
    setKeptExistingImages([]);
    setEditFileList([]);
    setEditVariants([]);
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

    if (!editVariants || editVariants.length === 0) {
      message.warning('Product must have at least one configured size.');
      return;
    }

    setSavingEdit(true);
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('price', String(values.price));
      formData.append('category', values.category || 'T-Shirt');
      formData.append('description', values.description);
      formData.append('variants', JSON.stringify(editVariants));
      formData.append(
        'sizes',
        JSON.stringify(Object.fromEntries(editVariants.map((v) => [v.size, v.stock])))
      );
      formData.append('existingImages', JSON.stringify(keptExistingImages));

      editFileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      await api.put(`/products/${editingProduct._id}`, formData);

      invalidateProductCache();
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
      invalidateProductCache();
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
      if (updates.orderStatus === 'Cancelled') {
        invalidateProductCache();
        fetchProducts();
      }
      message.success(`Order ${data.orderId} updated`);
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to update order status');
      }
    }
  };

  const handleConfirmOrder = async (record) => {
    setProcessingOrderId(record._id);
    try {
      const { data } = await api.post(`/orders/${record._id}/confirm`);
      setOrders((prev) => prev.map((o) => (o._id === record._id ? data : o)));
      invalidateProductCache();
      fetchProducts();
      message.success(`Order #${data.orderId} confirmed and stock deducted!`);
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to confirm order');
      }
    } finally {
      setProcessingOrderId('');
    }
  };

  const handleCancelOrder = async (record) => {
    setProcessingOrderId(record._id);
    try {
      const { data } = await api.post(`/orders/${record._id}/cancel`);
      setOrders((prev) => prev.map((o) => (o._id === record._id ? data : o)));
      if (record.status === 'Confirmed' || record.stockDeducted) {
        invalidateProductCache();
        fetchProducts();
        message.success(`Order #${data.orderId} cancelled and stock restored.`);
      } else {
        message.success(`Order #${data.orderId} cancelled.`);
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        message.error(err.response?.data?.message || 'Failed to cancel order');
      }
    } finally {
      setProcessingOrderId('');
    }
  };

  const buildCustomerWhatsAppUrl = (record) => {
    const rawDigits = String(record.phone || '').replace(/\D/g, '');
    const waPhone =
      rawDigits.length === 10
        ? `91${rawDigits}`
        : rawDigits.startsWith('91') && rawDigits.length >= 12
        ? rawDigits
        : '';

    const note = (trackingDrafts[record._id] ?? record.trackingNote ?? '').trim();
    const effectiveStatus = record.status || 'Confirmed';

    let text;
    if (effectiveStatus === 'Cancelled' || record.orderStatus === 'Cancelled') {
      text = `Hi! Your RAWTHREAD order #${record.orderId} has been cancelled. Reply here if you'd like to reorder or need help.`;
    } else if (record.orderStatus === 'Shipped') {
      text = `Hi! Great news — your RAWTHREAD order #${record.orderId} has been shipped.${note ? ` Tracking: ${note}` : ''}`;
    } else if (effectiveStatus === 'Confirmed') {
      text = `Hi! Your RAWTHREAD order #${record.orderId} is confirmed and being packed for dispatch!`;
    } else {
      text = `Hi! Thanks for your RAWTHREAD inquiry (#${record.orderId}). Please share your delivery address to confirm your order.`;
    }

    return waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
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
            src={resolveImageUrl(images?.[0], { width: 240 })}
            alt={record.title}
            width={52}
            height={64}
            loading="lazy"
            decoding="async"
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
      render: (_, record) => {
        const activeSizes = getProductVariants(record);
        return (
          <Space size={4} wrap>
            {activeSizes.map((v) => (
              <Tag key={v.size} color={v.stock > 3 ? 'green' : v.stock > 0 ? 'gold' : 'red'}>
                {v.size}: {v.stock}
              </Tag>
            ))}
          </Space>
        );
      },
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
      title: 'Order Ref',
      dataIndex: 'orderId',
      key: 'orderId',
      render: (id) => <Text strong>#{id}</Text>,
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
            {r.customerName || 'WhatsApp Customer'}
          </Text>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {r.phone || 'Via WhatsApp'}
          </Text>
        </div>
      ),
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
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const effectiveStatus = record.status || 'Confirmed';
        return (
          <Space direction="vertical" size={4}>
            <Tag color={INQUIRY_STATUS_COLORS[effectiveStatus] || 'default'} style={{ fontWeight: 700 }}>
              {effectiveStatus}
            </Tag>
            {effectiveStatus === 'Confirmed' && (
              <Select
                size="small"
                value={record.orderStatus || 'Processing'}
                style={{ width: 132 }}
                onChange={(val) => handleUpdateOrderStatus(record._id, { orderStatus: val })}
                options={[
                  { value: 'Processing', label: 'Processing' },
                  { value: 'Shipped', label: 'Shipped' },
                  { value: 'Delivered', label: 'Delivered' },
                ]}
              />
            )}
          </Space>
        );
      },
    },
    {
      title: 'Confirm / Cancel',
      key: 'orderActions',
      render: (_, record) => {
        const effectiveStatus = record.status || 'Confirmed';
        const isBusy = processingOrderId === record._id;

        if (effectiveStatus === 'Cancelled') {
          return <Text type="secondary" style={{ fontSize: '12px' }}>Cancelled</Text>;
        }

        return (
          <Space size="small" wrap>
            {effectiveStatus === 'Pending WhatsApp' && (
              <Button
                size="small"
                type="primary"
                icon={<CheckCircleOutlined />}
                loading={isBusy}
                onClick={() => handleConfirmOrder(record)}
                style={{
                  backgroundColor: '#16A34A',
                  borderColor: '#16A34A',
                  fontWeight: 700,
                }}
              >
                Confirm Order
              </Button>
            )}

            <Popconfirm
              title={effectiveStatus === 'Confirmed' ? 'Cancel confirmed order?' : 'Cancel inquiry?'}
              description={
                effectiveStatus === 'Confirmed'
                  ? 'Ordered stock will be restored back to MongoDB inventory.'
                  : 'Stock was not deducted yet and will stay untouched.'
              }
              onConfirm={() => handleCancelOrder(record)}
              okText="Cancel Order"
              okButtonProps={{ danger: true }}
            >
              <Button size="small" danger icon={<CloseCircleOutlined />} loading={isBusy}>
                Cancel
              </Button>
            </Popconfirm>
          </Space>
        );
      },
    },
    {
      title: 'Courier / Tracking Note',
      key: 'trackingNote',
      render: (_, record) => {
        const draftValue = trackingDrafts[record._id] ?? record.trackingNote ?? '';
        return (
          <Space.Compact style={{ width: 200 }}>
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
            backgroundColor: '#0B1E5B',
            borderColor: '#0B1E5B',
            color: '#FFFFFF',
            fontWeight: 700,
          }}
        >
          Message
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
            style={{ borderRadius: '14px', border: '1px solid #E2E8F0' }}
          >
            <Form
              form={addForm}
              layout="vertical"
              onFinish={handleCreateProduct}
              initialValues={{ category: 'T-Shirt' }}
            >
              <Row gutter={[16, 4]}>
                <Col xs={24} md={10}>
                  <Form.Item
                    label="T-Shirt Title"
                    name="title"
                    rules={[{ required: true, message: 'Enter product title' }]}
                  >
                    <Input size="large" placeholder="e.g. Heavyweight Boxy Tee — Charcoal" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={7}>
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
                <Col xs={24} sm={12} md={7}>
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

              <div style={{ marginBottom: '20px' }}>
                <DynamicSizeStockEditor value={addVariants} onChange={setAddVariants} />
              </div>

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
            style={{ borderRadius: '14px', border: '1px solid #E2E8F0' }}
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
          title="WhatsApp Inquiries & Customer Orders"
          extra={
            <Button icon={<ReloadOutlined />} onClick={fetchOrders} loading={loadingOrders}>
              Refresh
            </Button>
          }
          style={{ borderRadius: '14px', border: '1px solid #E2E8F0' }}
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
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      padding: '6px',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <img
                      src={resolveImageUrl(imgUrl, { width: 240 })}
                      alt={`Existing product view ${idx + 1}`}
                      width={84}
                      height={102}
                      decoding="async"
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

          <div style={{ marginBottom: '18px' }}>
            <DynamicSizeStockEditor value={editVariants} onChange={setEditVariants} />
          </div>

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
