import { Divider, HStack, Link, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { background, containerBackground, cornerRadius, font, foregroundStyle, frame, lineLimit, padding, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetModel, WidgetRow } from '@/utils/widget-model';

const UpcomingWidget = (props: WidgetModel, environment: WidgetEnvironment) => {
  'widget';
  // The widget function is serialized into a separate runtime.
  const dark = environment.colorScheme === 'dark';
  const surface = dark ? '#1C1C21' : '#FFFFFF';
  const text = dark ? '#F5F5F7' : '#111116';
  const muted = dark ? '#9898A3' : '#63636B';
  const danger = dark ? '#FF6961' : '#BD261B';
  const success = dark ? '#32D74B' : '#187333';
  const small = environment.widgetFamily === 'systemSmall';
  const medium = environment.widgetFamily === 'systemMedium';
  const rows = props.rows ?? [];
  const overdue = props.overdueCount ?? 0;
  const addUrl = 'lifereminder://item/new';
  const summaryUrl = overdue ? 'lifereminder://items?status=overdue' : 'lifereminder://';
  const urgent = rows[0];
  const rootUrl = !urgent ? addUrl : small ? urgent.url : summaryUrl;
  const container = [frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
    containerBackground(surface, 'widget'), widgetURL(rootUrl)];

  function badge(row: WidgetRow) {
    return <VStack spacing={0} modifiers={[
      frame({ width: 36, height: 34 }),
      background((dark ? row.darkTint : row.lightTint) ?? (dark ? '#24242B' : '#ECECF2')),
      cornerRadius(9),
    ]}>
      <Text modifiers={[font({ size: 8, weight: 'semibold' }), foregroundStyle(muted), lineLimit(1)]}>{row.month ?? ''}</Text>
      <Text modifiers={[font({ size: 14, weight: 'bold' }), foregroundStyle(text), lineLimit(1)]}>{row.day ?? row.date}</Text>
    </VStack>;
  }

  if (!urgent) return <VStack alignment="leading" spacing={6} modifiers={container}>
    <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(success), frame({ width: 34, height: 34 }),
      background(dark ? '#203B2A' : '#E6F4EA'), cornerRadius(12)]}>{'\u2713'}</Text>
    <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(text)]}>All caught up</Text>
    <Link destination={addUrl} label="Tap to add a reminder" modifiers={[font({ size: 12 }), foregroundStyle(muted)]} />
  </VStack>;

  if (small) return <VStack alignment="leading" spacing={6} modifiers={container}>
    <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(urgent.overdue ? danger : muted)]}>{urgent.overdue ? 'OVERDUE' : 'NEXT UP'}</Text>
    <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(text), lineLimit(2)]}>{urgent.name}</Text>
    <Spacer />
    <HStack spacing={5}>
      {badge(urgent)}
      <Text modifiers={[font({ size: 10 }), foregroundStyle(urgent.overdue ? danger : muted), lineLimit(1)]}>{urgent.status}</Text>
    </HStack>
  </VStack>;

  const list = <VStack alignment="leading" spacing={medium ? 4 : 7}>
    {rows.slice(0, medium ? 3 : 5).map((row, index) => <Link key={row.id} destination={row.url}>
      <HStack spacing={7} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
        {badge(row)}
        <VStack alignment="leading" spacing={3} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
          <HStack spacing={5}>
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(text), lineLimit(1)]}>{row.name}</Text>
            {!medium ? <Spacer /> : null}
            {!medium ? <Text modifiers={[font({ size: 10 }), foregroundStyle(row.overdue ? danger : muted), lineLimit(1)]}>{row.status}</Text> : null}
          </HStack>
          {!medium && index < Math.min(rows.length, 5) - 1 ? <Divider /> : null}
        </VStack>
      </HStack>
    </Link>)}
  </VStack>;
  if (medium) return <HStack alignment="center" spacing={10} modifiers={container}>
    <VStack alignment="leading" spacing={5} modifiers={[frame({ width: 90, alignment: 'leading' })]}>
      <Link destination={summaryUrl}>
        <VStack alignment="leading" spacing={2} modifiers={[padding({ all: 8 }),
          background(overdue ? dark ? '#45262C' : '#FDECEC' : dark ? '#203B2A' : '#E6F4EA'), cornerRadius(12)]}>
          <Text modifiers={[font({ size: 22, weight: 'bold' }), foregroundStyle(overdue ? danger : success)]}>{String(overdue)}</Text>
          <Text modifiers={[font({ size: 11 }), foregroundStyle(overdue ? danger : success)]}>{overdue ? 'Overdue' : 'All clear'}</Text>
        </VStack>
      </Link>
      <Link destination="lifereminder://costs" label={props.monthlySpend ?? 'No recurring costs'}
        modifiers={[font({ size: 10 }), foregroundStyle(muted), lineLimit(2)]} />
    </VStack>
    {list}
  </HStack>;

  return <VStack alignment="leading" spacing={10} modifiers={container}>
    <HStack spacing={8}>
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 19, weight: 'bold' }), foregroundStyle(text)]}>Duewise</Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(muted)]}>{props.updatedLabel}</Text>
      </VStack>
      <Spacer />
      <Link destination={addUrl}>
        <Text modifiers={[font({ size: 20, weight: 'semibold' }), foregroundStyle('#FFFFFF'), frame({ width: 34, height: 34 }),
          background('#5B3FD9'), cornerRadius(17)]}>+</Text>
      </Link>
    </HStack>
    {list}
  </VStack>;
};

export default createWidget<WidgetModel>('DuewiseUpcoming', UpcomingWidget);
