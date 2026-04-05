import { createSlice } from '@reduxjs/toolkit';

export const itemInteractionSlice = createSlice({
  name: 'itemInteraction',
  initialState: {
    selectedItems: [],
    brushedItems: [],
    hoveredItem: null,
  },
  reducers: {
    setSelectedItems: (state, action) => {
      state.selectedItems = action.payload;
    },
    toggleItemSelection: (state, action) => {
      const index = action.payload;
      if (state.selectedItems.includes(index)) {
        state.selectedItems = state.selectedItems.filter(i => i !== index);
      } else {
        state.selectedItems.push(index);
      }
    },
    addBrushedToSelected: (state) => {
      const newItems = state.brushedItems.filter(i => !state.selectedItems.includes(i));
      state.selectedItems = [...state.selectedItems, ...newItems];
    },
    clearSelectedItems: (state) => {
      state.selectedItems = [];
      state.brushedItems = [];
    },
    setBrushedItems: (state, action) => {
      state.brushedItems = action.payload;
    },
    setHoveredItem: (state, action) => {
      state.hoveredItem = action.payload;
    },
  },
});

export const { setSelectedItems, toggleItemSelection, addBrushedToSelected, clearSelectedItems, setBrushedItems, setHoveredItem } = itemInteractionSlice.actions;

export default itemInteractionSlice.reducer;
