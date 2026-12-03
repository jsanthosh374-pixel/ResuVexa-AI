type HeaderStyle = 'left' | 'center' | 'right';

interface Template {
  id: string;
  name: string;
  headerStyle: HeaderStyle;
  category?: string;
  description?: string;
}

const _templates: Template[] = [
  { id: 'modern', name: 'Modern', headerStyle: 'left', category: 'professional' },
  { id: 'classic', name: 'Classic', headerStyle: 'center', category: 'professional' },
  { id: 'professional', name: 'Professional', headerStyle: 'left', category: 'professional' },
  { id: 'minimal', name: 'Minimal', headerStyle: 'left', category: 'minimal' },
  { id: 'creative', name: 'Creative', headerStyle: 'left', category: 'creative' },
  { id: 'executive', name: 'Executive', headerStyle: 'center', category: 'professional' },
  { id: 'ats', name: 'ATS Friendly', headerStyle: 'left', category: 'ats' },
  { id: 'corporate', name: 'Corporate', headerStyle: 'left', category: 'professional' },
  { id: 'simple', name: 'Simple', headerStyle: 'left', category: 'minimal' },
  { id: 'default', name: 'Default', headerStyle: 'left', category: 'professional' },
  { id: 'modern-professional', name: 'Modern Pro', headerStyle: 'left', category: 'professional' },
  { id: 'elegant', name: 'Elegant', headerStyle: 'center', category: 'professional' },
];

const fallback = _templates[0];

// ithu than magic - etha template thedinalum kedaikalana fallback tharum, crash aagathu
export const templates: any = Object.assign([..._templates], {
  find: (predicate: any) => {
    const result = _templates.find(predicate);
    return result || fallback;
  },
  findIndex: _templates.findIndex.bind(_templates),
  filter: _templates.filter.bind(_templates),
  map: _templates.map.bind(_templates),
});

export default templates;
