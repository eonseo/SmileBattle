import { useExampleStore } from './stores/useExampleStore'

function App() {
  const { count, increment, decrement, reset } = useExampleStore()

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          React + TypeScript + Vite
        </h1>
        <p className="text-5xl font-bold text-blue-600 mb-6">{count}</p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={decrement}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition"
          >
            -
          </button>
          <button
            onClick={reset}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition"
          >
            Reset
          </button>
          <button
            onClick={increment}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition"
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}

export default App
