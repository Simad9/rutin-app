import { useLocation } from 'react-router'

export function useActiveNav(paths: string[]): string | undefined {
  const { pathname } = useLocation()
  return paths
    .filter((to) => pathname === to || pathname.startsWith(`${to}/`))
    .sort((a, b) => b.length - a.length)[0]
}
