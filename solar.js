/* Flat-ground solar geometry. Coordinates are SVG units, north is up. */
(function (root) {
  "use strict";
  const rad = Math.PI / 180, scale = 10;
  const bounds = { x: 20, y: 20, w: 760, h: 380 };
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  function dayOfYear(date) {
    const d = new Date(date + "T12:00:00Z");
    return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
  }
  function sun(latitude, date, minutes) {
    const day = dayOfYear(date);
    const dec = 23.44 * rad * Math.sin(2 * Math.PI * (284 + day) / 365);
    const lat = latitude * rad, hour = (minutes / 60 - 12) * 15 * rad;
    const east = -Math.cos(dec) * Math.sin(hour);
    const north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(hour);
    const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour);
    return { altitude: Math.asin(clamp(up, -1, 1)) / rad,
      azimuth: (Math.atan2(east, north) / rad + 360) % 360, east, north, up };
  }
  function hull(points) {
    const p = points.slice().sort((a,b) => a[0]-b[0] || a[1]-b[1]);
    if (p.length < 3) return p;
    const cross = (o,a,b) => (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const half = arr => { const s=[]; for(const v of arr){while(s.length>=2 && cross(s[s.length-2],s[s.length-1],v)<=0)s.pop();s.push(v);}return s; };
    return half(p).slice(0,-1).concat(half(p.slice().reverse()).slice(0,-1));
  }
  function footprint(o) {
    if(o.type==="seat") return [];
    if(o.type==="building"){
      const w=o.width*scale/2, d=o.depth*scale/2;
      return [[o.x-w,o.y-d],[o.x+w,o.y-d],[o.x+w,o.y+d],[o.x-w,o.y+d]];
    }
    const r=o.radius*scale;
    return Array.from({length:24},(_,i)=>[o.x+r*Math.cos(i*Math.PI/12),o.y+r*Math.sin(i*Math.PI/12)]);
  }
  function shadow(o, s) {
    if(s.up<=0 || o.type==="seat") return [];
    const base=footprint(o);
    // Limit extremely long near-horizon projections to cover the entire canvas.
    const length=Math.min(1800, o.height*scale / Math.max(s.up,0.0001));
    const dx=-s.east*length, dy=s.north*length;
    if(o.type==="tree"){
      // The canopy sits at the top of the trunk.
      return base.map(([x,y])=>[x+dx,y+dy]);
    }
    return hull(base.concat(base.map(([x,y])=>[x+dx,y+dy])));
  }
  function inside(x,y,poly) {
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [xi,yi]=poly[i], [xj,yj]=poly[j];
      if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;
    }
    return hit;
  }
  function report(objects, s) {
    const shadows=objects.map(o=>shadow(o,s)).filter(p=>p.length);
    const solids=objects.filter(o=>o.type!=="seat").map(footprint);
    const shaded=(x,y)=>shadows.some(p=>inside(x,y,p));
    let total=0, shade=0;
    for(let y=bounds.y+4;y<bounds.y+bounds.h;y+=8)for(let x=bounds.x+4;x<bounds.x+bounds.w;x+=8){
      if(solids.some(p=>inside(x,y,p)))continue;
      total++; if(shaded(x,y))shade++;
    }
    const seats=objects.filter(o=>o.type==="seat").map(o=>({id:o.id,shaded:shaded(o.x,o.y)}));
    return { percent:total ? Math.round(100*shade/total) : 0, seats };
  }
  const api={scale,bounds,clamp,dayOfYear,sun,hull,footprint,shadow,inside,report};
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  else root.Solar=api;
})(typeof globalThis!=="undefined" ? globalThis : this);
