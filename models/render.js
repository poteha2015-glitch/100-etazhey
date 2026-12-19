// A transparent software 3D pass shared by the two Canvas 2D corridor renderers.
// The ray caster already knows the distance to the wall in every screen column.
(() => {
  'use strict';
  const api = globalThis.Hotel3D;
  const NEAR = .045;
  const IDENTITY = [1,0,0, 0,1,0, 0,0,1];
  function rotation([x,y,z]) {
    const a=Math.cos(x), b=Math.sin(x), c=Math.cos(y), d=Math.sin(y), e=Math.cos(z), f=Math.sin(z);
    return [c*e,b*d*e-a*f,a*d*e+b*f, c*f,b*d*f+a*e,a*d*f-b*e, -d,b*c,a*c];
  }

  // Clip before dividing by depth. This keeps handles and limbs in place as the
  // camera crosses their plane. Only triangles straddling the near plane use it.
  function clip(points) {
    const out = [];
    let a = points.at(-1);
    for (const b of points) {
      if ((a[2] >= NEAR) !== (b[2] >= NEAR)) {
        const t = (NEAR-a[2]) / (b[2]-a[2]);
        out.push([a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]), NEAR]);
      }
      if (b[2] >= NEAR) out.push(b);
      a = b;
    }
    return out;
  }

  class Layer {
    constructor(canvas = document.createElement('canvas')) {
      this.canvas = canvas;
      this.ctx = this.canvas.getContext('2d');
      this.vertices = new Float32Array(0);
    }
    begin(ctx, player, focal, horizon, eye, walls, palette, light, time, calm) {
      const w = ctx.canvas.width, h = ctx.canvas.height;
      if (w !== this.w || h !== this.h) {
        this.w = this.canvas.width = w;
        this.h = this.canvas.height = h;
        this.image = this.ctx.createImageData(w,h);
        this.pixels = new Uint32Array(this.image.data.buffer);
        this.depth = new Float32Array(w*h);
        this.wall = new Float32Array(w);
      }
      this.target = ctx;
      this.pixels.fill(0);
      this.depth.fill(0);
      for (let x=0; x<w; x++) this.wall[x]=1/walls[x];
      this.player=player;
      this.ca=Math.cos(player.angle);
      this.sa=Math.sin(player.angle);
      this.focal=focal;
      this.horizon=horizon;
      this.eye=eye;
      this.palette=palette;
      this.light=light;
      this.time=time;
      this.calm=calm;
      this.empty=true;
    }
    end() {
      if (this.empty) return;
      this.ctx.putImageData(this.image,0,0);
      this.target.drawImage(this.canvas,0,0);
    }
    draw(o) {
      const dx=o.x-this.player.x, dy=o.y-this.player.y;
      const x=dy*this.ca-dx*this.sa, z=dx*this.ca+dy*this.sa;
      const scale=o.scale ?? 1, monster=o.type==='shadow'||o.type==='entity';
      const model=api.model(o.type,o.variant);
      const radius=model.radius*scale*(monster ? 1.25 : 1);
      const slope=this.w/(2*this.focal);
      if (z+radius<=NEAR || Math.abs(x)>slope*z+radius*Math.hypot(slope,1)) return;
      // Reject fully occluded models conservatively. Per-pixel tests still
      // handle partly hidden objects, including those crossing a doorway.
      const left = this.w/2 + this.focal*(x-radius)/Math.max(NEAR, x>radius ? z+radius : z-radius);
      const right = this.w/2 + this.focal*(x+radius)/Math.max(NEAR, x < -radius ? z+radius : z-radius);
      let visible=false;
      for (let i=Math.max(0,Math.floor(left)); i<Math.min(this.w,right); i++) {
        if ((z-radius)*this.wall[i]<1) { visible=true; break; }
      }
      if (!visible) return;

      this.empty=false;
      const yaw=(o.yaw || 0)-this.player.angle;
      const c=Math.cos(yaw), s=Math.sin(yaw);
      if (o.shadow) this.contact(x,z,c,s,o.shadow[0],o.shadow[1]);
      const fog=Math.exp(-Math.max(0,z)/(this.palette.range*1.35));
      for (const part of model.parts) {
        const pose = monster && !this.calm ? api.poseShadow(o.variant||0,part.name,this.time,o.moving) : null;
        this.part(part,pose,c,s,scale,x,(o.base||0)-this.eye,z,fog);
      }
    }
    // Project a soft footprint onto the floor, clipped against the same walls.
    contact(x,z,c,s,rx,rz) {
      const r=Math.max(rx,rz), {w,h,horizon,focal,eye}=this;
      const y0=Math.max(0, Math.ceil(horizon + focal*eye/(z+r)-.5));
      const y1=Math.min(h, Math.ceil(horizon + focal*eye/Math.max(NEAR,z-r)-.5));
      for (let j=y0; j<y1; j++) {
        const d=focal*eye/(j+.5-horizon);
        const a=Math.max(0,Math.floor(w/2+(x-r)*focal/d));
        const b=Math.min(w,Math.ceil(w/2+(x+r)*focal/d));
        for (let i=a; i<b; i++) {
          const k=j*w+i;
          if (d*this.wall[i] >= 1 || this.depth[k] !== 0) continue;
          const u=(i+.5-w/2)*d/focal-x, v=d-z;
          const falloff=1-((-c*u+s*v)/rx)**2-((s*u+c*v)/rz)**2;
          if (falloff>0) this.pixels[k]=Math.max(this.pixels[k],(falloff*falloff*158 << 24)>>>0);
        }
      }
    }
    part(p,pose,c,s,scale,x,y,z,fog) {
      const rot=pose ? rotation(pose) : IDENTITY;
      const [px,py,pz]=p.pivot;
      const [a,b,d,e,f,g,h,i,j]=rot;
      // Model-space rotation about the joint, followed by yaw into camera space.
      const m0=-c*a+s*h, m1=-c*b+s*i, m2=-c*d+s*j;
      const m6=s*a+c*h, m7=s*b+c*i, m8=s*d+c*j;
      const tx=px+(pose?.[3]||0), ty=py+(pose?.[4]||0), tz=pz+(pose?.[5]||0);
      x+=scale*(-c*tx+s*tz);
      y+=scale*ty;
      z+=scale*(s*tx+c*tz);
      const {positions,indices,colors,normals,glow}=p;
      if (this.vertices.length<positions.length*2) this.vertices=new Float32Array(positions.length*2);
      const v=this.vertices;
      for (let k=0; k<positions.length; k+=3) {
        const u=(positions[k]-px)*scale, w=(positions[k+1]-py)*scale, t=(positions[k+2]-pz)*scale;
        const X=x+m0*u+m1*w+m2*t, Y=y+e*u+f*w+g*t, Z=z+m6*u+m7*w+m8*t;
        const n=k*2;
        v[n]=X; v[n+1]=Y; v[n+2]=Z;
        if (Z>=NEAR) {
          v[n+3]=this.w*.5+X*this.focal/Z;
          v[n+4]=this.horizon-Y*this.focal/Z;
          v[n+5]=1/Z;
        }
      }
      const [fr,fg,fb]=this.palette.fog;
      for (let k=0; k<indices.length; k+=3) {
        const A=indices[k]*6, B=indices[k+1]*6, C=indices[k+2]*6;
        if (v[A+2]<NEAR && v[B+2]<NEAR && v[C+2]<NEAR) continue;
        const nx=normals[k],ny=normals[k+1],nz=normals[k+2];
        const X=m0*nx+m1*ny+m2*nz, Y=e*nx+f*ny+g*nz, Z=m6*nx+m7*ny+m8*nz;
        const side=X*v[A]+Y*v[A+1]+Z*v[A+2] > 0 ? -1 : 1;
        const diffuse=Math.max(0,(-.42*X+.72*Y-.55*Z)*side);
        const edge=Math.max(0,(.77*X+.35*Y+.48*Z)*side);
        const rgb=colors[k/3], emit=glow[k/3];
        const visibility=fog+(1-fog)*emit*.8;
        const shade=(.50+.78*diffuse+.30*edge)*this.light;
        const brightness=(shade+(1-shade)*emit)*visibility;
        const red=Math.min(255,(rgb>>16)*brightness+fr*(1-visibility));
        const green=Math.min(255,((rgb>>8)&255)*brightness+fg*(1-visibility));
        const blue=Math.min(255,(rgb&255)*brightness+fb*(1-visibility));
        const color=0xff000000|(blue<<16)|(green<<8)|red;
        if (v[A+2]>=NEAR && v[B+2]>=NEAR && v[C+2]>=NEAR) {
          this.triangle(v[A+3],v[A+4],v[A+5],v[B+3],v[B+4],v[B+5],v[C+3],v[C+4],v[C+5],color);
        } else {
          const poly=clip([A,B,C].map(n=>[v[n],v[n+1],v[n+2]]))
            .map(([u,w,t])=>[this.w/2+u*this.focal/t,this.horizon-w*this.focal/t,1/t]);
          for (let n=2; n<poly.length; n++)
            this.triangle(...poly[0],...poly[n-1],...poly[n],color);
        }
      }
    }

    // Reciprocal depth is linear in screen space. Sample pixel centres with
    // half-open edges, so adjoining triangles share a watertight boundary.
    triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2,color) {
      if (y0>y1) { let t=y0; y0=y1; y1=t; t=x0; x0=x1; x1=t; t=z0; z0=z1; z1=t; }
      if (y1>y2) { let t=y1; y1=y2; y2=t; t=x1; x1=x2; x2=t; t=z1; z1=z2; z2=t; }
      if (y0>y1) { let t=y0; y0=y1; y1=t; t=x0; x0=x1; x1=t; t=z0; z0=z1; z1=t; }
      const top=Math.max(0,Math.ceil(y0-.5)), bottom=Math.min(this.h,Math.ceil(y2-.5));
      if (top>=bottom || Math.max(x0,x1,x2)<.5 || Math.min(x0,x1,x2)>=this.w) return;
      const long=(x2-x0)/(y2-y0), dz=(z2-z0)/(y2-y0);
      const span=x1-x0-(y1-y0)*long;
      if (Math.abs(span)<1e-7) return;
      const step=(z1-z0-(y1-y0)*dz)/span;
      const upper=y1>y0?(x1-x0)/(y1-y0):0, lower=y2>y1?(x2-x1)/(y2-y1):0;
      const {w,depth,wall,pixels}=this;
      for (let row=top; row<bottom; row++) {
        const y=row+.5, l=x0+long*(y-y0), r=y<y1 ? x0+upper*(y-y0) : x1+lower*(y-y1);
        const start=Math.max(0,Math.ceil(Math.min(l,r)-.5));
        const end=Math.min(w,Math.ceil(Math.max(l,r)-.5));
        let z=z0+dz*(y-y0)+(start+.5-l)*step;
        for (let col=start,k=row*w+start; col<end; col++,k++,z+=step) {
          if (z>depth[k] && z>wall[col]) { depth[k]=z; pixels[k]=color; }
        }
      }
    }
  }

  // Infer heading from the positions already available to every client.
  // Never send animation state over the network or include it in a save.
  class Heading {
    track(o,time,calm) {
      const dx=o.x-this.x, dy=o.y-this.y, dt=time-this.time;
      if (!(dt>=0 && dt<.5) || Math.hypot(dx,dy)>1) {
        this.yaw=this.goal=Math.PI;
        this.walkUntil=0;
      } else if (dx*dx+dy*dy>1e-8) {
        this.goal=Math.atan2(dy,dx);
        this.walkUntil=time+.17;
      }
      const diff=this.goal-this.yaw;
      this.yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(calm || !dt ? 1 : Math.min(1,dt*11));
      this.x=o.x; this.y=o.y; this.time=time;
      return {yaw:this.yaw,moving:time<this.walkUntil};
    }
  }
  api.Heading=Heading;
  api.Layer=Layer;
})();
