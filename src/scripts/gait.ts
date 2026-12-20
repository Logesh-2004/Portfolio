// Positions are in hero.png pixels. Positive z points towards the lens.
// A beat is one step. During stance the shoe stays fixed to the floor.
export type Joint = { x: number; y: number; z: number };
type Contact = { beat: number; x: number; z: number };
type Path = { feet: Contact[][]; pelvis: number[]; fromRest: boolean };

export const rest = {
  hipY: 502, kneeY: 704, ankleY: 936, sole: 1003,
  hipX: [290,390], kneeX: [279,368], ankleX: [254,349],
};
export const eye = { x: 326, y: 455 };
export const lens = 1710;
export const toeLength = 82;
export const ankleHeight = rest.sole - rest.ankleY;

export const approach: Path = {
  feet: [
    [
      { beat: 0, x: 302, z: -2584 }, { beat: 2, x: 300, z: -1872 },
      { beat: 4, x: 303, z: -1156 }, { beat: 6, x: 299, z: -450 },
      { beat: 8, x: rest.ankleX[0], z: 0 },
    ],
    [
      { beat: -1, x: 352, z: -2940 }, { beat: 1, x: 350, z: -2228 },
      { beat: 3, x: 353, z: -1512 }, { beat: 5, x: 351, z: -800 },
      { beat: 7, x: 354, z: -155 }, { beat: 9, x: rest.ankleX[1], z: 0 },
    ],
  ],
  pelvis: [-2762,-2406,-2050,-1690,-1334,-978,-625,-300,-72,0],
  fromRest: false,
};

export const portrait: Path = {
  feet: [
    [{ beat: 0, x: rest.ankleX[0], z: 0 }, { beat: 2, x: rest.ankleX[0], z: 445 }],
    [{ beat: -1, x: rest.ankleX[1], z: 0 }, { beat: 1, x: 352, z: 241 }, { beat: 3, x: rest.ankleX[1], z: 445 }],
  ],
  pelvis: [0,104,345,445],
  fromRest: true,
};

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function smooth(a: number, b: number, n: number) {
  const t = clamp((n - a) / (b - a));
  return t*t*(3-2*t);
}

function travel(path: Path, beat: number) {
  // Cubic interpolation keeps velocity continuous over each weight transfer.
  const z = path.pelvis;
  const i = Math.min(Math.floor(beat), z.length - 2);
  const t = clamp(beat - i);
  const entering = i > 0 ? (z[i+1] - z[i-1])/2 : path.fromRest ? 0 : z[1]-z[0];
  const leaving = i+2 < z.length ? (z[i+2] - z[i])/2 : 0;
  return mix(z[i], z[i+1], t*t*(3-2*t)) + t*(1-t)*((1-t)*entering - t*leaving);
}

function foot(contacts: Contact[], beat: number, side: number, z: number, fromRest: boolean) {
  let i = 0;
  while (i+1 < contacts.length && contacts[i+1].beat <= beat) i++;
  const planted = contacts[i];
  const next = contacts[i+1];
  const cycle = beat - planted.beat;
  const flight = next ? smooth(1.15, 2, cycle) : 0;
  const pass = Math.sin(Math.PI*flight);
  // The last, shorter step needs less push. Blend the same heel angle
  // on both sides of a landing so changing support feet is continuous.
  const stride = (a: Contact,b: Contact) => Math.sqrt(clamp((b.z-a.z)/700));
  const energy = next ? stride(planted,next) : 0;
  const landing = i ? stride(contacts[i-1],planted) : fromRest ? 0 : 1;
  const push = smooth(fromRest && !i ? 1 : .88,1.33,cycle)*smooth(1.79,1.33,cycle);
  const heel = energy*smooth(1.69,1.96,cycle) + landing*(1-smooth(0,.23,cycle));
  const roll = .53*push*energy;
  const pitch = roll - .16*heel;
  const clearance = (23*pass + 8*push*pass)*energy;
  const rise = toeLength*Math.sin(roll) + ankleHeight*(Math.cos(roll)-1);
  const advance = ankleHeight*Math.sin(roll) + toeLength*(1-Math.cos(roll));
  const ankle = {
    x: mix(planted.x, next?.x ?? planted.x, flight) + side*7*pass,
    y: rest.ankleY - rise - clearance,
    z: mix(planted.z, next?.z ?? planted.z, flight) - z + advance,
  };
  return { ankle, pitch, clearance, pass };
}

// Project forward onto the plane perpendicular to the hip-to-ankle line.
// The knee flexes towards the viewer as the trailing foot clears the floor.
function knee(hip: Joint, ankle: Joint, i: number, weight: number): Joint {
  const dx = ankle.x - hip.x, dy = ankle.y - hip.y, dz = ankle.z - hip.z;
  const d = Math.hypot(dx,dy,dz);
  const thigh = 206, shin = 233;
  const along = (thigh*thigh - shin*shin + d*d)/(2*d);
  const bend = Math.sqrt(Math.max(0, thigh*thigh - along*along));
  const out = (i*2-1)*.065;
  const dot = (dz + out*dx)/(d*d);
  const fx = out-dx*dot, fy = -dy*dot, fz = 1-dz*dot;
  const lift = bend/Math.hypot(fx,fy,fz);
  return {
    x: mix(rest.kneeX[i], hip.x + along*dx/d + lift*fx, weight),
    y: mix(rest.kneeY, hip.y + along*dy/d + lift*fy, weight),
    z: mix(0, hip.z + along*dz/d + lift*fz, weight),
  };
}

export function poseAt(path: Path, beat: number, strength = 1) {
  const last = path.pelvis.length-1;
  const z = travel(path,beat);
  const weight = strength * (path.fromRest ? smooth(0,.6,beat) : 1) * smooth(last+.32,last-1.27,beat);
  const phase = Math.PI*beat;
  const sway = -Math.sin(phase-.17)*weight;
  const yaw = Math.cos(phase-.09)*weight;
  const support = (1+Math.cos(phase*2-.41))*.5;
  const settle = strength*smooth(last-.2,last+.03,beat)*smooth(last+.42,last+.03,beat);
  // Move out of the asymmetric resting stance onto the support leg.
  const dx = -14*weight + 17*sway;
  const dy = weight*(10+25*support) + 4*settle;
  const legs = path.feet.map((contacts,i) => {
    const side = i*2-1;
    const shoe = foot(contacts,beat,side,z,path.fromRest);
    const hip = { x: rest.hipX[i]+dx, y: rest.hipY+dy-side*5*sway, z: -side*11*yaw };
    return { hip, knee: knee(hip,shoe.ankle,i,weight), ...shoe };
  });
  return { legs, dx, dy, weight, sway, yaw, phase, distance: lens-z };
}
export type Pose = ReturnType<typeof poseAt>;
