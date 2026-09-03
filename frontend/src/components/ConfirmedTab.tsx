'use client';
import { Paper, Title, Text, Group, Button, Table, ThemeIcon, Badge, TextInput, ActionIcon, Tooltip, Stack, Box, SimpleGrid } from '@mantine/core';
import {
  IconRefresh, IconCopy, IconBolt, IconUserCheck, IconSearch,
  IconX, IconExternalLink, IconSparkles, IconCheck
} from '@tabler/icons-react';
import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { notifications } from '@mantine/notifications';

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
          title: 'Khách chốt mới 🎯',
          message: `Đã tìm thấy ${results.length} khách hàng ở trạng thái chốt đơn!`,
          color: 'rose',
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
        title: 'Thành công ✅',
        message: 'Đã cập nhật trạng thái các URL sang Đang chạy!',
        color: 'teal',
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
      title: 'Đã sao chép 📋',
      message: `Đã copy ${filteredList.filter(i => i.sheetUrl).length} liên kết Google Sheets vào clipboard!`,
      color: 'teal',
    });
  };

  return (
    <Stack gap="xl">
      {/* ── Hero Banner ────────────────────────────────────────────────── */}
      <Paper
        p="xl"
        radius="lg"
        className="glass-panel ambient-glow-rose"
        style={{
          borderLeft: '4px solid var(--mantine-color-rose-6)',
        }}
      >
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="md">
            <ThemeIcon
              size={54}
              radius="xl"
              variant="gradient"
              gradient={{ from: 'rose.6', to: 'pink.5', deg: 135 }}
              style={{
                boxShadow: '0 6px 20px var(--glow-rose)',
                flexShrink: 0,
              }}
            >
              <IconUserCheck size="1.8rem" stroke={1.6} />
            </ThemeIcon>
            <div>
              <Group gap="xs" align="center">
                <Title order={2} fw={800} style={{ letterSpacing: '-0.5px' }}>
                  Quản Lý Khách Hàng Đã Chốt
                </Title>
                <Badge color="rose" variant="filled" size="sm">
                  {list.length} Khách Hàng
                </Badge>
              </Group>
              <Text size="sm" c="dimmed" mt={4}>
                Theo dõi các URL website được đánh dấu &quot;Khách chốt&quot; và thực hiện thao tác chuyển hàng loạt sang &quot;Đang chạy&quot;
              </Text>
            </div>
          </Group>

          <Group gap="sm">
            <Button
              variant="default"
              size="md"
              radius="md"
              leftSection={<IconRefresh size={16} />}
              onClick={refresh}
              loading={loading}
            >
              Tải lại
            </Button>
            <Button
              variant="light"
              color="rose"
              size="md"
              radius="md"
              fw={700}
              leftSection={<IconCopy size={16} />}
              onClick={copyAll}
              disabled={filteredList.length === 0}
            >
              Copy Link Sheets ({filteredList.filter(i => i.sheetUrl).length})
            </Button>
            <Button
              variant="gradient"
              gradient={{ from: 'rose.6', to: 'pink.5', deg: 135 }}
              size="md"
              radius="md"
              fw={700}
              leftSection={<IconBolt size={18} />}
              onClick={bulkRunning}
              disabled={list.length === 0}
              style={{ boxShadow: '0 4px 14px var(--glow-rose)' }}
            >
              Chuyển &quot;Đang chạy&quot; ({list.length})
            </Button>
          </Group>
        </Group>
      </Paper>

      {/* ── Filter & Search Bar ─────────────────────────────────────────── */}
      <Paper p="md" radius="lg" className="glass-panel">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs">
            <Text size="sm" fw={700}>
              Danh sách chi tiết ({filteredList.length}/{list.length})
            </Text>
            <Badge color="teal" variant="light" size="sm">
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
      <Paper p="xl" radius="lg" className="glass-panel">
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
                <Table.Th style={{ width: 45, fontWeight: 700 }}>#</Table.Th>
                <Table.Th style={{ fontWeight: 700 }}>URL Website Khách Hàng</Table.Th>
                <Table.Th style={{ width: 220, fontWeight: 700 }}>Tên Sheet (K)</Table.Th>
                <Table.Th style={{ width: 180, fontWeight: 700 }}>Link Google Sheet</Table.Th>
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
                        color="rose"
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
