import { usePageContext } from "vike-react/usePageContext"
import SitePage from "@/pages/site/SitePage"

export default function Page() {
  const { routeParams } = usePageContext()
  const slug = routeParams.slug as string
  return <SitePage hub={slug} lang={slug === "governments" ? "en" : undefined} />
}
