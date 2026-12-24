'use client';
import { Paper, Title, Text, Group, Select, ThemeIcon, Button, Badge, ActionIcon, Tooltip, Stack, Switch } from '@mantine/core';
import { IconTerminal, IconTrash, IconFilter, IconArrowDown, IconPlayerPlay, IconCopy } from '@tabler/icons-react';
import { useAppStore } from '@/store/useAppStore';
import { useState, useRef, useEffect } from 'react';
import PageHeader from './PageHeader';

export default function LogsTab() {
  const { logs, jobs, clearLogs } = useAppStore();
  const [filter, setFilter] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const viewportRef = useRef<HTMLDivElement>(null);

  const filteredLogs = filter ? logs.filter(l => l.jobId === filter) : logs;

  // Auto scroll to bottom
  useEffect(() => {
    if (autoScroll && viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const getColor = (level: string, message: string) => {
    if (level === 'error' || message.includes('❌') || message.toLowerCase().includes('lỗi')) return '#fa5252'; // red
    if (level === 'success' || message.includes('✅') || message.includes('thành công')) return '#40c057'; // green
    if (message.includes('⚠️')) return '#fcc419'; // yellow
    if (message.includes('🚀') || message.includes('Bắt đầu') || message.includes('⚡')) return '#38bdf8'; // blue
    return '#c1c2c5'; // default text color
  };

  const formatMessage = (msg: string) => {
    return msg.replace(/(\[[^\]]+\])/g, '<strong style="color: #818cf8">$1</strong>');
  };

  const copyLogs = () => {
    const text = filteredLogs.map(l => `[${new Date(l.ts).toLocaleTimeString()}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(text);
  };

  return (
    <Stack gap="xl">
      <PageHeader
        title="Log"
        description="Log realtime từ backend và các job đang chạy."
        actions={
          <>
            <Button variant="default" leftSection={<IconCopy size={15} />} onClick={copyLogs} disabled={filteredLogs.length === 0}>
              Sao chép
            </Button>
            <Button variant="subtle" color="red" leftSection={<IconTrash size={15} />} onClick={clearLogs} disabled={logs.length === 0}>
              Xóa log
            </Button>
          </>
        }
      />

      {/* ── Terminal Console ───────────────────────────────────────────── */}
      <Paper p="lg" radius="lg" className="panel">
        <Group justify="space-between" mb="md" align="center" wrap="wrap">
          <Group gap="md">
            <Group gap="xs">
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'var(--mantine-color-pine-5)',
                  display: 'inline-block'
                }}
                className="live-dot"
              />
              <Text size="xs" fw={600} c="dimmed">
                Console Stream Output
              </Text>
            </Group>
            <Badge color="gray" variant="light" size="sm">
              {filteredLogs.length} dòng
            </Badge>
          </Group>

          <Group gap="sm">
            <Switch
              label="Tự động cuộn"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.currentTarget.checked)}
              size="xs"
              color="gray"
            />
            <Select
              size="xs"
              placeholder="Lọc theo Job..."
              leftSection={<IconFilter size={14} />}
              data={jobs.map(j => ({ value: j.id, label: j.name }))}
              value={filter}
              onChange={setFilter}
              clearable
              w={220}
            />
          </Group>
        </Group>

        <Paper
          p="md"
          radius="md"
          ref={viewportRef}
          style={{
            background: 'var(--input-bg)',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: 13,
            height: 600,
            overflowY: 'auto',
            lineHeight: 1.65,
            border: '1px solid var(--border-subtle)'
          }}
        >
          {filteredLogs.length === 0 ? (
            <Text c="dimmed" fs="italic" ta="center" py={60} size="sm">
              Chưa có bản ghi nào. Hãy kích hoạt một tác vụ để xem logs thời gian thực.
            </Text>
          ) : (
            filteredLogs.map((l, i) => (
              <div key={i} style={{ marginBottom: 4, color: getColor(l.level, l.message), display: 'flex', gap: 12 }}>
                <span style={{ opacity: 0.45, flexShrink: 0, userSelect: 'none' }}>[{new Date(l.ts).toLocaleTimeString()}]</span>
                <span dangerouslySetInnerHTML={{ __html: formatMessage(l.message) }} style={{ wordBreak: 'break-all' }} />
              </div>
            ))
          )}
        </Paper>
      </Paper>
    </Stack>
  );
}
