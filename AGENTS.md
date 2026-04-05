# AGENTS.md

## Overview
React 18 + Redux Toolkit + D3 visualization project built with Vite. Loads CSV data and displays multidimensional visualizations.

## Tech Stack
- React 18.3.1, Redux Toolkit 2.2.7, Vite 5.4.21, D3 7.9.0, PapaParse 5.5.3

---

## Build / Lint / Test Commands

### Development
```bash
npm start        # Start dev server
```

### Build
```bash
npm run build    # Build to ./dist
npm run serve    # Preview production build
```

### Testing
```bash
# Testing libraries installed but no test runner configured:
# - @testing-library/jest-dom, react, user-event
# To add a test runner:
npm install vitest --save-dev && npm pkg set test="vitest"

# Run a single test once vitest is configured:
npx vitest run --reporter=verbose --testNamePattern="test name"
```

---

## Code Style Guidelines

### File Organization
- **Components**: `src/components/<ComponentName>/`
- **Redux slices**: `src/redux/<SliceName>Slice.js`
- **CSS**: Colocated with component in same folder

### Naming Conventions
- **Components**: PascalCase (e.g., `ScatterplotContainer.jsx`)
- **Redux slices**: camelCase slice name, file ends with `Slice.js`
- **CSS files**: Match component name (e.g., `Scatterplot.css`)
- **Variables/functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE

### Imports
- **Relative imports** for local modules
- **Absolute imports** for npm packages
- **Group order**: React → npm packages → local imports → CSS
- **Sort imports** alphabetically within groups

### Formatting
- 2 spaces indentation, no semicolons, single quotes, trailing commas, max 100 chars

### React Patterns
- Functional components with hooks
- `useEffect` with proper dependency arrays
- Redux Toolkit `createSlice` and `createAsyncThunk`

### Redux Toolkit Patterns
```javascript
export const getDataSet = createAsyncThunk('dataSet/fetchData', async (args, thunkAPI) => {
  try {
    const response = await fetch('data/communities.csv');
    const text = await response.text();
    return Papa.parse(text, { header: true, dynamicTyping: true }).data;
  } catch (error) {
    return thunkAPI.rejectWithValue(error.message);
  }
});

export const dataSetSlice = createSlice({
  name: 'dataSet',
  initialState: { data: [], loading: false, error: null },
  reducers: {
    clearData: state => { state.data = []; state.error = null; }
  },
  extraReducers: builder => {
    builder
      .addCase(getDataSet.pending, state => { state.loading = true; })
      .addCase(getDataSet.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(getDataSet.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});
```

### D3 Integration
- Keep D3 logic in separate `*-d3.js` files in component folder
- Use refs and `useEffect` to attach D3 visualizations
- Clean up D3 selections on unmount

### CSV Parsing
- Use PapaParse with `{ header: true, dynamicTyping: true }`
- Add index field: `data.map((item, i) => ({ ...item, index: i }))`

### Error Handling
- Wrap async operations in try/catch
- Use thunkAPI.rejectWithValue for async thunks
- Handle loading and error states in components

### JSX Guidelines
- Self-closing tags: `<Component />`
- Use `className`, `htmlFor`, quote boolean attributes

---

## Project Structure
```
src/
├── App.jsx, App.css
├── index.jsx, index.css
├── store.js
├── components/
│   └── scatterplot/
│       ├── ScatterplotContainer.jsx
│       ├── Scatterplot-d3.js
│       └── Scatterplot.css
├── redux/
│   └── DataSetSlice.js
├── templates/
└── public/data/     # CSV data files
```

---

## Common Tasks

### Adding a New Component
1. Create folder under `src/components/<Name>/`
2. Create `*-Container.jsx` for React component
3. Create `*-d3.js` for D3 logic (if needed)
4. Create `*.css` for styles

### Loading CSV Data
1. Place CSV in `public/data/`
2. Use createAsyncThunk pattern
3. Parse with PapaParse
