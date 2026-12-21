export type AppLanguage = 'en' | 'fr' | 'es' | 'it' | 'pt' | 'ja';

export interface LanguageOption {
  code: AppLanguage;
  label: string;
  nativeLabel: string;
  locale: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', locale: 'en-US' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', locale: 'fr-FR' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', locale: 'es-ES' },
  { code: 'it', label: 'Italian', nativeLabel: 'Italiano', locale: 'it-IT' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', locale: 'pt-PT' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', locale: 'ja-JP' },
];

export interface TranslationStrings {
  // Navigation & App Shell
  navOverview: string;
  navLogs: string;
  navPhotos: string;
  navGoals: string;
  navReminders: string;
  navAssistant: string;
  measurementUnits: string;
  visualEffects: string;
  effectsFull: string;
  effectsReduced: string;
  languageLabel: string;
  switchAccount: string;
  switchingAccount: string;
  signOut: string;
  weeklyCheckIn: string;
  contactSupport: string;
  sessionChecking: string;
  loadingWorkspace: string;
  workspaceSyncError: string;
  retry: string;
  skipIntro: string;
  studioTagline: string;
  stayedSignedInHint: string;

  // Offline & PWA Install
  offlineBanner: string;
  installApp: string;
  installIos: string;
  installIosTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  installAndroidTitle: string;
  installAndroidStep1: string;
  installAndroidStep2: string;
  installDesktopTitle: string;
  installDesktopStep1: string;
  installDesktopStep2: string;
  installOpenNewTab: string;
  close: string;
  continueOffline: string;
  offlineModeTitle: string;
  offlineModeSavedLocal: string;
  signInToSync: string;
  offlineReadyToast: string;
  offlineHint: string;
  useDemo: string;
  exitDemo: string;
  demoModeTitle: string;
  demoModeSubtitle: string;

  // Support Modal
  supportTitle: string;
  supportSubtitle: string;
  supportEmailLabel: string;
  supportNoteLabel: string;
  supportNotePlaceholder: string;
  openEmailApp: string;
  copyEmail: string;
  emailCopied: string;

  // Sign-In Screen
  signInTagline: string;
  signInTitle: string;
  signInDescription: string;
  continueWithGoogle: string;
  signingIn: string;
  persistentSessionNote: string;
  redirectSignIn: string;
  openInNewTab: string;
  privacyNote: string;

  // Overview
  activeGoal: string;
  remainingToTarget: string;
  configureGoalsHint: string;
  netWeight: string;
  waistDelta: string;
  logsCount: string;
  editTargets: string;
  goalLabel: string;
  monthlySummary: string;
  monthlyWeightChange: string;
  monthlyAverage: string;
  totalTapeDelta: string;
  avgEnergyLogs: string;
  currentWeight: string;
  noEntriesYet: string;
  waistMeasurement: string;
  logTapeMeasurements: string;
  bodyFatPct: string;
  optionalMetric: string;
  checkInConsistency: string;
  totalEntries: string;
  openBeforeAfterPhotos: string;
  quickWeightLog: string;
  quickWeightSubtitle: string;
  fullWeeklyCheckIn: string;
  dateLabel: string;
  cadenceLabel: string;
  daily: string;
  weekly: string;
  weightLabel: string;
  bodyFatOptional: string;
  energyLevel: string;
  clothesFitLabel: string;
  clothesFitPlaceholder: string;
  entrySaved: string;
  logWeightEntry: string;
  recentWinsTitle: string;
  viewAll: string;
  emptyWinsHint: string;
  targetPrefix: string;

  // Timers & Habit Reminders
  timersAndHabitsTitle: string;
  timersAndHabitsSubtitle: string;
  notificationsStatus: string;
  notificationsGranted: string;
  notificationsDenied: string;
  notificationsDefault: string;
  notificationsUnsupported: string;
  enableNotifications: string;
  testNotification: string;
  workoutRestTimer: string;
  workoutRestSubtitle: string;
  timerLabelInput: string;
  timerLabelPlaceholder: string;
  customMinutes: string;
  startTimer: string;
  pauseTimer: string;
  resumeTimer: string;
  resetTimer: string;
  timerRunning: string;
  timerPaused: string;
  timerReady: string;
  timerCompletedToast: string;
  habitRemindersTitle: string;
  habitRemindersSubtitle: string;
  addReminder: string;
  reminderTitlePlaceholder: string;
  reminderTimeLabel: string;
  reminderCadenceDaily: string;
  reminderCadenceWeekly: string;
  activeLabel: string;
  pausedLabel: string;
  deleteLabel: string;
  triggerNow: string;

  // Maloxie AI UI
  aiSubtitle: string;
  aiAnalyzing: string;
  aiReducedHint: string;
  aiOrbHint: string;
  aiTotalChange: string;
  aiLatestWaist: string;
  aiGoalComplete: string;
  aiQuickInsights: string;
  aiAssistantTitle: string;
  aiResetChat: string;
  aiYou: string;
  aiComputing: string;
  aiReviewing: string;
  aiInputPlaceholder: string;
  aiAskButton: string;
}

