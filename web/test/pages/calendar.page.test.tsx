import { PlatformProvider, relayed } from '@ismou-workspace/app-react';
import {
  CALENDAR_TYPE_ID,
  EVENT_OPERATIONS,
  EVENT_TYPE_ID,
  type Recurrence,
} from '@ismou-workspace/calendar-contracts';
import { CONTACT_TYPE_ID } from '@ismou-workspace/contacts-contracts';
import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  type DelegablePermission,
  type Entity,
  type EntityList,
  fillPath,
  type ProviderSummary,
} from '@ismou-workspace/contracts';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '../../src/app.router';
import {
  ADA,
  CALENDAR_APP,
  CALENDAR_APP_EVENTS,
  calendar,
  contact,
  event,
  GOOGLE,
  GRACE,
  provider,
} from '../support/calendar-fixtures';

const EVERYTHING: DelegablePermission[] = [
  'account:read',
  'directory:read',
  'calendar.calendar:read',
  'calendar.calendar:write',
  'calendar.calendar:share',
  'calendar.event:read',
  'calendar.event:write',
  'calendar.event:share',
  'contacts.contact:read',
];

const work = calendar('work', 'Work');
const team = calendar('team', 'Team', { ownerId: GRACE.id, permissions: ['read'] }, 'green');
const holidays = calendar('holidays', 'Holidays', { providerId: 'google' }, 'red');
/** A provider of calendars that never stored the account's own. */
const NOTES = provider('notes', 'Notes', { consented: false });

const weekly: Recurrence = {
  frequency: 'weekly',
  interval: 1,
  weekdays: [],
  end: { kind: 'never' },
};
const standup = event('standup', work, { title: 'Standup', recurrence: weekly });
const offsite = event('offsite', holidays, { title: 'Offsite', recurrence: weekly });

function session(permissions: DelegablePermission[]): AppSessionState {
  return {
    status: 'authenticated',
    appId: 'calendar',
    account: ADA,
    permissions,
    preferences: { locale: 'en' },
    administrator: false,
    coreUrl: 'http://core.test/',
  };
}

const list = (providers: ProviderSummary[], entities: Entity[]): EntityList => ({
  providers,
  entities,
});
const entitiesPath = (type: string) => relayed(fillPath(CORE_API_PATHS.entities, { type }));
const providerEntitiesPath = (type: string, providerId: string) =>
  relayed(fillPath(CORE_API_PATHS.providerEntities, { type, providerId }));
const operationPath = (entity: Entity, operation: string) =>
  relayed(
    fillPath(CORE_API_PATHS.entityOperation, {
      type: entity.type,
      providerId: entity.providerId,
      ownerId: entity.ownerId,
      entityId: entity.id,
      operation,
    }),
  );

/** jsdom measures nothing: the design system's observers watch in vain. */
class NoResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function renderApp(permissions = EVERYTHING) {
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
  const fetchMock = stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(session(permissions)),
    [`GET ${relayed(CORE_API_PATHS.launcher)}`]: () => Response.json({ entries: [] }),
    [`GET ${relayed(CORE_API_PATHS.directory)}`]: () => Response.json({ accounts: [GRACE] }),
    [`GET ${entitiesPath(CALENDAR_TYPE_ID)}`]: () =>
      Response.json(
        list(
          [
            CALENDAR_APP,
            provider('google', 'Google', { operations: ['list', 'read', 'create', 'update'] }),
            NOTES,
          ],
          [work, team, holidays],
        ),
      ),
    [`GET ${entitiesPath(EVENT_TYPE_ID)}`]: () =>
      Response.json(list([CALENDAR_APP_EVENTS, GOOGLE], [standup, offsite])),
    [`GET ${entitiesPath(CONTACT_TYPE_ID)}`]: () =>
      Response.json(
        list([provider('contacts', 'Contacts')], [contact('linus', 'Linus', '1969-06-28')]),
      ),
    [`POST ${providerEntitiesPath(CALENDAR_TYPE_ID, 'google')}`]: ({ init }) =>
      Response.json(
        {
          provider: GOOGLE,
          entity: {
            ...calendar('new', 'Trips', { providerId: 'google' }),
            data: JSON.parse(String(init?.body)),
          },
        },
        { status: 201 },
      ),
    [`POST ${operationPath(standup, EVENT_OPERATIONS.deleteOccurrence)}`]: () =>
      new Response(null, { status: 204 }),
  });
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/?date=2026-06-17'] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <PlatformProvider>
        <RouterProvider router={router} />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  return { fetchMock };
}

