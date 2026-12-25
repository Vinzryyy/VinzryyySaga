/** Where each month's blossom lies on the branch picture (ranting.webp, twice as wide as high): [left, top] of its square in hundredths of the branch's width, from January. */
export const SPOTS = [
  [0.1, 4.9], [7.4, 27.6], [15.1, 7.5], [23.1, 29.5], [30.3, 5.7], [38.3, 26.7],
  [45.8, 4.1], [53.3, 25.3], [61.6, 6.7], [68.7, 28.5], [76.1, 5.3], [83.7, 27.4],
];
export const SPOT = 17.6; // … and how wide that square is
/** kembang.webp: seven steps from bud to full bloom across (a bud is step 0, half open 3, full 6), twelve months down. */
export const STEPS = 7;
export const stepOf = (bloom) => bloom * 3;
