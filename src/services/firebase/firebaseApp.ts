import envConfig from "@/config";
import { FirebaseApp, initializeApp } from "firebase/app";

const firbaseConfig = {
  appId: envConfig.FIREBASE_APP_ID,
  apiKey: envConfig.FIREBASE_API_KEY,
  projectId: envConfig.FIREBASE_PROJECT_ID,
  authDomain: envConfig.FIREBASE_AUTH_DOMAIN,
  storageBucket: envConfig.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: "940436623314",
};

class FirebaseAppClass {
  static registerApp: FirebaseApp = initializeApp(firbaseConfig);
  constructor() {}
}

export default FirebaseAppClass;
