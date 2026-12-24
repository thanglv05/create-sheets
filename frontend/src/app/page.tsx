'use client';
import { AppShell, Burger, Group, NavLink, Text, Button, Indicator, ActionIcon, useMantineColorScheme, UnstyledButton, Popover, ScrollArea, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { 
  IconLayoutDashboard, 
  IconListCheck, 
  IconTool, 
  IconUserCheck, 
  IconTerminal, 
  IconSettings, 
  IconSun, 
  IconMoon, 
  IconPlayerPlay,
  IconTable,
  IconBell,
  IconTrash,
  IconSnowflake
} from '@tabler/icons-react';
import { useState, useEffect, Suspense } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useSearchParams, useRouter } from 'next/navigation';
import axios from 'axios';

import DashboardTab from '@/components/DashboardTab';
import JobsTab from '@/components/JobsTab';
import ToolsTab from '@/components/ToolsTab';
import ConfirmedTab from '@/components/ConfirmedTab';
import ConfigTab from '@/components/ConfigTab';
import LogsTab from '@/components/LogsTab';
import SheetOverviewTab from '@/components/SheetOverviewTab';
import Splash from '@/components/Splash';
import Logo from '@/components/Logo';
import PigMascot from '@/components/PigMascot';
import { ChristmasSnow, ChristmasLights } from '@/components/ChristmasDecor';

import { notifications } from '@mantine/notifications';

