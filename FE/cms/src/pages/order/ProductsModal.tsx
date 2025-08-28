import React, { useState } from 'react';
import { Modal, Select, Button } from 'antd';
import { ProductResultDto } from '@/models/product';

interface ProductsModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (selectedProducts: string[]) => void;
  products: ProductResultDto[];
  defaultSelectedProducts: string[];
}

const ProductsModal: React.FC<ProductsModalProps> = ({
  open,
  onClose,
  onSubmit,
  products,
  defaultSelectedProducts,
}) => {
  const [selectedProducts, setSelectedProducts] = useState<string[]>(defaultSelectedProducts);

  // Synchronize selectedProducts state with defaultSelectedProducts prop
  React.useEffect(() => {
    setSelectedProducts(defaultSelectedProducts);
  }, [defaultSelectedProducts]);

  const handleProductChange = (value: string[]) => {
    setSelectedProducts(value);
  };

  const handleSubmit = () => {
    onSubmit(selectedProducts);
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Cập nhật sản phẩm đơn hàng"
      footer={null}
      onCancel={onClose}
      destroyOnHidden
      width="90%"
      style={{ maxWidth: '800px' }}
    >
      <div style={{ marginBottom: 16 }}>
        <strong>Chọn sản phẩm:</strong>
      </div>
      <Select
        mode="multiple"
        style={{ 
          width: '90%',
        }}
        value={selectedProducts}
        onChange={handleProductChange}
        size="large"
        options={products.map((product) => ({
          label: `${product.name} - ${product.price}`,
          value: product.id,
        }))}
      />
      <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" onClick={handleSubmit}>
          Lưu
        </Button>
      </div>
    </Modal>
  );
};

export default ProductsModal;
