// Fixed fittings and pocket objects, in metres. Painted details sit on the
// front of the mesh, so numbers, inscriptions and scratches turn with it.
(() => {
  'use strict';

  function paint(m, z, points, color, glow = 0) {
    m.face(points.map(([x, y]) => [x, y, z]), color, glow);
  }

  function patch(m, z, x, y, w, h, color, glow = 0) {
    const a = w / 2, b = h / 2;
    paint(m, z, [[x-a,y-b], [x+a,y-b], [x+a,y+b], [x-a,y+b]], color, glow);
  }

  function stroke(m, z, a, b, size, color, glow = 0) {
    const [x,y] = a, [u,v] = b;
    const k = size / (2 * Math.hypot(u-x,v-y)), dx = (v-y)*k, dy = (x-u)*k;
    paint(m, z, [[x+dx,y+dy], [u+dx,v+dy], [u-dx,v-dy], [x-dx,y-dy]], color, glow);
  }

  // Mitred trim, either proud of the surface or recessed around a panel.
  function trim(m, x, y, z, w, h, border, rise, color) {
    const ring = (a,b,d) => [[x-a,y-b,d], [x+a,y-b,d], [x+a,y+b,d], [x-a,y+b,d]];
    const outer = ring(w/2,h/2,z), inner = ring(w/2-border,h/2-border,z+rise);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      m.face([outer[i],outer[j],inner[j],inner[i]],color);
    }
  }

  function stud(m, x, y, z, radius, color, glow = 0) {
    const corners = [];
    for (let i=0; i<8; i++) {
      const t = Math.PI*i/4;
      corners.push([x+radius*Math.cos(t),y+radius*Math.sin(t)]);
    }
    paint(m,z,corners,color,glow);
  }

  // Each occurrence of the mark must be missing its right wall.
  function house(m, x, y, z, size, color, glow = 0) {
    const points = [[.5,.02],[-.48,0],[-.5,.6],[.01,1.04],[.52,.62]];
    for (let i=1; i<points.length; i++) {
      const p = ([a,b]) => [x+a*size,y+b*size];
      stroke(m,z,p(points[i-1]),p(points[i]),size*.065,color,glow);
    }
  }

  function sigil(m) {
    // Split fibres left by repeated passes of the pencil through old paint.
    house(m,.003,.035,.002,.312,'#392b20');
    house(m,-.004,.044,.005,.312,'#ffe7a4',.51);
    const cuts = [
      [-.176,.016,-.167,.237], [-.165,.205,.018,.382], [-.134,.197,.035,.38],
      [-.014,.378,.166,.237], [.023,.346,.131,.246], [-.131,.022,.17,.041],
      [-.142,.061,.071,.061], [-.139,.091,-.147,.253],
    ];
    for (const [x,y,u,v] of cuts) {
      m.face([[x-.003,y,.006],[x+.004,y,.008],[u,v,.012]],'#e9d29b',.28);
    }
    paint(m,.009,[[-.166,.218],[-.146,.23],[-.149,.264],[-.175,.248]],'#7f5634');
    paint(m,.011,[[-.173,.245],[-.149,.264],[-.159,.277]],'#fbe3ad');
  }

  function bolt(m, x, y, z, r) {
    const points = [[-.5,-.05],[-.05,-.05],[-.27,-.52],[.5,.13],[.05,.13],[.26,.52]];
    for (const quad of [[0,1,4,5],[1,2,3,4]]) {
      paint(m,z,quad.map(index => {
        const [a,b] = points[index];
        return [x+a*r*.7*Math.sign(z),y+b*r];
      }),'#f8df85',.57);
    }
  }

  function fuse(m) {
    // Turned brass caps with rolled rims and a ribbed ceramic insulator.
    m.lathe([[.035,.051],[.064,.065],[.071,.065],[.081,.054],
      [.219,.054],[.229,.065],[.236,.065],[.265,.051]],'#e9e2bc',10,.14);
    for (const upper of [false,true]) {
      const profile = pairs => upper ? pairs.map(([y,r])=>[.3-y,r]).reverse() : pairs;
      m.lathe(profile([[0,.04],[.008,.052],[.043,.052],[.05,.061],[.055,.061]]),'#c78f48');
      m.lathe(profile([[.037,.053],[.043,.053]]),'#715535');
      m.lathe(profile([[.05,.062],[.056,.062]]),'#ffe099',10,.24);
      m.lathe(profile([[.086,.055],[.092,.055]]),'#608577');
    }
    for (const side of [-1,1]) {
      m.box([0,.15,side*.048],[.064,.097,.018],'#427364');
      bolt(m,0,.15,side*.058,.078);
    }
  }

  function panel(m, variant) {
    const on = variant === 'on';
    m.box([0,.35,.042],[.55,.7,.084],'#556b60');
    trim(m,0,.35,.084,.55,.7,.018,.014,'#98a493');
    trim(m,0,.35,.098,.514,.664,.029,0,'#798f80');
    trim(m,0,.35,.098,.456,.606,.014,-.01,'#46584b');
    patch(m,.088,0,.35,.428,.578,'#2c3c36');
    for (const x of [-.242,.242]) {
      for (const y of [.034,.666]) {
        stud(m,x,y,.099,.009,'#d8cb9e');
        stroke(m,.1,[x-.005,y-.005],[x+.005,y+.005],.003,'#63583f');
      }
    }
    patch(m,.089,0,.574,.384,.078,'#17261f');
    m.text('ЩИТ 04',[0,.574,.091],.049,'#dfce95',.22);
    // The vacant central holder accepts the same ceramic cartridge as the pickup.
    for (const x of [-.132,0,.132]) {
      m.box([x,.351,.098],[.111,.318,.02],'#17211b');
      for (const y of [.236,.466]) {
        m.box([x,y,.121],[.084,.049,.048],'#ae844d');
        patch(m,.146,x,y,.071,.012,'#f1cb85');
      }
      if (!on && !x) {
        patch(m,.109,x,.35,.079,.151,'#0d1513');
        bolt(m,x,.35,.11,.08);
        continue;
      }
      const plug = (profile, color) =>
        m.lathe(profile.map(([y,r]) => [y,r,r,x,.138]),color,8);
      plug([[.245,.033],[.276,.041],[.286,.035],[.416,.035],[.426,.041],[.457,.033]],'#dbd6b3');
      patch(m,.174,x,.35,.032,.066,'#41645a');
      bolt(m,x,.35,.176,.05);
    }
    for (let i=0; i<4; i++) {
      patch(m,.089,-.077,.097+i*.02,.189,.009,'#141c18');
      patch(m,.09,-.077,.104+i*.02,.189,.004,'#7c9385');
    }
    stud(m,.132,.13,.09,.049,'#151d1a');
    stud(m,.132,.13,.091,.042,'#a48656');
    stud(m,.132,.13,.092,.032,on?'#8cffb0':'#ff964e',.9);
    stud(m,.125,.141,.093,.011,on?'#edffd9':'#ffe6ad',1);
  }

  function note(m, variant) {
    const torn = variant === 'maintenance';
    // The bottom of the sheet curls out from the wall. Keep the text on
    // the flat panels, leaving a gap for the horizontal crease.
    const paper = '#ead9ad';
    m.box([0,.31,.005],[.358,.21,.01],paper);
    m.box([0,.119,.005],[.358,.152,.01],'#decca4');
    for (const [a,b,za,zb,color] of [[.195,.2,.01,.015,'#c7af84'],[.2,.205,.015,.01,'#f8eaca']]) {
      m.face([[-.179,a,za],[.179,a,za],[.179,b,zb],[-.179,b,zb]],color);
    }
    const edge = torn ? [.016,.001,.02,.004,.014,.028,.021,.036] : [0,0,0,0,0,0,.001,.042];
    for (let i=0; i<edge.length-1; i++) {
      const x = -.179+i*.051, u = x+.051;
      m.face([[x,edge[i],.023],[u,edge[i+1],.023],[u,.043,.01],[x,.043,.01]],'#e4cb98');
    }
    if (!torn) {
      m.face([[.127,.001,.023],[.178,.043,.01],[.125,.05,.026]],'#fff0c1');
    }
    m.text(torn?'ТЕХНИКУ':'ПОМНИ',[0,.335,.011],.043,'#51442f');
    for (const [i,length] of [.257,.188,.243,.218,.173].entries()) {
      const x = -.134, y = .289-i*.021-(i>=4?.024:0);
      stroke(m,.011,[x,y],[x+length,y+.002],.005,'#8e7757');
      stroke(m,.012,[x+.05,y+.002],[x+.094,y-.001],.005,'#b09a6e');
    }
    house(m,.001,.055,.013,.112,'#8a4433');
    // Offset strips of yellowed masking tape.
    paint(m,.012,[[-.064,.381],[.066,.392],[.061,.44],[-.067,.429]],'#b49a67');
    paint(m,.013,[[-.064,.406],[.061,.416],[.061,.44],[-.067,.429]],'#c9b57d');
    stroke(m,.014,[-.061,.387],[.062,.397],.002,'#e1cf9d');
  }

  function photo(m) {
    m.box([0,.26,.016],[.46,.52,.032],'#473321');
    trim(m,0,.26,.032,.46,.52,.008,.01,'#ac8253');
    trim(m,0,.26,.042,.444,.504,.017,0,'#614531');
    trim(m,0,.26,.042,.41,.47,.006,.003,'#cfa952');
    trim(m,0,.26,.045,.398,.458,.004,-.01,'#8b6538');
    patch(m,.035,0,.26,.39,.45,'#e5d7af');
    patch(m,.036,0,.291,.35,.343,'#9b9e82');
    // A faded print. The figure in a coat is drawing on the jamb of door 41.
    patch(m,.037,0,.147,.35,.055,'#494c40');
    patch(m,.037,-.039,.306,.237,.312,'#424d44');
    patch(m,.038,-.039,.3,.209,.288,'#72745c');
    for (const y of [.232,.368]) {
      patch(m,.039,-.039,y,.172,.12,'#515643');
      patch(m,.04,-.04,y-.004,.161,.112,'#64644d');
    }
    patch(m,.041,-.039,.372,.088,.054,'#363e34');
    m.text('41',[-.039,.372,.042],.032,'#dcd3ad');
    patch(m,.042,.078,.305,.032,.312,'#c4ba91');
    house(m,.077,.32,.043,.028,'#69473a');
    stud(m,-.101,.293,.041,.009,'#cdaf77');
    // Overlapping facets for the sleeve, pencil, head and coat collar.
    paint(m,.044,[[-.026,.121],[.065,.121],[.055,.25],[-.025,.244]],'#303937');
    paint(m,.045,[[.016,.121],[.06,.121],[.051,.235],[.011,.209]],'#475350');
    paint(m,.046,[[.039,.223],[.064,.204],[.099,.266],[.08,.277]],'#313d3a');
    stroke(m,.047,[.089,.268],[.079,.301],.021,'#515956');
    stroke(m,.048,[.078,.294],[.091,.336],.004,'#322b23');
    stud(m,.078,.299,.049,.012,'#d4b28a');
    stud(m,.017,.273,.045,.037,'#bea580');
    stud(m,.009,.28,.046,.036,'#28312f');
    paint(m,.047,[[-.024,.238],[.034,.217],[.049,.239],[-.014,.253]],'#626659');
    m.text('ВЧЕРА',[0,.078,.037],.032,'#726045');
  }

  function plank(m, y, slope, z, color) {
    const r = .505, h = .066;
    const v = (x,dy,dz) => [x,y+slope*x+dy,z+dz];
    const a = v(-r,-h,0), b = v(r,-h,0), c = v(r,h,0), d = v(-r,h,0);
    m.face([a,b,c,d],color);
    m.face([d,c,v(r,h,-.024),v(-r,h,-.024)],'#c5935d');
    m.face([b,a,v(-r,-h,-.024),v(r,-h,-.024)],'#513826');
    for (const side of [-1,1]) {
      const x = side*r;
      m.face([v(x,h*side,0),v(x,-h*side,0),v(x,-h*side,-.024),v(x,h*side,-.024)],'#745236');
      for (const dy of [-.028,.028]) stud(m,x*.91,y+slope*x*.91+dy,z+.001,.009,'#292822');
    }
    for (let i=-2; i<=2; i++) {
      const [x0,y0] = v(-.39+i*.04,i*.023,0), [x1,y1] = v(.34+i*.063,i*.021,0);
      stroke(m,z+.001,[x0,y0],[x1,y1],.004,i%2?'#b78551':'#755036');
    }
  }

  function elevator(m, variant) {
    const offline = variant === '01';
    m.box([0,1.25,.033],[1.24,2.50,.066],'#29312e');
    // Brushed steel leaves with narrow recessed channels and brass rails.
    for (const side of [-1,1]) {
      const x = .225*side;
      m.box([x,1.105,.075],[.438,2.13,.018],side<0?'#697873':'#5f6e68');
      trim(m,x,1.105,.084,.438,2.13,.015,.01,'#a4a997');
      trim(m,x,1.105,.094,.408,2.1,.008,-.01,'#435249');
      for (let i=0; i<3; i++) {
        const u = (.113+i*.097)*side;
        patch(m,.085,u,1.105,.011,1.88,'#43534e');
        patch(m,.086,u-.006,1.105,.005,1.884,'#99a194');
        for (const dy of [-1,1]) {
          const y = 1.105+dy*(.91+i*.025);
          paint(m,.087,[[u-.021,y],[u,y-.045],[u+.021,y],[u,y+.045]],'#c7a86c');
        }
      }
      patch(m,.086,.057*side,1.105,.012,2.068,'#c0a376');
      const jamb = .533*side;
      m.box([jamb,1.095,.099],[.174,2.19,.066],'#44544c');
      m.box([.465*side,1.095,.136],[.032,2.19,.029],'#ac925e');
      m.box([.602*side,1.095,.135],[.024,2.19,.018],'#778476');
      m.box([jamb,.126,.136],[.174,.252,.02],'#353f3a');
      patch(m,.147,jamb,.236,.163,.01,'#c6af78');
    }
    m.box([0,.019,.106],[.896,.038,.08],'#8b8d7e');
    m.box([0,2.34,.1],[1.24,.32,.068],'#454f46');
    for (const y of [2.209,2.461]) {
      m.box([0,y,.141],[1.24,.024,.021],'#b99b62');
    }
    for (const side of [-1,1]) {
      for (let i=0; i<3; i++) {
        const w = .216-.045*i;
        patch(m,.135,(.301+w/2)*side,2.367-i*.032,w,.011,'#af9462');
      }
    }
    trim(m,0,2.335,.134,.562,.222,.016,.018,'#d2ad6c');
    patch(m,.152,0,2.335,.53,.19,'#101c19');
    m.text(variant||'41',[0,2.335,.154],.122,offline?'#77644a':'#ffe6a0',offline?0:.78);
    paint(m,.154,[[-.22,2.304],[-.143,2.304],[-.181,2.37]],offline?'#594f39':'#eec37d',offline?0:.54);
    paint(m,.154,[[.143,2.37],[.181,2.304],[.22,2.37]],'#564f3c');

    m.box([.54,1.23,.146],[.107,.306,.029],'#252f2c');
    trim(m,.54,1.23,.161,.107,.306,.007,.006,'#b29963');
    patch(m,.162,.54,1.301,.072,.089,'#998e71');
    stud(m,.54,1.164,.164,.035,'#c6a575');
    stud(m,.54,1.164,.165,.027,offline?'#564a37':'#f3d795',offline?0:.47);
    if (offline) {
      plank(m,1.369,.24,.176,'#996e47');
      plank(m,.94,-.21,.183,'#906240');
    }
  }

  globalThis.Hotel3D.clues = {panel, fuse, photo, note, sigil, elevator};
})();
