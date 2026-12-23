import { getCookie } from 'h3'
import { getDb } from '../../server/origin/bootstrap.mjs'
import { SESSION_COOKIE } from '../../server/platform/auth.mjs'
import { editorialPayload, userFromToken } from '../../server/platform/store.mjs'

const emptyEditorial = {
  shelf: [],
  homepage: [],
  topics: {},
  aliases: [],
  redirects: [],
  windows: [],
  related: []
}

export default defineNuxtPlugin(async (nuxtApp) => {
  const editorial = useState('v2-editorial', () => null)
  const session = useState('v2-session', () => ({ loaded: false, user: null }))
  try {
    const db = await getDb()
    editorial.value = await editorialPayload(db)
    const event = nuxtApp.ssrContext?.event
    const token = event ? getCookie(event, SESSION_COOKIE) || '' : ''
    session.value = { loaded: true, user: await userFromToken(db, token) }
  } catch {
    editorial.value = emptyEditorial
    session.value = { loaded: true, user: null }
  }
})
