import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import FirebaseApp from "./firebaseApp";

class FirebaseAuth extends FirebaseApp {
  provider;
  auth;

  constructor() {
    super();
    this.provider = new GoogleAuthProvider();
    this.provider.addScope("https://www.googleapis.com/auth/contacts.readonly");
    this.auth = getAuth();
    this.auth.useDeviceLanguage();
  }

  // signInWithGoogle = () => {
  //   signInWithPopup(this.auth, this.provider)
  //     .then((result) => {
  //       const credential = GoogleAuthProvider.credentialFromResult(result);
  //       const token = credential.accessToken;

  //       const user = result.user;
  //     })
  //     .catch((err) => {
  //       const errorCode = err.code;
  //       const errMes = err.message;
  //       const credential = GoogleAuthProvider.credentialFromError(err);
  //       console.log(credential, errorCode, errMes);
  //     });
  // };

  signUpWithAccount = async (
    username: string,
    password: string,
    displayName: string
  ) => {
    return createUserWithEmailAndPassword(this.auth, username, password).then(
      () => {
        if (this.auth.currentUser)
          updateProfile(this.auth.currentUser, { displayName: displayName });
        else throw new Error("Login Required!");
      }
    );
  };

  signInWithAccount = async (username: string, password: string) => {
    return signInWithEmailAndPassword(this.auth, username, password);
  };

  signOut = async () => {
    return signOut(this.auth).catch((err) => console.log(err));
  };
}

export default new FirebaseAuth();
