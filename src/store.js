import { configureStore } from '@reduxjs/toolkit'
import dataSetReducer from './redux/DataSetSlice'
import itemInteractionReducer from './redux/ItemInteractionSlice'
import viewReducer from './redux/ViewSlice'

export default configureStore({
  reducer: {
    dataSet: dataSetReducer,
    itemInteraction: itemInteractionReducer,
    view: viewReducer,
  }
})