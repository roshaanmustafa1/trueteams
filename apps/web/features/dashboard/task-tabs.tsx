import { useTranslation } from "react-i18next"
import { RubberSegment } from "@/components/react-bits/rubber-segment"
import { tabOf, tabViews, useWorkspace } from "./context"

/** Stays in place while the content below it changes. */
export function TaskTabs() {
  const { t } = useTranslation()
  const { view, navigate } = useWorkspace()
  const current = tabOf(view)
  // Nothing to switch between until there is a project.
  if (typeof view !== "object") return null
  return (
    <RubberSegment
      // The board and the other tabs each render their own copy.
      id="project-sections"
      nav
      label={t("Project sections")}
      options={(["Tasks", ...tabViews] as const).map((name) => ({
        value: name,
        label: t(name),
      }))}
      value={current ?? "Tasks"}
      onChange={(name) => {
        const tab = name === "Tasks" ? undefined : name
        if (current !== tab) navigate({ project: view.project, tab })
      }}
    />
  )
}
