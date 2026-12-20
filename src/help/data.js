// Delhi complaint directory. Only add a contact that you have read on the page given as its source,
// and update CHECKED_ON when you re-read them.
export const CHECKED_ON = '5 December 2026';

const MCD_SOURCE = { name: 'MCD feedback page', url: 'https://mcdonline.nic.in/portal/feedback' };
const NDMC_SOURCE = { name: 'NDMC complaints page', url: 'https://ndmc.gov.in/complaints.aspx' };
const PWD_SOURCE = { name: 'PWD Sewa', url: 'https://www.pwddelhi.gov.in/sewa' };
const DJB_SOURCE = { name: 'Delhi Jal Board contact page', url: 'https://delhijalboard.delhi.gov.in/jalboard/contact-us' };
const DJB_TIMES = 'https://delhijalboard.delhi.gov.in/jalboard/important-phone-numbers-complaints-redressal';

// `label` is translated; {number} is filled in when it is shown
const tel = (number) => ({ label: 'Call {number}', number, href: `tel:${number.replace(/[^0-9]/g, '')}` });
const whatsapp = (number) => ({ label: 'WhatsApp {number}', number, href: `https://wa.me/91${number}` });
const email = (address) => ({ label: address, href: `mailto:${address}` });

const MCD = [tel('155305'), { label: 'MCD311 app (search your app store)', href: null }];
const NDMC = [tel('1533'), { label: 'NDMC 311 app', href: null }, email('care@ndmc.gov.in')];
const PWD = [tel('1908'), whatsapp('8130188222'), email('complaint@pwddelhi.gov.in')];
const DJB = [tel('1916'), tel('1800117118'), whatsapp('8383068300')];

const djbTime = (text, hours) => ({ text: `${text} (the board calls this tentative)`, hours, url: DJB_TIMES });

// The limit differs by type of fault and we have not read the regulator's order, so no due date is worked out
const POWER_TIME = { text: 'The electricity regulator sets limits by type of fault. We have not checked them yet.', hours: null };
const POWER_READ_ON = '20 December 2026';

