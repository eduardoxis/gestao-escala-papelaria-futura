// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB7r0JOuo3igSpuVMzlzo7tKapVvg0bRKU",
  authDomain: "gestao-escala-papelaria-futura.firebaseapp.com",
  projectId: "gestao-escala-papelaria-futura",
  storageBucket: "gestao-escala-papelaria-futura.firebasestorage.app",
  messagingSenderId: "41852638013",
  appId: "1:41852638013:web:b43cc8f829e650b99fab54",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
