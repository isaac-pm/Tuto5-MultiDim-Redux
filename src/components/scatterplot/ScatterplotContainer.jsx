import './Scatterplot.css'
import { useEffect, useRef } from 'react';
import {useSelector, useDispatch} from 'react-redux'
import { setSelectedItems, setBrushedItems, setHoveredItem } from '../../redux/ItemInteractionSlice';

import ScatterplotD3 from './Scatterplot-d3';

// TODO: import action methods from reducers

function ScatterplotContainer({xAttributeName, yAttributeName}){
    const visData = useSelector(state => state.dataSet.data);
    const selectedItems = useSelector(state => state.itemInteraction.selectedItems);
    const brushedItems = useSelector(state => state.itemInteraction.brushedItems);
    const hoveredItem = useSelector(state => state.itemInteraction.hoveredItem);
    const dispatch = useDispatch();

    // every time the component re-render
    useEffect(()=>{
        console.log("ScatterplotContainer useEffect (called each time matrix re-renders)");
    }); // if no second parameter, useEffect is called at each re-render

    const divContainerRef=useRef(null);
    const scatterplotD3Ref = useRef(null)

    const getChartSize = function(){
        // fixed size
        // return {width:900, height:900};
        // getting size from parent item
        let width;// = 800;
        let height;// = 100;
        if(divContainerRef.current!==undefined){
            width=divContainerRef.current.offsetWidth;
            // width = '100%';
            height=divContainerRef.current.offsetHeight;
            // height = '100%';
        }
        return {width:width,height:height};
    }

    // did mount called once the component did mount
    useEffect(()=>{
        console.log("ScatterplotContainer useEffect [] called once the component did mount");
        const scatterplotD3 = new ScatterplotD3(divContainerRef.current);
        scatterplotD3.create({size:getChartSize()});
        scatterplotD3Ref.current = scatterplotD3;
        return ()=>{
            // did unmout, the return function is called once the component did unmount (removed for the screen)
            console.log("ScatterplotContainer useEffect [] return function, called when the component did unmount...");
            const scatterplotD3 = scatterplotD3Ref.current;
            scatterplotD3.clear()
        }
    },[]);// if empty array, useEffect is called after the component did mount (has been created)

    // did update, called each time dependencies change
    useEffect(() => {
        console.log("ScatterplotContainer useEffect with dependency [visData, xAttributeName, yAttributeName]");

        const handleOnClick = function(itemData) {
            dispatch((dispatchFunc, getState) => {
                const currentSelected = getState().itemInteraction.selectedItems;
                const isSelected = currentSelected.includes(itemData.index);
                const newSelection = isSelected 
                    ? currentSelected.filter(i => i !== itemData.index)
                    : [...currentSelected, itemData.index];
                dispatch(setSelectedItems(newSelection));
            });
        }
        const handleOnMouseEnter = function(itemData) {
            dispatch(setHoveredItem(itemData));
        }
        const handleOnMouseLeave = function() {
            dispatch(setHoveredItem(null));
        }
        const handleOnBrush = function(brushedIndices) {
            const brushed = brushedIndices || [];
            dispatch(setSelectedItems(brushed));
            dispatch(setBrushedItems(brushed));
        }

        const controllerMethods = {
            handleOnClick,
            handleOnMouseEnter,
            handleOnMouseLeave,
            handleOnBrush
        }

        const scatterplotD3 = scatterplotD3Ref.current;
        scatterplotD3.renderScatterplot(
            visData,
            xAttributeName,
            yAttributeName,
            controllerMethods
        );
        scatterplotD3.setBrushHandler(xAttributeName, yAttributeName, controllerMethods);
    }, [visData, dispatch, xAttributeName, yAttributeName]);

    // highlight selected and brushed items permanently
    useEffect(() => {
        const scatterplotD3 = scatterplotD3Ref.current;
        if (scatterplotD3) {
            scatterplotD3.highlightBrushedItems(brushedItems, hoveredItem, selectedItems);
        }
    }, [brushedItems, hoveredItem, selectedItems]);

    return(
        <div ref={divContainerRef} className="scatterplotDivContainer col">

        </div>
    )
}

export default ScatterplotContainer;