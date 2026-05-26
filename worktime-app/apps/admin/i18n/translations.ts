export type Lang = 'de' | 'en';

export interface Translations {
  // Common
  loading: string;
  save: string;
  saving: string;
  saved: string;
  cancel: string;
  back: string;
  refresh: string;
  all: string;
  details: string;
  noData: string;
  minutes: string;
  hours: string;

  // Nav / Auth
  logout: string;
  adminPanel: string;

  // Roles
  roleEmployee: string;
  roleShiftManager: string;
  roleManager: string;
  roleSuperAdmin: string;

  // Status
  statusActive: string;
  statusCompleted: string;
  statusCorrected: string;
  statusPendingReview: string;

  // Event types
  eventClockIn: string;
  eventBreakStart: string;
  eventBreakEnd: string;
  eventClockOut: string;

  // Dashboard
  dashboardTitle: string;
  statActiveEmployees: string;
  statCompletedShiftsToday: string;
  statTotalWorkTimeToday: string;
  noLocationAssigned: string;

  // Employees
  employeesTitle: string;
  searchPlaceholder: string;
  addEmployee: string;
  editEmployee: string;
  fieldFullName: string;
  fieldEmail: string;
  fieldPhone: string;
  fieldRole: string;
  fieldAlias: string;
  fieldAdminUsername: string;
  fieldPassword: string;
  passwordHint: string;
  deactivate: string;
  deleteEmployee: string;
  noEmployeesFound: string;
  confirmDeleteTitle: string;
  confirmDeleteBody: string;
  confirmDeleteBtn: string;
  colStatus: string;
  colActions: string;

  // Time Records
  timeRecordsTitle: string;
  colEmployee: string;
  colDate: string;
  colWorkTime: string;
  colBreakTime: string;
  filterFrom: string;
  filterTo: string;
  ongoing: string;
  noSessions: string;
  entriesTotal: string;
  pagePrev: string;
  pageNext: string;
  pageLabel: string;

  // Session Detail
  sessionNotFound: string;
  manualBadge: string;
  workTimeLabel: string;
  breakTimeLabel: string;
  editHint: string;

  // Ticketing
  ticketingTitle: string;
  newTicket: string;
  noTickets: string;
  reviewBtn: string;
  reviewNotePlaceholder: string;
  approveBtn: string;
  rejectBtn: string;
  ticketStatusPending: string;
  ticketStatusApproved: string;
  ticketStatusRejected: string;
  ticketStatusCancelled: string;

  // New Ticket
  newTicketTitle: string;
  fieldDescription: string;
  descriptionPlaceholder: string;
  createTicketBtn: string;
  savingTicket: string;
  ticketError: string;
  ticketSelectEmployee: string;
  ticketFieldAction: string;
  ticketActionCreate: string;
  ticketActionUpdate: string;
  ticketActionDelete: string;
  ticketNext: string;
  ticketFieldDate: string;
  ticketFieldStart: string;
  ticketFieldEnd: string;
  ticketCalcWork: string;
  ticketCalcBreak: string;
  ticketUpdateWhat: string;
  ticketUpdateStart: string;
  ticketUpdateEnd: string;
  ticketUpdateBoth: string;
  ticketCurrentTimes: string;
  ticketNoSessions: string;
  ticketDeleteWarning: string;
  ticketLoadingSessions: string;

  // Reports
  reportsTitle: string;
  exportExcel: string;
  exporting: string;
  presetToday: string;
  presetWeek: string;
  presetMonth: string;
  presetCustom: string;
  loadBtn: string;
  cardEmployees: string;
  cardSessions: string;
  cardWorkHours: string;
  cardAvgHours: string;
  tabEmployee: string;
  tabDay: string;
  tabWeek: string;
  tabMonth: string;
  colAvgPerDay: string;
  colWorkDays: string;
  colBreak: string;
  colEmployeeCount: string;
  noReportData: string;
  noReportDataPeriod: string;

  // Settings
  settingsTitle: string;
  settingKioskActive: string;
  settingKioskActiveDesc: string;
  settingMaxBreak: string;
  settingMaxBreakDesc: string;
  settingLanguage: string;
  settingLanguageDesc: string;

  // Login
  loginSubtitle: string;
  fieldUsername: string;
  loginBtn: string;
  loggingIn: string;
  loginError: string;
}

