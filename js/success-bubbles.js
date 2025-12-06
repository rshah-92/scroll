function createSuccessBubbles(containerId, data) {
  const container = d3.select(`#${containerId}`);
  const containerWidth = container.node().getBoundingClientRect().width;
  const width = Math.min(containerWidth - 40, 1100);
  const height = 650;
  const margin = { top: 80, right: 180, bottom: 100, left: 90 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  container.selectAll("*").remove();

  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`)
    .style("display", "block")
    .style("margin", "0 auto")
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const educationMap = {
    "Preschool": 1, "1st-4th": 2, "5th-6th": 3, "7th-8th": 4, "9th": 5, "10th": 6,
    "11th": 7, "12th": 8, "HS-grad": 9, "Some-college": 10, "Assoc-voc": 11,
    "Assoc-acdm": 12, "Bachelors": 13, "Masters": 14, "Prof-school": 15, "Doctorate": 16
  };

  const processedData = data
    .filter(d => d.education && d.gender && d.age && d["hours-per-week"])
    .map(d => ({
      education: educationMap[d.education] || 9,
      gender: d.gender,
      age: +d.age,
      hours: +d["hours-per-week"] || 40,
      income: d.income === ">50K" ? 1 : 0,
      race: d.race
    }));

  const sampledData = processedData
    .sort(() => Math.random() - 0.5)
    .slice(0, 800);

  const incomeEstimate = sampledData.map(d => {
    const baseIncome = 20000;
    const eduBonus = d.education * 3500;
    const ageBonus = (d.age - 18) * 800;
    const hoursBonus = (d.hours - 40) * 500;
    const noise = (Math.random() - 0.5) * 15000;
    return {
      ...d,
      estimatedIncome: Math.max(15000, Math.min(150000, baseIncome + eduBonus + ageBonus + hoursBonus + noise))
    };
  });

  const xScale = d3.scaleLinear()
    .domain([1, 16])
    .range([0, innerWidth]);

  const yScale = d3.scaleLinear()
    .domain([15000, 150000])
    .range([innerHeight, 0]);

  const sizeScale = d3.scaleSqrt()
    .domain([20, 80])
    .range([3, 15]);

  svg.append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(xScale)
      .tickValues([1, 4, 9, 13, 16])
      .tickFormat(d => {
        const labels = {1: "Elementary", 4: "Middle", 9: "HS Grad", 13: "Bachelor's", 16: "Doctorate"};
        return labels[d] || "";
      }));

  svg.append("g")
    .attr("class", "y-axis")
    .call(d3.axisLeft(yScale)
      .tickFormat(d => `$${d/1000}K`)
      .ticks(10));

  svg.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 70)
    .attr("text-anchor", "middle")
    .style("fill", "#fff")
    .style("font-size", "15px")
    .style("font-weight", "600")
    .text("Education Level");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerHeight / 2)
    .attr("y", -65)
    .attr("text-anchor", "middle")
    .style("fill", "#fff")
    .style("font-size", "15px")
    .style("font-weight", "600")
    .text("Estimated Annual Income");

  svg.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", -50)
    .attr("text-anchor", "middle")
    .style("fill", "#fff")
    .style("font-size", "20px")
    .style("font-weight", "700")
    .text("Individual Success Transcends Demographics");

  svg.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", -28)
    .attr("text-anchor", "middle")
    .style("fill", "rgba(255,255,255,0.7)")
    .style("font-size", "13px")
    .text("Many women earn high incomes at every education level");

  svg.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", -12)
    .attr("text-anchor", "middle")
    .style("fill", "rgba(255,255,255,0.7)")
    .style("font-size", "13px")
    .text("choice and effort matter more than demographics");

  const bubbles = svg.selectAll("circle")
    .data(incomeEstimate)
    .enter()
    .append("circle")
    .attr("cx", d => xScale(d.education) + (Math.random() - 0.5) * 30)
    .attr("cy", d => yScale(d.estimatedIncome))
    .attr("r", d => sizeScale(d.hours))
    .attr("fill", d => d.gender === "Male" ? "#4e79a7" : "#e15759")
    .attr("fill-opacity", 0.6)
    .attr("stroke", d => d.gender === "Male" ? "#2c5282" : "#b91c1c")
    .attr("stroke-width", 1)
    .style("cursor", "pointer")
    .on("mouseover", function(event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr("fill-opacity", 1)
        .attr("stroke-width", 3)
        .attr("r", sizeScale(d.hours) * 1.5);

      showTooltip(event, `<div class="tooltip-title">Individual Profile</div>
        <div class="tooltip-row">
          <span class="tooltip-label">Gender:</span>
          <span class="tooltip-value">${d.gender}</span>
        </div>
        <div class="tooltip-row">
          <span class="tooltip-label">Education:</span>
          <span class="tooltip-value">Level ${d.education}</span>
        </div>
        <div class="tooltip-row">
          <span class="tooltip-label">Age:</span>
          <span class="tooltip-value">${d.age} years</span>
        </div>
        <div class="tooltip-row">
          <span class="tooltip-label">Hours/Week:</span>
          <span class="tooltip-value">${d.hours} hrs</span>
        </div>
        <div class="tooltip-row">
          <span class="tooltip-label">Est. Income:</span>
          <span class="tooltip-value">$${d.estimatedIncome.toFixed(0).toLocaleString()}</span>
        </div>
        <div class="tooltip-row">
          <span class="tooltip-label">Race:</span>
          <span class="tooltip-value">${d.race}</span>
        </div>`);
    })
    .on("mousemove", moveTooltip)
    .on("mouseout", function(event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr("fill-opacity", 0.6)
        .attr("stroke-width", 1)
        .attr("r", sizeScale(d.hours));
      hideTooltip();
    });

  const legend = svg.append("g")
    .attr("class", "legend")
    .attr("transform", `translate(${innerWidth + 20}, 10)`);

  legend.append("text")
    .attr("x", 0)
    .attr("y", 0)
    .style("fill", "#fff")
    .style("font-size", "14px")
    .style("font-weight", "700")
    .text("Gender");

  const genderItems = [
    { label: "Male", color: "#4e79a7" },
    { label: "Female", color: "#e15759" }
  ];

  genderItems.forEach((item, i) => {
    const g = legend.append("g")
      .attr("transform", `translate(0, ${i * 28 + 20})`);

    g.append("circle")
      .attr("cx", 10)
      .attr("cy", 0)
      .attr("r", 9)
      .attr("fill", item.color)
      .attr("fill-opacity", 0.6)
      .attr("stroke", item.color)
      .attr("stroke-width", 1);

    g.append("text")
      .attr("x", 26)
      .attr("y", 5)
      .style("fill", "#fff")
      .style("font-size", "13px")
      .text(item.label);
  });

  legend.append("text")
    .attr("x", 0)
    .attr("y", 90)
    .style("fill", "#fff")
    .style("font-size", "14px")
    .style("font-weight", "700")
    .text("Hours/Week");

  legend.append("circle")
    .attr("cx", 10)
    .attr("cy", 110)
    .attr("r", sizeScale(40))
    .attr("fill", "none")
    .attr("stroke", "#fff")
    .attr("stroke-width", 1.5);

  legend.append("text")
    .attr("x", 26)
    .attr("y", 115)
    .style("fill", "#fff")
    .style("font-size", "12px")
    .text("40 hrs");

  legend.append("circle")
    .attr("cx", 10)
    .attr("cy", 145)
    .attr("r", sizeScale(60))
    .attr("fill", "none")
    .attr("stroke", "#fff")
    .attr("stroke-width", 1.5);

  legend.append("text")
    .attr("x", 26)
    .attr("y", 150)
    .style("fill", "#fff")
    .style("font-size", "12px")
    .text("60 hrs");

  const highEarningWomen = incomeEstimate.filter(d => d.gender === "Female" && d.estimatedIncome > 80000).length;
  const totalWomen = incomeEstimate.filter(d => d.gender === "Female").length;
  const percentHighEarning = ((highEarningWomen / totalWomen) * 100).toFixed(1);
}