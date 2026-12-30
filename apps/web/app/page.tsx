import { WorkspaceApp } from "@/features/dashboard/workspace"
export const metadata = { title: "Dashboard | TrueTeams" }
export default function Page() {
  return (
    // Gives the page the dashboard's own light colours (globals.css).
    <div data-dashboard className="contents">
      <WorkspaceApp />
    </div>
  )
}
