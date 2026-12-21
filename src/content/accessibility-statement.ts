// Accessibility statement shown in the Accessibility options menu of every DiCRA application.
// Wording follows the Help page of nabard.org, adapted to this portal. Review the date and the
// known limitations whenever the portal changes.
export const ACCESSIBILITY_STATEMENT = {
  title: 'Accessibility statement for the DiCRA portal',
  contactEmail: 'dicra.support@nabard.org',
  sections: [
    {
      heading: 'Our commitment',
      paragraphs: [
        'We are committed to making the DiCRA portal (dicra.nabard.org) accessible to all users, irrespective of device, technology or ability. The portal has been built to give its visitors the maximum accessibility and usability, and we keep working to improve it.',
        'The portal follows the Guidelines for Indian Government Websites (GIGW 3.0) and the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA, the standard referenced by IS 17802.',
      ],
    },
    {
      heading: 'What the portal provides',
      list: [
        'Every page can be operated with a keyboard. A Skip to main content link is the first item on each page, and the keyboard focus is always visible.',
        'Controls, links and form fields have names that screen readers announce, images have text alternatives, and pages declare their language and carry descriptive titles.',
        'This Accessibility options menu offers a High contrast colour scheme and three text sizes. Both choices are remembered across the portal.',
        'Downloads state their file type and, where known, their size before the file is written.',
        'Navigation is consistent across the portal, and colour schemes keep the same layout.',
      ],
    },
    {
      heading: 'Screen reader access',
      paragraphs: [
        'The portal can be used with assistive technologies such as screen readers. It has been checked with automated tools and keyboard testing; testing with screen readers is in progress.',
      ],
      list: [
        'NVDA (Non Visual Desktop Access), free, nvaccess.org',
        'JAWS, commercial, freedomscientific.com',
        'Narrator, built into Windows',
        'VoiceOver, built into macOS and iOS',
      ],
    },
    {
      heading: 'Information in different file formats',
      paragraphs: [
        'Data exports are provided as Excel (.xlsx) and CSV files, which open in Microsoft Excel, LibreOffice and most spreadsheet applications. District profiles can be exported as PDF, which opens in Adobe Acrobat Reader or any PDF viewer. Map layers are served as Cloud Optimised GeoTIFF and PMTiles through the data catalogue.',
      ],
    },
    {
      heading: 'Known limitations',
      list: [
        'Map layers convey values by colour with a legend. The value of a district or point is available by clicking on it and in the analytics panels, and a data table alternative is planned.',
        'The Weather portal preview and the PDF export of district profiles have not yet been covered by this work.',
        'Some third party components, such as the data catalogue browser, follow their own accessibility updates.',
      ],
    },
    {
      heading: 'Feedback and grievances',
      paragraphs: [
        'If you face any difficulty in using the portal, or wish to report an accessibility problem, write to dicra.support@nabard.org with the address of the page and a description of the problem. We aim to respond within ten working days.',
      ],
    },
  ],
};
