export function buildAnnouncementMessage({ batchNumber, batchTiming, classroomNumber, floorNumber }) {
  return [
    'Attention please.',
    `Students of batch ${batchNumber}, scheduled for ${batchTiming}, are requested to proceed to classroom number ${classroomNumber} on floor ${floorNumber}.`,
    'Thank you.'
  ].join(' ');
}
