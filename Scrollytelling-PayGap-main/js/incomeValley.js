// js/incomeValley.js
// Income Valley — dual-line + shaded area (men vs women median earnings)
// Requires: d3 v7 loaded before this script
// Expects an <svg id="income-valley"> in the DOM and a CSV at data/pay_gap_by_year.csv
// CSV expected columns: year, median_male, median_female
// If your CSV uses different column names, edit the parse mapping below.

(async function() {
  const DATA_URL = "data/income.csv";
  // Select the svg already present in the DOM
  const svgElem = d3.select("#income-valley");
  if (svgElem.empty()) {
    console.warn("incomeValley.js: #income-valley SVG not found in DOM.");
    return;
  }

  // Determine width/height from svg attributes, with sensible defaults
  const defaultW = 1000, defaultH = 520;
  const svgNode = svgElem.node();
  const widthAttr = +svgNode.getAttribute("width") || defaultW;
  const heightAttr = +svgNode.getAttribute("height") || defaultH;

  const margin = { top: 60, right: 40, bottom: 60, left: 80 };
  const width = widthAttr - margin.left - margin.right;
  const height = heightAttr - margin.top - margin.bottom;

  // Clear any existing content
  svgElem.selectAll("*").remove();

  const svg = svgElem
    .attr("viewBox", `0 0 ${widthAttr} ${heightAttr}`)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  // Tooltip
  const tooltip = d3.select("body").append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

  // Load CSV
  let raw;
  try {
    raw = await d3.csv(DATA_URL, d => {
      // CHANGE THESE if your CSV uses other column names:
      return {
        year: +d.year,
        median_male: d.median_male ? +d.median_male : (d.male_median ? +d.male_median : NaN),
        median_female: d.median_female ? +d.median_female : (d.female_median ? +d.female_median : NaN)
      };
    });
  } catch (err) {
    console.error("incomeValley.js: Failed to load CSV:", err);
    svg.append("text").text("Data load error").attr("fill", "#fff");
    return;
  }

  // Filter malformed rows
  const data = raw.filter(d => !isNaN(d.year) && !isNaN(d.median_male) && !isNaN(d.median_female))
                  .sort((a,b) => a.year - b.year);

  if (data.length === 0) {
    svg.append("text").text("No valid data found").attr("fill", "#fff");
    return;
  }

  const years = data.map(d => d.year);
  const maxVal = d3.max(data, d => Math.max(d.median_male, d.median_female));
  const minVal = d3.min(data, d => Math.min(d.median_male, d.median_female));

  const x = d3.scaleLinear().domain(d3.extent(years)).range([0, width]);
  const y = d3.scaleLinear().domain([minVal * 0.95, maxVal * 1.05]).range([height, 0]);

  // Axes
  const xAxis = d3.axisBottom(x).ticks(Math.min(10, years.length)).tickFormat(d3.format("d"));
  const yAxis = d3.axisLeft(y).ticks(6).tickFormat(d => `$${d3.format(",")(Math.round(d))}`);

  svg.append("g").attr("transform", `translate(0,${height})`).attr("class", "x-axis").call(xAxis);
  svg.append("g").attr("class", "y-axis").call(yAxis);

  // Axis labels + title handled in HTML; we add a small y-label
  svg.append("text")
    .attr("class", "y-label")
    .attr("transform", "rotate(-90)")
    .attr("y", -60)
    .attr("x", -height / 2)
    .attr("text-anchor", "middle")
    .attr("fill", "rgba(255,255,255,0.9)")
    .text("Median Annual Earnings (USD)");

  // Area between female and male
  const area = d3.area()
    .x(d => x(d.year))
    .y0(d => y(d.median_female))
    .y1(d => y(d.median_male))
    .curve(d3.curveMonotoneX);

  svg.append("path")
    .datum(data)
    .attr("class", "gap-area")
    .attr("d", area)
    .attr("fill", "#f59e0b")
    .attr("fill-opacity", 0.15);

  // Lines
  const lineMale = d3.line()
    .x(d => x(d.year))
    .y(d => y(d.median_male))
    .curve(d3.curveMonotoneX);

  const lineFemale = d3.line()
    .x(d => x(d.year))
    .y(d => y(d.median_female))
    .curve(d3.curveMonotoneX);

  svg.append("path")
    .datum(data)
    .attr("class", "line line-male")
    .attr("d", lineMale)
    .attr("stroke", "#3b82f6")
    .attr("stroke-width", 2.5)
    .attr("fill", "none");

  svg.append("path")
    .datum(data)
    .attr("class", "line line-female")
    .attr("d", lineFemale)
    .attr("stroke", "#ef4444")
    .attr("stroke-width", 2.5)
    .attr("fill", "none");

  // Points + tooltips
  const points = svg.selectAll(".pt")
    .data(data)
    .enter()
    .append("g")
    .attr("transform", d => `translate(${x(d.year)},0)`);

  points.append("circle")
    .attr("class", "pt-male")
    .attr("cx", 0)
    .attr("cy", d => y(d.median_male))
    .attr("r", 3.5)
    .attr("fill", "#3b82f6")
    .on("mouseover", (event, d) => {
      tooltip.style("opacity", 1)
        .html(`<div class="tooltip-title">Year ${d.year}</div>
               <div class="tooltip-row"><span class="tooltip-label">Male median:</span> <strong>${d3.format("$,")(Math.round(d.median_male))}</strong></div>`)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 28) + "px");
    })
    .on("mouseout", () => tooltip.style("opacity", 0));

  points.append("circle")
    .attr("class", "pt-female")
    .attr("cx", 0)
    .attr("cy", d => y(d.median_female))
    .attr("r", 3.5)
    .attr("fill", "#ef4444")
    .on("mouseover", (event, d) => {
      tooltip.style("opacity", 1)
        .html(`<div class="tooltip-title">Year ${d.year}</div>
               <div class="tooltip-row"><span class="tooltip-label">Female median:</span> <strong>${d3.format("$,")(Math.round(d.median_female))}</strong></div>`)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 28) + "px");
    })
    .on("mouseout", () => tooltip.style("opacity", 0));

  // Annotation: highlight recent years (last data point)
  const last = data[data.length - 1];
  svg.append("text")
    .attr("x", x(last.year))
    .attr("y", y(last.median_female) - 12)
    .attr("text-anchor", "end")
    .attr("fill", "#ef4444")
    .attr("font-weight", 700)
    .text(`Female: ${d3.format("$,")(Math.round(last.median_female))}`);

  svg.append("text")
    .attr("x", x(last.year))
    .attr("y", y(last.median_male) - 24)
    .attr("text-anchor", "end")
    .attr("fill", "#3b82f6")
    .attr("font-weight", 700)
    .text(`Male: ${d3.format("$,")(Math.round(last.median_male))}`);

  // Minimal responsiveness: redraw on window resize (preserve simple layout)
  window.addEventListener("resize", () => {
    // for now, keep static; if you want full responsive, re-compute width from parent and re-render.
  });

})();
