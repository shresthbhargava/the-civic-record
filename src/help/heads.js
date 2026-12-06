// Who heads the responsible department. A name is shown only when an official page names that person
// and the same person is not contradicted by a newer report. Otherwise `name` stays null and the
// note says why. Re-read the source before changing anything, and update `readOn`.
const READ = '6 December 2026';

const PWD_DELHI = {
  department: 'Public Works Department, Delhi',
  post: 'Additional Chief Secretary, PWD (the site calls the Principal Secretary the administrative head)',
  name: 'Shri Navin Kumar Choudhary',
  source: { name: 'PWD Delhi website', url: 'https://pwddelhi.gov.in/rti' },
  readOn: READ,
};

const DJB = {
  department: 'Delhi Jal Board',
  post: 'Chief Executive Officer',
  name: null,
  note: 'The Board’s own contact page lists Kaushal Raj Sharma, but a June 2026 news report says Dr Sajjan Singh Yadav was appointed CEO. We show no name until the official page agrees.',
  source: { name: 'Delhi Jal Board contact list', url: 'https://delhijalboard.delhi.gov.in/hi/node/1774' },
  readOn: READ,
};

const MCD = {
  department: 'Municipal Corporation of Delhi',
  post: 'Commissioner',
  name: null,
  note: 'The Union Home Ministry appoints the Commissioner. News reports name a recent appointee, but we found no official MCD page that confirms it.',
  source: { name: 'MCD website', url: 'https://mcdonline.nic.in/' },
  readOn: READ,
};

export const HEADS = {
  Delhi: {
    'road-main': PWD_DELHI,
    'drain-main': PWD_DELHI,
    'light-main': PWD_DELHI,
    'road-colony': MCD,
    'drain-colony': MCD,
    'garbage-mcd': MCD,
    'water-none': DJB,
    'water-tanker': DJB,
    sewer: DJB,
    manhole: DJB,
  },
  Maharashtra: {
    roads: {
      department: 'Public Works Department, Maharashtra',
      post: 'Additional Chief Secretary, Public Works Department',
      name: null,
      note: 'The department’s April 2025 officer list names only officers below this level, and the previous holder was reported moved to another department. We could not confirm the current holder.',
      source: { name: 'Maharashtra PWD officer list (PDF)', url: 'https://cdnbbsr.s3waas.gov.in/s3ea80421fc06a2ed5c7adc1018e0026df/uploads/2025/04/202504081502964977.pdf' },
      readOn: READ,
    },
  },
  'Uttar Pradesh': {
    roads: {
      department: 'Public Works Department, Uttar Pradesh',
      post: 'Principal Secretary, Public Works Department. The Engineer-in-Chief (Development) is the head of department.',
      name: null,
      note: 'We found the posts on official lists but no official page naming the current holders.',
      source: { name: 'CAG list of UP auditee units', url: 'https://cag.gov.in/ag2/uttar-pradesh/en/page-ag2-uttar-pradesh-section-function-auditee-units-amg-iv' },
      readOn: READ,
    },
  },
};

/** The head for a Delhi option, or for a problem in another state. */
export const headFor = (state, optionId, problemId) => HEADS[state]?.[optionId] ?? HEADS[state]?.[problemId] ?? null;