const en: TranslationStrings = {
  navOverview: 'Overview',
  navLogs: 'Logs & Measures',
  navPhotos: 'Photos & Compare',
  navGoals: 'Goals & Sizes',
  navReminders: 'Timers & Habits',
  navAssistant: 'Maloxie AI',
  measurementUnits: 'Measurement Units',
  visualEffects: 'Visual Effects',
  effectsFull: 'Full',
  effectsReduced: 'Reduced',
  languageLabel: 'Language',
  switchAccount: 'Switch Account',
  switchingAccount: 'Switching...',
  signOut: 'Sign Out',
  weeklyCheckIn: 'Weekly Check-In',
  contactSupport: 'Report Issue',
  sessionChecking: 'Checking your session...',
  loadingWorkspace: 'Loading your Maloxie cloud workspace...',
  workspaceSyncError: 'Workspace Sync Error',
  retry: 'Retry',
  skipIntro: 'Skip Intro',
  studioTagline: 'Body Progress Studio',
  stayedSignedInHint: 'Always stays signed in until you switch or sign out',

  offlineBanner: 'Offline Mode — Cached data active. Changes sync when online.',
  installApp: 'Install App',
  installIos: 'Install on iOS',
  installIosTitle: 'Install Maloxie on iPhone / iPad',
  installIosStep1: '1. Tap the Share button in Safari.',
  installIosStep2: '2. Scroll down and tap Add to Home Screen.',
  installAndroidTitle: 'Install Maloxie on Android',
  installAndroidStep1: '1. Tap the menu (⋮) button in Chrome, Edge, or Samsung Internet.',
  installAndroidStep2: '2. Tap "Install app" or "Add to Home screen" to install.',
  installDesktopTitle: 'Install Maloxie on Desktop',
  installDesktopStep1: '1. Click the install icon in the right side of your browser address bar.',
  installDesktopStep2: '2. Or open the browser menu and select "Install Maloxie".',
  installOpenNewTab: 'Open in New Tab for 1-Tap Install',
  close: 'Close',
  continueOffline: 'Continue Offline',
  offlineModeTitle: 'Offline Mode',
  offlineModeSavedLocal: 'Saved locally on this device',
  signInToSync: 'Sign in to sync',
  offlineReadyToast: 'Ready for offline use',
  offlineHint: 'Use Maloxie without internet — logs, goals, and photos stay on this device.',
  useDemo: 'Use Demo',
  exitDemo: 'Exit Demo',
  demoModeTitle: 'Demo Mode',
  demoModeSubtitle: 'Sample data · Saved on device',

  supportTitle: 'Contact Maloxie Support',
  supportSubtitle: 'Need help or spotted a bug? Send details directly to our support inbox.',
  supportEmailLabel: 'Support Email',
  supportNoteLabel: 'Issue details (optional)',
  supportNotePlaceholder: 'Describe what happened, your device (iPad, phone, desktop), and steps to reproduce...',
  openEmailApp: 'Email maloxieforge@gmail.com',
  copyEmail: 'Copy Email Address',
  emailCopied: 'Copied to Clipboard',

  signInTagline: 'Personal Body Progress & Recomposition Tracker',
  signInTitle: 'Sign in to access your tracker',
  signInDescription:
    'Sign in with Google to keep your weight logs, body measurements, progress photos, goals, and Maloxie AI insights synced offline and across devices.',
  continueWithGoogle: 'Continue with Google',
  signingIn: 'Signing in...',
  persistentSessionNote: 'You stay signed in automatically across visits and can switch Google accounts anytime.',
  redirectSignIn: 'Sign in with Full-Page Redirect',
  openInNewTab: 'Open in New Tab if Sign-In Loops',
  privacyNote: 'Your logs, photos, and targets are tied privately to your Google account.',

  activeGoal: 'Active Transformation Goal',
  remainingToTarget: 'remaining to target weight',
  configureGoalsHint: 'Configure your target weight and measurements in Goals & Sizes.',
  netWeight: 'Net Weight',
  waistDelta: 'Waist Delta',
  logsCount: 'Logs',
  editTargets: 'Edit Targets',
  goalLabel: 'Goal',
  monthlySummary: 'Monthly Summary',
  monthlyWeightChange: 'Monthly Weight Change',
  monthlyAverage: 'Monthly Average',
  totalTapeDelta: 'Total Tape Delta',
  avgEnergyLogs: 'Avg Energy & Logs',
  currentWeight: 'Current Weight',
  noEntriesYet: 'No entries yet',
  waistMeasurement: 'Waist Measurement',
  logTapeMeasurements: 'Log tape measurements',
  bodyFatPct: 'Body Fat %',
  optionalMetric: 'Optional metric',
  checkInConsistency: 'Check-In Consistency',
  totalEntries: 'Total entries',
  openBeforeAfterPhotos: 'Open Before & After photos',
  quickWeightLog: 'Quick Weight Log',
  quickWeightSubtitle: 'Record a daily or weekly weigh-in with fit notes',
  fullWeeklyCheckIn: 'Full Weekly Check-In',
  dateLabel: 'Date',
  cadenceLabel: 'Cadence',
  daily: 'Daily',
  weekly: 'Weekly',
  weightLabel: 'Weight',
  bodyFatOptional: 'Body Fat % (optional)',
  energyLevel: 'Energy Level',
  clothesFitLabel: 'How clothes fit / Notes',
  clothesFitPlaceholder: 'e.g., Waistband feels looser, slept 8h...',
  entrySaved: 'Entry Saved',
  logWeightEntry: 'Log Weight Entry',
  recentWinsTitle: 'Recent Wins & Motivation',
  viewAll: 'View all',
  emptyWinsHint: 'Record your non-scale victories and motivation notes in Goals & Sizes.',
  targetPrefix: 'Target',

  timersAndHabitsTitle: 'Workout Timers & Habit Reminders',
  timersAndHabitsSubtitle:
    'Run rest or interval timers and schedule daily or weekly browser notifications for weigh-ins, hydration, and check-ins.',
  notificationsStatus: 'Browser Notifications',
  notificationsGranted: 'Enabled',
  notificationsDenied: 'Blocked in browser settings',
  notificationsDefault: 'Permission required',
  notificationsUnsupported: 'Not supported on this browser',
  enableNotifications: 'Enable Notifications',
  testNotification: 'Send Test Alert',
  workoutRestTimer: 'Workout & Rest Timer',
  workoutRestSubtitle: 'Plays a soft chime and pushes a browser alert when the countdown hits zero.',
  timerLabelInput: 'Timer Label',
  timerLabelPlaceholder: 'e.g., Rest Set / Plank Hold',
  customMinutes: 'Custom Minutes',
  startTimer: 'Start Timer',
  pauseTimer: 'Pause',
  resumeTimer: 'Resume',
  resetTimer: 'Reset',
  timerRunning: 'Running',
  timerPaused: 'Paused',
  timerReady: 'Ready',
  timerCompletedToast: 'Timer complete!',
  habitRemindersTitle: 'Habit & Check-In Reminders',
  habitRemindersSubtitle: 'Automatic alerts while Maloxie is open or pinned as a PWA.',
  addReminder: 'Add Reminder',
  reminderTitlePlaceholder: 'e.g., Morning fasted weigh-in',
  reminderTimeLabel: 'Time',
  reminderCadenceDaily: 'Daily',
  reminderCadenceWeekly: 'Weekly (Sun)',
  activeLabel: 'Active',
  pausedLabel: 'Paused',
  deleteLabel: 'Delete',
  triggerNow: 'Test',

  aiSubtitle: 'Built-in progress assistant powered directly by your saved tracker data.',
  aiAnalyzing: 'Analyzing your Maloxie logs...',
  aiReducedHint: 'Reduced effects mode active',
  aiOrbHint: 'Move pointer across or tap the orb',
  aiTotalChange: 'Total Change',
  aiLatestWaist: 'Latest Waist',
  aiGoalComplete: 'Goal Complete',
  aiQuickInsights: 'Quick insights',
  aiAssistantTitle: 'Personal Progress Assistant',
  aiResetChat: 'Reset Chat',
  aiYou: 'You',
  aiComputing: 'Maloxie AI · Computing response',
  aiReviewing: 'Reviewing your latest logs and measurements...',
  aiInputPlaceholder: 'Ask about your weight pace, waist, BMI, clothing fit, photos, or next step...',
  aiAskButton: 'Ask',
};

