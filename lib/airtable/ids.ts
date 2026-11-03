// Field and table IDs from docs/data-model.md (checked Oct 30, 2026).
// Use IDs in API calls, not display names.

export const TABLES = {
  session: "tblHuAl8KOoSn2riB",
  work: "tbl4n4JDieWgeBefL",
  steps: "tblTfzH1D0gFlIIMj",
  templates: "tblVHwcBWYY6dq6T4",
  users: "tblp7vKNDescjPhRt",
  roles: "tblR4C8AvPAIO0CHk",
  site: "tblDwIILZBnIfCeOI",
  region: "tblWFwS06v5MU7soB",
} as const;

export const FIELDS = {
  session: {
    name: "fld7G1Q8ADZchcswF",
    startDate: "fldC9GdZKNI8hM4Wk",
    durationDays: "fld675KFODY3emHPc",
    endDate: "fldOmOOyPh4BI5wup",
    site: "fld2VYwvInb8CZ5IL",
    status: "fldbgzNr0iISIxc3P",
    template: "fldbsR0dopdseK77l",
    driveFolder: "fldOrosuDWfgRgah6",
    work: "fld09HQz1ax0eIVg7",
  },
  work: {
    unique: "fldMdq4Tqhd8mC0uJ",
    steps: "fldUcSXknZFtR4G78",
    session: "fldfubYtA3Xl5OR3Q",
    startDate: "fld9eR0elC2vuvMQd",
    days: "fldhsiTBRFmelPXjO",
    dueDate: "fldKQ10tVD2NnIyBX",
    dueDateSaved: "fldTxv8123Y5KJJaY",
    completedDate: "fldkrn8hRTAGdJ39r",
    status: "fldsdsinC80r4qK2C",
    assignee: "fldA3tojbvMWDD5zN",
    notes: "fldv1Uqshn7GDg2yn",
    owner: "fld2vokRyAtHBPv65",
    completedBy: "fldHoxthCtxAGEiQi",
    links: "fldmahr3GQ5tdy1i4",
    taskName: "fldIKVD0k1jiAXp8o",
    assignedRoles: "fldzZaidk4Emf5ljP",
    assignedUserType: "fldCoOaDYRkSFJLz4",
  },
  steps: {
    unique: "fldYQ9q41fkYs28LR",
    shortDescription: "fldTJn2vK3znSt5eL",
    longDescription: "fldb9BQK2pjVDXpxY",
    days: "fldm7SX2GU0BWCnR6",
    template: "fldNqTUaWMNzORpkv",
    roles: "fldWasJaxOcvQRtBy",
    dependancies: "fldSObcIfTgNubHkV",
    id: "fldGIvUvKWcTV1wSt",
  },
  templates: {
    name: "fldHh4EUnhHvYP3e3",
    status: "fld0APnVkzJY2kTbi",
    steps: "fld7ew8xm6grpPueD",
  },
  users: {
    email: "fldd7msIauIyXTdyC",
    firstName: "fldBwj0gww7F6qchZ",
    lastName: "fldfhg2FCTpIBPb34",
    status: "fldaa2b8OvaXa7XUg",
    rights: "fldScNGNRbY48p8Gk",
    roles: "fldPizlgqXQHp4TB4",
    managedBy: "fld7hbuah39GtT1v5",
  },
  roles: {
    name: "fldNacmc18RWt4NA4",
  },
  site: {
    programName: "fldzbm42Bk42ybQbd",
    programLocation: "fldK1r00OTRxKeSYh",
  },
} as const;
