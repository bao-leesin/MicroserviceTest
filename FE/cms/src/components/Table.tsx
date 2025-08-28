import { useEffect, useState } from "react";
import { Table as AntTable, Button, Space, Popconfirm } from "antd";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, DeleteOutlined } from "@ant-design/icons";

interface TableProps<T> {
  columns: ColumnsType<T>;
  rowKey?: string;
  actions?: (record: T) => React.ReactNode;
  onEdit?: (record: T) => void;
  onDelete?: (record: T) => void;
  onRowClick?: (record: T) => void;
  fetchData: (params: {
    page: number;
    pageSize: number;
  }) => Promise<{ data: T[]; total: number }>;

  defaultPageSize?: number;
  reload?: boolean;
}

export function Table<T extends object>({
  columns,
  rowKey = "id",
  actions,
  onEdit,
  onDelete,
  onRowClick,
  fetchData,
  defaultPageSize = 10,
  reload,
}: TableProps<T>) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      try {
        const res = await fetchData({ page, pageSize });
        if (!cancelled) {
          setData(res.data);
          setTotal(res.total);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, reload, fetchData]); // add fetchData to dependencies

  const finalColumns = actions
    ? [
        ...columns,
        {
          title: "Actions",
          key: "actions",
          render: (_: unknown, record: T) => (
            <div onClick={(e) => e.stopPropagation()}>
              {actions(record)}
            </div>
          ),
        },
      ]
    : onEdit || onDelete
    ? [
        ...columns,
        {
          title: "Actions",
          key: "actions",
          render: (_: unknown, record: T) => (
            <Space onClick={(e) => e.stopPropagation()}>
              {onEdit && (
                <Button
                  icon={<EditOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(record);
                  }}
                  title="Sửa"
                />
              )}
              {onDelete && (
                <Popconfirm
                  title="Bạn có chắc chắn muốn xóa mục này?"
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    onDelete(record);
                  }}
                >
                  <Button 
                    icon={<DeleteOutlined />} 
                    danger 
                    title="Xóa"
                    onClick={(e) => e.stopPropagation()}
                  />
                </Popconfirm>
              )}
            </Space>
          ),
        },
      ]
    : columns;

  return (
    <AntTable
      dataSource={data}
      columns={finalColumns}
      loading={loading}
      rowKey={rowKey}
      onRow={onRowClick ? (record) => ({
        onClick: () => onRowClick(record),
        style: { cursor: 'pointer' }
      }) : undefined}
      pagination={{
        current: page,
        pageSize,
        total,
        showSizeChanger: true,
        onChange: (p, ps) => {
          setPage(p);
          setPageSize(ps);
        },
      }}
      expandable={{
        rowExpandable: (record: T) => {
          // @ts-expect-error: children may not exist on all T
          return Array.isArray(record.children) && record.children.length > 0;
        },
      }}
    />
  );
}
