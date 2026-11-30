import { apiRequest } from "@/lib/api"

export type VoipProvider = "yeastar" | "asterisk"

let cachedProvider: { value: VoipProvider | null; expiresAt: number } = {
  value: null,
  expiresAt: 0,
}

function isServiceConfiguredAndEnabled(statusPayload: any): boolean {
  const data = statusPayload?.data || statusPayload
  if (!data || typeof data !== "object") return false
  if (data.isActive === false || data.isEnabled === false || data.enabled === false) return false
  if (data.configured === false) return false
  const st = String(data.status || "").toLowerCase()
  return Boolean(
    data.connected === true ||
      data.amiConnected === true ||
      data.configured === true ||
      data.isActive === true ||
      data.enabled === true ||
      st === "connected" ||
      st === "online" ||
      st === "active"
  )
}

export async function getDefaultVoipProvider(force = false): Promise<VoipProvider | null> {
  if (!force && Date.now() < cachedProvider.expiresAt) {
    return cachedProvider.value
  }

  let provider: VoipProvider | null = null

  // Check enabled ISP services first so we never call /yeaster/status or /asterisk/status when that service is disabled
  try {
    const servicesRes = await apiRequest<any>("/services/isp", { method: "GET", suppressToast: true }).catch(() => null)
    const rawList = Array.isArray(servicesRes)
      ? servicesRes
      : Array.isArray(servicesRes?.data)
        ? servicesRes.data
        : null

    if (rawList) {
      const enabledCodes = new Set<string>()
      for (const item of rawList) {
        const isActive = item?.isActive !== false && item?.isDeleted !== true
        const code = String(item?.service?.code || item?.code || "").toUpperCase()
        if (isActive && code) enabledCodes.add(code)
      }

      const hasYeastar = enabledCodes.has("YEASTAR")
      const hasAsterisk = enabledCodes.has("ASTERISK")

      if (hasAsterisk && !hasYeastar) {
        provider = "asterisk"
      } else if (hasYeastar && !hasAsterisk) {
        provider = "yeastar"
      } else if (hasYeastar && hasAsterisk) {
        const [yeastarRes, asteriskRes] = await Promise.all([
          apiRequest<any>("/yeaster/status", { method: "GET", suppressToast: true }).catch(() => null),
          apiRequest<any>("/asterisk/status", { method: "GET", suppressToast: true }).catch(() => null),
        ])
        if (isServiceConfiguredAndEnabled(asteriskRes)) provider = "asterisk"
        else if (isServiceConfiguredAndEnabled(yeastarRes)) provider = "yeastar"
      }

      cachedProvider = {
        value: provider,
        expiresAt: Date.now() + 30_000,
      }
      return provider
    }
  } catch {}

  cachedProvider = {
    value: provider,
    expiresAt: Date.now() + 30_000,
  }
  return provider
}

export async function makeVoipCall({
  extension,
  number,
}: {
  extension: string
  number: string
}) {
  const primary = (await getDefaultVoipProvider()) || "yeastar"
  const fallback: VoipProvider = primary === "yeastar" ? "asterisk" : "yeastar"

  const invoke = async (provider: VoipProvider) => {
    if (provider === "asterisk") {
      return apiRequest<any>("/asterisk/calls/make", {
        method: "POST",
        body: JSON.stringify({
          extension,
          number,
        }),
      })
    }
    return apiRequest<any>("/yeaster/calls/make", {
      method: "POST",
      body: JSON.stringify({
        extension,
        caller: extension,
        callee: number,
        number,
        autoanswer: "yes",
      }),
    })
  }

  try {
    return await invoke(primary)
  } catch (err: any) {
    const msg = String(err?.message || "")
    if (/not configured|not enabled|disabled|404/i.test(msg)) {
      cachedProvider = { value: fallback, expiresAt: Date.now() + 30_000 }
      return invoke(fallback)
    }
    throw err
  }
}
