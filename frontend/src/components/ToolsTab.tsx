'use client';
import {
  Paper, Title, Text, Tabs, TextInput, Textarea, Button,
  Table, Group, SimpleGrid, ActionIcon, MultiSelect,
  Collapse, Select, ThemeIcon, Box, Badge, NumberInput,
  SegmentedControl, Stack, Tooltip, CopyButton, Checkbox
} from '@mantine/core';
import {
  IconUsers, IconLink, IconUpload, IconTag, IconRobot,
  IconSearch, IconPlus, IconTrash, IconSettings, IconTool,
  IconMail, IconTargetArrow, IconChevronDown, IconChevronUp,
  IconCopy, IconSparkles, IconLayersIntersect, IconClipboard,
  IconEraser, IconArrowRight, IconCheck, IconExternalLink,
  IconFolder, IconFileSpreadsheet
} from '@tabler/icons-react';
import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { notifications } from '@mantine/notifications';
import { useDisclosure } from '@mantine/hooks';
import SheetSelector from './SheetSelector';
import DriveFileSelector from './DriveFileSelector';
import { useAppStore } from '@/store/useAppStore';
import { useStreamTask } from '@/hooks/useStreamTask';
import ProgressLog from './ProgressLog';

// ─── Tool Themes Configuration ──────────────────────────────────────────────
interface ToolMeta {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<any>;
  gradient: { from: string; to: string; deg: number };
  color: string;
  glowClass: string;
  textClass: string;
  description: string;
}

const TOOLS_CONFIG: Record<string, ToolMeta> = {
  'customer-confirmed': {
    id: 'customer-confirmed',
    label: 'Tìm Khách Chốt',
    shortLabel: 'Khách chốt',
    icon: IconUsers,
    gradient: { from: 'rose.6', to: 'pink.5', deg: 135 },
    color: 'rose',
    glowClass: 'ambient-glow-rose',
    textClass: 'gradient-text-rose',
    description: 'Quét tự động toàn bộ sheet để tìm các URL có trạng thái khách chốt và đối soát với file Google Sheets tương ứng trong Drive.',
  },
  'get-url': {
    id: 'get-url',
    label: 'Tra Cứu Link File',
    shortLabel: 'Tra link file',
    icon: IconLink,
    gradient: { from: 'cyan.6', to: 'blue.5', deg: 135 },
    color: 'cyan',
    glowClass: 'ambient-glow-cyan',
    textClass: 'gradient-text-cyan',
    description: 'Tra cứu hàng loạt link Google Sheets theo danh sách tên file hoặc tên miền website.',
  },
  'push-data': {
    id: 'push-data',
    label: 'Push Data Đơn Lẻ',
    shortLabel: 'Push data',
    icon: IconUpload,
    gradient: { from: 'teal.6', to: 'emerald.5', deg: 135 },
    color: 'teal',
    glowClass: 'ambient-glow-emerald',
    textClass: 'gradient-text-emerald',
    description: 'Gọi external API để lấy dữ liệu Excel và điền tự động vào đúng tab trong Google Sheets theo từng Set ID.',
  },
  'update-status': {
    id: 'update-status',
    label: 'Cập Nhật Trạng Thái',
    shortLabel: 'Cập nhật TT',
    icon: IconTag,
    gradient: { from: 'amber.6', to: 'orange.5', deg: 135 },
    color: 'orange',
    glowClass: 'ambient-glow-amber',
    textClass: 'gradient-text-amber',
    description: 'Tìm kiếm danh sách URL trong Google Sheet và ghi chú trạng thái tiến độ vào cột chỉ định.',
  },
  'scrape-info': {
    id: 'scrape-info',
    label: 'AI Scrape & Điền Thông Tin',
    shortLabel: 'Điền Info',
    icon: IconRobot,
    gradient: { from: 'violet.6', to: 'grape.5', deg: 135 },
    color: 'grape',
    glowClass: 'ambient-glow-violet',
    textClass: 'gradient-text-violet',
    description: 'Tự động cào dữ liệu doanh nghiệp từ website (Tên công ty, Hotline, Địa chỉ...) và ghi vào tab THÔNG TIN.',
  },
  'add-single-tab': {
    id: 'add-single-tab',
    label: 'Thêm Tab Dịch Vụ Đơn Lẻ',
    shortLabel: 'Thêm Tab',
    icon: IconPlus,
    gradient: { from: 'indigo.6', to: 'blue.5', deg: 135 },
    color: 'indigo',
    glowClass: 'ambient-glow-indigo',
    textClass: 'gradient-text-indigo',
    description: 'Sao chép và tạo các tab dịch vụ đơn lẻ từ template chuẩn vào danh sách các file Google Sheets đang hoạt động.',
  },
  'insert-email': {
    id: 'insert-email',
    label: 'Điền Email & Bảo Mật',
    shortLabel: 'Điền Email',
    icon: IconMail,
    gradient: { from: 'teal.6', to: 'cyan.5', deg: 135 },
    color: 'teal',
    glowClass: 'ambient-glow-teal',
    textClass: 'gradient-text-teal',
    description: 'Tự động tìm kiếm file Sheet và điền thông tin Gmail, Password, App Password, 2FA và Recovery vào tab THÔNG TIN.',
  },
  'insert-target-url': {
    id: 'insert-target-url',
    label: 'Điền Target URL',
    shortLabel: 'Target URL',
    icon: IconTargetArrow,
    gradient: { from: 'pink.6', to: 'violet.5', deg: 135 },
    color: 'pink',
    glowClass: 'ambient-glow-fuchsia',
    textClass: 'gradient-text-fuchsia',
    description: 'Tự động tìm file Google Sheets tương ứng và điền URL đích vào ô B1 (TARGET) trong tab THÔNG TIN.',
  },
};

// ─── Reusable Helper Components ─────────────────────────────────────────────

