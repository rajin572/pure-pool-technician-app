/** Port of purepool_technician_flutter lib/config/imagesUrl.dart (ImagesLink). SVGs render through <SvgIcon />. */
export const ImagesLink = {
  // navbar icons
  home: require("../../assets/icons/home.svg"),
  homeActive: require("../../assets/icons/home_active.svg"),
  chat: require("../../assets/icons/chat.svg"),
  chatActive: require("../../assets/icons/chat_active.svg"),
  schedule: require("../../assets/icons/schedule.svg"),
  scheduleActive: require("../../assets/icons/schedule_active.svg"),
  profile: require("../../assets/icons/profile.svg"),
  profileActive: require("../../assets/icons/profile_active.svg"),
  plus: require("../../assets/icons/plus.svg"),

  // pool shape
  rectangular: require("../../assets/icons/rectangular.svg"),
  square: require("../../assets/icons/square.svg"),
  circular: require("../../assets/icons/circular.svg"),
  oval: require("../../assets/icons/oval.svg"),
  kidney: require("../../assets/icons/kidney.svg"),
  lShaped: require("../../assets/icons/l_shaped.svg"),
  infinity_1: require("../../assets/icons/infinity_1.svg"),
  infinity_2: require("../../assets/icons/infinity_2.svg"),
  infinity_3: require("../../assets/icons/infinity_3.svg"),
  specialLagoon: require("../../assets/icons/special_lagoon.svg"),
  gallery: require("../../assets/icons/gallery.svg"),
  checkIcon: require("../../assets/icons/check_icon.svg"),

  // home screen
  notification: require("../../assets/icons/notification_icon.svg"),
  waterIcon: require("../../assets/icons/water_icon.svg"),
  maintenanceIcon: require("../../assets/icons/maintenance_icon.svg"),
  equipmentIcon: require("../../assets/icons/equipment_icon.svg"),
  cleaningIcon: require("../../assets/icons/cleaning_icon.svg"),
  assistanceIcon: require("../../assets/icons/assistance_icon.svg"),

  // chat
  sendIcon: require("../../assets/icons/send_icon.svg"),
  attachicon: require("../../assets/icons/attach_icon.svg"),

  // profile
  wChat: require("../../assets/icons/w_chat.svg"),

  // images
  splashLogo: require("../../assets/images/splash_logo.png"),
  whiteLogo: require("../../assets/images/white_logo.png"),
  welcomeBackground: require("../../assets/images/welcome_background.jpg"),
  homeBack: require("../../assets/images/home_back.png"),
  splashGlow: require("../../assets/images/splash_glow.png"), // generated, see (splash-screen)/index.tsx
} as const;