const fr: TranslationStrings = {
  navOverview: 'Aperçu',
  navLogs: 'Journaux & Mesures',
  navPhotos: 'Photos & Comparer',
  navGoals: 'Objectifs & Tailles',
  navReminders: 'Minuteurs & Habitudes',
  navAssistant: 'Maloxie IA',
  measurementUnits: 'Unités de mesure',
  visualEffects: 'Effets visuels',
  effectsFull: 'Complet',
  effectsReduced: 'Réduit',
  languageLabel: 'Langue',
  switchAccount: 'Changer de compte',
  switchingAccount: 'Changement...',
  signOut: 'Déconnexion',
  weeklyCheckIn: 'Bilan hebdo',
  contactSupport: 'Signaler un problème',
  sessionChecking: 'Vérification de votre session...',
  loadingWorkspace: 'Chargement de votre espace Maloxie...',
  workspaceSyncError: 'Erreur de synchronisation',
  retry: 'Réessayer',
  skipIntro: 'Passer l’intro',
  studioTagline: 'Studio de Progression Corporelle',
  stayedSignedInHint: 'Vous restez connecté jusqu’à ce que vous changiez de compte',

  offlineBanner: 'Mode hors ligne — Données en cache actives. Synchronisation auto au retour.',
  installApp: 'Installer l’app',
  installIos: 'Installer sur iOS',
  installIosTitle: 'Installer Maloxie sur iPhone / iPad',
  installIosStep1: '1. Touchez le bouton Partager dans Safari.',
  installIosStep2: '2. Faites défiler et touchez Sur l’écran d’accueil.',
  installAndroidTitle: 'Installer Maloxie sur Android',
  installAndroidStep1: '1. Touchez le menu (⋮) dans Chrome, Edge ou Samsung Internet.',
  installAndroidStep2: '2. Touchez « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
  installDesktopTitle: 'Installer Maloxie sur ordinateur',
  installDesktopStep1: '1. Cliquez sur l’icône d’installation à droite de la barre d’adresse.',
  installDesktopStep2: '2. Ou ouvrez le menu du navigateur et choisissez « Installer Maloxie ».',
  installOpenNewTab: 'Ouvrir dans un nouvel onglet pour installer',
  close: 'Fermer',
  continueOffline: 'Continuer hors ligne',
  offlineModeTitle: 'Mode hors ligne',
  offlineModeSavedLocal: 'Enregistré sur cet appareil',
  signInToSync: 'Se connecter',
  offlineReadyToast: 'Prêt pour une utilisation hors ligne',
  offlineHint: 'Utilisez Maloxie sans internet — vos données restent enregistrées sur cet appareil.',
  useDemo: 'Essayer la démo',
  exitDemo: 'Quitter la démo',
  demoModeTitle: 'Mode démo',
  demoModeSubtitle: 'Données exemple · Sur l’appareil',

  supportTitle: 'Contacter le support Maloxie',
  supportSubtitle: 'Un souci ou une question ? Écrivez directement à notre équipe.',
  supportEmailLabel: 'E-mail du support',
  supportNoteLabel: 'Détails du problème (optionnel)',
  supportNotePlaceholder: 'Décrivez le problème, votre appareil et les étapes pour le reproduire...',
  openEmailApp: 'Écrire à maloxieforge@gmail.com',
  copyEmail: 'Copier l’adresse e-mail',
  emailCopied: 'Copié dans le presse-papiers',

  signInTagline: 'Suivi Personnel de Progression & Recomposition',
  signInTitle: 'Connectez-vous à votre suivi',
  signInDescription:
    'Connectez-vous avec Google pour sauvegarder vos pesées, mensurations, photos, objectifs et analyses Maloxie IA hors ligne et sur tous vos appareils.',
  continueWithGoogle: 'Continuer avec Google',
  signingIn: 'Connexion...',
  persistentSessionNote: 'Vous restez connecté automatiquement et pouvez changer de compte Google à tout moment.',
  redirectSignIn: 'Connexion par redirection complète',
  openInNewTab: 'Ouvrir dans un nouvel onglet si la connexion boucle',
  privacyNote: 'Vos données et photos restent privées et liées à votre compte Google.',

  activeGoal: 'Objectif de Transformation Actif',
  remainingToTarget: 'restant avant l’objectif de poids',
  configureGoalsHint: 'Configurez votre poids cible et vos mesures dans Objectifs & Tailles.',
  netWeight: 'Poids net',
  waistDelta: 'Évolution taille',
  logsCount: 'Entrées',
  editTargets: 'Modifier objectifs',
  goalLabel: 'Objectif',
  monthlySummary: 'Résumé mensuel',
  monthlyWeightChange: 'Variation du mois',
  monthlyAverage: 'Moyenne du mois',
  totalTapeDelta: 'Variation totale (mètre)',
  avgEnergyLogs: 'Énergie moy. & entrées',
  currentWeight: 'Poids actuel',
  noEntriesYet: 'Aucune entrée',
  waistMeasurement: 'Tour de taille',
  logTapeMeasurements: 'Saisir vos mensurations',
  bodyFatPct: 'Masse grasse %',
  optionalMetric: 'Donnée optionnelle',
  checkInConsistency: 'Régularité des bilans',
  totalEntries: 'Total d’entrées',
  openBeforeAfterPhotos: 'Ouvrir Avant & Après',
  quickWeightLog: 'Pesée rapide',
  quickWeightSubtitle: 'Enregistrez une pesée quotidienne ou hebdomadaire',
  fullWeeklyCheckIn: 'Bilan hebdo complet',
  dateLabel: 'Date',
  cadenceLabel: 'Fréquence',
  daily: 'Quotidien',
  weekly: 'Hebdo',
  weightLabel: 'Poids',
  bodyFatOptional: 'Masse grasse % (optionnel)',
  energyLevel: 'Niveau d’énergie',
  clothesFitLabel: 'Tenue des vêtements / Notes',
  clothesFitPlaceholder: 'ex. Ceinture plus confortable, 8h de sommeil...',
  entrySaved: 'Enregistré',
  logWeightEntry: 'Enregistrer la pesée',
  recentWinsTitle: 'Victoires récentes & Motivation',
  viewAll: 'Tout voir',
  emptyWinsHint: 'Ajoutez vos victoires non liées à la balance dans Objectifs & Tailles.',
  targetPrefix: 'Cible',

  timersAndHabitsTitle: 'Minuteurs & Rappels d’habitudes',
  timersAndHabitsSubtitle:
    'Lancez des minuteurs de repos ou d’exercice et programmez des notifications pour vos pesées et bilans.',
  notificationsStatus: 'Notifications navigateur',
  notificationsGranted: 'Activées',
  notificationsDenied: 'Bloquées dans le navigateur',
  notificationsDefault: 'Autorisation requise',
  notificationsUnsupported: 'Non pris en charge sur ce navigateur',
  enableNotifications: 'Activer les notifications',
  testNotification: 'Tester une alerte',
  workoutRestTimer: 'Minuteur d’entraînement & repos',
  workoutRestSubtitle: 'Émet un son doux et une alerte à la fin du compte à rebours.',
  timerLabelInput: 'Nom du minuteur',
  timerLabelPlaceholder: 'ex. Temps de repos / Gainage',
  customMinutes: 'Minutes personnalisées',
  startTimer: 'Démarrer',
  pauseTimer: 'Pause',
  resumeTimer: 'Reprendre',
  resetTimer: 'Réinitialiser',
  timerRunning: 'En cours',
  timerPaused: 'En pause',
  timerReady: 'Prêt',
  timerCompletedToast: 'Minuteur terminé !',
  habitRemindersTitle: 'Rappels d’habitudes & bilans',
  habitRemindersSubtitle: 'Alertes automatiques lorsque Maloxie est ouvert ou installé.',
  addReminder: 'Ajouter un rappel',
  reminderTitlePlaceholder: 'ex. Pesée du matin à jeun',
  reminderTimeLabel: 'Heure',
  reminderCadenceDaily: 'Quotidien',
  reminderCadenceWeekly: 'Hebdo (Dim)',
  activeLabel: 'Actif',
  pausedLabel: 'Pausé',
  deleteLabel: 'Supprimer',
  triggerNow: 'Tester',

  aiSubtitle: 'Assistant intégré alimenté directement par vos données enregistrées.',
  aiAnalyzing: 'Analyse de vos journaux Maloxie...',
  aiReducedHint: 'Mode effets réduits actif',
  aiOrbHint: 'Déplacez le curseur ou touchez l’orbe',
  aiTotalChange: 'Variation totale',
  aiLatestWaist: 'Dernier tour de taille',
  aiGoalComplete: 'Objectif atteint',
  aiQuickInsights: 'Analyses rapides',
  aiAssistantTitle: 'Assistant Personnel de Progression',
  aiResetChat: 'Réinitialiser',
  aiYou: 'Vous',
  aiComputing: 'Maloxie IA · Calcul en cours',
  aiReviewing: 'Consultation de vos dernières données...',
  aiInputPlaceholder: 'Demandez votre rythme de perte, taille, IMC, vêtements ou prochaine étape...',
  aiAskButton: 'Envoyer',
};

