export default function formatAnnouncement(data) {
  const { batchNumber, batchTiming, classroomNumber, floorNumber } = data;
  return `Attention please. This is an important announcement for all students and staff. Batch ${batchNumber} scheduled at ${batchTiming} is requested to move to classroom ${classroomNumber} located on floor ${floorNumber}. Please proceed in an orderly manner and follow all safety instructions. Thank you.`;
}
