#!/usr/bin/env node
/**
 * Lemari Eli: Eli's neck in front of the back of a collar.
 *
 *   node scripts/lemari-neck.mjs && npm run build-lemari
 *
 * A garment drawn or rendered without a body (the VRoid renders, some of the
 * commissioned everyday clothes) shows the inside of its own back through the
 * neckline: a flat panel or collar band across Eli's neck, as if the clothes
 * didn't go round it. On a person that part is behind the neck and chest.
 * This cuts it out of the layer, so base_body's neck and chest show through
 * and the collar's front edges (and the back of the collar beside the neck)
 * stay. Each cut is traced along the garment's own front edges, in
 * base_body's canvas pixels (1240 × 1754, which every file here uses), and
 * applies to all of an item's colourways (same render, other colours).
 *
 * `fill` puts another layer into the cut, under what is left of the garment:
 * the cardigan is worn over the commissioned black tee (Kaos Hitam), whose
 * crew neck then shows in the cardigan's neckline.
 *
 * `kaki` cuts only where Eli's own body is, so a shoe's inside stays around her foot.
 * `garis` redraws an outline (polylines) where a cut made a new edge.
 *
 * Edits assets/lemari/*.png in place and is safe to run again: a file whose
 * cut is already done is left alone. Run it again after re-rendering a VRoid
 * set (scripts/lemari-vroid) or replacing one of these drawings, then check
 * the neck at 1:1. See docs/lemari-eli.md (Leher).
 */

import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(ROOT, 'assets/lemari');
const W = 1240;
const H = 1754;

const colourways = (file, ids) => [file, ...ids.map((id) => `${file}-${id}`)];

