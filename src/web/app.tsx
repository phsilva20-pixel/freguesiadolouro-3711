import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ReservationsProvider } from "./contexts/ReservationsContext";
import Layout from "./components/Layout";
import Booking from "./pages/Booking";
import CalendarPage from "./pages/Calendar";
import AdminPage from "./pages/Admin";
import Lookup from "./pages/Lookup";
import Rules from "./pages/Rules";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

function App() {
  return (
    <Provider>
      <ThemeProvider>
        <ReservationsProvider>
          <Layout>
            <Switch>
              <Route path="/" component={Booking} />
              <Route path="/calendario" component={CalendarPage} />
              <Route path="/admin" component={AdminPage} />
              <Route path="/consultar" component={Lookup} />
              <Route path="/regulamento" component={Rules} />
            </Switch>
          </Layout>
        </ReservationsProvider>
      </ThemeProvider>
      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
