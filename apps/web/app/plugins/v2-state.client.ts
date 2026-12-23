const emptyEditorial = {
  shelf: [],
  homepage: [],
  topics: {},
  aliases: [],
  redirects: [],
  windows: [],
  related: []
}

export default defineNuxtPlugin(async () => {
  const editorial = useState<typeof emptyEditorial | null>('v2-editorial', () => null)
  const session = useState<{ loaded: boolean; user: unknown }>('v2-session', () => ({ loaded: false, user: null }))
  if (!editorial.value) {
    editorial.value = await $fetch('/api/v2/editorial').catch(() => emptyEditorial)
  }
  if (!session.value.loaded) {
    try {
      const me = await $fetch<{ user: unknown }>('/api/v2/auth/me')
      session.value = { loaded: true, user: me.user }
    } catch {
      session.value = { loaded: true, user: null }
    }
  }
})
