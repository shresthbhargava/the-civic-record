// Who heads the responsible department. A name is shown only when an official page names that person
// and the same person is not contradicted by a newer report. Checked against the live page when added. Otherwise `name` stays null and the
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

const NDMC = {
  department: 'New Delhi Municipal Council (the New Delhi area only)',
  post: 'Chairperson and Member, NDMC',
  name: 'Sh. Manoj Kumar Dwivedi, IAS',
  note: 'The NDMC council page carries no date. A report from August 2026 says the Union Home Ministry appointed him.',
  source: { name: 'NDMC council members page', url: 'https://ndmc.gov.in/council_members.aspx' },
  readOn: READ,
};

export const HEADS = {
  Delhi: {
    'road-ndmc': NDMC,
    'garbage-ndmc': NDMC,
    'light-ndmc': NDMC,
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
"Meghalaya": {
    "roads": {
      "department": "Public Works Department (Roads & Buildings)",
      "post": "Commissioner & Secretary, PWD (Roads & Buildings)",
      "name": "Sanjay Goyal",
      "note": null,
      "source": {
        "name": "meghalaya.gov.in (official list)",
        "url": "https://meghalaya.gov.in/key-contacts/secretaries"
      },
      "readOn": "6 December 2026"
    },
    "garbage": {
      "department": "Urban Affairs Department",
      "post": "Commissioner & Secretary, Urban Affairs",
      "name": "Vijay Kumar D",
      "note": null,
      "source": {
        "name": "meghalaya.gov.in (official list)",
        "url": "https://meghalaya.gov.in/key-contacts/secretaries"
      },
      "readOn": "6 December 2026"
    },
    "water": {
      "department": "Public Health Engineering Department",
      "post": "Commissioner & Secretary, PHE",
      "name": "Pravin Bakshi",
      "note": null,
      "source": {
        "name": "meghalaya.gov.in (official list)",
        "url": "https://meghalaya.gov.in/key-contacts/secretaries"
      },
      "readOn": "6 December 2026"
    },
    "drains": {
      "department": "Urban Affairs Department",
      "post": "Commissioner & Secretary, Urban Affairs",
      "name": "Vijay Kumar D",
      "note": "Drains are usually looked after by the urban or municipal body. Check with the local office first.",
      "source": {
        "name": "meghalaya.gov.in (official list)",
        "url": "https://meghalaya.gov.in/key-contacts/secretaries"
      },
      "readOn": "6 December 2026"
    },
    "streetlights": {
      "department": "Urban Affairs Department (local bodies); MeECL in some areas",
      "post": "Commissioner & Secretary, Urban Affairs",
      "name": "Vijay Kumar D",
      "note": "Who maintains streetlights varies by town. This is the urban body’s department; in some areas the power department does.",
      "source": {
        "name": "meghalaya.gov.in (official list)",
        "url": "https://meghalaya.gov.in/key-contacts/secretaries"
      },
      "readOn": "6 December 2026"
    }
  },
  "Nagaland": {
    "roads": {
      "department": "Public Works Department (Roads & Bridges)",
      "post": "Chief Engineer, PWD (R&B)",
      "name": "Swarai Meru",
      "note": null,
      "source": {
        "name": "nagaland.gov.in (official list)",
        "url": "https://nagaland.gov.in/hods"
      },
      "readOn": "6 December 2026"
    },
    "garbage": {
      "department": "Municipal Affairs Department",
      "post": "Joint Director & HoD, Municipal Affairs",
      "name": "Temjenrenla Kechu",
      "note": null,
      "source": {
        "name": "nagaland.gov.in (official list)",
        "url": "https://nagaland.gov.in/hods"
      },
      "readOn": "6 December 2026"
    },
    "water": {
      "department": "Public Health Engineering Department",
      "post": "Chief Engineer, PHED",
      "name": "L. Leyang Khiamniungan",
      "note": null,
      "source": {
        "name": "nagaland.gov.in (official list)",
        "url": "https://nagaland.gov.in/hods"
      },
      "readOn": "6 December 2026"
    },
    "drains": {
      "department": "Municipal Affairs Department",
      "post": "Joint Director & HoD, Municipal Affairs",
      "name": "Temjenrenla Kechu",
      "note": "Drains are usually looked after by the urban or municipal body. Check with the local office first.",
      "source": {
        "name": "nagaland.gov.in (official list)",
        "url": "https://nagaland.gov.in/hods"
      },
      "readOn": "6 December 2026"
    },
    "streetlights": {
      "department": "Municipal Affairs Department; Department of Power in some areas",
      "post": "Joint Director & HoD, Municipal Affairs",
      "name": "Temjenrenla Kechu",
      "note": "Who maintains streetlights varies by town. This is the urban body’s department; in some areas the power department does.",
      "source": {
        "name": "nagaland.gov.in (official list)",
        "url": "https://nagaland.gov.in/hods"
      },
      "readOn": "6 December 2026"
    }
  },
  "Sikkim": {
    "roads": {
      "department": "Roads & Bridges Department",
      "post": "PCE-cum-Secretary, Roads & Bridges",
      "name": "Sailendra Sharma",
      "note": null,
      "source": {
        "name": "sikkim.gov.in (official list)",
        "url": "https://sikkim.gov.in/mygovernment/whos-who/head-of-departments"
      },
      "readOn": "6 December 2026"
    },
    "garbage": {
      "department": "Urban Development & Housing Department",
      "post": "Commissioner cum Secretary, Urban Development",
      "name": "Jitendra Singh Raje",
      "note": null,
      "source": {
        "name": "sikkim.gov.in (official list)",
        "url": "https://sikkim.gov.in/mygovernment/whos-who/head-of-departments"
      },
      "readOn": "6 December 2026"
    },
    "water": {
      "department": "Water Security & Public Health Engineering Department",
      "post": "PCE-cum-Secretary, PHE",
      "name": "K.C. Sharma",
      "note": null,
      "source": {
        "name": "sikkim.gov.in (official list)",
        "url": "https://sikkim.gov.in/mygovernment/whos-who/head-of-departments"
      },
      "readOn": "6 December 2026"
    },
    "drains": {
      "department": "Urban Development & Housing Department",
      "post": "Commissioner cum Secretary, Urban Development",
      "name": "Jitendra Singh Raje",
      "note": "Drains are usually looked after by the urban or municipal body. Check with the local office first.",
      "source": {
        "name": "sikkim.gov.in (official list)",
        "url": "https://sikkim.gov.in/mygovernment/whos-who/head-of-departments"
      },
      "readOn": "6 December 2026"
    },
    "streetlights": {
      "department": "Urban Development & Housing Department; Energy & Power Department in some areas",
      "post": "Commissioner cum Secretary, Urban Development",
      "name": "Jitendra Singh Raje",
      "note": "Who maintains streetlights varies by town. This is the urban body’s department; in some areas the power department does.",
      "source": {
        "name": "sikkim.gov.in (official list)",
        "url": "https://sikkim.gov.in/mygovernment/whos-who/head-of-departments"
      },
      "readOn": "6 December 2026"
    }
  },
  Uttarakhand: Object.fromEntries(['garbage', 'drains', 'streetlights'].map((id) => [id, {
    department: 'Urban Development Department, Uttarakhand',
    post: 'Secretary, Urban Development',
    name: 'Mr. Nitesh Kumar Jha',
    note: 'The department page was last updated on 4 May 2026; a November 2026 news report names the same person. Drains and streetlights are usually looked after by the town\u2019s own body, so check with it first.',
    source: { name: 'Uttarakhand Urban Development Department who\u2019s who', url: 'https://udd.uk.gov.in/whos-who' },
    readOn: READ,
  }])),
  'Uttar Pradesh': {
    roads: {
      department: 'Public Works Department, Uttar Pradesh',
      post: 'Principal Secretary, Public Works Department',
      name: 'Shri Ajay Chauhan',
      note: 'The department\u2019s home page names him but carries no date. A November 2026 transfer report still lists him as Principal Secretary, PWD, with an extra charge elsewhere. The Engineer-in-Chief (Development) is the head of department.',
      source: { name: 'UP PWD website', url: 'https://uppwd.gov.in/' },
      readOn: READ,
    },
  },
};

/** The head for a Delhi option, or for a problem in another state. */
export const headFor = (state, optionId, problemId) => HEADS[state]?.[optionId] ?? HEADS[state]?.[problemId] ?? null;
