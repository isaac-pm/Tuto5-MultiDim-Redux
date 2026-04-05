import * as d3 from 'd3'

const STATE_CODES = {
    1: 'Alabama', 2: 'Alaska', 4: 'Arizona', 5: 'Arkansas', 6: 'California',
    8: 'Colorado', 9: 'Connecticut', 10: 'Delaware', 11: 'District of Columbia',
    12: 'Florida', 13: 'Georgia', 15: 'Hawaii', 16: 'Idaho', 17: 'Illinois',
    18: 'Indiana', 19: 'Iowa', 20: 'Kansas', 21: 'Kentucky', 22: 'Louisiana',
    23: 'Maine', 24: 'Maryland', 25: 'Massachusetts', 26: 'Michigan', 27: 'Minnesota',
    28: 'Mississippi', 29: 'Missouri', 30: 'Montana', 31: 'Nebraska', 32: 'Nevada',
    33: 'New Hampshire', 34: 'New Jersey', 35: 'New Mexico', 36: 'New York',
    37: 'North Carolina', 38: 'North Dakota', 39: 'Ohio', 40: 'Oklahoma', 41: 'Oregon',
    42: 'Pennsylvania', 44: 'Rhode Island', 45: 'South Carolina', 46: 'South Dakota',
    47: 'Tennessee', 48: 'Texas', 49: 'Utah', 50: 'Vermont', 51: 'Virginia',
    53: 'Washington', 54: 'West Virginia', 55: 'Wisconsin', 56: 'Wyoming'
}

class HierarchicalD3 {
    margin = { top: 20, right: 20, bottom: 20, left: 20 }
    size
    height
    width
    svg
    tooltip

    defaultOpacity = 0.3
    transitionDuration = 500

    constructor(el) {
        this.el = el
    }

    create = function(config) {
        this.size = { width: config.size.width, height: config.size.height }

        this.width = this.size.width - this.margin.left - this.margin.right
        this.height = this.size.height - this.margin.top - this.margin.bottom

        this.svg = d3.select(this.el).append('svg')
            .attr('width', this.width + this.margin.left + this.margin.right)
            .attr('height', this.height + this.margin.top + this.margin.bottom)

        this.zoomGroup = this.svg.append('g')
            .attr('class', 'zoomGroup')
            .attr('transform', 'translate(' + this.margin.left + ',' + this.margin.top + ')')

        this.svgG = this.zoomGroup.append('g')
            .attr('class', 'svgG')

        this.tooltip = document.createElement('div')
        this.tooltip.className = 'hierarchical-tooltip'
        this.tooltip.style.cssText = `
            position: fixed;
            display: block;
            opacity: 0;
            background: #1a1a1a;
            color: #ffffff;
            border: 1px solid #444;
            padding: 6px 10px;
            border-radius: 4px;
            font-size: 13px;
            pointer-events: none;
            z-index: 99999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            font-family: system-ui, sans-serif;
            transition: opacity 0.15s ease-in-out;
        `
        document.body.appendChild(this.tooltip)
    }

    buildHierarchy(data) {
        const stateGroups = {}

        data.forEach(item => {
            const state = item.state || 'Unknown'
            if (!stateGroups[state]) {
                stateGroups[state] = {
                    name: state,
                    children: {}
                }
            }
            
            const county = item.county || 'Unknown'
            if (!stateGroups[state].children[county]) {
                stateGroups[state].children[county] = {
                    name: county,
                    children: []
                }
            }
            
            stateGroups[state].children[county].children.push({
                name: item.communityname || item.community || 'Unknown',
                value: item.ViolentCrimesPerPop || 0,
                index: item.index
            })
        })

        const root = {
            name: 'USA',
            children: Object.values(stateGroups).map(state => ({
                name: state.name,
                children: Object.values(state.children)
            }))
        }

        return root
    }

