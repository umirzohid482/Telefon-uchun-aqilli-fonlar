# Fasl Fon — Android APK tayyorlash qo‘llanmasi

Ushbu loyiha ikki xil usulda Android APK qilish uchun to‘liq tayyorlangan:

## 1-usul: Android Studio / Capacitor orqali `.apk` yig‘ish
Loyiha ichida `capacitor.config.ts`, `@capacitor/android` va tayyor `android/` loyiha papkasi sozlangan (`appId: uz.faslfon.app`, `appName: Fasl Fon`).

1. Terminalda so‘nggi o‘zgarishlarni Android loyihaga sinxronlang:
   ```bash
   npm run apk:sync
   ```
2. Loyihani Android Studio’da oching (yoki `android/` papkasini Android Studio bilan oching):
   ```bash
   npm run apk:open
   ```
3. Android Studio menyusidan **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** ni tanlang. Tayyor `.apk` fayl `android/app/build/outputs/apk/debug/app-debug.apk` ichida paydo bo‘ladi.

## 2-usul: PWABuilder orqali tez `.apk` olish (kompyutersiz)
Ilovada to‘liq PWA (`manifest.webmanifest`, offline Service Worker va `192x192` / `512x512` PNG ikonlar) sozlangan:
1. Ilovani AI Studio’da **Publish** qiling va umumiy URL manzilini nusxalang.
2. `https://www.pwabuilder.com` saytiga kirib URL’ni joylang.
3. **Package for stores -> Android** bo‘limidan tayyor `.apk` paketini yuklab oling.
