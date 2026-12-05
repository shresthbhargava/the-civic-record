// Nodal Public Grievance Officer for each state government, copied from the central government's list.
// Re-read the source before changing anything here, and update both dates.
export const OFFICERS_SOURCE = {
  url: 'https://pgportal.gov.in/Home/NodalPgOfficersState',
  pageUpdated: '30 November 2026',
  readOn: '5 December 2026',
};

// Name (null where the list prints none) and post only. The list's phone numbers and email
// addresses are deliberately not copied: this site shows who is answerable, not how to reach a person.
const row = (name, post) => ({ name, post });

export const STATE_OFFICERS = {
  'Andaman and Nicobar Islands': row('Smti. B Ganga Ratnam', 'Assistant Secretary, A.R. Wing and Public Grievances'),
  'Andhra Pradesh': row('Chinna Rao', 'CGO-CMO, Public Grievance Redressal Cell'),
  'Arunachal Pradesh': row('Shri Mari Angu', 'Joint Secretary'),
  Assam: row('Shri Mita Guha', 'State Nodal Officer'),
  Bihar: row('Miss Vineeta', 'DS, General Administration Department'),
  Chandigarh: row('Ms. Radhika Singh', 'Joint Secretary Home'),
  Chhattisgarh: row('Shri Hemant Kumar Pandey', 'Under Secretary, Public Grievance Redressal Department'),
  'Dadra and Nagar Haveli': row('Ms. Mahima Tomar', 'Deputy Director-cum-Deputy Secretary, Public Grievances'),
  'Daman and Diu': row('Ms. Mahima Tomar', 'Deputy Director-cum-Deputy Secretary, Public Grievances'),
  Delhi: row('Sh. Upender', 'Section Officer, Public Grievances Commission'),
  Goa: row('Diksha N Tari', 'Under Secretary PG'),
  Gujarat: row('Shri Hareet Shukla', 'Principal Secretary, General Administration Department'),
  Haryana: row('Dr. Priyanka Soni IAS', 'Nodal Officer CPGRAMS'),
  'Himachal Pradesh': row('Shainamol A', 'Secretary, Administrative Reforms and Redressal of Public Grievances'),
  'Jammu and Kashmir': row('Azeeta Qureshi', 'Under Secretary'),
  Jharkhand: row('Md. Asif Hassan', 'Joint Secretary'),
  Karnataka: row('Suma.S', 'Under Secretary'),
  Kerala: row('Sajid M', "Under Secretary, Chief Minister's Computer Cell"),
  Ladakh: row('Dorjay Gailson JKAS', 'Nodal Officer for CPGRAMS'),
  Lakshadweep: row('Mukund Vallabh Joshi DANICS', 'Director, Planning, Statistics and Taxation'),
  'Madhya Pradesh': row('Sandeep Asthana', 'Director, CM Helpline'),
  Maharashtra: row('Mr. Ghansham J Jadhav', 'Deputy Secretary, General Administration Department'),
  Manipur: row('K.H. Leiyaphy Rita', 'Joint Secretary AR'),
  Meghalaya: row('Shri Cyril Diengdoh IAS', 'Commissioner and Secretary, Personnel and A.R.'),
  Mizoram: row('Isaac C. Lalrempuia', 'Nodal Officer, Good Governance Cell'),
  Nagaland: row('Shri. Imliakum Sanglir', 'Under Secretary and State Nodal Officer'),
  Odisha: row(null, 'Deputy Secretary to Government, General Administration and Public Grievance Department'),
  Puducherry: row('Arjun Ramakrishnan', 'Deputy Secretary to Government, AR Wing'),
  Punjab: row(null, 'Additional Chief Secretary, Removal of Grievances'),
  Rajasthan: row('Mr Jagdish Lal Meena', 'Deputy Secretary'),
  Sikkim: row('Shri. Santosh Pradhan', 'Joint Secretary, Department of Personnel'),
  'Tamil Nadu': row('T. Jeya Sheela', "Special Officer, Chief Minister's Special Cell"),
  Telangana: row('J. Arun Kumar', 'Additional Secretary to GAD'),
  Tripura: row('Smt. Debjani Deb', 'Joint Secretary, GAAR Department'),
  'Uttar Pradesh': row('Shri Bhaskar Chandra Kandpal', 'Joint Secretary, Chief Minister Secretariat'),
  Uttarakhand: row('Shri Ramji Sharan Sharma', 'Additional Director'),
  'West Bengal': row('Shri Ajay Kumar Pal', 'Special Secretary'),
};

export const officerFor = (state) => STATE_OFFICERS[state] ?? null;
