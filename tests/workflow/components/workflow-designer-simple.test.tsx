// 一个非常简单的测试文件，用于验证WorkflowDesigner组件是否能正确导入和渲染
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { WorkflowDesigner } from '@/components/workflow/workflow-designer';

// Mock reactflow
// 组件通过 `import ReactFlow, { ... } from 'reactflow'` 使用默认导出：
// mock 必须标记 __esModule 并提供 default，否则 esModuleInterop 会把整个
// mock 模块对象当作默认导入，渲染时报 "Element type is invalid ... got: object"
jest.mock('reactflow', () => ({
  __esModule: true,
  default: ({ children, ...props }: { children?: React.ReactNode, [key: string]: any }) => (
    <div data-testid="react-flow-container" {...props}>
      Mocked ReactFlow
      {children}
    </div>
  ),
  useNodesState: () => [[], jest.fn(), jest.fn()],
  useEdgesState: () => [[], jest.fn(), jest.fn()],
  MiniMap: () => <div>MiniMap</div>,
  Controls: () => <div>Controls</div>,
  Background: () => <div>Background</div>,
  // 组件 renderToolbar 直接渲染 <Panel>，onConnect 回调引用 addEdge，缺了会以 undefined 元素崩溃
  Panel: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  addEdge: (edge: any, edges: any[]) => [...edges, edge],
  useReactFlow: () => ({})
}));

// Mock sonner
jest.mock('sonner', () => ({
  toast: { success: jest.fn(), error: jest.fn() }
}));

// Mock UI components
jest.mock('@/components/ui/button', () => ({ 
  Button: ({ children, onClick, ...props }: any) => <button onClick={onClick} {...props}>{children}</button> 
}));
jest.mock('@/components/ui/input', () => ({ Input: (props: any) => <input {...props} /> }));
jest.mock('@/components/ui/label', () => ({ Label: ({ children }: any) => <label>{children}</label> }));
jest.mock('@/components/ui/textarea', () => ({ Textarea: (props: any) => <textarea {...props} /> }));
jest.mock('@/components/ui/card', () => ({ 
  Card: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>
}));
jest.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children }: any) => <div>{children}</div>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children }: any) => <button>{children}</button>
}));
// 工具栏/表单会按命名导入渲染具体图标（Play、Save 等），
// mock 必须对任意图标名返回可用组件，否则元素类型为 undefined 渲染崩溃
jest.mock('lucide-react', () =>
  new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') {
          return true;
        }
        return (props: { [key: string]: any }) => (
          <svg data-testid={`icon-${String(prop)}`} {...props} />
        );
      },
    }
  )
);

// Mock workflow services
jest.mock('@/services/workflow/workflow-engine.service', () => ({
  createWorkflow: jest.fn(),
  updateWorkflow: jest.fn(),
  deleteWorkflow: jest.fn(),
  getWorkflowById: jest.fn(),
  getWorkflows: jest.fn(),
  executeWorkflow: jest.fn()
}));
jest.mock('@/services/workflow/workflow-node.service', () => ({
  createNode: jest.fn(),
  updateNode: jest.fn(),
  deleteNode: jest.fn(),
  getNodesByWorkflowId: jest.fn()
}));
jest.mock('@/services/workflow/workflow-edge.service', () => ({
  createEdge: jest.fn(),
  deleteEdge: jest.fn(),
  getEdgesByWorkflowId: jest.fn()
}));


describe('WorkflowDesigner Component - Simple Test', () => {
  it('should import and render without throwing errors', () => {
    // 只测试组件是否能导入和渲染，不做具体断言
    expect(() => {
      render(<WorkflowDesigner />);
    }).not.toThrow();
  });
});
