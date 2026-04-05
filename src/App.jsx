import "./App.css";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getDataSet } from "./redux/DataSetSlice";
import { setCurrentView } from "./redux/ViewSlice";
import { clearSelectedItems } from "./redux/ItemInteractionSlice";
import ScatterplotContainer from "./components/scatterplot/ScatterplotContainer";
import HierarchicalContainer from "./components/hierarchical/HierarchicalContainer";

function App() {
  const dispatch = useDispatch();
  const data = useSelector(state => state.dataSet.data);
  const selectedItems = useSelector(state => state.itemInteraction.selectedItems);
  const currentView = useSelector(state => state.view.currentView);

  useEffect(() => {
    dispatch(getDataSet());
  }, [dispatch]);

  const selectedCities = selectedItems.length > 0
    ? data
        .filter(item => selectedItems.includes(item.index))
        .sort((a, b) => (a.ViolentCrimesPerPop || 0) - (b.ViolentCrimesPerPop || 0))
        .map(item => {
          let name = item.communityname || item.community || 'Unknown';
          name = name.replace(/city$/i, '');
          return {
            name,
            crimeRate: item.ViolentCrimesPerPop
          };
        })
    : [];

  return (
    <div className="App">
      <h1>Multi-Dimensional Visualization</h1>
      <nav>
        <select 
          value={currentView} 
          onChange={(e) => dispatch(setCurrentView(e.target.value))}
        >
          <option value="scatterplot">Scatter Plot</option>
          <option value="hierarchical">Hierarchical</option>
        </select>
      </nav>
      {currentView === 'scatterplot' ? (
        <div id={"MultiviewContainer"} className={"grid"}>
          <ScatterplotContainer xAttributeName="population" yAttributeName="ViolentCrimesPerPop" />
          <ScatterplotContainer xAttributeName="medIncome" yAttributeName="ViolentCrimesPerPop" />
        </div>
      ) : (
        <div id={"HierarchicalContainer"}>
          <HierarchicalContainer />
        </div>
      )}
      {selectedCities.length > 0 && (
        <section>
          <h3>Selected Cities ({selectedCities.length})</h3>
          <button onClick={() => dispatch(clearSelectedItems())}>
            Clear All
          </button>
          <ul>
            {selectedCities.map((city, idx) => (
              <li key={idx}>
                {city.name} - Crime Rate: {city.crimeRate}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default App;
