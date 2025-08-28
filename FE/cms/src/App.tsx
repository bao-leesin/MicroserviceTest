
import { router } from "@/routes"; // adjust path as needed
import { RouterProvider } from "react-router-dom";

function App() {
  return (
      <RouterProvider router={router} />
  );
}

export default App;