import { ITEM_STATUS_LABELS } from '../domain/status'

function dashboardMatchedLabel(progressLabel: string): string {
  return `${ITEM_STATUS_LABELS.matched} ${progressLabel}`
}

export { dashboardMatchedLabel }