const CUTS = [
  {
    // The blouse's stand collar: its grey inside, between the collar's front
    // edges down to the V, and the white top edge of its back across the neck.
    files: ['dress_pinafore-hitam'],
    polys: [[[553, 328], [613, 328], [614, 346], [614, 362], [611, 370], [607, 380], [599, 395], [590, 410], [585, 426], [581, 426], [576, 410], [567, 395], [559, 380], [555, 370], [552, 362], [552, 346]]],
  },
  {
    // The shirt collar's inside, the triangle above the bow.
    files: ['dress_kardigan-peach'],
    polys: [[[553, 330], [614, 330], [614, 342], [611, 349], [588, 382], [583, 386], [578, 382], [556, 349], [553, 342]]],
  },
  {
    // The back of the yukata's collar, between the two collar bands down to
    // where they cross.
    files: ['dress_yukata-biru'],
    polys: [[[553, 330], [609, 330], [609, 342], [608, 344], [599, 368], [584, 390], [582, 393], [579.5, 390], [571, 375], [561.5, 359], [553, 345]]],
  },
  {
    // The square neckline: the beige inside of the top's back, all of it.
    files: ['top_rib-krem'],
    polys: [[[530, 352], [634, 352], [635, 368], [636, 395], [630, 403], [583, 404], [536, 403], [529, 395], [528, 368]]],
  },
  {
    // The inner shirt's collar seen from behind (the grey band) and the hood's
    // back across the neck; the shirt's front and the hood on the shoulders stay.
    files: ['dress_jaket-lavender'],
    polys: [[[553, 334], [613, 334], [613, 349], [617, 351], [617, 362], [609, 366], [583, 367], [557, 366], [550, 362], [550, 351], [553, 349]]],
  },
  {
    // The round collar's inside, the V between its two front edges above the brooch.
    files: colourways('dress_celemek-renda', ['pink', 'lavender', 'mint', 'kuning']),
    polys: [[[553, 348], [613, 348], [616, 357], [586, 389], [583, 391], [580, 389], [551, 357]]],
  },
  {
    // The mandarin collar's inside, between its gold-piped front edges down to
    // the frog closure, with the piping of its back across the neck.
    files: colourways('dress_lolita-cheongsam', ['pink', 'lavender', 'biru-muda', 'kuning', 'merah', 'hitam', 'navy']),
    polys: [[[553, 338], [613, 338], [616, 349], [614, 354], [600, 362], [592.5, 366], [590, 370], [589.5, 384], [576.5, 384], [576.5, 370], [573, 366], [566, 362], [554, 354], [550, 349]]],
  },
  {
    // The cardigan's neckline down to its front edge (traced from the drawn
    // line, one pixel above it), keeping a band of the back of its collar on
    // each shoulder that ends at the neck. The black tee fills it.
    files: ['top_kardigan-krem'],
    fill: 'top_kaos-hitam',
    polys: [[[484, 386], [488, 383], [500, 380], [512, 377], [524, 375], [536, 374], [542, 368], [553, 352], [613, 352], [624, 368], [632, 375], [644, 377], [656, 378], [668, 381], [676, 382], [680, 386], [676, 393], [672, 399], [668, 403], [664, 407], [660, 410], [656, 413], [652, 415], [648, 418], [644, 420], [640, 422], [636, 424], [632, 426], [628, 427], [624, 429], [620, 430], [616, 431], [612, 432], [608, 433], [604, 435], [600, 436], [596, 439], [592, 442], [588, 445], [584, 449], [580, 447], [576, 443], [572, 441], [568, 438], [564, 436], [560, 434], [556, 433], [552, 432], [548, 431], [544, 430], [540, 429], [536, 427], [532, 426], [528, 424], [524, 422], [520, 420], [516, 418], [512, 416], [508, 413], [504, 410], [500, 407], [496, 403], [492, 399], [488, 393], [484, 386]]],
  },
  {
    // Tudung hoodie kucing: bagian dalamnya, supaya wajah dan rambut Eli di dalam tudung kelihatan.
    files: ['top_hoodie-kucing'],
    polys: [[[581.7, 367.5], [567.7, 363.2], [557.6, 358.9], [518.2, 354.6], [511.2, 350.3], [508.8, 346.1], [505.7, 341.8], [503.0, 337.5], [497.9, 333.2], [487.0, 328.9], [482.0, 324.6], [479.6, 320.3], [476.5, 316.1], [473.4, 311.8], [468.3, 307.5], [465.2, 303.6], [463.6, 299.3], [463.6, 295.0], [464.4, 290.7], [464.8, 286.4], [465.6, 282.2], [466.4, 277.9], [467.9, 273.6], [469.5, 269.3], [470.6, 265.0], [471.4, 260.7], [472.2, 256.4], [473.8, 252.1], [474.9, 247.9], [475.7, 243.6], [476.5, 239.7], [478.1, 235.4], [479.2, 231.1], [480.8, 226.8], [482.0, 222.5], [482.7, 218.2], [483.1, 214.0], [483.9, 209.7], [485.5, 205.4], [486.6, 201.1], [488.2, 196.8], [489.7, 192.5], [491.3, 188.2], [493.3, 183.9], [496.0, 179.7], [499.1, 175.8], [502.2, 171.5], [506.1, 167.2], [509.2, 162.9], [513.1, 158.6], [517.4, 154.3], [522.5, 150.0], [527.5, 145.8], [531.8, 141.5], [538.1, 137.2], [543.1, 132.9], [548.2, 128.6], [554.0, 124.3], [561.5, 120.0], [571.2, 116.1], [593.4, 116.1], [604.0, 120.0], [611.4, 124.3], [617.2, 128.6], [622.3, 132.9], [627.3, 137.2], [634.0, 141.5], [637.9, 145.8], [642.9, 150.0], [648.0, 154.3], [652.3, 158.6], [656.2, 162.9], [659.3, 167.2], [662.8, 171.5], [666.3, 175.8], [669.4, 179.7], [672.2, 183.9], [674.1, 188.2], [675.7, 192.5], [677.2, 196.8], [678.8, 201.1], [680.0, 205.4], [681.1, 209.7], [682.3, 214.0], [682.7, 218.2], [683.5, 222.5], [684.6, 226.8], [685.8, 231.1], [687.4, 235.4], [688.5, 239.7], [689.7, 243.6], [690.5, 247.9], [691.6, 252.1], [693.2, 256.4], [693.6, 260.7], [694.8, 265.0], [695.9, 269.3], [697.1, 273.6], [699.1, 277.9], [699.8, 282.2], [700.6, 286.4], [701.0, 290.7], [701.8, 295.0], [701.4, 299.3], [700.2, 303.6], [696.7, 307.5], [692.0, 311.8], [688.5, 316.1], [685.8, 320.3], [683.5, 324.6], [678.4, 328.9], [667.5, 333.2], [662.4, 337.5], [659.3, 341.8], [656.6, 346.1], [654.2, 350.3], [647.6, 354.6], [608.2, 358.9], [597.7, 363.2], [583.7, 367.5]], [[414.2, 329], [415.6, 345], [416.4, 358], [416.4, 364.6], [423.5, 367.8], [432.5, 372.8], [440, 379], [434, 381.6], [428, 389.5], [422.6, 401], [418.6, 412], [414.4, 420], [409.4, 432], [403.4, 446], [399.8, 458], [399, 480], [398.4, 498.4], [360, 480], [360, 330], [400, 318]], [[750.5, 329], [749.1, 345], [748.3, 358], [748.3, 364.6], [741.2, 367.8], [732.2, 372.8], [724.7, 379], [730.7, 381.6], [736.7, 389.5], [742.1, 401], [746.1, 412], [750.3, 420], [755.3, 432], [761.3, 446], [764.9, 458], [765.7, 480], [766.3, 498.4], [804.7, 480], [804.7, 330], [764.7, 318]]],
    // Kain samping tudung (menjuntai sampai dada untuk menutupi rambut) ikut dibuang, jadi tudungnya
    // berhenti di bahu dan rambut Eli terurai di belakangnya; tepi barunya digaris lagi.
    garis: [[[414.8, 326], [415.8, 345], [417, 361]], [[424, 399], [419.6, 411], [415.6, 420.5]], [[749.9, 326], [748.9, 345], [747.7, 361]], [[740.7, 399], [745.1, 411], [749.1, 420.5]]],
  },
  {
    // Gaun kotak navy: bagian dalam kerah belakang, di antara kedua tepi kerah depan.
    files: ['dress_kotak-navy'],
    polys: [[[551, 333], [614, 333], [614.8, 347], [610.6, 353.6], [604.4, 359.8], [596.4, 365.8], [588.6, 369.6], [582.3, 370.4], [576, 369.6], [568.2, 365.8], [560.2, 359.8], [554, 353.6], [549.8, 347]]],
  },
  {
    // Gaun halter hitam: bagian dalam kerah dan tepi belakangnya di depan leher.
    files: ['dress_halter-hitam'],
    polys: [[[578.2, 384.6], [575.5, 382.3], [573.1, 380.0], [571.2, 378.0], [568.9, 375.7], [567.3, 373.7], [565.0, 371.4], [563.4, 369.4], [561.5, 367.1], [559.9, 365.2], [557.9, 362.8], [556.8, 360.9], [555.2, 358.5], [554.0, 356.6], [552.1, 354.2], [550.9, 352.3], [550.5, 350.0], [550.5, 342], [615.8, 342], [614.9, 350.0], [614.9, 352.3], [613.3, 354.2], [611.8, 356.6], [610.6, 358.5], [609.0, 360.9], [607.5, 362.8], [605.9, 365.2], [604.4, 367.1], [602.4, 369.4], [600.8, 371.4], [598.5, 373.7], [596.9, 375.7], [594.6, 378.0], [592.7, 380.0], [590.3, 382.3], [587.6, 384.6]]],
  },
  {
    // Kargo pendek hitam: bagian dalam pinggang belakang, supaya perut Eli yang kelihatan.
    files: ['bottom_kargo-pendek-hitam'],
    polys: [[[486, 664], [679, 664], [680, 675], [658.9, 693.5], [635.7, 702.6], [607.8, 706.8], [580, 707.6], [552.1, 706], [528.9, 701.3], [505.7, 692], [485, 675]]],
  },
  {
    // Bagian belakang rok yang tergambar menjuntai di bawah tepi depannya, dengan lipatan di dalamnya.
    files: ['dress_renda-putih'],
    polys: [[[262, 1390.6], [275, 1391.3], [283, 1390.9], [300, 1391.9], [318, 1391.9], [323, 1389.7], [328, 1387.6], [340, 1389.5], [360, 1393.7], [378, 1397.3], [395, 1400.3], [415, 1401.7], [432, 1402.5], [437, 1403.3], [466, 1393.9], [490, 1391.3], [515, 1389.9], [565, 1391.3], [599.7, 1391.3], [649.7, 1389.9], [674.7, 1391.3], [698.7, 1393.9], [727.7, 1403.3], [732.7, 1402.5], [749.7, 1401.7], [769.7, 1400.3], [786.7, 1397.3], [804.7, 1393.7], [824.7, 1389.5], [836.7, 1387.6], [841.7, 1389.7], [846.7, 1391.9], [864.7, 1391.9], [881.7, 1390.9], [889.7, 1391.3], [902.7, 1390.6], [902.7, 1470], [262, 1470]]],
    garis: [[[436.5, 1402.2], [450, 1398.4], [466.5, 1392.8]], [[728.2, 1402.2], [714.7, 1398.4], [698.2, 1392.8]]],
  },
  {
    // Sisi dalam bagian belakang di bawah karet pinggang, dan di kedua ujung lengan.
    files: ['top_sweater-rajut-krem'],
    polys: [[[439.6, 771], [443, 768.1], [460, 765.7], [478, 762.7], [500, 761.3], [520, 758.9], [545, 755.9], [565, 755.3], [582.3, 753.7], [582.4, 753.7], [599.7, 755.3], [619.7, 755.9], [644.7, 758.9], [664.7, 761.3], [686.7, 762.7], [704.7, 765.7], [721.7, 768.1], [725.1, 771], [725.7, 795], [439, 795]], [[348, 814], [355, 815.3], [359, 816.5], [367, 816.3], [375, 813.7], [382, 819.9], [391, 827.3], [398, 833.3], [404, 834], [404, 844], [348, 844]], [[816.7, 814], [809.7, 815.3], [805.7, 816.5], [797.7, 816.3], [789.7, 813.7], [782.7, 819.9], [773.7, 827.3], [766.7, 833.3], [760.7, 834], [760.7, 844], [816.7, 844]]],
    garis: [[[439.4, 768], [439.4, 772], [438.6, 781]], [[439.4, 770.6], [443, 766.8]], [[351, 813.4], [355, 814.2]], [[398, 832.2], [402, 831.6]], [[725.3, 768], [725.3, 772], [726.1, 781]], [[725.3, 770.6], [721.7, 766.8]], [[813.7, 813.4], [809.7, 814.2]], [[766.7, 832.2], [762.7, 831.6]]],
  },
  {
    // Sisi dalam kedua lubang kaki.
    files: ['bottom_celana-pendek-putih'],
    polys: [[[364, 1008], [380, 1008.5], [393, 1007.5], [405, 1006.5], [420, 1006.5], [440, 1008.5], [470, 1010.1], [500, 1012.1], [530, 1014.5], [555, 1016.5], [565, 1018.5], [571, 1021.5], [580, 1022.5], [580, 1050], [364, 1050]], [[800.7, 1008], [784.7, 1008.5], [771.7, 1007.5], [759.7, 1006.5], [744.7, 1006.5], [724.7, 1008.5], [694.7, 1010.1], [664.7, 1012.1], [634.7, 1014.5], [609.7, 1016.5], [599.7, 1018.5], [593.7, 1021.5], [584.7, 1022.5], [584.7, 1050], [800.7, 1050]]],
    garis: [[[371.2, 1006.5], [380, 1007]], [[570.5, 1019.8], [575.8, 1021]], [[793.5, 1006.5], [784.7, 1007]], [[594.2, 1019.8], [588.9, 1021]]],
  },
  {
    // Bagian dalam sepatu yang tergambar menutupi punggung kaki dan pergelangan.
    files: ['shoes_flat-lancip-putih', 'shoes_flat-lancip-hitam'],
    kaki: true,
    polys: [[[484, 1505], [485, 1533], [490.8, 1537], [490.8, 1555], [492.3, 1570], [496.5, 1582], [502.5, 1593], [508, 1600.5], [511, 1602.8], [514.5, 1600.5], [521.5, 1592], [528, 1579.5], [532.3, 1567], [533.3, 1552], [533.2, 1538], [538, 1533], [541, 1505]], [[680.5, 1505], [679.5, 1533], [673.7, 1537], [673.7, 1555], [672.2, 1570], [668.0, 1582], [662.0, 1593], [656.5, 1600.5], [653.5, 1602.8], [650.0, 1600.5], [643.0, 1592], [636.5, 1579.5], [632.2, 1567], [631.2, 1552], [631.3, 1538], [626.5, 1533], [623.5, 1505]]],
  },
  {
    // Sama, sampai tepi bukaannya.
    files: ['shoes_flat-pita-pink'],
    kaki: true,
    polys: [[[484, 1505], [485, 1548], [483.2, 1560], [483, 1580], [485.3, 1592.5], [490.5, 1600], [497, 1607], [502, 1610.3], [512.5, 1611.2], [522, 1609.5], [528, 1604.7], [533, 1597], [537, 1587], [539, 1573], [539, 1560], [538, 1548], [541, 1505]], [[680.5, 1505], [679.5, 1548], [681.3, 1560], [681.5, 1580], [679.2, 1592.5], [674.0, 1600], [667.5, 1607], [662.5, 1610.3], [652.0, 1611.2], [642.5, 1609.5], [636.5, 1604.7], [631.5, 1597], [627.5, 1587], [625.5, 1573], [625.5, 1560], [626.5, 1548], [623.5, 1505]]],
  },
  {
    // Sama, sampai tepi atas pitanya.
    files: ['shoes_flat-pita-hitam'],
    kaki: true,
    polys: [[[484, 1505], [485.5, 1548], [485.6, 1565], [485.8, 1580], [488.5, 1590.5], [493, 1598], [500, 1599.5], [508, 1603], [516, 1603], [521, 1600.8], [527, 1599.3], [530.5, 1599.3], [535.5, 1592], [537.5, 1580], [537.6, 1560], [537, 1548], [541, 1505]], [[680.5, 1505], [679.0, 1548], [678.9, 1565], [678.7, 1580], [676.0, 1590.5], [671.5, 1598], [664.5, 1599.5], [656.5, 1603], [648.5, 1603], [643.5, 1600.8], [637.5, 1599.3], [634.0, 1599.3], [629.0, 1592], [627.0, 1580], [626.9, 1560], [627.5, 1548], [623.5, 1505]]],
  },
  {
    // Sama, di atas dan di bawah talinya.
    files: ['shoes_loafer-hitam'],
    kaki: true,
    polys: [[[484, 1505], [486, 1532], [491, 1538], [489.8, 1550], [488, 1562.5], [495, 1557.5], [505, 1555], [515, 1554.8], [525, 1556.5], [533, 1560.5], [535.3, 1562], [534.6, 1550], [533.4, 1538], [538, 1532], [541, 1505]], [[487, 1581], [494, 1575.2], [504, 1571.3], [512, 1570.4], [522, 1572], [530.5, 1576.5], [535.5, 1581.5], [535.2, 1586], [533.7, 1594], [529, 1599.5], [521.5, 1602.6], [510, 1602.6], [496, 1600.2], [490.3, 1597], [487.5, 1590]], [[680.5, 1505], [678.5, 1532], [673.5, 1538], [674.7, 1550], [676.5, 1562.5], [669.5, 1557.5], [659.5, 1555], [649.5, 1554.8], [639.5, 1556.5], [631.5, 1560.5], [629.2, 1562], [629.9, 1550], [631.1, 1538], [626.5, 1532], [623.5, 1505]], [[677.5, 1581], [670.5, 1575.2], [660.5, 1571.3], [652.5, 1570.4], [642.5, 1572], [634.0, 1576.5], [629.0, 1581.5], [629.3, 1586], [630.8, 1594], [635.5, 1599.5], [643.0, 1602.6], [654.5, 1602.6], [668.5, 1600.2], [674.2, 1597], [677.0, 1590]]],
  },
  {
    // Sandal: alas dalam yang menutupi pergelangan, punggung kaki, dan jari, di antara talinya.
    files: ['shoes_strap-krem', 'shoes_strap-hitam'],
    kaki: true,
    polys: [[[484, 1505], [484, 1531], [490.5, 1534.5], [496, 1539.5], [511, 1541.3], [522, 1540], [530, 1535.5], [534.5, 1531], [541, 1529], [541, 1505]], [[497.5, 1547.5], [511, 1549], [524, 1547.8], [538, 1570], [538.5, 1583.5], [533.5, 1578.5], [525.5, 1573.5], [515, 1571], [504, 1570.6], [494.5, 1571.7], [486, 1574.7], [480.5, 1580], [482.5, 1570]], [[493.5, 1597], [505, 1596.7], [522, 1599.8], [538.6, 1639.5], [534, 1644.7], [524.5, 1652.3], [512, 1655.3], [490.5, 1651.5], [476, 1641], [470.7, 1631]], [[680.5, 1505], [680.5, 1531], [674.0, 1534.5], [668.5, 1539.5], [653.5, 1541.3], [642.5, 1540], [634.5, 1535.5], [630.0, 1531], [623.5, 1529], [623.5, 1505]], [[667.0, 1547.5], [653.5, 1549], [640.5, 1547.8], [626.5, 1570], [626.0, 1583.5], [631.0, 1578.5], [639.0, 1573.5], [649.5, 1571], [660.5, 1570.6], [670.0, 1571.7], [678.5, 1574.7], [684.0, 1580], [682.0, 1570]], [[671.0, 1597], [659.5, 1596.7], [642.5, 1599.8], [625.9, 1639.5], [630.5, 1644.7], [640.0, 1652.3], [652.5, 1655.3], [674.0, 1651.5], [688.5, 1641], [693.8, 1631]]],
  },
  {
    // Sisi dalam ujung kaki jogger, yang tergambar di atas sepatunya.
    files: ['bottom_jogger-abu'],
    polys: [[[420, 1580], [425.5, 1576.5], [440, 1565.3], [452, 1556.3], [460, 1550.3], [470, 1547.3], [482, 1544.6], [500, 1542.7], [510, 1542.3], [520, 1543.8], [530, 1546.3], [538, 1550.8], [543, 1556.3], [546, 1560.0], [550, 1562], [550, 1605], [420, 1605]], [[745.2, 1580], [739.7, 1576.5], [725.2, 1565.3], [713.2, 1556.3], [705.2, 1550.3], [695.2, 1547.3], [683.2, 1544.6], [665.2, 1542.7], [655.2, 1542.3], [645.2, 1543.8], [635.2, 1546.3], [627.2, 1550.8], [622.2, 1556.3], [619.2, 1560.0], [615.2, 1562], [615.2, 1605], [745.2, 1605]]],
  },
  {
    // Bibir belakang kaus kaki, yang menutupi betisnya.
    files: ['legs_kaus-kaki-putih', 'legs_kaus-kaki-hitam'],
    kaki: true,
    polys: [[[478, 1435], [478, 1445], [482, 1446], [485, 1447.8], [489, 1450.5], [495, 1453.5], [503, 1456], [512, 1457], [520, 1456.8], [528, 1455.5], [531.5, 1453], [533, 1451], [537, 1449], [537, 1435]], [[687.2, 1435], [687.2, 1445], [683.2, 1446], [680.2, 1447.8], [676.2, 1450.5], [670.2, 1453.5], [662.2, 1456], [653.2, 1457], [645.2, 1456.8], [637.2, 1455.5], [633.7, 1453], [632.2, 1451], [628.2, 1449], [628.2, 1435]]],
  },
  {
    // Atasan hanbok: bagian dalam kerah belakang dan tepi putihnya di depan leher.
    // Lalu kedua manset, yang merahnya keluar dari garis di sisi luar.
    files: ['top_hanbok-merah'],
    polys: [
      [[613, 326], [613, 336.5], [614, 341], [614.7, 344], [615.4, 346.8], [617.1, 350.8], [619.6, 354.6], [623, 357.6], [624.9, 359.1], [624.4, 361.5], [621.1, 370.8], [611.1, 395], [599.2, 419.1], [593.3, 430], [592.6, 431.1], [588.5, 429.8], [582.2, 426.3], [576, 421.4], [572.1, 417.8], [566.8, 412.4], [562.2, 407], [560, 403.7], [556.3, 397.5], [550.7, 385.8], [546.5, 376.5], [543, 367.8], [540.1, 359.3], [543, 357.4], [546.4, 354.4], [549, 350.6], [550.7, 346.8], [551.5, 343.8], [552.1, 340.6], [553, 336.4], [553, 326]],
      [[429, 522.6], [432.2, 522.6], [436.8, 524.3], [441.2, 526.5], [445.6, 529], [450.6, 532.1], [454, 534.3], [452, 538], [429, 538]],
      [[737, 522.6], [733.8, 522.6], [729.2, 524.3], [724.8, 526.5], [720.4, 529], [715.4, 532.1], [712, 534.3], [714, 538], [737, 538]],
    ],
    garis: [[[431.2, 521], [431.5, 522.1], [433, 522.1]], [[734.8, 521], [734.5, 522.1], [733, 522.1]]],
  },
  {
    // Rok ekor: bagian dalam pinggang belakang, di depan perut Eli.
    files: ['bottom_rok-ekor-hitam'],
    kaki: true,
    polys: [[[502, 624], [663, 624], [663, 632.5], [660.8, 633.5], [660.1, 634.5], [658.5, 635.5], [652.3, 637.5], [645.3, 638.7], [636.7, 639.8], [624.2, 640.8], [595.4, 642.3], [577.4, 642.5], [540.8, 640.8], [530.7, 639.9], [524.4, 639], [513.5, 636.8], [507.3, 635], [505.7, 634.3], [504.2, 633.1], [502, 633]]],
  },
];

