(() => {
  const colors = {
    blue: "#1769aa",
    red: "#c7473a",
    green: "#23845d",
    purple: "#7953a8",
    gold: "#bd7b16",
    gray: "#68737d",
    grid: "#dce2e8"
  };
  let controlId = 0;

  function frame({
    width = 720,
    height = 380,
    xmin,
    xmax,
    ymin,
    ymax,
    xticks,
    yticks,
    xlabel,
    ylabel,
    margin = { left: 60, right: 180, top: 22, bottom: 48 }
  }) {
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const x = value => margin.left + (value - xmin) / (xmax - xmin) * plotWidth;
    const y = value => margin.top + (ymax - value) / (ymax - ymin) * plotHeight;
    const tickLabel = value => Number(value.toFixed(1)).toString();
    let grid = "";

    for (const tick of xticks) {
      grid += `<line class="optimizer-grid" x1="${x(tick)}" y1="${margin.top}" x2="${x(tick)}" y2="${height - margin.bottom}"/>`;
      grid += `<text class="optimizer-tick" x="${x(tick)}" y="${height - margin.bottom + 18}" text-anchor="middle">${tickLabel(tick)}</text>`;
    }
    for (const tick of yticks) {
      grid += `<line class="optimizer-grid" x1="${margin.left}" y1="${y(tick)}" x2="${width - margin.right}" y2="${y(tick)}"/>`;
      grid += `<text class="optimizer-tick" x="${margin.left - 8}" y="${y(tick) + 4}" text-anchor="end">${tickLabel(tick)}</text>`;
    }
    grid += `<line class="optimizer-axis" x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}"/>`;
    grid += `<line class="optimizer-axis" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}"/>`;
    grid += `<text class="optimizer-axis-label" x="${margin.left + plotWidth / 2}" y="${height - 7}" text-anchor="middle">${xlabel}</text>`;
    grid += `<text class="optimizer-axis-label" transform="translate(15 ${margin.top + plotHeight / 2}) rotate(-90)" text-anchor="middle">${ylabel}</text>`;

    return {
      width,
      height,
      x,
      y,
      svg: content => `<svg class="optimizer-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Interactive optimizer illustration; use the controls above to change it.">${grid}${content}</svg>`
    };
  }

  function pathFrom(points, x, y) {
    return points.map((point, index) => `${index ? "L" : "M"}${x(point[0]).toFixed(2)},${y(point[1]).toFixed(2)}`).join(" ");
  }

  function strokePath(points, x, y, color, width = 2.6, dash = "") {
    return `<path d="${pathFrom(points, x, y)}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function point(x, y, color, radius = 4) {
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}" stroke="white" stroke-width="1.3"/>`;
  }

  function legend(plot, items, width = 150) {
    const rowHeight = 21;
    const x = plot.width - width - 22;
    const y = 25;
    const height = 16 + rowHeight * items.length;
    let content = `<g class="optimizer-legend"><rect class="optimizer-legend-surface" x="${x}" y="${y}" width="${width}" height="${height}" rx="7"/>`;
    items.forEach((item, index) => {
      const centerY = y + 8 + rowHeight * index + rowHeight / 2;
      if (item.kind === "dot") {
        content += `<circle cx="${x + 19}" cy="${centerY}" r="4" fill="${item.color}" stroke="white" stroke-width="1"/>`;
      } else {
        content += `<line x1="${x + 10}" y1="${centerY}" x2="${x + 28}" y2="${centerY}" stroke="${item.color}" stroke-width="2.5"${item.dash ? ` stroke-dasharray="${item.dash}"` : ""}/>`;
      }
      content += `<text class="optimizer-legend-label" x="${x + 36}" y="${centerY + 4}">${item.label}</text>`;
    });
    return `${content}</g>`;
  }

  function mount(root, { title, description, controls, render }) {
    root.classList.add("optimizer-demo");
    root.innerHTML = `<div class="optimizer-demo-heading"><h3>${title}</h3><p>${description}</p></div><div class="optimizer-demo-controls"></div><div class="optimizer-demo-chart"></div><p class="optimizer-demo-readout" aria-live="polite"></p>`;
    const controlArea = root.querySelector(".optimizer-demo-controls");
    const chart = root.querySelector(".optimizer-demo-chart");
    const readout = root.querySelector(".optimizer-demo-readout");
    const inputs = {};
    const outputs = {};

    for (const control of controls) {
      const id = `optimizer-control-${++controlId}`;
      const label = document.createElement("label");
      label.className = "optimizer-demo-control";
      label.htmlFor = id;
      label.innerHTML = `<span>${control.label}<output></output></span>`;
      const output = label.querySelector("output");
      let input;
      if (control.options) {
        input = document.createElement("select");
        control.options.forEach(option => {
          const item = document.createElement("option");
          item.value = option.value;
          item.textContent = option.label;
          input.append(item);
        });
      } else {
        input = document.createElement("input");
        input.type = "range";
        input.min = control.min;
        input.max = control.max;
        input.step = control.step;
      }
      input.id = id;
      input.dataset.key = control.key;
      input.value = control.value;
      inputs[control.key] = input;
      outputs[control.key] = output;
      label.append(input);
      controlArea.append(label);
    }

    function update() {
      const values = {};
      controls.forEach(control => {
        const input = inputs[control.key];
        const value = control.options ? input.value : Number(input.value);
        values[control.key] = value;
        outputs[control.key].textContent = control.format ? ` ${control.format(value)}` : "";
      });
      const result = render(values);
      chart.innerHTML = result.chart;
      readout.textContent = result.readout;
    }

    controls.forEach(control => {
      inputs[control.key].addEventListener(control.options ? "change" : "input", update);
    });
    update();
  }

  function quadraticContours(plot, xx, yy, levels) {
    return levels.map(level => {
      const points = Array.from({ length: 121 }, (_, index) => {
        const angle = 2 * Math.PI * index / 120;
        return [Math.sqrt(2 * level / xx) * Math.cos(angle), Math.sqrt(2 * level / yy) * Math.sin(angle)];
      });
      return strokePath(points, plot.x, plot.y, colors.grid, 1.3);
    }).join("");
  }

  const sampleNoise = [
    [0.9, 0.4], [-0.9, -0.4], [0.8, -0.7], [-0.8, 0.7],
    [0.3, 1.0], [-0.3, -1.0], [1.0, -0.2], [-1.0, 0.2],
    [0.6, 0.8], [-0.6, -0.8], [0.9, -0.6], [-0.9, 0.6],
    [0.4, -0.9], [-0.4, 0.9], [0.7, 0.5], [-0.7, -0.5]
  ];

  function gradientPath(mode, batchSize, learningRate) {
    const curvature = [3, 1];
    let theta = [3.2, 3.2];
    const points = [theta];
    for (let step = 0; step < 45; step++) {
      let noise = [0, 0];
      const count = mode === "sgd" ? 1 : mode === "mini" ? batchSize : sampleNoise.length;
      for (let j = 0; j < count; j++) {
        const index = (step * 7 + j * 5) % sampleNoise.length;
        noise[0] += sampleNoise[index][0] / count;
        noise[1] += sampleNoise[index][1] / count;
      }
      const gradient = [curvature[0] * theta[0] + noise[0], curvature[1] * theta[1] + noise[1]];
      theta = [theta[0] - learningRate * gradient[0], theta[1] - learningRate * gradient[1]];
      points.push(theta);
    }
    return points;
  }

  function gradientDemo(root) {
    mount(root, {
      title: "How much data should one update use?",
      description: "Compare exact batch updates with noisy single-example updates and mini-batches. All three follow the same loss surface.",
      controls: [
        { key: "batch", label: "Mini-batch size B", min: 1, max: 16, step: 1, value: 4, format: value => `${value} of 16` },
        { key: "rate", label: "Learning rate η", min: 0.05, max: 0.35, step: 0.01, value: 0.22, format: value => value.toFixed(2) }
      ],
      render: ({ batch, rate }) => {
        const plot = frame({
          width: 720, height: 395, xmin: -4, xmax: 4, ymin: -4, ymax: 4,
          xticks: [-4, -2, 0, 2, 4], yticks: [-4, -2, 0, 2, 4],
          xlabel: "Parameter θ₁", ylabel: "Parameter θ₂"
        });
        let content = quadraticContours(plot, 3, 1, [2, 5, 10, 18]);
        const batchPath = gradientPath("batch", batch, rate);
        const stochasticPath = gradientPath("sgd", batch, rate);
        const miniPath = gradientPath("mini", batch, rate);
        content += strokePath(batchPath, plot.x, plot.y, colors.blue, 2.7);
        content += strokePath(stochasticPath, plot.x, plot.y, colors.red, 2.1);
        content += strokePath(miniPath, plot.x, plot.y, colors.green, 2.4);
        content += point(plot.x(3.2), plot.y(3.2), colors.gray, 5);
        content += legend(plot, [
          { label: "Batch GD (all 16)", color: colors.blue },
          { label: "SGD (one example)", color: colors.red },
          { label: `Mini-batch (B = ${batch})`, color: colors.green },
          { label: "Shared start θ₀", color: colors.gray, kind: "dot" }
        ], 158);
        return {
          chart: plot.svg(content),
          readout: `Batch GD follows the exact average gradient. SGD reacts to one example at a time; averaging B = ${batch} examples makes the mini-batch path less noisy.`
        };
      }
    });
  }

  function momentumPath(method, beta, learningRate) {
    const curvature = [12, 1];
    let theta = [3.2, 3.2];
    let velocity = [0, 0];
    const points = [theta];
    for (let step = 0; step < 65; step++) {
      const lookAhead = method === "nag"
        ? [theta[0] - learningRate * beta * velocity[0], theta[1] - learningRate * beta * velocity[1]]
        : theta;
      const gradient = [curvature[0] * lookAhead[0], curvature[1] * lookAhead[1]];
      velocity = [beta * velocity[0] + gradient[0], beta * velocity[1] + gradient[1]];
      theta = [theta[0] - learningRate * velocity[0], theta[1] - learningRate * velocity[1]];
      points.push(theta);
    }
    return points;
  }

  function momentumDemo(root) {
    mount(root, {
      title: "Momentum smooths the route downhill",
      description: "Compare ordinary gradient descent, classical momentum, and Nesterov's look-ahead gradient in a narrow valley.",
      controls: [
        { key: "beta", label: "Momentum β", min: 0.5, max: 0.98, step: 0.01, value: 0.9, format: value => value.toFixed(2) },
        { key: "rate", label: "Learning rate η", min: 0.02, max: 0.12, step: 0.005, value: 0.07, format: value => value.toFixed(3) }
      ],
      render: ({ beta, rate }) => {
        const plot = frame({
          width: 720, height: 395, xmin: -4, xmax: 4, ymin: -4, ymax: 4,
          xticks: [-4, -2, 0, 2, 4], yticks: [-4, -2, 0, 2, 4],
          xlabel: "Parameter θ₁", ylabel: "Parameter θ₂"
        });
        let content = quadraticContours(plot, 12, 1, [3, 8, 16, 30, 50]);
        const gd = momentumPath("gd", 0, rate);
        const heavyBall = momentumPath("momentum", beta, rate);
        const nag = momentumPath("nag", beta, rate);
        content += strokePath(gd, plot.x, plot.y, colors.gray, 2.2, "5 4");
        content += strokePath(heavyBall, plot.x, plot.y, colors.blue, 2.6);
        content += strokePath(nag, plot.x, plot.y, colors.purple, 2.6);
        content += point(plot.x(3.2), plot.y(3.2), colors.gold, 5);
        content += legend(plot, [
          { label: "Gradient descent", color: colors.gray, dash: "5 4" },
          { label: "Classical momentum", color: colors.blue },
          { label: "Nesterov look-ahead", color: colors.purple },
          { label: "Shared start θ₀", color: colors.gold, kind: "dot" }
        ], 166);
        return {
          chart: plot.svg(content),
          readout: `With β = ${beta.toFixed(2)}, momentum carries useful past direction forward. Nesterov evaluates the gradient at its look-ahead point, so it can brake before overshooting.`
        };
      }
    });
  }

  function adaptiveDemo(root) {
    mount(root, {
      title: "Adaptive optimizers remember gradients differently",
      description: "Each method sees the same gradient stream, including occasional large updates. Compare how its accumulated history changes step sizes.",
      controls: [
        { key: "rho", label: "Moving-average decay ρ", min: 0.5, max: 0.99, step: 0.01, value: 0.9, format: value => value.toFixed(2) },
        { key: "rate", label: "Base learning rate η", min: 0.02, max: 0.4, step: 0.01, value: 0.15, format: value => value.toFixed(2) }
      ],
      render: ({ rho, rate }) => {
        const gradients = Array.from({ length: 48 }, (_, index) => {
          const step = index + 1;
          const baseline = 0.16 * Math.sin(step * 0.74);
          const spike = ({ 8: 1.8, 9: -1.4, 27: 2.1, 28: -1.7, 39: 1.6 })[step] || 0;
          return baseline + spike;
        });
        let accumulated = 0;
        let movingSquare = 0;
        let deltaSquare = 0;
        const adaGrad = [];
        const rmsProp = [];
        const adaDelta = [];
        gradients.forEach((gradient, index) => {
          const square = gradient * gradient;
          accumulated += square;
          movingSquare = rho * movingSquare + (1 - rho) * square;
          const adaUpdate = rate * gradient / Math.sqrt(accumulated + 1e-8);
          const rmsUpdate = rate * gradient / Math.sqrt(movingSquare + 1e-8);
          const delta = -Math.sqrt(deltaSquare + 1e-8) / Math.sqrt(movingSquare + 1e-8) * gradient;
          deltaSquare = rho * deltaSquare + (1 - rho) * delta * delta;
          adaGrad.push([index + 1, Math.abs(adaUpdate)]);
          rmsProp.push([index + 1, Math.abs(rmsUpdate)]);
          adaDelta.push([index + 1, Math.abs(delta)]);
        });
        const maximum = Math.max(...adaGrad.map(point => point[1]), ...rmsProp.map(point => point[1]), ...adaDelta.map(point => point[1])) * 1.12;
        const plot = frame({
          width: 720, height: 375, xmin: 1, xmax: 48, ymin: 0, ymax: maximum,
          xticks: [1, 10, 20, 30, 40, 48], yticks: [0, maximum / 2, maximum],
          xlabel: "Update step", ylabel: "Absolute parameter update |Δθ|"
        });
        let content = strokePath(adaGrad, plot.x, plot.y, colors.blue, 2.6);
        content += strokePath(rmsProp, plot.x, plot.y, colors.green, 2.6);
        content += strokePath(adaDelta, plot.x, plot.y, colors.purple, 2.6);
        for (let i = 0; i < gradients.length; i++) {
          if (Math.abs(gradients[i]) > 1) {
            content += `<line x1="${plot.x(i + 1)}" y1="${plot.y(0)}" x2="${plot.x(i + 1)}" y2="${plot.y(maximum * 0.07)}" stroke="${colors.gold}" stroke-width="3" stroke-linecap="round"/>`;
          }
        }
        content += legend(plot, [
          { label: "AdaGrad", color: colors.blue },
          { label: "RMSprop", color: colors.green },
          { label: "AdaDelta", color: colors.purple },
          { label: "Large gradient", color: colors.gold }
        ], 130);
        return {
          chart: plot.svg(content),
          readout: `AdaGrad's accumulated sum keeps growing; RMSprop forgets older gradients at rate ρ = ${rho.toFixed(2)}. AdaDelta scales each gradient by a running RMS of recent parameter updates.`
        };
      }
    });
  }

  function modernTrajectory(name, settings) {
    let theta = 2.8;
    let firstMoment = 0;
    let secondMoment = 0;
    const points = [[0, theta]];
    let rectification = 0;

    for (let step = 1; step <= 48; step++) {
      const gradient = theta + 0.13 * Math.sin(step * 1.73) + 0.06 * Math.cos(step * 0.49);
      if (name === "lion") {
        const direction = settings.beta1 * firstMoment + (1 - settings.beta1) * gradient;
        theta -= settings.rate * (Math.sign(direction) + settings.decay * theta);
        firstMoment = settings.beta2 * firstMoment + (1 - settings.beta2) * gradient;
      } else {
        firstMoment = settings.beta1 * firstMoment + (1 - settings.beta1) * gradient;
        secondMoment = settings.beta2 * secondMoment + (1 - settings.beta2) * gradient * gradient;
        const mHat = firstMoment / (1 - settings.beta1 ** step);
        const vHat = secondMoment / (1 - settings.beta2 ** step);
        const adaptiveStep = settings.rate * mHat / (Math.sqrt(vHat) + 1e-8);

        if (name === "adam") {
          theta -= adaptiveStep;
        } else if (name === "adamw") {
          theta = (1 - settings.rate * settings.decay) * theta - adaptiveStep;
        } else if (name === "nadam") {
          const lookAheadMoment = settings.beta1 * mHat + (1 - settings.beta1) / (1 - settings.beta1 ** step) * gradient;
          theta -= settings.rate * lookAheadMoment / (Math.sqrt(vHat) + 1e-8);
        } else if (name === "radam") {
          const rhoInfinity = 2 / (1 - settings.beta2) - 1;
          const rho = rhoInfinity - 2 * step * settings.beta2 ** step / (1 - settings.beta2 ** step);
          rectification = rho;
          if (rho > 4) {
            const factor = Math.sqrt(((rho - 4) * (rho - 2) * rhoInfinity) / ((rhoInfinity - 4) * (rhoInfinity - 2) * rho));
            theta -= settings.rate * factor * mHat / (Math.sqrt(vHat) + 1e-8);
          } else {
            theta -= settings.rate * mHat;
          }
        }
      }
      points.push([step, theta]);
    }
    return { points, rectification };
  }

  function modernDemo(root) {
    const labels = {
      adam: "Adam",
      adamw: "AdamW",
      nadam: "Nadam",
      radam: "RAdam",
      lion: "Lion"
    };
    const explanations = {
      adam: "Adam combines a smoothed direction with per-parameter scaling; bias correction compensates for averages that start at zero.",
      adamw: "AdamW applies weight decay as a separate direct shrinkage of θ, rather than scaling it with the adaptive gradient step.",
      nadam: "Nadam blends the current gradient with its momentum estimate, adding Nesterov's look-ahead idea to Adam.",
      radam: "RAdam uses a momentum-only warm-up while the variance estimate is unreliable, then turns on its rectified adaptive step.",
      lion: "Lion follows the sign of a momentum blend: the direction matters, while each gradient-driven step has a fixed size."
    };
    mount(root, {
      title: "Watch modern optimizers move a parameter",
      description: "Choose an optimizer and compare its path on the same noisy one-dimensional bowl. The dashed curve is Adam for reference.",
      controls: [
        { key: "optimizer", label: "Optimizer", value: "adam", options: Object.entries(labels).map(([value, label]) => ({ value, label })) },
        { key: "rate", label: "Learning rate η", min: 0.01, max: 0.2, step: 0.005, value: 0.06, format: value => value.toFixed(3) },
        { key: "beta1", label: "First-moment decay β₁", min: 0.5, max: 0.99, step: 0.01, value: 0.9, format: value => value.toFixed(2) },
        { key: "beta2", label: "Second-moment decay β₂", min: 0.8, max: 0.999, step: 0.001, value: 0.99, format: value => value.toFixed(3) },
        { key: "decay", label: "Weight decay λ", min: 0, max: 0.5, step: 0.01, value: 0.05, format: value => value.toFixed(2) }
      ],
      render: ({ optimizer, rate, beta1, beta2, decay }) => {
        const settings = { rate, beta1, beta2, decay };
        const selected = modernTrajectory(optimizer, settings);
        const adam = optimizer === "adam" ? selected : modernTrajectory("adam", settings);
        const allValues = [...selected.points, ...adam.points].map(point => Math.abs(point[1]));
        const bound = Math.max(1, ...allValues) * 1.12;
        const plot = frame({
          width: 720, height: 375, xmin: 0, xmax: 48, ymin: -bound, ymax: bound,
          xticks: [0, 10, 20, 30, 40, 48], yticks: [-bound, 0, bound],
          xlabel: "Update step", ylabel: "Parameter value θ"
        });
        let content = `<line x1="${plot.x(0)}" y1="${plot.y(0)}" x2="${plot.x(48)}" y2="${plot.y(0)}" stroke="${colors.gold}" stroke-width="1.8" stroke-dasharray="3 4"/>`;
        if (optimizer !== "adam") content += strokePath(adam.points, plot.x, plot.y, colors.gray, 2, "5 4");
        content += strokePath(selected.points, plot.x, plot.y, colors.purple, 3);
        content += point(plot.x(0), plot.y(2.8), colors.gold, 5);
        const items = [{ label: `${labels[optimizer]} path`, color: colors.purple }];
        if (optimizer !== "adam") items.push({ label: "Adam reference", color: colors.gray, dash: "5 4" });
        items.push({ label: "Optimum θ = 0", color: colors.gold, dash: "3 4" });
        content += legend(plot, items, 155);
        const radamStatus = optimizer === "radam"
          ? `At the final step, ρₜ = ${selected.rectification.toFixed(1)}; ${selected.rectification > 4 ? "the adaptive step is rectified." : "RAdam is still in its momentum-only warm-up."}`
          : "";
        return {
          chart: plot.svg(content),
          readout: `${explanations[optimizer]} ${radamStatus}`
        };
      }
    });
  }

  const demos = {
    gradients: gradientDemo,
    momentum: momentumDemo,
    adaptive: adaptiveDemo,
    modern: modernDemo
  };
  document.querySelectorAll("[data-optimizer-demo]").forEach(root => {
    const initialize = demos[root.dataset.optimizerDemo];
    if (initialize) initialize(root);
  });
})();
