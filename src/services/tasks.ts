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

export interface TaskListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Tasks[];
}

export interface Member {
    member_id: string;
    member_name: string;
}

export interface WorkOrderTask {
    defect_id?: string;
    task?: string;
}

export interface WorkOrderMembers {
    work_order_id: string;
    team_id: string;
    members: Member[];
    plan_tasks: WorkOrderTask[];
}

export interface TaskPayload {
    defect_ids: string[];
    start_date: string;
    end_date: string;
    assigned_to: string;
}

export interface TaskDetail {
    id: number;
    task_number: string;
    work_order: string;
    work_order_number: string;
    defects: string;
    task_text: string;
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

export interface TaskUpdatePayload {
    comment: string;
    status: string;
}

export async function createTask(id: string, payload: TaskPayload) {
    const res = await api.post(`/api/task/work-orders/${id}/assign-tasks/`, payload);
    return res.data;
}

export async function updateTask(taskNumber: string, payload: Partial<TaskPayload>) {
    const res = await api.patch(`/api/task/tasks/${taskNumber}/update/`, payload);
    return res.data;
}


export async function getTaskDetail(id: string): Promise<TaskDetail> {
    const res = await api.get<{ data: TaskDetail }>(`/api/task/tasks/${id}/`);
    return res?.data;
}

export async function getCommentDetails(taskNumber: string) {
    const res = await api.get(`/api/task/tasks/${taskNumber}/comments/`);
    return res.data;
}

export async function updateTaskStatus(taskNumber: string, payload: Partial<TaskUpdatePayload>) {
    const res = await api.post(`/api/task/tasks/${taskNumber}/comments/`, payload);
    return res.data;
}
