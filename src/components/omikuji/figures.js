/**
 * The thirty ceramic figures of the superstitions (data/omikujiOmens.js) and
 * the shelf they are kept on, measured by the script that rendered them. The
 * pictures are assets/omikuji/figure/<id>.webp, shelf.webp (empty) and
 * shelf-boxes.webp (a closed box in every place).
 */

/** Width and height on the table in metres, where in the picture its middle touches the table (0 to 1) and how wide that contact is. */
export const FIGURES = {
  bag: [0.0348, 0.035, 0.485, 0.94],
  bird: [0.0374, 0.0327, 0.671, 0.697],
  broom: [0.0249, 0.0455, 0.503, 0.957],
  butterfly: [0.041, 0.0234, 0.269, 0.521],
  cat: [0.0297, 0.041, 0.488, 0.957],
  chili: [0.0299, 0.0409, 0.463, 0.434],
  clippers: [0.041, 0.0243, 0.239, 0.419],
  clover: [0.0316, 0.0386, 0.503, 0.409],
  coin: [0.0378, 0.0323, 0.735, 0.489],
  cow: [0.041, 0.0277, 0.684, 0.463],
  fox: [0.0298, 0.041, 0.396, 0.659],
  frog: [0.0373, 0.0327, 0.408, 0.811],
  gecko: [0.041, 0.0262, 0.512, 0.547],
  lash: [0.0329, 0.0371, 0.526, 0.384],
  mirror: [0.029, 0.042, 0.096, 0.172],
  palm: [0.0274, 0.0445, 0.389, 0.59],
  pillow: [0.0371, 0.0329, 0.418, 0.963],
  rabbit: [0.0283, 0.0432, 0.444, 0.502],
  rice: [0.0363, 0.0336, 0.497, 0.409],
  rooster: [0.0363, 0.0336, 0.37, 0.203],
  sandal: [0.0248, 0.0455, 0.316, 0.572],
  socks: [0.0318, 0.0384, 0.305, 0.571],
  song: [0.0328, 0.0372, 0.266, 0.733],
  star: [0.0397, 0.0307, 0.319, 0.366],
  tea: [0.0338, 0.0361, 0.497, 0.563],
  teru: [0.0276, 0.0442, 0.504, 0.96],
  thirteen: [0.0346, 0.0353, 0.426, 0.793],
  ticket: [0.041, 0.0287, 0.237, 0.289],
  umbrella: [0.0377, 0.0323, 0.414, 0.158],
  whistle: [0.041, 0.025, 0.346, 0.348],
};

/** One unit of the shelf, everything as a part of its picture: each place's left, top and size, and the line its figure stands on. */
export const SHELF = {
  metres: 0.331, ratio: 1.524, cols: 5, rows: 3,
  cell: [0.1813, 0.2731],
  left: [0.0287, 0.219, 0.4094, 0.5997, 0.79],
  top: [0.088, 0.386, 0.684],
  foot: [0.3404, 0.6384, 0.9364],
};
