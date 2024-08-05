import { grey, teal } from "@mui/material/colors";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { Outlet, RouterProvider, createBrowserRouter } from "react-router-dom";
import "./App.css";
import Copyright from "./components/common/Copyright";
import ResponsiveAppBar from "./components/layout/AppBar";
import AuthContextProvider from "./contexts/AuthContext";
import ConversationContextProvider from "./contexts/ConversationContext";
import MarketContextProvider from "./contexts/MarketContext";
import AddJobOffer from "./pages/AddJobOfferPage";
import EditProfile from "./pages/EditProfilePage";
import Error404Page from "./pages/Error404Page";
import HomePage from "./pages/HomePage";
import JobOffersPage from "./pages/JobOffersPage";
import MarketPage from "./pages/MarketPage";
import MessagesPage from "./pages/MessagesPage";
import NewListing from "./pages/NewListingPage";
import UserProfile from "./pages/PublicProfilePage";
import TravelMatch from "./pages/TravelMatchPage";

function LayoutPage() {
  return (
    <>
      <ResponsiveAppBar />
      <Outlet />
      <Copyright />
    </>
  );
}

function App() {
  // TODO remove, this demo shouldn't need to reset the theme.
  const defaultTheme = createTheme({
    palette: {

      primary: teal,
      secondary: grey,
    },
  });
  const router = createBrowserRouter([
    {
      path: "/",
      element: <LayoutPage />,
      errorElement: <Error404Page />,
      children: [
        {
          path: "/",
          element: <HomePage />,
        },
        {
          path: "/market",
          element: <MarketPage />,
        },
        {
          path: "/my-profile",
          element: <EditProfile />,
        },

        { path: "/new-listing", element: <NewListing /> },
        { path: "/seznamka", element: <TravelMatch /> },

        { path: "/messages", element: <MessagesPage /> },
        { path: "/messages/:id", element: <MessagesPage /> },

        { path: "/jobs", element: <JobOffersPage /> },
        { path: "/add-job-offer", element: <AddJobOffer /> },

        { path: "/profile/:id", element: <UserProfile /> },
      ],
    },
  ]);
  return (
    <ThemeProvider theme={defaultTheme}>
      <AuthContextProvider>
        <MarketContextProvider>
          <ConversationContextProvider>
            <RouterProvider router={router} />
          </ConversationContextProvider>
        </MarketContextProvider>
      </AuthContextProvider>
    </ThemeProvider>
  );
}

export default App;
