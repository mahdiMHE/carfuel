// English dictionary. Keys must match fa.js (run: node src/i18n/check.mjs)
export default {

fuelRecords: {
  loginRequired: 'Log in or sign up to view your fuel records.',
  count: '{{count}} fuel records',
  addNew: 'Add fuel record',
  emptyForCar: 'No fuel records have been added for this car.',
  empty: 'No fuel records yet.',
  noCar: 'No car',
  confirmDelete: 'Delete this record?',
  editRecord: 'Edit fuel record dated {{date}}',
  deleteRecord: 'Delete fuel record dated {{date}}',

  flash: {
    saved: 'Fuel record saved successfully.',
  },

  errors: {
    notAllowed: 'You are not allowed to do this. Please log in again or reload the page.',
    deleteFailed: 'Could not delete the record. Please try again.',
    loadFailed: 'Could not load fuel records. Make sure the Django server is running.',
  },

  fields: {
    fuelCard: 'Fuel card',
    odometer: 'Odometer',
    fuelAmount: 'Fuel amount',
    pricePerLiter: 'Price per liter',
    totalCost: 'Total cost',
    consumption: 'Fuel consumption',
  },

  
  zones: {
    green: 'Low',
    yellow: 'Moderate',
    red: 'High',
  },
},

  common: {
    appName: 'CarFuel',
    currency: 'Toman',
    loading: 'Loading…',
    save: 'Save',
    cancel: 'Cancel',
    edit: 'Edit',
    delete: 'Delete',
    yes: 'Yes',
    no: 'No',
    close: 'Close',
    retry: 'Try again',
    loginOrRegister: 'Log in / Sign up',
    saving: 'Saving…',
    closeMessage: 'Dismiss message',
    loadFailed: 'Could not load data from the server.',
    serverUnreachable: 'Could not reach the server.',
    saveFailed: 'Could not save. Please try again.',
    notAllowed: 'You are not allowed to do this. Please log in again.',
  },
  units: {
    kilometer: 'km',
    liter: 'L',
  },
  nav: {
    fuelHeading: 'Fuel',
    fuelRecords: 'Fuel records',
    newFuel: 'Add fuel',
    cars: 'Manage cars',
    cards: 'Manage fuel cards',
    stats: 'Stats & consumption',
    serviceHeading: 'Service',
    service: 'Service',
    main: 'Main menu',
    fuelShort: 'Fuel',
    carsShort: 'Cars',
    cardsShort: 'Fuel cards',
    serviceShort: 'Service',
    profile: 'Profile',
  },
  footer: {
    text: 'CarFuel — vehicle management, free to use',
  },
  header: {
    newFuel: 'Add fuel',
  },
  user: {
    greeting: 'Hello',
    viewProfile: 'View and edit profile',
    displayMode: 'Appearance',
    logout: 'Log out',
  },
  theme: {
    light: 'Light',
    dark: 'Dark',
    system: 'System',
  },
  lang: {
    label: 'Language',
    switchAria: 'Switch language to Persian',
  },
  layout: {
    themeCssMissing:
      'Theme stylesheet not found: {{path}}. Make sure collectstatic has been run and, in development, that the /static proxy is set up in Vite.',
    ltrHint:
      'For English, copy style.bundle.css (the left-to-right build of the Metronic theme) next to style.bundle.rtl.css in the static folder.',
  },
  profile: {
    loginRequired: 'You need to log in to view your profile.',
    account: {
      title: 'Account information',
      subtitle: 'Name and email are optional',
    },
    fields: {
      username: 'Username',
      name: 'Name (optional)',
      email: 'Email (optional)',
      currentPassword: 'Current password',
      newPassword: 'New password',
      confirmPassword: 'Confirm new password',
    },
    hints: {
      usernameLocked: 'Your username cannot be changed.',
      name: 'If you enter it, it is shown next to your username.',
      email: 'Used to recover your password.',
    },
    placeholders: {
      name: 'e.g. John Smith',
    },
    password: {
      title: 'Change password',
      subtitle: 'The new password must be at least {{min}} characters',
      notSet: 'No password has been set for this account yet. Choose one so you can also log in from other browsers.',
      showPasswords: 'Show passwords',
      submit: 'Change password',
      signOutNote: 'After changing your password, you will be signed out of other browsers and devices.',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Appearance, language and sign out',
    },
    flash: {
      infoSaved: 'Profile saved.',
      passwordChanged: 'Your password was changed.',
    },
    errors: {
      invalidEmail: 'Enter a valid email address.',
      currentRequired: 'Enter your current password.',
      newTooShort: 'The new password must be at least {{min}} characters.',
      confirmMismatch: 'The confirmation does not match the new password.',
      passwordChangeFailed: 'Could not change the password. Please try again.',
    },
  },
  // Known Django messages (serverMessages.js)
  server: {
    loginRequired: 'You need to log in to do this.',
    badRequest: 'Invalid request.',
    throttled: 'Too many attempts. Please try again later.',
    invalidName: 'Invalid name.',
    nameTooLong: 'Name can be at most 150 characters.',
    invalidEmail: 'Enter a valid email address.',
    emailTaken: 'This email is already registered to another account.',
    currentRequired: 'Enter your current password.',
    wrongCurrent: 'Your current password is incorrect.',
    sameAsCurrent: 'The new password must be different from the current one.',
    passwordTooShort: 'Password must be at least 8 characters.',
    passwordTooLong: 'Password can be at most 128 characters.',
    passwordTooCommon: 'This password is too common. Choose another one.',
    passwordNumeric: 'Password cannot be only numbers.',
    passwordSimilar: 'Password is too similar to the username.',
  },

fuelForm: {
  form: {
    title: 'Add Fuel Record',
    subtitle: 'Enter your fuel purchase details',
  },

  loginRequired: 'Log in to select a vehicle.',

  fields: {
    vehicle: 'Vehicle',
    fuelCard: 'Fuel Card (Optional)',
    odometer: 'Current Odometer',
    date: 'Refueling Date',
    liters: 'Fuel Amount (Liters)',
    pricePerLiter: 'Price Per Liter',
    totalPrice: 'Total Fuel Cost',
  },

  hints: {
    noCar: 'You have not added any vehicles.',
    addCar: 'Add a vehicle',
    emptyCar: 'Select a vehicle',
    loginForCard: 'Please log in first to select a fuel card.',
    noCards: 'You have not added any fuel cards.',
    addCard: 'Add a fuel card',
    noCarCards: 'No fuel cards are registered for this vehicle. You can use a card assigned to another vehicle.',
    noCard: 'No fuel card',
    ownCards: 'Cards for this vehicle',
    otherCards: 'Cards for other vehicles',
    selectPrice: 'Select a price',
  },

  placeholders: {
    odometer: 'e.g. 85,400',
    liters: 'e.g. 40.5',
    totalPrice: 'e.g. 120,000',
  },

  errors: {
    saveFailed: 'Could not save the fuel record. Please check your entries and try again.',
  },
},

}