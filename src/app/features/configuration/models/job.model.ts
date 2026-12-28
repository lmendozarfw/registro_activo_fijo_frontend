export interface Job {
    id: string;
    name: string;
    departmentId?: string | null;
    departmentName?: string | null;
    createdAt?: string;
    updatedAt?: string | null;
}

export interface JobRequest {
    name: string;
    departmentId: string;
}

export interface JobUpdateRequest {
    name: string;
    departmentId: string;
}
