/** Map app language code to BCP 47 locale for Intl APIs */
export function resolveIntlLocale(lang: string | undefined): string {
  const base = (lang ?? 'en').split('-')[0]?.toLowerCase() ?? 'en'
  switch (base) {
    case 'kk':
      return 'kk-KZ'
    case 'ru':
      return 'ru-KZ'
    default:
      return 'en-GB'
  }
}
