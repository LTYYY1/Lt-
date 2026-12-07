export function useAuth() {
  const user = useState<any>("user", () => null);

  async function refresh() {
    const data = await $fetch<{ user: any }>("/api/me");
    user.value = data.user;
    return data.user;
  }

  async function login(phone: string, password: string) {
    const data = await $fetch<{ user: any }>("/api/auth/login", {
      method: "POST",
      body: { phone, password },
    });
    user.value = data.user;
    return data.user;
  }

  async function register(payload: { phone: string; password: string; name: string; role: string }) {
    const data = await $fetch<{ user: any }>("/api/auth/register", {
      method: "POST",
      body: payload,
    });
    user.value = data.user;
    return data.user;
  }

  async function logout() {
    await $fetch("/api/auth/logout", { method: "POST" });
    user.value = null;
  }

  return { user, refresh, login, register, logout };
}
