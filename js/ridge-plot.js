function createRidgePlot(containerId, data) {
    const container = d3.select(`#${containerId}`);
    const width = 1000;
    const height = 700;
    const margin = { top: 100, right: 120, bottom: 80, left: 200 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
  
    container.selectAll("*").remove();
  
    const svg = container.append("svg")
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);
  
    const educationLevels = {
      "HS-grad": { order: 1, label: "High School" },
      "Some-college": { order: 2, label: "Some College" },
      "Assoc-voc": { order: 3, label: "Associate" },
      "Assoc-acdm": { order: 3, label: "Associate" },
      "Bachelors": { order: 4, label: "Bachelor's" },
      "Masters": { order: 5, label: "Master's" },
      "Doctorate": { order: 6, label: "Doctorate" },
      "Prof-school": { order: 6, label: "Professional" }
    };
  
    const educationMap = {
      "Preschool": 1, "1st-4th": 2, "5th-6th": 3, "7th-8th": 4, "9th": 5, "10th": 6,
      "11th": 7, "12th": 8, "HS-grad": 9, "Some-college": 10, "Assoc-voc": 11,
      "Assoc-acdm": 12, "Bachelors": 13, "Masters": 14, "Prof-school": 15, "Doctorate": 16
    };
  
    const processedData = data
      .filter(d => educationLevels[d.education] && d.gender && d.age)
      .map(d => ({
        education: educationLevels[d.education].label,
        educationOrder: educationLevels[d.education].order,
        educationLevel: educationMap[d.education] || 9,
        gender: d.gender,
        age: +d.age,
        hours: +d["hours-per-week"] || 40,
        income: d.income === ">50K" ? 1 : 0
      }));
  
    const groupedByEducation = d3.group(processedData, d => d.education);
  
    const ridgeData = Array.from(groupedByEducation.entries())
      .map(([education, records]) => {
        const maleRecords = records.filter(d => d.gender === "Male");
        const femaleRecords = records.filter(d => d.gender === "Female");
  
        const maleIncomes = maleRecords.map(d => {
          const base = d.income === 1 ? 75000 : 30000;
          const eduBonus = d.educationLevel * 3000;
          const ageBonus = (d.age - 18) * 600;
          const hoursBonus = (d.hours - 40) * 400;
          return Math.max(15000, base + eduBonus + ageBonus + hoursBonus + (Math.random() - 0.5) * 12000);
        });
  
        const femaleIncomes = femaleRecords.map(d => {
          const base = d.income === 1 ? 75000 : 30000;
          const eduBonus = d.educationLevel * 3000;
          const ageBonus = (d.age - 18) * 600;
          const hoursBonus = (d.hours - 40) * 400;
          return Math.max(15000, base + eduBonus + ageBonus + hoursBonus + (Math.random() - 0.5) * 12000);
        });
  
        const maleBins = d3.bin().domain([15000, 150000]).thresholds(30)(maleIncomes);
        const femaleBins = d3.bin().domain([15000, 150000]).thresholds(30)(femaleIncomes);
  
        return {
          education,
          educationOrder: records[0].educationOrder,
          maleBins,
          femaleBins,
          maleCount: maleRecords.length,
          femaleCount: femaleRecords.length,
          maleMean: d3.mean(maleIncomes),
          femaleMean: d3.mean(femaleIncomes)
        };
      })
      .sort((a, b) => b.educationOrder - a.educationOrder);
  
    const ridgeHeight = innerHeight / ridgeData.length;
    const overlap = 0.;
  
    const xScale = d3.scaleLinear()
      .domain([15000, 150000])
      .range([0, innerWidth]);
  
    const maxDensity = d3.max(ridgeData.flatMap(d => [...d.maleBins, ...d.femaleBins]), b => b.length);
    
    const yScale = d3.scaleLinear()
      .domain([0, maxDensity])
      .range([ridgeHeight * (1 - overlap), 0]);
  
    svg.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", -60)
      .attr("text-anchor", "middle")
      .style("fill", "#fff")
      .style("font-size", "22px")
      .style("font-weight", "700")
      .text("Same Education = Similar Outcomes");
  
    svg.append("g")
      .attr("class", "x-axis")
      .attr("transform", `translate(0,${innerHeight + 10})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d => `$${d / 1000}K`)
        .ticks(10));
  
    svg.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", innerHeight + 60)
      .attr("text-anchor", "middle")
      .style("fill", "#fff")
      .style("font-size", "14px")
      .style("font-weight", "600")
      .text("Estimated Annual Income");
  
    const area = d3.area()
      .curve(d3.curveBasis)
      .x(d => xScale((d.x0 + d.x1) / 2))
      .y0(ridgeHeight * (1 - overlap))
      .y1(d => yScale(d.length));
  
    ridgeData.forEach((eduData, i) => {
      const yOffset = i * ridgeHeight;
  
      const eduGroup = svg.append("g")
        .attr("class", "ridge-group")
        .attr("transform", `translate(0,${yOffset})`);
  
      eduGroup.append("path")
        .datum(eduData.maleBins)
        .attr("class", "ridge-male")
        .attr("d", area)
        .attr("fill", "#4e79a7")
        .attr("fill-opacity", 0.5)
        .attr("stroke", "#2c5282")
        .attr("stroke-width", 2)
        .on("mouseover", function(event) {
          d3.select(this).attr("fill-opacity", 0.8);
          showTooltip(event, `<div class="tooltip-title">${eduData.education} - Men</div>
            <div class="tooltip-row">
              <span class="tooltip-label">Sample Size:</span>
              <span class="tooltip-value">${eduData.maleCount.toLocaleString()}</span>
            </div>
            <div class="tooltip-row">
              <span class="tooltip-label">Mean Income:</span>
              <span class="tooltip-value">$${eduData.maleMean.toFixed(0).toLocaleString()}</span>
            </div>`);
        })
        .on("mousemove", moveTooltip)
        .on("mouseout", function() {
          d3.select(this).attr("fill-opacity", 0.5);
          hideTooltip();
        });
  
      eduGroup.append("path")
        .datum(eduData.femaleBins)
        .attr("class", "ridge-female")
        .attr("d", area)
        .attr("fill", "#e15759")
        .attr("fill-opacity", 0.5)
        .attr("stroke", "#b91c1c")
        .attr("stroke-width", 2)
        .on("mouseover", function(event) {
          d3.select(this).attr("fill-opacity", 0.8);
          showTooltip(event, `<div class="tooltip-title">${eduData.education} - Women</div>
            <div class="tooltip-row">
              <span class="tooltip-label">Sample Size:</span>
              <span class="tooltip-value">${eduData.femaleCount.toLocaleString()}</span>
            </div>
            <div class="tooltip-row">
              <span class="tooltip-label">Mean Income:</span>
              <span class="tooltip-value">$${eduData.femaleMean.toFixed(0).toLocaleString()}</span>
            </div>`);
        })
        .on("mousemove", moveTooltip)
        .on("mouseout", function() {
          d3.select(this).attr("fill-opacity", 0.5);
          hideTooltip();
        });
  
      eduGroup.append("text")
        .attr("x", -15)
        .attr("y", ridgeHeight / 2 + 5)
        .attr("text-anchor", "end")
        .style("fill", "#fff")
        .style("font-size", "14px")
        .style("font-weight", "600")
        .text(eduData.education);
  
      const gapPercent = ((eduData.maleMean - eduData.femaleMean) / eduData.maleMean * 100).toFixed(1);
      eduGroup.append("text")
        .attr("x", innerWidth + 15)
        .attr("y", ridgeHeight / 2 + 5)
        .attr("text-anchor", "start")
        .style("fill", Math.abs(gapPercent) < 10 ? "#10b981" : "#f59e0b")
        .style("font-size", "12px")
        .style("font-weight", "600")
        .text(`${gapPercent}% gap`);
    });
  
    const legend = svg.append("g")
      .attr("class", "legend")
      .attr("transform", `translate(${innerWidth / 2 + 250}, -40)`);
  
    legend.append("text")
      .attr("x", 0)
      .attr("y", -5)
      .style("fill", "#fff")
      .style("font-size", "13px")
      .style("font-weight", "600")
      .text("Distribution Colors:");
  
    const legendData = [
      { label: "Men", color: "#4e79a7" },
      { label: "Women", color: "#e15759" }
    ];
  
    legendData.forEach((item, i) => {
      const legendRow = legend.append("g")
        .attr("transform", `translate(${i * 100}, 20)`);
  
      legendRow.append("rect")
        .attr("width", 30)
        .attr("height", 15)
        .attr("fill", item.color)
        .attr("fill-opacity", 0.5)
        .attr("stroke", item.color)
        .attr("stroke-width", 2)
        .attr("rx", 3);
  
      legendRow.append("text")
        .attr("x", 38)
        .attr("y", 12)
        .style("fill", "#fff")
        .style("font-size", "13px")
        .text(item.label);
    });
  }