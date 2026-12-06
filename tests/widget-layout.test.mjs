import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import './support/register-typescript.mjs';
import { transformFileSync } from '@babel/core';
const { buildWidgetModel } = await import('../src/utils/widget-model.ts');

// Exercise Expo's real serialization transform in a fresh runtime, where app
// imports/state do not exist. Native SwiftUI rendering still needs device QA.
const { code } = transformFileSync('src/widgets/UpcomingWidget.ios.tsx', {
  configFile: false, babelrc: false, presets: ['babel-preset-expo'],
  caller: { name: 'metro', platform: 'ios', isDev: false },
});
let layout;
vm.runInNewContext(code, {
  exports: {}, require: (name) => name === 'expo-widgets'
    ? { createWidget: (_name, source) => { layout = source; return {}; } } : {},
});
assert.equal(typeof layout, 'string');
const jsx = (type, props) => ({ type, props });
const runtime = { _jsx: jsx, _jsxs: jsx };
for (const name of ['Divider', 'HStack', 'Link', 'Spacer', 'Text', 'VStack']) runtime[name] = name;
for (const name of ['background', 'containerBackground', 'cornerRadius', 'font', 'foregroundStyle', 'frame', 'lineLimit', 'padding', 'widgetURL']) {
  runtime[name] = (...args) => ({ name, args });
}
const render = vm.runInNewContext(`(${layout})`, runtime);
const model = buildWidgetModel([1, 2, 3, 4, 5].map((id) => ({ id, name: `Reminder ${id}`, targetDate: '2026-11-09', archived: false })), new Date(2026, 10, 8));
function links(node) {
  if (Array.isArray(node)) return node.flatMap(links);
  if (node?.type === 'Link') return [node.props.destination];
  return node?.props?.children ? links(node.props.children) : [];
}

test('serialized iOS layout renders each size without app-runtime globals', () => {
  for (const [widgetFamily, count] of [['systemSmall', 0], ['systemMedium', 3], ['systemLarge', 5]]) {
    for (const colorScheme of ['light', 'dark']) {
      const tree = render(model, { widgetFamily, colorScheme });
      const rowLinks = links(tree).filter(url => /\/item\/\d+$/.test(url));
      assert.equal(rowLinks.length, count);
      if (count) assert.equal(rowLinks[0], 'lifereminder://item/1');
      else assert.ok(JSON.stringify(tree.props.modifiers).includes('lifereminder://item/1'));
      if (widgetFamily === 'systemLarge') assert.ok(links(tree).includes('lifereminder://item/new'));
    }
  }
});

test('serialized layout handles its initial empty snapshot and the overdue filter', () => {
  const empty = render({}, { widgetFamily: 'systemSmall', colorScheme: 'light' });
  assert.ok(JSON.stringify(empty).includes('All caught up'));
  const overdue = render({ ...model, overdueCount: 2 }, { widgetFamily: 'systemLarge', colorScheme: 'dark' });
  assert.ok(JSON.stringify(overdue).includes('lifereminder://items?status=overdue'));
});