const es: TranslationStrings = {
  navOverview: 'Resumen',
  navLogs: 'Registros y Medidas',
  navPhotos: 'Fotos y Comparar',
  navGoals: 'Metas y Tallas',
  navReminders: 'Temporizadores y Hábitos',
  navAssistant: 'Maloxie IA',
  measurementUnits: 'Unidades de medida',
  visualEffects: 'Efectos visuales',
  effectsFull: 'Completo',
  effectsReduced: 'Reducido',
  languageLabel: 'Idioma',
  switchAccount: 'Cambiar de cuenta',
  switchingAccount: 'Cambiando...',
  signOut: 'Cerrar sesión',
  weeklyCheckIn: 'Control semanal',
  contactSupport: 'Reportar problema',
  sessionChecking: 'Verificando tu sesión...',
  loadingWorkspace: 'Cargando tu espacio Maloxie...',
  workspaceSyncError: 'Error de sincronización',
  retry: 'Reintentar',
  skipIntro: 'Saltar intro',
  studioTagline: 'Estudio de Progreso Corporal',
  stayedSignedInHint: 'Permaneces conectado hasta cambiar de cuenta o cerrar sesión',

  offlineBanner: 'Modo sin conexión — Datos en caché activos. Se sincronizará al volver.',
  installApp: 'Instalar App',
  installIos: 'Instalar en iOS',
  installIosTitle: 'Instalar Maloxie en iPhone / iPad',
  installIosStep1: '1. Toca el botón Compartir en Safari.',
  installIosStep2: '2. Desplázate y toca Añadir a pantalla de inicio.',
  installAndroidTitle: 'Instalar Maloxie en Android',
  installAndroidStep1: '1. Toca el menú (⋮) en Chrome, Edge o Samsung Internet.',
  installAndroidStep2: '2. Toca "Instalar aplicación" o "Añadir a pantalla de inicio".',
  installDesktopTitle: 'Instalar Maloxie en ordenador',
  installDesktopStep1: '1. Haz clic en el icono de instalar a la derecha de la barra de direcciones.',
  installDesktopStep2: '2. O abre el menú del navegador y elige "Instalar Maloxie".',
  installOpenNewTab: 'Abrir en nueva pestaña para instalar',
  close: 'Cerrar',
  continueOffline: 'Continuar sin conexión',
  offlineModeTitle: 'Modo sin conexión',
  offlineModeSavedLocal: 'Guardado en este dispositivo',
  signInToSync: 'Iniciar sesión',
  offlineReadyToast: 'Listo para usar sin conexión',
  offlineHint: 'Usa Maloxie sin internet: tus datos se guardan en este dispositivo.',
  useDemo: 'Usar demo',
  exitDemo: 'Salir de demo',
  demoModeTitle: 'Modo demo',
  demoModeSubtitle: 'Datos de ejemplo · En el dispositivo',

  supportTitle: 'Contactar soporte de Maloxie',
  supportSubtitle: '¿Tienes problemas o comentarios? Escríbenos directamente.',
  supportEmailLabel: 'Correo de soporte',
  supportNoteLabel: 'Detalles del problema (opcional)',
  supportNotePlaceholder: 'Describe qué ocurrió, tu dispositivo y cómo reproducirlo...',
  openEmailApp: 'Enviar correo a maloxieforge@gmail.com',
  copyEmail: 'Copiar correo electrónico',
  emailCopied: 'Copiado al portapapeles',

  signInTagline: 'Seguimiento Personal de Progreso y Recomposición',
  signInTitle: 'Inicia sesión en tu seguimiento',
  signInDescription:
    'Inicia sesión con Google para guardar tus registros de peso, medidas, fotos, metas y análisis de Maloxie IA sin conexión y en todos tus dispositivos.',
  continueWithGoogle: 'Continuar con Google',
  signingIn: 'Iniciando sesión...',
  persistentSessionNote: 'Tu sesión se mantiene abierta entre visitas y puedes cambiar de cuenta cuando quieras.',
  redirectSignIn: 'Iniciar sesión con redirección completa',
  openInNewTab: 'Abrir en nueva pestaña si el inicio se repite',
  privacyNote: 'Tus registros, fotos y metas son privados y vinculados a tu cuenta de Google.',

  activeGoal: 'Meta de Transformación Activa',
  remainingToTarget: 'restante para el peso objetivo',
  configureGoalsHint: 'Configura tu peso objetivo y medidas en Metas y Tallas.',
  netWeight: 'Peso neto',
  waistDelta: 'Cambio cintura',
  logsCount: 'Registros',
  editTargets: 'Editar metas',
  goalLabel: 'Meta',
  monthlySummary: 'Resumen mensual',
  monthlyWeightChange: 'Cambio de peso mensual',
  monthlyAverage: 'Promedio mensual',
  totalTapeDelta: 'Cambio total de cinta',
  avgEnergyLogs: 'Energía prom. y registros',
  currentWeight: 'Peso actual',
  noEntriesYet: 'Sin registros aún',
  waistMeasurement: 'Medida de cintura',
  logTapeMeasurements: 'Registrar medidas',
  bodyFatPct: '% Grasa corporal',
  optionalMetric: 'Métrica opcional',
  checkInConsistency: 'Constancia de controles',
  totalEntries: 'Total de entradas',
  openBeforeAfterPhotos: 'Ver fotos Antes y Después',
  quickWeightLog: 'Registro rápido de peso',
  quickWeightSubtitle: 'Guarda un pesaje diario o semanal con notas',
  fullWeeklyCheckIn: 'Control semanal completo',
  dateLabel: 'Fecha',
  cadenceLabel: 'Frecuencia',
  daily: 'Diario',
  weekly: 'Semanal',
  weightLabel: 'Peso',
  bodyFatOptional: '% Grasa corporal (opcional)',
  energyLevel: 'Nivel de energía',
  clothesFitLabel: 'Ajuste de ropa / Notas',
  clothesFitPlaceholder: 'ej. El pantalón queda más suelto, dormí 8h...',
  entrySaved: 'Guardado',
  logWeightEntry: 'Guardar pesaje',
  recentWinsTitle: 'Logros recientes y Motivación',
  viewAll: 'Ver todo',
  emptyWinsHint: 'Guarda tus victorias y notas de motivación en Metas y Tallas.',
  targetPrefix: 'Objetivo',

  timersAndHabitsTitle: 'Temporizadores y Recordatorios de Hábitos',
  timersAndHabitsSubtitle:
    'Usa temporizadores de descanso y programa notificaciones para pesajes, hidratación y controles.',
  notificationsStatus: 'Notificaciones del navegador',
  notificationsGranted: 'Activadas',
  notificationsDenied: 'Bloqueadas en el navegador',
  notificationsDefault: 'Requiere permiso',
  notificationsUnsupported: 'No compatible en este navegador',
  enableNotifications: 'Activar notificaciones',
  testNotification: 'Probar alerta',
  workoutRestTimer: 'Temporizador de entreno y descanso',
  workoutRestSubtitle: 'Emite un aviso suave y notificación al llegar a cero.',
  timerLabelInput: 'Nombre del temporizador',
  timerLabelPlaceholder: 'ej. Descanso / Plancha',
  customMinutes: 'Minutos personalizados',
  startTimer: 'Iniciar',
  pauseTimer: 'Pausar',
  resumeTimer: 'Reanudar',
  resetTimer: 'Reiniciar',
  timerRunning: 'En marcha',
  timerPaused: 'En pausa',
  timerReady: 'Listo',
  timerCompletedToast: '¡Temporizador finalizado!',
  habitRemindersTitle: 'Recordatorios de hábitos',
  habitRemindersSubtitle: 'Avisos automáticos con Maloxie abierto o instalado como PWA.',
  addReminder: 'Añadir recordatorio',
  reminderTitlePlaceholder: 'ej. Pesaje en ayunas por la mañana',
  reminderTimeLabel: 'Hora',
  reminderCadenceDaily: 'Diario',
  reminderCadenceWeekly: 'Semanal (Dom)',
  activeLabel: 'Activo',
  pausedLabel: 'Pausado',
  deleteLabel: 'Eliminar',
  triggerNow: 'Probar',

  aiSubtitle: 'Asistente integrado impulsado directamente por tus datos guardados.',
  aiAnalyzing: 'Analizando tus registros de Maloxie...',
  aiReducedHint: 'Modo de efectos reducidos activo',
  aiOrbHint: 'Mueve el cursor o toca el orbe',
  aiTotalChange: 'Cambio total',
  aiLatestWaist: 'Última cintura',
  aiGoalComplete: 'Meta completada',
  aiQuickInsights: 'Consultas rápidas',
  aiAssistantTitle: 'Asistente Personal de Progreso',
  aiResetChat: 'Reiniciar chat',
  aiYou: 'Tú',
  aiComputing: 'Maloxie IA · Procesando respuesta',
  aiReviewing: 'Revisando tus últimos registros y medidas...',
  aiInputPlaceholder: 'Pregunta sobre tu ritmo, cintura, IMC, ropa, fotos o siguiente paso...',
  aiAskButton: 'Enviar',
};

