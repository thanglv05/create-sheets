'use client';
import {
  Title, Text, Group, Badge, Table, Progress, ActionIcon,
  Modal, ScrollArea, Button, Stack, RingProgress, Collapse, ThemeIcon,
  Tooltip, Paper, Box, Pagination, Select, TextInput, SegmentedControl
} from '@mantine/core';
import {
  IconTrash, IconTerminal, IconX, IconClock, IconPlayerPlay,
  IconCheck, IconAlertCircle, IconChevronDown, IconChevronUp,
  IconListCheck, IconFilter, IconSparkles, IconExternalLink,
  IconSearch, IconLayersIntersect
} from '@tabler/icons-react';
import { useAppStore } from '@/store/useAppStore';
import axios from 'axios';
import { notifications } from '@mantine/notifications';
import { useDisclosure } from '@mantine/hooks';
import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useRef } from 'react';

// ─── Elapsed time hook ────────────────────────────────────────────────────────
function useElapsed(startedAt: string | null) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!startedAt) { setElapsed(0); return; }
    const update = () => setElapsed(Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  return elapsed;
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m${s}s`;
}

// ─── Running Job Banner (Linear Style) ────────────────────────────────────────
function RunningJobBanner({ job }: { job: any }) {
  const elapsed = useElapsed(job.startedAt);
  const pct = job.progress?.total > 0
    ? Math.round((job.progress.current / job.progress.total) * 100)
    : 0;

  const eta = job.progress?.total > 0 && job.progress.current > 0 && elapsed > 0
    ? Math.round((elapsed / job.progress.current) * (job.progress.total - job.progress.current))
    : null;

  const lastLog = job.logs?.length > 0 ? job.logs[job.logs.length - 1] : null;

  return (
    <Paper
      p="lg"
      radius="lg"
      className="glass-panel ambient-glow-indigo"
      style={{
        border: '1px solid var(--mantine-color-indigo-6)',
        boxShadow: '0 8px 30px var(--glow-indigo)',
      }}
    >
      <Group justify="space-between" wrap="nowrap" mb="sm">
        <Group gap="xs">
          <ThemeIcon color="indigo" variant="gradient" gradient={{ from: 'indigo.6', to: 'cyan.5', deg: 135 }} size="md" radius="xl">
            <IconPlayerPlay size={14} />
          </ThemeIcon>
          <div>
            <Group gap="xs" align="center">
              <Text fw={700} size="sm" c="indigo">Đang xử lý: {job.name}</Text>
              <Badge size="xs" color="indigo" variant="dot">Live</Badge>
            </Group>
          </div>
        </Group>
        <Group gap="lg">
          <Group gap="xs">
            <IconClock size={14} style={{ opacity: 0.6 }} />
            <Text size="xs" c="dimmed" fw={600}>
              Đã chạy: <b style={{ color: 'var(--mantine-color-text)' }}>{formatDuration(elapsed)}</b>
              {eta !== null && ` · ETA: ~${formatDuration(eta)}`}
            </Text>
          </Group>
          {job.progress?.total > 0 && (
            <Badge size="sm" color="indigo" variant="filled">
              {job.progress.current} / {job.progress.total} URL
            </Badge>
          )}
        </Group>
      </Group>

      <Progress
        value={pct}
        animated
        color="indigo"
        size="md"
        radius="xl"
        mb="xs"
      />

      {lastLog && (
        <Text size="xs" c="dimmed" style={{ fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          ▶ {lastLog.message}
        </Text>
      )}
    </Paper>
  );
}

// ─── Status icon helper ───────────────────────────────────────────────────────
function StatusIcon({ status }: { status: string }) {
  if (status === 'done') return <ThemeIcon color="teal" variant="light" size="sm" radius="xl"><IconCheck size={12} /></ThemeIcon>;
  if (status === 'error') return <ThemeIcon color="red" variant="light" size="sm" radius="xl"><IconAlertCircle size={12} /></ThemeIcon>;
  if (status === 'running') return <ThemeIcon color="indigo" variant="light" size="sm" radius="xl"><IconPlayerPlay size={12} /></ThemeIcon>;
  return <ThemeIcon color="orange" variant="light" size="sm" radius="xl"><IconClock size={12} /></ThemeIcon>;
}

function getLogStyle(msg: string, level?: string) {
  if (level === 'error' || msg.includes('❌') || msg.toLowerCase().includes('lỗi')) return '#fa5252';
  if (level === 'success' || msg.includes('✅') || msg.includes('thành công')) return '#40c057';
  if (msg.includes('🚀') || msg.includes('🔍')) return '#38bdf8';
  return undefined;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function JobsTab() {
  const { jobs, fetchJobs, isQueueRunning, jobStatusFilter, setJobStatusFilter } = useAppStore();
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [modalOpened, { open, close }] = useDisclosure(false);
  const logBottomRef = useRef<HTMLDivElement>(null);

  // ── Pagination & Search State ──
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [search, setSearch] = useState<string>('');

  const statusFilter = jobStatusFilter || 'all';

  const handleStatusChange = (val: string) => {
    setJobStatusFilter(val);
    setPage(1);
    if (typeof window !== 'undefined') {
      const newUrl = val === 'all' ? '/?tab=jobs' : `/?tab=jobs&status=${val}`;
      window.history.replaceState(null, '', newUrl);
    }
  };

  // Keep modal log in sync with live job data
  useEffect(() => {
    if (modalOpened && selectedJob) {
      const live = jobs.find(j => j.id === selectedJob.id);
      if (live) setSelectedJob(live);
    }
  }, [jobs, modalOpened]);

  // Auto scroll log to bottom
  useEffect(() => {
    if (modalOpened) logBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedJob?.logs?.length, modalOpened]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'orange';
      case 'running': return 'indigo';
      case 'done': return 'teal';
      case 'error': return 'red';
      default: return 'gray';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Chờ';
      case 'running': return 'Đang chạy';
      case 'done': return 'Hoàn thành';
      case 'error': return 'Lỗi';
      default: return status;
    }
  };

  const deleteJob = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa job này?')) return;
    try {
      await axios.delete(`/api/run/jobs/${id}`);
      fetchJobs();
      notifications.show({ title: 'Đã xóa', message: 'Xóa job thành công!', color: 'teal' });
    } catch {
      notifications.show({ title: 'Lỗi', message: 'Không thể xóa job!', color: 'red' });
    }
  };

  const clearHistory = async () => {
    if (!confirm('Xóa tất cả jobs đã hoàn thành và lỗi?')) return;
    try {
      await axios.delete('/api/run/history');
      fetchJobs();
      notifications.show({ title: 'Đã xóa', message: 'Đã xóa lịch sử jobs hoàn thành/lỗi!', color: 'teal' });
    } catch {
      notifications.show({ title: 'Lỗi', message: 'Không thể xóa lịch sử!', color: 'red' });
    }
  };

  const runningJob = jobs.find(j => j.status === 'running');

  // Stats
  const counts = useMemo(() => ({
    all: jobs.length,
    pending: jobs.filter(j => j.status === 'pending').length,
    running: jobs.filter(j => j.status === 'running').length,
    done: jobs.filter(j => j.status === 'done').length,
    error: jobs.filter(j => j.status === 'error').length,
  }), [jobs]);

  // ── Filtered & Paginated Jobs ──
  const filteredJobs = useMemo(() => {
    let result = jobs;

    // Filter by status
    if (statusFilter && statusFilter !== 'all') {
      result = result.filter(j => j.status === statusFilter);
    }

    // Filter by search keyword
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(j =>
        (j.name || '').toLowerCase().includes(q) ||
        (j.config?.sheetName || '').toLowerCase().includes(q) ||
        (j.id || '').toLowerCase().includes(q)
      );
    }

    return result;
  }, [jobs, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / pageSize));

  // Reset to page 1 if page exceeds totalPages
  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [totalPages, page]);

  const paginatedJobs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredJobs.slice(start, start + pageSize);
  }, [filteredJobs, page, pageSize]);

  const startRecord = filteredJobs.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = Math.min(page * pageSize, filteredJobs.length);

  return (
    <Stack gap="xl">
      {/* ── Page Header ────────────────────────────────────────────────── */}
      <Paper
        p="xl"
        radius="lg"
        className="glass-panel ambient-glow-indigo"
        style={{
          borderLeft: '4px solid var(--mantine-color-blue-6)',
        }}
      >
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="md">
            <ThemeIcon
              size={54}
              radius="xl"
              variant="gradient"
              gradient={{ from: 'blue.6', to: 'indigo.5', deg: 135 }}
              style={{
                boxShadow: '0 6px 20px var(--glow-indigo)',
                flexShrink: 0,
              }}
            >
              <IconListCheck size="1.8rem" stroke={1.6} />
            </ThemeIcon>
            <div>
              <Group gap="xs" align="center">
                <Title order={2} fw={800} style={{ letterSpacing: '-0.5px' }}>
                  Danh Sách & Quản Lý Jobs
                </Title>
                <Badge color="blue" variant="filled" size="sm">
                  {jobs.length} Nhiệm vụ
                </Badge>
              </Group>
              <Text size="sm" c="dimmed" mt={4}>
                Theo dõi hàng đợi tự động hóa dữ liệu, tiến độ realtime và nhật ký từng tác vụ
              </Text>
            </div>
          </Group>

          <Group gap="sm">
            {(counts.done > 0 || counts.error > 0) && !isQueueRunning && (
              <Button
                size="sm"
                variant="light"
                color="red"
                radius="md"
                onClick={clearHistory}
              >
                Xóa lịch sử ({counts.done + counts.error})
              </Button>
            )}
          </Group>
        </Group>
      </Paper>

      {/* Live running banner */}
      {runningJob && <RunningJobBanner job={runningJob} />}

      {/* ── Jobs Table Section with Filter & Pagination ─────────────────── */}
      <Paper p="xl" radius="lg" className="glass-panel">
        {/* Controls Toolbar */}
        <Group justify="space-between" mb="lg" align="center" wrap="wrap">
          {/* Status Filter Tabs */}
          <SegmentedControl
            value={statusFilter}
            onChange={handleStatusChange}
            data={[
              { label: `Tất cả (${counts.all})`, value: 'all' },
              { label: `Chờ (${counts.pending})`, value: 'pending' },
              { label: `Đang chạy (${counts.running})`, value: 'running' },
              { label: `Xong (${counts.done})`, value: 'done' },
              { label: `Lỗi (${counts.error})`, value: 'error' },
            ]}
            size="sm"
            radius="md"
          />

          {/* Search Input */}
          <TextInput
            placeholder="Tìm theo tên Job, Sheet..."
            leftSection={<IconSearch size={15} />}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            w={280}
            size="sm"
            radius="md"
            rightSection={search && (
              <ActionIcon size="xs" variant="subtle" onClick={() => { setSearch(''); setPage(1); }}>
                <IconX size={12} />
              </ActionIcon>
            )}
          />
        </Group>

        {filteredJobs.length === 0 ? (
          <Paper py={40} ta="center" radius="md" withBorder style={{ background: 'var(--mantine-color-default-hover)' }}>
            <ThemeIcon size={48} radius="xl" color="gray" variant="light" mb="xs">
              <IconListCheck size={24} stroke={1.5} />
            </ThemeIcon>
            <Text c="dimmed" fs="italic" size="sm">
              {jobs.length === 0
                ? 'Không có job nào trong hàng đợi.'
                : 'Không tìm thấy job nào khớp với bộ lọc.'}
            </Text>
          </Paper>
        ) : (
          <>
            <Table striped withTableBorder highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th style={{ width: 32 }}></Table.Th>
                  <Table.Th style={{ fontWeight: 700 }}>Tên Job & Thời Điểm Tạo</Table.Th>
                  <Table.Th style={{ width: 130, fontWeight: 700 }}>Trạng thái</Table.Th>
                  <Table.Th style={{ fontWeight: 700 }}>Tiến độ</Table.Th>
                  <Table.Th style={{ width: 130, fontWeight: 700 }}>Thời gian chạy</Table.Th>
                  <Table.Th style={{ width: 90, textAlign: 'right', fontWeight: 700 }}>Hành động</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {paginatedJobs.map((job) => (
                  <JobRow
                    key={job.id}
                    job={job}
                    getStatusColor={getStatusColor}
                    getStatusLabel={getStatusLabel}
                    onViewLog={() => { setSelectedJob(job); open(); }}
                    onDelete={() => deleteJob(job.id)}
                  />
                ))}
              </Table.Tbody>
            </Table>

            {/* ── Modern Pagination Controls Bar ── */}
            <Group justify="space-between" align="center" mt="lg" wrap="wrap">
              <Group gap="xs">
                <Text size="xs" c="dimmed">
                  Hiển thị <b style={{ color: 'var(--mantine-color-text)' }}>{startRecord} - {endRecord}</b> trên tổng số <b style={{ color: 'var(--mantine-color-text)' }}>{filteredJobs.length}</b> jobs
                </Text>
              </Group>

              <Group gap="sm" align="center">
                <Group gap={6} align="center">
                  <Text size="xs" c="dimmed">Số dòng:</Text>
                  <Select
                    data={[
                      { value: '5', label: '5' },
                      { value: '10', label: '10' },
                      { value: '20', label: '20' },
                      { value: '50', label: '50' },
                      { value: '100', label: '100' },
                    ]}
                    value={String(pageSize)}
                    onChange={(val) => {
                      setPageSize(Number(val) || 10);
                      setPage(1);
                    }}
                    size="xs"
                    w={75}
                    radius="md"
                  />
                </Group>

                <Pagination
                  total={totalPages}
                  value={page}
                  onChange={setPage}
                  color="blue"
                  radius="md"
                  size="sm"
                  withEdges
                />
              </Group>
            </Group>
          </>
        )}
      </Paper>

      {/* Log Detail Modal */}
      <Modal
        opened={modalOpened}
        onClose={close}
        title={
          <Group gap="xs">
            <IconTerminal size={18} />
            <Text fw={700} size="md">Log chi tiết: {selectedJob?.name}</Text>
            {selectedJob?.status === 'running' && (
              <Badge color="indigo" size="xs" variant="dot">Live</Badge>
            )}
          </Group>
        }
        size="xl"
        radius="lg"
      >
        {selectedJob && (
          <Stack gap="md">
            <Group gap="xl" p="sm" style={{ background: 'var(--mantine-color-default-hover)', borderRadius: 8 }}>
              <div>
                <Text size="xs" c="dimmed">Trạng thái</Text>
                <Badge color={getStatusColor(selectedJob.status)} variant="light" size="sm">
                  {getStatusLabel(selectedJob.status)}
                </Badge>
              </div>
              {selectedJob.progress?.total > 0 && (
                <div>
                  <Text size="xs" c="dimmed">Tiến độ</Text>
                  <Text size="sm" fw={700}>{selectedJob.progress.current} / {selectedJob.progress.total}</Text>
                </div>
              )}
              {selectedJob.startedAt && (
                <div>
                  <Text size="xs" c="dimmed">Bắt đầu</Text>
                  <Text size="sm">{new Date(selectedJob.startedAt).toLocaleTimeString('vi-VN')}</Text>
                </div>
              )}
              {selectedJob.completedAt && (
                <div>
                  <Text size="xs" c="dimmed">Kết thúc</Text>
                  <Text size="sm">{new Date(selectedJob.completedAt).toLocaleTimeString('vi-VN')}</Text>
                </div>
              )}
            </Group>

            <ScrollArea h={420} type="always" offsetScrollbars>
              <div
                style={{
                  background: 'var(--input-bg)',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: 12.5,
                  lineHeight: 1.7,
                  padding: '10px 14px',
                  borderRadius: 8,
                  border: '1px solid var(--border-subtle)'
                }}
              >
                {!selectedJob.logs || selectedJob.logs.length === 0 ? (
                  <Text c="dimmed" fs="italic" size="sm">Chưa có log nào được ghi nhận...</Text>
                ) : (
                  selectedJob.logs.map((log: any, idx: number) => (
                    <div key={idx} style={{ display: 'flex', gap: 10, marginBottom: 2 }}>
                      <span style={{ opacity: 0.4, flexShrink: 0, minWidth: 70 }}>
                        {log.ts ? new Date(log.ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--:--'}
                      </span>
                      <span style={{ color: getLogStyle(log.message, log.level) }}>{log.message}</span>
                    </div>
                  ))
                )}
                <div ref={logBottomRef} />
              </div>
            </ScrollArea>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}

// ─── Job Row (sub-component with elapsed timer) ───────────────────────────────
function JobRow({ job, getStatusColor, getStatusLabel, onViewLog, onDelete }: any) {
  const elapsed = useElapsed(job.status === 'running' ? job.startedAt : null);
  const pct = job.progress?.total > 0 ? Math.round((job.progress.current / job.progress.total) * 100) : 0;

  const duration = (() => {
    if (job.completedAt && job.startedAt) {
      const secs = Math.round((new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime()) / 1000);
      return formatDuration(secs);
    }
    if (job.status === 'running') return formatDuration(elapsed);
    return null;
  })();

  const eta = job.status === 'running' && job.progress?.total > 0 && job.progress.current > 0 && elapsed > 0
    ? Math.round((elapsed / job.progress.current) * (job.progress.total - job.progress.current))
    : null;

  return (
    <Table.Tr style={job.status === 'running' ? { background: 'rgba(92, 124, 250, 0.05)' } : undefined}>
      <Table.Td>
        {job.status === 'running' ? (
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--mantine-color-indigo-5)' }} className="live-dot" />
        ) : (
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: `var(--mantine-color-${getStatusColor(job.status)}-4)` }} />
        )}
      </Table.Td>
      <Table.Td>
        <Text fw={700} size="sm">{job.name}</Text>
        <Text size="xs" c="dimmed">{new Date(job.createdAt).toLocaleString('vi-VN')}</Text>
      </Table.Td>
      <Table.Td>
        <Badge color={getStatusColor(job.status)} variant="light" size="sm">
          {getStatusLabel(job.status)}
        </Badge>
      </Table.Td>
      <Table.Td>
        {job.progress?.total > 0 ? (
          <Stack gap={4}>
            <Group gap="xs" wrap="nowrap">
              <Progress
                value={pct}
                size="sm"
                color={getStatusColor(job.status)}
                animated={job.status === 'running'}
                style={{ flex: 1, minWidth: 80 }}
              />
              <Text size="xs" fw={700} style={{ flexShrink: 0 }}>{pct}%</Text>
            </Group>
            <Text size="xs" c="dimmed">{job.progress.current} / {job.progress.total}</Text>
          </Stack>
        ) : (
          <Text size="xs" c="dimmed">–</Text>
        )}
      </Table.Td>
      <Table.Td>
        {duration ? (
          <Stack gap={2}>
            <Group gap={4}>
              <IconClock size={12} style={{ opacity: 0.5 }} />
              <Text size="xs" fw={600}>{duration}</Text>
            </Group>
            {eta !== null && (
              <Text size="xs" c="dimmed">ETA ~{formatDuration(eta)}</Text>
            )}
          </Stack>
        ) : (
          <Text size="xs" c="dimmed">–</Text>
        )}
      </Table.Td>
      <Table.Td style={{ textAlign: 'right' }}>
        <Group gap="xs" justify="flex-end">
          <Tooltip label="Xem logs chi tiết" withArrow position="left">
            <ActionIcon color="indigo" variant="subtle" onClick={onViewLog} size="md">
              <IconTerminal size={16} />
            </ActionIcon>
          </Tooltip>
          {job.status === 'pending' && (
            <Tooltip label="Xóa job" withArrow position="left">
              <ActionIcon color="red" variant="subtle" onClick={onDelete} size="md">
                <IconTrash size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
