import { IconShape } from '../../model/icon-shape.model';

const MATERIAL = '0 0 24 24';

/** The icons that only the back office uses, from Material Icons (Apache 2.0). The other pages do not download them. */
export const ADMIN_ICONS = {
  add: {
    viewBox: MATERIAL,
    path: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  },
  delete: {
    viewBox: MATERIAL,
    path: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  },
  edit: {
    viewBox: MATERIAL,
    path: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  },
} satisfies Record<string, IconShape>;
