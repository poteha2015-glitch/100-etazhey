/* Apartment and landing furnishings. Local units are metres, +Z faces the room. */
(() => {
  'use strict';
  const brass = '#c9a264', walnut = '#603a27', darkWood = '#39261e';

  // Stitch corresponding edges of two profiles, including the closing edge.
  function band(m, a, b, color, glow = 0) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      m.face([a[i], a[j], b[j], b[i]], color, glow);
    }
  }

  function rounded(x, y, z, w, d, bevel, angle = 0) {
    const u = w / 2, v = d / 2, s = Math.sin(angle), c = Math.cos(angle), b = bevel;
    return [[b-u,v],[u-b,v],[u,v-b],[u,b-v],[u-b,-v],[b-u,-v],[-u,b-v],[-u,v-b]]
      .map(([i,k]) => [x + i*c - k*s, y, z + i*s + k*c]);
  }

  function slab(m, x, y, z, w, h, d, bevel, color, angle = 0) {
    m.loft([rounded(x,y-h/2,z,w,d,bevel,angle), rounded(x,y+h/2,z,w,d,bevel,angle)],color);
  }

  function tv(m) {
    // Splayed feet, console shelf, veneered case and slotted back panel.
    for (const x of [-1,1]) for (const z of [-1,1]) {
      m.tube([[x*.45,.003,z*.235],[x*.444,.047,z*.232],[x*.395,.26,z*.19]],
        [.019,.024,.044], darkWood, 5);
    }
    slab(m, 0,.266,0, 1.12,.075,.63,.03, walnut);
    m.box([0,.288,.314], [1.052,.012,.006], brass);
    slab(m, 0,.72,0, 1.032,.85,.568,.036, '#7b4a2d');
    m.box([0,.713,-.289], [.887,.653,.062], '#342e24');
    for (let j = 0; j < 7; j++) {
      const y = .984-j*.033;
      m.face([[-.36,y,-.322],[.36,y,-.322],[.36,y-.016,-.322],[-.36,y-.016,-.322]], '#151916');
      for (const x of [-.517,.517]) {
        const vent = [[x,y,-.19],[x,y,.089],[x,y-.014,.089],[x,y-.014,-.19]];
        m.face(x < 0 ? vent.reverse() : vent, '#452b1f');
      }
    }
    for (let j = 0; j < 18; j++) {
      const x = -.317 + j*.036;
      m.face([[x,1.146,.05],[x+.017,1.146,.05],[x+.017,1.146,-.194],[x,1.146,-.194]], '#4e3222');
    }
    m.box([0,.72,.28], [.955,.759,.057], '#302b21');
    m.box([.369,.72,.309], [.176,.722,.027], '#a3906a');

    // Octagonal CRT glass with nested metal and rubber lips.
    const bezel = (w,h,b,z) => rounded(-.092,z,-.73,w,h,b).map(([x,y,d]) => [x,-d,y]);
    const rim = bezel(.715,.637,.067,.308);
    band(m, rim, bezel(.683,.605,.085,.337), '#b0a284');
    band(m, bezel(.683,.605,.085,.337), bezel(.65,.576,.081,.345), '#1a2420');
    m.face(bezel(.65,.576,.081,.345), '#91b5aa', .89);

    // Flat phosphor details are layered just above the glass, like a broadcast.
    function ink(z, color, points) {
      m.face(points.map(([x,y]) => [x,y,z]), color, .96);
    }
    function bar(x,y,w,h,z,color) {
      ink(z, color, [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
    }
    for (let j = 0; j < 10; j++) {
      bar(-.392+j*.061,.565,.056,.11+Math.sin(j*3.5)*.069,.346,'#688e87');
    }
    for (let j = 0; j < 3; j++) bar(-.35,.93-j*.034,.088+j*.022,.015,.347,'#c4d2b7');
    // Anchor, collar and lapels.
    ink(.348,'#2c5357',[[-.28,.563],[.09,.563],[.064,.709],[-.034,.761],[-.142,.761],[-.246,.706]]);
    ink(.349,'#dae4c8',[[-.088,.585],[-.018,.761],[-.162,.761]]);
    ink(.350,'#4c5853',[[-.088,.625],[-.069,.731],[-.088,.746],[-.106,.731]]);
    ink(.351,'#c8c6a9',[[-.11,.743],[-.07,.743],[-.015,.82],[-.021,.916],[-.161,.916],[-.167,.82]]);
    ink(.352,'#284448',[[-.174,.843],[-.084,.923],[-.078,.963],[-.154,.95],[-.182,.905]]);
    ink(.352,'#284448',[[-.08,.917],[-.012,.857],[-.004,.923],[-.078,.963]]);
    for (const x of [-.14,-.074]) bar(x,.847,.034,.009,.353,'#59655e');
    bar(-.114,.789,.045,.009,.353,'#796756');
    bar(-.39,.511,.596,.116,.354,'#204649');
    bar(-.362,.617,.536,.009,.355,'#ddca88');
    m.text('НОВОСТИ',[-.092,.565,.356],.068,'#e1edde',1);
    for (let y = .661; y < .985; y += .031) bar(-.378,y,.57,.003,.357,'#80a09a');

    for (const y of [.975,.806]) {
      m.tube([[.366,y,.32],[.366,y,.354],[.366,y,.365]],[.071,.066,.052],'#262822',12);
      m.box([.366,y+.025,.366], [.009,.052,.003], '#e7d6a1');
    }
    for (let i = 0; i < 9; i++) bar(.309,.46+i*.026,.119,.012,.324,'#2b302b');
    bar(.397,.404,.027,.014,.324,'#f59657');
  }

  function bag(m) {
    // Rotating the cross-sections as the bag narrows gathers the plastic at its knot.
    function pleats(y,r,x,twist,wrinkle) {
      return Array.from({length: 18}, (_, i) => {
        const a = i * Math.PI / 9 + twist;
        const radius = r * (1 + Math.sin(i*7.4)*.068 - (i%2)*wrinkle);
        return [x + Math.sin(a)*radius, y + r*.04*Math.sin(i*5.3), Math.cos(a)*radius*.88];
      });
    }
    const rings = [pleats(.007,.161,0,0,.03), pleats(.094,.247,0,.04,.06),
      pleats(.287,.231,.006,.12,.08), pleats(.431,.151,.02,.2,.24),
      pleats(.54,.048,.045,.46,.39)];
    const shades = ['#24312d','#526159','#344740','#293733','#1a2927','#445750'];
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k-1], b = rings[k];
      for (let i = 0; i < a.length; i++) {
        const j = (i+1) % a.length;
        m.face([a[i],a[j],b[i]], shades[i%6]);
        m.face([a[j],b[j],b[i]], shades[(i+(k%2 ? 2 : 4))%6]);
      }
    }
    m.face(rings[0].reverse(), '#182222');
    m.lathe([[.523,.05,.046,.044],[.544,.05,.046,.044]], '#d5ab61',10);
    for (const side of [-1,1]) {
      const x = .044 + side*.093;
      m.tube([[.044,.537,0],[x,.586,.012],[x+side*.021,.623,-.012],
        [x-side*.012,.633,-.038],[.044,.548,-.019]], [.026,.021,.022,.021,.017], '#3a4b41',6);
      m.tube([[.044,.534,.03],[.046 + side*.043,.505,.079],[.044 + side*.048,.431,.149]],
        [.008,.011,.008], '#c89c55',4);
    }
  }

  function bin(m) {
    const olive = '#486654', enamel = '#708673';
    const bottom = rounded(0,.067,0,.55,.49,.041);
    const shoulder = rounded(0,.966,0,.695,.63,.055);
    band(m, bottom, shoulder, olive);
    m.face(bottom.reverse(), '#283c30');
    slab(m,0,.047,0,.585,.094,.544,.053,'#273b32');
    for (const sign of [-1,1]) {
      for (const x of [-.225,-.155,.155,.225]) {
        m.tube([[x*.82,.156,sign*.251],[x,.937,sign*.314]],.018,enamel,4);
      }
      m.box([sign*.346,.947,0],[.088,.091,.268], '#35483b');
      m.box([sign*.369,.971,0],[.044,.035,.267], enamel);
    }
    // Rolled rim and recessed, tapering inner wall.
    const lip = rounded(0,1.10,0,.762,.70,.065);
    const inside = rounded(0,1.10,0,.663,.6,.05);
    const base = rounded(0,.69,0,.57,.507,.035);
    band(m, shoulder, rounded(0,1,0,.762,.70,.065), '#324739');
    band(m, rounded(0,1,0,.762,.70,.065), lip, olive);
    band(m, lip, inside, '#95a28a');
    band(m, inside, base, '#253b30');
    m.face(base, '#101e1c');
    m.box([0,.685,.303],[.291,.239,.038], '#bfbea0');
    m.text('БЫТ',[0,.735,.324],.074,'#374436');
    m.text('ОТХОДЫ',[0,.642,.324],.051,'#374436');
  }

  function lamp(m) {
    m.lathe([[0,.217],[.044,.217],[.069,.188],[.08,.132],[.114,.121],[.17,.052]],
      '#50402b',12);
    m.lathe([[.067,.191],[.079,.191]],brass,10);
    m.lathe([[.154,.041],[.205,.049],[.25,.032],[1.477,.024],[1.518,.041],[1.62,.052]],
      '#705438',8);
    m.lathe([[1.459,.042],[1.484,.045],[1.492,.034]],brass,8);
    m.ellipsoid([0,1.7,0],[.085,.115,.085],'#fff4c9',8,5,1);
    for (const sign of [-1,1]) {
      m.tube([[0,1.601,0],[sign*.331,1.575,0]],.006,walnut,4);
    }
    m.tube([[0,1.683,0],[.168,1.65,.079],[.168,1.35,.079]],.006,brass,4);
    m.lathe([[1.303,.011,.011,.168,.079],[1.32,.022,.022,.168,.079],
      [1.367,.012,.012,.168,.079]], '#c69857',6);

    // Pleated fabric with bias binding and more light near the lower hem.
    function pleats(y,r) {
      return Array.from({length: 32}, (_,i) => {
        const a = i * Math.PI / 16, d = r - .022*(i%2);
        return [Math.sin(a)*d,y,Math.cos(a)*d];
      });
    }
    const rings = [pleats(1.561,.342),pleats(1.593,.34),pleats(1.89,.267),
      pleats(2.134,.2),pleats(2.158,.2)];
    const fabric = ['#ebc578','#ffe7a4','#c69b58','#e0be78'];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 32; j++) {
        const k = (j+1)%32, a = rings[i], b = rings[i+1];
        const trim = i === 0 || i === 3;
        const color = trim ? '#8a5933' : fabric[(i-1)*2+j%2];
        m.face([a[j],a[k],b[k],b[j]],color,trim ? .25 : .76);
      }
    }
  }

  function plant(m) {
    m.lathe([[0,.145],[.036,.145],[.043,.133],[.303,.18]],'#9e6241',12);
    m.lathe([[.25,.193],[.303,.193],[.327,.18]],'#c78255',12);
    m.lathe([[.226,.18],[.238,.181]],'#744a35',12);
    m.lathe([[.326,.154],[.329,.154]],'#3a3023',12);
    const trunk = [[0,.327,0],[.034,.63,-.023],[-.035,.887,.021],[.005,1.105,0]];
    m.tube(trunk,[.028,.021,.015,.006],'#5a552f',6);

    // Spiral phyllotaxis. Each leaf has a raised midrib and two folded halves.
    for (let i = 0; i < 15; i++) {
      const t = i / 5, k = Math.floor(t), f = t - k;
      const [x,y,z] = trunk[k].map((v,j) => v + (trunk[k+1][j]-v)*f);
      const angle = 2.4*i + .2, c = Math.cos(angle), s = Math.sin(angle);
      const size = 1 - .41 * f * (k/2);
      const tip = .358 + .031*Math.sin(i);
      const rise = .01 + i*.011;
      const point = (r,h,w=0) => [x + (r*c+w*s)*size, y + h*size, z + (r*s-w*c)*size];
      const start = point(.1,.092), end = point(tip,rise);
      m.tube([[x,y,z],start],[.011,.005],'#737342',4);
      const a = point(.175,.127), b = point(.27,.118+rise*.37);
      for (const sign of [-1,1]) {
        const color = (sign < 0 ? ['#6b8641','#829047','#667039'] : ['#43572c','#526b37','#384e2b'])[i%3];
        const left = point(.159,.09,.069*sign);
        const right = point(.269,.081+rise*.31,.078*sign);
        const blade = [[start,left,a],[a,left,right,b],[b,right,end]];
        for (const face of blade) m.face(sign === 1 ? face.reverse() : face, color);
      }
    }
  }

  function bed(m) {
    for (const x of [-.832,.832]) {
      m.box([x,.403,-.837],[.099,.806,.095],walnut);
      m.box([x,.805,-.837],[.114,.042,.113], brass);
      m.box([x,.17,.756],[.087,.34,.087],darkWood);
    }
    m.box([0,.508,-.841],[1.658,.567,.067], '#70462f');
    m.box([0,.553,-.803],[1.456,.365,.027],walnut);
    m.box([0,.751,-.801],[1.506,.015,.026],brass);
    m.box([0,.24,.02],[1.728,.151,1.639],walnut);
    slab(m,0,.392,.018,1.704,.168,1.637,.064,'#cdc2a3');

    // Unevenly stuffed pillows, offset in plan and sagging near the centres.
    for (const side of [-1,1]) {
      const x = .393*side, z = -.541+side*.022, angle = side === 1 ? .116 : -.053;
      const hem = rounded(x,.551,z,.738,.417,.067,angle);
      const edge = rounded(x,.629,z,.604,.32,.053,angle);
      band(m,rounded(x,.466,z,.66,.346,.065,angle),hem,'#c7bca0');
      band(m,hem,edge,'#e1d6b7');
      band(m,edge,rounded(x,.605,z,.36,.19,.04,angle),'#dbcfac');
      m.face(rounded(x,.605,z,.36,.19,.04,angle),'#d0c4a4');
    }

    // One continuous striped throw, folded over the top and cascading off three edges.
    const rows = [
      [-.391,.49,'#b3a581'],[-.35,.591,'#d7cba8'],[-.24,.586,'#baa680'],
      [-.214,.561,'#747752'],[-.17,.515,'#888663'],[.129,.534,'#676e50'],
      [.151,.534,'#a5a17b'],[.18,.534,'#666c4d'],[.205,.533,'#838567'],
      [.612,.519,'#596349'],[.647,.517,'#bfb18c'],[.696,.509,'#5e6447'],
      [.721,.51,'#84825e'],[.831,.506,'#79775b'],[.872,.445,'#6f6b50'],
      [.884,.253,'#50573e'],[.881,.209,'#b7a481'],[.882,.19],
    ];
    let previous;
    for (let k = 0; k < rows.length; k++) {
      const [z,y] = rows[k];
      const row = [-.898,-.881,-.854,-.647,-.51,-.296,-.207,-.047,.209,.414,.52,.755,.855,.878,.89]
        .map((x,i) => {
          const sag = Math.max(0,Math.abs(x)-.855);
          const fold = .016*Math.sin(2.94*i+z*2) + .008*Math.sin(5.2*i);
          return [x, y + fold - sag*3.85, z + .032*Math.sin(x*5+.4)*(1-k/rows.length)];
        });
      if (previous) for (let j = 1; j < row.length; j++) {
        m.face([previous[j-1],row[j-1],row[j],previous[j]],rows[k-1][2]);
      }
      previous = row;
    }
  }

  function table(m) {
    for (const x of [-.52,.52]) for (const z of [-.254,.254]) {
      m.box([x,.362,z],[.072,.724,.072],walnut);
      m.box([x,.057,z],[.077,.114,.077],darkWood);
    }
    m.box([0,.751,0],[1.12,.154,.567],darkWood);
    for (const x of [-.257,.257]) {
      m.box([x,.752,.294],[.496,.136,.028], '#885134');
      m.tube([[x,.751,.307],[x,.751,.326],[x,.751,.334]],[.015,.028,.022],brass,8);
    }
    slab(m,0,.832,0,1.18,.047,.618,.03,walnut);
    slab(m,0,.87,0,1.24,.04,.68,.038,'#a1784e');

    function book(x,y,z,angle,color) {
      for (const dy of [0,.047]) slab(m,x,y+dy,z,.322,.009,.399,.007,color,angle);
      slab(m,x,y+.023,z,.31,.039,.384,.006,'#d9c99f',angle);
    }
    book(-.345,.895,-.026,-.09,'#424d3e');
    book(-.297,.951,-.05,.152,'#813f2e');

    // Porcelain cup, saucer, tea and a rim of dark glaze.
    const x = .306, z = -.058;
    const dish = (profile,color) => m.lathe(profile.map(([y,r]) => [y,r,r,x,z]),color,12);
    dish([[.89,.083],[.908,.128],[.916,.132]],'#d3c9a9');
    dish([[.916,.056],[.945,.065],[1.046,.075],[1.046,.066],[1.029,.064]],'#e5debd');
    dish([[1.011,.073],[1.022,.075]],'#4e6f67');
    m.face(Array.from({length: 12}, (_,i) => {
      const angle = i*Math.PI/6;
      return [x+.064*Math.cos(angle),1.03,z-.064*Math.sin(angle)];
    }), '#543823');
    m.tube([[x+.061,1.025,z],[x+.105,1.024,z],[x+.128,1.002,z],
      [x+.118,.952,z],[x+.056,.94,z]],.011,'#e5debd',5);
  }

  globalThis.Hotel3D.furniture = { tv, bag, bin, lamp, plant, bed, table };
})();
