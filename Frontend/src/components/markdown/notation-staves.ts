export function notationStaffRoles<
  T extends {
    showStandardNotation: boolean;
    showTablature: boolean;
    tuning: number[];
    isPercussion: boolean;
  },
>(tracks: { staves: T[] }[]) {
  return tracks.flatMap((track) => {
    const paired =
      track.staves.some(
        (staff) => staff.showTablature && !staff.showStandardNotation,
      ) &&
      track.staves.some(
        (staff) => staff.showStandardNotation && !staff.showTablature,
      );
    return track.staves.map((staff) => ({
      staff,
      standard: paired ? staff.showStandardNotation : true,
      tab: paired
        ? staff.showTablature
        : staff.tuning.length > 0 && !staff.isPercussion,
    }));
  });
}
