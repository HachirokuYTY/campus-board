import request from './request';

export interface SearchItem {
  id: number;
  title: string;
  desc: string;
  path: string;
}

export interface SearchGroup {
  key: string;
  label: string;
  items: SearchItem[];
}

export const globalSearch = (q: string) =>
  request.get('/search', { params: { q } }) as unknown as Promise<{ keyword: string; groups: SearchGroup[] }>;
