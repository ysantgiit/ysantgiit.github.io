(() => {
  const colors = {
    blue: "#1769aa",
    red: "#c7473a",
    green: "#23845d",
    purple: "#7953a8",
    gray: "#68737d",
    grid: "#dce2e8"
  };
  let nextId = 0;

  function frame({
    width = 720,
    height = 360,
    xmin,
    xmax,
    ymin,
    ymax,
    xticks,
    yticks,
    xlabel,
    ylabel,
    margin = { left: 58, right: 18, top: 18, bottom: 48 }
  }) {
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const x = value => margin.left + (value - xmin) / (xmax - xmin) * plotWidth;
    const y = value => margin.top + (ymax - value) / (ymax - ymin) * plotHeight;
    const fmt = value => Number(value.toFixed(1)).toString();
    let grid = "";

    for (const tick of xticks) {
      grid += `<line class="demo-grid" x1="${x(tick)}" y1="${margin.top}" x2="${x(tick)}" y2="${height - margin.bottom}"/>`;
      grid += `<text class="demo-tick" x="${x(tick)}" y="${height - margin.bottom + 19}" text-anchor="middle">${fmt(tick)}</text>`;
    }
    for (const tick of yticks) {
      grid += `<line class="demo-grid" x1="${margin.left}" y1="${y(tick)}" x2="${width - margin.right}" y2="${y(tick)}"/>`;
      grid += `<text class="demo-tick" x="${margin.left - 9}" y="${y(tick) + 4}" text-anchor="end">${fmt(tick)}</text>`;
    }
    grid += `<line class="demo-axis" x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}"/>`;
    grid += `<line class="demo-axis" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}"/>`;
    grid += `<text class="demo-axis-label" x="${margin.left + plotWidth / 2}" y="${height - 7}" text-anchor="middle">${xlabel}</text>`;
    grid += `<text class="demo-axis-label" transform="translate(15 ${margin.top + plotHeight / 2}) rotate(-90)" text-anchor="middle">${ylabel}</text>`;

    return {
      width,
      height,
      x,
      y,
      grid,
      svg: content => `<svg class="demo-svg" viewBox="0 0 ${width} ${height}" role="img">${grid}${content}</svg>`
    };
  }

  function pathFrom(points, x, y) {
    return points.map((point, index) => `${index ? "L" : "M"}${x(point[0]).toFixed(2)},${y(point[1]).toFixed(2)}`).join(" ");
  }

  function mount(root, { title, description, controls, render }) {
    root.classList.add("interactive-demo");
    root.innerHTML = `<div class="demo-heading"><h3>${title}</h3><p>${description}</p></div><div class="demo-controls"></div><div class="demo-chart"></div><p class="demo-readout" aria-live="polite"></p>`;
    const controlArea = root.querySelector(".demo-controls");
    const chart = root.querySelector(".demo-chart");
    const readout = root.querySelector(".demo-readout");
    const inputs = {};
    const outputs = {};

    for (const control of controls) {
      const id = `interactive-control-${++nextId}`;
      const label = document.createElement("label");
      label.className = "demo-control";
      label.htmlFor = id;
      label.innerHTML = `<span>${control.label} <output></output></span>`;
      const output = label.querySelector("output");
      let input;
      if (control.options) {
        input = document.createElement("select");
        for (const option of control.options) {
          const item = document.createElement("option");
          item.value = option.value;
          item.textContent = option.label;
          input.append(item);
        }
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
      for (const control of controls) {
        const input = inputs[control.key];
        const value = control.options ? input.value : Number(input.value);
        values[control.key] = value;
        outputs[control.key].textContent = control.format ? control.format(value) : String(value);
      }
      const result = render(values);
      chart.innerHTML = result.chart;
      readout.textContent = result.readout;
    }

    Object.values(inputs).forEach(input => input.addEventListener("input", update));
    update();
  }

  function line(points, color, width = 2.5, dash = "") {
    return `<path d="${points}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function dot(x, y, color, radius = 5) {
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}" stroke="white" stroke-width="1.5"/>`;
  }

  function legend(plot, items, { width = 150, align = "right", columns = 1 } = {}) {
    const rowHeight = 21;
    const padding = 9;
    const rows = Math.ceil(items.length / columns);
    const height = padding * 2 + rowHeight * rows;
    const columnWidth = width / columns;
    const x = align === "left" ? 72 : plot.width - width - 28;
    const y = 25;
    let content = `<g class="demo-legend"><rect class="demo-legend-surface" x="${x}" y="${y}" width="${width}" height="${height}" rx="7"/>`;

    items.forEach((item, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const itemX = x + column * columnWidth;
      const centerY = y + padding + rowHeight * row + rowHeight / 2;
      if (item.kind === "dot") {
        content += `<circle cx="${itemX + 20}" cy="${centerY}" r="4" fill="${item.color}" stroke="white" stroke-width="1"/>`;
      } else if (item.kind === "box") {
        content += `<rect x="${itemX + 11}" y="${centerY - 5}" width="18" height="10" rx="2" fill="${item.color}" fill-opacity=".18" stroke="${item.color}" stroke-width="1.7"/>`;
      } else {
        content += `<line x1="${itemX + 11}" y1="${centerY}" x2="${itemX + 29}" y2="${centerY}" stroke="${item.color}" stroke-width="2.5"${item.dash ? ` stroke-dasharray="${item.dash}"` : ""}/>`;
      }
      content += `<text class="demo-legend-label" x="${itemX + 37}" y="${centerY + 4}">${item.label}</text>`;
    });
    return `${content}</g>`;
  }

  function solve2(matrix, vector) {
    const determinant = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
    return [
      (vector[0] * matrix[1][1] - matrix[0][1] * vector[1]) / determinant,
      (matrix[0][0] * vector[1] - vector[0] * matrix[1][0]) / determinant
    ];
  }

  function softThreshold(value, threshold) {
    return Math.sign(value) * Math.max(0, Math.abs(value) - threshold);
  }

  function regularizationDemo(root) {
    const h = [[1.4, 0.62], [0.62, 1.2]];
    const optimum = [2.05, 1.72];
    const b = [
      h[0][0] * optimum[0] + h[0][1] * optimum[1],
      h[1][0] * optimum[0] + h[1][1] * optimum[1]
    ];
    mount(root, {
      title: "Explore the regularization constraint",
      description: "Change the penalty strength and compare the coefficient selected by Ridge or LASSO with the unregularized loss contours.",
      controls: [
        { key: "penalty", label: "Penalty", value: "ridge", options: [{ value: "ridge", label: "Ridge (ℓ₂)" }, { value: "lasso", label: "LASSO (ℓ₁)" }] },
        { key: "lambda", label: "Regularization strength λ", min: 0, max: 5, step: 0.05, value: 0.8, format: value => value.toFixed(2) }
      ],
      render: ({ penalty, lambda }) => {
        let weights;
        if (penalty === "ridge") {
          weights = solve2([[h[0][0] + lambda, h[0][1]], [h[1][0], h[1][1] + lambda]], b);
        } else {
          weights = [0, 0];
          for (let iteration = 0; iteration < 1200; iteration++) {
            weights[0] = softThreshold(b[0] - h[0][1] * weights[1], lambda) / h[0][0];
            weights[1] = softThreshold(b[1] - h[1][0] * weights[0], lambda) / h[1][1];
          }
        }

        const plot = frame({
          width: 700, height: 385, xmin: -4, xmax: 4, ymin: -4, ymax: 4,
          xticks: [-4, -2, 0, 2, 4], yticks: [-4, -2, 0, 2, 4], xlabel: "Coefficient w₁", ylabel: "Coefficient w₂",
          margin: { left: 58, right: 320, top: 18, bottom: 48 }
        });
        const trace = Math.sqrt((h[0][0] - h[1][1]) ** 2 + 4 * h[0][1] ** 2);
        const angle = 0.5 * Math.atan2(2 * h[0][1], h[0][0] - h[1][1]);
        const eigenvalues = [(h[0][0] + h[1][1] + trace) / 2, (h[0][0] + h[1][1] - trace) / 2];
        let content = "";
        for (const level of [0.35, 0.8, 1.4, 2.2, 3.2]) {
          const points = [];
          for (let i = 0; i <= 100; i++) {
            const t = 2 * Math.PI * i / 100;
            const a = Math.sqrt(2 * level / eigenvalues[0]) * Math.cos(t);
            const c = Math.sqrt(2 * level / eigenvalues[1]) * Math.sin(t);
            const dx = Math.cos(angle) * a - Math.sin(angle) * c;
            const dy = Math.sin(angle) * a + Math.cos(angle) * c;
            points.push([optimum[0] + dx, optimum[1] + dy]);
          }
          content += line(pathFrom(points, plot.x, plot.y), colors.gray, 1.4);
        }

        let boundary;
        if (penalty === "ridge") {
          const radius = Math.hypot(...weights);
          const points = Array.from({ length: 101 }, (_, i) => {
            const t = 2 * Math.PI * i / 100;
            return [radius * Math.cos(t), radius * Math.sin(t)];
          });
          boundary = `<path d="${pathFrom(points, plot.x, plot.y)} Z" fill="${colors.blue}" fill-opacity=".09" stroke="${colors.blue}" stroke-width="2.5"/>`;
        } else {
          const radius = Math.abs(weights[0]) + Math.abs(weights[1]);
          const points = [[0, radius], [radius, 0], [0, -radius], [-radius, 0]];
          boundary = `<path d="${pathFrom([...points, points[0]], plot.x, plot.y)} Z" fill="${colors.purple}" fill-opacity=".10" stroke="${colors.purple}" stroke-width="2.5"/>`;
        }
        content += boundary;
        content += dot(plot.x(optimum[0]), plot.y(optimum[1]), colors.gray, 5);
        content += dot(plot.x(weights[0]), plot.y(weights[1]), penalty === "ridge" ? colors.blue : colors.purple, 6);
        const norm = penalty === "ridge" ? Math.hypot(...weights) : Math.abs(weights[0]) + Math.abs(weights[1]);
        const penaltyColor = penalty === "ridge" ? colors.blue : colors.purple;
        content += legend(plot, [
          { label: "Loss contours", color: colors.gray },
          { label: `${penalty === "ridge" ? "ℓ₂" : "ℓ₁"} constraint`, color: penaltyColor, kind: "box" },
          { label: "Unregularized optimum", color: colors.gray, kind: "dot" },
          { label: "Regularized estimate", color: penaltyColor, kind: "dot" }
        ], { width: 220 });
        return {
          chart: plot.svg(content),
          readout: `Selected coefficients: w₁ = ${weights[0].toFixed(2)}, w₂ = ${weights[1].toFixed(2)}. The shaded ${penalty === "ridge" ? "ℓ₂" : "ℓ₁"} constraint has radius ${norm.toFixed(2)}.`
        };
      }
    });
  }

  function distributionDemo(root) {
    mount(root, {
      title: "Compare candidate error distributions",
      description: "Adjust the scale to see how the Gaussian, Laplace, and one-sided exponential densities change.",
      controls: [
        { key: "scale", label: "Noise scale", min: 0.35, max: 2.2, step: 0.05, value: 0.9, format: value => value.toFixed(2) }
      ],
      render: ({ scale }) => {
        const plot = frame({
          width: 700, height: 355, xmin: -4, xmax: 4, ymin: 0, ymax: Math.max(1.05 / (scale * Math.sqrt(2 * Math.PI)), 1.05 / scale), 
          xticks: [-4, -2, 0, 2, 4], yticks: [], xlabel: "Error ξ", ylabel: "Probability density"
        });
        const gaussian = [];
        const laplace = [];
        const exponential = [];
        const b = scale / Math.sqrt(2);
        for (let i = 0; i <= 180; i++) {
          const x = -4 + 8 * i / 180;
          gaussian.push([x, Math.exp(-x * x / (2 * scale * scale)) / (scale * Math.sqrt(2 * Math.PI))]);
          laplace.push([x, Math.exp(-Math.abs(x) / b) / (2 * b)]);
          exponential.push([x, x < 0 ? 0 : Math.exp(-x / scale) / scale]);
        }
        const content = line(pathFrom(gaussian, plot.x, plot.y), colors.blue) +
          line(pathFrom(laplace, plot.x, plot.y), colors.red) +
          line(pathFrom(exponential, plot.x, plot.y), colors.green) +
          legend(plot, [
            { label: "Gaussian", color: colors.blue },
            { label: "Laplace", color: colors.red },
            { label: "Exponential", color: colors.green }
          ], { width: 125, align: "left" });
        return {
          chart: plot.svg(content),
          readout: `Noise scale = ${scale.toFixed(2)}; the Laplace curve is variance-matched, and the exponential curve is one-sided.`
        };
      }
    });
  }

  function bayesianDemo(root) {
    mount(root, {
      title: "See how a prior pulls the estimate",
      description: "A single noisy observation gives the likelihood; changing the prior width changes the posterior and its MAP estimate.",
      controls: [
        { key: "observation", label: "Observed value y", min: -3, max: 3, step: 0.05, value: 1.8, format: value => value.toFixed(2) },
        { key: "noise", label: "Noise standard deviation σ", min: 0.3, max: 2.2, step: 0.05, value: 0.8, format: value => value.toFixed(2) },
        { key: "prior", label: "Prior standard deviation σw", min: 0.3, max: 3, step: 0.05, value: 0.8, format: value => value.toFixed(2) }
      ],
      render: ({ observation, noise, prior }) => {
        const posteriorVariance = 1 / (1 / (noise * noise) + 1 / (prior * prior));
        const posteriorSd = Math.sqrt(posteriorVariance);
        const map = posteriorVariance * observation / (noise * noise);
        const gaussian = (x, mean, sd) => Math.exp(-((x - mean) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
        const plot = frame({
          width: 700, height: 355, xmin: -4, xmax: 4, ymin: 0, ymax: Math.max(1 / (noise * Math.sqrt(2 * Math.PI)), 1 / (prior * Math.sqrt(2 * Math.PI)), 1 / (posteriorSd * Math.sqrt(2 * Math.PI))) * 1.12,
          xticks: [-4, -2, 0, 2, 4], yticks: [], xlabel: "Parameter w", ylabel: "Probability density"
        });
        const likelihood = [];
        const priorCurve = [];
        const posterior = [];
        for (let i = 0; i <= 180; i++) {
          const x = -4 + 8 * i / 180;
          likelihood.push([x, gaussian(x, observation, noise)]);
          priorCurve.push([x, gaussian(x, 0, prior)]);
          posterior.push([x, gaussian(x, map, posteriorSd)]);
        }
        let content = line(pathFrom(likelihood, plot.x, plot.y), colors.red) +
          line(pathFrom(priorCurve, plot.x, plot.y), colors.blue) +
          line(pathFrom(posterior, plot.x, plot.y), colors.green);
        content += `<line x1="${plot.x(observation)}" y1="${plot.y(0)}" x2="${plot.x(observation)}" y2="${plot.y(gaussian(observation, observation, noise))}" stroke="${colors.red}" stroke-dasharray="5 4" stroke-width="1.5"/>`;
        content += `<line x1="${plot.x(map)}" y1="${plot.y(0)}" x2="${plot.x(map)}" y2="${plot.y(gaussian(map, map, posteriorSd))}" stroke="${colors.green}" stroke-dasharray="5 4" stroke-width="1.5"/>`;
        content += legend(plot, [
          { label: "Likelihood", color: colors.red },
          { label: "Prior", color: colors.blue },
          { label: "Posterior", color: colors.green }
        ], { width: 118 });
        return {
          chart: plot.svg(content),
          readout: `MLE = ${observation.toFixed(2)} · MAP = ${map.toFixed(2)} · posterior SD = ${posteriorSd.toFixed(2)}.`
        };
      }
    });
  }

  function seededNormalSamples(count) {
    let seed = 73;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const values = [];
    while (values.length < count) {
      const u = Math.max(random(), 1e-9);
      const v = random();
      values.push(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
      values.push(Math.sqrt(-2 * Math.log(u)) * Math.sin(2 * Math.PI * v));
    }
    return values.slice(0, count);
  }

  function onlineDemo(root) {
    const trueMean = 1.5;
    const noiseSamples = seededNormalSamples(60);
    mount(root, {
      title: "Follow Bayesian online learning",
      description: "Reveal batches one at a time. The red points are each batch's MLE; the green line is the cumulative MAP estimate.",
      controls: [
        { key: "batches", label: "Batches observed", min: 1, max: 12, step: 1, value: 8, format: value => String(value) },
        { key: "noise", label: "Observation noise σ", min: 0.2, max: 1.5, step: 0.05, value: 0.65, format: value => value.toFixed(2) },
        { key: "prior", label: "Prior standard deviation", min: 0.3, max: 3, step: 0.05, value: 0.7, format: value => value.toFixed(2) }
      ],
      render: ({ batches, noise, prior }) => {
        const batchMeans = [];
        const mapMeans = [];
        let sum = 0;
        let batchSum = 0;
        for (let i = 0; i < batches * 5; i++) {
          const observation = trueMean + noise * noiseSamples[i];
          sum += observation;
          batchSum += observation;
          if ((i + 1) % 5 === 0) {
            const count = i + 1;
            const precision = 1 / (prior * prior) + count / (noise * noise);
            const map = (sum / (noise * noise)) / precision;
            batchMeans.push([count / 5, batchSum / 5]);
            mapMeans.push([count / 5, map]);
            batchSum = 0;
          }
        }
        const plot = frame({
          width: 700, height: 355, xmin: 0.5, xmax: batches + 0.5, ymin: -0.5, ymax: 3.5,
          xticks: Array.from({ length: Math.min(6, batches) }, (_, i) => 1 + Math.round(i * (batches - 1) / Math.max(1, Math.min(6, batches) - 1))),
          yticks: [0, 1, 2, 3], xlabel: "Data batch", ylabel: "Estimate of the mean"
        });
        let content = `<line x1="${plot.x(0.5)}" y1="${plot.y(trueMean)}" x2="${plot.x(batches + 0.5)}" y2="${plot.y(trueMean)}" stroke="${colors.gray}" stroke-dasharray="5 4" stroke-width="1.7"/>`;
        content += line(pathFrom(batchMeans, plot.x, plot.y), colors.red, 1.8, "4 4");
        content += line(pathFrom(mapMeans, plot.x, plot.y), colors.green, 3);
        for (let i = 0; i < batchMeans.length; i++) {
          content += dot(plot.x(batchMeans[i][0]), plot.y(batchMeans[i][1]), colors.red, 4);
          content += dot(plot.x(mapMeans[i][0]), plot.y(mapMeans[i][1]), colors.green, 4);
        }
        content += legend(plot, [
          { label: "Batch MLE", color: colors.red, dash: "4 4" },
          { label: "Cumulative MAP", color: colors.green },
          { label: "True mean", color: colors.gray, dash: "5 4" }
        ], { width: 135 });
        const finalMle = batchMeans[batchMeans.length - 1][1];
        const finalMap = mapMeans[mapMeans.length - 1][1];
        return {
          chart: plot.svg(content),
          readout: `After ${batches} batches (${batches * 5} observations): latest batch MLE = ${finalMle.toFixed(2)}, cumulative MAP = ${finalMap.toFixed(2)}, true mean = ${trueMean.toFixed(2)}.`
        };
      }
    });
  }

  function solveLinearSystem(matrix, vector) {
    const size = vector.length;
    const a = matrix.map((row, i) => [...row, vector[i]]);
    for (let column = 0; column < size; column++) {
      let pivot = column;
      for (let row = column + 1; row < size; row++) {
        if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row;
      }
      [a[column], a[pivot]] = [a[pivot], a[column]];
      if (Math.abs(a[column][column]) < 1e-11) a[column][column] += 1e-8;
      const divisor = a[column][column];
      for (let j = column; j <= size; j++) a[column][j] /= divisor;
      for (let row = 0; row < size; row++) {
        if (row === column) continue;
        const factor = a[row][column];
        for (let j = column; j <= size; j++) a[row][j] -= factor * a[column][j];
      }
    }
    return a.map(row => row[size]);
  }

  function polynomialDemo(root) {
    const points = Array.from({ length: 25 }, (_, i) => {
      const x = -1 + 2 * i / 24;
      const truth = 0.2 + 1.0 * x - 0.8 * x * x + 0.55 * x * x * x;
      const noise = 0.24 * Math.sin(11 * x) + 0.15 * Math.cos(23 * x) + 0.08 * Math.sin(31 * x);
      return [x, truth + noise];
    });
    const truth = x => 0.2 + 1.0 * x - 0.8 * x * x + 0.55 * x * x * x;
    mount(root, {
      title: "Change model complexity and regularization",
      description: "Adjust polynomial degree and Ridge strength. Higher degrees can follow noise; regularization shrinks the fitted coefficients.",
      controls: [
        { key: "degree", label: "Polynomial degree", min: 1, max: 12, step: 1, value: 8, format: value => String(value) },
        { key: "lambda", label: "Ridge strength λ", min: 0, max: 3, step: 0.01, value: 0.1, format: value => value.toFixed(2) }
      ],
      render: ({ degree, lambda }) => {
        const basis = (x, count) => {
          const values = [1];
          if (count > 0) values.push(x);
          for (let i = 2; i <= count; i++) values.push(2 * x * values[i - 1] - values[i - 2]);
          return values;
        };
        const size = degree + 1;
        const gram = Array.from({ length: size }, () => Array(size).fill(0));
        const rhs = Array(size).fill(0);
        for (const [x, target] of points) {
          const row = basis(x, degree);
          for (let i = 0; i < size; i++) {
            rhs[i] += row[i] * target;
            for (let j = 0; j < size; j++) gram[i][j] += row[i] * row[j];
          }
        }
        for (let i = 1; i < size; i++) gram[i][i] += lambda;
        const coefficients = solveLinearSystem(gram, rhs);
        const predict = x => basis(x, degree).reduce((total, value, i) => total + value * coefficients[i], 0);
        const curve = Array.from({ length: 161 }, (_, i) => {
          const x = -1 + 2 * i / 160;
          return [x, predict(x)];
        });
        const truthCurve = Array.from({ length: 161 }, (_, i) => {
          const x = -1 + 2 * i / 160;
          return [x, truth(x)];
        });
        const maxY = Math.max(1.2, ...points.map(point => Math.abs(point[1])), ...curve.map(point => Math.abs(point[1]))) * 1.12;
        const plot = frame({
          width: 700, height: 365, xmin: -1.1, xmax: 1.1, ymin: -maxY, ymax: maxY,
          xticks: [-1, -0.5, 0, 0.5, 1], yticks: [-Math.floor(maxY), 0, Math.floor(maxY)],
          xlabel: "Input x", ylabel: "Predicted target"
        });
        let content = line(pathFrom(truthCurve, plot.x, plot.y), colors.gray, 2, "6 5");
        content += line(pathFrom(curve, plot.x, plot.y), colors.purple, 3);
        for (const [x, y] of points) content += `<circle cx="${plot.x(x)}" cy="${plot.y(y)}" r="3.8" fill="${colors.blue}" fill-opacity=".82"/>`;
        content += legend(plot, [
          { label: "Observations", color: colors.blue, kind: "dot" },
          { label: "Ridge fit", color: colors.purple },
          { label: "Underlying trend", color: colors.gray, dash: "6 5" }
        ], { width: 140 });
        const mse = points.reduce((sum, [x, y]) => sum + (predict(x) - y) ** 2, 0) / points.length;
        return {
          chart: plot.svg(content),
          readout: `Degree ${degree}, λ = ${lambda.toFixed(2)}, training MSE = ${mse.toFixed(3)}.`
        };
      }
    });
  }

  document.querySelectorAll("[data-interactive-demo]").forEach(root => {
    const demos = {
      regularization: regularizationDemo,
      distributions: distributionDemo,
      bayesian: bayesianDemo,
      online: onlineDemo,
      polynomial: polynomialDemo
    };
    const initialize = demos[root.dataset.interactiveDemo];
    if (initialize) initialize(root);
  });
})();
