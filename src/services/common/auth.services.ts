import http from "@/utils/http";

class AuthenticateServices {
  endpoint: string;
  username: string;
  password: string;

  constructor(username: string, password: string) {
    this.endpoint = "/user";
    this.username = username;
    this.password = password;
  }

  signIn() {
    return http.post(this.endpoint + "/login", {
      username: this.username,
      password: this.password,
    });
  }

  register(confirmPassword: string, displayName: string) {
    return http.post(this.endpoint + "/register", {
      username: this.username,
      password: this.password,
      confirmPassword: confirmPassword,
      displayName: displayName,
    });
  }
}

export default AuthenticateServices;
