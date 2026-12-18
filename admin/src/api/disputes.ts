import request from './request';

export interface DisputeRow {
  id: number;
  task_id: number;
  focus: string;
  status: number;
  created_at: string;
  amount_settled: string | number;
  amount_refunded: string | number;
  title: string;
  budget: string | number;
  tags: string;
  publisher_name: string;
  publisher_avatar: string;
  publisher_credit: number;
  receiver_name: string;
  receiver_avatar: string;
  receiver_credit: number;
}

export interface VerdictPayload {
  liable: 'publisher' | 'receiver' | 'both' | 'none';
  fundMode: 'settle' | 'refund' | 'partial';
  ratio?: number;
  penalties: ('warn' | 'credit' | 'ban')[];
  reason: string;
}

export const getDisputes = (params: Record<string, unknown>) =>
  request.get('/disputes', { params }) as unknown as Promise<{
    total: number;
    page: number;
    size: number;
    list: DisputeRow[];
  }>;

export const getDispute = (id: number) => request.get(`/disputes/${id}`) as unknown as Promise<any>;

export const submitVerdict = (id: number, payload: VerdictPayload) =>
  request.post(`/disputes/${id}/verdict`, payload) as unknown as Promise<{
    settleAmount: number;
    refundAmount: number;
    notifications: { to: number; title: string; content: string }[];
  }>;