    buildSimpleHierarchy(data) {
        const grouped = {}
        
        data.forEach(item => {
            const stateCode = item.state
            const stateName = STATE_CODES[stateCode] || `State ${stateCode}` || 'Unknown'
            const crimeRate = item.ViolentCrimesPerPop || 0
            
            let communityName = item.communityname || item.community || 'Unknown'
            communityName = communityName.replace(/city$/i, '')
            
            if (!grouped[stateCode]) {
                grouped[stateCode] = { name: stateName, code: stateCode, totalCrime: 0, count: 0, communities: [] }
            }
            grouped[stateCode].totalCrime += crimeRate
            grouped[stateCode].count += 1
            grouped[stateCode].communities.push({
                name: communityName,
                state: stateName,
                value: crimeRate,
                index: item.index
            })
        })

        const root = {
            name: 'USA',
            children: Object.values(grouped).map(s => ({
                name: s.name,
                code: s.code,
                children: s.communities.map(c => ({
                    name: c.name,
                    state: c.state,
                    value: c.value,
                    index: c.index
                }))
            }))
        }

        return root
    }

    renderLayout1(visData, controllerMethods) {
        if (!this.svgG) return
        this.svgG.selectAll('*').remove()

        const hierarchyData = this.buildSimpleHierarchy(visData)
        const root = d3.hierarchy(hierarchyData)
            .sum(d => d.value)
            .sort((a, b) => b.value - a.value)

        const treemap = d3.treemap()
            .size([this.width, this.height])
            .paddingInner(2)
            .paddingOuter(4)

        treemap(root)

        this.currentRoot = root
        this.zoomedNode = null

        const self = this

        const zoom = d3.zoom()
            .scaleExtent([1, 10])
            .on('zoom', (event) => {
                self.zoomGroup.attr('transform', event.transform)
            })

        const svgSelection = d3.select(this.el).select('svg')
        svgSelection.call(zoom)

        this.zoomTo = function(node) {
            if (!node) {
                svgSelection.transition().duration(750).call(
                    zoom.transform, d3.zoomIdentity
                )
                return
            }
            
            const k = Math.min(this.width / (node.x1 - node.x0), this.height / (node.y1 - node.y0)) * 0.8
            const x = -node.x0 * k + this.width / 2 - (node.x1 - node.x0) * k / 2
            const y = -node.y0 * k + this.height / 2 - (node.y1 - node.y0) * k / 2

            svgSelection.transition().duration(750).call(
                zoom.transform, 
                d3.zoomIdentity.translate(x + this.margin.left, y + this.margin.top).scale(k)
            )
        }

        const color = d3.scaleOrdinal(d3.schemeTableau10)

        const nodes = this.svgG.selectAll('g')
            .data(root.descendants())
            .enter()
            .append('g')
            .attr('transform', d => `translate(${d.x0},${d.y0})`)

        nodes.append('rect')
            .attr('class', 'treemapNode')
            .attr('width', d => Math.max(0, d.x1 - d.x0))
            .attr('height', d => Math.max(0, d.y1 - d.y0))
            .attr('fill', d => d.depth === 0 ? 'transparent' : d.depth === 1 ? color(d.data.name) : d3.color(color(d.parent.data.name)).brighter(0.5))
            .attr('stroke', '#333')
            .attr('stroke-width', 0.5)
            .style('cursor', d => d.data.index !== undefined ? 'pointer' : 'default')
            .on('click', (event, d) => {
                event.stopPropagation()
                if (d.depth === 1 && d.children) {
                    this.zoomedNode = d
                    this.zoomTo(d)
                } else if (d.data.index !== undefined && controllerMethods.handleOnClick) {
                    controllerMethods.handleOnClick({ ...d.data, index: d.data.index })
                }
            })
            .on('mouseenter', (event, d) => {
                this.showTooltip(event, d)
                if (d.data.index !== undefined && controllerMethods.handleOnMouseEnter) {
                    controllerMethods.handleOnMouseEnter({ ...d.data, index: d.data.index })
                }
            })
            .on('mousemove', (event, d) => {
                this.showTooltip(event, d)
            })
            .on('mouseleave', () => {
                this.hideTooltip()
                if (controllerMethods.handleOnMouseLeave) {
                    controllerMethods.handleOnMouseLeave()
                }
            })

        nodes.append('text')
            .attr('x', 4)
            .attr('y', 14)
            .text(d => {
                const w = d.x1 - d.x0
                const h = d.y1 - d.y0
                if (w < 40 || h < 20) return ''
                const name = d.data.name
                return name.length > Math.floor(w / 8) ? name.slice(0, Math.floor(w / 8) - 2) + '...' : name
            })
            .attr('fill', '#fff')
            .style('font-size', '11px')
            .style('pointer-events', 'none')
    }