const it: TranslationStrings = {
  navOverview: 'Panoramica',
  navLogs: 'Registri e Misure',
  navPhotos: 'Foto e Confronto',
  navGoals: 'Obiettivi e Taglie',
  navReminders: 'Timer e Abitudini',
  navAssistant: 'Maloxie IA',
  measurementUnits: 'Unità di misura',
  visualEffects: 'Effetti visivi',
  effectsFull: 'Completi',
  effectsReduced: 'Ridotti',
  languageLabel: 'Lingua',
  switchAccount: 'Cambia account',
  switchingAccount: 'Cambio in corso...',
  signOut: 'Esci',
  weeklyCheckIn: 'Check-in settimanale',
  contactSupport: 'Segnala un problema',
  sessionChecking: 'Verifica della sessione...',
  loadingWorkspace: 'Caricamento dello spazio Maloxie...',
  workspaceSyncError: 'Errore di sincronizzazione',
  retry: 'Riprova',
  skipIntro: 'Salta intro',
  studioTagline: 'Studio di Progresso Corporeo',
  stayedSignedInHint: 'Resti connesso finché non cambi account o esci',

  offlineBanner: 'Modalità offline — Dati in cache attivi. Sincronizzazione al ritorno online.',
  installApp: 'Installa App',
  installIos: 'Installa su iOS',
  installIosTitle: 'Installa Maloxie su iPhone / iPad',
  installIosStep1: '1. Tocca il pulsante Condividi in Safari.',
  installIosStep2: '2. Scorri e tocca Aggiungi alla schermata Home.',
  installAndroidTitle: 'Installa Maloxie su Android',
  installAndroidStep1: '1. Tocca il menu (⋮) in Chrome, Edge o Samsung Internet.',
  installAndroidStep2: '2. Tocca "Installa app" o "Aggiungi a schermata Home".',
  installDesktopTitle: 'Installa Maloxie su computer',
  installDesktopStep1: '1. Fai clic sull’icona di installazione a destra della barra degli indirizzi.',
  installDesktopStep2: '2. Oppure apri il menu del browser e seleziona "Installa Maloxie".',
  installOpenNewTab: 'Apri in nuova scheda per installare',
  close: 'Chiudi',
  continueOffline: 'Continua offline',
  offlineModeTitle: 'Modalità offline',
  offlineModeSavedLocal: 'Salvato su questo dispositivo',
  signInToSync: 'Accedi',
  offlineReadyToast: 'Pronto per l’uso offline',
  offlineHint: 'Usa Maloxie senza internet: i dati restano salvati su questo dispositivo.',
  useDemo: 'Usa demo',
  exitDemo: 'Esci dalla demo',
  demoModeTitle: 'Modalità demo',
  demoModeSubtitle: 'Dati di esempio · Sul dispositivo',

  supportTitle: 'Contatta il supporto Maloxie',
  supportSubtitle: 'Hai riscontrato un problema? Invia i dettagli al nostro team.',
  supportEmailLabel: 'Email di supporto',
  supportNoteLabel: 'Dettagli del problema (opzionale)',
  supportNotePlaceholder: 'Descrivi il problema, il dispositivo usato e i passaggi...',
  openEmailApp: 'Scrivi a maloxieforge@gmail.com',
  copyEmail: 'Copia indirizzo email',
  emailCopied: 'Copiato negli appunti',

  signInTagline: 'Tracker Personale di Progresso e Ricomposizione',
  signInTitle: 'Accedi al tuo tracker',
  signInDescription:
    'Accedi con Google per salvare peso, misure, foto, obiettivi e analisi di Maloxie IA anche offline su tutti i dispositivi.',
  continueWithGoogle: 'Continua con Google',
  signingIn: 'Accesso in corso...',
  persistentSessionNote: 'Resti connesso automaticamente e puoi cambiare account Google in qualsiasi momento.',
  redirectSignIn: 'Accedi con reindirizzamento completo',
  openInNewTab: 'Apri in una nuova scheda se l’accesso si ripete',
  privacyNote: 'I tuoi dati e le foto sono privati e collegati al tuo account Google.',

  activeGoal: 'Obiettivo di Trasformazione Attivo',
  remainingToTarget: 'rimanenti al peso obiettivo',
  configureGoalsHint: 'Imposta peso obiettivo e misure in Obiettivi e Taglie.',
  netWeight: 'Peso netto',
  waistDelta: 'Variazione vita',
  logsCount: 'Registri',
  editTargets: 'Modifica obiettivi',
  goalLabel: 'Obiettivo',
  monthlySummary: 'Riepilogo mensile',
  monthlyWeightChange: 'Variazione peso del mese',
  monthlyAverage: 'Media del mese',
  totalTapeDelta: 'Variazione totale metro',
  avgEnergyLogs: 'Energia media e log',
  currentWeight: 'Peso attuale',
  noEntriesYet: 'Nessun dato',
  waistMeasurement: 'Misura vita',
  logTapeMeasurements: 'Registra misure',
  bodyFatPct: '% Massa grassa',
  optionalMetric: 'Dato opzionale',
  checkInConsistency: 'Costanza dei check-in',
  totalEntries: 'Voci totali',
  openBeforeAfterPhotos: 'Apri foto Prima e Dopo',
  quickWeightLog: 'Registro peso rapido',
  quickWeightSubtitle: 'Registra una pesata giornaliera o settimanale',
  fullWeeklyCheckIn: 'Check-in completo',
  dateLabel: 'Data',
  cadenceLabel: 'Frequenza',
  daily: 'Giornaliero',
  weekly: 'Settimanale',
  weightLabel: 'Peso',
  bodyFatOptional: '% Massa grassa (opzionale)',
  energyLevel: 'Livello di energia',
  clothesFitLabel: 'Vestibilità / Note',
  clothesFitPlaceholder: 'es. Cintura più comoda, 8h di sonno...',
  entrySaved: 'Salvato',
  logWeightEntry: 'Salva pesata',
  recentWinsTitle: 'Traguardi recenti e Motivazione',
  viewAll: 'Vedi tutto',
  emptyWinsHint: 'Salva le tue vittorie e note motivazionali in Obiettivi e Taglie.',
  targetPrefix: 'Target',

  timersAndHabitsTitle: 'Timer e Promemoria Abitudini',
  timersAndHabitsSubtitle:
    'Avvia timer di recupero o intervalli e programma notifiche per pesate e check-in.',
  notificationsStatus: 'Notifiche browser',
  notificationsGranted: 'Attive',
  notificationsDenied: 'Bloccate nel browser',
  notificationsDefault: 'Autorizzazione richiesta',
  notificationsUnsupported: 'Non supportate su questo browser',
  enableNotifications: 'Attiva notifiche',
  testNotification: 'Invia test',
  workoutRestTimer: 'Timer allenamento e recupero',
  workoutRestSubtitle: 'Suona un avviso delicato e invia una notifica allo scadere.',
  timerLabelInput: 'Etichetta timer',
  timerLabelPlaceholder: 'es. Recupero / Plank',
  customMinutes: 'Minuti personalizzati',
  startTimer: 'Avvia',
  pauseTimer: 'Pausa',
  resumeTimer: 'Riprendi',
  resetTimer: 'Reimposta',
  timerRunning: 'In corso',
  timerPaused: 'In pausa',
  timerReady: 'Pronto',
  timerCompletedToast: 'Timer completato!',
  habitRemindersTitle: 'Promemoria abitudini',
  habitRemindersSubtitle: 'Avvisi automatici con Maloxie aperto o installato come PWA.',
  addReminder: 'Aggiungi promemoria',
  reminderTitlePlaceholder: 'es. Pesata mattutina a digiuno',
  reminderTimeLabel: 'Ora',
  reminderCadenceDaily: 'Ogni giorno',
  reminderCadenceWeekly: 'Settimanale (Dom)',
  activeLabel: 'Attivo',
  pausedLabel: 'In pausa',
  deleteLabel: 'Elimina',
  triggerNow: 'Prova',

  aiSubtitle: 'Assistente integrato basato direttamente sui tuoi dati salvati.',
  aiAnalyzing: 'Analisi dei tuoi registri Maloxie...',
  aiReducedHint: 'Modalità effetti ridotti attiva',
  aiOrbHint: 'Muovi il puntatore o tocca la sfera',
  aiTotalChange: 'Variazione totale',
  aiLatestWaist: 'Ultima vita',
  aiGoalComplete: 'Obiettivo completato',
  aiQuickInsights: 'Domande rapide',
  aiAssistantTitle: 'Assistente Personale di Progresso',
  aiResetChat: 'Reimposta chat',
  aiYou: 'Tu',
  aiComputing: 'Maloxie IA · Elaborazione risposta',
  aiReviewing: 'Controllo dei tuoi ultimi dati e misure...',
  aiInputPlaceholder: 'Chiedi di ritmo, vita, BMI, taglie, foto o prossimo passo...',
  aiAskButton: 'Chiedi',
};