export const PROBLEMS = [
  {
    id: 'roads',
    name: 'Damaged road or pothole',
    question: 'Which kind of road?',
    options: [
      { id: 'road-main', label: 'A wide main road (about 60 feet or more)', body: 'Public Works Department (PWD)', channels: PWD, source: PWD_SOURCE, time: null,
        note: 'The 60-foot split between PWD and MCD comes from news reports, not an official order. If PWD says the road is not theirs, complain to MCD.' },
      { id: 'road-colony', label: 'A narrow or colony road', body: 'Municipal Corporation of Delhi (MCD)', channels: MCD, source: MCD_SOURCE, time: null,
        note: 'The 60-foot split between PWD and MCD comes from news reports, not an official order.' },
      { id: 'road-ndmc', label: 'Anywhere in the New Delhi (NDMC) area', body: 'New Delhi Municipal Council (NDMC)', channels: NDMC, source: NDMC_SOURCE, time: null,
        note: 'NDMC publishes 1 day to remove an obstruction on a road, but no limit for potholes (ndmc.gov.in/SLA.aspx).' },
    ],
  },
  {
    id: 'garbage',
    name: 'Garbage not collected',
    question: 'Which area?',
    options: [
      { id: 'garbage-mcd', label: 'Most of Delhi (MCD area)', body: 'Municipal Corporation of Delhi (MCD)', channels: MCD, source: MCD_SOURCE, time: null,
        post: 'Ward Sanitary Inspector (from a 2024 news report; not confirmed on an official page)' },
      { id: 'garbage-ndmc', label: 'New Delhi (NDMC) area', body: 'New Delhi Municipal Council (NDMC)', channels: NDMC, source: NDMC_SOURCE, time: null },
    ],
  },
  {
    id: 'water',
    name: 'Water supply',
    question: 'What is wrong?',
    options: [
      { id: 'water-none', label: 'No water, low supply, dirty water or a leaking pipe', body: 'Delhi Jal Board', channels: DJB, source: DJB_SOURCE, time: djbTime('24 hours', 24),
        note: 'In the New Delhi (NDMC) area, call NDMC on 1533 instead.' },
      { id: 'water-tanker', label: 'Water tanker did not come', body: 'Delhi Jal Board', channels: DJB, source: DJB_SOURCE, time: djbTime('48 hours', 48),
        note: 'In the New Delhi (NDMC) area, call NDMC on 1533 instead.' },
    ],
  },
  {
    id: 'drains',
    name: 'Drain, sewer or waterlogging',
    question: 'What do you see?',
    options: [
      { id: 'sewer', label: 'Sewer blocked or overflowing', body: 'Delhi Jal Board', channels: DJB, source: DJB_SOURCE, time: djbTime('24 hours', 24) },
      { id: 'manhole', label: 'Sewer manhole cover missing', body: 'Delhi Jal Board', channels: DJB, source: DJB_SOURCE, time: djbTime('12 hours', 12) },
      { id: 'drain-main', label: 'Waterlogging or drain on a wide main road', body: 'Public Works Department (PWD)', channels: PWD, source: PWD_SOURCE, time: null,
        note: 'Drain ownership is split between agencies. Ask them to forward it if it is not theirs.' },
      { id: 'drain-colony', label: 'Drain in a colony or narrow street', body: 'Municipal Corporation of Delhi (MCD)', channels: MCD, source: MCD_SOURCE, time: null,
        note: 'Drain ownership is split between agencies. Ask them to forward it if it is not theirs.' },
    ],
  },
  {
    id: 'streetlights',
    name: 'Streetlight not working',
    question: 'Where is the light?',
    options: [
      { id: 'light-brpl', label: 'MCD street where BSES Rajdhani supplies power', body: 'eSmart, for MCD streetlights', channels: [tel('1800-203-8500'), whatsapp('9650557785')],
        source: { name: 'BSES Rajdhani streetlight page', url: 'https://www.bsesdelhi.com/web/brpl/street-light-complaint' },
        time: { text: '72 hours (as the company quotes the electricity regulator)', hours: 72 } },
      { id: 'light-bypl', label: 'Area where BSES Yamuna supplies power', body: 'BSES Yamuna Power', channels: [tel('19122'), tel('011-41999808')],
        source: { name: 'BSES Yamuna streetlight page', url: 'https://www.bsesdelhi.com/web/bypl/street-light-complaint' }, time: null },
      { id: 'light-main', label: 'On a wide main road looked after by PWD', body: 'Public Works Department (PWD)', channels: PWD, source: PWD_SOURCE, time: null },
      { id: 'light-ndmc', label: 'New Delhi (NDMC) area', body: 'New Delhi Municipal Council (NDMC)', channels: NDMC, source: NDMC_SOURCE, time: null },
    ],
  },
  {
    id: 'electricity',
    name: 'Power cut or electricity supply',
    question: 'Which company is named on your electricity bill?',
    options: [
      { id: 'power-brpl', label: 'BSES Rajdhani (BRPL)', body: 'BSES Rajdhani Power (BRPL)', channels: [tel('19123'), whatsapp('8800919123')],
        source: { name: 'BSES Rajdhani no-supply page', url: 'https://www.bsesdelhi.com/web/brpl/no-supply-complaint' }, time: POWER_TIME, readOn: POWER_READ_ON },
      { id: 'power-bypl', label: 'BSES Yamuna (BYPL)', body: 'BSES Yamuna Power (BYPL)', channels: [tel('19122')],
        source: { name: 'BSES Yamuna no-supply page', url: 'https://www.bsesdelhi.com/web/bypl/no-supply-complaint' }, time: POWER_TIME, readOn: POWER_READ_ON },
      { id: 'power-tpddl', label: 'Tata Power-DDL', body: 'Tata Power Delhi Distribution (Tata Power-DDL)', channels: [tel('19124'), tel('1800-208-9124')],
        source: { name: 'Tata Power-DDL customer care page', url: 'https://www.tatapower-ddl.com/contact-us/touchpoints/locate-us' }, time: POWER_TIME, readOn: POWER_READ_ON },
      { id: 'power-ndmc', label: 'New Delhi (NDMC) area', body: 'New Delhi Municipal Council (NDMC)', channels: NDMC, source: NDMC_SOURCE, time: POWER_TIME, readOn: POWER_READ_ON },
    ],
  },
];

/** Electricity has its own complaint forum and ombudsman, so the next steps differ. Saved complaints keep the name. */
export const isPower = (problemName) => problemName === 'Power cut or electricity supply';

// Outside Delhi we know the kind of body that is usually responsible, not which office
export const USUALLY = {
  roads: 'Your municipality or gram panchayat; the state PWD for main roads',
  garbage: 'Your municipality or gram panchayat',
  water: 'Your water supply board, municipality or gram panchayat',
  drains: 'Your municipality or gram panchayat',
  streetlights: 'Your municipality or gram panchayat',
  electricity: 'The electricity company or department named on your bill',
};