function AppContent() {
  const [opened, { toggle }] = useDisclosure();
  const [snowEnabled, setSnowEnabled] = useState(true);
  const searchParams = useSearchParams();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const dark = colorScheme === 'dark';

  const {
    activeTab,
    setActiveTab,
    fetchJobs,
    fetchConfig,
    authStatus,
    pendingJobs,
    isQueueRunning,
    startQueue,
    notificationsList,
    unreadNotificationsCount,
    addAppNotification,
    markAllNotificationsAsRead,
    clearNotifications,
    sheetNames
  } = useAppStore();

  // Sync initial tab from URL search params on mount
  useEffect(() => {
    const urlTab = searchParams.get('tab');
    if (urlTab && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
  }, [searchParams]);

  const handleStartQueue = async () => {
    if (isQueueRunning) {
      notifications.show({
        title: 'Hàng đợi',
        message: 'Queue đang chạy.',
        color: 'pine',
      });
      return;
    }
    if (pendingJobs === 0) {
      notifications.show({
        title: 'Queue trống',
        message: 'Không có job nào đang chờ.',
        color: 'gray',
      });
      return;
    }
    try {
      await startQueue();
      notifications.show({
        title: 'Đã chạy',
        message: 'Đã bắt đầu chạy queue.',
        color: 'pine',
      });
    } catch (e) {
      notifications.show({
        title: 'Lỗi',
        message: 'Không chạy được queue.',
        color: 'red',
      });
    }
  };

  useEffect(() => {
    let isInitialized = false;

    fetchJobs().then(() => {
      isInitialized = true;
    });
    fetchConfig();

    const evtSource = new EventSource('/api/run/stream');

    // Initial state on connect
    evtSource.addEventListener('init', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.jobs) useAppStore.getState().patchJobsFromList(data.jobs);
        if (data.status) useAppStore.getState().setQueueStatus(data.status);
        isInitialized = true;
      } catch {}
    });

    // Job list updated (status change: pending→running→done/error)
    evtSource.addEventListener('jobs_updated', (e: MessageEvent) => {
      try {
        const jobs = JSON.parse(e.data);
        const prevJobs = useAppStore.getState().jobs;
        
        if (isInitialized) {
          jobs.forEach((newJob: any) => {
            const oldJob = prevJobs.find((j: any) => j.id === newJob.id);
            if (!oldJob) {
              addAppNotification({
                title: 'Đã thêm job',
                message: `Đã thêm job mới cho Sheet: ${newJob.config.sheetName || 'Không tên'}`,
                color: 'gray',
              });
            } else if (oldJob.status !== newJob.status) {
              if (newJob.status === 'done') {
                addAppNotification({
                  title: 'Job hoàn thành',
                  message: `Job cho Sheet: ${newJob.config.sheetName || 'Không tên'} đã hoàn thành!`,
                  color: 'pine',
                });
              } else if (newJob.status === 'error') {
                addAppNotification({
                  title: 'Job lỗi',
                  message: `Job cho Sheet: ${newJob.config.sheetName || 'Không tên'} gặp lỗi!`,
                  color: 'red',
                });
              } else if (newJob.status === 'running') {
                addAppNotification({
                  title: 'Job bắt đầu chạy',
                  message: `Đang bắt đầu chạy job cho Sheet: ${newJob.config.sheetName || 'Không tên'}...`,
                  color: 'gray',
                });
              }
            }
          });
        }
        
        useAppStore.getState().patchJobsFromList(jobs);
      } catch {}
    });

    // Individual job progress update
    evtSource.addEventListener('job_progress', (e: MessageEvent) => {
      try {
        const { jobId, current, total } = JSON.parse(e.data);
        useAppStore.getState().patchJobProgress(jobId, current, total);
      } catch {}
    });

    // Individual job log line
    evtSource.addEventListener('job_log', (e: MessageEvent) => {
      try {
        const { jobId, ...log } = JSON.parse(e.data);
        useAppStore.getState().patchJobLog(jobId, log);
        useAppStore.getState().addLog(log);
      } catch {}
    });

    // Queue running status
    evtSource.addEventListener('queue_status', (e: MessageEvent) => {
      try {
        const status = JSON.parse(e.data);
        useAppStore.getState().setQueueStatus({
          running: status.running,
          currentJobId: status.currentJobId || null,
        });
      } catch {}
    });

    // Generic log (for LogsTab)
    evtSource.addEventListener('log', (e: MessageEvent) => {
      try {
        useAppStore.getState().addLog(JSON.parse(e.data));
      } catch {}
    });

    return () => {
      evtSource.close();
    };
  }, [fetchJobs, fetchConfig]);

  // Background checker for confirmed customers (khách chốt)
  useEffect(() => {
    if (!sheetNames || sheetNames.length === 0) return;

    let lastConfirmedUrls: string[] = [];
    let isFirstConfirmedCheck = true;

    const checkConfirmedCustomers = async () => {
      const activeSheetName = [...sheetNames].reverse().find((name: string) => name.startsWith('Tháng ')) || sheetNames[sheetNames.length - 1];
      if (!activeSheetName) return;

      try {
        const res = await axios.get('/api/tools/confirmed-list', {
          params: { sheetName: activeSheetName }
        });
        const results = res.data.results || [];
        const currentUrls = results.map((item: any) => item.url);

        const getUrlLabel = (url: string) => {
          try {
            return new URL(url).hostname.replace('www.', '');
          } catch {
            return url;
          }
        };

        if (isFirstConfirmedCheck) {
          isFirstConfirmedCheck = false;
          lastConfirmedUrls = currentUrls;
          if (results.length > 0) {
            const names = results.map((item: any) => getUrlLabel(item.url)).join(', ');
            addAppNotification({
              title: 'Khách chốt',
              message: `Đã tìm thấy ${results.length} khách hàng ở trạng thái chốt đơn: ${names}`,
              color: 'pine',
            });
          }
        } else {
          const newConfirmed = results.filter((item: any) => !lastConfirmedUrls.includes(item.url));
          if (newConfirmed.length > 0) {
            const names = newConfirmed.map((item: any) => getUrlLabel(item.url)).join(', ');
            addAppNotification({
              title: 'Có khách mới chốt',
              message: `Phát hiện thêm ${newConfirmed.length} khách hàng mới chốt đơn: ${names}`,
              color: 'pine',
            });
          }
          lastConfirmedUrls = currentUrls;
        }
      } catch (err) {
        console.error('Failed to check confirmed customers', err);
      }
    };

    checkConfirmedCustomers();
    const confirmedInterval = setInterval(checkConfirmedCustomers, 60000); // Check every 60 seconds

    return () => {
      clearInterval(confirmedInterval);
    };
  }, [sheetNames, addAppNotification]);

  const navItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: IconLayoutDashboard },
    { id: 'jobs', label: 'Jobs', icon: IconListCheck, count: pendingJobs },
    { id: 'sheet-overview', label: 'Dữ liệu sheet', icon: IconTable },
    { id: 'tools', label: 'Công cụ', icon: IconTool },
    { id: 'confirmed', label: 'Khách chốt', icon: IconUserCheck },
    { id: 'logs', label: 'Log', icon: IconTerminal },
  ];

  const renderNavItem = (item: { id: string; label: string; icon: typeof IconTool; count?: number }) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.id}
        label={item.label}
        leftSection={<Icon size={17} stroke={1.6} />}
        rightSection={item.count ? <Text size="xs" c="dimmed" className="mono">{item.count}</Text> : null}
        active={activeTab === item.id}
        onClick={() => { setActiveTab(item.id); if (opened) toggle(); }}
        variant="light"
        style={{ borderRadius: 5, marginBottom: 2 }}
      />
    );
  };

  return (
    <>
      <Splash />
      <ChristmasSnow showSnow={snowEnabled} />
      <PigMascot />
      <AppShell
        header={{ height: 56 }}
        navbar={{
          width: 224,
          breakpoint: 'sm',
          collapsed: { mobile: !opened },
        }}
        padding="lg"
      >
        <AppShell.Header
          style={{
            backgroundColor: 'var(--header-bg)',
            borderBottom: '1px solid var(--border-subtle)',
            overflow: 'visible',
          }}
        >
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
              <UnstyledButton onClick={() => setActiveTab('dashboard')} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Logo size={26} />
                <Text fw={600} size="md">Auto Sheet</Text>
              </UnstyledButton>
            </Group>

            <Group gap="xs" wrap="nowrap">
              <Group gap={6} mr="sm" visibleFrom="md" wrap="nowrap">
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: authStatus.authed ? 'var(--mantine-color-pine-6)' : 'var(--mantine-color-red-6)',
                  }}
                />
                <Text size="sm" c="dimmed">{authStatus.message}</Text>
              </Group>

              <Tooltip label={snowEnabled ? 'Tắt tuyết' : 'Bật tuyết'}>
                <ActionIcon
                  onClick={() => setSnowEnabled((prev) => !prev)}
                  variant={snowEnabled ? 'light' : 'subtle'}
                  color={snowEnabled ? 'pine' : 'gray'}
                  size="lg"
                  aria-label="Bật/tắt tuyết rơi"
                >
                  <IconSnowflake size={17} stroke={1.6} />
                </ActionIcon>
              </Tooltip>

              <Tooltip label={dark ? 'Giao diện sáng' : 'Giao diện tối'}>
                <ActionIcon onClick={() => toggleColorScheme()} variant="subtle" color="gray" size="lg" aria-label="Đổi giao diện sáng/tối">
                  {dark ? <IconSun size={17} stroke={1.6} /> : <IconMoon size={17} stroke={1.6} />}
                </ActionIcon>
              </Tooltip>

              <Popover position="bottom-end" shadow="md" width={340} zIndex={1100}>
                <Popover.Target>
                  <Indicator disabled={unreadNotificationsCount === 0} color="red" size={16} label={unreadNotificationsCount} offset={4}>
                    <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Thông báo">
                      <IconBell size={17} stroke={1.6} />
                    </ActionIcon>
                  </Indicator>
                </Popover.Target>
                <Popover.Dropdown p={0}>
                  <Group justify="space-between" px="md" py="xs" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <Text fw={600} size="sm">Thông báo</Text>
                    {notificationsList.length > 0 && (
                      <Group gap={4}>
                        <Button variant="subtle" color="gray" size="compact-xs" onClick={() => markAllNotificationsAsRead()}>
                          Đánh dấu đã đọc
                        </Button>
                        <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => clearNotifications()} aria-label="Xóa thông báo">
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Group>
                    )}
                  </Group>

                  <ScrollArea.Autosize mah={320} type="hover">
                    {notificationsList.length === 0 ? (
                      <Text c="dimmed" size="sm" ta="center" py="lg">Chưa có thông báo</Text>
                    ) : (
                      notificationsList.map((notif) => (
                        <div
                          key={notif.id}
                          style={{
                            padding: '10px 16px',
                            borderBottom: '1px solid var(--border-subtle)',
                            borderLeft: `2px solid ${notif.read ? 'transparent' : `var(--mantine-color-${notif.color === 'red' ? 'red' : 'pine'}-6)`}`,
                          }}
                        >
                          <Group wrap="nowrap" justify="space-between" align="flex-start" gap="sm">
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <Text size="sm" fw={500} c={notif.color === 'red' ? 'red' : undefined}>
                                {notif.title}
                              </Text>
                              <Text size="xs" c="dimmed" mt={2} style={{ wordBreak: 'break-word', lineHeight: 1.45 }}>
                                {notif.message}
                              </Text>
                            </div>
                            <Text size="xs" c="dimmed" className="mono" style={{ whiteSpace: 'nowrap' }}>{notif.timestamp}</Text>
                          </Group>
                        </div>
                      ))
                    )}
                  </ScrollArea.Autosize>
                </Popover.Dropdown>
              </Popover>

              <Button
                leftSection={<IconPlayerPlay size={15} />}
                onClick={handleStartQueue}
                loading={false}
                variant={isQueueRunning ? 'light' : 'filled'}
                ml={4}
              >
                {isQueueRunning ? 'Đang chạy…' : pendingJobs > 0 ? `Chạy queue (${pendingJobs})` : 'Chạy queue'}
              </Button>
            </Group>
          </Group>
          <ChristmasLights />
        </AppShell.Header>

        <AppShell.Navbar
          p="xs"
          style={{
            borderRight: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--surface-bg)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            {navItems.map(renderNavItem)}
            <Text c="dimmed" size="xs" fw={500} mt="lg" mb={6} ml={12}>Hệ thống</Text>
            {renderNavItem({ id: 'config', label: 'Cấu hình', icon: IconSettings })}
          </div>

          <Text size="xs" c="dimmed" px={12} py="xs">
            Giáng sinh an lành 2026
          </Text>
        </AppShell.Navbar>

        <AppShell.Main style={{ backgroundColor: 'var(--body-bg)' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%' }}>
            <div style={{ display: activeTab === 'dashboard' ? 'block' : 'none' }}>
              <DashboardTab />
            </div>
            <div style={{ display: activeTab === 'jobs' ? 'block' : 'none' }}>
              <JobsTab />
            </div>
            <div style={{ display: activeTab === 'sheet-overview' ? 'block' : 'none' }}>
              <SheetOverviewTab />
            </div>
            <div style={{ display: activeTab === 'tools' ? 'block' : 'none' }}>
              <ToolsTab />
            </div>
            <div style={{ display: activeTab === 'confirmed' ? 'block' : 'none' }}>
              <ConfirmedTab />
            </div>
            <div style={{ display: activeTab === 'config' ? 'block' : 'none' }}>
              <ConfigTab />
            </div>
            <div style={{ display: activeTab === 'logs' ? 'block' : 'none' }}>
              <LogsTab />
            </div>
          </div>
        </AppShell.Main>
      </AppShell>
    </>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Splash />}>
      <AppContent />
    </Suspense>
  );
}