const pt: TranslationStrings = {
  navOverview: 'Visão Geral',
  navLogs: 'Registos e Medidas',
  navPhotos: 'Fotos e Comparar',
  navGoals: 'Metas e Tamanhos',
  navReminders: 'Temporizadores e Hábitos',
  navAssistant: 'Maloxie IA',
  measurementUnits: 'Unidades de medida',
  visualEffects: 'Efeitos visuais',
  effectsFull: 'Completos',
  effectsReduced: 'Reduzidos',
  languageLabel: 'Idioma',
  switchAccount: 'Trocar de conta',
  switchingAccount: 'A trocar...',
  signOut: 'Terminar sessão',
  weeklyCheckIn: 'Check-in semanal',
  contactSupport: 'Reportar problema',
  sessionChecking: 'A verificar a sua sessão...',
  loadingWorkspace: 'A carregar o seu espaço Maloxie...',
  workspaceSyncError: 'Erro de sincronização',
  retry: 'Tentar novamente',
  skipIntro: 'Saltar introdução',
  studioTagline: 'Estúdio de Progresso Corporal',
  stayedSignedInHint: 'Mantém sessão iniciada até trocar de conta ou sair',

  offlineBanner: 'Modo offline — Dados em cache ativos. Sincronização automática online.',
  installApp: 'Instalar App',
  installIos: 'Instalar no iOS',
  installIosTitle: 'Instalar Maloxie no iPhone / iPad',
  installIosStep1: '1. Toque no botão Partilhar no Safari.',
  installIosStep2: '2. Deslize e toque em Adicionar ao Ecrã Principal.',
  installAndroidTitle: 'Instalar Maloxie no Android',
  installAndroidStep1: '1. Toque no menu (⋮) no Chrome, Edge ou Samsung Internet.',
  installAndroidStep2: '2. Toque em "Instalar aplicação" ou "Adicionar ao ecrã principal".',
  installDesktopTitle: 'Instalar Maloxie no computador',
  installDesktopStep1: '1. Clique no ícone de instalação à direita da barra de endereço.',
  installDesktopStep2: '2. Ou abra o menu do navegador e selecione "Instalar Maloxie".',
  installOpenNewTab: 'Abrir num novo separador para instalar',
  close: 'Fechar',
  continueOffline: 'Continuar offline',
  offlineModeTitle: 'Modo offline',
  offlineModeSavedLocal: 'Guardado neste dispositivo',
  signInToSync: 'Iniciar sessão',
  offlineReadyToast: 'Pronto para uso offline',
  offlineHint: 'Use a Maloxie sem internet — os seus dados ficam guardados neste dispositivo.',
  useDemo: 'Usar demo',
  exitDemo: 'Sair da demo',
  demoModeTitle: 'Modo demo',
  demoModeSubtitle: 'Dados de exemplo · No dispositivo',

  supportTitle: 'Contactar suporte Maloxie',
  supportSubtitle: 'Encontrou algum problema? Envie os detalhes para a nossa equipa.',
  supportEmailLabel: 'Email de suporte',
  supportNoteLabel: 'Detalhes do problema (opcional)',
  supportNotePlaceholder: 'Descreva o que aconteceu, o dispositivo e os passos...',
  openEmailApp: 'Enviar email para maloxieforge@gmail.com',
  copyEmail: 'Copiar endereço de email',
  emailCopied: 'Copiado para a área de transferência',

  signInTagline: 'Monitor Pessoal de Progresso e Recomposição',
  signInTitle: 'Inicie sessão no seu painel',
  signInDescription:
    'Entre com a conta Google para guardar peso, medidas, fotos, metas e análises da Maloxie IA offline e em qualquer dispositivo.',
  continueWithGoogle: 'Continuar com Google',
  signingIn: 'A iniciar sessão...',
  persistentSessionNote: 'A sessão permanece ativa automaticamente e pode trocar de conta Google quando quiser.',
  redirectSignIn: 'Entrar com redirecionamento completo',
  openInNewTab: 'Abrir em novo separador se o login repetir',
  privacyNote: 'Os seus dados e fotos são privados e associados à sua conta Google.',

  activeGoal: 'Meta de Transformação Ativa',
  remainingToTarget: 'em falta para o peso-alvo',
  configureGoalsHint: 'Configure o peso-alvo e medidas em Metas e Tamanhos.',
  netWeight: 'Peso líquido',
  waistDelta: 'Delta cintura',
  logsCount: 'Registos',
  editTargets: 'Editar metas',
  goalLabel: 'Meta',
  monthlySummary: 'Resumo mensal',
  monthlyWeightChange: 'Variação de peso no mês',
  monthlyAverage: 'Média mensal',
  totalTapeDelta: 'Delta total de fita',
  avgEnergyLogs: 'Energia média e registos',
  currentWeight: 'Peso atual',
  noEntriesYet: 'Sem registos',
  waistMeasurement: 'Medida da cintura',
  logTapeMeasurements: 'Registar medidas',
  bodyFatPct: '% Gordura corporal',
  optionalMetric: 'Métrica opcional',
  checkInConsistency: 'Consistência de check-ins',
  totalEntries: 'Total de registos',
  openBeforeAfterPhotos: 'Abrir fotos Antes e Depois',
  quickWeightLog: 'Registo rápido de peso',
  quickWeightSubtitle: 'Registe uma pesagem diária ou semanal com notas',
  fullWeeklyCheckIn: 'Check-in semanal completo',
  dateLabel: 'Data',
  cadenceLabel: 'Cadência',
  daily: 'Diário',
  weekly: 'Semanal',
  weightLabel: 'Peso',
  bodyFatOptional: '% Gordura (opcional)',
  energyLevel: 'Nível de energia',
  clothesFitLabel: 'Ajuste da roupa / Notas',
  clothesFitPlaceholder: 'ex. Calças mais largas na cintura, dormi 8h...',
  entrySaved: 'Guardado',
  logWeightEntry: 'Guardar pesagem',
  recentWinsTitle: 'Conquistas recentes e Motivação',
  viewAll: 'Ver tudo',
  emptyWinsHint: 'Guarde vitórias e notas motivacionais em Metas e Tamanhos.',
  targetPrefix: 'Alvo',

  timersAndHabitsTitle: 'Temporizadores e Lembretes de Hábitos',
  timersAndHabitsSubtitle:
    'Inicie temporizadores de descanso e agende notificações para pesagens, hidratação e check-ins.',
  notificationsStatus: 'Notificações do navegador',
  notificationsGranted: 'Ativas',
  notificationsDenied: 'Bloqueadas no navegador',
  notificationsDefault: 'Permissão necessária',
  notificationsUnsupported: 'Não suportado neste navegador',
  enableNotifications: 'Ativar notificações',
  testNotification: 'Testar alerta',
  workoutRestTimer: 'Temporizador de treino e descanso',
  workoutRestSubtitle: 'Emite um toque suave e uma notificação ao terminar.',
  timerLabelInput: 'Nome do temporizador',
  timerLabelPlaceholder: 'ex. Descanso / Prancha',
  customMinutes: 'Minutos personalizados',
  startTimer: 'Iniciar',
  pauseTimer: 'Pausar',
  resumeTimer: 'Retomar',
  resetTimer: 'Reiniciar',
  timerRunning: 'A decorrer',
  timerPaused: 'Em pausa',
  timerReady: 'Pronto',
  timerCompletedToast: 'Temporizador concluído!',
  habitRemindersTitle: 'Lembretes de hábitos',
  habitRemindersSubtitle: 'Alertas automáticos com a Maloxie aberta ou instalada como PWA.',
  addReminder: 'Adicionar lembrete',
  reminderTitlePlaceholder: 'ex. Pesagem matinal em jejum',
  reminderTimeLabel: 'Hora',
  reminderCadenceDaily: 'Diário',
  reminderCadenceWeekly: 'Semanal (Dom)',
  activeLabel: 'Ativo',
  pausedLabel: 'Em pausa',
  deleteLabel: 'Eliminar',
  triggerNow: 'Testar',

  aiSubtitle: 'Assistente integrado alimentado diretamente pelos seus dados guardados.',
  aiAnalyzing: 'A analisar os seus registos Maloxie...',
  aiReducedHint: 'Modo de efeitos reduzidos ativo',
  aiOrbHint: 'Mova o cursor ou toque na esfera',
  aiTotalChange: 'Variação total',
  aiLatestWaist: 'Última cintura',
  aiGoalComplete: 'Meta concluída',
  aiQuickInsights: 'Perguntas rápidas',
  aiAssistantTitle: 'Assistente Pessoal de Progresso',
  aiResetChat: 'Reiniciar chat',
  aiYou: 'Você',
  aiComputing: 'Maloxie IA · A calcular resposta',
  aiReviewing: 'A rever os seus últimos registos e medidas...',
  aiInputPlaceholder: 'Pergunte sobre ritmo de peso, cintura, IMC, roupa, fotos ou próximo passo...',
  aiAskButton: 'Enviar',
};

