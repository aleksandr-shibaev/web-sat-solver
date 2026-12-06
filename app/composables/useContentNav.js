export function useContentNav() {
  return useAsyncData('content-nav', () => queryCollectionNavigation('content'))
}
