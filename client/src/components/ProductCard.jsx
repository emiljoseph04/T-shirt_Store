import { Typography } from 'antd';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PLACEHOLDER_IMAGE, resolveImageUrl } from '../utils/imageUrl';
import { getProductVariants } from '../utils/productVariants';

const { Text } = Typography;

export default function ProductCard({ product, index = 0 }) {
  const variants = getProductVariants(product);
  const totalStock = variants.reduce((acc, v) => acc + (v.stock || 0), 0);
  const isLowStock = totalStock > 0 && totalStock <= 8;
  const primaryImage = product.images?.[0];
  const secondaryImage = product.images?.[1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.2) }}
      style={{ width: '100%', height: '100%', display: 'flex' }}
    >
      <Link
        to={`/product/${product._id}`}
        title={product.title}
        className="pro-product-card"
        style={{ textDecoration: 'none', color: 'inherit' }}
      >
        <div className="pro-card-media">
          {primaryImage ? (
            <>
              <img
                src={resolveImageUrl(primaryImage, { width: 800 })}
                alt={product.title}
                className="pro-card-img-primary"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = PLACEHOLDER_IMAGE;
                }}
              />
              {secondaryImage && (
                <img
                  src={resolveImageUrl(secondaryImage, { width: 600 })}
                  alt={`${product.title} alternate angle`}
                  className="pro-card-img-secondary"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </>
          ) : (
            <img
              src={PLACEHOLDER_IMAGE}
              alt={product.title}
              className="pro-card-img-primary"
              loading="lazy"
            />
          )}

          {/* Top-left Status Pill */}
          <span
            style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              zIndex: 2,
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.07em',
              border:
                totalStock === 0
                  ? '1px solid #0F172A'
                  : isLowStock
                  ? '1px solid #F59E0B'
                  : '1px solid #C7D2FE',
              backgroundColor:
                totalStock === 0
                  ? '#0F172A'
                  : isLowStock
                  ? '#FEF3C7'
                  : '#F0F4FF',
              color:
                totalStock === 0
                  ? '#FFFFFF'
                  : isLowStock
                  ? '#B45309'
                  : '#0B1E5B',
            }}
          >
            {totalStock === 0
              ? 'SOLD OUT'
              : isLowStock
              ? 'LOW STOCK'
              : 'NEW DROP'}
          </span>
        </div>

        <div className="pro-card-body">
          <div>
            <Text
              type="secondary"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: '4px',
              }}
            >
              {product.category || 'T-Shirt'}
            </Text>
            <p className="pro-card-title">{product.title}</p>
          </div>

          <div className="pro-card-footer">
            <Text
              strong
              style={{
                fontSize: 'clamp(15px, 3vw, 18px)',
                fontWeight: 800,
                color: '#0F172A',
                whiteSpace: 'nowrap',
              }}
            >
              ₹{Number(product.price).toLocaleString('en-IN')}
            </Text>
            <span className="pro-card-view-sizes">View Sizes →</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
