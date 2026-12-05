import { type EntityListOptions, entityQueryKeys, listEntities } from '@ismou-workspace/app-react';
import type { Entity, EntityList } from '@ismou-workspace/contracts';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { z } from 'zod';

/**
 * The entities whose data follows the type package's schema: a provider's entity off contract
 * is left out (and logged), never the whole list.
 */
export function validEntities<Schema extends z.ZodType>(
  list: EntityList<unknown>,
  schema: Schema,
): EntityList<z.output<Schema>> {
  const entities: Entity<z.output<Schema>>[] = [];
  for (const entity of list.entities) {
    const parsed = schema.safeParse(entity.data);
    if (parsed.success) entities.push({ ...entity, data: parsed.data });
    else
      console.warn(`Left out ${entity.type} ${entity.id} of ${entity.providerId}.`, parsed.error);
  }
  return { providers: list.providers, entities };
}

/**
 * Every entity of a type the account reaches, from every provider, with valid data. Another
 * list (another range of events) loads in place of the previous one: never showing the
 * previous range's entities in the new one.
 */
export function useValidEntities<Schema extends z.ZodType>(
  type: string,
  schema: Schema,
  options: EntityListOptions = {},
  { enabled = true }: { enabled?: boolean } = {},
) {
  const query = useQuery({
    queryKey: entityQueryKeys.list(type, options),
    queryFn: ({ signal }) => listEntities(type, z.unknown(), options, signal),
    enabled,
  });
  const data = useMemo(
    () => (query.data ? validEntities(query.data, schema) : undefined),
    [query.data, schema],
  );
  return { data, error: query.error, isError: query.isError };
}
