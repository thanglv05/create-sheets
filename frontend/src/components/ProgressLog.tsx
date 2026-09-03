'use client';
import { Paper, Progress, Text, Stack, Group, ScrollArea, ThemeIcon, Badge, Loader } from '@mantine/core';
import { IconCheck, IconX, IconRefresh, IconAlertTriangle } from '@tabler/icons-react';
import { StreamEvent } from '@/hooks/useStreamTask';

interface ProgressLogProps {
  loading: boolean;
  progress: { current: number; total: number };
  logs: StreamEvent[];
  isDone: boolean;
}

function StatusIcon({ status }: { status?: string }) {
  if (status === 'success') return <IconCheck size={12} />;
  if (status === 'error') return <IconX size={12} />;
  if (status === 'already_exists') return <IconAlertTriangle size={12} />;
  return <IconRefresh size={12} className="spinning" />;
}

function statusColor(status?: string) {
  if (status === 'success') return 'teal';
  if (status === 'error') return 'red';
  if (status === 'already_exists') return 'orange';
  return 'indigo';
}

function statusLabel(status?: string) {
  if (status === 'success') return 'Thành công';
  if (status === 'error') return 'Lỗi';
  if (status === 'already_exists') return 'Đã tồn tại';
  return 'Đang xử lý...';
}

export default function ProgressLog({ loading, progress, logs, isDone }: ProgressLogProps) {
  if (!loading && logs.length === 0) return null;

  const percentage = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;
  const successCount = logs.filter(l => l.status === 'success').length;
  const errorCount = logs.filter(l => l.status === 'error').length;

  return (
    <Paper withBorder p="lg" radius="lg" mt="xl" style={{ background: 'var(--mantine-color-default-hover)' }}>
      <Stack gap="md">
        {/* Header */}
        <Group justify="space-between" align="center">
          <Group gap="xs">
            {loading && !isDone && <Loader size={16} color="indigo" />}
            <Text fw={700} size="sm">
              {isDone ? '✅ Hoàn tất quá trình xử lý' : '⚡ Đang thực hiện tác vụ...'}
            </Text>
          </Group>
          <Group gap="xs">
            {successCount > 0 && <Badge color="teal" size="sm" radius="md">✓ {successCount} thành công</Badge>}
            {errorCount > 0 && <Badge color="red" size="sm" radius="md">✗ {errorCount} lỗi</Badge>}
            <Badge color="indigo" variant="light" size="sm" radius="md">
              {progress.current} / {progress.total}
            </Badge>
          </Group>
        </Group>

        {/* Progress Bar */}
        <Progress
          value={percentage}
          animated={loading && !isDone}
          color={isDone ? (errorCount > 0 ? 'orange' : 'teal') : 'indigo'}
          size="md"
          radius="xl"
        />

        {/* Live Log */}
        <ScrollArea h={240} type="auto" offsetScrollbars scrollbarSize={6}>
          <Stack gap={6}>
            {logs.map((log, i) => {
              const label = log.url || log.input || log.email || '';
              const isProcessing = log.status === 'processing';
              return (
                <Group
                  key={i}
                  gap="xs"
                  align="flex-start"
                  wrap="nowrap"
                  style={{
                    background: isProcessing ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                    borderRadius: 8,
                    padding: '6px 10px',
                    border: isProcessing ? '1px solid rgba(99, 102, 241, 0.2)' : '1px solid transparent'
                  }}
                >
                  <ThemeIcon
                    size={22}
                    radius="xl"
                    color={statusColor(log.status)}
                    variant="light"
                    style={{ flexShrink: 0, marginTop: 1 }}
                  >
                    <StatusIcon status={log.status} />
                  </ThemeIcon>
                  <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                    <Text size="xs" fw={500} style={{ wordBreak: 'break-all', lineHeight: 1.4 }}>
                      {label}
                      {log.serviceName && (
                        <Text span size="xs" c="dimmed"> — {log.serviceName}</Text>
                      )}
                    </Text>
                    {log.status === 'error' && log.error && (
                      <Text size="xs" c="red" fw={500} style={{ wordBreak: 'break-all' }}>
                        ⚠ {log.error}
                      </Text>
                    )}
                    {(log.status === 'success' || log.status === 'already_exists') && log.fileUrl && (
                      <a
                        href={log.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: '11px', color: 'var(--mantine-color-indigo-filled)', fontWeight: 600 }}
                      >
                        🔗 Mở Google Sheet {log.sheetTitle ? `(${log.sheetTitle})` : ''}
                      </a>
                    )}
                  </Stack>
                  <Badge
                    size="xs"
                    color={statusColor(log.status)}
                    variant="light"
                    style={{ flexShrink: 0 }}
                  >
                    {statusLabel(log.status)}
                  </Badge>
                </Group>
              );
            })}
          </Stack>
        </ScrollArea>
      </Stack>

      <style>{`
        .spinning {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </Paper>
  );
}