export const de: Translations = {
  loading: 'Laden...',
  save: 'Speichern',
  saving: 'Speichern...',
  saved: '✓ Gespeichert',
  cancel: 'Abbrechen',
  back: '← Zurück',
  refresh: '↻ Aktualisieren',
  all: 'Alle',
  details: 'Details →',
  noData: 'Keine Daten',
  minutes: 'Min',
  hours: 'Std.',

  logout: 'Abmelden',
  adminPanel: 'Verwaltungspanel',

  roleEmployee: 'Mitarbeiter',
  roleShiftManager: 'Schichtleiter',
  roleManager: 'Manager',
  roleSuperAdmin: 'Super Admin',

  statusActive: 'Aktiv',
  statusCompleted: 'Abgeschlossen',
  statusCorrected: 'Korrigiert',
  statusPendingReview: 'In Prüfung',

  eventClockIn: 'Eingestempelt',
  eventBreakStart: 'Pause begonnen',
  eventBreakEnd: 'Pause beendet',
  eventClockOut: 'Ausgestempelt',

  dashboardTitle: 'Dashboard',
  statActiveEmployees: 'Aktive Mitarbeiter',
  statCompletedShiftsToday: 'Abgeschlossene Schichten heute',
  statTotalWorkTimeToday: 'Gesamtarbeitszeit heute',
  noLocationAssigned: 'Kein Standort zugewiesen.',

  employeesTitle: 'Mitarbeiter',
  searchPlaceholder: 'Name, Alias oder Benutzername...',
  addEmployee: 'Mitarbeiter hinzufügen',
  editEmployee: 'Mitarbeiter bearbeiten',
  fieldFullName: 'Vollständiger Name',
  fieldEmail: 'E-Mail',
  fieldPhone: 'Telefon',
  fieldRole: 'Rolle',
  fieldAlias: 'Alias (Kiosk-PIN)',
  fieldAdminUsername: 'Benutzername (Admin)',
  fieldPassword: 'Passwort',
  passwordHint: 'Leer lassen, um Passwort nicht zu ändern',
  deactivate: 'Deaktivieren',
  deleteEmployee: 'Löschen',
  noEmployeesFound: 'Keine Mitarbeiter gefunden',
  confirmDeleteTitle: 'Mitarbeiter endgültig löschen?',
  confirmDeleteBody: 'Dieser Vorgang kann nicht rückgängig gemacht werden. Alle Daten werden dauerhaft gelöscht.',
  confirmDeleteBtn: 'Ja, endgültig löschen',
  colStatus: 'Status',
  colActions: 'Aktionen',

  timeRecordsTitle: 'Zeiterfassung',
  colEmployee: 'Mitarbeiter',
  colDate: 'Datum',
  colWorkTime: 'Arbeitszeit',
  colBreakTime: 'Pausenzeit',
  filterFrom: 'Von',
  filterTo: 'Bis',
  ongoing: 'laufend',
  noSessions: 'Keine Einträge für den gewählten Zeitraum',
  entriesTotal: 'Einträge gesamt',
  pagePrev: '← Zurück',
  pageNext: 'Weiter →',
  pageLabel: 'Seite',

  sessionNotFound: 'Sitzung nicht gefunden',
  manualBadge: 'Manuell',
  workTimeLabel: 'Arbeitszeit',
  breakTimeLabel: 'Pausenzeit',
  editHint: 'Auf das Stift-Symbol klicken, um eine Zeit manuell zu korrigieren.',

  ticketingTitle: 'Korrektur-Tickets',
  newTicket: 'Neues Ticket',
  noTickets: 'Keine Tickets',
  reviewBtn: 'Prüfen',
  reviewNotePlaceholder: 'Anmerkung (optional)',
  approveBtn: 'Genehmigen',
  rejectBtn: 'Ablehnen',
  ticketStatusPending: 'Ausstehend',
  ticketStatusApproved: 'Genehmigt',
  ticketStatusRejected: 'Abgelehnt',
  ticketStatusCancelled: 'Abgebrochen',

  newTicketTitle: 'Neues Korrektur-Ticket',
  fieldDescription: 'Beschreibung',
  descriptionPlaceholder: 'Grund für die Korrektur...',
  createTicketBtn: 'Ticket erstellen',
  savingTicket: 'Wird gespeichert...',
  ticketError: 'Fehler beim Erstellen des Tickets',
  ticketSelectEmployee: 'Mitarbeiter auswählen',
  ticketFieldAction: 'Art der Korrektur',
  ticketActionCreate: 'Zeit erfassen (fehlend)',
  ticketActionUpdate: 'Zeit korrigieren',
  ticketActionDelete: 'Zeit löschen',
  ticketNext: 'Weiter →',
  ticketFieldDate: 'Datum',
  ticketFieldStart: 'Arbeitsbeginn',
  ticketFieldEnd: 'Arbeitsende',
  ticketCalcWork: 'Arbeitszeit',
  ticketCalcBreak: 'Pausenzeit',
  ticketUpdateWhat: 'Was korrigieren?',
  ticketUpdateStart: 'Startzeit',
  ticketUpdateEnd: 'Endzeit',
  ticketUpdateBoth: 'Start & Ende',
  ticketCurrentTimes: 'Aktuelle Zeiten',
  ticketNoSessions: 'Keine Arbeitssitzung für dieses Datum gefunden.',
  ticketDeleteWarning: 'Diese Arbeitssitzung wird nach Genehmigung unwiderruflich gelöscht.',
  ticketLoadingSessions: 'Lade Sitzungen...',

  reportsTitle: 'Berichte & Auswertungen',
  exportExcel: 'Excel',
  exporting: 'Exportieren…',
  presetToday: 'Heute',
  presetWeek: 'Diese Woche',
  presetMonth: 'Diesen Monat',
  presetCustom: 'Benutzerdefiniert',
  loadBtn: 'Laden',
  cardEmployees: 'Mitarbeiter',
  cardSessions: 'Schichten',
  cardWorkHours: 'Arbeitsstunden',
  cardAvgHours: 'Ø h/Tag',
  tabEmployee: 'Pro Mitarbeiter',
  tabDay: 'Nach Tag',
  tabWeek: 'Nach Woche',
  tabMonth: 'Nach Monat',
  colAvgPerDay: 'Ø/Tag',
  colWorkDays: 'Arbeitstage',
  colBreak: 'Pause',
  colEmployeeCount: 'Mitarbeiter',
  noReportData: 'Keine Daten. Bitte Zeitraum wählen und laden.',
  noReportDataPeriod: 'Keine Daten für diesen Zeitraum.',

  settingsTitle: 'Systemeinstellungen',
  settingKioskActive: 'Kiosk aktiv',
  settingKioskActiveDesc: 'Stempeln am Kiosk erlaubt / gesperrt',
  settingMaxBreak: 'Max. Pausenminuten',
  settingMaxBreakDesc: 'Maximale Pausendauer pro Schicht',
  settingLanguage: 'Sprache',
  settingLanguageDesc: 'Anzeigesprache des Admin-Panels',

  loginSubtitle: 'Verwaltungspanel',
  fieldUsername: 'Benutzername',
  loginBtn: 'Anmelden',
  loggingIn: 'Anmelden...',
  loginError: 'Ungültige Anmeldedaten',
};