/** Header bar with line count & quick actions for textareas */
function InputToolbar({
  text,
  onClear,
  onPasteSample,
  sampleText,
  label,
  description,
  required,
}: {
  text: string;
  onClear: () => void;
  onPasteSample?: () => void;
  sampleText?: string;
  label: string;
  description?: string;
  required?: boolean;
}) {
  const lineCount = text.split('\n').filter(l => l.trim()).length;

  return (
    <Group justify="space-between" align="flex-end" mb={6} wrap="wrap">
      <div>
        <Group gap={6} align="center">
          <Text size="sm" fw={700}>
            {label}
            {required && <span style={{ color: 'var(--mantine-color-red-6)', marginLeft: 4 }}>*</span>}
          </Text>
          {lineCount > 0 && (
            <Badge size="xs" variant="light" color="indigo" radius="md">
              {lineCount} dòng
            </Badge>
          )}
        </Group>
        {description && (
          <Text size="xs" c="dimmed" mt={1}>
            {description}
          </Text>
        )}
      </div>

      <Group gap={6}>
        {onPasteSample && (
          <Tooltip label="Dán dữ liệu mẫu thử nghiệm" withArrow>
            <Button
              variant="subtle"
              size="compact-xs"
              color="gray"
              leftSection={<IconClipboard size={12} />}
              onClick={onPasteSample}
            >
              Mẫu thử
            </Button>
          </Tooltip>
        )}
        {text && (
          <>
            <CopyButton value={text}>
              {({ copied, copy }) => (
                <Tooltip label={copied ? 'Đã sao chép' : 'Sao chép toàn bộ'} withArrow>
                  <ActionIcon size="xs" variant="subtle" color={copied ? 'teal' : 'gray'} onClick={copy}>
                    {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
                  </ActionIcon>
                </Tooltip>
              )}
            </CopyButton>
            <Tooltip label="Xóa toàn bộ nội dung" withArrow>
              <ActionIcon size="xs" variant="subtle" color="red" onClick={onClear}>
                <IconEraser size={12} />
              </ActionIcon>
            </Tooltip>
          </>
        )}
      </Group>
    </Group>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function ToolsTab() {
  const [activeSubTab, setActiveSubTab] = useState<string>('customer-confirmed');
  const [loading, setLoading] = useState(false);

  const activeMeta = TOOLS_CONFIG[activeSubTab] || TOOLS_CONFIG['customer-confirmed'];
  const ActiveIcon = activeMeta.icon;

  // ── 1. Khách chốt ──
  const [ccSheetName, setCcSheetName] = useState('');
  const [ccResults, setCcResults] = useState<any[]>([]);

  // ── 2. Tra link file ──
  const [guItems, setGuItems] = useState('');
  const [guResults, setGuResults] = useState<any[]>([]);

  // ── 3. Push data ──
  const { config } = useAppStore();
  const [pushDataSource, setPushDataSource] = useState<'drive' | 'api'>('drive');
  const [pdRows, setPdRows] = useState<any[]>([{ sheetIdOrUrl: '', setId: '' }]);
  const [pdApiBase, setPdApiBase] = useState('');
  const [pdApiKey, setPdApiKey] = useState('');
  const [inputMode, setInputMode] = useState<'manual' | 'bulk'>('manual');
  const [bulkText, setBulkText] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [advancedOpened, { toggle: toggleAdvanced }] = useDisclosure(false);

  // ── 3b. Push Report from Google Drive Folder ──
  const [reportFolderUrl, setReportFolderUrl] = useState('https://drive.google.com/drive/folders/1pO7fYK1oKx6JJMvw95FMrDlTfp9MkOBm?usp=sharing');
  const [driveDestFolderId, setDriveDestFolderId] = useState('');
  const [driveServiceName, setDriveServiceName] = useState('Entity');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanItems, setScanItems] = useState<Array<{
    fileId: string;
    fileName: string;
    fileSize: number;
    prefix: string;
    matchedSheetId: string | null;
    matchedSheetName: string | null;
    matchedSheetUrl: string | null;
    status: 'matched' | 'unmatched';
    selected: boolean;
  }>>([]);
  const driveReportStream = useStreamTask();

  // ── 4. Cập nhật trạng thái ──
  const [usSheetName, setUsSheetName] = useState('');
  const [usStatusText, setUsStatusText] = useState('');
  const [usStatusCol, setUsStatusCol] = useState('');
  const [usUrls, setUsUrls] = useState('');

  // ── 5. Scrape info ──
  const [siUrls, setSiUrls] = useState('');
  const [siSpreadsheetId, setSiSpreadsheetId] = useState('');
  const scrapeStream = useStreamTask();

  // ── 6. Thêm Tab Đơn Lẻ ──
  const [astUrlsOrIds, setAstUrlsOrIds] = useState('');
  const [astServiceNames, setAstServiceNames] = useState<string[]>([]);
  const [astCount, setAstCount] = useState<number | string>('50');
  const astStream = useStreamTask();

  // ── 7. Điền Email ──
  const [ieUrls, setIeUrls] = useState('');
  const [ieEmailText, setIeEmailText] = useState('');
  const [ieEntityMode, setIeEntityMode] = useState<string>('One');
  const [ieDefaultRecovery, setIeDefaultRecovery] = useState('ilerarrewj7765754@hotmail.com');
  const [ieFillMode, setIeFillMode] = useState<'1-1' | 'custom_n' | 'all_same'>('1-1');
  const [ieSetsPerEmail, setIeSetsPerEmail] = useState<number>(2);
  const ieStream = useStreamTask();

  // ── 8. Điền Target URL ──
  const [ituUrls, setItuUrls] = useState('');
  const ituStream = useStreamTask();

  // Prefill API config
  useEffect(() => {
    if (config) {
      if (!pdApiKey && config.pushDataApiKey) setPdApiKey(config.pushDataApiKey);
      if (!pdApiBase && config.pushDataApiBase) setPdApiBase(config.pushDataApiBase);
      if (!driveDestFolderId && config.folderId) setDriveDestFolderId(config.folderId);
    }
  }, [config, pdApiKey, pdApiBase, driveDestFolderId]);

  // ── Calculations for Email Distribution Mode ──
  const ieUrlLines = useMemo(() => ieUrls.split('\n').map(u => u.trim()).filter(Boolean), [ieUrls]);
  const ieEmailLines = useMemo(() => ieEmailText.split('\n').map(l => l.trim()).filter(Boolean), [ieEmailText]);

  const estimatedProcessedCount = useMemo(() => {
    if (ieUrlLines.length === 0 || ieEmailLines.length === 0) return 0;
    return ieUrlLines.length;
  }, [ieUrlLines, ieEmailLines]);

  // ── Handlers ──
  const searchConfirmed = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/tools/customer-confirmed', { sheetName: ccSheetName });
      const results = res.data.results || [];
      setCcResults(results);
      notifications.show({
        title: results.length > 0 ? 'Khách chốt mới 🎯' : 'Kết quả',
        message: results.length > 0
          ? `Tìm thấy ${results.length} khách hàng ở trạng thái chốt đơn!`
          : 'Không tìm thấy khách hàng nào ở trạng thái chốt đơn.',
        color: results.length > 0 ? 'teal' : 'blue',
      });
    } catch (e: any) {
      notifications.show({ title: 'Lỗi', message: e.response?.data?.error || e.message, color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const getUrls = async () => {
    setLoading(true);
    try {
      const items = guItems.split('\n').map(i => i.trim()).filter(i => i);
      const res = await axios.post('/api/tools/sheet-urls', { items });
      setGuResults(res.data.results || []);
    } catch (e: any) {
      notifications.show({ title: 'Lỗi', message: e.response?.data?.error || e.message, color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const pushData = async () => {
    setLoading(true);
    try {
      const groups = pdRows
        .filter(r => r.sheetIdOrUrl && r.setId)
        .map(r => ({ sheetIdOrUrl: r.sheetIdOrUrl.trim(), setId: r.setId.trim() }));
      if (groups.length === 0) {
        notifications.show({ title: 'Cảnh báo', message: 'Vui lòng nhập ít nhất một nhiệm vụ hợp lệ!', color: 'orange' });
        return;
      }
      await axios.post('/api/tools/push-data-groups', { apiKey: pdApiKey, apiBase: pdApiBase, groups, services: selectedServices });
      notifications.show({ title: 'Đã tạo Job', message: `Đã tạo job push data cho ${groups.length} nhóm!`, color: 'teal', autoClose: 8000 });
    } catch (e: any) {
      notifications.show({ title: 'Lỗi', message: e.response?.data?.error || e.message, color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const handleScanReportFolder = async () => {
    if (!reportFolderUrl.trim()) {
      notifications.show({ title: 'Cảnh báo', message: 'Vui lòng nhập Link hoặc ID Thư mục Report!', color: 'orange' });
      return;
    }
    setScanLoading(true);
    try {
      const res = await axios.post('/api/tools/scan-report-drive', {
        reportFolderInput: reportFolderUrl,
        targetFolderId: driveDestFolderId || undefined,
      });
      const data = res.data;
      const itemsWithSelect = (data.items || []).map((it: any) => ({
        ...it,
        selected: it.status === 'matched',
      }));
      setScanItems(itemsWithSelect);
      notifications.show({
        title: 'Quét thành công 🎉',
        message: `Tìm thấy ${data.totalFiles} file. Đã khớp tự động ${data.matchedCount} Google Sheets!`,
        color: 'teal',
      });
    } catch (err: any) {
      notifications.show({
        title: 'Lỗi quét thư mục',
        message: err.response?.data?.error || err.message,
        color: 'red',
      });
    } finally {
      setScanLoading(false);
    }
  };

  const handlePushReportDrive = async () => {
    const selected = scanItems.filter(i => i.selected && i.matchedSheetId);
    if (selected.length === 0) {
      notifications.show({ title: 'Cảnh báo', message: 'Chưa có file nào được chọn hoặc được khớp để đẩy!', color: 'orange' });
      return;
    }
    await driveReportStream.run('/api/tools/push-report-drive', {
      reportFolderInput: reportFolderUrl,
      targetFolderId: driveDestFolderId || undefined,
      serviceName: driveServiceName,
      items: selected,
    });
  };

  const handleToggleSelectAll = (checked: boolean) => {
    setScanItems(scanItems.map(i => i.matchedSheetId ? { ...i, selected: checked } : i));
  };

  const handleToggleSelectItem = (index: number) => {
    setScanItems(scanItems.map((item, idx) => idx === index ? { ...item, selected: !item.selected } : item));
  };

  const updateStatus = async () => {
    setLoading(true);
    try {
      const urls = usUrls.split('\n').map(i => i.trim()).filter(i => i);
      await axios.post('/api/tools/update-status', { sheetName: usSheetName, statusText: usStatusText, statusCol: usStatusCol, urls });
      notifications.show({ title: 'Thành công', message: 'Cập nhật trạng thái hoàn tất!', color: 'teal' });
    } catch (e: any) {
      notifications.show({ title: 'Lỗi', message: e.response?.data?.error || e.message, color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const scrapeInfo = async () => {
    const urls = siUrls.split('\n').map(i => i.trim()).filter(i => i);
    if (urls.length === 0) {
      notifications.show({ title: 'Cảnh báo', message: 'Vui lòng nhập danh sách URL!', color: 'orange' });
      return;
    }
    await scrapeStream.run('/api/tools/scrape-info', { urls, spreadsheetId: siSpreadsheetId });
  };

  const handleApiAddSingleTab = async () => {
    if (!astUrlsOrIds || astServiceNames.length === 0 || !astCount) {
      notifications.show({ title: 'Cảnh báo', message: 'Vui lòng điền đầy đủ thông tin!', color: 'orange' });
      return;
    }
    await astStream.run('/api/tools/add-single-tab', { urlsOrIds: astUrlsOrIds, serviceNames: astServiceNames, count: astCount });
  };

  const handleInsertEmail = async () => {
    if (!ieUrls.trim() || !ieEmailText.trim()) {
      notifications.show({ title: 'Cảnh báo', message: 'Vui lòng nhập đầy đủ danh sách URL và Email!', color: 'orange' });
      return;
    }

    await ieStream.run('/api/tools/insert-email', {
      urls: ieUrls,
      emailText: ieEmailText,
      entityMode: ieEntityMode,
      defaultRecovery: ieDefaultRecovery,
      fillMode: ieFillMode,
      setsPerEmail: ieSetsPerEmail,
    });
  };

  const handleInsertTargetUrl = async () => {
    if (!ituUrls.trim()) {
      notifications.show({ title: 'Cảnh báo', message: 'Vui lòng nhập danh sách URL!', color: 'orange' });
      return;
    }
    await ituStream.run('/api/tools/insert-target-url', { urls: ituUrls });
  };

  const handleBulkImport = () => {
    const tasks = parseBulkText(bulkText);
    if (tasks.length > 0) {
      setPdRows(tasks);
      notifications.show({ title: 'Nhập thành công', message: `Đã phân tích và thêm ${tasks.length} nhóm!`, color: 'teal' });
      setInputMode('manual');
      setBulkText('');
    } else {
      notifications.show({ title: 'Thất bại', message: 'Không tìm thấy ID bộ hoặc link hợp lệ!', color: 'red' });
    }
  };

  return (
    <Stack gap="xl">
      {/* ── Top Multi-tool Navigation Pills (Raycast Style) ──────────────── */}
      <Paper
        p={6}
        radius="xl"
        withBorder
        style={{
          background: 'var(--surface-bg)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Group gap={4} wrap="wrap" justify="space-between">
          {Object.values(TOOLS_CONFIG).map((tool) => {
            const IconComp = tool.icon;
            const isActive = activeSubTab === tool.id;

            return (
              <Button
                key={tool.id}
                variant={isActive ? 'gradient' : 'subtle'}
                gradient={isActive ? tool.gradient : undefined}
                color={isActive ? undefined : 'gray'}
                size="sm"
                radius="lg"
                fw={isActive ? 700 : 600}
                leftSection={<IconComp size={16} />}
                onClick={() => setActiveSubTab(tool.id)}
                style={{
                  flex: '1 1 auto',
                  minWidth: 120,
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: isActive ? `0 4px 14px var(--glow-${tool.color})` : 'none',
                }}
              >
                {tool.shortLabel}
              </Button>
            );
          })}
        </Group>
      </Paper>

      {/* ── Active Tool Hero Banner with Ambient Glow ───────────────────── */}
      <Paper
        p="xl"
        radius="lg"
        className={`glass-panel ${activeMeta.glowClass}`}
        style={{
          borderLeft: `4px solid var(--mantine-color-${activeMeta.color}-6)`,
        }}
      >
        <Group justify="space-between" align="flex-start" wrap="wrap">
          <Group gap="md" align="center">
            <ThemeIcon
              size={54}
              radius="xl"
              variant="gradient"
              gradient={activeMeta.gradient}
              style={{
                boxShadow: `0 6px 20px var(--glow-${activeMeta.color})`,
                flexShrink: 0,
              }}
            >
              <ActiveIcon size="1.8rem" stroke={1.6} />
            </ThemeIcon>
            <div>
              <Group gap="xs" align="center">
                <Title order={2} fw={800} style={{ letterSpacing: '-0.5px' }}>
                  {activeMeta.label}
                </Title>
                <Badge variant="dot" color={activeMeta.color} size="sm">
                  Live Engine
                </Badge>
              </Group>
              <Text size="sm" c="dimmed" mt={4} maw={750} style={{ lineHeight: 1.5 }}>
                {activeMeta.description}
              </Text>
            </div>
          </Group>
        </Group>
      </Paper>

      {/* ── Tool Panel Content ─────────────────────────────────────────── */}
      <Box style={{ minHeight: 520 }}>

        {/* ════════ 1. KHÁCH CHỐT ════════ */}
        {activeSubTab === 'customer-confirmed' && (
          <Stack gap="lg">
            <Paper p="xl" radius="lg" className="glass-panel">
              <Group align="flex-end" gap="md">
                <Box style={{ flex: 1, maxWidth: 460 }}>
                  <SheetSelector label="Chọn Sheet tháng cần quét" required value={ccSheetName} onChange={setCcSheetName} />
                </Box>
                <Button
                  variant="gradient"
                  gradient={activeMeta.gradient}
                  size="md"
                  radius="md"
                  fw={700}
                  leftSection={<IconSearch size={18} />}
                  onClick={searchConfirmed}
                  loading={loading}
                  style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
                >
                  Bắt đầu quét khách chốt
                </Button>
              </Group>
            </Paper>

            {ccResults.length > 0 && (
              <Paper p="xl" radius="lg" className="glass-panel">
                <Group justify="space-between" mb="md">
                  <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: 0.8 }}>
                    Kết quả tìm thấy ({ccResults.length} khách hàng)
                  </Text>
                  <Badge color="rose" variant="light" size="md">
                    {ccResults.filter(r => r.sheetUrl).length} đã đối soát file
                  </Badge>
                </Group>
                <Table striped highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th style={{ fontWeight: 700 }}>URL Website Khách</Table.Th>
                      <Table.Th style={{ fontWeight: 700 }}>Tên Sheet (K)</Table.Th>
                      <Table.Th style={{ fontWeight: 700, width: 160 }}>Link Google Sheet</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {ccResults.map((r, i) => (
                      <Table.Tr key={i}>
                        <Table.Td style={{ wordBreak: 'break-all', fontSize: 13, fontWeight: 500 }}>{r.url}</Table.Td>
                        <Table.Td style={{ fontSize: 13 }}>{r.sheetName}</Table.Td>
                        <Table.Td>
                          {r.sheetUrl ? (
                            <Button
                              component="a"
                              href={r.sheetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              size="compact-xs"
                              variant="light"
                              color="rose"
                              rightSection={<IconExternalLink size={12} />}
                            >
                              Mở File
                            </Button>
                          ) : (
                            <Badge color="gray" variant="subtle" size="sm">Chưa có file</Badge>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Paper>
            )}
          </Stack>
        )}

        {/* ════════ 2. TRA LINK FILE ════════ */}
        {activeSubTab === 'get-url' && (
          <Stack gap="lg">
            <Paper p="xl" radius="lg" className="glass-panel">
              <InputToolbar
                label="Danh sách tên file hoặc tên miền"
                description="Mỗi dòng một tên file (ví dụ: visavietnamonline.org, enterhome.com.vn...)"
                required
                text={guItems}
                onClear={() => setGuItems('')}
                onPasteSample={() => setGuItems("visavietnamonline.org\nvisaonlinevietnam.com\nenterhome.com.vn")}
              />
              <Textarea
                placeholder={"visavietnamonline.org\nvisaonlinevietnam.com\nenterhome.com.vn"}
                rows={8}
                value={guItems}
                onChange={(e) => setGuItems(e.target.value)}
                className="code-editor-area"
                mb="md"
              />
              <Button
                variant="gradient"
                gradient={activeMeta.gradient}
                size="md"
                radius="md"
                fw={700}
                leftSection={<IconSearch size={18} />}
                onClick={getUrls}
                loading={loading}
                style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
              >
                Tra cứu URLs trên Google Drive
              </Button>
            </Paper>

            {guResults.length > 0 && (
              <Paper p="xl" radius="lg" className="glass-panel">
                <Text size="xs" fw={700} tt="uppercase" c="dimmed" mb="md" style={{ letterSpacing: 0.8 }}>
                  Kết quả tra cứu ({guResults.length} file)
                </Text>
                <Table striped highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th style={{ fontWeight: 700 }}>Tên file / Domain</Table.Th>
                      <Table.Th style={{ fontWeight: 700 }}>Liên kết Google Sheets</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {guResults.map((r, i) => (
                      <Table.Tr key={i}>
                        <Table.Td style={{ fontSize: 13, fontWeight: 600 }}>{r.name}</Table.Td>
                        <Table.Td>
                          {r.url ? (
                            <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--mantine-color-cyan-filled)', fontSize: 13, wordBreak: 'break-all' }}>
                              🔗 {r.url}
                            </a>
                          ) : (
                            <Badge color="red" variant="light" size="sm">Không tìm thấy file</Badge>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Paper>
            )}
          </Stack>
        )}

        {/* ════════ 3. PUSH DATA ════════ */}
        {activeSubTab === 'push-data' && (
          <Stack gap="lg">
            {/* Source Mode Switcher */}
            <Paper p="xs" radius="lg" className="glass-panel">
              <SegmentedControl
                value={pushDataSource}
                onChange={(val) => setPushDataSource(val as 'drive' | 'api')}
                data={[
                  { label: '📁 Đẩy Report từ Thư mục Google Drive (Khuyên Dùng)', value: 'drive' },
                  { label: '⚡ Push Data qua API Likepion (Set ID)', value: 'api' },
                ]}
                fullWidth
                size="sm"
              />
            </Paper>

            {/* ───── MODE 1: DRIVE REPORT FOLDER ───── */}
            {pushDataSource === 'drive' && (
              <Stack gap="lg">
                <Paper p="xl" radius="lg" className="glass-panel">
                  <Text size="sm" fw={700} mb="xs">
                    📁 Cấu hình Thư mục Report & Thư mục Sheets đích
                  </Text>
                  <Text size="xs" c="dimmed" mb="md">
                    Hệ thống sẽ quét toàn bộ file Excel report (.xlsx) trong thư mục Report trên Drive, tự động nhận diện tiền tố (Username/Slug) và ghép cặp tương ứng với từng file Google Sheets.
                  </Text>

                  <Stack gap="md">
                    <TextInput
                      label="Link hoặc ID Thư mục Report (Google Drive)"
                      description="Thư mục chứa các file Excel report như xehyundai_backlink-entity-..., tuonglongan_..."
                      placeholder="https://drive.google.com/drive/folders/1pO7fYK1oKx6JJMvw95FMrDlTfp9MkOBm?usp=sharing"
                      value={reportFolderUrl}
                      onChange={(e) => setReportFolderUrl(e.target.value)}
                      size="md"
                      required
                      rightSection={
                        <Tooltip label="Dán link thư mục mẫu" withArrow>
                          <ActionIcon
                            variant="subtle"
                            color="teal"
                            onClick={() => setReportFolderUrl('https://drive.google.com/drive/folders/1pO7fYK1oKx6JJMvw95FMrDlTfp9MkOBm?usp=sharing')}
                          >
                            <IconCopy size={16} />
                          </ActionIcon>
                        </Tooltip>
                      }
                    />

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                      <TextInput
                        label="Thư mục chứa Google Sheets đích (Folder ID)"
                        description="Mặc định lấy theo cấu hình trung tâm (Config)"
                        placeholder="13kD0llWsXd6CfMhLQFdhJVvJe56SaJxh"
                        value={driveDestFolderId}
                        onChange={(e) => setDriveDestFolderId(e.target.value)}
                        size="md"
                      />
                      <Select
                        label="Dịch vụ / Tab đích trong Google Sheet"
                        description="Chọn tab nhận dữ liệu (ví dụ: ENTITY, LINK CLOUD, ...)"
                        data={['Entity', 'Link Cloud', 'GG Stacking', 'Share Social', 'Blog 2.0', 'Blog Comment', 'Podcast']}
                        value={driveServiceName}
                        onChange={(val) => setDriveServiceName(val || 'Entity')}
                        size="md"
                      />
                    </SimpleGrid>

                    <Group justify="space-between" mt="md" wrap="wrap">
                      <Button
                        variant="light"
                        color="teal"
                        size="md"
                        radius="md"
                        fw={700}
                        leftSection={<IconSearch size={18} />}
                        onClick={handleScanReportFolder}
                        loading={scanLoading}
                      >
                        🔍 Quét & Khớp File Report
                      </Button>

                      <Button
                        variant="gradient"
                        gradient={activeMeta.gradient}
                        size="md"
                        radius="md"
                        fw={700}
                        leftSection={<IconUpload size={18} />}
                        onClick={handlePushReportDrive}
                        loading={driveReportStream.loading}
                        disabled={scanItems.filter((i) => i.selected).length === 0}
                        style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
                      >
                        🚀 Bắt đầu Đẩy ({scanItems.filter((i) => i.selected).length} Files) vào Sheets
                      </Button>
                    </Group>
                  </Stack>
                </Paper>

                {/* Scan Results Table */}
                {scanItems.length > 0 && (
                  <Paper p="xl" radius="lg" className="glass-panel">
                    <Group justify="space-between" align="center" mb="md" wrap="wrap">
                      <Group gap="xs">
                        <Text size="sm" fw={700}>
                          Danh sách File Report ({scanItems.length})
                        </Text>
                        <Badge color="teal" variant="light" size="sm">
                          Đã khớp: {scanItems.filter((i) => i.status === 'matched').length}
                        </Badge>
                        {scanItems.some((i) => i.status === 'unmatched') && (
                          <Badge color="red" variant="light" size="sm">
                            Chưa khớp: {scanItems.filter((i) => i.status === 'unmatched').length}
                          </Badge>
                        )}
                      </Group>

                      <Group gap="xs">
                        <Button
                          variant="subtle"
                          size="xs"
                          color="teal"
                          onClick={() => handleToggleSelectAll(true)}
                        >
                          Chọn tất cả file đã khớp
                        </Button>
                        <Button
                          variant="subtle"
                          size="xs"
                          color="gray"
                          onClick={() => handleToggleSelectAll(false)}
                        >
                          Bỏ chọn tất cả
                        </Button>
                      </Group>
                    </Group>

                    <Table striped withTableBorder highlightOnHover mb="md">
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th style={{ width: 40 }}>
                            <Checkbox
                              checked={scanItems.length > 0 && scanItems.filter(i => i.matchedSheetId).every(i => i.selected)}
                              indeterminate={scanItems.some(i => i.selected) && !scanItems.filter(i => i.matchedSheetId).every(i => i.selected)}
                              onChange={(e) => handleToggleSelectAll(e.currentTarget.checked)}
                            />
                          </Table.Th>
                          <Table.Th style={{ width: 45, fontWeight: 700 }}>#</Table.Th>
                          <Table.Th style={{ fontWeight: 700 }}>File Report (.xlsx) trên Drive</Table.Th>
                          <Table.Th style={{ width: 150, fontWeight: 700 }}>Tiền tố / Username</Table.Th>
                          <Table.Th style={{ fontWeight: 700 }}>Google Sheet đích tương ứng</Table.Th>
                          <Table.Th style={{ width: 140, textAlign: 'center', fontWeight: 700 }}>Trạng thái</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {scanItems.map((item, idx) => (
                          <Table.Tr key={item.fileId || idx} style={{ opacity: item.matchedSheetId ? 1 : 0.65 }}>
                            <Table.Td>
                              <Checkbox
                                checked={item.selected}
                                disabled={!item.matchedSheetId}
                                onChange={() => handleToggleSelectItem(idx)}
                              />
                            </Table.Td>
                            <Table.Td style={{ fontWeight: 600, fontSize: 13 }}>{idx + 1}</Table.Td>
                            <Table.Td>
                              <Group gap={6}>
                                <IconFileSpreadsheet size={16} color="var(--mantine-color-teal-6)" />
                                <Text size="xs" fw={600} style={{ wordBreak: 'break-all' }}>
                                  {item.fileName}
                                </Text>
                              </Group>
                            </Table.Td>
                            <Table.Td>
                              <Badge size="xs" variant="outline" color="cyan">
                                {item.prefix}
                              </Badge>
                            </Table.Td>
                            <Table.Td>
                              {item.matchedSheetName ? (
                                <Group gap={6} wrap="nowrap">
                                  <a
                                    href={item.matchedSheetUrl || '#'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      color: 'var(--mantine-color-teal-6)',
                                      fontWeight: 600,
                                      fontSize: 13,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      wordBreak: 'break-all',
                                    }}
                                  >
                                    {item.matchedSheetName}
                                    <IconExternalLink size={13} />
                                  </a>
                                </Group>
                              ) : (
                                <Text size="xs" c="dimmed" fs="italic">
                                  Không tìm thấy Sheet trong thư mục
                                </Text>
                              )}
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'center' }}>
                              {item.status === 'matched' ? (
                                <Badge color="teal" variant="light" size="sm">
                                  Đã khớp
                                </Badge>
                              ) : (
                                <Badge color="red" variant="light" size="sm">
                                  Chưa khớp
                                </Badge>
                              )}
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </Paper>
                )}

                {/* Progress Log for Drive Push */}
                <ProgressLog
                  loading={driveReportStream.loading}
                  progress={driveReportStream.progress}
                  logs={driveReportStream.logs}
                  isDone={driveReportStream.isDone}
                />
              </Stack>
            )}

            {/* ───── MODE 2: API LIKEPION ───── */}
            {pushDataSource === 'api' && (
              <Stack gap="lg">
                {/* Advanced Settings Drawer */}
                <Paper p="md" radius="lg" className="glass-panel">
                  <Group justify="space-between" align="center">
                    <Group gap="xs">
                      <IconSettings size={18} color="var(--mantine-color-teal-6)" />
                      <Text size="sm" fw={700}>Cấu hình kết nối API Server</Text>
                    </Group>
                    <Button variant="subtle" size="xs" color="gray" onClick={toggleAdvanced} rightSection={advancedOpened ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}>
                      {advancedOpened ? 'Thu gọn' : 'Chỉnh sửa'}
                    </Button>
                  </Group>
                  {advancedOpened && (
                    <Box mt="md" pt="md" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      <SimpleGrid cols={{ base: 1, sm: 2 }} mb="sm">
                        <TextInput label="API Key" placeholder="Nhập API Key..." value={pdApiKey} onChange={e => setPdApiKey(e.target.value)} size="md" />
                        <TextInput label="API Base URL" placeholder="https://api.example.com" value={pdApiBase} onChange={e => setPdApiBase(e.target.value)} size="md" />
                      </SimpleGrid>
                    </Box>
                  )}
                </Paper>

                {config?.nameMap && (
                  <Paper p="md" radius="lg" className="glass-panel">
                    <MultiSelect
                      label="Bộ lọc Dịch vụ Push Data"
                      description="Chọn cụ thể hoặc để trống để chạy tất cả dịch vụ phù hợp"
                      placeholder="Tất cả dịch vụ"
                      data={Object.keys(config.nameMap)}
                      value={selectedServices}
                      onChange={setSelectedServices}
                      clearable
                      searchable
                      size="md"
                    />
                  </Paper>
                )}

                {/* Input Mode Selector */}
                <Paper p="xl" radius="lg" className="glass-panel">
                  <SegmentedControl
                    value={inputMode}
                    onChange={(val) => setInputMode(val as 'manual' | 'bulk')}
                    data={[
                      { label: '📋 Nhập dòng thủ công', value: 'manual' },
                      { label: '⚡ Dán hàng loạt (Bulk Import)', value: 'bulk' },
                    ]}
                    fullWidth
                    size="sm"
                    mb="lg"
                  />

                  {inputMode === 'bulk' && (
                    <>
                      <InputToolbar
                        label="Dán danh sách ID bộ và Link Sheet"
                        description="Định dạng hỗ trợ: ID Bộ | Link Sheet (ngăn cách bởi |, tab, dấu phẩy)"
                        required
                        text={bulkText}
                        onClear={() => setBulkText('')}
                        onPasteSample={() => setBulkText("019e2eba-bede-763d-9152-3c76ad000fee | https://enterhome.com.vn/du-an-van-phong\n019e2eba-bede-763d-9152-3c76ad000fee | https://docs.google.com/spreadsheets/d/1gQwCLvj...")}
                      />
                      <Textarea
                        placeholder={"019e2eba-bede-763d-9152-3c76ad000fee | https://enterhome.com.vn/du-an-van-phong"}
                        rows={8}
                        value={bulkText}
                        onChange={(e) => setBulkText(e.target.value)}
                        className="code-editor-area"
                        mb="md"
                      />
                      <Button
                        variant="gradient"
                        gradient={activeMeta.gradient}
                        size="md"
                        radius="md"
                        fw={700}
                        leftSection={<IconCopy size={18} />}
                        onClick={handleBulkImport}
                      >
                        Phân tích & Nạp vào danh sách
                      </Button>
                    </>
                  )}

                  {inputMode === 'manual' && (
                    <>
                      <Group justify="space-between" mb="md" align="center">
                        <Text size="sm" fw={700}>
                          Danh sách nhiệm vụ ({pdRows.length})
                        </Text>
                        {pdRows.length > 0 && (
                          <Button variant="subtle" color="red" size="xs" onClick={() => setPdRows([])}>
                            Xóa tất cả
                          </Button>
                        )}
                      </Group>

                      {pdRows.length === 0 ? (
                        <Text c="dimmed" fs="italic" py="xl" ta="center" size="sm">
                          Chưa có dòng nào. Bấm &quot;Thêm dòng&quot; hoặc dùng tab Bulk Import.
                        </Text>
                      ) : (
                        <Table striped withTableBorder highlightOnHover mb="md">
                          <Table.Thead>
                            <Table.Tr>
                              <Table.Th style={{ width: 45, fontWeight: 700 }}>#</Table.Th>
                              <Table.Th style={{ fontWeight: 700 }}>URL Website / Link Google Sheet / ID</Table.Th>
                              <Table.Th style={{ width: 330, fontWeight: 700 }}>Set ID (UUID)</Table.Th>
                              <Table.Th style={{ width: 60, textAlign: 'center', fontWeight: 700 }}>Xóa</Table.Th>
                            </Table.Tr>
                          </Table.Thead>
                          <Table.Tbody>
                            {pdRows.map((r, i) => (
                              <Table.Tr key={i}>
                                <Table.Td style={{ verticalAlign: 'middle', fontWeight: 600, fontSize: 13 }}>{i + 1}</Table.Td>
                                <Table.Td style={{ verticalAlign: 'middle' }}>
                                  <TextInput
                                    placeholder="Dán link Sheet hoặc URL web..."
                                    value={r.sheetIdOrUrl || ''}
                                    onChange={(e) => { const n = [...pdRows]; n[i].sheetIdOrUrl = e.target.value; setPdRows(n); }}
                                    variant="unstyled"
                                    size="sm"
                                  />
                                </Table.Td>
                                <Table.Td style={{ verticalAlign: 'middle' }}>
                                  <TextInput
                                    placeholder="Nhập Set ID..."
                                    value={r.setId || ''}
                                    onChange={(e) => { const n = [...pdRows]; n[i].setId = e.target.value; setPdRows(n); }}
                                    variant="unstyled"
                                    size="sm"
                                    style={{ fontFamily: 'monospace' }}
                                  />
                                </Table.Td>
                                <Table.Td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
                                  <ActionIcon color="red" variant="subtle" onClick={() => setPdRows(pdRows.filter((_, idx) => idx !== i))}>
                                    <IconTrash size={16} />
                                  </ActionIcon>
                                </Table.Td>
                              </Table.Tr>
                            ))}
                          </Table.Tbody>
                        </Table>
                      )}

                      <Group justify="space-between" mt="md">
                        <Button variant="default" radius="md" size="sm" leftSection={<IconPlus size={15} />} onClick={() => setPdRows([...pdRows, { sheetIdOrUrl: '', setId: '' }])}>
                          Thêm dòng nhiệm vụ
                        </Button>
                        {pdRows.length > 0 && (
                          <Button
                            variant="gradient"
                            gradient={activeMeta.gradient}
                            size="md"
                            radius="md"
                            fw={700}
                            leftSection={<IconUpload size={18} />}
                            onClick={pushData}
                            loading={loading}
                            style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
                          >
                            Bắt đầu Push ({pdRows.length} jobs)
                          </Button>
                        )}
                      </Group>
                    </>
                  )}
                </Paper>
              </Stack>
            )}
          </Stack>
        )}

        {/* ════════ 4. CẬP NHẬT TRẠNG THÁI ════════ */}
        {activeSubTab === 'update-status' && (
          <Paper p="xl" radius="lg" className="glass-panel">
            <SimpleGrid cols={{ base: 1, sm: 2 }} mb="md">
              <SheetSelector label="Chọn Tên Sheet" required value={usSheetName} onChange={setUsSheetName} />
              <div />
              <TextInput label="Nội dung trạng thái cần ghi" placeholder="Mặc định: Đang chạy" value={usStatusText} onChange={e => setUsStatusText(e.target.value)} size="md" />
              <TextInput label="Cột ghi vào Sheet (VD: L, M)" placeholder="Mặc định: L" value={usStatusCol} onChange={e => setUsStatusCol(e.target.value)} size="md" />
            </SimpleGrid>
            <InputToolbar
              label="Danh sách URL cần cập nhật"
              description="Mỗi dòng một URL website"
              required
              text={usUrls}
              onClear={() => setUsUrls('')}
              onPasteSample={() => setUsUrls("https://enterhome.com.vn/\nhttps://visavietnamonline.org/")}
            />
            <Textarea
              placeholder="https://enterhome.com.vn/"
              rows={6}
              value={usUrls}
              onChange={e => setUsUrls(e.target.value)}
              className="code-editor-area"
              mb="md"
            />
            <Button
              variant="gradient"
              gradient={activeMeta.gradient}
              size="md"
              radius="md"
              fw={700}
              leftSection={<IconTag size={18} />}
              onClick={updateStatus}
              loading={loading}
              style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
            >
              Cập nhật trạng thái
            </Button>
          </Paper>
        )}

        {/* ════════ 5. SCRAPE & ĐIỀN INFO ════════ */}
        {activeSubTab === 'scrape-info' && (
          <Stack gap="lg">
            <Paper p="xl" radius="lg" className="glass-panel">
              <InputToolbar
                label="Danh sách Website cần Scrape"
                description="Mỗi dòng một link trang chủ website công ty"
                required
                text={siUrls}
                onClear={() => setSiUrls('')}
                onPasteSample={() => setSiUrls("https://enterhome.com.vn\nhttps://visavietnamonline.org")}
              />
              <Textarea
                placeholder="https://example.com"
                rows={6}
                value={siUrls}
                onChange={e => setSiUrls(e.target.value)}
                className="code-editor-area"
                mb="md"
              />
              <DriveFileSelector
                label="File Spreadsheet đích (Tùy chọn)"
                description="Để trống = AI sẽ tự động tra cứu file khớp với domain website"
                value={siSpreadsheetId}
                onChange={setSiSpreadsheetId}
              />
              <Box mt="xl">
                <Button
                  variant="gradient"
                  gradient={activeMeta.gradient}
                  size="md"
                  radius="md"
                  fw={700}
                  leftSection={<IconRobot size={18} />}
                  onClick={scrapeInfo}
                  loading={scrapeStream.loading}
                  style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
                >
                  Bắt đầu AI Scrape & Điền Sheet
                </Button>
              </Box>
            </Paper>
            <ProgressLog loading={scrapeStream.loading} progress={scrapeStream.progress} logs={scrapeStream.logs} isDone={scrapeStream.isDone} />
          </Stack>
        )}

        {/* ════════ 6. THÊM TAB ĐƠN LẺ ════════ */}
        {activeSubTab === 'add-single-tab' && (
          <Stack gap="lg">
            <Paper p="xl" radius="lg" className="glass-panel">
              <InputToolbar
                label="Danh sách Đường dẫn (URL / Link Google Sheet / ID)"
                description="Mỗi dòng một đường dẫn"
                required
                text={astUrlsOrIds}
                onClear={() => setAstUrlsOrIds('')}
                onPasteSample={() => setAstUrlsOrIds("https://tuongphatda.vn/\nhttps://docs.google.com/spreadsheets/d/...")}
              />
              <Textarea
                placeholder="https://tuongphatda.vn/"
                rows={6}
                value={astUrlsOrIds}
                onChange={e => setAstUrlsOrIds(e.target.value)}
                className="code-editor-area"
                mb="md"
              />
              <SimpleGrid cols={{ base: 1, sm: 2 }} mb="xl">
                {config?.nameMap && (
                  <MultiSelect
                    label="Loại dịch vụ cần thêm"
                    placeholder="Chọn dịch vụ..."
                    required
                    data={Object.keys(config.nameMap)}
                    value={astServiceNames}
                    onChange={setAstServiceNames}
                    clearable
                    searchable
                    size="md"
                  />
                )}
                <TextInput
                  label="Số lượng tab (Ví dụ: 50, 100)"
                  required
                  placeholder="50"
                  value={astCount}
                  onChange={e => setAstCount(e.target.value)}
                  size="md"
                />
              </SimpleGrid>
              <Button
                variant="gradient"
                gradient={activeMeta.gradient}
                size="md"
                radius="md"
                fw={700}
                leftSection={<IconPlus size={18} />}
                onClick={handleApiAddSingleTab}
                loading={astStream.loading}
                style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
              >
                Thêm Tab vào danh sách File
              </Button>
            </Paper>
            <ProgressLog loading={astStream.loading} progress={astStream.progress} logs={astStream.logs} isDone={astStream.isDone} />
          </Stack>
        )}

        {/* ════════ 7. ĐIỀN EMAIL (VỚI 3 CHẾ ĐỘ PHÂN BỔ ĐỘT PHÁ) ════════ */}
        {activeSubTab === 'insert-email' && (
          <Stack gap="lg">
            {/* ── Mode Selection Cards (Interactive Grid) ── */}
            <Paper p="lg" radius="lg" className="glass-panel">
              <Text size="xs" fw={700} tt="uppercase" c="dimmed" mb="sm" style={{ letterSpacing: 0.8 }}>
                Chọn phương thức phân bổ Email vào Sheets:
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                {/* Mode 1-1 */}
                <Paper
                  p="md"
                  radius="md"
                  withBorder
                  className="interactive-card"
                  onClick={() => setIeFillMode('1-1')}
                  style={{
                    cursor: 'pointer',
                    borderColor: ieFillMode === '1-1' ? 'var(--mantine-color-teal-6)' : undefined,
                    background: ieFillMode === '1-1' ? 'rgba(20, 184, 166, 0.08)' : undefined,
                  }}
                >
                  <Group justify="space-between" mb={4}>
                    <Text size="sm" fw={700} c={ieFillMode === '1-1' ? 'teal' : undefined}>
                      ↔ Tương ứng 1 - 1
                    </Text>
                    {ieFillMode === '1-1' && <Badge color="teal" size="xs">Đang chọn</Badge>}
                  </Group>
                  <Text size="xs" c="dimmed">
                    Mỗi URL nhận 1 email riêng biệt tương ứng theo thứ tự dòng.
                  </Text>
                </Paper>

                {/* Mode Custom N */}
                <Paper
                  p="md"
                  radius="md"
                  withBorder
                  className="interactive-card"
                  onClick={() => setIeFillMode('custom_n')}
                  style={{
                    cursor: 'pointer',
                    borderColor: ieFillMode === 'custom_n' ? 'var(--mantine-color-teal-6)' : undefined,
                    background: ieFillMode === 'custom_n' ? 'rgba(20, 184, 166, 0.08)' : undefined,
                  }}
                >
                  <Group justify="space-between" mb={4}>
                    <Text size="sm" fw={700} c={ieFillMode === 'custom_n' ? 'teal' : undefined}>
                      🔢 1 Mail cho N bộ
                    </Text>
                    {ieFillMode === 'custom_n' && <Badge color="teal" size="xs">Đang chọn</Badge>}
                  </Group>
                  <Text size="xs" c="dimmed">
                    1 mail dùng cho 2, 3, hoặc nhiều bộ URL liên tiếp.
                  </Text>
                </Paper>

                {/* Mode All Same */}
                <Paper
                  p="md"
                  radius="md"
                  withBorder
                  className="interactive-card"
                  onClick={() => setIeFillMode('all_same')}
                  style={{
                    cursor: 'pointer',
                    borderColor: ieFillMode === 'all_same' ? 'var(--mantine-color-teal-6)' : undefined,
                    background: ieFillMode === 'all_same' ? 'rgba(20, 184, 166, 0.08)' : undefined,
                  }}
                >
                  <Group justify="space-between" mb={4}>
                    <Text size="sm" fw={700} c={ieFillMode === 'all_same' ? 'teal' : undefined}>
                      🌟 1 Mail cho toàn bộ
                    </Text>
                    {ieFillMode === 'all_same' && <Badge color="teal" size="xs">Đang chọn</Badge>}
                  </Group>
                  <Text size="xs" c="dimmed">
                    Chỉ cần 1 dòng email duy nhất, áp dụng cho tất cả URL.
                  </Text>
                </Paper>
              </SimpleGrid>

              {/* Setting details for custom N */}
              {ieFillMode === 'custom_n' && (
                <Paper p="md" radius="md" mt="md" withBorder style={{ background: 'rgba(20, 184, 166, 0.04)', borderColor: 'rgba(20, 184, 166, 0.2)' }}>
                  <Group justify="space-between" align="center" wrap="wrap">
                    <div>
                      <Text size="sm" fw={700} c="teal">Thiết lập số bộ URL trên mỗi Email:</Text>
                      <Text size="xs" c="dimmed">
                        Ví dụ chọn <strong>{ieSetsPerEmail}</strong>: Mail 1 điền cho URL 1..{ieSetsPerEmail}, Mail 2 điền cho URL {ieSetsPerEmail + 1}..{ieSetsPerEmail * 2}...
                      </Text>
                    </div>
                    <Group gap="xs">
                      <NumberInput
                        value={ieSetsPerEmail}
                        onChange={(val) => setIeSetsPerEmail(Math.max(1, Number(val) || 2))}
                        min={1}
                        max={100}
                        size="sm"
                        w={110}
                      />
                      <Text size="sm" fw={600}>bộ / 1 mail</Text>
                    </Group>
                  </Group>
                </Paper>
              )}

              {/* Summary Calculation Pill */}
              <Group gap="xs" mt="md">
                <Badge variant="light" color="indigo" size="md">{ieUrlLines.length} URL</Badge>
                <Badge variant="light" color="teal" size="md">{ieEmailLines.length} Dòng Email</Badge>
                {estimatedProcessedCount > 0 && (
                  <Badge variant="filled" color="teal" size="md">
                    ⚡ Dự kiến điền thành công: {estimatedProcessedCount} bộ
                  </Badge>
                )}
              </Group>
            </Paper>

            {/* Inputs */}
            <Paper p="xl" radius="lg" className="glass-panel">
              <InputToolbar
                label="1. Danh sách URL Website / Link Google Sheets"
                description="Mỗi đường dẫn trên một dòng"
                required
                text={ieUrls}
                onClear={() => setIeUrls('')}
                onPasteSample={() => setIeUrls("https://visavietnamonline.org/vietnam-visa-fees\nhttps://visavietnamonline.org/apply-extra-services\nhttps://visaonlinevietnam.com/services")}
              />
              <Textarea
                placeholder="https://visavietnamonline.org/vietnam-visa-fees"
                rows={5}
                value={ieUrls}
                onChange={e => setIeUrls(e.target.value)}
                className="code-editor-area"
                mb="lg"
              />

              <InputToolbar
                label={ieFillMode === 'all_same' ? '2. Email & Thông tin bảo mật (1 dòng duy nhất)' : '2. Danh sách Email & Thông tin bảo mật'}
                description="Định dạng mỗi dòng (Tab hoặc 2+ khoảng cách): Email [Tab] Pass [Tab] AppPass [Tab] 2FA [Tab] Recovery (tùy chọn)"
                required
                text={ieEmailText}
                onClear={() => setIeEmailText('')}
                onPasteSample={() => setIeEmailText("danghaison707@likepion.com\tEWcpzu121!\tgrsq qozo cwcu eqwf\todyx wqda 7xp5 mv5x\nphamthanhthuy7822@likepion.com\tIGyfjc477#\trfdt yfwe fbhz jbjg\tBJUQKD5ATZ3LZTNSNTRQPOHTQEKSWNQB")}
              />
              <Textarea
                placeholder="danghaison707@likepion.com	EWcpzu121!	grsq qozo cwcu eqwf	odyx wqda 7xp5 mv5x"
                rows={ieFillMode === 'all_same' ? 3 : 6}
                value={ieEmailText}
                onChange={e => setIeEmailText(e.target.value)}
                className="code-editor-area"
                mb="lg"
              />

              <SimpleGrid cols={{ base: 1, sm: 2 }} mb="xl">
                <Select
                  label="Loại Entity Email"
                  data={['One', 'Many']}
                  value={ieEntityMode}
                  onChange={val => setIeEntityMode(val || 'One')}
                  size="md"
                />
                <TextInput
                  label="Recovery Email mặc định"
                  placeholder="ilerarrewj7765754@hotmail.com"
                  value={ieDefaultRecovery}
                  onChange={e => setIeDefaultRecovery(e.target.value)}
                  size="md"
                />
              </SimpleGrid>

              <Button
                variant="gradient"
                gradient={activeMeta.gradient}
                size="md"
                radius="md"
                fw={700}
                leftSection={<IconMail size={18} />}
                onClick={handleInsertEmail}
                loading={ieStream.loading}
                style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
              >
                {estimatedProcessedCount > 0
                  ? `Bắt đầu điền Email (${estimatedProcessedCount} bộ)`
                  : 'Bắt đầu điền Email'}
              </Button>
            </Paper>

            <ProgressLog loading={ieStream.loading} progress={ieStream.progress} logs={ieStream.logs} isDone={ieStream.isDone} />
          </Stack>
        )}

        {/* ════════ 8. ĐIỀN TARGET URL ════════ */}
        {activeSubTab === 'insert-target-url' && (
          <Stack gap="lg">
            <Paper p="xl" radius="lg" className="glass-panel">
              <InputToolbar
                label="Danh sách URL Website / Link Google Sheets"
                description="Mỗi dòng một URL cần điền vào ô B1 (TARGET)"
                required
                text={ituUrls}
                onClear={() => setItuUrls('')}
                onPasteSample={() => setItuUrls("https://minhhoanggifts.com/san-xuat-but-chi-gia-re/\nhttps://minhhoanggifts.com/san-xuat-but-bi-gia-re/")}
              />
              <Textarea
                placeholder="https://minhhoanggifts.com/san-xuat-but-chi-gia-re/"
                rows={8}
                value={ituUrls}
                onChange={e => setItuUrls(e.target.value)}
                className="code-editor-area"
                mb="md"
              />
              <Button
                variant="gradient"
                gradient={activeMeta.gradient}
                size="md"
                radius="md"
                fw={700}
                leftSection={<IconTargetArrow size={18} />}
                onClick={handleInsertTargetUrl}
                loading={ituStream.loading}
                style={{ boxShadow: `0 4px 14px var(--glow-${activeMeta.color})` }}
              >
                Bắt đầu điền Target URL
              </Button>
            </Paper>
            <ProgressLog loading={ituStream.loading} progress={ituStream.progress} logs={ituStream.logs} isDone={ituStream.isDone} />
          </Stack>
        )}

      </Box>
    </Stack>
  );
}

// ─── Bulk Import Parser ───────────────────────────────────────────────────────
function parseBulkText(text: string) {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  const tasks: { sheetIdOrUrl: string; setId: string }[] = [];

  for (const line of lines) {
    const parts = line.split(/[|,\t;]/).map(p => p.trim()).filter(p => p);
    if (parts.length >= 2) {
      let setId = '';
      let sheetIdOrUrl = '';
      const isUuid0 = /^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/.test(parts[0]);
      const isUuid1 = /^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/.test(parts[1]);
      if (isUuid0) { setId = parts[0]; sheetIdOrUrl = parts[1]; }
      else if (isUuid1) { setId = parts[1]; sheetIdOrUrl = parts[0]; }
      else { setId = parts[0]; sheetIdOrUrl = parts[1]; }
      if (setId && sheetIdOrUrl) { tasks.push({ setId, sheetIdOrUrl }); continue; }
    }
  }

  if (tasks.length === 0) {
    let currentUuid = null;
    for (const line of lines) {
      const uuidMatch = line.match(/^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/);
      if (uuidMatch) { currentUuid = line; continue; }
      if ((line.startsWith('http://') || line.startsWith('https://')) && currentUuid) {
        tasks.push({ setId: currentUuid, sheetIdOrUrl: line });
        currentUuid = null;
      }
    }
  }

  if (tasks.length === 0) {
    const uuids = text.match(/[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}/g) || [];
    const urls = text.match(/https?:\/\/[^\s]+/g) || [];
    const sheetUrls = urls.filter(u => u.includes('docs.google.com'));
    const cleanUrls = urls.filter(u => !u.includes('docs.google.com') && !u.includes('api'));
    const targetUrls = sheetUrls.length > 0 ? sheetUrls : cleanUrls;
    const min = Math.min(uuids.length, targetUrls.length);
    for (let i = 0; i < min; i++) tasks.push({ setId: uuids[i], sheetIdOrUrl: targetUrls[i] });
  }

  return tasks;
}
