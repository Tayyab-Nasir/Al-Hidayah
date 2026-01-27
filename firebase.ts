import { initializeApp } from "https://www.gstatic.com/firebasejs/11.3.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.3.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.3.0/firebase-firestore.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/11.3.0/firebase-analytics.js";

/**
 * Firebase Configuration
 * Updated with exact credentials from your Firebase Console.
 */
const firebaseConfig = {
  apiKey: "AIzaSyDtJZ9MC2UznPk3S3FhKYUfA8BLMPLFVes",
  authDomain: "gen-lang-client-0390376615.firebaseapp.com",
  projectId: "gen-lang-client-0390376615",
  storageBucket: "gen-lang-client-0390376615.firebasestorage.app",
  messagingSenderId: "934308888878",
  appId: "1:934308888878:web:39a272a93845764cb93abf",
  measurementId: "G-DFGZ62YYNN"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

let analyticsInstance = null;
if (typeof window !== "undefined") {
  isSupported().then(supported => {
    if (supported) analyticsInstance = getAnalytics(app);
  });
}

export const analytics = analyticsInstance;