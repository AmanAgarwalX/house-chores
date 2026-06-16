export const APP_NAME = "House Chores";

// Maximum number of people in the rotation. The whiteboard this replaces had
// two columns (S & A). Bump this number to add more housemates — profile
// registration opens up automatically once there's a free slot.
export const MAX_PARTICIPANTS = 2;

// Default chore list, transcribed from the whiteboard. This is ONLY a seed:
// it's used to populate Firestore the first time the app runs with an empty
// `chores` collection. After that, the live list lives in Firestore and either
// housemate can edit it in-app. Editing this array won't change an already
// seeded database.
export const DEFAULT_CHORES: { title: string; note?: string }[] = [
  { title: "Vacuum living room" },
  { title: "Dusting", note: "TV, balcony, chairs, table" },
  { title: "Microwave cleaning", note: "biweekly" },
  { title: "Take out trash" },
  { title: "Clean the bin" },
  { title: "Clean kitchen floor" },
  { title: "Clean vacuum head" },
  { title: "Clean laundry", note: "monthly" },
  { title: "Clean stove, platform & handles", note: "sink & fridge (external)" },
];
