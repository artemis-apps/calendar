import type { RouteObject } from 'react-router';
import { CALENDAR_WEB_PATHS } from './app.paths';
import { CalendarLayout } from './features/layout/calendar-layout';
import { CalendarPage } from './pages/calendar.page';
import { ErrorPage } from './pages/error.page';

export const appRoutes: RouteObject[] = [
  {
    Component: CalendarLayout,
    ErrorBoundary: ErrorPage,
    children: [{ path: CALENDAR_WEB_PATHS.home, Component: CalendarPage }],
  },
];