const ja: TranslationStrings = {
  navOverview: '概要',
  navLogs: '記録・計測',
  navPhotos: '写真・比較',
  navGoals: '目標・サイズ',
  navReminders: 'タイマー・習慣',
  navAssistant: 'Maloxie AI',
  measurementUnits: '単位設定',
  visualEffects: 'ビジュアル効果',
  effectsFull: 'フル',
  effectsReduced: '軽量',
  languageLabel: '言語',
  switchAccount: 'アカウント切替',
  switchingAccount: '切替中...',
  signOut: 'サインアウト',
  weeklyCheckIn: '週間チェックイン',
  contactSupport: '不具合を報告',
  sessionChecking: 'セッションを確認中...',
  loadingWorkspace: 'Maloxie クラウドを読み込み中...',
  workspaceSyncError: '同期エラー',
  retry: '再試行',
  skipIntro: 'イントロをスキップ',
  studioTagline: 'ボディプログレススタジオ',
  stayedSignedInHint: '切り替えるかサインアウトするまでログインを維持します',

  offlineBanner: 'オフラインモード — キャッシュデータを表示中。接続回復時に自動同期します。',
  installApp: 'アプリをインストール',
  installIos: 'iOS に追加',
  installIosTitle: 'iPhone / iPad に Maloxie を追加',
  installIosStep1: '1. Safari の「共有」ボタンをタップします。',
  installIosStep2: '2. 下にスクロールして「ホーム画面に追加」を選択します。',
  installAndroidTitle: 'Android に Maloxie をインストール',
  installAndroidStep1: '1. Chrome、Edge、またはブラウザ右上のメニュー（⋮）をタップします。',
  installAndroidStep2: '2.「アプリをインストール」または「ホーム画面に追加」をタップします。',
  installDesktopTitle: 'PC / デスクトップにインストール',
  installDesktopStep1: '1. アドレスバー右側のインストールアイコンをクリックします。',
  installDesktopStep2: '2. またはブラウザのメニューから「Maloxie をインストール」を選択します。',
  installOpenNewTab: '新しいタブで開いてインストール',
  close: '閉じる',
  continueOffline: 'オフラインで続行',
  offlineModeTitle: 'オフラインモード',
  offlineModeSavedLocal: 'この端末に保存済み',
  signInToSync: 'サインイン',
  offlineReadyToast: 'オフライン利用の準備完了',
  offlineHint: 'ネット接続なしで利用できます。データは端末内に保存されます。',
  useDemo: 'デモを試す',
  exitDemo: 'デモを終了',
  demoModeTitle: 'デモモード',
  demoModeSubtitle: 'サンプルデータ・端末内に保存',

  supportTitle: 'Maloxie サポートに連絡',
  supportSubtitle: '不具合やご要望がございましたら、サポート宛にご連絡ください。',
  supportEmailLabel: 'サポートメールアドレス',
  supportNoteLabel: '詳細（任意）',
  supportNotePlaceholder: '発生した現象やご使用の端末（iPad、スマートフォンなど）をご記入ください...',
  openEmailApp: 'maloxieforge@gmail.com へメール作成',
  copyEmail: 'メールアドレスをコピー',
  emailCopied: 'コピーしました',

  signInTagline: 'パーソナル・ボディプログレス＆リコンプ記録',
  signInTitle: 'ログインして記録を始める',
  signInDescription:
    'Google でサインインすると、体重記録・身体計測・進捗写真・目標・Maloxie AI の分析をオフラインでも複数端末でも安全に同期できます。',
  continueWithGoogle: 'Google で続行',
  signingIn: 'サインイン中...',
  persistentSessionNote: '次回以降もログイン状態が維持され、いつでも Google アカウントを切り替えられます。',
  redirectSignIn: '全画面リダイレクトでサインイン',
  openInNewTab: 'サインインが繰り返される場合は新しいタブで開く',
  privacyNote: 'すべての記録と写真は Google アカウントに紐づいて非公開で保存されます。',

  activeGoal: '進行中の目標',
  remainingToTarget: '目標体重まで残り',
  configureGoalsHint: '「目標・サイズ」タブで目標体重と計測値を設定できます。',
  netWeight: '体重変化',
  waistDelta: 'ウエスト変化',
  logsCount: '記録数',
  editTargets: '目標を編集',
  goalLabel: '達成率',
  monthlySummary: '月間サマリー',
  monthlyWeightChange: '月間の体重変化',
  monthlyAverage: '月間平均',
  totalTapeDelta: '計測合計の変化',
  avgEnergyLogs: '平均エネルギー・記録数',
  currentWeight: '現在の体重',
  noEntriesYet: 'まだ記録がありません',
  waistMeasurement: 'ウエスト計測',
  logTapeMeasurements: '計測を記録',
  bodyFatPct: '体脂肪率 %',
  optionalMetric: '任意項目',
  checkInConsistency: '継続チェックイン',
  totalEntries: '合計エントリー',
  openBeforeAfterPhotos: 'Before & After 写真を開く',
  quickWeightLog: 'クイック体重記録',
  quickWeightSubtitle: '毎日または毎週の体重とフィット感を素早く記録',
  fullWeeklyCheckIn: '週間フルチェックイン',
  dateLabel: '日付',
  cadenceLabel: '記録頻度',
  daily: '毎日',
  weekly: '毎週',
  weightLabel: '体重',
  bodyFatOptional: '体脂肪率 %（任意）',
  energyLevel: 'エネルギー',
  clothesFitLabel: '服のサイズ感・メモ',
  clothesFitPlaceholder: '例：ベルトに余裕が出た、8時間睡眠...',
  entrySaved: '保存しました',
  logWeightEntry: '体重を記録',
  recentWinsTitle: '最近の成果・モチベーション',
  viewAll: 'すべて表示',
  emptyWinsHint: '「目標・サイズ」で体重以外の成果やメモを記録できます。',
  targetPrefix: '目標',

  timersAndHabitsTitle: 'タイマー・習慣リマインダー',
  timersAndHabitsSubtitle:
    '休憩・インターバルタイマーの計測や、計量・水分補給・週間チェックインのブラウザ通知を設定できます。',
  notificationsStatus: 'ブラウザ通知',
  notificationsGranted: '許可済み',
  notificationsDenied: 'ブラウザでブロック中',
  notificationsDefault: '通知許可が必要です',
  notificationsUnsupported: 'このブラウザは未対応です',
  enableNotifications: '通知を有効にする',
  testNotification: 'テスト通知を送信',
  workoutRestTimer: 'ワークアウト・休憩タイマー',
  workoutRestSubtitle: '終了時にチャイム音とブラウザ通知でお知らせします。',
  timerLabelInput: 'タイマー名',
  timerLabelPlaceholder: '例：セット間休憩 / プランク',
  customMinutes: 'カスタム時間（分）',
  startTimer: '開始',
  pauseTimer: '一時停止',
  resumeTimer: '再開',
  resetTimer: 'リセット',
  timerRunning: '計測中',
  timerPaused: '一時停止',
  timerReady: '待機中',
  timerCompletedToast: 'タイマーが完了しました！',
  habitRemindersTitle: '習慣リマインダー',
  habitRemindersSubtitle: 'アプリ起動中または PWA として設定時刻に通知します。',
  addReminder: 'リマインダー追加',
  reminderTitlePlaceholder: '例：朝の空腹時体重チェック',
  reminderTimeLabel: '時刻',
  reminderCadenceDaily: '毎日',
  reminderCadenceWeekly: '毎週（日曜）',
  activeLabel: '有効',
  pausedLabel: '停止中',
  deleteLabel: '削除',
  triggerNow: 'テスト',

  aiSubtitle: '保存された計測・体重データをもとにローカルで分析する専用アシスタント。',
  aiAnalyzing: 'Maloxie の記録を分析中...',
  aiReducedHint: '軽量エフェクトモード有効',
  aiOrbHint: 'オーブにカーソルを合わせるかタップ',
  aiTotalChange: '合計変化',
  aiLatestWaist: '最新ウエスト',
  aiGoalComplete: '目標達成率',
  aiQuickInsights: 'クイック質問',
  aiAssistantTitle: 'パーソナル進捗アシスタント',
  aiResetChat: 'チャットをリセット',
  aiYou: 'あなた',
  aiComputing: 'Maloxie AI · 分析中',
  aiReviewing: '最新の体重と計測データを確認しています...',
  aiInputPlaceholder: '体重ペース、ウエスト、BMI、服装フィット、写真について質問...',
  aiAskButton: '送信',
};

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en,
  fr,
  es,
  it,
  pt,
  ja,
};
