# CityMed Mobile

An Expo and React Native mobile companion for the CityMed clinic workflow.

## Run the app

```sh
npm install
npm run start
```

Scan the Expo QR code with Expo Go, or use `npm run android` with an Android
emulator/device. iOS simulator builds require macOS and Xcode.

## Build and deploy the web app

Run `npm run build:web` to export the production website to `dist`. Vercel uses
the repository's `vercel.json` to run this build and publish that directory.

## Included screens

- Home dashboard and nearby hospital list
- Patient registration and visit history
- Doctor directory, symptom-to-specialty suggestions, and availability
- Routine appointment booking, cancellation, queue, and serving
- Priority-sorted emergency queue

## Demo limitations

Data is held in memory and resets when the app restarts. There is no backend,
account system, medical-record encryption, live hospital lookup, or emergency
services integration. Hospital distances and doctor/patient entries are sample
data; this app is not a substitute for professional medical care.
