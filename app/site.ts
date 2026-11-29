export interface StoreInfo {
  id: string
  name: string
  url: string | undefined
}

export type OS = 'android' | 'darwin' | 'windows' | 'linux'

export const siteMeta = {
  name: 'Open Authenticator',
  description: 'Secure your online accounts with a free, open-source and lovely-crafted app.',
  url: 'https://openauthenticator.app',
  github: 'https://github.com/openauthenticator-app/openauthenticator',
}

export const stores: Record<OS, StoreInfo[]> = {
  android: [
    {
      id: 'google-play',
      name: 'Google Play',
      url: 'https://play.google.com/store/apps/details?id=app.openauthenticator',
    },
    {
      id: 'android-apk',
      name: 'APK',
      url: `${siteMeta.github}/releases/latest`,
    },
  ],
  darwin: [
    {
      id: 'app-store',
      name: 'App Store',
      url: 'https://apps.apple.com/app/id6479272927',
    },
    {
      id: 'macos-dmg',
      name: 'DMG',
      url: `${siteMeta.github}/releases/latest`,
    },
  ],
  windows: [
    {
      id: 'microsoft-store',
      name: 'Microsoft Store',
      url: 'https://www.microsoft.com/store/apps/9PB8HFZFKLT4',
    },
    {
      id: 'windows-zip',
      name: 'ZIP',
      url: `${siteMeta.github}/releases/latest`,
    },
  ],
  linux: [
    {
      id: 'snapcraft',
      name: 'Snapcraft',
      url: 'https://snapcraft.io/open-authenticator',
    },
    {
      id: 'flatpak',
      name: 'Flatpak',
      url: 'https://flatpak.openauthenticator.app/openauthenticator.flatpakref',
    },
    {
      id: 'linux-zip',
      name: 'ZIP',
      url: `${siteMeta.github}/releases/latest`,
    },
  ],
}

export const contactPostUrl = 'https://script.google.com/macros/s/AKfycbxjmOxUnOADCgyII87ac6vas5Y9671WpHAWLAYFjSn05dLmkXdUMl9q-o6gTwVHfgPsVg/exec'
export const recaptchaKey = '6Lem_AEqAAAAAJvAC-NfFRdggB5oHSzL6fSF3BY4'
