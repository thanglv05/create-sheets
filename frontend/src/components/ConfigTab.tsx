'use client';
import { Paper, Title, TextInput, Textarea, Button, SimpleGrid, Group, Table, ActionIcon, Text, ThemeIcon, Box, Badge, Stack } from '@mantine/core';
import { IconTrash, IconPlus, IconCode, IconSettings, IconCheck, IconFolder, IconFileSpreadsheet, IconSparkles } from '@tabler/icons-react';
import { useAppStore } from '@/store/useAppStore';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { notifications } from '@mantine/notifications';
import PageHeader from './PageHeader';

export default function ConfigTab() {
  const { config, fetchConfig } = useAppStore();
  const [formData, setFormData] = useState({ templateId: '', folderId: '', sourceSheetId: '' });
  const [nameMapList, setNameMapList] = useState<{ key: string; value: string }[]>([]);
  const [rawJsonMode, setRawJsonMode] = useState(false);
  const [rawJsonText, setRawJsonText] = useState('{}');

  useEffect(() => {
    if (config) {
      setFormData({
        templateId: config.templateId || '',
        folderId: config.folderId || '',
        sourceSheetId: config.sourceSheetId || ''
      });
      const map = config.nameMap || {};
      const list = Object.entries(map).map(([k, v]) => ({ key: k, value: String(v) }));
      setNameMapList(list);
      setRawJsonText(JSON.stringify(map, null, 2));
    }
  }, [config]);

  const addMappingRow = () => {
    setNameMapList([...nameMapList, { key: '', value: '' }]);
  };

  const removeMappingRow = (index: number) => {
    setNameMapList(nameMapList.filter((_, i) => i !== index));
  };

  const updateMappingRow = (index: number, field: 'key' | 'value', val: string) => {
    const updated = [...nameMapList];
    updated[index][field] = val;
    setNameMapList(updated);
  };

  const toggleJsonMode = () => {
    if (!rawJsonMode) {
      const mapObj: Record<string, string> = {};
      nameMapList.forEach(item => {
        if (item.key.trim()) {
          mapObj[item.key.trim()] = item.value;
        }
      });
      setRawJsonText(JSON.stringify(mapObj, null, 2));
      setRawJsonMode(true);
    } else {
      try {
        const parsed = JSON.parse(rawJsonText);
        const list = Object.entries(parsed).map(([k, v]) => ({ key: k, value: String(v) }));
        setNameMapList(list);
        setRawJsonMode(false);
      } catch (e) {
        notifications.show({
          title: 'Lỗi',
          message: 'JSON hiện tại không hợp lệ! Vui lòng sửa lại trước khi chuyển chế độ.',
          color: 'red',
        });
      }
    }
  };

  const save = async () => {
    try {
      let nameMapObj: Record<string, string> = {};
      if (rawJsonMode) {
        try {
          nameMapObj = JSON.parse(rawJsonText);
        } catch(e) {
          notifications.show({
            title: 'Lỗi',
            message: 'Name Map JSON không hợp lệ!',
            color: 'red',
          });
          return;
        }
      } else {
        nameMapList.forEach(item => {
          if (item.key.trim()) {
            nameMapObj[item.key.trim()] = item.value.trim();
          }
        });
      }

      await axios.post('/api/config', { ...formData, nameMap: nameMapObj });
      notifications.show({
        title: 'Đã lưu',
        message: 'Đã lưu cấu hình tài nguyên hệ thống!',
        color: 'pine',
      });
      fetchConfig();
    } catch(e) {
      notifications.show({
        title: 'Lỗi',
        message: 'Lỗi khi lưu cấu hình!',
        color: 'red',
      });
    }
  };

  return (
    <Stack gap="xl">
      <PageHeader
        title="Cấu hình"
        description="ID Drive, template mặc định và cách ánh xạ tên dịch vụ sang tên tab."
        actions={
          <Button leftSection={<IconCheck size={16} />} onClick={save}>
            Lưu cấu hình
          </Button>
        }
      />

      {/* ── Section: Drive & Sheets ────────────────────────────────────── */}
      <Paper p="lg" radius="lg" className="panel">
        <Group gap="xs" mb="xs" align="center">
          <Title order={3} fw={600}>
            Drive và Google Sheets
          </Title>
        </Group>
        <Text size="sm" c="dimmed" mb="lg">
          Các thông số ID được áp dụng tự động trong các luồng tạo mới, tìm kiếm và phân tích
        </Text>

        <SimpleGrid cols={{ base: 1, sm: 3 }} mb="md">
          <TextInput
            label="Template ID"
            placeholder="Nhập ID Sheet mẫu..."
            value={formData.templateId}
            onChange={(e) => setFormData({ ...formData, templateId: e.target.value })}
            size="md"
            styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
          />
          <TextInput
            label="Folder ID"
            placeholder="Nhập ID Folder chứa..."
            value={formData.folderId}
            onChange={(e) => setFormData({ ...formData, folderId: e.target.value })}
            size="md"
            styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
          />
          <TextInput
            label="Source Sheet ID"
            placeholder="Nhập ID Sheet nguồn..."
            value={formData.sourceSheetId}
            onChange={(e) => setFormData({ ...formData, sourceSheetId: e.target.value })}
            size="md"
            styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
          />
        </SimpleGrid>
      </Paper>

      {/* ── Section: Name Map ────────────────────────────────────────── */}
      <Paper p="lg" radius="lg" className="panel">
        <Group justify="space-between" mb="md" align="flex-end" wrap="wrap">
          <div>
            <Group gap="xs" align="center">
              <Title order={3} fw={600}>
                Ánh xạ tên dịch vụ
              </Title>
            </Group>
            <Text size="xs" c="dimmed" mt={4}>
              Liên kết tên dịch vụ trên hệ thống với tiền tố tên Tab trong Google Sheets
            </Text>
          </div>
          <Button
            size="sm"
            variant="default"
            color="gray"
            leftSection={rawJsonMode ? <IconSettings size={14} /> : <IconCode size={14} />}
            onClick={toggleJsonMode}
          >
            {rawJsonMode ? 'Chuyển sang Bảng chọn trực quan' : 'Chỉnh sửa JSON trực tiếp'}
          </Button>
        </Group>

        {rawJsonMode ? (
          <Textarea
            placeholder='VD: { "Podcast": "Podcast" }'
            rows={8}
            value={rawJsonText}
            onChange={(e) => setRawJsonText(e.target.value)}
            mb="lg"
            className="code-editor-area"
          />
        ) : (
          <Box mb="lg">
            <Table withTableBorder striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th style={{ width: '45%', fontWeight: 600 }}>Tên dịch vụ hệ thống</Table.Th>
                  <Table.Th style={{ width: '45%', fontWeight: 600 }}>Tiền tố Tab Sheet tương ứng</Table.Th>
                  <Table.Th style={{ width: '10%', textAlign: 'right', fontWeight: 600 }}>Xóa</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {nameMapList.map((item, idx) => (
                  <Table.Tr key={idx}>
                    <Table.Td>
                      <TextInput
                        placeholder="VD: Podcast"
                        value={item.key}
                        onChange={(e) => updateMappingRow(idx, 'key', e.target.value)}
                        size="sm"
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        placeholder="VD: Podcast"
                        value={item.value}
                        onChange={(e) => updateMappingRow(idx, 'value', e.target.value)}
                        size="sm"
                      />
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <ActionIcon color="red" variant="subtle" size="md" onClick={() => removeMappingRow(idx)}>
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Group justify="center" mt="md">
              <Button size="sm" variant="default" leftSection={<IconPlus size={14} />} onClick={addMappingRow}>
                Thêm dịch vụ
              </Button>
            </Group>
          </Box>
        )}
      </Paper>
    </Stack>
  );
}
