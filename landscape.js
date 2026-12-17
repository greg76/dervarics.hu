// Coordinates are in the landscape's 1600 × 1000 viewBox.
function landscape() {
    let seed = 31;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const aspect = 1.6 * innerHeight / innerWidth;
    const scale = Math.min(1, 1.34 / aspect);
    for (const id of ['sun', 'house', 'birds']) {
        document.getElementById(id).setAttribute('transform', `scale(${aspect * scale} ${scale})`);
    }

    // Draw each side of a fir as overlapping, ragged boughs.
    function fir(x, y, height) {
        const width = height * (.105 + random() * .085) * aspect;
        let d = 'M-1.5 2L-1 -78H1L1.5 2';
        for (const side of [-1, 1]) {
            d += 'M0 -103';
            for (let i = 1; i <= 24; i++) {
                const tip = side * (i / 24) ** .76 * (65 + random() * 42);
                const level = -98 + i * 3.6;
                d += `L${tip * .52} ${level - 5}`;
                for (let k = 3; k <= 7; k++) {
                    d += `L${Math.round(tip * k / 7)} ${Math.round(level + k - random() * 4)}`;
                }
                d += `L${-side * 2} ${level - 7}`;
            }
            d += 'Z';
        }
        return `<path transform="translate(${x} ${y}) scale(${width / 100} ${height / 100})" d="${d}"/>`;
    }

    function ridge(color, points, roughness, treeSize = 0, haze = 0, clearing = []) {
        let d = 'M0 1000';
        let trees = '';
        let forest = '';
        let nextTree = 0;
        for (let i = 1; i < points.length; i++) {
            const [x0, y0] = points[i - 1];
            const [x1, y1] = points[i];
            for (let x = x0; x < x1; x += 2) {
                const t = (x - x0) / (x1 - x0);
                const slope = roughness > 5 ? t : t * t * (3 - 2 * t);
                const noise = Math.sin(x / 19) + .6 * Math.sin(x / 8) + random() * .7;
                const y = Math.round(y0 + (y1 - y0) * slope + roughness * noise);
                d += `L${x} ${y}`;
                if (treeSize && x >= nextTree) {
                    const h = treeSize * (.25 + random() * .8);
                    const halfWidth = h * .12 * aspect;
                    const [left, right] = clearing;
                    if (!clearing.length || x + 2 * halfWidth <= left || x >= right) {
                        forest += `M${x} ${y + 5}l${halfWidth} -${h + 5}l${halfWidth} ${h + 5}Z`;
                    }
                    nextTree = x + h * .19 * aspect;
                }
            }
        }
        d += `L1600 ${points.at(-1)[1]}V1000Z`;
        if (haze) trees += `<rect y="${haze}" width="1600" height="${940 - haze}" fill="url(#mist)"/>`;
        return `<g fill="${color}"><path d="${d}"/><path d="${forest}"/>${trees}</g>`;
    }

    const towerX = 1450;
    const towerScale = 1.15 * scale;
    const clearingHalfWidth = 26 * aspect * towerScale;
    const tower = `<g transform="translate(${towerX} 525) scale(${aspect * towerScale} ${towerScale})"
        fill="none" stroke="#6c505f" stroke-linecap="round" stroke-linejoin="round">
        <defs>
            <linearGradient id="power-lines" gradientUnits="userSpaceOnUse" x1="12" x2="145">
                <stop stop-color="#6c505f" stop-opacity=".48"/>
                <stop offset="1" stop-color="#6c505f" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="power-lines-far" href="#power-lines" x1="-17"/>
        </defs>
        <path stroke="url(#power-lines)" stroke-width="1.3"
            d="M12 -40 Q72 -15 145 -35 M17 -27 Q76 -3 145 -24"/>
        <path stroke="url(#power-lines-far)" stroke-width="1.3"
            d="M-12 -40 Q62 -7 145 -28 M-17 -27 Q58 5 145 -17"/>
        <path stroke-width="2" d="M-11 0 -5 -30 -4 -44 0 -54 4 -44 5 -30 11 0
            M-12 -40v-3l8 -3h8l8 3v3 M-17 -27v-3l12 -4h10l12 4v3
            M-8 -16H8L-5 -30 M-8 -16 5 -30 M-11 0 8 -16 M11 0 -8 -16"/>
    </g>`;
    document.querySelector('#hills').innerHTML =
        ridge('#eda17d', [[0,490],[350,552],[510,516],[580,539],[830,459],[940,507],[1030,495],[1180,548],[1350,475],[1600,474]], 6) +
        tower +
        ridge('#785568', [[0,623],[395,685],[701,639],[1045,585],[1160,592],[1440,518],[1600,496]],
            2, 14, 545, [towerX - clearingHalfWidth, towerX + clearingHalfWidth]) +
        ridge('#4a485d', [[0,520],[268,561],[598,664],[1030,742],[1600,661]], 2, 24, 575);

    function grove(color, trees) {
        return `<g fill="${color}">${trees.map(args => fir(...args)).join('')}</g>`;
    }
    let near = grove('#1d3340', [[1023,781,80],[1065,765,114],[1100,755,54],[1310,749,83],
        [1342,749,123],[1400,738,78],[1450,725,142],[1490,721,107],[1550,730,205],[1600,724,174]]
        .map(([x,y,h]) => [x,y,h * scale]));
    // Keep both corners just below the ground, even on narrow screens.
    const ground = 747;
    const halfLot = 66 * aspect * scale;
    document.querySelector('#cottage').setAttribute('transform', `translate(1190 ${ground + 3 * scale})`);
    near += ridge('#1d3340', [[0,935],[535,865],[876,800],
        [1190 - halfLot,ground],[1190 + halfLot,ground],[1600,691]], .35);
    near += grove('var(--foreground-edge)', [[0,822,445],[83,799,335],[155,801,489],[246,810,287],[302,840,370],
        [380,837,189],[442,852,231],[510,865,126],[554,863,151],[615,881,92]]
        .map(([x,y,h]) => [x,y,h * Math.sqrt(scale)]));
    near += ridge('var(--foreground-edge)', [[0,753],[253,786],[598,851],[1014,930],[1600,866]], 1, 10);
    document.querySelector('#near').innerHTML = near;
}
landscape();
window.addEventListener('resize', landscape);
