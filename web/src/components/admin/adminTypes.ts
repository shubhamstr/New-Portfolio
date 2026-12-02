export type AdminTab = 'skills' | 'projects' | 'urls' | 'messages' | 'json';

export type StatusMessage = {
  type: 'success' | 'error' | 'info' | '';
  message: string;
};
