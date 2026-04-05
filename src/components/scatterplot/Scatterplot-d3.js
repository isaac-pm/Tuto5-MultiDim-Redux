import * as d3 from 'd3'
// import { getDefaultFontSize } from '../../utils/helper';

const ATTRIBUTE_LABELS = {
    population: 'Population',
    ViolentCrimesPerPop: 'Violent Crimes Per Population',
    medIncome: 'Median Income',
};

function getAttributeLabel(attr) {
    return ATTRIBUTE_LABELS[attr] || attr.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim();
}

class ScatterplotD3 {
    margin = {top: 100, right: 10, bottom: 50, left: 100};
    size;
    height;
    width;
    svg;
    brush;
    tooltip;
    // add specific class properties used for the vis render/updates
    defaultOpacity=0.3;
    transitionDuration=1000;
    circleRadius = 3;
    xScale;
    yScale;


    constructor(el){
        this.el=el;
    };

    create = function (config) {
        this.size = {width: config.size.width, height: config.size.height};

        // get the effect size of the view by subtracting the margin
        this.width = this.size.width - this.margin.left - this.margin.right;
        this.height = this.size.height - this.margin.top - this.margin.bottom;

        // initialize the svg and keep it in a class property to reuse it in renderScatterplot()
        this.svg=d3.select(this.el).append("svg")
            .attr("width", this.width + this.margin.left + this.margin.right)
            .attr("height", this.height + this.margin.top + this.margin.bottom)
            .append("g")
            .attr("class","svgG")
            .attr("transform", "translate(" + this.margin.left + "," + this.margin.top + ")");
        ;

        this.xScale = d3.scaleLinear().range([0,this.width]);
        this.yScale = d3.scaleLinear().range([this.height,0]);

        // build xAxisG
        this.svg.append("g")
            .attr("class","xAxisG")
            .attr("transform","translate(0,"+this.height+")")
        ;
        this.svg.append("g")
            .attr("class","yAxisG")
        ;

        // brush overlay
        this.brush = d3.brush()
            .extent([[0, 0], [this.width, this.height]])
            .on("brush end", null);

        this.svg.append("g")
            .attr("class", "brush")
            .call(this.brush);

        // title
        this.svg.append("text")
            .attr("class", "title")
            .attr("x", this.width / 2)
            .attr("y", -this.margin.top / 2)
            .attr("text-anchor", "middle")
        ;

        // x-axis label
        this.svg.append("text")
            .attr("class", "xLabel")
            .attr("x", this.width / 2)
            .attr("y", this.height + this.margin.bottom - 10)
            .attr("text-anchor", "middle")
        ;

        // y-axis label
        this.svg.append("text")
            .attr("class", "yLabel")
            .attr("transform", "rotate(-90)")
            .attr("x", -this.height / 2)
            .attr("y", -this.margin.left + 15)
            .attr("text-anchor", "middle")
        ;

        // tooltip using native DOM
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'd3-tooltip';
        this.tooltip.style.cssText = `
            position: fixed;
            top: 0px;
            left: 0px;
            visibility: hidden;
            background: #1a1a1a;
            color: #ffffff;
            border: 1px solid #444;
            padding: 6px 10px;
            border-radius: 4px;
            font-size: 13px;
            pointer-events: none;
            z-index: 9999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            font-family: system-ui, sans-serif;
        `;
        document.body.appendChild(this.tooltip);
    }

    changeBorderAndOpacity(selection, selected){
        selection.style("opacity", selected?1:this.defaultOpacity)
        ;

        selection.select(".markerCircle")
            .attr("stroke-width",selected?2:0)
        ;
    }

    updateMarkers(selection,xAttribute,yAttribute){
        selection
            .transition().duration(this.transitionDuration)
            .attr("transform", (itemData)=>{
                const x = this.xScale(itemData[xAttribute]);
                const y = this.yScale(itemData[yAttribute]);
                return `translate(${x},${y})`;
            })
        ;
        this.changeBorderAndOpacity(selection, false)
    }

    highlightSelectedItems(selectedItems){
        const self = this;
        const allMarkers = this.svg.selectAll(".markerG");
        
        allMarkers
            .each(function(itemData) {
                const isSelected = selectedItems.includes(itemData.index);
                const selection = d3.select(this);
                
                selection
                    .style("opacity", isSelected ? 1 : self.defaultOpacity)
                    .select(".markerCircle")
                    .attr("stroke-width", isSelected ? 2 : 0);
            });
    }

    setBrushHandler(xAttribute, yAttribute, controllerMethods) {
        const self = this;
        
        this.brush
            .on("brush end", function(event) {
                if (!event.selection) {
                    controllerMethods.handleOnBrush(null);
                    return;
                }
                
                const [[x0, y0], [x1, y1]] = event.selection;
                
                const brushedIndices = [];
                self.svg.selectAll(".markerG").each(function(itemData) {
                    const x = self.xScale(itemData[xAttribute]);
                    const y = self.yScale(itemData[yAttribute]);
                    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) {
                        brushedIndices.push(itemData.index);
                    }
                });
                
                controllerMethods.handleOnBrush(brushedIndices);
            });
        
