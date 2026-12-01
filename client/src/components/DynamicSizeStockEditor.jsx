import { useState } from 'react';
import { Button, Input, InputNumber, Space, Tag, Typography } from 'antd';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import { PRESET_SIZES } from '../utils/productVariants';

const { Text } = Typography;

/**
 * Interactive size selector + per-size stock editor supporting quick preset pills
 * (XS..3XL) as well as custom size labels (rendered directly in the pill row).
 */
export default function DynamicSizeStockEditor({ value = [], onChange }) {
  const [customInput, setCustomInput] = useState('');
  const [customSizes, setCustomSizes] = useState([]);

  const activeMap = new Map(
    (Array.isArray(value) ? value : []).map((v) => [
      String(v.size || '').trim().toUpperCase(),
      Math.max(0, Math.floor(Number(v.stock) || 0)),
    ])
  );

  const sortSizes = (sizesOrEntries) => {
    return [...sizesOrEntries].sort((a, b) => {
      const sizeA = typeof a === 'string' ? a : a.size;
      const sizeB = typeof b === 'string' ? b : b.size;
      const idxA = PRESET_SIZES.indexOf(sizeA);
      const idxB = PRESET_SIZES.indexOf(sizeB);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return sizeA.localeCompare(sizeB);
    });
  };

  // Combine preset pills + any remembered custom pills + any active custom pills from Edit Product
  const allPillSizes = sortSizes(
    Array.from(new Set([...PRESET_SIZES, ...customSizes, ...activeMap.keys()]))
  );

  const emitMap = (map) => {
    const next = Array.from(map.entries()).map(([size, stock]) => ({ size, stock }));
    onChange?.(sortSizes(next));
  };

  const toggleSizePill = (size) => {
    const next = new Map(activeMap);
    if (next.has(size)) {
      next.delete(size);
    } else {
      next.set(size, 10);
    }
    emitMap(next);
  };

  const handleAddCustomSize = () => {
    const cleaned = customInput
      .trim()
      .toUpperCase()
      .replace(/[.$]/g, '')
      .slice(0, 24);
    if (!cleaned) return;

    if (!PRESET_SIZES.includes(cleaned) && !customSizes.includes(cleaned)) {
      setCustomSizes((prev) => [...prev, cleaned]);
    }

    if (!activeMap.has(cleaned)) {
      const next = new Map(activeMap);
      next.set(cleaned, 10);
      emitMap(next);
    }
    setCustomInput('');
  };

  const updateStock = (size, stockVal) => {
    const next = new Map(activeMap);
    const parsed = Number(stockVal);
    next.set(size, Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0);
    emitMap(next);
  };

  const removeSize = (size) => {
    const next = new Map(activeMap);
    next.delete(size);
    emitMap(next);
  };

  const activeList = sortSizes(
    Array.from(activeMap.entries()).map(([size, stock]) => ({ size, stock }))
  );

  return (
    <div
      style={{
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '14px',
        backgroundColor: '#F8FAFC',
      }}
    >
      <Text strong style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#0F172A' }}>
        Sizes &amp; Stock Quantities
      </Text>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        {allPillSizes.map((size) => {
          const isActive = activeMap.has(size);
          return (
            <Button
              key={size}
              type={isActive ? 'primary' : 'default'}
              size="small"
              onClick={() => toggleSizePill(size)}
              style={{
                borderRadius: '8px',
                fontWeight: 700,
                backgroundColor: isActive ? '#0B1E5B' : '#FFFFFF',
                borderColor: isActive ? '#0B1E5B' : '#CBD5E1',
                color: isActive ? '#FFFFFF' : '#0F172A',
              }}
            >
              {size}
            </Button>
          );
        })}
      </div>

      <Space.Compact style={{ width: '100%', maxWidth: '300px', marginBottom: '14px' }}>
        <Input
          size="small"
          placeholder="Custom size (e.g. 4XL, 5XL)"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value.toUpperCase())}
          onPressEnter={(e) => {
            e.preventDefault();
            handleAddCustomSize();
          }}
        />
        <Button size="small" icon={<PlusOutlined />} onClick={handleAddCustomSize}>
          Add Custom Size
        </Button>
      </Space.Compact>

      {activeList.length === 0 ? (
        <Text type="danger" style={{ display: 'block', fontSize: '12px' }}>
          Select at least one size pill or add a custom size above.
        </Text>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))',
            gap: '10px',
          }}
        >
          {activeList.map(({ size, stock }) => (
            <div
              key={size}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '8px 10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '6px',
                }}
              >
                <Tag
                  style={{
                    margin: 0,
                    fontWeight: 700,
                    backgroundColor: '#F0F4FF',
                    borderColor: '#C7D2FE',
                    color: '#0B1E5B',
                  }}
                >
                  {size}
                </Tag>
                <button
                  type="button"
                  onClick={() => removeSize(size)}
                  aria-label={`Remove size ${size}`}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#8C8C8C',
                    cursor: 'pointer',
                    padding: '2px',
                    lineHeight: 1,
                  }}
                >
                  <CloseOutlined style={{ fontSize: '11px' }} />
                </button>
              </div>
              <InputNumber
                min={0}
                size="small"
                value={stock}
                onChange={(val) => updateStock(size, val ?? 0)}
                style={{ width: '100%' }}
                aria-label={`Stock for size ${size}`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
