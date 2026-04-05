import { createSlice } from '@reduxjs/toolkit';

export const viewSlice = createSlice({
  name: 'view',
  initialState: {
    currentView: 'scatterplot',
    hierarchicalLayout: 'layout1',
  },
  reducers: {
    setCurrentView: (state, action) => {
      state.currentView = action.payload;
    },
    setHierarchicalLayout: (state, action) => {
      state.hierarchicalLayout = action.payload;
    },
  },
});

export const { setCurrentView, setHierarchicalLayout } = viewSlice.actions;

export default viewSlice.reducer;