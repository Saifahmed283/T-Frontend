import SitePage from "@/pages/site/SitePage"
import { Hub } from "@/pages/site/components/Hub"
import "@/content/installArabicCopy"

export default function Page() {
  return (
    <SitePage hub="governments" lang="ar">
      <Hub slug="governments" lang="ar" />
    </SitePage>
  )
}
