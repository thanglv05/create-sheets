'use client';
import { Paper, Title, Text, Group, Button, Table, ThemeIcon, Badge, TextInput, ActionIcon, Tooltip, Stack, Box, SimpleGrid } from '@mantine/core';
import {
  IconRefresh, IconCopy, IconBolt, IconUserCheck, IconSearch,
  IconX, IconExternalLink, IconSparkles, IconCheck
} from '@tabler/icons-react';
import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { notifications } from '@mantine/notifications';
import PageHeader from './PageHeader';

export default function ConfirmedTab() {
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const refresh = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/tools/confirmed-list');
      const results = res.data.results || [];
      setList(results);
      if (results.length > 0) {
        notifications.show({
          title: 'Khách chốt',
          message: `Đã tìm thấy ${results.length} khách hàng ở trạng thái chốt đơn!`,
          color: 'pine',
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const filteredList = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(item =>
      (item.url || '').toLowerCase().includes(q) ||
      (item.sheetName || '').toLowerCase().includes(q)
    );
  }, [list, search]);

  const bulkRunning = async () => {
    if (!confirm(`Xác nhận chuyển ${list.length} URL sang trạng thái "Đang chạy"?`)) return;
    try {
      const urls = list.map(i => i.url);
      await axios.post('/api/tools/confirm-to-running', { urls });
      notifications.show({
        title: 'Đã cập nhật',
        message: 'Đã cập nhật trạng thái các URL sang Đang chạy!',
        color: 'pine',
      });
      refresh();
    } catch (e) {
      notifications.show({
        title: 'Lỗi',
        message: 'Có lỗi xảy ra khi cập nhật!',
        color: 'red',
      });
    }
  };

  const copyAll = () => {
    const urls = filteredList.map(i => i.sheetUrl).filter(Boolean).join('\n');
    navigator.clipboard.writeText(urls);
    notifications.show({
      title: 'Đã sao chép',
      message: `Đã copy ${filteredList.filter(i => i.sheetUrl).length} liên kết Google Sheets vào clipboard!`,
      color: 'pine',
    });
  };

  return (
    <Stack gap="xl">
      <PageHeader
        title="Khách chốt"
        meta={`${list.length} khách`}
        description='Các URL có trạng thái "Khách chốt" trong sheet tháng hiện tại.'
        actions={
          <>
            <Button variant="default" leftSection={<IconRefresh size={15} />} onClick={refresh} loading={loading}>
              Tải lại
            </Button>
            <Button variant="default" leftSection={<IconCopy size={15} />} onClick={copyAll} disabled={filteredList.length === 0}>
              Copy link sheet ({filteredList.filter(i => i.sheetUrl).length})
            </Button>
            <Button leftSection={<IconBolt size={15} />} onClick={bulkRunning} disabled={list.length === 0}>
              Chuyển sang &quot;Đang chạy&quot; ({list.length})
            </Button>
          </>
        }
      />

      {/* ── Filter & Search Bar ─────────────────────────────────────────── */}
      <Paper p="md" radius="lg" className="panel">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs">
            <Text size="sm" fw={600}>
              Danh sách chi tiết ({filteredList.length}/{list.length})
            </Text>
            <Badge color="pine" variant="light" size="sm">
              {list.filter(i => i.sheetUrl).length} có link file
            </Badge>
          </Group>

          <TextInput
            placeholder="Tìm theo URL hoặc Tên Sheet..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={e => setSearch(e.target.value)}
            w={320}
            size="sm"
            radius="md"
            rightSection={search && (
              <ActionIcon size="xs" variant="subtle" onClick={() => setSearch('')}>
                <IconX size={12} />
              </ActionIcon>
            )}
          />
        </Group>
      </Paper>

      {/* ── Main Data Table ────────────────────────────────────────────── */}
      <Paper p="lg" radius="lg" className="panel">
        {filteredList.length === 0 ? (
          <Paper py={40} ta="center" radius="md" withBorder style={{ background: 'var(--mantine-color-default-hover)' }}>
            <ThemeIcon size={48} radius="xl" color="gray" variant="light" mb="xs">
              <IconUserCheck size={24} stroke={1.5} />
            </ThemeIcon>
            <Text c="dimmed" fs="italic" size="sm">
              {list.length === 0
                ? 'Hiện tại không có khách hàng nào ở trạng thái "Khách chốt".'
                : 'Không tìm thấy kết quả nào khớp với từ khóa tìm kiếm.'}
            </Text>
          </Paper>
        ) : (
          <Table striped withTableBorder highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ width: 45, fontWeight: 600 }}>#</Table.Th>
                <Table.Th style={{ fontWeight: 600 }}>URL Website Khách Hàng</Table.Th>
                <Table.Th style={{ width: 220, fontWeight: 600 }}>Tên Sheet (K)</Table.Th>
                <Table.Th style={{ width: 180, fontWeight: 600 }}>Link Google Sheet</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredList.map((item, i) => (
                <Table.Tr key={i}>
                  <Table.Td style={{ fontWeight: 600, fontSize: 12, color: 'var(--mantine-color-dimmed)' }}>
                    {i + 1}
                  </Table.Td>
                  <Table.Td style={{ wordBreak: 'break-all', fontSize: 13, fontWeight: 600 }}>
                    {item.url}
                  </Table.Td>
                  <Table.Td style={{ fontSize: 13 }}>
                    <Badge variant="outline" color="gray" size="sm">
                      {item.sheetName || 'Không tên'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    {item.sheetUrl ? (
                      <Button
                        component="a"
                        href={item.sheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="compact-xs"
                        variant="light"
                        color="pine"
                        rightSection={<IconExternalLink size={12} />}
                      >
                        Mở Google Sheet
                      </Button>
                    ) : (
                      <Badge color="gray" variant="subtle" size="sm">Chưa có file</Badge>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Paper>
    </Stack>
  );
}