function requestsTo(fetchMock: ReturnType<typeof stubFetch>, method: string, path: string) {
  return fetchMock.mock.calls.filter(
    ([input, init]) => (init?.method ?? 'GET') === method && String(input).startsWith(path),
  );
}

async function menuOf(name: string) {
  fireEvent.contextMenu(await screen.findByRole('button', { name }));
  const menu = await screen.findByRole('menu', { name: `Actions for ${name}` });
  return within(menu)
    .getAllByRole('menuitem')
    .map((item) => item.textContent);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('CalendarPage', () => {
  it('groups the calendars of every provider, the shared ones marked', async () => {
    renderApp();

    expect(await screen.findByRole('button', { name: 'Work' })).toBeDefined();
    expect(
      await screen.findByRole('button', { name: 'Team', description: 'Shared by Grace' }),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Holidays' })).toBeDefined();
    expect(screen.getByText('Google')).toBeDefined();
    // A provider holding none of the account's calendars, and none shared, stays out.
    expect(screen.queryByText('Notes')).toBeNull();
  });

  it('offers on each calendar only what its provider and the account’s access allow', async () => {
    renderApp();

    expect(await menuOf('Work')).toEqual(['Edit', 'Share', 'Delete']);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    // Google does not delete calendars; Team is only readable.
    expect(await menuOf('Holidays')).toEqual(['Edit', 'Share']);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(await menuOf('Team')).toEqual(['Who has access']);
  });

  it('creates a calendar at the provider chosen', async () => {
    const { fetchMock } = renderApp();

    fireEvent.click(await screen.findByRole('button', { name: 'New calendar in Calendar' }));
    const dialog = await screen.findByRole('dialog');
    const keptIn = within(dialog).getByRole('button', { name: 'Kept in' });
    expect(keptIn.textContent).toBe('Calendar');
    fireEvent.keyDown(keptIn, { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Google' }));
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Trips' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create calendar' }));

    await waitFor(() =>
      expect(
        requestsTo(fetchMock, 'POST', providerEntitiesPath(CALENDAR_TYPE_ID, 'google')),
      ).toHaveLength(1),
    );
    const [[, init] = []] = requestsTo(
      fetchMock,
      'POST',
      providerEntitiesPath(CALENDAR_TYPE_ID, 'google'),
    );
    expect(JSON.parse(String(init?.body))).toEqual({ name: 'Trips', color: 'cyan' });
  });

  it('deletes one occurrence only where the provider implements it', async () => {
    const { fetchMock } = renderApp();

    fireEvent.click((await screen.findAllByRole('button', { name: /Offsite/ }))[0] as HTMLElement);
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: 'Delete this one' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Delete all' })).toBeDefined();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click((await screen.findAllByRole('button', { name: /Standup/ }))[0] as HTMLElement);
    dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete this one' }));

    await waitFor(() =>
      expect(
        requestsTo(fetchMock, 'POST', operationPath(standup, EVENT_OPERATIONS.deleteOccurrence)),
      ).toHaveLength(1),
    );
  });

  it('shows the contacts’ birthdays, and no birthday calendar without contacts to read', async () => {
    renderApp();
    expect(await screen.findByRole('button', { name: /Linus’s birthday/ })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Birthdays' })).toBeDefined();
    cleanup();
    vi.unstubAllGlobals();

    renderApp(EVERYTHING.filter((permission) => permission !== 'contacts.contact:read'));
    expect((await screen.findAllByRole('button', { name: /Standup/ })).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Birthdays' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Linus’s birthday/ })).toBeNull();
  });
});
