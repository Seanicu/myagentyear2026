// Archived scene 11. Uses the shared light stage in scripts/cosmos/studio.js.
function ribbon() {
  stars();
  for (let k = 0; k < 3; k++)
    sheet(
      320,
      40,
      (u, v) => {
        // A shared waist and mirrored lobes keep the strands flowing through both edges.
        const a = (u - 0.5) * TAU * 1.28,
          strand = k - 1,
          twist = a * 0.62 + strand * 0.36,
          w = (v - 0.5) * (k === 1 ? 118 : 88);
        return [
          u * 1370 - 145,
          593 + 80 * sin(a) + strand * 66 * cos(a * 0.88) + w * sin(twist),
          -110 + 55 * cos(a) + w * cos(twist) - strand * 32,
        ];
      },
      `
    vec2 g=vec2(u*102.,v*9.);
    float h=hash(floor(g));
    vec3 tint=mix(vec3(.14,.78,1.),vec3(.96,.38,.72),u);
    c=tint*(.11+.75*pow(rim,3.)+1.55*stroke(abs(v-.5)-.492,.004));
    c+=mix(ice,tint,h)*bit(g,h)*(.68+1.9*pow(h,6.));
    c*=smoothstep(.01,.24,u)*smoothstep(.01,.22,1.-u);
    c+=ice*(stroke(fract(v*9.),.021)*.085+.32*pow(noise(g*4.),5.));
    c*=1.7;
    alpha=.86;
  `,
      3 - k,
    );
}