export const en: Translations = {
  loading: 'Loading...',
  save: 'Save',
  saving: 'Saving...',
  saved: '✓ Saved',
  cancel: 'Cancel',
  back: '← Back',
  refresh: '↻ Refresh',
  all: 'All',
  details: 'Details →',
  noData: 'No data',
  minutes: 'min',
  hours: 'hrs',

  logout: 'Logout',
  adminPanel: 'Administration Panel',

  roleEmployee: 'Employee',
  roleShiftManager: 'Shift Manager',
  roleManager: 'Manager',
  roleSuperAdmin: 'Super Admin',

  statusActive: 'Active',
  statusCompleted: 'Completed',
  statusCorrected: 'Corrected',
  statusPendingReview: 'Pending Review',

  eventClockIn: 'Clocked In',
  eventBreakStart: 'Break Started',
  eventBreakEnd: 'Break Ended',
  eventClockOut: 'Clocked Out',

  dashboardTitle: 'Dashboard',
  statActiveEmployees: 'Active Employees',
  statCompletedShiftsToday: 'Completed Shifts Today',
  statTotalWorkTimeToday: 'Total Work Time Today',
  noLocationAssigned: 'No location assigned.',

  employeesTitle: 'Employees',
  searchPlaceholder: 'Name, alias or username...',
  addEmployee: 'Add Employee',
  editEmployee: 'Edit Employee',
  fieldFullName: 'Full Name',
  fieldEmail: 'Email',
  fieldPhone: 'Phone',
  fieldRole: 'Role',
  fieldAlias: 'Alias (Kiosk PIN)',
  fieldAdminUsername: 'Username (Admin)',
  fieldPassword: 'Password',
  passwordHint: 'Leave empty to keep current password',
  deactivate: 'Deactivate',
  deleteEmployee: 'Delete',
  noEmployeesFound: 'No employees found',
  confirmDeleteTitle: 'Permanently delete employee?',
  confirmDeleteBody: 'This action cannot be undone. All data will be permanently deleted.',
  confirmDeleteBtn: 'Yes, delete permanently',
  colStatus: 'Status',
  colActions: 'Actions',

  timeRecordsTitle: 'Time Records',
  colEmployee: 'Employee',
  colDate: 'Date',
  colWorkTime: 'Work Time',
  colBreakTime: 'Break Time',
  filterFrom: 'From',
  filterTo: 'To',
  ongoing: 'ongoing',
  noSessions: 'No entries for the selected period',
  entriesTotal: 'entries total',
  pagePrev: '← Previous',
  pageNext: 'Next →',
  pageLabel: 'Page',

  sessionNotFound: 'Session not found',
  manualBadge: 'Manual',
  workTimeLabel: 'Work Time',
  breakTimeLabel: 'Break Time',
  editHint: 'Click the pencil icon to manually correct a time.',

  ticketingTitle: 'Correction Tickets',
  newTicket: 'New Ticket',
  noTickets: 'No tickets',
  reviewBtn: 'Review',
  reviewNotePlaceholder: 'Note (optional)',
  approveBtn: 'Approve',
  rejectBtn: 'Reject',
  ticketStatusPending: 'Pending',
  ticketStatusApproved: 'Approved',
  ticketStatusRejected: 'Rejected',
  ticketStatusCancelled: 'Cancelled',

  newTicketTitle: 'New Correction Ticket',
  fieldDescription: 'Description',
  descriptionPlaceholder: 'Reason for the correction...',
  createTicketBtn: 'Create Ticket',
  savingTicket: 'Saving...',
  ticketError: 'Error creating ticket',
  ticketSelectEmployee: 'Select employee',
  ticketFieldAction: 'Type of correction',
  ticketActionCreate: 'Add missing time',
  ticketActionUpdate: 'Correct time',
  ticketActionDelete: 'Delete time entry',
  ticketNext: 'Next →',
  ticketFieldDate: 'Date',
  ticketFieldStart: 'Work start',
  ticketFieldEnd: 'Work end',
  ticketCalcWork: 'Work time',
  ticketCalcBreak: 'Break time',
  ticketUpdateWhat: 'What to correct?',
  ticketUpdateStart: 'Start time',
  ticketUpdateEnd: 'End time',
  ticketUpdateBoth: 'Start & End',
  ticketCurrentTimes: 'Current times',
  ticketNoSessions: 'No work session found for this date.',
  ticketDeleteWarning: 'This work session will be permanently deleted upon approval.',
  ticketLoadingSessions: 'Loading sessions...',

  reportsTitle: 'Reports & Analytics',
  exportExcel: 'Excel',
  exporting: 'Exporting…',
  presetToday: 'Today',
  presetWeek: 'This Week',
  presetMonth: 'This Month',
  presetCustom: 'Custom',
  loadBtn: 'Load',
  cardEmployees: 'Employees',
  cardSessions: 'Shifts',
  cardWorkHours: 'Work Hours',
  cardAvgHours: 'Avg h/day',
  tabEmployee: 'Per Employee',
  tabDay: 'By Day',
  tabWeek: 'By Week',
  tabMonth: 'By Month',
  colAvgPerDay: 'Avg/day',
  colWorkDays: 'Work Days',
  colBreak: 'Break',
  colEmployeeCount: 'Employees',
  noReportData: 'No data. Please select a period and load.',
  noReportDataPeriod: 'No data for this period.',

  settingsTitle: 'System Settings',
  settingKioskActive: 'Kiosk Active',
  settingKioskActiveDesc: 'Allow / block clocking at kiosk',
  settingMaxBreak: 'Max. Break Minutes',
  settingMaxBreakDesc: 'Maximum break duration per shift',
  settingLanguage: 'Language',
  settingLanguageDesc: 'Display language of the admin panel',

  loginSubtitle: 'Administration Panel',
  fieldUsername: 'Username',
  loginBtn: 'Login',
  loggingIn: 'Logging in...',
  loginError: 'Invalid username or password',
};

export const translations: Record<Lang, Translations> = { de, en };

export const LANG_LABELS: Record<Lang, string> = {
  de: 'Deutsch',
  en: 'English',
};
