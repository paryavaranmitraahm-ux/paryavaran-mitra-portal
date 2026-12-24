import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AdminNoticeDriveTab } from '../src/components/admin/AdminNoticeDriveTab';
import { setApiEnvForTesting } from '../src/lib/api';
import { computeDriveStorageStats } from '../src/lib/adminLogic';
import { AdminLoginScreen } from '../src/screens/AdminLoginScreen';
import { LandingScreen } from '../src/screens/LandingScreen';
import { StudentLoginScreen } from '../src/screens/StudentLoginScreen';

const noop = () => {};

test('demo-only controls render in mock mode and disappear in live mode', () => {
  const views: [any, object, RegExp][] = [
    [LandingScreen, { onNavigate: noop, onQuickFillLogin: noop, onResetDemoData: noop }, /Demo Access/],
    [StudentLoginScreen, { onSuccess: noop, onNavigate: noop }, /Demo Quick-Fill/],
    [AdminLoginScreen, { onSuccess: noop, onNavigate: noop }, /Demo passcode/],
    [
      AdminNoticeDriveTab,
      {
        pinnedNotice: { message: 'Hello all', updatedAt: '' },
        storageStats: computeDriveStorageStats(1),
        submissions: [],
        announcements: [],
        volunteers: [],
        groups: [],
        proposals: [],
        onPublishNotice: noop,
        onToggleLowStorageDemo: noop,
        onOpenLightbox: noop,
        onNavigateTab: noop,
      },
      /Simulate/,
    ],
  ];
  for (const [view, props, marker] of views) {
    setApiEnvForTesting({});
    assert.match(renderToStaticMarkup(createElement(view, props)), marker);
    setApiEnvForTesting({ VITE_APPS_SCRIPT_URL: 'https://example.invalid/exec' });
    const live = renderToStaticMarkup(createElement(view, props));
    assert.doesNotMatch(live, marker);
    assert.doesNotMatch(live, /Demo|2026/);
  }
  setApiEnvForTesting(null);
});
