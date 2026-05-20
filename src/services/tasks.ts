import { api } from "@/lib/api";

export interface Tasks {
    id: string;
    task_number: string;
    work_order: string;
    work_order_number: string;
    defect: string;
    status: string;
    priority: string | null;
    start_date: string;
    end_date: string;
    completed_at: string;
    assigned_to: string | null;
    assigned_to_member_name?: string;
    created_at: string;
    updated_at: string;
}

export interface Member {
    member_id: string;
    member_name: string;
}

export interface WorkOrderTask {
    id?: string;
    title?: string;
    description?: string;
    status?: string;
}

export interface WorkOrderMembers {
    work_order_id: string;
    team_id: string;
    members: Member[];
    tasks: WorkOrderTask[];
}

export interface TaskPayload {
    defect_ids: string[];
    priority: "high" | "medium" | "low";
    start_date: string;
    end_date: string;
    assigned_to: string;
}

export interface TaskDetail {
    id: number;
    task_number: string;
    work_order: string;
    work_order_number: string;
    defect: string;
    status: "pending" | "in_progress" | "completed";
    priority: "high" | "medium" | "low";
    start_date: string;
    end_date: string;
    completed_at: string | null;
    assigned_to: string;
    assigned_to_member_name: string;
    created_at: string;
    updated_at: string;
}

export async function listTasks(params?: Record<string, any>): Promise<Tasks[]> {
    const res = await api.get<{ data: Tasks[] }>('/api/task/tasks/', params);
    return res?.data;
}

export async function getWorkOrder(id: string): Promise<WorkOrderMembers> {
    const res = await api.get<{ data: WorkOrderMembers }>(`/api/task/work-orders/${id}/members/`);
    return res?.data;
}

export async function createTask(id: string, payload: TaskPayload) {
    const res = await api.post(`/api/task/work-orders/${id}/assign-tasks/`, payload);
    return res.data;
}

export async function updateTask(id: string, payload: Partial<TaskPayload>) {
    const res = await api.patch(`/api/task/work-orders/${id}/update/`, payload);
    return res.data;
}


export async function getTaskDetail(taskNumber: string): Promise<TaskDetail> {
    const res = await api.get<{ data: TaskDetail }>(`/api/task/tasks/${taskNumber}/`);
    return res?.data;
}