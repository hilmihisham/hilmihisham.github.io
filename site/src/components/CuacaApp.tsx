import { useRef, useState } from "react";
import { findPostcode } from "malaysia-postcodes";
import {
  fetchForecast,
  formatForecastDate,
  getTimeOfDay,
  getWeatherIcon,
  type ForecastDay,
  type TimeOfDay,
} from "../lib/cuaca";
import { setCuacaCity } from "./cuacaCityStore";

type CurrentForecast = {
  dayName: string;
  period: TimeOfDay;
  forecast: string;
};

// Maps a time of day to the matching forecast field in each API day.
const PERIOD_KEY = {
  Morning: "morning_forecast",
  Afternoon: "afternoon_forecast",
  Night: "night_forecast",
} as const;

// Shows the matching weather icon above the text. Unknown forecasts show text only.
function ForecastCell({ forecast }: { forecast: string }) {
  const icon = getWeatherIcon(forecast);
  return (
    <>
      {icon && (
        <>
          <i className={`bi ${icon}`} style={{ fontSize: "2rem" }}></i>
          <br />
        </>
      )}
      {forecast}
    </>
  );
}

export default function CuacaApp() {
  const [postcode, setPostcode] = useState("");
  const [heading, setHeading] = useState<string | null>(null);
  const [days, setDays] = useState<ForecastDay[] | null>(null);
  const [current, setCurrent] = useState<CurrentForecast | null>(null);
  const [apiUrl, setApiUrl] = useState("");
  const [message, setMessage] = useState("");
  // Which day panels are open. The first day starts open, as on the original page.
  const [openPanels, setOpenPanels] = useState<Set<number>>(() => new Set([0]));
  // A ref, not state, so changing it doesn't re-render. Each search gets a new id,
  // and a response is ignored unless its id is still the latest.
  const latestSearch = useRef(0);

  function clearResults() {
    setDays(null);
    setCurrent(null);
    setApiUrl("");
    setMessage("");
  }

  async function search() {
    const searchId = ++latestSearch.current;
    const lookup = findPostcode(postcode);

    if (!lookup.found || !lookup.city) {
      setCuacaCity(null);
      setHeading("Poskod not found.");
      clearResults();
      return;
    }

    setCuacaCity(lookup.city);
    setHeading(lookup.city);
    // Clear the old forecast before fetching. Otherwise a failed search would keep
    // showing the previous city's days under the new city name.
    clearResults();

    const result = await fetchForecast(lookup.city);
    // A newer search or Padam started while this request was in flight, so drop this result.
    if (searchId !== latestSearch.current) return;

    if (!result.ok) {
      setMessage(result.message);
      return;
    }

    // Read the time once, when the data arrives, so the period matches what's shown.
    const now = new Date();
    const period = getTimeOfDay(now.getHours());
    setDays(result.days);
    setApiUrl(result.url);
    setCurrent({
      dayName: now.toLocaleString("default", { weekday: "long" }),
      period,
      forecast: result.days[0][PERIOD_KEY[period]],
    });
  }

  // Bumping the id makes any request still in flight get ignored.
  function clearAll() {
    latestSearch.current++;
    setPostcode("");
    setHeading(null);
    setCuacaCity(null);
    clearResults();
  }

  // Builds a new Set each time. React only re-renders when it gets a new object.
  function togglePanel(index: number) {
    setOpenPanels((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  return (
    <>
      <section className="section1 sectiontop">
        <div className="container">
          <div className="row justify-content-center">
            <div className="input-group col-6">
              <input
                type="number"
                inputMode="numeric"
                className="form-control"
                placeholder="Poskod"
                value={postcode}
                onChange={(event) => setPostcode(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void search();
                  }
                }}
              />
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => void search()}
              >
                Cari
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={clearAll}
              >
                Padam
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section2">
        <div className="container">
          {heading && (
            <h2 className="sectiontext d-block" style={{ textAlign: "center" }}>
              {heading}
            </h2>
          )}
          {current && (
            <div className="container text-center pt-3">
              <div className="row">
                <div className="col">
                  {current.dayName}
                  <br />
                  {current.period}
                </div>
                <div className="col">
                  <ForecastCell forecast={current.forecast} />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section3">
        <div className="container">
          {days && (
            <div className="accordion">
              {days.map((day, index) => {
                const open = openPanels.has(index);
                const panelId = `panelsStayOpen-collapse${index}`;
                return (
                  <div className="accordion-item" key={index}>
                    <h2 className="accordion-header">
                      <button
                        className={`accordion-button${open ? "" : " collapsed"}`}
                        type="button"
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => togglePanel(index)}
                      >
                        <i className="bi bi-calendar3"></i>&nbsp;&nbsp;
                        <span>{formatForecastDate(day.date)}</span>
                      </button>
                    </h2>
                    <div
                      id={panelId}
                      className={`accordion-collapse collapse${open ? " show" : ""}`}
                    >
                      <div className="accordion-body">
                        <table className="table table-striped text-center align-middle">
                          <tbody>
                            <tr>
                              <td>
                                <i
                                  className="bi bi-sunrise"
                                  style={{ fontSize: "2rem" }}
                                ></i>
                                <br />
                                Morning
                              </td>
                              <td>
                                <ForecastCell forecast={day.morning_forecast} />
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <i
                                  className="bi bi-sun"
                                  style={{ fontSize: "2rem" }}
                                ></i>
                                <br />
                                Afternoon
                              </td>
                              <td>
                                <ForecastCell
                                  forecast={day.afternoon_forecast}
                                />
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <i
                                  className="bi bi-moon-stars"
                                  style={{ fontSize: "2rem" }}
                                ></i>
                                <br />
                                Night
                              </td>
                              <td>
                                <ForecastCell forecast={day.night_forecast} />
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <i
                                  className="bi bi-thermometer-sun"
                                  style={{ fontSize: "2rem" }}
                                ></i>
                                <br />
                                Max
                              </td>
                              <td style={{ fontSize: "2rem" }}>
                                {day.max_temp}
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <i
                                  className="bi bi-thermometer-snow"
                                  style={{ fontSize: "2rem" }}
                                ></i>
                                <br />
                                Min
                              </td>
                              <td style={{ fontSize: "2rem" }}>
                                {day.min_temp}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <br />
          <p style={{ fontSize: "0.75rem" }}>
            {apiUrl ? `Cuaca API Endpoint: ${apiUrl}` : ""}
          </p>
          <p>{message}</p>
        </div>
      </section>
    </>
  );
}