        this.svg.select(".brush").call(this.brush);
    }

    highlightBrushedItems(brushedItems, hoveredItem, selectedItems = []) {
        if (!this.svg) return;
        
        const allMarkers = this.svg.selectAll(".markerG");
        const brushedSet = new Set(brushedItems || []);
        const selectedSet = new Set(selectedItems || []);
        
        allMarkers
            .style("opacity", d => {
                if (hoveredItem && hoveredItem.index === d.index) return 1;
                if (brushedSet.has(d.index) || selectedSet.has(d.index)) return 1;
                return this.defaultOpacity;
            })
            .select(".markerCircle")
            .attr("stroke-width", d => {
                if (hoveredItem && hoveredItem.index === d.index) return 3;
                if (brushedSet.has(d.index) || selectedSet.has(d.index)) return 2;
                return 0;
            });
    }

    highlightHoveredItem(hoveredItem, brushedItems, selectedItems = []) {
        const self = this;
        const allMarkers = this.svg.selectAll(".markerG");
        
        allMarkers
            .each(function(itemData) {
                const isBrushed = brushedItems.includes(itemData.index);
                const isSelected = selectedItems.includes(itemData.index);
                const isHovered = hoveredItem !== null && hoveredItem.index === itemData.index;
                const selection = d3.select(this);
                
                let opacity = self.defaultOpacity;
                let strokeWidth = 0;
                
                if (isHovered) {
                    opacity = 1;
                    strokeWidth = 3;
                } else if (isBrushed || isSelected) {
                    opacity = 1;
                    strokeWidth = 2;
                }
                
                selection
                    .style("opacity", opacity)
                    .select(".markerCircle")
                    .attr("stroke-width", strokeWidth);
            });
    }

    highlightBrushedItems(brushedItems, hoveredItem) {
        const self = this;
        const allMarkers = this.svg.selectAll(".markerG");
        
        allMarkers
            .each(function(itemData) {
                const isBrushed = brushedItems.includes(itemData.index);
                const isHovered = hoveredItem !== null && hoveredItem.index === itemData.index;
                const selection = d3.select(this);
                
                let opacity = self.defaultOpacity;
                let strokeWidth = 0;
                
                if (isHovered) {
                    opacity = 1;
                    strokeWidth = 3;
                } else if (isBrushed) {
                    opacity = 1;
                    strokeWidth = 2;
                }
                
                selection
                    .style("opacity", opacity)
                    .select(".markerCircle")
                    .attr("stroke-width", strokeWidth);
            });
    }

    updateAxis = function(visData,xAttribute,yAttribute){
        if (!visData || !Array.isArray(visData) || visData.length === 0) return;

        const xValues = visData.map(item => item[xAttribute]).filter(v => v != null && !isNaN(v));
        const yValues = visData.map(item => item[yAttribute]).filter(v => v != null && !isNaN(v));

        if (xValues.length === 0 || yValues.length === 0) return;

        this.xScale.domain([d3.min(xValues), d3.max(xValues)]);
        this.yScale.domain([d3.min(yValues), d3.max(yValues)]);

        this.svg.select(".xAxisG")
            .transition().duration(500)
            .call(d3.axisBottom(this.xScale))
        ;
        this.svg.select(".yAxisG")
            .transition().duration(500)
            .call(d3.axisLeft(this.yScale))
        ;
    }


    renderScatterplot = function (visData, xAttribute, yAttribute, controllerMethods) {
        console.log("render scatterplot with a new data list ...")

        // build the size scales and x,y axis
        this.updateAxis(visData, xAttribute, yAttribute);

        // update title and labels
        const xLabel = getAttributeLabel(xAttribute);
        const yLabel = getAttributeLabel(yAttribute);
        
        this.svg.select(".title")
            .text(`${yLabel} vs ${xLabel}`);
        
        this.svg.select(".xLabel")
            .text(xLabel);
        
        this.svg.select(".yLabel")
            .text(yLabel);

        this.svg.selectAll(".markerG")
            // all elements with the class .cellG (empty the first time)
            .data(visData,(itemData)=>itemData.index)
            .join(
                enter=>{
                    // all data items to add:
                    // doesn'exist in the select but exist in the new array
                    const itemG=enter.append("g")
                        .attr("class","markerG")
                        .style("opacity",this.defaultOpacity)
                        .on("click", (event,itemData)=>{
                            controllerMethods.handleOnClick(itemData);
                        })
                        .on("mouseenter", (event,itemData)=>{
                            let cityName = itemData.communityname || itemData.community || 'Unknown';
                            cityName = cityName.replace(/city$/i, '');
                            if (this.tooltip) {
                                this.tooltip.style.top = (event.pageY - 10) + 'px';
                                this.tooltip.style.left = (event.pageX + 10) + 'px';
                                this.tooltip.style.visibility = 'visible';
                                this.tooltip.textContent = cityName;
                            }
                            controllerMethods.handleOnMouseEnter(itemData);
                        })
                        .on("mouseleave", (event,itemData)=>{
                            if (this.tooltip) {
                                this.tooltip.style.visibility = 'hidden';
                            }
                            controllerMethods.handleOnMouseLeave(itemData);
                        })
                    ;
                    // render element as child of each element "g"
                    itemG.append("circle")
                        .attr("class","markerCircle")
                        .attr("r",this.circleRadius)
                        .attr("stroke","red")
                    ;
                    this.updateMarkers(itemG,xAttribute,yAttribute);
                },
                update=>{
                    this.updateMarkers(update,xAttribute,yAttribute)
                },
                exit =>{
                    exit.remove()
                    ;
                }

            )
    }

    clear = function(){
        d3.select(this.el).selectAll("*").remove();
        if (this.tooltip && this.tooltip.parentNode) {
            this.tooltip.parentNode.removeChild(this.tooltip);
        }
    }
}
export default ScatterplotD3;