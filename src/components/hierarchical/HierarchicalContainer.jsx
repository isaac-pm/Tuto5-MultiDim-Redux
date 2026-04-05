import './Hierarchical.css'
import { useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { setSelectedItems, setBrushedItems, setHoveredItem } from '../../redux/ItemInteractionSlice'
import { setHierarchicalLayout } from '../../redux/ViewSlice'

import HierarchicalD3 from './Hierarchical-d3'

function HierarchicalContainer() {
    const visData = useSelector(state => state.dataSet.data)
    const selectedItems = useSelector(state => state.itemInteraction.selectedItems)
    const brushedItems = useSelector(state => state.itemInteraction.brushedItems)
    const hoveredItem = useSelector(state => state.itemInteraction.hoveredItem)
    const hierarchicalLayout = useSelector(state => state.view.hierarchicalLayout)
    const dispatch = useDispatch()

    const divContainerRef = useRef(null)
    const hierarchicalD3Ref = useRef(null)

    const getChartSize = function() {
        let width
        let height
        if (divContainerRef.current !== undefined) {
            width = divContainerRef.current.offsetWidth
            height = divContainerRef.current.offsetHeight
        }
        return { width, height }
    }

    const handleOnClick = function(itemData) {
        dispatch((dispatchFunc, getState) => {
            const currentSelected = getState().itemInteraction.selectedItems;
            const isSelected = currentSelected.includes(itemData.index)
            const newSelection = isSelected 
                ? currentSelected.filter(i => i !== itemData.index)
                : [...currentSelected, itemData.index];
            dispatch(setSelectedItems(newSelection));
        });
    }
    const handleOnMouseEnter = function(itemData) {
        dispatch(setHoveredItem(itemData))
    }
    const handleOnMouseLeave = function() {
        dispatch(setHoveredItem(null))
    }

    const controllerMethods = {
        handleOnClick,
        handleOnMouseEnter,
        handleOnMouseLeave
    }

    useEffect(() => {
        const hierarchicalD3 = new HierarchicalD3(divContainerRef.current)
        hierarchicalD3.create({ size: getChartSize() })
        hierarchicalD3Ref.current = hierarchicalD3
        return () => {
            const hierarchicalD3 = hierarchicalD3Ref.current
            hierarchicalD3.clear()
        }
    }, [])

    useEffect(() => {
        const hierarchicalD3 = hierarchicalD3Ref.current
        if (hierarchicalD3 && visData.length > 0) {
            hierarchicalD3.renderHierarchical(visData, controllerMethods, hierarchicalLayout)
            hierarchicalD3.highlightBrushedItems(brushedItems, null)
        }
    }, [visData, hierarchicalLayout, brushedItems])

    const handleResetZoom = () => {
        const hierarchicalD3 = hierarchicalD3Ref.current
        console.log('handleResetZoom', hierarchicalLayout, !!hierarchicalD3, !!hierarchicalD3?.zoomToNode, !!hierarchicalD3?.zoomToPackNode)
        if (hierarchicalD3) {
            if (hierarchicalLayout === 'layout1') {
                hierarchicalD3.zoomTo(null)
            } else if (hierarchicalLayout === 'layout2') {
                hierarchicalD3.zoomToNode(null)
            } else if (hierarchicalLayout === 'layout3') {
                hierarchicalD3.zoomToPackNode(null)
            }
        }
    }

    useEffect(() => {
        const hierarchicalD3 = hierarchicalD3Ref.current
        if (hierarchicalD3) {
            hierarchicalD3.highlightSelectedItems(selectedItems)
        }
    }, [selectedItems])

    return(
        <div className="hierarchical-wrapper">
            <nav className="hierarchical-nav">
                <label>Layout:</label>
                <select 
                    value={hierarchicalLayout} 
                    onChange={(e) => dispatch(setHierarchicalLayout(e.target.value))}
                >
                    <option value="layout1">Layout 1 (Treemap)</option>
                    <option value="layout2">Layout 2 (Sunburst)</option>
                    <option value="layout3">Layout 3 (Circle Packing)</option>
                </select>
                <button onClick={handleResetZoom} style={{ marginLeft: '15px' }}>
                    Reset Zoom
                </button>
            </nav>
            <p className="hierarchical-description">
                {hierarchicalLayout === 'layout1' && 'Treemap: A rectangular visualization showing the hierarchy from USA → States → Communities. The size of each cell represents the violent crime rate. Click a state to zoom in. Hover to see location names.'}
                {hierarchicalLayout === 'layout2' && 'Sunburst: A radial (circular) partition chart showing the same hierarchy. The inner circle represents states, and the outer ring shows communities. Arc size corresponds to crime rate. Click a state to zoom in. Hover to see location names.'}
                {hierarchicalLayout === 'layout3' && 'Circle Packing: Nested circles representing the hierarchy. Larger circles represent states, and each contains smaller circles for communities. Circle size indicates the violent crime rate. Click a state to zoom in. Hover to see location names.'}
            </p>
            <div ref={divContainerRef} className="hierarchicalDivContainer col">
            </div>
        </div>
    )
}

export default HierarchicalContainer