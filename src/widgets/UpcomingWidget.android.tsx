'use no memo';

import { FlexWidget, TextWidget, type WidgetInfo } from 'react-native-android-widget';
import { HOME_WIDGET_NAME, type WidgetModel, type WidgetRow } from '@/utils/widget-model';

export { HOME_WIDGET_NAME };

export function UpcomingWidget({ model, info, dark = false, error = false }: {
  model: WidgetModel; info: WidgetInfo; dark?: boolean; error?: boolean;
}) {
  const background = dark ? '#1C1C21' : '#FFFFFF';
  const text = dark ? '#F5F5F7' : '#111116';
  const muted = dark ? '#9898A3' : '#63636B';
  const primary = dark ? '#A794FF' : '#4A2FC2';
  const danger = dark ? '#FF6961' : '#BD261B';
  const success = dark ? '#32D74B' : '#187333';
  const addUrl = 'lifereminder://item/new';
  const summaryUrl = model.overdueCount ? 'lifereminder://items?status=overdue' : 'lifereminder://';
  const small = info.width < 230;
  const large = !small && info.height >= 240;
  const scale = Math.max(1, info.screenInfo.fontScale);
  const padding = info.width < 135 || info.height < 132 ? 10 : 16;
  const rowHeight = (large ? 38 : 32) * scale;
  const limit = Math.max(1, Math.min(large ? 5 : 3, Math.floor((info.height - padding * 2 - (large ? 44 * scale : 0)) / rowHeight)));
  const root = { width: 'match_parent', height: 'match_parent', padding, borderRadius: 22, backgroundColor: background } as const;

  function badge(row: WidgetRow) {
    return <FlexWidget style={{ width: 35 * scale, height: 30 * scale, borderRadius: 9, backgroundColor: (dark ? row.darkTint : row.lightTint) as `#${string}`,
      alignItems: 'center', justifyContent: 'center' }}>
      <TextWidget text={row.month} maxLines={1} style={{ fontSize: 8, color: muted }} />
      <TextWidget text={row.day} maxLines={1} style={{ fontSize: 13, fontWeight: 'bold', color: text }} />
    </FlexWidget>;
  }

  if (error || !model.rows.length) return <FlexWidget style={{ ...root, justifyContent: 'center' }}
    clickAction="OPEN_URI" clickActionData={{ uri: error ? 'lifereminder://' : addUrl }}>
    <TextWidget text={error ? 'Duewise' : '\u2713'} style={{ color: error ? primary : success, fontSize: 18, fontWeight: 'bold',
      backgroundColor: error ? undefined : dark ? '#203B2A' : '#E6F4EA', paddingHorizontal: 8, borderRadius: 10 }} />
    <TextWidget text={error ? 'Open Duewise to refresh' : 'All caught up'} maxLines={2} style={{ color: text, fontSize: 15, fontWeight: 'bold' }} />
    {!error ? <TextWidget text="Tap to add a reminder" maxLines={2} style={{ color: muted, fontSize: 11 }} /> : null}
  </FlexWidget>;

  const urgent = model.rows[0];
  if (small) return <FlexWidget style={{ ...root, justifyContent: 'space-between' }}
    clickAction="OPEN_URI" clickActionData={{ uri: urgent.url }}>
    <TextWidget text={urgent.overdue ? 'OVERDUE' : 'NEXT UP'} maxLines={1} style={{ fontSize: 10, color: urgent.overdue ? danger : muted, fontWeight: 'bold' }} />
    <TextWidget text={urgent.name} maxLines={2} truncate="END" style={{ fontSize: 15, fontWeight: 'bold', color: text }} />
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
      {badge(urgent)}
      <FlexWidget style={{ flex: 1, marginLeft: 5 }}><TextWidget text={urgent.status} maxLines={2} truncate="END" style={{ fontSize: 10, color: urgent.overdue ? danger : muted }} /></FlexWidget>
    </FlexWidget>
  </FlexWidget>;

  const rows = model.rows.slice(0, limit);
  const list = <FlexWidget style={{ flex: 1, width: large ? 'match_parent' : undefined }}>
    {rows.map((row, index) => <FlexWidget key={row.id} clickAction="OPEN_URI" clickActionData={{ uri: row.url }}
      accessibilityLabel={`${row.name}, ${row.date}, ${row.status}`}
      style={{ height: rowHeight, flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
      {badge(row)}
      <FlexWidget style={{ height: 'match_parent', flex: 1, marginLeft: 7, flexDirection: 'row', alignItems: 'center',
        borderBottomWidth: large && index < rows.length - 1 ? 1 : 0, borderBottomColor: dark ? '#393940' : '#E2E2E8' }}>
        <FlexWidget style={{ flex: 1 }}><TextWidget text={row.name} maxLines={1} truncate="END" style={{ color: text, fontSize: 13, fontWeight: 'bold' }} /></FlexWidget>
        {large ? <TextWidget text={row.status} maxLines={1} style={{ color: row.overdue ? danger : muted, fontSize: 10, marginLeft: 5 }} /> : null}
      </FlexWidget>
    </FlexWidget>)}
  </FlexWidget>;

  return large ? <FlexWidget style={root}>
    <FlexWidget style={{ width: 'match_parent', height: 44 * scale, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: 'lifereminder://' }}>
        <TextWidget text="Duewise" style={{ color: text, fontSize: 17, fontWeight: 'bold' }} />
        <TextWidget text={model.updatedLabel} style={{ color: muted, fontSize: 11 }} />
      </FlexWidget>
      <TextWidget text="+" accessibilityLabel="Add reminder" clickAction="OPEN_URI" clickActionData={{ uri: addUrl }}
        style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#5B3FD9', color: '#FFFFFF', fontSize: 24, textAlign: 'center' }} />
    </FlexWidget>
    {list}
  </FlexWidget> : <FlexWidget style={{ ...root, flexDirection: 'row' }}>
    <FlexWidget style={{ width: Math.floor((info.width - padding * 2) * 0.35), marginRight: 8, justifyContent: 'center' }}>
      <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: summaryUrl }}
        style={{ padding: 8, borderRadius: 12, backgroundColor: model.overdueCount ? dark ? '#45262C' : '#FDECEC' : dark ? '#203B2A' : '#E6F4EA' }}>
        <TextWidget text={String(model.overdueCount)} style={{ color: model.overdueCount ? danger : success, fontSize: 20, fontWeight: 'bold' }} />
        <TextWidget text={model.overdueCount ? 'Overdue' : 'All clear'} maxLines={1} style={{ color: model.overdueCount ? danger : success, fontSize: 11 }} />
      </FlexWidget>
      <TextWidget text={model.monthlySpend} maxLines={2} truncate="END" clickAction="OPEN_URI" clickActionData={{ uri: 'lifereminder://costs' }}
        style={{ marginTop: 5, fontSize: 10, color: primary }} />
    </FlexWidget>
    {list}
  </FlexWidget>;
}

export function widgetRepresentation(model: WidgetModel, info: WidgetInfo, error = false) {
  return { light: <UpcomingWidget model={model} info={info} error={error} />,
    dark: <UpcomingWidget model={model} info={info} dark error={error} /> };
}
