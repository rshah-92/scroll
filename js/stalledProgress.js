// js/stalledProgress.js
// Stalled Progress — female-to-male earnings ratio over time with projection
// Requires d3 v7. Expects data/pay_gap_by_year.csv to contain:
// year, women_pct_of_men (e.g., 83.0 meaning 83%)
// If your CSV lacks women_pct_of_men, you can compute it from median_female / median_male * 100

(async function() {
const DATA_URL = "data/income.csv";

  const svgElem = d3.select("#stalled-progress");
  if (svgElem.empty()) {
    console.warn("stalledProgress.js: #stalled-progress SVG not found.");
    return;
  }

  const defaultW = 900, defaultH = 520;
  const svgNode = svgElem.node();
  const widthAttr = +svgNode.getAttribute("width") || defaultW;
  const heightAttr = +svgNode.getAttribute("height") || defaultH;

  const margin = { top: 60, right: 60, bottom: 60, left: 70 };
  const width = widthAttr - margin.left - margin.right;
  const height = heightAttr - margin.top - margin.bottom;

  svgElem.selectAll("*").remove();

  const svg = svgElem
    .attr("viewBox", `0 0 ${widthAttr} ${heightAttr}`)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const tooltip = d3.select("body").append("div").attr("class", "tooltip").style("opacity", 0);

  let raw;
  try {
    raw = await d3.csv(DATA_URL, d => {
      return {
        year: +d.year,
        pct: d.women_pct_of_men ? +d.women_pct_of_men : (d.median_female && d.median_male ? (+d.median_female / +d.median_male) * 100 : NaN)
      };
    });
  } catch (err) {
    console.error("stalledProgress.js: failed to load CSV", err);
    svg.append("text").text("Data load error").attr("fill", "#fff");
    return;
  }

  const data = raw.filter(d => !isNaN(d.year) && !isNaN(d.pct)).sort((a,b) => a.year - b.year);

  if (data.length === 0) {
    svg.append("text").text("No valid data").attr("fill", "#fff");
    return;
  }

  const years = data.map(d => d.year);
  const x = d3.scaleLinear().domain(d3.extent(years)).range([0, width]);
  const y = d3.scaleLinear().domain([d3.min(data, d => d.pct) - 5, Math.max(100, d3.max(data, d => d.pct) + 5)]).range([height, 0]);

  const xAxis = d3.axisBottom(x).ticks(Math.min(10, years.length)).tickFormat(d3.format("d"));
  const yAxis = d3.axisLeft(y).ticks(6).tickFormat(d => `${d}%`);

  svg.append("g").attr("class", "x-axis").attr("transform", `translate(0,${height})`).call(xAxis);
  svg.append("g").attr("class", "y-axis").call(yAxis);

  svg.append("text")
    .attr("x", width / 2)
    .attr("y", -30)
    .attr("text-anchor", "middle")
    .attr("fill", "rgba(255,255,255,0.9)")
    .attr("font-size", "14px")
    .attr("font-weight", 700)
    .text("Women's Earnings as a Percentage of Men's");

  const line = d3.line()
    .x(d => x(d.year))
    .y(d => y(d.pct))
    .curve(d3.curveMonotoneX);

  svg.append("path")
    .datum(data)
    .attr("class", "line actual")
    .attr("d", line)
    .attr("stroke", "#ef4444")
    .attr("stroke-width", 3)
    .attr("fill", "none");

  // Points + tooltips
  svg.selectAll(".dot")
    .data(data)
    .enter()
    .append("circle")
    .attr("class", "dot")
    .attr("cx", d => x(d.year))
    .attr("cy", d => y(d.pct))
    .attr("r", 3.5)
    .attr("fill", "#ef4444")
    .on("mouseover", (event, d) => {
      tooltip.style("opacity", 1)
        .html(`<div class="tooltip-title">Year ${d.year}</div>
               <div class="tooltip-row"><span class="tooltip-label">Women / Men:</span> <strong>${d.pct.toFixed(1)}%</strong></div>`)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 28) + "px");
    })
    .on("mouseout", () => tooltip.style("opacity", 0));

  // Annotation: vertical dashed line at year 2000
  const annoYear = 2000;
  if (annoYear >= d3.min(years) && annoYear <= d3.max(years)) {
    svg.append("line")
      .attr("x1", x(annoYear))
      .attr("x2", x(annoYear))
      .attr("y1", 0)
      .attr("y2", height)
      .attr("stroke", "rgba(255,255,255,0.25)")
      .attr("stroke-dasharray", "4,4");

    svg.append("text")
      .attr("x", x(annoYear) + 6)
      .attr("y", 12)
      .attr("fill", "rgba(255,255,255,0.8)")
      .attr("font-size", 11)
      .text("Progress slows after 2000");
  }

  // Projection: simple linear trend from last 10 years (or available)
  const recent = data.slice(-10); // up to last 10 points
  if (recent.length >= 2) {
    // compute linear regression y = a + b*x
    const xs = recent.map(d => d.year);
    const ys = recent.map(d => d.pct);
    const n = xs.length;
    const meanX = d3.mean(xs), meanY = d3.mean(ys);
    const b = d3.sum(xs.map((xi, i) => (xi - meanX) * (ys[i] - meanY))) / d3.sum(xs.map(xi => (xi - meanX) * (xi - meanX)));
    const a = meanY - b * meanX;

    const projStart = data[data.length - 1].year;
    const projEnd = 2070;
    const projYears = d3.range(projStart + 1, projEnd + 1);
    const proj = projYears.map(yYear => ({ year: yYear, pct: a + b * yYear }));

    // Clip proj to at most 100%
    proj.forEach(p => { if (p.pct > 100) p.pct = 100; });

    // Draw projection dashed line
    const combined = data.concat(proj);
    const projLine = d3.line()
      .x(d => x(d.year))
      .y(d => y(d.pct))
      .curve(d3.curveMonotoneX);

    // Path for projected range (only from projStart to projEnd)
    svg.append("path")
      .datum([ {year: projStart, pct: data[data.length-1].pct} ].concat(proj))
      .attr("class", "line projection")
      .attr("d", projLine)
      .attr("stroke", "#f59e0b")
      .attr("stroke-width", 2)
      .attr("fill", "none")
      .style("stroke-dasharray", ("6,4"));
    
    // Add a label with projected year to parity if projected pct reaches 100
    const reach = proj.find(p => p.pct >= 100);
    if (reach) {
      svg.append("text")
        .attr("x", x(reach.year))
        .attr("y", y(Math.min(100, reach.pct)) - 8)
        .attr("text-anchor", "end")
        .attr("fill", "#f59e0b")
        .attr("font-weight", 700)
        .text(`Projected parity ~ ${reach.year}`);
    } else {
      // Optionally add text indicating parity not reached within projection window
      svg.append("text")
        .attr("x", width)
        .attr("y", -8)
        .attr("text-anchor", "end")
        .attr("fill", "rgba(255,255,255,0.7)")
        .text("Projection (dashed): linear trend of recent years");
    }
  }

})();
