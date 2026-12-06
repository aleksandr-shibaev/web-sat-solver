import { DEFAULT_SOURCE_CODE } from '~/config/appConfig.js'

export const usePlaygroundCode = () =>
  useState<string>('playground-code', () => DEFAULT_SOURCE_CODE)

export const usePlaygroundResetTrigger = () => useState<number>('playground-reset', () => 0)

export function copyCodeToPlayground(newCode: string) {
  usePlaygroundCode().value = newCode
  usePlaygroundResetTrigger().value++
}
