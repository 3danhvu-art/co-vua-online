import enUS from './en-US';
import type { LegalTranslation } from './types';

const licences = enUS.sections.licenses;
const ip = enUS.articles['terms-4'];
const dataProtection = enUS.articles['privacy-3'];
const fonts = enUS.articles['licenses-2'];
const libraries = enUS.articles['licenses-3'];

export default {
  ...enUS,
  ui: {
    ...enUS.ui,
    description: 'Read the user agreement, fair play rules, privacy policy and open-source licences that apply to WeirdChess.',
  },
  sections: {
    ...enUS.sections,
    licenses: {
      ...licences,
      label: 'Licences & Copyright',
      shortLabel: 'Licences',
      title: 'Licences & Open-Source Components',
      summary: [
        licences.summary[0],
        licences.summary[1],
        'Other open-source web interface libraries are used under their respective MIT or BSD licences.',
      ],
    },
  },
  articles: {
    ...enUS.articles,
    'terms-4': {
      ...ip,
      body: [ip.body[0].replace('Licenses.', 'Licences.'), ip.body[1]],
    },
    'privacy-3': {
      ...dataProtection,
      body: [dataProtection.body[0], dataProtection.body[1].replace('authorized', 'authorised')],
    },
    'licenses-2': {
      ...fonts,
      body: [fonts.body[0], fonts.body[1].replace('font licenses', 'font licences')],
    },
    'licenses-3': {
      ...libraries,
      body: [libraries.body[0].replace('license terms', 'licence terms')],
    },
  },
} satisfies LegalTranslation;