const rgba = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${file}: ${info.width}×${info.height}, expected base_body's ${W}×${H}`);
  return data;
};

/** Coverage of the polygons per pixel, 0..1, anti-aliased. */
const svgGaris = (garis) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g fill="none" stroke="#3b3b40" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${garis.map((g) => `<polyline points="${g.join(' ')}"/>`).join('')}</g></svg>`);

const coverage = async (polys) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${polys.map((p) => `<polygon points="${p.map(([x, y]) => `${x},${y}`).join(' ')}" fill="#fff"/>`).join('')}</svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = data[i * 4 + 3] / 255;
  return m;
};

/** The garment with the cut made (alpha capped by 1 - coverage) and `fill` put under it inside the cut. */
const cut = (garment, m, fill) => {
  const out = Buffer.from(garment);
  for (let i = 0; i < W * H; i++) {
    if (!m[i]) continue;
    const j = i * 4;
    const a = Math.min(garment[j + 3], Math.round(255 * (1 - m[i])));
    out[j + 3] = a;
    if (!fill) continue;
    const ga = a / 255;
    const fa = (fill[j + 3] / 255) * m[i];
    const oa = ga + fa * (1 - ga);
    if (!oa) continue;
    for (let k = 0; k < 3; k++) out[j + k] = Math.round((garment[j + k] * ga + fill[j + k] * fa * (1 - ga)) / oa);
    out[j + 3] = Math.round(oa * 255);
  }
  return out;
};

/** Done before: every pixel fully inside the cut already is what the cut makes it. */
const alreadyCut = (garment, m, fill, tinta) => {
  for (let i = 0; i < W * H; i++) {
    if (m[i] < 1 || tinta?.[i * 4 + 3]) continue; // garis baru memang ada isinya
    const j = i * 4;
    if (!fill) {
      if (garment[j + 3]) return false;
    } else if (fill[j + 3] ? [0, 1, 2, 3].some((k) => Math.abs(garment[j + k] - fill[j + k]) > 1) : garment[j + 3]) {
      return false;
    }
  }
  return true;
};

let changed = 0;
const badan = await rgba(resolve(SRC, 'base_body.png'));
for (const { files, polys, fill: fillFile, garis, kaki } of CUTS) {
  const m = await coverage(polys);
  if (kaki) for (let i = 0; i < W * H; i++) m[i] *= badan[i * 4 + 3] / 255;
  const fill = fillFile ? await rgba(resolve(SRC, `${fillFile}.png`)) : null;
  const tinta = garis && await sharp(svgGaris(garis)).ensureAlpha().raw().toBuffer();
  for (const name of files) {
    const path = resolve(SRC, `${name}.png`);
    if (!existsSync(path)) throw new Error(`missing ${path}`);
    const garment = await rgba(path);
    if (alreadyCut(garment, m, fill, tinta)) {
      console.log(`${name}.png`.padEnd(44), 'already done');
      continue;
    }
    const hasil = sharp(cut(garment, m, fill), { raw: { width: W, height: H, channels: 4 } });
    if (garis) hasil.composite([{ input: svgGaris(garis) }]);
    await hasil.png({ compressionLevel: 9 }).toFile(path);
    console.log(`${name}.png`.padEnd(44), fillFile ? `cut, ${fillFile} put in` : 'cut');
    changed++;
  }
}
// Eli untuk baju bertudung: base_body tanpa ujung rambut yang keluar di samping lengan, di bawah tepi tudung.
{
  const kiri = [[340, 322], [418, 322], [422, 364], [430, 368], [446, 382], [434, 392], [424, 414], [416, 432], [406, 460], [405, 500], [340, 500]];
  const kanan = kiri.map(([x, y]) => [1164.7 - x, y]);
  const tanpaRambut = cut(await rgba(resolve(SRC, 'base_body.png')), await coverage([kiri, kanan]), null);
  await sharp(tanpaRambut, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, 'base_body-tudung.png'));
  // Lengan panjang: hanya ikal di ujung rambut yang dibuang; di samping lengan ia tampak seperti coretan lepas.
  const ikal = [[380, 472], [412, 472], [412, 496], [380, 496]];
  const tanpaIkal = cut(await rgba(resolve(SRC, 'base_body.png')), await coverage([ikal, ikal.map(([x, y]) => [1164.7 - x, y])]), null);
  await sharp(tanpaIkal, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, 'base_body-lengan.png'));
  // Lengan bawah dan tangan saja, digambar lagi di atas rok yang selebar tangannya (`tanganDepan`).
  const lengan = [[300, 640], [480, 640], [470, 680], [436, 745], [418, 800], [410, 860], [405, 960], [300, 960]];
  const tangan = await rgba(resolve(SRC, 'base_body.png'));
  const pakai = await coverage([lengan, lengan.map(([x, y]) => [1164.7 - x, y])]);
  for (let i = 0; i < W * H; i++) tangan[i * 4 + 3] = Math.round(tangan[i * 4 + 3] * pakai[i]);
  await sharp(tangan, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, 'base_body-tangan.png'));
  console.log('base_body-tudung, -lengan, -tangan'.padEnd(44), 'written from base_body');
}

console.log(changed ? `${changed} file(s) changed; now run npm run build-lemari` : 'nothing to do');
