import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'

export default function NotFoundPage() {
  return (
    <ModulePageLayout title="Halaman tidak ditemukan">
      <Button asChild variant="outline">
        <Link to="/">Kembali ke beranda</Link>
      </Button>
    </ModulePageLayout>
  )
}
