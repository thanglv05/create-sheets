'use client';
import { SimpleGrid, Paper, Text, Group, Title, TextInput, Button, Box, Stack, UnstyledButton } from '@mantine/core';
import { IconPlus, IconSettings, IconPlayerPlay } from '@tabler/icons-react';
import { useAppStore } from '@/store/useAppStore';
import { useDisclosure } from '@mantine/hooks';
import axios from 'axios';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import SheetSelector from './SheetSelector';
import PageHeader from './PageHeader';

export default function DashboardTab() {
  const { jobs, fetchJobs, isQueueRunning, startQueue, setActiveTab, setJobStatusFilter } = useAppStore();
  const [opened, { toggle }] = useDisclosure(false);
  const [loading, setLoading] = useState(false);

  const navigateToJobs = (status?: string) => {
    setJobStatusFilter(status || 'all');
    setActiveTab('jobs');
  };

  const stats = {
    total: jobs.length,
    pending: jobs.filter(j => j.status === 'pending').length,
    running: jobs.filter(j => j.status === 'running').length,
    done: jobs.filter(j => j.status === 'done').length,
    error: jobs.filter(j => j.status === 'error').length,
  };

  const [formData, setFormData] = useState({ name: '', sheetName: '', sourceSheetId: '', templateId: '', folderId: '' });

  const submitJob = async () => {
    setLoading(true);
    try {
      await axios.post('/api/run/jobs', formData);
      fetchJobs();
      setFormData({ name: '', sheetName: '', sourceSheetId: '', templateId: '', folderId: '' });
      notifications.show({
        title: 'Đã thêm job',
        message: 'Job đã vào hàng đợi.',
        color: 'pine',
      });
      setActiveTab('jobs');
    } catch (err) {
      console.error(err);
      notifications.show({
        title: 'Lỗi',
        message: 'Không thêm được job.',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const statItems = [
    { key: 'all', label: 'Tổng', value: stats.total, color: undefined },
    { key: 'pending', label: 'Đang chờ', value: stats.pending, color: stats.pending ? 'orange.7' : undefined },
    { key: 'running', label: 'Đang chạy', value: stats.running, color: stats.running ? 'pine' : undefined },
    { key: 'done', label: 'Hoàn tất', value: stats.done, color: undefined },
    { key: 'error', label: 'Lỗi', value: stats.error, color: stats.error ? 'red' : undefined },
  ];

  return (
    <Stack gap="lg">
      <PageHeader
        title="Tổng quan"
        meta={isQueueRunning ? 'Queue đang chạy' : stats.pending > 0 ? `${stats.pending} job đang chờ` : 'Không có job đang chờ'}
        actions={
          stats.pending > 0 && !isQueueRunning ? (
            <Button leftSection={<IconPlayerPlay size={15} />} onClick={startQueue}>
              Chạy {stats.pending} job
            </Button>
          ) : null
        }
      />

      <Paper radius="lg" p={0} style={{ overflow: 'hidden' }}>
        <SimpleGrid cols={{ base: 2, sm: 5 }} spacing={0}>
          {statItems.map((item, i) => (
            <UnstyledButton
              key={item.key}
              onClick={() => navigateToJobs(item.key)}
              className="panel-clickable"
              style={{
                padding: '14px 18px',
                borderLeft: i === 0 ? 'none' : '1px solid var(--border-subtle)',
              }}
            >
              <Text size="xs" c="dimmed">{item.label}</Text>
              <Text fz={26} fw={600} lh={1.2} mt={4} c={item.color}>
                {item.value}
              </Text>
            </UnstyledButton>
          ))}
        </SimpleGrid>
      </Paper>

      <Paper p="lg" radius="lg">
        <Title order={3}>Tạo job mới</Title>
        <Text size="sm" c="dimmed" mt={2} mb="md">
          Đọc danh sách URL trong tab nguồn, tạo file Google Sheets cho từng URL rồi ghi link về cột K.
        </Text>

        <SimpleGrid cols={{ base: 1, sm: 2 }} mb="md">
          <TextInput
            label="Tên job"
            placeholder="VD: Tháng 5 – đợt 1"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <SheetSelector
            label="Tab nguồn"
            required
            value={formData.sheetName}
            onChange={(val) => setFormData({ ...formData, sheetName: val })}
            sourceSheetId={formData.sourceSheetId}
          />
        </SimpleGrid>

        {opened && (
          <Box p="md" mb="md" style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border-subtle)', borderRadius: 6 }}>
            <Text size="xs" c="dimmed" mb="sm">
              Để trống để dùng giá trị trong Cấu hình.
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <TextInput label="Source Sheet ID" value={formData.sourceSheetId} onChange={(e) => setFormData({ ...formData, sourceSheetId: e.target.value })} classNames={{ input: 'mono' }} />
              <TextInput label="Template ID" value={formData.templateId} onChange={(e) => setFormData({ ...formData, templateId: e.target.value })} classNames={{ input: 'mono' }} />
              <TextInput label="Folder ID" value={formData.folderId} onChange={(e) => setFormData({ ...formData, folderId: e.target.value })} classNames={{ input: 'mono' }} />
            </SimpleGrid>
          </Box>
        )}

        <Group justify="space-between" mt="lg">
          <Button variant="subtle" color="gray" size="sm" onClick={toggle} leftSection={<IconSettings size={15} />}>
            {opened ? 'Ẩn tùy chọn' : 'Dùng ID khác'}
          </Button>
          <Button leftSection={<IconPlus size={16} />} onClick={submitJob} loading={loading}>
            Thêm vào hàng đợi
          </Button>
        </Group>
      </Paper>
    </Stack>
  );
}
