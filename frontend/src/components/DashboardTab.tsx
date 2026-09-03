'use client';
import { SimpleGrid, Paper, Text, Group, ThemeIcon, Title, TextInput, Button, Box, Badge, Stack } from '@mantine/core';
import {
  IconLayersIntersect, IconClock, IconBolt, IconCheck, IconX,
  IconPlus, IconSettings, IconLayoutDashboard, IconSparkles,
  IconArrowUpRight, IconPlayerPlay
} from '@tabler/icons-react';
import { useAppStore } from '@/store/useAppStore';
import { useDisclosure } from '@mantine/hooks';
import axios from 'axios';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import SheetSelector from './SheetSelector';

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
        title: 'Thành công 🚀',
        message: 'Đã thêm Job mới vào hàng đợi hệ thống!',
        color: 'teal',
      });
      router.push('/?tab=jobs');
    } catch (err) {
      console.error(err);
      notifications.show({
        title: 'Lỗi',
        message: 'Lỗi khi thêm Job!',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap="xl">
      {/* ── Hero Welcome & System Overview Banner ─────────────────────── */}
      <Paper
        p="xl"
        radius="lg"
        className="glass-panel ambient-glow-indigo"
        style={{
          borderLeft: '4px solid var(--mantine-color-indigo-6)',
        }}
      >
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="md">
            <ThemeIcon
              size={54}
              radius="xl"
              variant="gradient"
              gradient={{ from: 'indigo.6', to: 'cyan.5', deg: 135 }}
              style={{
                boxShadow: '0 6px 20px var(--glow-indigo)',
                flexShrink: 0,
              }}
            >
              <IconLayoutDashboard size="1.8rem" stroke={1.6} />
            </ThemeIcon>
            <div>
              <Group gap="xs" align="center">
                <Title order={2} fw={800} style={{ letterSpacing: '-0.5px' }}>
                  Trung Tâm Điều Hành Tự Động
                </Title>
                <Badge
                  color={isQueueRunning ? 'indigo' : (stats.pending > 0 ? 'orange' : 'teal')}
                  variant="light"
                  size="sm"
                  leftSection={
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'currentColor',
                        display: 'inline-block'
                      }}
                      className="live-dot"
                    />
                  }
                >
                  {isQueueRunning ? 'Queue Đang Xử Lý' : (stats.pending > 0 ? `${stats.pending} Jobs Chờ` : 'Hệ Thống Sẵn Sàng')}
                </Badge>
              </Group>
              <Text size="sm" c="dimmed" mt={4}>
                Giám sát luồng tạo Google Sheets tự động, tiến độ hàng đợi và cấu hình tài nguyên đám mây
              </Text>
            </div>
          </Group>

          <Group gap="sm">
            {stats.pending > 0 && !isQueueRunning && (
              <Button
                variant="gradient"
                gradient={{ from: 'indigo.6', to: 'cyan.5', deg: 135 }}
                size="md"
                radius="md"
                fw={700}
                leftSection={<IconPlayerPlay size={18} />}
                onClick={startQueue}
                style={{ boxShadow: '0 4px 14px var(--glow-indigo)' }}
              >
                Chạy Queue Ngay ({stats.pending})
              </Button>
            )}
          </Group>
        </Group>
      </Paper>

      {/* ── Metric Cards Grid (Linear / Raycast Style) ─────────────────── */}
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 5 }} spacing="md">
        {/* Total Card */}
        <Paper
          p="lg"
          radius="lg"
          className="glass-panel interactive-card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigateToJobs('all')}
        >
          <Group justify="space-between" align="flex-start">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: 0.8 }}>Tổng Tác Vụ</Text>
            <ThemeIcon color="gray" variant="light" size={36} radius="md">
              <IconLayersIntersect size="1.3rem" stroke={1.6} />
            </ThemeIcon>
          </Group>
          <Text fw={800} fz="2rem" mt="sm" style={{ letterSpacing: '-0.5px' }}>{stats.total}</Text>
          <Text size="xs" c="dimmed" mt={4}>Tất cả jobs trong lịch sử</Text>
        </Paper>

        {/* Pending Card */}
        <Paper
          p="lg"
          radius="lg"
          className="glass-panel interactive-card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigateToJobs('pending')}
        >
          <Group justify="space-between" align="flex-start">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: 0.8 }}>Đang Chờ</Text>
            <ThemeIcon color="orange" variant="light" size={36} radius="md">
              <IconClock size="1.3rem" stroke={1.6} />
            </ThemeIcon>
          </Group>
          <Text fw={800} fz="2rem" mt="sm" c="orange" style={{ letterSpacing: '-0.5px' }}>{stats.pending}</Text>
          <Text size="xs" c="dimmed" mt={4}>Sẵn sàng để chạy queue</Text>
        </Paper>

        {/* Running Card */}
        <Paper
          p="lg"
          radius="lg"
          className="glass-panel interactive-card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigateToJobs('running')}
        >
          <Group justify="space-between" align="flex-start">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: 0.8 }}>Đang Chạy</Text>
            <ThemeIcon color="indigo" variant="light" size={36} radius="md">
              <IconBolt size="1.3rem" stroke={1.6} />
            </ThemeIcon>
          </Group>
          <Text fw={800} fz="2rem" mt="sm" c="indigo" style={{ letterSpacing: '-0.5px' }}>{stats.running}</Text>
          <Text size="xs" c="dimmed" mt={4}>Đang xử lý thời gian thực</Text>
        </Paper>

        {/* Done Card */}
        <Paper
          p="lg"
          radius="lg"
          className="glass-panel interactive-card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigateToJobs('done')}
        >
          <Group justify="space-between" align="flex-start">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: 0.8 }}>Hoàn Tất</Text>
            <ThemeIcon color="teal" variant="light" size={36} radius="md">
              <IconCheck size="1.3rem" stroke={1.6} />
            </ThemeIcon>
          </Group>
          <Text fw={800} fz="2rem" mt="sm" c="teal" style={{ letterSpacing: '-0.5px' }}>{stats.done}</Text>
          <Text size="xs" c="dimmed" mt={4}>Tạo và đồng bộ thành công</Text>
        </Paper>

        {/* Error Card */}
        <Paper
          p="lg"
          radius="lg"
          className="glass-panel interactive-card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigateToJobs('error')}
        >
          <Group justify="space-between" align="flex-start">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: 0.8 }}>Lỗi Xử Lý</Text>
            <ThemeIcon color="red" variant="light" size={36} radius="md">
              <IconX size="1.3rem" stroke={1.6} />
            </ThemeIcon>
          </Group>
          <Text fw={800} fz="2rem" mt="sm" c="red" style={{ letterSpacing: '-0.5px' }}>{stats.error}</Text>
          <Text size="xs" c="dimmed" mt={4}>Cần kiểm tra lại logs</Text>
        </Paper>
      </SimpleGrid>

      {/* ── Create New Automation Job Card ────────────────────────────── */}
      <Paper p="xl" radius="lg" className="glass-panel">
        <Group justify="space-between" align="center" mb="lg">
          <div>
            <Title order={3} fw={800} style={{ letterSpacing: '-0.3px' }}>
              Khởi Tạo Job Tự Động Hóa Mới
            </Title>
            <Text size="sm" c="dimmed">
              Tạo tác vụ quét danh sách URL từ tab nguồn và sinh file Google Sheets đích
            </Text>
          </div>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2 }} mb="md">
          <TextInput
            label="Tên Job đại diện"
            placeholder="VD: Tháng 5 – Đợt 1"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            size="md"
          />
          <SheetSelector
            label="Tên Tab Sheet Nguồn"
            required
            value={formData.sheetName}
            onChange={(val) => setFormData({ ...formData, sheetName: val })}
            sourceSheetId={formData.sourceSheetId}
          />
        </SimpleGrid>

        {opened && (
          <Paper p="md" radius="md" mb="md" withBorder style={{ background: 'var(--mantine-color-default-hover)' }}>
            <Text size="xs" fw={700} tt="uppercase" c="dimmed" mb="sm" style={{ letterSpacing: 0.8 }}>
              Tùy chỉnh ghi đè tài nguyên Drive (Tùy chọn)
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <TextInput label="Source Sheet ID" placeholder="Để trống = lấy từ Config" value={formData.sourceSheetId} onChange={(e) => setFormData({ ...formData, sourceSheetId: e.target.value })} size="md" />
              <TextInput label="Template ID" placeholder="Để trống = lấy từ Config" value={formData.templateId} onChange={(e) => setFormData({ ...formData, templateId: e.target.value })} size="md" />
              <TextInput label="Folder ID" placeholder="Để trống = lấy từ Config" value={formData.folderId} onChange={(e) => setFormData({ ...formData, folderId: e.target.value })} size="md" />
            </SimpleGrid>
          </Paper>
        )}

        <Group justify="space-between" mt="xl">
          <Button variant="subtle" size="sm" color="gray" onClick={toggle} leftSection={<IconSettings size={15} />}>
            {opened ? 'Thu gọn nâng cao' : 'Tùy chọn nâng cao (Template ID / Folder ID)'}
          </Button>
          <Button
            variant="gradient"
            gradient={{ from: 'indigo.6', to: 'cyan.5', deg: 135 }}
            radius="md"
            size="md"
            fw={700}
            leftSection={<IconPlus size={18} />}
            onClick={submitJob}
            loading={loading}
            style={{ boxShadow: '0 4px 14px var(--glow-indigo)' }}
          >
            Nạp Job vào Hàng Đợi
          </Button>
        </Group>
      </Paper>
    </Stack>
  );
}
