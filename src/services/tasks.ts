import { api } from "@/lib/api";

export interface TaskPayload {
    defect_ids: string[];
    assigned_to: string;
}

export type TaskDetail = {
    id: number;
    task_number: string;
    work_order: string;
    work_order_number: string;
    defects: string[];
    task_text: string[];
    status: string;
    priority: string;
    start_date: string;
    end_date: string;
    assigned_to: string;
    assigned_to_member_name: string;
};

export type TaskListResponse = {
    count: number;
    next: string | null;
    previous: string | null;
    results: TaskDetail[];
};

export interface TaskUpdatePayload {
    task_id: string;
    comment: string;
    status: string;
}

export async function createTask(id: string, payload: TaskPayload) {
    const res = await api.post(`/api/task/work-orders/${id}/assign-tasks/`, payload);
    return res.data;
}

export async function getTaskDetail(id: string) {
    const res = await api.get<{ data: { results: TaskListResponse } }>(`api/task/work-orders/${id}/tasks/`);
    return res?.data?.results || [];
}

export async function getCommentDetails(id: string) {
    const res = await api.get(`api/task/work-orders/${id}/comments/`);
    return res.data?.results;
}

export async function updateTaskStatus(id: string, payload: Partial<TaskUpdatePayload>) {
    const res = await api.post(`api/task/work-orders/${id}/comments/`, payload);
    return res.data;
}
