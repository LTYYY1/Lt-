export type SessionOrg = {
  id: string
  displayName: string
  status: string
  statusLabel: string
  subjectLabel?: string
  memberRole: string
  memberLabel: string
}

export type SessionUser = {
  id: string
  phone: string
  displayName: string
  phoneVerified: boolean
  roles: string[]
  orgs: SessionOrg[]
}

export function useSession() {
  const session = useState<{ loaded: boolean; user: SessionUser | null }>('v2-session', () => ({
    loaded: false,
    user: null
  }))

  async function refresh() {
    try {
      const me = await $fetch<{ user: SessionUser | null }>('/api/v2/auth/me')
      session.value = { loaded: true, user: me.user }
    } catch {
      session.value = { loaded: true, user: null }
    }
    return session.value.user
  }

  return { session, refresh }
}

export function v2Error(error: unknown) {
  const data = (error as { data?: { message?: string; statusMessage?: string } })?.data
  return data?.message || data?.statusMessage || (error instanceof Error ? error.message : '') || '没有完成，请再试一次'
}