    renderLayout2(visData, controllerMethods) {
        this.svgG.selectAll('*').remove()

        const hierarchyData = this.buildSimpleHierarchy(visData)
        const root = d3.hierarchy(hierarchyData)
            .sum(d => d.value)
            .sort((a, b) => b.value - a.value)

        const radius = Math.min(this.width, this.height) / 2

        const partition = d3.partition()
            .size([2 * Math.PI, radius])

        partition(root)

        this.currentRoot = root

        const self = this
        const svgG = this.svgG.append('g')
            .attr('class', 'sunburstG')
            .attr('transform', `translate(${this.width / 2},${this.height / 2})`)

        this.zoomToNode = function(targetNode) {
            if (!targetNode) {
                svgG.transition().duration(750).attr('transform', `translate(${self.width / 2},${self.height / 2})`)
                nodes.transition().duration(750).attr('opacity', 1)
                labels.transition().duration(750).attr('opacity', 1)
                return
            }
            
            svgG.transition().duration(750)
                .attr('transform', `translate(${self.width / 2},${self.height / 2})`)

            nodes.transition().duration(750)
                .attr('opacity', d => {
                    if (d === targetNode) return 1
                    if (d.descendants().includes(targetNode)) return 1
                    if (targetNode.descendants().includes(d)) return 1
                    return 0.3
                })

            labels.transition().duration(750)
                .attr('opacity', d => {
                    if (d === targetNode) return 1
                    if (d.descendants().includes(targetNode)) return 1
                    return 0.3
                })
        }

        const arc = d3.arc()
            .startAngle(d => d.x0)
            .endAngle(d => d.x1)
            .padAngle(d => Math.min((d.x1 - d.x0) / 2, 0.01))
            .padRadius(radius / 2)
            .innerRadius(d => d.y0)
            .outerRadius(d => d.y1 - 1)

        const color = d3.scaleOrdinal(d3.schemeTableau10)

        const nodes = svgG.selectAll('path')
            .data(root.descendants().filter(d => d.depth))
            .enter()
            .append('path')
            .attr('class', 'partitionNode')
            .attr('d', arc)
            .attr('fill', d => d.depth === 1 ? color(d.data.name) : d3.color(color(d.parent.data.name)).brighter(0.5))
            .attr('stroke', '#333')
            .attr('stroke-width', 0.5)
            .style('cursor', d => d.data.index !== undefined ? 'pointer' : 'default')
            .style('pointer-events', 'all')
            .on('click', (event, d) => {
                event.stopPropagation()
                if (d.depth === 1 && d.children) {
                    self.zoomToNode(d)
                } else if (d.data.index !== undefined && controllerMethods.handleOnClick) {
                    controllerMethods.handleOnClick({ ...d.data, index: d.data.index })
                }
            })
            .on('mouseenter', (event, d) => {
                this.showTooltip(event, d)
                if (d.data.index !== undefined && controllerMethods.handleOnMouseEnter) {
                    controllerMethods.handleOnMouseEnter({ ...d.data, index: d.data.index })
                }
            })
            .on('mousemove', (event, d) => {
                this.showTooltip(event, d)
            })
            .on('mouseleave', () => {
                this.hideTooltip()
                if (controllerMethods.handleOnMouseLeave) {
                    controllerMethods.handleOnMouseLeave()
                }
            })

        const labels = svgG.selectAll('text')
            .data(root.descendants().filter(d => d.depth && (d.x1 - d.x0) > 0.1))
            .enter()
            .append('text')
            .attr('transform', d => {
                const x = (d.x0 + d.x1) / 2 * 180 / Math.PI
                const y = (d.y0 + d.y1) / 2
                return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`
            })
            .attr('x', 0)
            .attr('y', 0)
            .attr('text-anchor', 'middle')
            .attr('fill', '#fff')
            .style('font-size', '10px')
            .style('pointer-events', 'none')
            .text(d => {
                const angle = d.x1 - d.x0
                if (angle < 0.15) return ''
                return d.data.name.length > 12 ? d.data.name.slice(0, 10) + '...' : d.data.name
            })
    }

    renderLayout3(visData, controllerMethods) {
        this.svgG.selectAll('*').remove()

        const hierarchyData = this.buildSimpleHierarchy(visData)
        const root = d3.hierarchy(hierarchyData)
            .sum(d => d.value)
            .sort((a, b) => b.value - a.value)

        const width = this.width
        const height = this.height

        const pack = d3.pack()
            .size([width - 20, height - 20])
            .padding(3)

        const packData = pack(root)

        this.currentRoot = root
        this.currentPackData = packData

        const self = this
        const svgG = this.svgG.append('g')
            .attr('class', 'packG')
            .attr('transform', 'translate(10, 10)')

        this.zoomToPackNode = function(targetNode) {
            if (!targetNode) {
                svgG.transition().duration(750)
                    .attr('transform', 'translate(10, 10)')
                nodes.transition().duration(750).attr('opacity', 1)
                labels.transition().duration(750).attr('opacity', 1)
                return
            }

            const scale = Math.min(self.width / (targetNode.r * 2), self.height / (targetNode.r * 2)) * 0.8
            const x = self.width / 2 - targetNode.x * scale
            const y = self.height / 2 - targetNode.y * scale

            svgG.transition().duration(750)
                .attr('transform', `translate(${x}, ${y}) scale(${scale})`)

            nodes.transition().duration(750)
                .attr('opacity', d => {
                    if (d === targetNode) return 1
                    if (d.descendants().includes(targetNode)) return 1
                    return 0.3
                })

            labels.transition().duration(750)
                .attr('opacity', d => {
                    if (d === targetNode || d.descendants().includes(targetNode)) return 1
                    return 0.3
                })
        }

        const color = d3.scaleOrdinal(d3.schemeTableau10)

        const nodes = svgG.selectAll('circle')
            .data(packData.descendants())
            .enter()
            .append('circle')
            .attr('class', 'packNode')
            .attr('cx', d => d.x)
            .attr('cy', d => d.y)
            .attr('r', d => d.r)
            .attr('fill', d => d.depth === 0 ? 'transparent' : d.depth === 1 ? color(d.data.name) : d3.color(color(d.parent.data.name)).brighter(0.5))
            .attr('stroke', '#333')
            .attr('stroke-width', 0.5)
            .style('cursor', d => d.data.index !== undefined ? 'pointer' : 'default')
            .style('pointer-events', 'all')
            .on('click', (event, d) => {
                event.stopPropagation()
                if (d.depth === 1 && d.children) {
                    self.zoomToPackNode(d)
                } else if (d.data.index !== undefined && controllerMethods.handleOnClick) {
                    controllerMethods.handleOnClick({ ...d.data, index: d.data.index })
                }
            })
            .on('mouseenter', (event, d) => {
                this.showTooltip(event, d)
                if (d.data.index !== undefined && controllerMethods.handleOnMouseEnter) {
                    controllerMethods.handleOnMouseEnter({ ...d.data, index: d.data.index })
                }
            })
            .on('mousemove', (event, d) => {
                this.showTooltip(event, d)
            })
            .on('mouseleave', () => {
                this.hideTooltip()
                if (controllerMethods.handleOnMouseLeave) {
                    controllerMethods.handleOnMouseLeave()
                }
            })

        const labels = svgG.selectAll('text')
            .data(packData.descendants().filter(d => d.r > 25))
            .enter()
            .append('text')
            .attr('x', d => d.x)
            .attr('y', d => d.y)
            .attr('text-anchor', 'middle')
            .attr('fill', '#fff')
            .style('font-size', '10px')
            .style('pointer-events', 'none')
            .text(d => {
                if (d.r < 30) return ''
                return d.data.name.length > d.r / 5 ? d.data.name.slice(0, Math.floor(d.r / 5) - 2) + '...' : d.data.name
            })
    }

    renderHierarchical = function(visData, controllerMethods, layout) {
        console.log('Render hierarchical with layout:', layout)

        if (layout === 'layout1') {
            this.renderLayout1(visData, controllerMethods)
        } else if (layout === 'layout2') {
            this.renderLayout2(visData, controllerMethods)
        } else if (layout === 'layout3') {
            this.renderLayout3(visData, controllerMethods)
        }
    }

    showTooltip(event, d) {
        if (!this.tooltip) return
        
        let text = ''
        if (d.data && d.data.name) {
            text = d.data.name
            
            if (d.depth === 1) {
                text = text + ' (State)'
            } else if (d.depth >= 2) {
                let stateName = ''
                if (d.data.state) {
                    stateName = d.data.state
                } else if (d.parent && d.parent.data && d.parent.data.name) {
                    stateName = d.parent.data.name
                }
                if (stateName) {
                    text = text + ', ' + stateName
                }
            }
        }
        
        this.tooltip.textContent = text
        this.tooltip.style.opacity = '1'
        this.tooltip.style.left = (event.clientX + 15) + 'px'
        this.tooltip.style.top = (event.clientY + 15) + 'px'
        console.log('tooltip text:', this.tooltip.textContent, 'opacity:', this.tooltip.style.opacity)
    }

    hideTooltip() {
        if (!this.tooltip) return
        this.tooltip.style.opacity = '0'
    }

    highlightBrushedItems(brushedItems, hoveredItem) {
        const self = this
        const allNodes = this.svg.selectAll('.treemapNode, .packNode, .partitionNode')

        allNodes
            .each(function(d) {
                const dataIndex = d.data.index
                const isBrushed = dataIndex !== undefined && brushedItems.includes(dataIndex)
                const isHovered = hoveredItem && hoveredItem.index === dataIndex
                const selection = d3.select(this)

                let opacity = self.defaultOpacity

                if (isHovered) {
                    opacity = 1
                    if (self.tooltip) {
                        self.tooltip.style.opacity = '1'
                        let text = d.data.name || ''
                        if (d.depth === 1) {
                            text = `${text} (State)`
                        } else if (d.depth >= 2) {
                            const stateName = d.data.state || (d.parent && d.parent.data.name) || ''
                            text = stateName ? `${text}, ${stateName}` : text
                        }
                        self.tooltip.textContent = text
                    }
                } else if (isBrushed) {
                    opacity = 1
                } else {
                    if (self.tooltip) {
                        self.tooltip.style.opacity = '0'
                    }
                }

                selection.style('opacity', opacity)
            })
    }

    highlightSelectedItems(selectedItems) {
        const self = this
        const allNodes = this.svg.selectAll('.treemapNode, .packNode, .partitionNode')

        allNodes
            .each(function(d) {
                const dataIndex = d.data.index
                const isSelected = dataIndex !== undefined && selectedItems.includes(dataIndex)
                const selection = d3.select(this)

                selection.style('opacity', isSelected ? 1 : self.defaultOpacity)
            })
    }

    clear = function() {
        if (this.svgG) {
            this.svgG.selectAll('*').remove()
        }
        if (this.tooltip && this.tooltip.parentNode) {
            this.tooltip.parentNode.removeChild(this.tooltip)
        }
    }
}

function hashCode(str) {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i)
        hash |= 0
    }
    return Math.abs(hash)
}

export default HierarchicalD3