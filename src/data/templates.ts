export interface Template {
  id: string;
  name: string;
  headerStyle: 'left' | 'center' | 'right';
  category: string;
}

export const templates: Template[] = [
  { id: 'modern', name: 'Modern', headerStyle: 'left', category: 'professional' },
  { id: 'classic', name: 'Classic', headerStyle: 'left', category: 'professional' },
  { id: 'creative', name: 'Creative', headerStyle: 'left', category: 'creative' },
  { id: 'minimal', name: 'Minimal', headerStyle: 'left', category: 'simple' },
  { id: 'executive', name: 'Executive', headerStyle: 'left', category: 'professional' }
];
