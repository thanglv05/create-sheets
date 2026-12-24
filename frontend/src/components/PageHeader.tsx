'use client';
import { Group, Title, Text } from '@mantine/core';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Thông tin phụ cạnh tiêu đề, ví dụ số lượng. */
  meta?: ReactNode;
  actions?: ReactNode;
}

/** Tiêu đề trang thống nhất cho mọi tab: chữ, mô tả ngắn, nút thao tác bên phải. */
export default function PageHeader({ title, description, meta, actions }: PageHeaderProps) {
  return (
    <Group className="page-header" justify="space-between" align="flex-end" wrap="wrap" gap="md">
      <div style={{ minWidth: 0 }}>
        <Group gap="sm" align="baseline">
          <Title order={2}>{title}</Title>
          {meta && (
            <Text size="sm" c="dimmed">
              {meta}
            </Text>
          )}
        </Group>
        {description && (
          <Text size="sm" c="dimmed" mt={4} maw={720}>
            {description}
          </Text>
        )}
      </div>
      {actions && <Group gap="xs">{actions}</Group>}
    </Group>
  );
}
