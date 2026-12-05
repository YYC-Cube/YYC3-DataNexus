/**
 * ApprovalTasks 组件测试
 *
 * 对齐实现现实（components/workflow/approval-tasks.tsx）：
 * - 组件不依赖 workflow-engine.service，而是直接用全局 fetch 请求 /api/workflow/tasks
 * - 任务数据结构为 types/workflow.ts 的 WorkflowTask（nodeName/instanceId/assignees...）
 * - UI 文案：加载 "正在加载..."、操作按钮 "通过"/"拒绝"、优先级筛选默认 "全部优先级"
 * - 卡片上的 通过/拒绝 直接调用接口（无确认对话框）；失败路径为 sonner toast.error
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ApprovalTasks } from '@/components/workflow/approval-tasks';
import type { WorkflowTask } from '@/types/workflow';
import { toast } from 'sonner';

// Mock sonner toast，便于断言成功/失败提示
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// 对齐 WorkflowTask 结构的模拟任务
const mockTasks: WorkflowTask[] = [
  {
    id: 'task-1',
    instanceId: 'instance-001-abc',
    nodeId: 'node-1',
    nodeName: '合同审批节点',
    status: 'pending',
    assignees: ['张三'],
    assigneeType: 'user',
    createdAt: new Date('2023-07-15T10:30:00Z'),
    updatedAt: new Date('2023-07-15T10:30:00Z'),
    dueDate: new Date('2023-07-17T18:00:00Z'),
    priority: 'high',
    formData: { contractId: 'CONTRACT-2023-001', amount: 100000 },
    comments: [],
  },
  {
    id: 'task-2',
    instanceId: 'instance-002-def',
    nodeId: 'node-2',
    nodeName: '休假审批节点',
    status: 'pending',
    assignees: ['张三'],
    assigneeType: 'user',
    createdAt: new Date('2023-07-14T14:20:00Z'),
    updatedAt: new Date('2023-07-14T14:20:00Z'),
    priority: 'medium',
    formData: { leaveDays: 3, leaveType: 'annual' },
    comments: [],
  },
];

const createFetchResponse = (data: unknown, ok = true) => ({
  ok,
  status: ok ? 200 : 500,
  json: async () => ({ data }),
});

const getFetchMock = () => global.fetch as unknown as jest.Mock;

describe('ApprovalTasks Component', () => {
  beforeEach(() => {
    // 组件通过全局 fetch 拉取任务，这里替换为默认成功响应
    global.fetch = jest
      .fn()
      .mockResolvedValue(createFetchResponse(mockTasks)) as unknown as typeof fetch;
    jest.clearAllMocks();
  });

  it('should render ApprovalTasks component with initial state', () => {
    render(<ApprovalTasks userId="test-user" />);

    // 组件标题与副标题
    expect(screen.getByText('我的审批任务')).toBeInTheDocument();
    expect(screen.getByText('管理和处理分配给您的工作流任务')).toBeInTheDocument();

    // 优先级筛选默认选中 "全部优先级"（实现中无独立的 "状态筛选" 下拉）
    expect(screen.getByText('全部优先级')).toBeInTheDocument();

    // 刷新按钮
    expect(screen.getByRole('button', { name: '刷新' })).toBeInTheDocument();
  });

  it('should fetch and display tasks when component mounts', async () => {
    render(<ApprovalTasks userId="test-user" />);

    await waitFor(() => {
      expect(screen.getByText('合同审批节点')).toBeInTheDocument();
      expect(screen.getByText('休假审批节点')).toBeInTheDocument();
    });

    // 初始加载请求了待处理任务列表
    expect(getFetchMock()).toHaveBeenCalledWith(
      expect.stringContaining('/api/workflow/tasks?')
    );
    expect(getFetchMock().mock.calls[0][0]).toContain('assignee=test-user');

    // 待处理 tab 计数
    expect(screen.getByText(/待处理\s*\(2\)/)).toBeInTheDocument();
  });

  it('should filter tasks by search query', async () => {
    render(<ApprovalTasks userId="test-user" />);

    await waitFor(() => {
      expect(screen.getByText('合同审批节点')).toBeInTheDocument();
    });

    // 在搜索框输入关键字，只保留匹配节点名的任务
    fireEvent.change(screen.getByPlaceholderText('搜索任务名称或实例ID...'), {
      target: { value: '合同' },
    });

    expect(screen.getByText('合同审批节点')).toBeInTheDocument();
    expect(screen.queryByText('休假审批节点')).not.toBeInTheDocument();
  });

  it('should handle task approval', async () => {
    render(<ApprovalTasks userId="test-user" />);

    await waitFor(() => {
      expect(screen.getByText('合同审批节点')).toBeInTheDocument();
    });

    // 卡片上的 "通过" 按钮直接调用完成接口（无确认对话框）
    fireEvent.click(screen.getAllByRole('button', { name: '通过' })[0]);

    await waitFor(() => {
      expect(getFetchMock()).toHaveBeenCalledWith(
        expect.stringContaining('/api/workflow/tasks/task-1/complete'),
        expect.objectContaining({ method: 'POST' })
      );
    });

    expect(toast.success).toHaveBeenCalledWith('审批已通过');
  });

  it('should handle task rejection', async () => {
    render(<ApprovalTasks userId="test-user" />);

    await waitFor(() => {
      expect(screen.getByText('休假审批节点')).toBeInTheDocument();
    });

    // 第二张卡片的 "拒绝" 按钮
    fireEvent.click(screen.getAllByRole('button', { name: '拒绝' })[1]);

    await waitFor(() => {
      expect(getFetchMock()).toHaveBeenCalledWith(
        expect.stringContaining('/api/workflow/tasks/task-2/reject'),
        expect.objectContaining({ method: 'POST' })
      );
    });

    expect(toast.success).toHaveBeenCalledWith('审批已拒绝');
  });

  it('should handle loading state', async () => {
    // 模拟接口延迟
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve(createFetchResponse(mockTasks)), 50)
        )
    ) as unknown as typeof fetch;

    render(<ApprovalTasks userId="test-user" />);

    // 加载中文案为 "正在加载..."（非 "加载中..."）
    expect(screen.getByText('正在加载...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText('正在加载...')).not.toBeInTheDocument();
    });
    expect(screen.getByText('合同审批节点')).toBeInTheDocument();
  });

  it('should show error toast when fetching tasks fails', async () => {
    // 接口失败（ok: false）：组件仅 toast.error，不渲染错误页/重试按钮
    global.fetch = jest
      .fn()
      .mockResolvedValue(createFetchResponse([], false)) as unknown as typeof fetch;

    render(<ApprovalTasks userId="test-user" />);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取任务失败');
    });
  });

  it('should refetch tasks when refresh button clicked', async () => {
    render(<ApprovalTasks userId="test-user" />);

    await waitFor(() => {
      expect(screen.getByText('合同审批节点')).toBeInTheDocument();
    });

    expect(getFetchMock()).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '刷新' }));

    await waitFor(() => {
      expect(getFetchMock()).toHaveBeenCalledTimes(2);
    });
  });
});
