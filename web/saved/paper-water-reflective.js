/* Exact Paper water look saved before the non-reflective Paper water change.
   Easy restore: in web/paper.js set paperWaterLook to "reflective".
   That puts back this saved glassy water, including the boat and duck reflections.
   This file is the exact copy from before the change, and it is not loaded by the skyline.
*/

  function drawWater(ctx, t, reflections, source) {
    const tone = palette();
    const depth = height - ground;
    const wash = ctx.createLinearGradient(0, ground, 0, height);
    wash.addColorStop(0, tone.water[0]);
    wash.addColorStop(0.45, tone.water[1]);
    wash.addColorStop(1, tone.water[1]);
    ctx.fillStyle = wash;
    ctx.fillRect(0, ground, width, depth);
    paintFibre(ctx, 0, ground, width, depth, 0.26);
    if (reflections !== "off" && source) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ground + 1, width, depth);
      ctx.clip();
      const step = reflections === "soft" ? 3 : 2;
      const alpha = reflections === "soft" ? 0.22 : 0.38;
      for (let y = 0; y < depth; y += step) {
        const wobble = reflections === "full" ? Math.sin(y * 0.18 + t * 1.7) * (1.2 + y * 0.03) : 0;
        ctx.globalAlpha = alpha * (1 - y / (depth + 18));
        ctx.drawImage(source, 0, ground - 1 - y, width, 1, wobble, ground + y, width, step + 0.4);
      }
      ctx.restore();
    }
    ctx.fillStyle = tone.sun ? "rgba(255, 248, 236, 0.28)" : "rgba(186, 214, 230, 0.16)";
    for (let i = 0; i < 18; i += 1) {
      const y = ground + 8 + ((i * 17) % Math.max(10, depth - 10));
      const span = 16 + (i % 5) * 10;
      const x = ((i * 97 + t * (14 + (i % 4) * 5)) % (width + span)) - span;
      ctx.globalAlpha = 0.18 + (i % 3) * 0.06;
      ctx.beginPath();
      ctx.ellipse(x, y, span * 0.5, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = tone.shore;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, ground, width, 2);
    ctx.globalAlpha = 1;
  }


/* boat reflection */
      if (reflections !== "off") {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-36, 13, 72, 42);
        ctx.clip();
        ctx.globalAlpha = boat.alpha * (reflections === "soft" ? 0.26 : 0.42);
        const wobble = reflections === "full" ? Math.sin(boat.t * 1.7) * 1.1 : 0;
        ctx.translate(wobble, 13);
        ctx.scale(1, -0.7);
        ctx.translate(0, -13);
        paperSail(ctx, tone, true);
        ctx.restore();
      }
    }

/* duck reflection */
    if (reflections !== "off") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-28, 11, 56, 28);
      ctx.clip();
      ctx.globalAlpha = reflections === "soft" ? 0.26 : 0.42;
      const wobble = reflections === "full" ? Math.sin(duck.phase * 1.7) * 1.1 : 0;
      ctx.translate(wobble, 11);
      ctx.scale(1, -0.68);
      ctx.translate(0, -11);
      duckBody(ctx, duck, tone, front);
      ctx.restore();
    }
