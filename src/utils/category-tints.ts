const categoryTints: Record<string, readonly [string, string]> = {
  subscription: ['#E6F6F4', '#1C3A39'],
  vehicle: ['#E8F2FF', '#203951'],
  document: ['#EEEAFB', '#352C59'],
  insurance: ['#EEEAFB', '#352C59'],
  warranty: ['#FEF3E2', '#3D3421'],
  food: ['#EAF7EE', '#203B2A'],
  medicine: ['#FCE8EE', '#472A38'],
  product: ['#F3E8FF', '#392A4E'],
};
export function categoryDateTint(name: string | null | undefined, dark: boolean) {
  return categoryTints[name?.trim().toLowerCase() ?? '']?.[dark ? 1 : 0] ?? (dark ? '#24242B' : '#ECECF2');
}
